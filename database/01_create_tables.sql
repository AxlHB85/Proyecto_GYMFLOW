CREATE DATABASE IF NOT EXISTS gymflow CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE gymflow;

CREATE TABLE roles (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(50) NOT NULL UNIQUE,
  label VARCHAR(50) NOT NULL
);

CREATE TABLE users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  username VARCHAR(80) NOT NULL UNIQUE,
  full_name VARCHAR(150),
  password_hash VARCHAR(255) NOT NULL,
  role_id INT NOT NULL,
  active BOOLEAN NOT NULL DEFAULT TRUE,
  refresh_token VARCHAR(255),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_users_role FOREIGN KEY (role_id) REFERENCES roles(id)
);

CREATE TABLE members (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  document_id VARCHAR(20) NOT NULL UNIQUE,
  full_name VARCHAR(150) NOT NULL,
  birth_date DATE NOT NULL,
  phone VARCHAR(20),
  email VARCHAR(150),
  active BOOLEAN NOT NULL DEFAULT TRUE,
  CONSTRAINT fk_members_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX ix_members_name (full_name)
);

CREATE TABLE trainers (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  discipline VARCHAR(100) NOT NULL,
  full_name VARCHAR(150) NOT NULL,
  license_number VARCHAR(50) NOT NULL UNIQUE,
  phone VARCHAR(20),
  active BOOLEAN NOT NULL DEFAULT TRUE,
  CONSTRAINT fk_trainer_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE plans (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  duration_days INT NOT NULL,
  price DECIMAL(10,2) NOT NULL,
  active BOOLEAN NOT NULL DEFAULT TRUE,
  CONSTRAINT chk_plan_duration CHECK (duration_days > 0),
  CONSTRAINT chk_plan_price CHECK (price >= 0)
);

CREATE TABLE facility_access_options (
  id INT AUTO_INCREMENT PRIMARY KEY,
  code VARCHAR(30) NOT NULL UNIQUE,
  name VARCHAR(100) NOT NULL,
  description VARCHAR(255) NOT NULL,
  price_multiplier DECIMAL(4,2) NOT NULL,
  active BOOLEAN NOT NULL DEFAULT TRUE,
  CONSTRAINT chk_access_multiplier CHECK (price_multiplier > 0)
);

CREATE TABLE memberships (
  id INT AUTO_INCREMENT PRIMARY KEY,
  member_id INT NOT NULL,
  plan_id INT NOT NULL,
  facility_access_code VARCHAR(30) NOT NULL DEFAULT 'training',
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  status ENUM('Vigente','Vencida','Cancelada') NOT NULL DEFAULT 'Vigente',
  CONSTRAINT fk_memberships_member FOREIGN KEY (member_id) REFERENCES members(id),
  CONSTRAINT fk_memberships_plan FOREIGN KEY (plan_id) REFERENCES plans(id),
  CONSTRAINT fk_memberships_access FOREIGN KEY (facility_access_code) REFERENCES facility_access_options(code),
  INDEX ix_membership_dates (start_date, end_date)
);

CREATE TABLE classes (
  id INT AUTO_INCREMENT PRIMARY KEY,
  trainer_id INT NOT NULL,
  name VARCHAR(100) NOT NULL,
  discipline VARCHAR(100) NOT NULL,
  starts_at DATETIME NOT NULL,
  ends_at DATETIME NOT NULL,
  registration_opens_at DATETIME NULL,
  registration_closes_at DATETIME NULL,
  capacity INT NOT NULL,
  booked_count INT NOT NULL DEFAULT 0,
  active BOOLEAN NOT NULL DEFAULT TRUE,
  CONSTRAINT fk_classes_trainer FOREIGN KEY (trainer_id) REFERENCES trainers(id),
  CONSTRAINT chk_class_capacity CHECK (capacity > 0),
  CONSTRAINT chk_class_booked CHECK (booked_count >= 0),
  CONSTRAINT chk_class_time CHECK (ends_at > starts_at),
  CONSTRAINT chk_class_registration_window CHECK (
    registration_closes_at >= registration_opens_at
    AND registration_closes_at <= starts_at
  ),
  INDEX ix_classes_starts (starts_at)
);

CREATE TABLE reservations (
  id INT AUTO_INCREMENT PRIMARY KEY,
  member_id INT NOT NULL,
  class_id INT NOT NULL,
  reservation_status ENUM('Pendiente','Confirmada','Cancelada','Asistio','NoAsistio') NOT NULL DEFAULT 'Pendiente',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  cancelled_at TIMESTAMP NULL,
  CONSTRAINT fk_reservations_member FOREIGN KEY (member_id) REFERENCES members(id),
  CONSTRAINT fk_reservations_class FOREIGN KEY (class_id) REFERENCES classes(id),
  CONSTRAINT uq_member_class UNIQUE (member_id, class_id),
  INDEX ix_reservation_status (reservation_status)
);

CREATE TABLE payments (
  id INT AUTO_INCREMENT PRIMARY KEY,
  member_id INT NOT NULL,
  membership_id INT NOT NULL,
  amount DECIMAL(10,2) NOT NULL,
  payment_method VARCHAR(50) NOT NULL,
  paid_at DATETIME NOT NULL,
  reference VARCHAR(100),
  CONSTRAINT fk_payments_member FOREIGN KEY (member_id) REFERENCES members(id),
  CONSTRAINT fk_payments_membership FOREIGN KEY (membership_id) REFERENCES memberships(id),
  CONSTRAINT chk_payment_amount CHECK (amount >= 0),
  INDEX ix_payments_paid (paid_at)
);

CREATE TABLE attendances (
  id INT AUTO_INCREMENT PRIMARY KEY,
  reservation_id INT NOT NULL UNIQUE,
  checked_at DATETIME NOT NULL,
  method VARCHAR(20) NOT NULL,
  CONSTRAINT fk_attendance_reservation FOREIGN KEY (reservation_id) REFERENCES reservations(id)
);
