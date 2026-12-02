# Documento técnico — GymFlow

## 1. Propósito y alcance

GymFlow es una aplicación académica para administrar la actividad básica de un gimnasio. Su operación central es reservar una clase. Para hacerlo, el sistema relaciona socios, membresías, clases, entrenadores y cupos.

Este documento explica la implementación existente, no una arquitectura futura. Donde algo está preparado pero todavía no terminado, se identifica expresamente.

## 2. Traducción del dominio de referencia

| Dominio de citas médicas | Dominio de gimnasio | Función |
|---|---|---|
| Cita | Reserva | Registra que un socio ocupará un espacio en una clase |
| Paciente | Socio | Persona inscrita en el gimnasio |
| Médico | Entrenador | Persona que dirige las sesiones |
| Especialidad | Disciplina | Tipo de actividad, como CrossFit o yoga |
| Expediente/consulta | Asistencia/pago | Registro de actividades asociadas al socio |

El vocabulario de código se mantiene principalmente en inglés y los textos visibles al usuario en español.

## 3. Arquitectura y recorrido de una solicitud

```mermaid
flowchart LR
  Browser[Navegador / Angular] -->|HTTP + JSON| Business[Business: Slim]
  Business -->|HTTP interno + JSON| Data[Data: Slim + Eloquent]
  Data -->|SQL| MySQL[(MySQL)]
  Mobile[Capacitor preparado] -. cuando se implemente .-> Business
```

1. Angular envía una solicitud a Business.
2. Business valida el JWT en rutas protegidas y coordina el servicio Data.
3. Data consulta o modifica la base MySQL mediante Eloquent.
4. Data devuelve JSON y Business lo reenvía en el formato de respuesta usado por la aplicación.

`Business` y `Data` están separados en procesos y contenedores para reflejar la estructura del proyecto de citas de referencia. Los controladores/rutas HTTP no deberían ser el lugar para añadir lógica extensa; las reglas de dominio deben extraerse a servicios conforme evolucione el proyecto.

## 4. Tecnologías y responsabilidades

| Tecnología | Responsabilidad actual |
|---|---|
| PHP 8.5 + Slim 4 | Enrutamiento de las APIs |
| PHP-DI | Contenedor de dependencias |
| Eloquent 12 | Conexión y consultas a MySQL |
| Guzzle | Llamadas HTTP Business → Data |
| Firebase JWT | Firma de tokens y comprobación de tokens en Business |
| Angular 22 | Pantallas SPA, navegación y peticiones HTTP |
| nginx | Servir los archivos compilados de Angular |
| MySQL 9.7 | Persistencia relacional |
| Docker Compose | Construir y ejecutar servicios locales |

## 5. Componentes del repositorio

```text
Business/
  public/             Entrada Apache/PHP y reglas de reescritura
  src/app/routes.php  Rutas de API, token y proxy a Data
  src/Services/       Cliente HTTP hacia Data
Data/
  public/             Entrada Apache/PHP
  src/app/routes.php  Rutas y consultas de persistencia
  src/Models/         Modelos Eloquent iniciales
Presentation/
  src/app/            Aplicación, rutas, pantallas y servicios Angular
database/             Tablas, datos demo y vistas SQL
mobile-app/           Configuración inicial Capacitor
docs/                 Documentación del proyecto
```

## 6. Contrato de respuesta HTTP

Las respuestas de aplicación buscan esta forma:

```json
{
  "success": true,
  "message": "Lista obtenida",
  "data": [],
  "errors": null,
  "pagination": {
    "page": 1,
    "pageSize": 10,
    "total": 1,
    "totalPages": 1
  }
}
```

- `success`: indica si la operación reportó éxito.
- `message`: mensaje útil para la persona que consume la API.
- `data`: resultado; una lista, un objeto o `null`.
- `errors`: información de validación o error cuando aplica.
- `pagination`: metadatos de paginación en endpoints de listas.

El esquema es una convención de la aplicación; todavía debe uniformarse y probarse en todas las rutas y errores.

## 7. API disponible

Las rutas se sirven desde Business en `http://localhost:9090`. Excepto `/health` y `/api/auth/login`, requieren `Authorization: Bearer <JWT>`.

### Acceso y comprobación

| Método | Ruta | Uso |
|---|---|---|
| GET | `/health` | Confirma que Business responde |
| POST | `/api/auth/login` | Verifica usuario/contraseña y devuelve un JWT |

Ejemplo de login:

```json
{"username":"socio1","password":"password"}
```

### Recursos con operaciones CRUD genéricas

Para `members`, `trainers`, `plans`, `memberships`, `classes`, `payments`, `attendances` y `users`:

| Método | Ruta | Uso |
|---|---|---|
| GET | `/api/{resource}?page=1&pageSize=10` | Lista registros |
| GET | `/api/{resource}/{id}` | Lee un registro |
| POST | `/api/{resource}` | Crea un registro |
| PUT | `/api/{resource}/{id}` | Actualiza un registro |
| DELETE | `/api/{resource}/{id}` | Elimina un registro |

`pageSize` se limita a 100 registros. Por ahora, el filtro principal implementado es la paginación; la búsqueda específica por nombre, fecha o estado aún está pendiente.

### Reservas

| Método | Ruta | Uso |
|---|---|---|
| GET | `/api/reservations?page=1&pageSize=10` | Lista reservas |
| GET | `/api/reservations/{id}` | Consulta una reserva |
| POST | `/api/reservations` | Crea una reserva si hay membresía vigente y cupo |
| PUT | `/api/reservations/{id}` | Actualiza una reserva |

El Administrador puede crear sesiones en **Socios y cuentas** con actividad, disciplina, entrenador, periodo de inscripción, inicio, fin y cupo; también puede agregar socios con membresía vigente a cada sesión dentro del periodo. La clase y la reserva se guardan en MySQL.

Ejemplo de inscripción:

```json
{"member_id":1,"class_id":2}
```

Al crear una reserva, Data comprueba:

1. que `member_id` y `class_id` sean positivos;
2. que exista una membresía vigente del socio;
3. que la clase exista y conserve cupo;
4. que no exista ya una reserva pendiente/confirmada del mismo socio para esa clase.

La inserción y el aumento del contador de cupos se hacen dentro de una transacción. Aún faltan la comprobación de traslapes entre horarios, cancelación con antelación mínima y sincronización robusta del contador en todas las transiciones de estado.

### Reportes

| Método | Ruta | Información |
|---|---|---|
| GET | `/api/reports/reservations` | Clase, horario y estado de reservas |
| GET | `/api/reports/revenue` | Suma de pagos agrupada por fecha |
| GET | `/api/reports/occupancy` | Cupo utilizado y porcentaje por clase |
| GET | `/api/reports/memberships` | Cantidad de membresías por estado |

Hay endpoints y descarga CSV desde la pantalla web. No se implementaron aún filtros por rango de fechas, gráficos interactivos ni exportación PDF/Excel.

### API Data

Data también tiene `/health` y los endpoints internos equivalentes. Su puerto `8080` se publica localmente para diagnóstico; en un despliegue real conviene aislarlo en la red privada de Docker y protegerlo para que no se convierta en una ruta para evadir Business.

## 8. Autenticación y límites de autorización

1. El usuario envía sus credenciales a Business.
2. Business las reenvía a Data.
3. Data busca un usuario activo y verifica `password_hash` con BCrypt.
4. Business firma un JWT HS256 con ID, username, rol, emisión y expiración.
5. Angular guarda el token localmente y el interceptor lo agrega en solicitudes posteriores.
6. El middleware de Business valida firma y expiración.

**Importante:** en esta versión se valida que el token sea válido, pero no se aplican reglas de autorización por rol como “solo Admin puede eliminar” o “Socio solo consulta sus propias reservas”. El rol dentro del token y las cuentas demo no constituyen una barrera de permisos hasta que se agreguen y prueben esas reglas.

Para un despliegue real, se deben sustituir los secretos y contraseñas demo, no publicar el puerto Data sin necesidad y agregar manejo uniforme de errores sin detalles internos.

## 9. Modelo de datos

El modelo relacional está en [diagrama_er.md](./diagrama_er.md), y los `CREATE TABLE` en `../database/01_create_tables.sql`.

Tablas:

- `roles` y `users`: cuentas, nombres y roles asignados.
- `members` y `trainers`: perfiles vinculados a cuentas.
- `plans`, `facility_access_options` y `memberships`: planes, niveles de acceso e historial de vigencia.
- `classes`: horario de la sesión, periodo de inscripción, entrenador, capacidad y contador de reservas.
- `reservations`: relación socio-clase y estado de la reserva.
- `member_conditions`: afectaciones registradas y consultables solo por el entrenador asignado.
- `payments`: pagos asociados a socio y membresía.
- `attendances`: check-in asociado a una reserva.

La disciplina se guarda como texto en las tablas de entrenadores/clases; aún no existe tabla independiente de disciplinas ni tabla de horario recurrente.

## 10. Inicialización de datos

Docker monta `database/` como carpeta de inicialización de MySQL. El motor ejecuta scripts al inicializar por primera vez el volumen:

1. `01_create_tables.sql`
2. `02_seed_data.sql`
3. `03_views_reports.sql`
4. `04_training_portal.sql`
5. `05_coach_membership_access.sql`
6. `06_user_full_names.sql`
7. `07_seed_demo_users.sql`
8. `08_normalize_demo_names.sql`
9. `09_class_registration_window.sql`
10. `10_spanish_cr_names.sql`

Los scripts `04` a `10` también deben ejecutarse manualmente y en orden al actualizar un volumen existente. El script `07` completa las cuentas de demostración hasta 3 administradores, 10 entrenadores y 37 socios; `10` aplica los nombres y etiquetas en español de Costa Rica.

El volumen `gymflow_mysql` conserva los datos. `docker compose down` no lo borra. Si se necesita una base limpia, hay que eliminar explícitamente el volumen; esa operación borra los datos y debe hacerse solo con autorización y luego de confirmar que no se necesitan.

## 11. Configuración de Docker

| Servicio Compose | Contenedor | Puerto del host | Función |
|---|---|---:|---|
| `db` | `gymflow_db` | 3307 | MySQL persistente |
| `webdatos` | `gymflow_data` | 8080 | API de persistencia |
| `webnegocio` | `gymflow_business` | 9090 | API de negocio |
| `web` | `gymflow_web` | 4200 | Angular detrás de nginx |

El healthcheck de MySQL determina cuándo puede iniciar Data. `webnegocio` espera que Data haya sido iniciado; el compose actual no define un healthcheck propio para las APIs.

## 12. Ejecución y diagnóstico

```powershell
Copy-Item .env.example .env
docker compose up -d --build
docker compose ps
docker compose logs webdatos webnegocio
```

Pruebas rápidas:

```powershell
Invoke-RestMethod http://localhost:9090/health
Invoke-RestMethod http://localhost:8080/health
$body = @{ username = 'socio1'; password = 'password' } | ConvertTo-Json
Invoke-RestMethod -Uri http://localhost:9090/api/auth/login -Method Post -ContentType application/json -Body $body
```

La construcción web usa Node 24 dentro de Docker, porque Angular 22 requiere una versión de Node más reciente que la instalada originalmente en este equipo.

## 13. Estado de calidad y próximos incrementos

Esta versión fue construida e iniciada con Docker; se probaron healthchecks HTTP, carga del front-end y login JWT. No contiene una suite de pruebas automatizadas completa, Swagger, migraciones de aplicación, formularios CRUD integrales ni flujos móviles ejecutables.

La lista priorizada y el procedimiento recomendado para continuar están en [estado_proyecto.md](./estado_proyecto.md).
