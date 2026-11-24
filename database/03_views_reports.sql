USE gymflow;

CREATE OR REPLACE VIEW vw_reservation_report AS
SELECT c.name AS class_name,
       c.starts_at AS reservation_date,
       r.reservation_status AS status,
       COUNT(r.id) AS reservations
FROM reservations r
JOIN classes c ON c.id = r.class_id
GROUP BY c.name, c.starts_at, r.reservation_status;

CREATE OR REPLACE VIEW vw_membership_report AS
SELECT status, COUNT(*) AS total
FROM memberships
GROUP BY status;

CREATE OR REPLACE VIEW vw_revenue_report AS
SELECT DATE(paid_at) AS payment_date,
       SUM(amount) AS total
FROM payments
GROUP BY DATE(paid_at);
