from flask import Flask, jsonify
from flask_cors import CORS
import os
from dotenv import load_dotenv
load_dotenv()
from flask import send_from_directory
from routes.train_routes import train_bp
from routes.recognize_routes import recognize_bp

# import routes
from routes.class_routes import class_bp
from routes.student_routes import student_bp
from routes.attendance_routes import attendance_bp
from routes.history_routes import attendance_history_bp, attendance_export_bp
from routes.stats_routes import stats_bp
app = Flask(__name__)
app.config['MAX_CONTENT_LENGTH'] = 50 * 1024 * 1024
CORS(app, resources={r"/*": {"origins": [x.strip() for x in os.getenv("CORS_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173").split(",") if x.strip()]}}, supports_credentials=False, allow_headers=["Content-Type", "Authorization"], methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"])

# đăng ký routes
app.register_blueprint(class_bp)
app.register_blueprint(student_bp)

@app.route('/images/<path:filename>')
def serve_images(filename):
    return send_from_directory('data/students', filename)

@app.route('/images/<path:filename>')
def get_image(filename):
    return send_from_directory('data/students', filename)

# register routes
app.register_blueprint(train_bp, url_prefix="/api")
app.register_blueprint(recognize_bp, url_prefix="/api")

@app.route("/")
def home():
    return "Face Recognition API is running 🚀"
# attendance
app.register_blueprint(attendance_bp)   

#history
from routes.history_routes import attendance_export_bp
app.register_blueprint(attendance_export_bp)
app.register_blueprint(attendance_history_bp)
@app.route('/history/<path:filename>')
def serve_image(filename):
    return send_from_directory('data/history', filename)

# statistics
app.register_blueprint(stats_bp)

# Student mobile portal (JWT authentication)
from auth_student import student_auth_bp
app.register_blueprint(student_auth_bp)
from role_routes import role_bp
app.register_blueprint(role_bp)

@app.route("/api/health")
def health_check():
    return jsonify({"status": "ok", "service": "AI Smart Attendance API"})

from extended_routes import extended_bp
app.register_blueprint(extended_bp)

if __name__ == "__main__":
    app.run(host=os.getenv("HOST", "127.0.0.1"), port=int(os.getenv("PORT", "5001")), debug=os.getenv("FLASK_DEBUG", "0") == "1")
