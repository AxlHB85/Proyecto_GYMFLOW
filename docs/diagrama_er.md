# Modelo entidad-relación de GymFlow

Este diagrama describe las tablas y relaciones presentes en `database/01_create_tables.sql` y las migraciones posteriores. La notación Mermaid representa una pata de cuervo como “muchos” y el círculo como una relación opcional.

```mermaid
erDiagram
  roles ||--o{ users : "asigna a"
  users ||--o| members : "cuenta de"
  users ||--o| trainers : "cuenta de"
  members ||--o{ memberships : "posee"
  plans ||--o{ memberships : "define"
  facility_access_options ||--o{ memberships : "habilita"
  trainers ||--o{ classes : "dirige"
  members ||--o{ member_conditions : "tiene"
  trainers ||--o{ member_conditions : "registra"
  members ||--o{ reservations : "solicita"
  classes ||--o{ reservations : "recibe"
  reservations ||--o| attendances : "puede registrar"
  members ||--o{ payments : "realiza"
  memberships ||--o{ payments : "se paga con"
```

## Cómo leer el modelo

- **Roles → usuarios:** cada cuenta referencia un rol; un rol puede asignarse a varias cuentas.
- **Usuario → socio/entrenador:** cada perfil guarda el identificador de su cuenta. Una cuenta puede corresponder a un socio o a un entrenador según su función.
- **Socio → membresías:** un socio puede tener registros de membresía en distintos períodos.
- **Plan → membresías:** el plan define el precio/duración ofrecidos para cada registro de membresía.
- **Nivel de acceso → membresías:** cada membresía guarda el acceso elegido a las instalaciones.
- **Socio y entrenador → afectaciones:** las afectaciones guardan quién las registró y a qué socio pertenecen; solo el entrenador asignado puede consultarlas.
- **Entrenador → clases:** un entrenador puede dirigir varias clases; cada clase tiene un entrenador.
- **Socio ↔ clase, mediante reserva:** la tabla `reservations` resuelve la relación muchos-a-muchos. El estado expresa si la reserva está pendiente, confirmada, cancelada o si se registró asistencia/inasistencia.
- **Reserva → asistencia:** una reserva puede tener como máximo un registro de asistencia; la asistencia depende de una reserva.
- **Socio y membresía → pagos:** el pago identifica al socio y la membresía que se está pagando.

## Campos importantes

| Tabla | Responsabilidad | Campos representativos |
|---|---|---|
| `roles` | Catálogo de roles | `name`, `label` |
| `users` | Acceso al sistema | `username`, `full_name`, `password_hash`, `role_id`, `active` |
| `members` | Datos del socio | `document_id`, `full_name`, `birth_date`, `email` |
| `trainers` | Datos del entrenador | `discipline`, `full_name`, `license_number` |
| `plans` | Oferta de planes | `duration_days`, `price`, `active` |
| `memberships` | Vigencia de un plan para un socio | `member_id`, `plan_id`, `start_date`, `end_date`, `status` |
| `classes` | Sesiones reservables | `trainer_id`, horario, periodo de inscripción, `capacity`, `booked_count` |
| `reservations` | Inscripción del socio a la clase | `member_id`, `class_id`, `reservation_status` |
| `member_conditions` | Afectaciones que registra el entrenador asignado | `member_id`, `trainer_id`, `title`, `details`, `recorded_on` |
| `payments` | Pago de una membresía | `amount`, `payment_method`, `paid_at` |
| `attendances` | Check-in de una reserva | `reservation_id`, `checked_at`, `method` |

## Reglas que respalda el esquema

- Usuario, documento de socio, licencia del entrenador y combinación socio/clase tienen restricciones de unicidad.
- Las llaves foráneas impiden guardar algunas referencias a filas inexistentes.
- Existen restricciones para duración y precio de plan, capacidad de clase, horario y monto de pago.
- El periodo de inscripción debe cerrar antes del inicio de la sesión; la API rechaza reservas fuera de ese periodo.
- `booked_count` no puede ser negativo; la regla de no exceder la capacidad se comprueba al crear reservas en la API.

## Simplificaciones conocidas

- La disciplina está guardada como texto en `trainers` y `classes`; no hay tabla normalizada de disciplinas.
- No existe una tabla de horarios recurrentes: cada fila de `classes` representa una sesión concreta con inicio y fin.
- La clave única `(member_id, class_id)` impide crear otra fila para la misma clase después de cancelar. Si se permite reservar de nuevo, será necesario cambiar esta regla o reactivar la reserva existente.
- El esquema actual es el modelo inicial para el avance; puede requerir ajustes al implementar las reglas completas de asistencia, reprogramación y pagos.
