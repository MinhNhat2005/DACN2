"""Create the first admin from ADMIN_EMAIL and ADMIN_PASSWORD in backend/.env."""
import os, bcrypt
from dotenv import load_dotenv
load_dotenv()
from db import get_db
email=os.getenv('ADMIN_EMAIL','').strip().lower(); password=os.getenv('ADMIN_PASSWORD',''); name=os.getenv('ADMIN_NAME','Quản trị viên hệ thống')
if not email or len(password)<12: raise SystemExit('Hãy đặt ADMIN_EMAIL và ADMIN_PASSWORD (ít nhất 12 ký tự) trong backend/.env trước.')
conn=get_db(); cur=conn.cursor()
try:
 cur.execute("INSERT INTO app_users(email,full_name,role,password_hash,status) VALUES(%s,%s,'admin',%s,'active')",(email,name,bcrypt.hashpw(password.encode(),bcrypt.gensalt()).decode()))
 conn.commit(); print('Đã tạo tài khoản Admin:',email)
except Exception as e:
 conn.rollback(); print('Không tạo được Admin (có thể email đã tồn tại):',e)
finally: cur.close(); conn.close()
