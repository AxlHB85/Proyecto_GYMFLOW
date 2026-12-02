USE gymflow;

SET @add_class_registration_opens_at = (
  SELECT IF(
    EXISTS (
      SELECT 1 FROM INFORMATION_SCHEMA.COLUMNS
      WHERE TABLE_SCHEMA = DATABASE()
        AND TABLE_NAME = 'classes'
        AND COLUMN_NAME = 'registration_opens_at'
    ),
    'SELECT 1',
    'ALTER TABLE classes ADD COLUMN registration_opens_at DATETIME NULL AFTER ends_at'
  )
);
PREPARE add_class_registration_opens_at_stmt FROM @add_class_registration_opens_at;
EXECUTE add_class_registration_opens_at_stmt;
DEALLOCATE PREPARE add_class_registration_opens_at_stmt;

SET @add_class_registration_closes_at = (
  SELECT IF(
    EXISTS (
      SELECT 1 FROM INFORMATION_SCHEMA.COLUMNS
      WHERE TABLE_SCHEMA = DATABASE()
        AND TABLE_NAME = 'classes'
        AND COLUMN_NAME = 'registration_closes_at'
    ),
    'SELECT 1',
    'ALTER TABLE classes ADD COLUMN registration_closes_at DATETIME NULL AFTER registration_opens_at'
  )
);
PREPARE add_class_registration_closes_at_stmt FROM @add_class_registration_closes_at;
EXECUTE add_class_registration_closes_at_stmt;
DEALLOCATE PREPARE add_class_registration_closes_at_stmt;

UPDATE classes
SET registration_opens_at = COALESCE(registration_opens_at, LEAST(CURRENT_TIMESTAMP, starts_at)),
    registration_closes_at = COALESCE(registration_closes_at, starts_at);

ALTER TABLE classes
  MODIFY registration_opens_at DATETIME NOT NULL,
  MODIFY registration_closes_at DATETIME NOT NULL;

SET @add_class_registration_window_check = (
  SELECT IF(
    EXISTS (
      SELECT 1 FROM INFORMATION_SCHEMA.TABLE_CONSTRAINTS
      WHERE CONSTRAINT_SCHEMA = DATABASE()
        AND TABLE_NAME = 'classes'
        AND CONSTRAINT_NAME = 'chk_class_registration_window'
    ),
    'SELECT 1',
    'ALTER TABLE classes ADD CONSTRAINT chk_class_registration_window CHECK (registration_closes_at >= registration_opens_at AND registration_closes_at <= starts_at)'
  )
);
PREPARE add_class_registration_window_check_stmt FROM @add_class_registration_window_check;
EXECUTE add_class_registration_window_check_stmt;
DEALLOCATE PREPARE add_class_registration_window_check_stmt;
