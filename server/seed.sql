-- KSEB Real-Time Electricity Complaint Registration & Technician Tracking System
-- MySQL 8.0+ Seed Data
--
-- All seeded accounts share the password: Password@123
-- Bcrypt hash generated with server/scripts/hashPassword.js (10 rounds):
-- $2a$10$FcuesbWBAw/DIA5KCGIVT.4rparfYioMWPko/8rCDywSwyPueriqq

USE kseb_complaints;

SET FOREIGN_KEY_CHECKS = 0;
TRUNCATE TABLE notifications;
TRUNCATE TABLE status_history;
TRUNCATE TABLE complaints;
TRUNCATE TABLE users;
SET FOREIGN_KEY_CHECKS = 1;

-- 1. Users (all 4 roles)
INSERT INTO users (id, username, name, phone, password_hash, role, created_at) VALUES
  (1, '115566778899', 'Meera Krishnan', '+91 98470 11223', '$2a$10$FcuesbWBAw/DIA5KCGIVT.4rparfYioMWPko/8rCDywSwyPueriqq', 'consumer', NOW() - INTERVAL 10 DAY),
  (2, '115566779900', 'Rajesh Menon',   '+91 98470 22334', '$2a$10$FcuesbWBAw/DIA5KCGIVT.4rparfYioMWPko/8rCDywSwyPueriqq', 'consumer', NOW() - INTERVAL 9 DAY),
  (3, 'so_edappally', 'Suresh Babu',    '+91 94471 10001', '$2a$10$FcuesbWBAw/DIA5KCGIVT.4rparfYioMWPko/8rCDywSwyPueriqq', 'section_office', NOW() - INTERVAL 30 DAY),
  (4, 'tech_arun',    'Arun Kumar',     '+91 94471 20001', '$2a$10$FcuesbWBAw/DIA5KCGIVT.4rparfYioMWPko/8rCDywSwyPueriqq', 'technician', NOW() - INTERVAL 30 DAY),
  (5, 'tech_deepak',  'Deepak Nair',    '+91 94471 20002', '$2a$10$FcuesbWBAw/DIA5KCGIVT.4rparfYioMWPko/8rCDywSwyPueriqq', 'technician', NOW() - INTERVAL 30 DAY),
  (6, 'admin_kseb',   'Lakshmi Devi',   '+91 94471 30001', '$2a$10$FcuesbWBAw/DIA5KCGIVT.4rparfYioMWPko/8rCDywSwyPueriqq', 'admin', NOW() - INTERVAL 30 DAY);

-- 2. Complaints (sample covering all fault types & statuses around Kochi, Kerala)
INSERT INTO complaints
  (id, code, consumer_id, technician_id, fault_type, description, photo_path, lat, lng, area, status, eta, created_at, resolved_at)
VALUES
  (
    1, 'KSEB-2026-0001', 1, NULL,
    'no_power',
    'Complete power outage in Lane 4 near Edappally Toll Junction since morning.',
    NULL, 10.0261000, 76.3125000, 'Edappally',
    'registered', NULL,
    NOW() - INTERVAL 2 HOUR, NULL
  ),
  (
    2, 'KSEB-2026-0002', 1, 4,
    'voltage_fluctuation',
    'Severe voltage drop and flickering lights affecting residential apartments near Civil Station.',
    NULL, 10.0159000, 76.3419000, 'Kakkanad',
    'assigned', NOW() + INTERVAL 2 HOUR,
    NOW() - INTERVAL 3 HOUR, NULL
  ),
  (
    3, 'KSEB-2026-0003', 2, 5,
    'line_breakdown',
    'Low-tension overhead conductor snapped after heavy wind near Palarivattom pipeline road.',
    NULL, 10.0014000, 76.3065000, 'Palarivattom',
    'on_the_way', NOW() + INTERVAL 1 HOUR,
    NOW() - INTERVAL 4 HOUR, NULL
  ),
  (
    4, 'KSEB-2026-0004', 2, 4,
    'transformer_fault',
    'Sparks and humming noise observed from 100kVA distribution transformer opposite Kaloor bus stand.',
    NULL, 9.9949000, 76.2999000, 'Kaloor',
    'work_in_progress', NOW() + INTERVAL 45 MINUTE,
    NOW() - INTERVAL 5 HOUR, NULL
  ),
  (
    5, 'KSEB-2026-0005', 1, 4,
    'no_power',
    'Blown fuse on feeder pillar serving Panampilly Nagar 7th Cross Road.',
    NULL, 9.9619000, 76.2974000, 'Panampilly Nagar',
    'resolved', NOW() - INTERVAL 26 HOUR,
    NOW() - INTERVAL 28 HOUR, NOW() - INTERVAL 25 HOUR
  ),
  (
    6, 'KSEB-2026-0006', 2, 5,
    'voltage_fluctuation',
    'Single-phase failure causing low voltage for shops near Vyttila Mobility Hub.',
    NULL, 9.9679000, 76.3204000, 'Vyttila',
    'resolved', NOW() - INTERVAL 14 HOUR,
    NOW() - INTERVAL 18 HOUR, NOW() - INTERVAL 13 HOUR
  );

-- 3. Status History
INSERT INTO status_history (complaint_id, status, remark, changed_by, at) VALUES
  (1, 'registered', 'Complaint registered by consumer (Edappally).', 1, NOW() - INTERVAL 2 HOUR),

  (2, 'registered', 'Complaint registered by consumer (Kakkanad).', 1, NOW() - INTERVAL 3 HOUR),
  (2, 'assigned', 'Assigned to technician Arun Kumar (+91 94471 20001).', 3, NOW() - INTERVAL 150 MINUTE),

  (3, 'registered', 'Complaint registered by consumer (Palarivattom).', 2, NOW() - INTERVAL 4 HOUR),
  (3, 'assigned', 'Assigned to technician Deepak Nair (+91 94471 20002).', 3, NOW() - INTERVAL 3 HOUR),
  (3, 'on_the_way', 'Team departed section office with safety gear and conductor kit.', 5, NOW() - INTERVAL 90 MINUTE),

  (4, 'registered', 'Complaint registered by consumer (Kaloor).', 2, NOW() - INTERVAL 5 HOUR),
  (4, 'assigned', 'Urgent transformer crew assigned to Arun Kumar.', 3, NOW() - INTERVAL 4 HOUR),
  (4, 'on_the_way', 'Heading to Kaloor transformer yard.', 4, NOW() - INTERVAL 3 HOUR),
  (4, 'work_in_progress', 'Feeder isolated; replacing damaged bushing and testing oil level.', 4, NOW() - INTERVAL 75 MINUTE),

  (5, 'registered', 'Complaint registered by consumer (Panampilly Nagar).', 1, NOW() - INTERVAL 28 HOUR),
  (5, 'assigned', 'Assigned to Arun Kumar.', 3, NOW() - INTERVAL 27 HOUR),
  (5, 'work_in_progress', 'Inspecting feeder pillar fuse unit.', 4, NOW() - INTERVAL 26 HOUR),
  (5, 'resolved', 'Replaced blown HRC fuse and verified normal 230V supply.', 4, NOW() - INTERVAL 25 HOUR),

  (6, 'registered', 'Complaint registered by consumer (Vyttila).', 2, NOW() - INTERVAL 18 HOUR),
  (6, 'assigned', 'Assigned to Deepak Nair.', 3, NOW() - INTERVAL 17 HOUR),
  (6, 'on_the_way', 'En route to Vyttila Mobility Hub.', 5, NOW() - INTERVAL 15 HOUR),
  (6, 'resolved', 'Restored loose R-phase jumper on pole #V-28; voltage stabilized.', 5, NOW() - INTERVAL 13 HOUR);

-- 4. Sample Notifications
INSERT INTO notifications (user_id, complaint_id, channel, message, at) VALUES
  (1, 1, 'in_app', 'Your KSEB complaint KSEB-2026-0001 (Edappally) has been registered. We will assign a technician shortly.', NOW() - INTERVAL 2 HOUR),
  (1, 1, 'sms',    'Your KSEB complaint KSEB-2026-0001 (Edappally) has been registered.', NOW() - INTERVAL 2 HOUR),
  (3, 1, 'in_app', 'New complaint KSEB-2026-0001 reported in Edappally (no power).', NOW() - INTERVAL 2 HOUR),
  (1, 2, 'in_app', 'Update on KSEB-2026-0002: Technician Arun Kumar (+91 94471 20001) is assigned.', NOW() - INTERVAL 150 MINUTE),
  (4, 2, 'in_app', 'Job assigned: KSEB-2026-0002 at Kakkanad. Fault: voltage fluctuation.', NOW() - INTERVAL 150 MINUTE),
  (4, 2, 'fcm',    'Job assigned: KSEB-2026-0002 at Kakkanad.', NOW() - INTERVAL 150 MINUTE),
  (2, 3, 'in_app', 'Status update for KSEB-2026-0003: Deepak Nair is on the way to Palarivattom.', NOW() - INTERVAL 90 MINUTE),
  (2, 4, 'in_app', 'Status update for KSEB-2026-0004: Repair work is in progress at Kaloor.', NOW() - INTERVAL 75 MINUTE),
  (1, 5, 'in_app', 'Your KSEB complaint KSEB-2026-0005 has been resolved. Remark: Replaced blown HRC fuse and verified normal 230V supply.', NOW() - INTERVAL 25 HOUR),
  (2, 6, 'in_app', 'Your KSEB complaint KSEB-2026-0006 has been resolved. Remark: Restored loose R-phase jumper on pole #V-28.', NOW() - INTERVAL 13 HOUR);
