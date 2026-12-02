USE gymflow;
SET NAMES utf8mb4;

CREATE TEMPORARY TABLE name_replacements (
  source_name VARCHAR(150) CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NOT NULL PRIMARY KEY,
  replacement_name VARCHAR(150) CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NOT NULL
);

INSERT INTO name_replacements (source_name, replacement_name) VALUES
  ('Carlos Rodriguez', 'Carlos Rodríguez'),
  ('Maria Perez', 'María Pérez'),
  ('Andres Jimenez', 'Andrés Jiménez'),
  ('Jose Vargas', 'José Vargas'),
  ('Valeria Jimenez', 'Valeria Jiménez'),
  ('Camila Fernandez', 'Camila Fernández'),
  ('Sofia Rodriguez', 'Sofía Rodríguez'),
  ('Daniela Gutierrez', 'Daniela Gutiérrez'),
  ('Sofia Vargas', 'Sofía Vargas'),
  ('Andres Chaves', 'Andrés Chaves'),
  ('Jose Sandi', 'José Sandí'),
  ('Felipe Solis', 'Felipe Solís'),
  ('Valentina Jimenez', 'Valentina Jiménez'),
  ('Camila Leon', 'Camila León'),
  ('Sebastian Mora', 'Sebastián Mora'),
  ('Lucia Navarro', 'Lucía Navarro'),
  ('Tomas Brenes', 'Tomás Brenes'),
  ('Paula Ramirez', 'Paula Ramírez'),
  ('Ana Sofia Hidalgo', 'Ana Sofía Hidalgo'),
  ('Gabriel Fernandez', 'Gabriel Fernández'),
  ('Joaquin Mendez', 'Joaquín Méndez'),
  ('Samuel Acuna', 'Samuel Acuña'),
  ('Nicolas Umana', 'Nicolás Umaña'),
  ('Adrian Bolanos', 'Adrián Bolaños');

UPDATE users
JOIN name_replacements ON BINARY users.full_name = BINARY name_replacements.source_name
SET users.full_name = name_replacements.replacement_name;

UPDATE trainers
JOIN name_replacements ON BINARY trainers.full_name = BINARY name_replacements.source_name
SET trainers.full_name = name_replacements.replacement_name;

UPDATE members
JOIN name_replacements ON BINARY members.full_name = BINARY name_replacements.source_name
SET members.full_name = name_replacements.replacement_name;

DROP TEMPORARY TABLE name_replacements;
