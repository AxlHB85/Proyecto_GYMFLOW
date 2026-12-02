USE gymflow;
SET NAMES utf8mb4;

SET @add_user_full_name = (
  SELECT IF(
    EXISTS (
      SELECT 1 FROM INFORMATION_SCHEMA.COLUMNS
      WHERE TABLE_SCHEMA = DATABASE()
        AND TABLE_NAME = 'users'
        AND COLUMN_NAME = 'full_name'
    ),
    'SELECT 1',
    'ALTER TABLE users ADD COLUMN full_name VARCHAR(150) NULL'
  )
);
PREPARE add_user_full_name_stmt FROM @add_user_full_name;
EXECUTE add_user_full_name_stmt;
DEALLOCATE PREPARE add_user_full_name_stmt;

UPDATE users
JOIN members ON members.user_id = users.id
SET users.full_name = members.full_name
WHERE users.full_name IS NULL OR users.full_name = '';

UPDATE users
JOIN trainers ON trainers.user_id = users.id
SET users.full_name = trainers.full_name
WHERE users.full_name IS NULL OR users.full_name = '';

UPDATE users
JOIN roles ON roles.id = users.role_id
SET users.full_name = CASE
  WHEN users.username = 'admin' THEN 'Administrador principal'
  WHEN users.username = 'gym_admin_02' THEN 'Laura Campos'
  WHEN users.username = 'gym_admin_03' THEN 'Andrés Jiménez'
  ELSE users.username
END
WHERE users.full_name IS NULL OR users.full_name = '';
