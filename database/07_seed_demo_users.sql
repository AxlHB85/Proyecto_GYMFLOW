USE gymflow;
SET NAMES utf8mb4;

SET @demo_password_hash = '$2y$12$xOX0YD9qIuPeSNWpfSSlLuDRZq2cP/K0Qi.AO0O3Iw6Q7oVnFL9vq';

START TRANSACTION;

CREATE TEMPORARY TABLE demo_user_candidates (
  slot INT NOT NULL,
  role_name VARCHAR(20) NOT NULL,
  username VARCHAR(80) NOT NULL UNIQUE,
  full_name VARCHAR(150) NOT NULL,
  phone VARCHAR(20) NULL,
  document_id VARCHAR(20) NULL,
  birth_date DATE NULL,
  email VARCHAR(150) NULL,
  discipline VARCHAR(100) NULL,
  license_number VARCHAR(50) NULL,
  PRIMARY KEY (role_name, slot)
);

INSERT INTO demo_user_candidates
  (slot, role_name, username, full_name, phone, document_id, birth_date, email, discipline, license_number)
VALUES
  (2, 'Admin', 'gym_admin_02', 'Laura Campos', NULL, NULL, NULL, NULL, NULL, NULL),
  (3, 'Admin', 'gym_admin_03', 'Andrés Jiménez', NULL, NULL, NULL, NULL, NULL, NULL),
  (2, 'Coach', 'gym_coach_02', 'Andrea Solano', '8888-0202', NULL, NULL, NULL, 'Pilates', 'GF-COACH-02'),
  (3, 'Coach', 'gym_coach_03', 'Diego Mora', '8888-0203', NULL, NULL, NULL, 'Entrenamiento funcional', 'GF-COACH-03'),
  (4, 'Coach', 'gym_coach_04', 'Valeria Jiménez', '8888-0204', NULL, NULL, NULL, 'Zumba', 'GF-COACH-04'),
  (5, 'Coach', 'gym_coach_05', 'Esteban Rojas', '8888-0205', NULL, NULL, NULL, 'CrossFit', 'GF-COACH-05'),
  (6, 'Coach', 'gym_coach_06', 'Natalia Castillo', '8888-0206', NULL, NULL, NULL, 'Yoga', 'GF-COACH-06'),
  (7, 'Coach', 'gym_coach_07', 'José Vargas', '8888-0207', NULL, NULL, NULL, 'Natación', 'GF-COACH-07'),
  (8, 'Coach', 'gym_coach_08', 'Camila Fernández', '8888-0208', NULL, NULL, NULL, 'Spinning', 'GF-COACH-08'),
  (9, 'Coach', 'gym_coach_09', 'Luis Herrera', '8888-0209', NULL, NULL, NULL, 'Fuerza', 'GF-COACH-09'),
  (10, 'Coach', 'gym_coach_10', 'Sofía Rodríguez', '8888-0210', NULL, NULL, NULL, 'Cardio', 'GF-COACH-10'),
  (2, 'Member', 'gym_socio_02', 'Daniela Gutiérrez', '8888-0302', 'DEMO-0002', '1993-03-14', 'gymflow.socio02@example.test', NULL, NULL),
  (3, 'Member', 'gym_socio_03', 'Pablo Rojas', '8888-0303', 'DEMO-0003', '1992-06-22', 'gymflow.socio03@example.test', NULL, NULL),
  (4, 'Member', 'gym_socio_04', 'Sofía Vargas', '8888-0304', 'DEMO-0004', '1995-02-08', 'gymflow.socio04@example.test', NULL, NULL),
  (5, 'Member', 'gym_socio_05', 'Andrés Chaves', '8888-0305', 'DEMO-0005', '1990-11-19', 'gymflow.socio05@example.test', NULL, NULL),
  (6, 'Member', 'gym_socio_06', 'Gabriela Arias', '8888-0306', 'DEMO-0006', '1997-04-03', 'gymflow.socio06@example.test', NULL, NULL),
  (7, 'Member', 'gym_socio_07', 'José Sandí', '8888-0307', 'DEMO-0007', '1991-08-27', 'gymflow.socio07@example.test', NULL, NULL),
  (8, 'Member', 'gym_socio_08', 'Mariana Campos', '8888-0308', 'DEMO-0008', '1994-01-11', 'gymflow.socio08@example.test', NULL, NULL),
  (9, 'Member', 'gym_socio_09', 'Felipe Solís', '8888-0309', 'DEMO-0009', '1989-12-05', 'gymflow.socio09@example.test', NULL, NULL),
  (10, 'Member', 'gym_socio_10', 'Valentina Jiménez', '8888-0310', 'DEMO-0010', '1996-07-16', 'gymflow.socio10@example.test', NULL, NULL),
  (11, 'Member', 'gym_socio_11', 'Diego Alfaro', '8888-0311', 'DEMO-0011', '1993-09-25', 'gymflow.socio11@example.test', NULL, NULL),
  (12, 'Member', 'gym_socio_12', 'Camila León', '8888-0312', 'DEMO-0012', '1998-05-07', 'gymflow.socio12@example.test', NULL, NULL),
  (13, 'Member', 'gym_socio_13', 'Sebastián Mora', '8888-0313', 'DEMO-0013', '1991-02-21', 'gymflow.socio13@example.test', NULL, NULL),
  (14, 'Member', 'gym_socio_14', 'Natalia Pacheco', '8888-0314', 'DEMO-0014', '1995-10-12', 'gymflow.socio14@example.test', NULL, NULL),
  (15, 'Member', 'gym_socio_15', 'Juan Carlos Vega', '8888-0315', 'DEMO-0015', '1988-03-30', 'gymflow.socio15@example.test', NULL, NULL),
  (16, 'Member', 'gym_socio_16', 'Isabella Herrera', '8888-0316', 'DEMO-0016', '1999-06-01', 'gymflow.socio16@example.test', NULL, NULL),
  (17, 'Member', 'gym_socio_17', 'Mateo Castro', '8888-0317', 'DEMO-0017', '1992-12-17', 'gymflow.socio17@example.test', NULL, NULL),
  (18, 'Member', 'gym_socio_18', 'Lucía Navarro', '8888-0318', 'DEMO-0018', '1996-04-28', 'gymflow.socio18@example.test', NULL, NULL),
  (19, 'Member', 'gym_socio_19', 'Tomás Brenes', '8888-0319', 'DEMO-0019', '1990-07-09', 'gymflow.socio19@example.test', NULL, NULL),
  (20, 'Member', 'gym_socio_20', 'Emma Quesada', '8888-0320', 'DEMO-0020', '1997-01-26', 'gymflow.socio20@example.test', NULL, NULL),
  (21, 'Member', 'gym_socio_21', 'Daniel Cordero', '8888-0321', 'DEMO-0021', '1989-05-13', 'gymflow.socio21@example.test', NULL, NULL),
  (22, 'Member', 'gym_socio_22', 'Paula Ramírez', '8888-0322', 'DEMO-0022', '1994-08-04', 'gymflow.socio22@example.test', NULL, NULL),
  (23, 'Member', 'gym_socio_23', 'Santiago Ruiz', '8888-0323', 'DEMO-0023', '1991-11-23', 'gymflow.socio23@example.test', NULL, NULL),
  (24, 'Member', 'gym_socio_24', 'Ana Sofía Hidalgo', '8888-0324', 'DEMO-0024', '1998-09-18', 'gymflow.socio24@example.test', NULL, NULL),
  (25, 'Member', 'gym_socio_25', 'Gabriel Fernández', '8888-0325', 'DEMO-0025', '1993-01-06', 'gymflow.socio25@example.test', NULL, NULL),
  (26, 'Member', 'gym_socio_26', 'Emilia Soto', '8888-0326', 'DEMO-0026', '1995-12-29', 'gymflow.socio26@example.test', NULL, NULL),
  (27, 'Member', 'gym_socio_27', 'Joaquín Méndez', '8888-0327', 'DEMO-0027', '1990-04-15', 'gymflow.socio27@example.test', NULL, NULL),
  (28, 'Member', 'gym_socio_28', 'Laura Calvo', '8888-0328', 'DEMO-0028', '1997-10-02', 'gymflow.socio28@example.test', NULL, NULL),
  (29, 'Member', 'gym_socio_29', 'Samuel Acuña', '8888-0329', 'DEMO-0029', '1988-08-11', 'gymflow.socio29@example.test', NULL, NULL),
  (30, 'Member', 'gym_socio_30', 'Martina Vargas', '8888-0330', 'DEMO-0030', '1996-02-19', 'gymflow.socio30@example.test', NULL, NULL),
  (31, 'Member', 'gym_socio_31', 'Nicolás Umaña', '8888-0331', 'DEMO-0031', '1992-07-24', 'gymflow.socio31@example.test', NULL, NULL),
  (32, 'Member', 'gym_socio_32', 'Elena Villalobos', '8888-0332', 'DEMO-0032', '1994-09-09', 'gymflow.socio32@example.test', NULL, NULL),
  (33, 'Member', 'gym_socio_33', 'Adrián Bolaños', '8888-0333', 'DEMO-0033', '1991-01-31', 'gymflow.socio33@example.test', NULL, NULL),
  (34, 'Member', 'gym_socio_34', 'Sara Sanabria', '8888-0334', 'DEMO-0034', '1998-03-20', 'gymflow.socio34@example.test', NULL, NULL),
  (35, 'Member', 'gym_socio_35', 'David Montero', '8888-0335', 'DEMO-0035', '1989-10-07', 'gymflow.socio35@example.test', NULL, NULL),
  (36, 'Member', 'gym_socio_36', 'Renata Solano', '8888-0336', 'DEMO-0036', '1995-06-14', 'gymflow.socio36@example.test', NULL, NULL),
  (37, 'Member', 'gym_socio_37', 'Bruno Araya', '8888-0337', 'DEMO-0037', '1993-12-03', 'gymflow.socio37@example.test', NULL, NULL);

SET @admin_count = (SELECT COUNT(*) FROM users JOIN roles ON roles.id = users.role_id WHERE roles.name = 'Admin');
SET @coach_count = (SELECT COUNT(*) FROM users JOIN roles ON roles.id = users.role_id WHERE roles.name = 'Coach');
SET @member_count = (SELECT COUNT(*) FROM users JOIN roles ON roles.id = users.role_id WHERE roles.name = 'Member');

INSERT INTO users (username, full_name, password_hash, role_id, active)
SELECT candidates.username, candidates.full_name, @demo_password_hash, roles.id, TRUE
FROM demo_user_candidates AS candidates
JOIN roles ON roles.name = candidates.role_name
WHERE (candidates.role_name = 'Admin' AND candidates.slot > @admin_count AND candidates.slot <= 3)
   OR (candidates.role_name = 'Coach' AND candidates.slot > @coach_count AND candidates.slot <= 10)
   OR (candidates.role_name = 'Member' AND candidates.slot > @member_count AND candidates.slot <= 37);

INSERT INTO trainers (user_id, discipline, full_name, license_number, phone, active)
SELECT users.id, candidates.discipline, candidates.full_name, candidates.license_number, candidates.phone, TRUE
FROM demo_user_candidates AS candidates
JOIN users ON users.username = candidates.username
WHERE candidates.role_name = 'Coach'
  AND NOT EXISTS (SELECT 1 FROM trainers WHERE trainers.user_id = users.id);

INSERT INTO members (user_id, document_id, full_name, birth_date, phone, email, active)
SELECT users.id, candidates.document_id, candidates.full_name, candidates.birth_date, candidates.phone, candidates.email, TRUE
FROM demo_user_candidates AS candidates
JOIN users ON users.username = candidates.username
WHERE candidates.role_name = 'Member'
  AND NOT EXISTS (SELECT 1 FROM members WHERE members.user_id = users.id);

INSERT INTO memberships (member_id, plan_id, facility_access_code, start_date, end_date, status)
SELECT members.id, plans.id, 'training', CURDATE(), DATE_ADD(CURDATE(), INTERVAL plans.duration_days DAY), 'Vigente'
FROM members
JOIN users ON users.id = members.user_id
JOIN plans ON plans.name = 'Mensual' AND plans.active = TRUE
WHERE users.username LIKE 'gym_socio_%'
  AND NOT EXISTS (SELECT 1 FROM memberships WHERE memberships.member_id = members.id);

INSERT INTO payments (member_id, membership_id, amount, payment_method, paid_at, reference)
SELECT members.id, memberships.id, ROUND(plans.price * access_options.price_multiplier, 2),
       'Efectivo', NOW(), CONCAT('DEMO-SEED-', memberships.id)
FROM memberships
JOIN members ON members.id = memberships.member_id
JOIN users ON users.id = members.user_id
JOIN plans ON plans.id = memberships.plan_id
JOIN facility_access_options AS access_options ON access_options.code = memberships.facility_access_code
WHERE users.username LIKE 'gym_socio_%'
  AND NOT EXISTS (SELECT 1 FROM payments WHERE payments.membership_id = memberships.id);

COMMIT;
DROP TEMPORARY TABLE demo_user_candidates;
