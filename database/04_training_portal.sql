USE gymflow;

CREATE TABLE IF NOT EXISTS trainer_members (
  id INT AUTO_INCREMENT PRIMARY KEY,
  trainer_id INT NOT NULL,
  member_id INT NOT NULL,
  assigned_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_trainer_members_trainer FOREIGN KEY (trainer_id) REFERENCES trainers(id) ON DELETE CASCADE,
  CONSTRAINT fk_trainer_members_member FOREIGN KEY (member_id) REFERENCES members(id) ON DELETE CASCADE,
  CONSTRAINT uq_trainer_member UNIQUE (trainer_id, member_id)
);

CREATE TABLE IF NOT EXISTS member_measurements (
  id INT AUTO_INCREMENT PRIMARY KEY,
  member_id INT NOT NULL,
  weight_kg DECIMAL(5,2),
  height_cm DECIMAL(5,2),
  notes VARCHAR(500),
  measured_on DATE NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_measurements_member FOREIGN KEY (member_id) REFERENCES members(id) ON DELETE CASCADE,
  INDEX ix_measurements_member_date (member_id, measured_on)
);

CREATE TABLE IF NOT EXISTS training_assignments (
  id INT AUTO_INCREMENT PRIMARY KEY,
  trainer_id INT NOT NULL,
  member_id INT NOT NULL,
  assignment_type ENUM('routine','diet') NOT NULL,
  title VARCHAR(150) NOT NULL,
  details TEXT NOT NULL,
  assigned_for DATE NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_assignments_trainer FOREIGN KEY (trainer_id) REFERENCES trainers(id) ON DELETE CASCADE,
  CONSTRAINT fk_assignments_member FOREIGN KEY (member_id) REFERENCES members(id) ON DELETE CASCADE,
  INDEX ix_assignments_member_day (member_id, assigned_for, assignment_type)
);

INSERT IGNORE INTO trainer_members (trainer_id, member_id)
SELECT trainers.id, members.id
FROM trainers
JOIN users AS trainer_user ON trainer_user.id = trainers.user_id
JOIN members ON 1 = 1
JOIN users AS member_user ON member_user.id = members.user_id
WHERE trainer_user.username = 'entrenador1'
  AND member_user.username = 'socio1';

SET @add_assignment_status = (
  SELECT IF(
    EXISTS (
      SELECT 1 FROM INFORMATION_SCHEMA.COLUMNS
      WHERE TABLE_SCHEMA = DATABASE()
        AND TABLE_NAME = 'training_assignments'
        AND COLUMN_NAME = 'status'
    ),
    'SELECT 1',
    "ALTER TABLE training_assignments ADD COLUMN status VARCHAR(20) NOT NULL DEFAULT 'active'"
  )
);
PREPARE add_assignment_status_stmt FROM @add_assignment_status;
EXECUTE add_assignment_status_stmt;
DEALLOCATE PREPARE add_assignment_status_stmt;

SET @add_assignment_request = (
  SELECT IF(
    EXISTS (
      SELECT 1 FROM INFORMATION_SCHEMA.COLUMNS
      WHERE TABLE_SCHEMA = DATABASE()
        AND TABLE_NAME = 'training_assignments'
        AND COLUMN_NAME = 'member_request'
    ),
    'SELECT 1',
    'ALTER TABLE training_assignments ADD COLUMN member_request TEXT NULL'
  )
);
PREPARE add_assignment_request_stmt FROM @add_assignment_request;
EXECUTE add_assignment_request_stmt;
DEALLOCATE PREPARE add_assignment_request_stmt;

SET @add_assignment_reviewed = (
  SELECT IF(
    EXISTS (
      SELECT 1 FROM INFORMATION_SCHEMA.COLUMNS
      WHERE TABLE_SCHEMA = DATABASE()
        AND TABLE_NAME = 'training_assignments'
        AND COLUMN_NAME = 'reviewed_at'
    ),
    'SELECT 1',
    'ALTER TABLE training_assignments ADD COLUMN reviewed_at DATETIME NULL'
  )
);
PREPARE add_assignment_reviewed_stmt FROM @add_assignment_reviewed;
EXECUTE add_assignment_reviewed_stmt;
DEALLOCATE PREPARE add_assignment_reviewed_stmt;
