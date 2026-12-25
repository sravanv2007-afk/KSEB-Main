-- KSEB Real-Time Electricity Complaint Registration & Technician Tracking System
-- MySQL 8.0+ Seed Data (Multi-Section Office Jurisdiction Edition)
--
-- All seeded accounts (including ALL section offices) share password: Password@123
-- Bcrypt hash generated with server/scripts/hashPassword.js (10 rounds):
-- $2a$10$FcuesbWBAw/DIA5KCGIVT.4rparfYioMWPko/8rCDywSwyPueriqq

USE kseb_complaints;

SET FOREIGN_KEY_CHECKS = 0;
TRUNCATE TABLE notifications;
TRUNCATE TABLE status_history;
TRUNCATE TABLE complaints;
TRUNCATE TABLE users;
TRUNCATE TABLE section_offices;
SET FOREIGN_KEY_CHECKS = 1;

-- 1. Section Offices across Kerala Districts (Ernakulam keeps IDs 1..4 for seeded staff/consumers)
INSERT INTO section_offices (id, district, code, name, areas, phone) VALUES
  -- Ernakulam
  (1,  'Ernakulam',          'KSEB-SEC-EDP', 'Edappally Section Office',       'Edappally, Marottichodu, Changampuzha',     '+91 484 234 1001'),
  (2,  'Ernakulam',          'KSEB-SEC-KKD', 'Kakkanad Section Office',        'Kakkanad, Infopark, Thrikkakara',           '+91 484 242 1002'),
  (3,  'Ernakulam',          'KSEB-SEC-PLV', 'Palarivattom Section Office',    'Palarivattom, Kaloor, Kathrikadavu',        '+91 484 233 1003'),
  (4,  'Ernakulam',          'KSEB-SEC-VYT', 'Vyttila Section Office',         'Vyttila, Panampilly Nagar, Kadavanthra',    '+91 484 230 1004'),
  (5,  'Ernakulam',          'KSEB-SEC-ALV', 'Aluva Section Office',           'Aluva, Desom, Periyar Nagar',               '+91 484 262 1005'),
  -- Thiruvananthapuram
  (6,  'Thiruvananthapuram', 'KSEB-SEC-PTM', 'Pattom Section Office',          'Pattom, Kesavadasapuram, Plamoodu',         '+91 471 244 2001'),
  (7,  'Thiruvananthapuram', 'KSEB-SEC-KZM', 'Kazhakkoottam Section Office',   'Kazhakkoottam, Technopark, Karyavattom',    '+91 471 241 2002'),
  (8,  'Thiruvananthapuram', 'KSEB-SEC-TVM', 'Vazhuthacaud Section Office',    'Vazhuthacaud, Thycaud, Jagathy',            '+91 471 232 2003'),
  -- Kozhikode
  (9,  'Kozhikode',          'KSEB-SEC-NDB', 'Nadakkavu Section Office',       'Nadakkavu, West Hill, Eranhipalam',         '+91 495 276 3001'),
  (10, 'Kozhikode',          'KSEB-SEC-BPR', 'Beypore Section Office',         'Beypore, Cheruvannur, Marad',               '+91 495 241 3002'),
  (11, 'Kozhikode',          'KSEB-SEC-MVR', 'Mavoor Road Section Office',     'Mavoor Road, Arayidathupalam, Pottammal',   '+91 495 274 3003'),
  -- Thrissur
  (12, 'Thrissur',           'KSEB-SEC-TSR', 'Ayyanthole Section Office',      'Ayyanthole, Civil Station, Poothole',       '+91 487 236 4001'),
  (13, 'Thrissur',           'KSEB-SEC-OLR', 'Ollur Section Office',           'Ollur, Marathakkara, Edakkunni',            '+91 487 235 4002'),
  -- Kottayam
  (14, 'Kottayam',           'KSEB-SEC-KTM', 'Kanjikuzhy Section Office',      'Kanjikuzhy, Collectorate, Devalokam',       '+91 481 257 5001'),
  (15, 'Kottayam',           'KSEB-SEC-ETR', 'Ettumanoor Section Office',      'Ettumanoor, Athirampuzha, Peroor',          '+91 481 253 5002'),
  (18, 'Kottayam',           'KSEB-SEC-CHY', 'Changanassery Section Office',   'Changanassery, Perunna, Vazhappally',       '+91 481 242 5003'),
  (19, 'Kottayam',           'KSEB-SEC-PLA', 'Pala Section Office',            'Pala, Lalam, Arunapuram',                   '+91 482 221 5004'),
  (20, 'Kottayam',           'KSEB-SEC-KJP', 'Kanjirappally Section Office',   'Kanjirappally, Ponkunnam, Mundakkayam',     '+91 482 820 5005'),
  (21, 'Kottayam',           'KSEB-SEC-VKM', 'Vaikom Section Office',          'Vaikom, Thalayolaparambu, Kaduthuruthy',    '+91 482 922 5006'),
  (22, 'Kottayam',           'KSEB-SEC-KMK', 'Kumarakom Section Office',       'Kumarakom, Aymanam, Thiruvarppu',           '+91 481 252 5007'),
  (23, 'Kottayam',           'KSEB-SEC-GDN', 'Gandhinagar Section Office',     'Gandhinagar, Arpookara, Medical College',   '+91 481 259 5008'),
  (24, 'Kottayam',           'KSEB-SEC-PMP', 'Pampady Section Office',         'Pampady, Manarcad, Ayarkunnam',             '+91 481 250 5009'),
  (25, 'Kottayam',           'KSEB-SEC-ERT', 'Erattupetta Section Office',     'Erattupetta, Poonjar, Teekoy',              '+91 482 227 5010'),
  -- Kollam
  (16, 'Kollam',             'KSEB-SEC-KLM', 'Chinnakkada Section Office',     'Chinnakkada, Kadappakada, Asramam',         '+91 474 274 6001'),
  (17, 'Kollam',             'KSEB-SEC-KRG', 'Karunagappally Section Office',  'Karunagappally, Oachira, Vallikavu',        '+91 476 262 6002');

-- 2. Users (all 4 roles, scoped to section offices; admin has NULL = all offices)
INSERT INTO users (id, username, name, phone, password_hash, role, section_office_id, created_at) VALUES
  -- Consumers
  (1,  '115566778899',    'Meera Krishnan',  '+91 98470 11223', '$2a$10$FcuesbWBAw/DIA5KCGIVT.4rparfYioMWPko/8rCDywSwyPueriqq', 'consumer',       1, NOW() - INTERVAL 10 DAY),
  (2,  '115566779900',    'Rajesh Menon',    '+91 98470 22334', '$2a$10$FcuesbWBAw/DIA5KCGIVT.4rparfYioMWPko/8rCDywSwyPueriqq', 'consumer',       3, NOW() - INTERVAL 9 DAY),
  (11, '115566770011',    'Divya Nair',      '+91 98470 33445', '$2a$10$FcuesbWBAw/DIA5KCGIVT.4rparfYioMWPko/8rCDywSwyPueriqq', 'consumer',       2, NOW() - INTERVAL 8 DAY),
  (12, '115566770022',    'Nikhil Varma',    '+91 98470 44556', '$2a$10$FcuesbWBAw/DIA5KCGIVT.4rparfYioMWPko/8rCDywSwyPueriqq', 'consumer',       4, NOW() - INTERVAL 7 DAY),
  (14, '115566770033',    'Kavya Mohan',     '+91 98470 55667', '$2a$10$FcuesbWBAw/DIA5KCGIVT.4rparfYioMWPko/8rCDywSwyPueriqq', 'consumer',       18, NOW() - INTERVAL 6 DAY),

  -- Section Office Staff (SAME password: Password@123)
  (3,  'so_edappally',    'Suresh Babu',     '+91 94471 10001', '$2a$10$FcuesbWBAw/DIA5KCGIVT.4rparfYioMWPko/8rCDywSwyPueriqq', 'section_office', 1, NOW() - INTERVAL 30 DAY),
  (7,  'so_kakkanad',     'Biju Thomas',     '+91 94471 10002', '$2a$10$FcuesbWBAw/DIA5KCGIVT.4rparfYioMWPko/8rCDywSwyPueriqq', 'section_office', 2, NOW() - INTERVAL 30 DAY),
  (8,  'so_palarivattom', 'Anitha Kurian',   '+91 94471 10003', '$2a$10$FcuesbWBAw/DIA5KCGIVT.4rparfYioMWPko/8rCDywSwyPueriqq', 'section_office', 3, NOW() - INTERVAL 30 DAY),
  (9,  'so_vyttila',      'Pradeep Menon',   '+91 94471 10004', '$2a$10$FcuesbWBAw/DIA5KCGIVT.4rparfYioMWPko/8rCDywSwyPueriqq', 'section_office', 4, NOW() - INTERVAL 30 DAY),
  (15, 'so_changanassery','Jose Kurian',     '+91 94471 10005', '$2a$10$FcuesbWBAw/DIA5KCGIVT.4rparfYioMWPko/8rCDywSwyPueriqq', 'section_office', 18, NOW() - INTERVAL 30 DAY),

  -- Field Technicians (each assigned to a specific Section Office)
  (4,  'tech_arun',       'Arun Kumar',      '+91 94471 20001', '$2a$10$FcuesbWBAw/DIA5KCGIVT.4rparfYioMWPko/8rCDywSwyPueriqq', 'technician',     1, NOW() - INTERVAL 30 DAY),
  (5,  'tech_deepak',     'Deepak Nair',     '+91 94471 20002', '$2a$10$FcuesbWBAw/DIA5KCGIVT.4rparfYioMWPko/8rCDywSwyPueriqq', 'technician',     2, NOW() - INTERVAL 30 DAY),
  (10, 'tech_vijay',      'Vijay Krishnan',  '+91 94471 20003', '$2a$10$FcuesbWBAw/DIA5KCGIVT.4rparfYioMWPko/8rCDywSwyPueriqq', 'technician',     3, NOW() - INTERVAL 30 DAY),
  (13, 'tech_rahul',      'Rahul Menon',     '+91 94471 20004', '$2a$10$FcuesbWBAw/DIA5KCGIVT.4rparfYioMWPko/8rCDywSwyPueriqq', 'technician',     4, NOW() - INTERVAL 30 DAY),
  (16, 'tech_shibu',      'Shibu Mathew',    '+91 94471 20005', '$2a$10$FcuesbWBAw/DIA5KCGIVT.4rparfYioMWPko/8rCDywSwyPueriqq', 'technician',     18, NOW() - INTERVAL 30 DAY),

  -- Admin (global access across all Section Offices)
  (6,  'admin_kseb',      'Lakshmi Devi',    '+91 94471 30001', '$2a$10$FcuesbWBAw/DIA5KCGIVT.4rparfYioMWPko/8rCDywSwyPueriqq', 'admin',          NULL, NOW() - INTERVAL 30 DAY);

-- 3. Complaints (each strictly mapped to its Section Office & local technician)
INSERT INTO complaints
  (id, code, consumer_id, section_office_id, technician_id, fault_type, description, photo_path, lat, lng, area, status, eta, created_at, resolved_at)
VALUES
  (
    1, 'KSEB-2026-0001', 1, 1, NULL,
    'no_power',
    'Complete power outage in Lane 4 near Edappally Toll Junction since morning.',
    NULL, 10.0261000, 76.3125000, 'Edappally',
    'registered', NULL,
    NOW() - INTERVAL 2 HOUR, NULL
  ),
  (
    2, 'KSEB-2026-0002', 11, 2, 5,
    'voltage_fluctuation',
    'Severe voltage drop and flickering lights affecting residential apartments near Civil Station.',
    NULL, 10.0159000, 76.3419000, 'Kakkanad',
    'assigned', NOW() + INTERVAL 2 HOUR,
    NOW() - INTERVAL 3 HOUR, NULL
  ),
  (
    3, 'KSEB-2026-0003', 2, 3, 10,
    'line_breakdown',
    'Low-tension overhead conductor snapped after heavy wind near Palarivattom pipeline road.',
    NULL, 10.0014000, 76.3065000, 'Palarivattom',
    'on_the_way', NOW() + INTERVAL 1 HOUR,
    NOW() - INTERVAL 4 HOUR, NULL
  ),
  (
    4, 'KSEB-2026-0004', 2, 3, 10,
    'transformer_fault',
    'Sparks and humming noise observed from 100kVA distribution transformer opposite Kaloor bus stand.',
    NULL, 9.9949000, 76.2999000, 'Kaloor',
    'work_in_progress', NOW() + INTERVAL 45 MINUTE,
    NOW() - INTERVAL 5 HOUR, NULL
  ),
  (
    5, 'KSEB-2026-0005', 12, 4, 13,
    'no_power',
    'Blown fuse on feeder pillar serving Panampilly Nagar 7th Cross Road.',
    NULL, 9.9619000, 76.2974000, 'Panampilly Nagar',
    'resolved', NOW() - INTERVAL 26 HOUR,
    NOW() - INTERVAL 28 HOUR, NOW() - INTERVAL 25 HOUR
  ),
  (
    6, 'KSEB-2026-0006', 12, 4, 13,
    'voltage_fluctuation',
    'Single-phase failure causing low voltage for shops near Vyttila Mobility Hub.',
    NULL, 9.9679000, 76.3204000, 'Vyttila',
    'resolved', NOW() - INTERVAL 14 HOUR,
    NOW() - INTERVAL 18 HOUR, NOW() - INTERVAL 13 HOUR
  ),
  (
    7, 'KSEB-2026-0007', 14, 18, NULL,
    'no_power',
    'Power supply interrupted along Perunna Junction near Changanassery bus stand.',
    NULL, 9.4426000, 76.5396000, 'Changanassery',
    'registered', NULL,
    NOW() - INTERVAL 1 HOUR, NULL
  );

-- 4. Status History
INSERT INTO status_history (complaint_id, status, remark, changed_by, at) VALUES
  (1, 'registered', 'Complaint registered by consumer (Edappally).', 1, NOW() - INTERVAL 2 HOUR),

  (2, 'registered', 'Complaint registered by consumer (Kakkanad).', 11, NOW() - INTERVAL 3 HOUR),
  (2, 'assigned', 'Assigned to technician Deepak Nair (+91 94471 20002).', 7, NOW() - INTERVAL 150 MINUTE),

  (3, 'registered', 'Complaint registered by consumer (Palarivattom).', 2, NOW() - INTERVAL 4 HOUR),
  (3, 'assigned', 'Assigned to technician Vijay Krishnan (+91 94471 20003).', 8, NOW() - INTERVAL 3 HOUR),
  (3, 'on_the_way', 'Team departed Palarivattom section office with conductor kit.', 10, NOW() - INTERVAL 90 MINUTE),

  (4, 'registered', 'Complaint registered by consumer (Kaloor).', 2, NOW() - INTERVAL 5 HOUR),
  (4, 'assigned', 'Urgent transformer crew assigned to Vijay Krishnan.', 8, NOW() - INTERVAL 4 HOUR),
  (4, 'on_the_way', 'Heading to Kaloor transformer yard.', 10, NOW() - INTERVAL 3 HOUR),
  (4, 'work_in_progress', 'Feeder isolated; replacing damaged bushing and testing oil level.', 10, NOW() - INTERVAL 75 MINUTE),

  (5, 'registered', 'Complaint registered by consumer (Panampilly Nagar).', 12, NOW() - INTERVAL 28 HOUR),
  (5, 'assigned', 'Assigned to Rahul Menon.', 9, NOW() - INTERVAL 27 HOUR),
  (5, 'work_in_progress', 'Inspecting feeder pillar fuse unit.', 13, NOW() - INTERVAL 26 HOUR),
  (5, 'resolved', 'Replaced blown HRC fuse and verified normal 230V supply.', 13, NOW() - INTERVAL 25 HOUR),

  (6, 'registered', 'Complaint registered by consumer (Vyttila).', 12, NOW() - INTERVAL 18 HOUR),
  (6, 'assigned', 'Assigned to Rahul Menon.', 9, NOW() - INTERVAL 17 HOUR),
  (6, 'on_the_way', 'En route to Vyttila Mobility Hub.', 13, NOW() - INTERVAL 15 HOUR),
  (6, 'resolved', 'Restored loose R-phase jumper on pole #V-28; voltage stabilized.', 13, NOW() - INTERVAL 13 HOUR),

  (7, 'registered', 'Complaint registered by consumer (Changanassery) and routed to Changanassery Section Office.', 14, NOW() - INTERVAL 1 HOUR);

-- 5. Sample Notifications
INSERT INTO notifications (user_id, complaint_id, channel, message, at) VALUES
  (1,  1, 'in_app', 'Your KSEB complaint KSEB-2026-0001 (Edappally) has been sent to Edappally Section Office.', NOW() - INTERVAL 2 HOUR),
  (3,  1, 'in_app', 'New complaint KSEB-2026-0001 reported in Edappally (no power).', NOW() - INTERVAL 2 HOUR),
  (11, 2, 'in_app', 'Update on KSEB-2026-0002: Technician Deepak Nair (+91 94471 20002) is assigned.', NOW() - INTERVAL 150 MINUTE),
  (5,  2, 'in_app', 'Job assigned: KSEB-2026-0002 at Kakkanad. Fault: voltage fluctuation.', NOW() - INTERVAL 150 MINUTE),
  (2,  3, 'in_app', 'Status update for KSEB-2026-0003: Vijay Krishnan is on the way to Palarivattom.', NOW() - INTERVAL 90 MINUTE),
  (2,  4, 'in_app', 'Status update for KSEB-2026-0004: Repair work is in progress at Kaloor.', NOW() - INTERVAL 75 MINUTE),
  (12, 5, 'in_app', 'Your KSEB complaint KSEB-2026-0005 has been resolved by Vyttila Section Office.', NOW() - INTERVAL 25 HOUR),
  (12, 6, 'in_app', 'Your KSEB complaint KSEB-2026-0006 has been resolved by Vyttila Section Office.', NOW() - INTERVAL 13 HOUR),
  (14, 7, 'in_app', 'Your KSEB complaint KSEB-2026-0007 (Changanassery) has been routed to Changanassery Section Office.', NOW() - INTERVAL 1 HOUR),
  (15, 7, 'in_app', 'New complaint KSEB-2026-0007 reported in Changanassery (no power).', NOW() - INTERVAL 1 HOUR);
