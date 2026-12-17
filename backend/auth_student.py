"""Student self-service API. Requires the migration in backend/migrations/002_student_portal.sql."""
import os, re, datetime
from functools import wraps
import bcrypt, jwt
from flask import Blueprint, request, jsonify, g
from db import get_db

student_auth_bp = Blueprint('student_auth', __name__, url_prefix='/api/student-portal')
SECRET = os.getenv('JWT_SECRET', 'CHANGE_ME_BEFORE_DEPLOYMENT')
TOKEN_HOURS = int(os.getenv('JWT_HOURS', '12'))

def token_for(student_id):
    now = datetime.datetime.now(datetime.timezone.utc)
    return jwt.encode({'sub': str(student_id), 'role': 'student', 'iat': now, 'exp': now + datetime.timedelta(hours=TOKEN_HOURS)}, SECRET, algorithm='HS256')

def student_required(fn):
    @wraps(fn)
    def wrapper(*args, **kwargs):
        header = request.headers.get('Authorization', '')
        if not header.startswith('Bearer '): return jsonify({'error':'Vui lòng đăng nhập.'}), 401
        try:
            claims = jwt.decode(header[7:], SECRET, algorithms=['HS256'])
            if claims.get('role') != 'student': raise ValueError('role')
            g.student_id = claims['sub']
            check_conn = get_db(); check_cur = check_conn.cursor(dictionary=True)
            try:
                check_cur.execute("SELECT status FROM student_accounts WHERE student_id=%s", (g.student_id,))
                account = check_cur.fetchone()
                if not account or account['status'] != 'active':
                    return jsonify({'error':'Tài khoản sinh viên chưa được kích hoạt hoặc đã bị khóa.'}), 403
            finally:
                check_cur.close(); check_conn.close()
        except Exception:
            return jsonify({'error':'Phiên đăng nhập không hợp lệ hoặc đã hết hạn.'}), 401
        return fn(*args, **kwargs)
    return wrapper

@student_auth_bp.post('/register')
def register():
    data = request.get_json(silent=True) or {}
    sid, email, password = (str(data.get(k, '')).strip() for k in ('student_id','email','password'))
    if not sid or not email or len(password) < 8:
        return jsonify({'error':'Cần mã sinh viên, email và mật khẩu tối thiểu 8 ký tự.'}), 400
    if not re.fullmatch(r'[^@\s]+@[^@\s]+\.[^@\s]+', email):
        return jsonify({'error':'Email không hợp lệ.'}), 400
    conn = get_db(); cur = conn.cursor(dictionary=True)
    try:
        cur.execute('SELECT id, name, email FROM students WHERE id=%s', (sid,)); student = cur.fetchone()
        if not student: return jsonify({'error':'Mã sinh viên chưa có trong danh sách do nhà trường quản lý.'}), 404
        if student.get('email') and student['email'].lower() != email.lower():
            return jsonify({'error':'Email không khớp hồ sơ sinh viên. Vui lòng liên hệ quản trị viên.'}), 403
        cur.execute('SELECT student_id FROM student_accounts WHERE student_id=%s OR email=%s', (sid,email))
        if cur.fetchone(): return jsonify({'error':'Mã sinh viên hoặc email đã được đăng ký.'}), 409
        hashed = bcrypt.hashpw(password.encode(), bcrypt.gensalt()).decode()
        cur.execute('INSERT INTO student_accounts(student_id,email,password_hash,status) VALUES(%s,%s,%s,%s)', (sid,email,hashed,'pending'))
        conn.commit()
        return jsonify({'message':'Đăng ký thành công.','status':'pending'}), 201
    except Exception as exc:
        conn.rollback(); print('student register error:', exc)
        return jsonify({'error':'Không thể tạo tài khoản. Hãy kiểm tra migration và cấu hình database.'}), 500
    finally: cur.close(); conn.close()

@student_auth_bp.post('/login')
def login():
    data=request.get_json(silent=True) or {}; email=str(data.get('email','')).strip().lower(); password=str(data.get('password',''))
    conn=get_db(); cur=conn.cursor(dictionary=True)
    try:
        cur.execute('SELECT a.student_id,a.email,a.password_hash,a.status,s.name FROM student_accounts a JOIN students s ON s.id=a.student_id WHERE a.email=%s',(email,)); row=cur.fetchone()
        if not row or not bcrypt.checkpw(password.encode(), row['password_hash'].encode()): return jsonify({'error':'Email hoặc mật khẩu không đúng.'}),401
        if row['status'] != 'active': return jsonify({'error':'Tài khoản chưa được kích hoạt hoặc đã bị khóa.'}),403
        cur.execute('UPDATE student_accounts SET last_login=NOW() WHERE student_id=%s',(row['student_id'],)); conn.commit()
        return jsonify({'token':token_for(row['student_id']),'student':{'id':row['student_id'],'name':row['name'],'email':row['email']}})
    finally: cur.close(); conn.close()

@student_auth_bp.get('/me')
@student_required
def me():
    conn=get_db(); cur=conn.cursor(dictionary=True)
    try:
        cur.execute("SELECT s.id,s.name,s.email,a.status,'student' AS role FROM students s JOIN student_accounts a ON a.student_id=s.id WHERE s.id=%s",(g.student_id,)); row=cur.fetchone()
        if not row: return jsonify({'error':'Không tìm thấy hồ sơ sinh viên.'}),404
        return jsonify(row)
    finally: cur.close(); conn.close()

@student_auth_bp.get('/classes')
@student_required
def my_classes():
    conn=get_db(); cur=conn.cursor(dictionary=True)
    try:
        cur.execute('SELECT c.id,c.name,c.faculty FROM classes c JOIN enrollments e ON e.class_id=c.id WHERE e.student_id=%s ORDER BY c.name',(g.student_id,)); return jsonify(cur.fetchall())
    finally: cur.close(); conn.close()



@student_auth_bp.get('/schedule')
@student_required
def schedule():
    """
    Lấy thời khóa biểu của sinh viên.
    Chuyển TIME và DATE thành chuỗi để Flask trả JSON.
    """
    conn = get_db()
    cur = conn.cursor(dictionary=True)

    try:
        cur.execute('''
            SELECT DISTINCT
                sc.id,
                sc.class_id,
                c.name AS class_name,
                sc.subject_name,
                sc.room,
                sc.day_of_week,
              CAST(sc.start_time AS CHAR) AS start_time,
            CAST(sc.end_time AS CHAR) AS end_time,
            CAST(sc.start_date AS CHAR) AS start_date,
            CAST(sc.end_date AS CHAR) AS end_date,
                sc.teacher_name
            FROM class_schedules sc
            INNER JOIN classes c
                ON c.id = sc.class_id
            INNER JOIN enrollments e
                ON e.class_id = sc.class_id
            WHERE e.student_id = %s
            ORDER BY sc.day_of_week, sc.start_time
        ''', (g.student_id,))

        schedules = cur.fetchall()
        return jsonify(schedules), 200

    except Exception as exc:
        print('Student schedule error:', exc)
        return jsonify({
            'error': 'Không thể tải thời khóa biểu.',
            'detail': str(exc)
        }), 500

    finally:
        cur.close()
        conn.close()



@student_auth_bp.get('/attendance')
@student_required
def my_attendance():
    """Return the existing attendance schema without assuming one column naming convention."""
    conn=get_db(); cur=conn.cursor(dictionary=True)
    try:
        cur.execute('SHOW COLUMNS FROM attendance'); cols={r['Field'] for r in cur.fetchall()}
        sid_col=next((x for x in ('student_id','studentId','id_student') if x in cols),None)
        if not sid_col: return jsonify({'error':'Không xác định được cột mã sinh viên trong bảng attendance.'}),500
        date_col=next((x for x in ('timestamp','attendance_date','date','created_at','time') if x in cols),None)
        status_col=next((x for x in ('status','state','attendance_status') if x in cols),None)
        class_col=next((x for x in ('class_id','classId') if x in cols),None)
        # Column names are selected only from the fixed allow-list above.
        select=['a.`'+sid_col+'` AS student_id']
        select.append('a.`'+date_col+'` AS attendance_time' if date_col else 'NULL AS attendance_time')
        select.append('a.`'+status_col+'` AS status' if status_col else "'present' AS status")
        if 'session' in cols: select.append('a.`session` AS session')
        if 'student_name' in cols: select.append('a.`student_name` AS student_name')
        if class_col: select.append('a.`'+class_col+'` AS class_id')
        sql='SELECT '+','.join(select)+' FROM attendance a WHERE a.`'+sid_col+'`=%s ORDER BY '+('a.`'+date_col+'` DESC' if date_col else '1')
        cur.execute(sql,(g.student_id,)); rows=cur.fetchall()
        if class_col:
            for row in rows:
                if row.get('class_id') is not None:
                    cur.execute('SELECT name FROM classes WHERE id=%s',(row['class_id'],)); item=cur.fetchone(); row['class_name']=item['name'] if item else str(row['class_id'])
                if 'session' in row and row.get('session'):
                    try:
                        cur.execute("""SELECT sa.status FROM session_attendance sa
                          JOIN attendance_sessions ats ON ats.id=sa.session_id
                          WHERE ats.session_code=%s AND sa.student_id=%s LIMIT 1""",(row['session'],g.student_id))
                        status_row=cur.fetchone()
                        if status_row: row['status']=status_row[0] if not isinstance(status_row,dict) else status_row['status']
                    except Exception:
                        pass
        return jsonify(rows)
    finally: cur.close(); conn.close()

@student_auth_bp.get('/grades')
@student_required
def my_grades():
    conn=get_db(); cur=conn.cursor(dictionary=True)
    try:
        cur.execute('SELECT g.class_id,c.name AS class_name,g.attendance,g.midterm,g.final_exam,g.total_score,g.updated_at FROM grades g JOIN enrollments e ON e.student_id=g.student_id AND e.class_id=g.class_id JOIN classes c ON c.id=g.class_id WHERE g.student_id=%s ORDER BY c.name',(g.student_id,))
        return jsonify(cur.fetchall())
    finally: cur.close(); conn.close()

@student_auth_bp.get('/corrections')
@student_required
def my_corrections():
    conn=get_db(); cur=conn.cursor(dictionary=True)
    try:
        cur.execute('SELECT id,attendance_reference,reason,status,reviewer_note,created_at,reviewed_at FROM attendance_corrections WHERE student_id=%s ORDER BY created_at DESC',(g.student_id,))
        return jsonify(cur.fetchall())
    finally: cur.close(); conn.close()

@student_auth_bp.post('/corrections')
@student_required
def create_correction():
    d=request.get_json(silent=True) or {}; ref=str(d.get('attendance_reference','')).strip(); reason=str(d.get('reason','')).strip()
    if not ref or not reason: return jsonify({'error':'Vui lòng chọn bản ghi điểm danh và nhập lý do.'}),400
    conn=get_db(); cur=conn.cursor()
    try:
        cur.execute('INSERT INTO attendance_corrections(student_id,attendance_reference,reason) VALUES(%s,%s,%s)',(g.student_id,ref,reason[:1000])); conn.commit()
        return jsonify({'message':'Đã gửi yêu cầu điều chỉnh điểm danh.','id':cur.lastrowid}),201
    finally: cur.close(); conn.close()

@student_auth_bp.post('/assistant/query')
@student_required
def student_assistant_query():
    d=request.get_json(silent=True) or {}; q=str(d.get('message','')).lower()
    conn=get_db(); cur=conn.cursor(dictionary=True)
    try:
        if any(k in q for k in ('điểm','diem','grade')):
            cur.execute('SELECT AVG(g.total_score) AS avg_score,COUNT(*) AS n FROM grades g WHERE g.student_id=%s',(g.student_id,)); r=cur.fetchone()
            answer=f"Bạn có {int(r['n'] or 0)} bản ghi điểm; điểm trung bình hiện tại là {float(r['avg_score'] or 0):.2f}/10."
        elif any(k in q for k in ('lịch','lich','thời khóa biểu','thoi khoa bieu')):
            cur.execute('SELECT COUNT(*) AS n FROM class_schedules sc JOIN enrollments e ON e.class_id=sc.class_id WHERE e.student_id=%s',(g.student_id,)); n=cur.fetchone()['n']
            answer=f"Thời khóa biểu của bạn hiện có {int(n or 0)} buổi học đã được xếp. Hãy mở mục Thời khóa biểu để xem chi tiết theo từng ngày."
        elif any(k in q for k in ('điểm danh','diem danh','chuyên cần','chuyen can')):
            cur.execute('SELECT COUNT(*) AS n FROM attendance WHERE student_id=%s',(g.student_id,)); n=cur.fetchone()['n']
            answer=f"Hệ thống đang lưu {int(n or 0)} lượt điểm danh của bạn. Bạn có thể xem từng bản ghi trong mục Kết quả điểm danh và gửi yêu cầu điều chỉnh nếu phát hiện sai sót."
        else:
            answer='Xin chào! Tôi có thể hỗ trợ tra cứu điểm, thời khóa biểu và điểm danh của bạn. Với câu hỏi kiến thức, hãy nhập câu hỏi cụ thể; phiên bản hiện tại chưa kết nối mô hình ngôn ngữ hoặc kho tài liệu RAG.'
        return jsonify({'answer':answer,'source':'Dữ liệu học tập của tài khoản sinh viên','mode':'student-assistant'})
    finally: cur.close(); conn.close()
