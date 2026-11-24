USE gymflow;

INSERT INTO roles (id, name, label) VALUES
  (1, 'Admin', 'Administrador'),
  (2, 'Trainer', 'Entrenador'),
  (3, 'Member', 'Socio');

INSERT INTO users (username, password_hash, role_id) VALUES
  ('admin', '$2y$12$Xjmr0kSFNgBUrxoNU7gZTuAGB4m7uxJRqtccaHeNMCHG89t/6mbS.', 1),
  ('entrenador1', '$2y$12$Xjmr0kSFNgBUrxoNU7gZTuAGB4m7uxJRqtccaHeNMCHG89t/6mbS.', 2),
  ('socio1', '$2y$12$Xjmr0kSFNgBUrxoNU7gZTuAGB4m7uxJRqtccaHeNMCHG89t/6mbS.', 3);

INSERT INTO trainers (user_id, discipline, full_name, license_number, phone) VALUES
  (2, 'CrossFit', 'Carlos Rodríguez', 'ENT-001', '8888-0001');

INSERT INTO members (user_id, document_id, full_name, birth_date, phone, email) VALUES
  (3, '1-2345-6789', 'María Pérez', '1995-05-12', '8888-0002', 'maria@example.com');

INSERT INTO plans (name, duration_days, price) VALUES
  ('Mensual', 30, 25000),
  ('Trimestral', 90, 65000),
  ('Anual', 365, 220000);

INSERT INTO memberships (member_id, plan_id, start_date, end_date, status) VALUES
  (1, 1, CURDATE(), DATE_ADD(CURDATE(), INTERVAL 30 DAY), 'Vigente');

INSERT INTO classes (trainer_id, name, discipline, starts_at, ends_at, capacity, booked_count) VALUES
  (1, 'CrossFit Principiante', 'CrossFit', DATE_ADD(NOW(), INTERVAL 1 DAY), DATE_ADD(NOW(), INTERVAL 1 DAY) + INTERVAL 60 MINUTE, 12, 0),
  (1, 'CrossFit Intermedio', 'CrossFit', DATE_ADD(NOW(), INTERVAL 2 DAY), DATE_ADD(NOW(), INTERVAL 2 DAY) + INTERVAL 60 MINUTE, 10, 0);

INSERT INTO reservations (member_id, class_id, reservation_status) VALUES (1, 1, 'Confirmada');
UPDATE classes SET booked_count = 1 WHERE id = 1;

INSERT INTO payments (member_id, membership_id, amount, payment_method, paid_at, reference) VALUES
  (1, 1, 25000, 'Tarjeta', NOW(), 'PAGO-DEMO-001');
