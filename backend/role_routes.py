"""Role-based API for administrators and lecturers. Run migration 003 before use."""
import os, datetime, re
from functools import wraps
import bcrypt, jwt
from flask import Blueprint, request, jsonify, g
from db import get_db

role_bp = Blueprint('roles', __name__, url_prefix='/api')
SECRET = os.getenv('JWT_SECRET', 'CHANGE_ME_BEFORE_DEPLOYMENT')
HOURS = int(os.getenv('JWT_HOURS', '12'))

def token_for(row):
    now = datetime.datetime.now(datetime.timezone.utc)
    return jwt.encode({'sub': str(row['id']), 'role': row['role'], 'name': row['full_name'], 'iat': now, 'exp': now + datetime.timedelta(hours=HOURS)}, SECRET, algorithm='HS256')

def auth_required(*roles):
    def deco(fn):
        @wraps(fn)
        def wrapped(*args, **kwargs):
            h=request.headers.get('Authorization','')
            if not h.startswith('Bearer '): return jsonify({'error':'Vui lòng đăng nhập.'}),401
            try:
                c=jwt.decode(h[7:], SECRET, algorithms=['HS256'])
                conn=get_db(); cur=conn.cursor(dictionary=True)
                cur.execute('SELECT id, email, full_name, role, status FROM app_users WHERE id=%s',(c['sub'],)); user=cur.fetchone(); cur.close(); conn.close()
                if not user or user['status']!='active': return jsonify({'error':'Tài khoản đã bị khóa hoặc không tồn tại.'}),403
                if c.get('role') != user['role']: return jsonify({'error':'Vai trò tài khoản không hợp lệ.'}),403
                if roles and user['role'] not in roles: return jsonify({'error':'Bạn không có quyền thực hiện chức năng này.'}),403
                g.user=user
            except jwt.ExpiredSignatureError: return jsonify({'error':'Phiên đăng nhập đã hết hạn.'}),401
            except Exception: return jsonify({'error':'Token không hợp lệ.'}),401
            return fn(*args,**kwargs)
        return wrapped
    return deco

def row_dict(cur): return cur.fetchall()

@role_bp.post('/auth/login')
def login():
    # Unified login for admin, lecturer and student accounts in the same dacn1 database.
    # Staff credentials live in app_users; student credentials remain linked to students via student_accounts.
    d=request.get_json(silent=True) or {}
    email=str(d.get('email','')).strip().lower(); password=str(d.get('password',''))
    if not email or not password: return jsonify({'error':'Vui lòng nhập email và mật khẩu.'}),400
    conn=get_db(); cur=conn.cursor(dictionary=True)
    try:
        cur.execute('SELECT id,email,full_name,role,password_hash,status FROM app_users WHERE email=%s',(email,))
        u=cur.fetchone()
        if u:
            if not bcrypt.checkpw(password.encode(),u['password_hash'].encode()): return jsonify({'error':'Email hoặc mật khẩu không đúng.'}),401
            if u['status']!='active': return jsonify({'error':'Tài khoản đã bị khóa.'}),403
            cur.execute('UPDATE app_users SET last_login=NOW() WHERE id=%s',(u['id'],)); conn.commit()
            return jsonify({'token':token_for(u),'user':{k:u[k] for k in ('id','email','full_name','role')}})

        cur.execute('''SELECT a.student_id AS id,a.email,s.name AS full_name,a.password_hash,a.status
                       FROM student_accounts a JOIN students s ON s.id=a.student_id WHERE LOWER(a.email)=%s''',(email,))
        student=cur.fetchone()
        if not student or not bcrypt.checkpw(password.encode(),student['password_hash'].encode()):
            return jsonify({'error':'Email hoặc mật khẩu không đúng.'}),401
        if student['status']!='active':
            return jsonify({'error':'Tài khoản sinh viên chưa được kích hoạt hoặc đã bị khóa.'}),403
        cur.execute('UPDATE student_accounts SET last_login=NOW() WHERE student_id=%s',(student['id'],)); conn.commit()
        token=token_for({'id':student['id'],'role':'student','full_name':student['full_name']})
        return jsonify({'token':token,'user':{'id':student['id'],'email':student['email'],'full_name':student['full_name'],'role':'student'}})
    finally: cur.close(); conn.close()

@role_bp.get('/auth/me')
@auth_required('admin','lecturer')
def me(): return jsonify(g.user)

@role_bp.get('/admin/lecturers')
@auth_required('admin')
def lecturers():
    conn=get_db(); cur=conn.cursor(dictionary=True)
    try:
        cur.execute("SELECT u.id,u.email,u.full_name,u.status,u.created_at,l.lecturer_code,l.department FROM app_users u LEFT JOIN lecturer_profiles l ON l.user_id=u.id WHERE u.role='lecturer' ORDER BY u.full_name")
        return jsonify(cur.fetchall())
    finally: cur.close(); conn.close()

@role_bp.post('/admin/lecturers')
@auth_required('admin')
def create_lecturer():
    d=request.get_json(silent=True) or {}; name=str(d.get('full_name','')).strip(); email=str(d.get('email','')).strip().lower(); code=str(d.get('lecturer_code','')).strip(); password=str(d.get('password',''))
    if not name or not code or not re.fullmatch(r'[^@\s]+@[^@\s]+\.[^@\s]+',email) or len(password)<8: return jsonify({'error':'Nhập đủ họ tên, mã giảng viên, email hợp lệ và mật khẩu ít nhất 8 ký tự.'}),400
    conn=get_db(); cur=conn.cursor()
    try:
        cur.execute("INSERT INTO app_users(email,full_name,role,password_hash,status) VALUES(%s,%s,'lecturer',%s,'active')",(email,name,bcrypt.hashpw(password.encode(),bcrypt.gensalt()).decode()))
        uid=cur.lastrowid
        cur.execute('INSERT INTO lecturer_profiles(user_id,lecturer_code,department) VALUES(%s,%s,%s)',(uid,code,str(d.get('department','')).strip()))
        conn.commit(); return jsonify({'message':'Đã tạo tài khoản giảng viên.','id':uid}),201
    except Exception as e:
        conn.rollback(); return jsonify({'error':'Không thể tạo tài khoản. Email hoặc mã giảng viên có thể đã tồn tại.','detail':str(e)}),409
    finally: cur.close(); conn.close()

@role_bp.patch('/admin/lecturers/<int:user_id>')
@auth_required('admin')
def update_lecturer(user_id):
    d=request.get_json(silent=True) or {}; status=d.get('status')
    if status not in ('active','locked'): return jsonify({'error':'Trạng thái không hợp lệ.'}),400
    conn=get_db(); cur=conn.cursor()
    try:
        cur.execute("UPDATE app_users SET status=%s WHERE id=%s AND role='lecturer'",(status,user_id)); conn.commit()
        if cur.rowcount==0: return jsonify({'error':'Không tìm thấy giảng viên.'}),404
        return jsonify({'message':'Đã cập nhật trạng thái.'})
    finally: cur.close(); conn.close()

@role_bp.get('/admin/assignments')
@auth_required('admin')
def list_assignments():
    conn=get_db(); cur=conn.cursor(dictionary=True)
    try:
        cur.execute('SELECT t.id,t.lecturer_user_id,t.class_id,u.full_name AS lecturer_name,c.name AS class_name FROM teaching_assignments t JOIN app_users u ON u.id=t.lecturer_user_id JOIN classes c ON c.id=t.class_id ORDER BY u.full_name,c.name')
        return jsonify(cur.fetchall())
    finally: cur.close(); conn.close()

@role_bp.post('/admin/assignments')
@auth_required('admin')
def add_assignment():
    d=request.get_json(silent=True) or {}
    try: lecturer_id=int(d['lecturer_user_id']); class_id=str(d['class_id']).strip()
    except Exception: return jsonify({'error':'Thiếu giảng viên hoặc lớp học.'}),400
    conn=get_db(); cur=conn.cursor()
    try:
        cur.execute("INSERT INTO teaching_assignments(lecturer_user_id,class_id) SELECT id,%s FROM app_users WHERE id=%s AND role='lecturer'",(class_id,lecturer_id))
        if cur.rowcount==0: conn.rollback(); return jsonify({'error':'Không tìm thấy tài khoản giảng viên.'}),404
        conn.commit(); return jsonify({'message':'Đã phân công giảng viên.'}),201
    except Exception as e:
        conn.rollback(); return jsonify({'error':'Phân công thất bại; có thể đã tồn tại.','detail':str(e)}),409
    finally: cur.close(); conn.close()

@role_bp.get('/academic/my-classes')
@auth_required('admin','lecturer')
def my_classes():
    conn=get_db(); cur=conn.cursor(dictionary=True)
    try:
        if g.user['role']=='admin': cur.execute('SELECT id,name,faculty FROM classes ORDER BY name')
        else: cur.execute('SELECT c.id,c.name,c.faculty FROM classes c JOIN teaching_assignments t ON t.class_id=c.id WHERE t.lecturer_user_id=%s ORDER BY c.name',(g.user['id'],))
        return jsonify(cur.fetchall())
    finally: cur.close(); conn.close()

@role_bp.get('/academic/schedule')
@auth_required('admin','lecturer')
def schedules():
    conn=get_db(); cur=conn.cursor(dictionary=True)
    try:
        if g.user['role']=='admin':
            cur.execute('''SELECT s.*,c.name AS class_name,u.full_name AS lecturer_name
                           FROM class_schedules s
                           JOIN classes c ON c.id=s.class_id
                           LEFT JOIN app_users u ON u.id=s.lecturer_user_id
                           ORDER BY s.day_of_week,s.start_time''')
        else:
            # A lecturer may see schedules only for classes assigned to them.
            cur.execute('''SELECT s.*,c.name AS class_name,u.full_name AS lecturer_name
                           FROM class_schedules s
                           JOIN classes c ON c.id=s.class_id
                           LEFT JOIN app_users u ON u.id=s.lecturer_user_id
                           WHERE EXISTS (
                               SELECT 1 FROM teaching_assignments ta
                               WHERE ta.class_id=s.class_id AND ta.lecturer_user_id=%s
                           )
                           ORDER BY s.day_of_week,s.start_time''',(g.user['id'],))

        rows = cur.fetchall()
        # mysql TIME values can be returned as datetime.timedelta; JSON cannot encode them.
        for row in rows:
            for key, value in row.items():
                if isinstance(value, datetime.timedelta):
                    total_seconds = int(value.total_seconds())
                    hours, remainder = divmod(total_seconds, 3600)
                    minutes, seconds = divmod(remainder, 60)
                    row[key] = f"{hours:02d}:{minutes:02d}:{seconds:02d}"
                elif isinstance(value, (datetime.datetime, datetime.date)):
                    row[key] = value.isoformat()
        return jsonify(rows)
    finally: cur.close(); conn.close()

@role_bp.post('/academic/schedule')
@auth_required('admin','lecturer')
def create_schedule():
    d=request.get_json(silent=True) or {}
    try:
        class_id=str(d['class_id']).strip(); subject=str(d['subject_name']).strip(); day=int(d['day_of_week']); start=str(d['start_time']); end=str(d['end_time'])
        if not subject or day not in range(1,8) or start>=end: raise ValueError()
    except Exception: return jsonify({'error':'Thông tin lịch học không hợp lệ.'}),400
    lecturer_id=int(d.get('lecturer_user_id') or g.user['id']) if g.user['role']=='admin' else g.user['id']
    conn=get_db(); cur=conn.cursor(dictionary=True)
    try:
        if g.user['role']=='lecturer':
            cur.execute('SELECT id FROM teaching_assignments WHERE lecturer_user_id=%s AND class_id=%s',(lecturer_id,class_id))
            if not cur.fetchone(): return jsonify({'error':'Bạn chưa được phân công lớp học này.'}),403
        cur.execute('INSERT INTO class_schedules(class_id,subject_name,room,day_of_week,start_time,end_time,lecturer_user_id,teacher_name) VALUES(%s,%s,%s,%s,%s,%s,%s,%s)',(class_id,subject,str(d.get('room','')),day,start,end,lecturer_id,g.user['full_name']))
        conn.commit(); return jsonify({'message':'Đã tạo lịch học.','id':cur.lastrowid}),201
    except Exception as e:
        conn.rollback(); return jsonify({'error':'Không thể lưu lịch học. Kiểm tra migration và mã lớp.','detail':str(e)}),500
    finally: cur.close(); conn.close()

@role_bp.get('/academic/grades')
@auth_required('admin','lecturer')
def grades():
    class_id=request.args.get('class_id'); conn=get_db(); cur=conn.cursor(dictionary=True)
    try:
        if class_id:
            if g.user['role']=='lecturer':
                cur.execute('SELECT id FROM teaching_assignments WHERE class_id=%s AND lecturer_user_id=%s',(class_id,g.user['id']))
                if not cur.fetchone(): return jsonify({'error':'Bạn chưa được phân công lớp học này.'}),403
            cur.execute("""SELECT s.id AS student_id,s.name AS student_name,e.class_id,
                                  gr.attendance,gr.midterm,gr.final_exam,gr.total_score
                           FROM enrollments e JOIN students s ON s.id=e.student_id
                           LEFT JOIN grades gr ON gr.student_id=e.student_id AND gr.class_id=e.class_id
                           WHERE e.class_id=%s ORDER BY s.name,s.id""",(class_id,))
            return jsonify(cur.fetchall())
        sql='SELECT g.*,s.name AS student_name FROM grades g JOIN students s ON s.id=g.student_id'; args=[]
        if g.user['role']=='lecturer':
            sql += ' WHERE EXISTS (SELECT 1 FROM teaching_assignments ta WHERE ta.class_id=g.class_id AND ta.lecturer_user_id=%s)'; args.append(g.user['id'])
        sql+=' ORDER BY g.class_id,s.name'; cur.execute(sql,args); return jsonify(cur.fetchall())
    finally: cur.close(); conn.close()

@role_bp.post('/academic/grades/bulk')
@auth_required('admin','lecturer')
def save_grades_bulk():
    d=request.get_json(silent=True) or {}; class_id=str(d.get('class_id','')).strip(); submitted=d.get('grades')
    if not class_id or not isinstance(submitted,list) or not submitted:
        return jsonify({'error':'Vui lòng chọn lớp và gửi danh sách điểm sinh viên.'}),400
    conn=get_db(); cur=conn.cursor(dictionary=True)
    try:
        if g.user['role']=='lecturer':
            cur.execute('SELECT id FROM teaching_assignments WHERE lecturer_user_id=%s AND class_id=%s',(g.user['id'],class_id))
            if not cur.fetchone(): return jsonify({'error':'Bạn chưa được phân công lớp học này.'}),403
        cur.execute('SELECT student_id FROM enrollments WHERE class_id=%s',(class_id,))
        roster={str(row['student_id']) for row in cur.fetchall()}; normalized=[]; seen=set()
        for item in submitted:
            if not isinstance(item,dict): return jsonify({'error':'Dữ liệu điểm không hợp lệ.'}),400
            sid=str(item.get('student_id','')).strip()
            if not sid or sid in seen: return jsonify({'error':'Mã sinh viên bị thiếu hoặc trùng lặp.'}),400
            if sid not in roster: return jsonify({'error':f'Sinh viên {sid} không thuộc lớp này.'}),403
            try:
                attendance=float(item['attendance']); mid=float(item['midterm']); final=float(item['final_exam'])
                if any(not __import__('math').isfinite(x) or x<0 or x>10 for x in (attendance,mid,final)): raise ValueError()
            except (KeyError,TypeError,ValueError):
                return jsonify({'error':f'Điểm của sinh viên {sid} phải đủ 3 cột và nằm trong khoảng 0 đến 10.'}),400
            total=round(attendance*.1+mid*.3+final*.6,2)
            normalized.append((sid,class_id,attendance,mid,final,total,g.user['id'])); seen.add(sid)
        if seen != roster:
            missing=sorted(roster-seen)
            return jsonify({'error':f'Danh sách gửi lên chưa đủ sinh viên trong lớp ({len(missing)} sinh viên còn thiếu).','missing_student_ids':missing}),400
        cur.executemany("""INSERT INTO grades(student_id,class_id,attendance,midterm,final_exam,total_score,updated_by)
                           VALUES(%s,%s,%s,%s,%s,%s,%s)
                           ON DUPLICATE KEY UPDATE attendance=VALUES(attendance),midterm=VALUES(midterm),
                           final_exam=VALUES(final_exam),total_score=VALUES(total_score),updated_by=VALUES(updated_by)""",normalized)
        conn.commit()
        return jsonify({'message':f'Đã lưu điểm thành công cho {len(normalized)} sinh viên.','saved_count':len(normalized)})
    except Exception as e:
        conn.rollback(); return jsonify({'error':'Không thể lưu điểm hàng loạt. Toàn bộ thay đổi đã được hoàn tác.','detail':str(e)}),500
    finally: cur.close(); conn.close()

@role_bp.post('/academic/grades')
@auth_required('admin','lecturer')
def save_grade():
    d=request.get_json(silent=True) or {}
    try:
        sid=str(d['student_id']); cid=str(d['class_id']); mid=float(d['midterm']); final=float(d['final_exam']); attendance=float(d.get('attendance',0))
        if any(x<0 or x>10 for x in (mid,final,attendance)): raise ValueError()
    except Exception: return jsonify({'error':'Điểm phải nằm trong khoảng 0 đến 10 và đủ thông tin.'}),400
    conn=get_db(); cur=conn.cursor(dictionary=True)
    try:
        if g.user['role']=='lecturer':
            cur.execute('SELECT id FROM teaching_assignments WHERE lecturer_user_id=%s AND class_id=%s',(g.user['id'],cid))
            if not cur.fetchone(): return jsonify({'error':'Bạn chưa được phân công lớp học này.'}),403
        cur.execute('SELECT student_id FROM enrollments WHERE student_id=%s AND class_id=%s',(sid,cid))
        if not cur.fetchone(): return jsonify({'error':'Sinh viên không thuộc lớp này.'}),400
        total=round(attendance*.1+mid*.3+final*.6,2)
        cur.execute('INSERT INTO grades(student_id,class_id,attendance,midterm,final_exam,total_score,updated_by) VALUES(%s,%s,%s,%s,%s,%s,%s) ON DUPLICATE KEY UPDATE attendance=VALUES(attendance),midterm=VALUES(midterm),final_exam=VALUES(final_exam),total_score=VALUES(total_score),updated_by=VALUES(updated_by)',(sid,cid,attendance,mid,final,total,g.user['id']))
        conn.commit(); return jsonify({'message':'Đã lưu điểm.','total_score':total})
    finally: cur.close(); conn.close()

@role_bp.post('/assistant/query')
@auth_required('admin','lecturer')
def assistant_query():
    """Safe deterministic academic assistant; answers only from authorized database aggregates."""
    q=str((request.get_json(silent=True) or {}).get('message','')).lower()
    conn=get_db(); cur=conn.cursor(dictionary=True)
    try:
        if any(k in q for k in ('sinh viên','sinh vien','student')):
            if g.user['role']=='admin': cur.execute('SELECT COUNT(*) AS n FROM students')
            else:
                cur.execute('SELECT COUNT(DISTINCT e.student_id) AS n FROM enrollments e JOIN teaching_assignments t ON t.class_id=e.class_id WHERE t.lecturer_user_id=%s',(g.user['id'],))
            n=cur.fetchone()['n']; answer=f"Có {n} sinh viên trong phạm vi dữ liệu bạn được phép xem."
        elif any(k in q for k in ('lớp','lop','class')):
            if g.user['role']=='admin': cur.execute('SELECT COUNT(*) AS n FROM classes')
            else: cur.execute('SELECT COUNT(DISTINCT class_id) AS n FROM teaching_assignments WHERE lecturer_user_id=%s',(g.user['id'],))
            n=cur.fetchone()['n']; answer=f"Có {n} lớp học trong phạm vi dữ liệu bạn được phép xem."
        elif any(k in q for k in ('điểm','diem','học tập','hoc tap')):
            if g.user['role']=='admin': cur.execute('SELECT COUNT(*) AS n,AVG(total_score) AS avg_score FROM grades')
            else: cur.execute('SELECT COUNT(*) AS n,AVG(g.total_score) AS avg_score FROM grades g JOIN teaching_assignments t ON t.class_id=g.class_id WHERE t.lecturer_user_id=%s',(g.user['id'],))
            r=cur.fetchone(); answer=f"Có {r['n']} bản ghi điểm; điểm trung bình hiện tại là {float(r['avg_score'] or 0):.2f}/10."
        else: answer='Tôi có thể thống kê số sinh viên, số lớp và kết quả điểm trong phạm vi quyền của bạn. Hãy hỏi cụ thể hơn, ví dụ: “Có bao nhiêu sinh viên?” hoặc “Điểm trung bình hiện tại là bao nhiêu?”'
        return jsonify({'answer':answer,'source':'Dữ liệu MySQL của hệ thống','mode':'database-assistant'})
    finally: cur.close(); conn.close()

@role_bp.get('/admin/student-accounts')
@auth_required('admin')
def student_accounts():
    conn=get_db(); cur=conn.cursor(dictionary=True)
    try:
        cur.execute('SELECT a.student_id,a.email,a.status,a.created_at,s.name AS student_name FROM student_accounts a JOIN students s ON s.id=a.student_id ORDER BY a.created_at DESC')
        return jsonify(cur.fetchall())
    finally: cur.close(); conn.close()

@role_bp.patch('/admin/student-accounts/<student_id>')
@auth_required('admin')
def update_student_account(student_id):
    status=(request.get_json(silent=True) or {}).get('status')
    if status not in ('active','locked','pending'): return jsonify({'error':'Trạng thái không hợp lệ.'}),400
    conn=get_db(); cur=conn.cursor()
    try:
        cur.execute('UPDATE student_accounts SET status=%s WHERE student_id=%s',(status,student_id)); conn.commit()
        if not cur.rowcount: return jsonify({'error':'Không tìm thấy tài khoản sinh viên.'}),404
        return jsonify({'message':'Đã cập nhật trạng thái tài khoản.'})
    finally: cur.close(); conn.close()

@role_bp.get('/admin/corrections')
@auth_required('admin')
def list_corrections():
    conn=get_db(); cur=conn.cursor(dictionary=True)
    try:
        cur.execute('SELECT a.*,s.name AS student_name FROM attendance_corrections a JOIN students s ON s.id=a.student_id ORDER BY a.created_at DESC')
        return jsonify(cur.fetchall())
    finally: cur.close(); conn.close()

@role_bp.patch('/admin/corrections/<int:correction_id>')
@auth_required('admin')
def review_correction(correction_id):
    d=request.get_json(silent=True) or {}; status=d.get('status'); note=str(d.get('reviewer_note',''))[:1000]
    if status not in ('approved','rejected'): return jsonify({'error':'Trạng thái xử lý không hợp lệ.'}),400
    conn=get_db(); cur=conn.cursor(dictionary=True)
    try:
        if g.user['role']=='lecturer':
            cur.execute('SELECT a.id FROM attendance_corrections a JOIN attendance t ON CAST(t.student_id AS CHAR)=a.student_id WHERE a.id=%s LIMIT 1',(correction_id,))
            if not cur.fetchone(): return jsonify({'error':'Không tìm thấy yêu cầu.'}),404
        cur.execute('UPDATE attendance_corrections SET status=%s,reviewer_note=%s,reviewed_at=NOW() WHERE id=%s',(status,note,correction_id)); conn.commit()
        if not cur.rowcount: return jsonify({'error':'Không tìm thấy yêu cầu.'}),404
        return jsonify({'message':'Đã xử lý yêu cầu.'})
    finally: cur.close(); conn.close()
