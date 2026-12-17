-- 004: complete academic management, notifications, attendance sessions and AI learning resources
USE dacn1;

CREATE TABLE IF NOT EXISTS faculties (
 id BIGINT AUTO_INCREMENT PRIMARY KEY, code VARCHAR(40) NOT NULL UNIQUE,
 name VARCHAR(190) NOT NULL, created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS departments (
 id BIGINT AUTO_INCREMENT PRIMARY KEY, faculty_id BIGINT NULL,
 code VARCHAR(40) NOT NULL UNIQUE, name VARCHAR(190) NOT NULL,
 created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
 CONSTRAINT fk_department_faculty FOREIGN KEY(faculty_id) REFERENCES faculties(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS subjects (
 id BIGINT AUTO_INCREMENT PRIMARY KEY, code VARCHAR(40) NOT NULL UNIQUE,
 name VARCHAR(190) NOT NULL, credits TINYINT UNSIGNED NOT NULL DEFAULT 3,
 description TEXT NULL, created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS course_sections (
 id BIGINT AUTO_INCREMENT PRIMARY KEY, subject_id BIGINT NOT NULL,
 class_id VARCHAR(100) NOT NULL, section_code VARCHAR(60) NOT NULL,
 semester VARCHAR(40) NOT NULL, school_year VARCHAR(20) NOT NULL,
 capacity INT NOT NULL DEFAULT 60, status ENUM('open','closed') NOT NULL DEFAULT 'open',
 created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
 UNIQUE KEY uq_section_code(section_code),
 CONSTRAINT fk_section_subject FOREIGN KEY(subject_id) REFERENCES subjects(id) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS section_students (
 id BIGINT AUTO_INCREMENT PRIMARY KEY, section_id BIGINT NOT NULL, student_id VARCHAR(100) NOT NULL,
 UNIQUE KEY uq_section_student(section_id,student_id),
 CONSTRAINT fk_ss_section FOREIGN KEY(section_id) REFERENCES course_sections(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS system_notifications (
 id BIGINT AUTO_INCREMENT PRIMARY KEY, audience ENUM('all','students','lecturers','class') NOT NULL DEFAULT 'all',
 class_id VARCHAR(100) NULL, title VARCHAR(190) NOT NULL, body TEXT NOT NULL,
 created_by BIGINT NULL, created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
 CONSTRAINT fk_notice_user FOREIGN KEY(created_by) REFERENCES app_users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS learning_documents (
 id BIGINT AUTO_INCREMENT PRIMARY KEY, title VARCHAR(255) NOT NULL,
 subject_id BIGINT NULL, class_id VARCHAR(100) NULL, uploaded_by BIGINT NULL,
 original_name VARCHAR(255) NOT NULL, mime_type VARCHAR(120) NULL,
 extracted_text LONGTEXT NOT NULL, created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
 CONSTRAINT fk_doc_subject FOREIGN KEY(subject_id) REFERENCES subjects(id) ON DELETE SET NULL,
 CONSTRAINT fk_doc_user FOREIGN KEY(uploaded_by) REFERENCES app_users(id) ON DELETE SET NULL,
 FULLTEXT KEY ft_learning_text(extracted_text)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS assistant_messages (
 id BIGINT AUTO_INCREMENT PRIMARY KEY, owner_type ENUM('staff','student') NOT NULL,
 owner_id VARCHAR(100) NOT NULL, role ENUM('user','assistant') NOT NULL,
 content TEXT NOT NULL, created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
 INDEX idx_assistant_owner(owner_type,owner_id,created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS attendance_sessions (
 id BIGINT AUTO_INCREMENT PRIMARY KEY, class_id VARCHAR(100) NOT NULL,
 lecturer_user_id BIGINT NOT NULL, title VARCHAR(190) NOT NULL,
 session_code VARCHAR(100) NOT NULL UNIQUE,
 starts_at DATETIME NOT NULL, ends_at DATETIME NULL,
 status ENUM('open','closed') NOT NULL DEFAULT 'open',
 created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
 CONSTRAINT fk_session_lecturer FOREIGN KEY(lecturer_user_id) REFERENCES app_users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS session_attendance (
 id BIGINT AUTO_INCREMENT PRIMARY KEY, session_id BIGINT NOT NULL,
 student_id VARCHAR(100) NOT NULL,
 status ENUM('present','late','absent','excused') NOT NULL DEFAULT 'present',
 method ENUM('face','manual') NOT NULL DEFAULT 'manual',
 note VARCHAR(500) NULL, marked_at DATETIME DEFAULT CURRENT_TIMESTAMP,
 UNIQUE KEY uq_session_student(session_id,student_id),
 CONSTRAINT fk_sa_session FOREIGN KEY(session_id) REFERENCES attendance_sessions(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS student_learning_documents (
 id BIGINT AUTO_INCREMENT PRIMARY KEY, student_id VARCHAR(100) NOT NULL,
 title VARCHAR(255) NOT NULL, original_name VARCHAR(255) NOT NULL,
 extracted_text LONGTEXT NOT NULL, created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
 INDEX idx_student_doc_owner(student_id,created_at),
 FULLTEXT KEY ft_student_learning_text(extracted_text)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
