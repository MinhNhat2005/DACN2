-- Role-based staff accounts and academic management. Backup dacn1 before applying.
CREATE TABLE IF NOT EXISTS app_users (
 id BIGINT AUTO_INCREMENT PRIMARY KEY, email VARCHAR(190) NOT NULL UNIQUE,
 full_name VARCHAR(190) NOT NULL, role ENUM('admin','lecturer') NOT NULL,
 password_hash VARCHAR(255) NOT NULL, status ENUM('active','locked') NOT NULL DEFAULT 'active',
 created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP, last_login DATETIME NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE IF NOT EXISTS lecturer_profiles (
 id BIGINT AUTO_INCREMENT PRIMARY KEY, user_id BIGINT NOT NULL UNIQUE,
 lecturer_code VARCHAR(60) NOT NULL UNIQUE, department VARCHAR(190) DEFAULT '',
 CONSTRAINT fk_lecturer_user FOREIGN KEY(user_id) REFERENCES app_users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE IF NOT EXISTS teaching_assignments (
 id BIGINT AUTO_INCREMENT PRIMARY KEY, lecturer_user_id BIGINT NOT NULL, class_id VARCHAR(100) NOT NULL,
 created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
 UNIQUE KEY uq_lecturer_class(lecturer_user_id,class_id),
 CONSTRAINT fk_assignment_user FOREIGN KEY(lecturer_user_id) REFERENCES app_users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE IF NOT EXISTS class_schedules (
 id BIGINT AUTO_INCREMENT PRIMARY KEY, class_id VARCHAR(100) NOT NULL,
 subject_name VARCHAR(190) NOT NULL, room VARCHAR(80) DEFAULT '', day_of_week TINYINT NOT NULL,
 start_time TIME NOT NULL, end_time TIME NOT NULL, start_date DATE NULL, end_date DATE NULL,
 lecturer_user_id BIGINT NULL, teacher_name VARCHAR(190) DEFAULT '',
 created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
 CONSTRAINT fk_schedule_lecturer FOREIGN KEY(lecturer_user_id) REFERENCES app_users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
-- Migration 002 may already have created class_schedules; add lecturer ownership without dropping existing rows.
ALTER TABLE class_schedules ADD COLUMN IF NOT EXISTS lecturer_user_id BIGINT NULL;
CREATE TABLE IF NOT EXISTS grades (
 id BIGINT AUTO_INCREMENT PRIMARY KEY, student_id VARCHAR(100) NOT NULL, class_id VARCHAR(100) NOT NULL,
 attendance DECIMAL(4,2) NOT NULL DEFAULT 0, midterm DECIMAL(4,2) NOT NULL DEFAULT 0,
 final_exam DECIMAL(4,2) NOT NULL DEFAULT 0, total_score DECIMAL(4,2) NOT NULL DEFAULT 0,
 updated_by BIGINT NULL, updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
 UNIQUE KEY uq_grade_student_class(student_id,class_id),
 CONSTRAINT fk_grade_updater FOREIGN KEY(updated_by) REFERENCES app_users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
