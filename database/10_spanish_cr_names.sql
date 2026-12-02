USE gymflow;
SET NAMES utf8mb4;

CREATE TEMPORARY TABLE demo_name_localization (
  username VARCHAR(80) NOT NULL PRIMARY KEY,
  full_name VARCHAR(150) CHARACTER SET utf8mb4 NOT NULL
);

INSERT INTO demo_name_localization (username, full_name) VALUES
  ('entrenador1', 'Carlos Rodríguez'),
  ('socio1', 'María Pérez'),
  ('gym_admin_03', 'Andrés Jiménez'),
  ('gym_coach_04', 'Valeria Jiménez'),
  ('gym_coach_07', 'José Vargas'),
  ('gym_coach_08', 'Camila Fernández'),
  ('gym_coach_10', 'Sofía Rodríguez'),
  ('gym_socio_02', 'Daniela Gutiérrez'),
  ('gym_socio_04', 'Sofía Vargas'),
  ('gym_socio_05', 'Andrés Chaves'),
  ('gym_socio_07', 'José Sandí'),
  ('gym_socio_09', 'Felipe Solís'),
  ('gym_socio_10', 'Valentina Jiménez'),
  ('gym_socio_12', 'Camila León'),
  ('gym_socio_13', 'Sebastián Mora'),
  ('gym_socio_18', 'Lucía Navarro'),
  ('gym_socio_19', 'Tomás Brenes'),
  ('gym_socio_22', 'Paula Ramírez'),
  ('gym_socio_24', 'Ana Sofía Hidalgo'),
  ('gym_socio_25', 'Gabriel Fernández'),
  ('gym_socio_27', 'Joaquín Méndez'),
  ('gym_socio_29', 'Samuel Acuña'),
  ('gym_socio_31', 'Nicolás Umaña'),
  ('gym_socio_33', 'Adrián Bolaños');

UPDATE users
JOIN demo_name_localization ON demo_name_localization.username = users.username
SET users.full_name = demo_name_localization.full_name;

UPDATE trainers
JOIN users ON users.id = trainers.user_id
JOIN demo_name_localization ON demo_name_localization.username = users.username
SET trainers.full_name = demo_name_localization.full_name;

UPDATE members
JOIN users ON users.id = members.user_id
JOIN demo_name_localization ON demo_name_localization.username = users.username
SET members.full_name = demo_name_localization.full_name;

UPDATE roles SET label = 'Entrenador' WHERE name = 'Coach';

DROP TEMPORARY TABLE demo_name_localization;
