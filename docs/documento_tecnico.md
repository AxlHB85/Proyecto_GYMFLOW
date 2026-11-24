# Documento técnico — GymFlow

## 1. Introducción

GymFlow adapta el flujo de citas médicas al funcionamiento de un gimnasio: socios, entrenadores, disciplinas, clases, reservas, membresías, pagos y asistencia.

## 2. Arquitectura

```mermaid
flowchart LR
  Web[Angular 22] --> Business[API Business Slim]
  Business --> Data[API Data Slim]
  Data --> MySQL[(MySQL 9.7)]
  Mobile[Capacitor] --> Business
```

La presentación consume exclusivamente la API Business. La API Business aplica validaciones y genera JWT. La API Data usa Eloquent y controla el acceso SQL.

## 3. Tecnologías

- PHP 8.5 y Slim 4.
- PHP-DI, Eloquent 12, Guzzle, Respect Validation y Firebase JWT.
- Angular 22, RxJS y Signals.
- MySQL 9.7.
- Capacitor 8.
- Docker Compose y nginx.

## 4. API

Todas las respuestas siguen:

```json
{"success":true,"message":"Mensaje","data":{},"errors":null,"pagination":null}
```

| Método | Ruta | Descripción |
|---|---|---|
| POST | `/api/auth/login` | Obtiene un token JWT |
| GET | `/api/{resource}` | Lista paginada |
| GET | `/api/{resource}/{id}` | Obtiene un registro |
| POST | `/api/{resource}` | Crea un registro |
| PUT | `/api/{resource}/{id}` | Actualiza un registro |
| DELETE | `/api/{resource}/{id}` | Elimina un registro |
| POST | `/api/reservations` | Reserva una clase con reglas de negocio |
| GET | `/api/reports/reservations` | Reporte de reservas |
| GET | `/api/reports/revenue` | Reporte de ingresos |
| GET | `/api/reports/occupancy` | Reporte de ocupación |
| GET | `/api/reports/memberships` | Estado de membresías |

## 5. Reglas de reserva

- La clase debe existir y tener cupo disponible.
- El socio debe tener una membresía vigente.
- No se permite una reserva activa duplicada.
- La reserva se crea dentro de una transacción y aumenta `booked_count`.

## 6. Seguridad

Los endpoints protegidos requieren `Authorization: Bearer <token>`. Las contraseñas se almacenan con hash BCrypt. CORS acepta orígenes configurados mediante `CORS_ALLOWED_ORIGINS`.

## 7. Base de datos

Consulte [diagrama_er.md](./diagrama_er.md). Los scripts se ejecutan automáticamente desde `database/` al iniciar el contenedor de MySQL por primera vez.

## 8. Instalación

```powershell
Copy-Item .env.example .env
docker compose up -d --build
```

Servicios:

- Web: http://localhost:4200
- Business: http://localhost:9090
- Data: http://localhost:8080
- MySQL: localhost:3307
