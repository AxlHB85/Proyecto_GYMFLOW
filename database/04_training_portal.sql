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
