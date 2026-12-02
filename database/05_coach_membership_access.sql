USE gymflow;

CREATE TABLE IF NOT EXISTS facility_access_options (
  id INT AUTO_INCREMENT PRIMARY KEY,
  code VARCHAR(30) NOT NULL UNIQUE,
  name VARCHAR(100) NOT NULL,
  description VARCHAR(255) NOT NULL,
  price_multiplier DECIMAL(4,2) NOT NULL,
  active BOOLEAN NOT NULL DEFAULT TRUE,
  CONSTRAINT chk_access_multiplier CHECK (price_multiplier > 0)
);

INSERT INTO facility_access_options (code, name, description, price_multiplier, active) VALUES
  ('training', 'Entrenamiento', 'Acceso a las áreas de pesas y cardio.', 1.00, TRUE),
  ('pool', 'Entrenamiento + piscina', 'Acceso a las áreas de entrenamiento y piscina.', 1.40, TRUE),
  ('full', 'Acceso completo', 'Entrenamiento, piscina y clases grupales.', 1.80, TRUE)
ON DUPLICATE KEY UPDATE
  name = VALUES(name),
  description = VALUES(description),
  price_multiplier = VALUES(price_multiplier),
  active = TRUE;

SET @add_membership_access = (
  SELECT IF(
    EXISTS (
      SELECT 1 FROM INFORMATION_SCHEMA.COLUMNS
      WHERE TABLE_SCHEMA = DATABASE()
        AND TABLE_NAME = 'memberships'
        AND COLUMN_NAME = 'facility_access_code'
    ),
    'SELECT 1',
    "ALTER TABLE memberships ADD COLUMN facility_access_code VARCHAR(30) NULL"
  )
);
PREPARE add_membership_access_stmt FROM @add_membership_access;
EXECUTE add_membership_access_stmt;
DEALLOCATE PREPARE add_membership_access_stmt;

UPDATE memberships
SET facility_access_code = 'training'
WHERE facility_access_code IS NULL OR facility_access_code = '';

ALTER TABLE memberships
  MODIFY facility_access_code VARCHAR(30) NOT NULL DEFAULT 'training';

SET @add_membership_access_fk = (
  SELECT IF(
    EXISTS (
      SELECT 1 FROM INFORMATION_SCHEMA.TABLE_CONSTRAINTS
      WHERE CONSTRAINT_SCHEMA = DATABASE()
        AND TABLE_NAME = 'memberships'
        AND CONSTRAINT_NAME = 'fk_memberships_access'
    ),
    'SELECT 1',
    'ALTER TABLE memberships ADD CONSTRAINT fk_memberships_access FOREIGN KEY (facility_access_code) REFERENCES facility_access_options(code)'
  )
);
PREPARE add_membership_access_fk_stmt FROM @add_membership_access_fk;
EXECUTE add_membership_access_fk_stmt;
DEALLOCATE PREPARE add_membership_access_fk_stmt;

CREATE TABLE IF NOT EXISTS member_conditions (
  id INT AUTO_INCREMENT PRIMARY KEY,
  member_id INT NOT NULL,
  trainer_id INT NOT NULL,
  title VARCHAR(150) NOT NULL,
  details TEXT NOT NULL,
  recorded_on DATE NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_conditions_member FOREIGN KEY (member_id) REFERENCES members(id) ON DELETE CASCADE,
  CONSTRAINT fk_conditions_trainer FOREIGN KEY (trainer_id) REFERENCES trainers(id) ON DELETE CASCADE,
  INDEX ix_conditions_member_date (member_id, recorded_on)
);

UPDATE users AS legacy_user
JOIN roles AS trainer_role ON trainer_role.id = legacy_user.role_id AND trainer_role.name = 'Trainer'
JOIN roles AS coach_role ON coach_role.name = 'Coach'
SET legacy_user.role_id = coach_role.id;

DELETE trainer_role
FROM roles AS trainer_role
JOIN roles AS coach_role ON coach_role.name = 'Coach'
WHERE trainer_role.name = 'Trainer';

UPDATE roles AS trainer_role
LEFT JOIN roles AS coach_role ON coach_role.name = 'Coach'
SET trainer_role.name = 'Coach', trainer_role.label = 'Entrenador'
WHERE trainer_role.name = 'Trainer' AND coach_role.id IS NULL;

UPDATE roles SET label = 'Entrenador' WHERE name = 'Coach';
