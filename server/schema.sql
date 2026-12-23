-- KSEB Real-Time Electricity Complaint Registration & Technician Tracking System
-- MySQL 8.0+ Schema

CREATE DATABASE IF NOT EXISTS kseb_complaints
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE kseb_complaints;

-- Drop in reverse dependency order when re-running cleanly
SET FOREIGN_KEY_CHECKS = 0;
DROP TABLE IF EXISTS notifications;
DROP TABLE IF EXISTS status_history;
DROP TABLE IF EXISTS complaints;
DROP TABLE IF EXISTS users;
SET FOREIGN_KEY_CHECKS = 1;

-- 1. Users (consumers, section office staff, technicians, admins)
CREATE TABLE users (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  username VARCHAR(64) NOT NULL COMMENT 'Consumer number or staff login ID',
  name VARCHAR(120) NOT NULL,
  phone VARCHAR(20) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  role ENUM('consumer', 'section_office', 'technician', 'admin') NOT NULL DEFAULT 'consumer',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_users_username (username),
  KEY idx_users_role (role)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 2. Complaints
CREATE TABLE complaints (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  code VARCHAR(32) NOT NULL COMMENT 'Unique ticket code, e.g. KSEB-2026-0001',
  consumer_id INT UNSIGNED NOT NULL,
  technician_id INT UNSIGNED NULL,
  fault_type ENUM('no_power', 'voltage_fluctuation', 'transformer_fault', 'line_breakdown') NOT NULL,
  description TEXT NOT NULL,
  photo_path VARCHAR(255) NULL,
  lat DECIMAL(10, 7) NULL,
  lng DECIMAL(10, 7) NULL,
  area VARCHAR(120) NOT NULL,
  status ENUM('registered', 'assigned', 'on_the_way', 'work_in_progress', 'resolved') NOT NULL DEFAULT 'registered',
  eta DATETIME NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  resolved_at TIMESTAMP NULL DEFAULT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_complaints_code (code),
  KEY idx_complaints_consumer (consumer_id),
  KEY idx_complaints_technician (technician_id),
  KEY idx_complaints_status (status),
  KEY idx_complaints_area (area),
  KEY idx_complaints_created_at (created_at),
  CONSTRAINT fk_complaints_consumer
    FOREIGN KEY (consumer_id) REFERENCES users (id)
    ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT fk_complaints_technician
    FOREIGN KEY (technician_id) REFERENCES users (id)
    ON UPDATE CASCADE ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 3. Status History (audit trail for every transition & ETA update)
CREATE TABLE status_history (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  complaint_id INT UNSIGNED NOT NULL,
  status ENUM('registered', 'assigned', 'on_the_way', 'work_in_progress', 'resolved') NOT NULL,
  remark TEXT NULL,
  changed_by INT UNSIGNED NOT NULL,
  at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_status_history_complaint (complaint_id, at),
  KEY idx_status_history_changed_by (changed_by),
  CONSTRAINT fk_status_history_complaint
    FOREIGN KEY (complaint_id) REFERENCES complaints (id)
    ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT fk_status_history_user
    FOREIGN KEY (changed_by) REFERENCES users (id)
    ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 4. Notifications (in-app persistence + stubbed FCM & SMS audit log)
CREATE TABLE notifications (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id INT UNSIGNED NOT NULL,
  complaint_id INT UNSIGNED NULL,
  channel ENUM('in_app', 'fcm', 'sms') NOT NULL,
  message TEXT NOT NULL,
  at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_notifications_user_at (user_id, at),
  KEY idx_notifications_complaint (complaint_id),
  CONSTRAINT fk_notifications_user
    FOREIGN KEY (user_id) REFERENCES users (id)
    ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT fk_notifications_complaint
    FOREIGN KEY (complaint_id) REFERENCES complaints (id)
    ON UPDATE CASCADE ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
