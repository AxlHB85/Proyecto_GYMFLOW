# Registro explicado de implementación — GymFlow

**Fecha de actualización:** 24 de noviembre de 2026
**Estado:** primera versión desplegable localmente; trabajo de producto aún en progreso.

Este documento describe qué se incorporó, cómo colaboran sus partes, qué pruebas se ejecutaron y qué limitaciones se deben conocer antes de presentar el sistema como terminado.

## 1. Objetivo del proyecto

GymFlow adapta un sistema de citas médicas al manejo de un gimnasio:

| Referencia médica | GymFlow |
|---|---|
| Cita | Reserva de clase |
| Paciente | Socio |
| Médico | Entrenador |
| Especialidad | Disciplina |
| Consulta/expediente | Asistencia y pagos |

La reserva de clases es el flujo principal; los demás módulos apoyan la inscripción y operación.

## 2. Qué se construyó y por qué

### Base de datos

Los scripts en `database/` crean las tablas de roles, usuarios, socios, entrenadores, planes, membresías, clases, reservas, pagos y asistencias. Las claves foráneas expresan relaciones entre esas entidades; las restricciones e índices protegen algunos datos y facilitan búsquedas.

- `01_create_tables.sql`: crea esquema, relaciones, restricciones e índices.
- `02_seed_data.sql`: inserta roles y datos de demostración.
- `03_views_reports.sql`: define vistas agregadas para reportes.
- `docs/diagrama_er.md`: representa visualmente las relaciones.

### API Data

`Data` es el servicio que conoce la base de datos. Usa Slim para recibir HTTP y Eloquent/Capsule para ejecutar consultas. Expone endpoints de consulta, operaciones CRUD genéricas y validación específica para crear reservas.

### API Business

`Business` es el punto de entrada para la web. Llama a Data por HTTP con Guzzle, devuelve respuestas JSON y, en el login, firma tokens JWT. Un middleware comprueba la firma y expiración del token en rutas protegidas.

### Aplicación web

`Presentation` es una SPA Angular. El Router carga pantallas bajo demanda; el guard redirige a Login si no hay un token local; el interceptor adjunta el token a las solicitudes HTTP. Signals almacenan datos de pantalla de forma reactiva.

### Docker

`docker-compose.yml` levanta cuatro servicios separados: MySQL, API Data, API Business y Angular servido por nginx. MySQL tiene volumen persistente y healthcheck; Data espera a que la base esté saludable antes de iniciar.

### Base móvil

`mobile-app/` declara Capacitor y los plugins de cámara, geolocalización y preferencias. Es una preparación de dependencias/configuración, no una app móvil funcional completa: faltan las pantallas móviles y la implementación de cámara/GPS.

## 3. Funcionalidad que ya se puede demostrar

- Docker construye las imágenes de los tres servicios de aplicación.
- MySQL se inicializa con estructura y datos demo.
- La web responde en `http://localhost:4200`.
- `/health` responde en las APIs Business y Data.
- `POST /api/auth/login` verifica credenciales y devuelve un JWT.
- Se pueden consultar listados paginados y registros por ID de los recursos CRUD expuestos.
- Crear una reserva comprueba que exista membresía vigente, clase y cupo, y rechaza duplicados activos.
- Los reportes tienen endpoints para reservas, ingresos, ocupación y estado de membresías.
- La pantalla de Reportes permite exportar a CSV lo recibido de esos endpoints.

## 4. Cómo ejecutar

En PowerShell, desde la raíz:

```powershell
Copy-Item .env.example .env
docker compose up -d --build
docker compose ps
```

Credenciales locales:

| Usuario | Contraseña |
|---|---|
| `admin` | `password` |
| `entrenador1` | `password` |
| `socio1` | `password` |

Puertos: web `4200`, Business `9090`, Data `8080`, MySQL `3307`.

Para detener servicios y conservar datos:

```powershell
docker compose down
```

El volumen MySQL preserva datos entre ejecuciones. Los scripts de inicialización no se vuelven a aplicar si el volumen ya contiene una base existente.

## 5. Comprobaciones realizadas

Se construyeron las imágenes Docker de `webdatos`, `webnegocio` y `web`; se comprobó la configuración Compose; se inició el conjunto y se observó MySQL como `healthy`. También se verificó:

- respuesta satisfactoria de `GET /health` en ambas APIs;
- respuesta HTTP 200 de la web;
- login del usuario de demostración con respuesta `success: true` y token JWT.

Estas comprobaciones son pruebas de construcción y humo. **No equivalen** a una suite completa de pruebas unitarias, autorización por rol, pruebas móviles o validación integral de todos los flujos.

## 6. Alcance y limitaciones conocidas

La versión es una base funcional para continuar, no el cierre de todos los requisitos del proyecto:

- JWT valida la identidad del token, pero todavía no se hacen cumplir permisos diferenciados por rol en cada operación.
- Los endpoints CRUD son genéricos y requieren validaciones de negocio más completas.
- Crear una reserva tiene reglas iniciales, pero faltan reprogramación completa, límite de cancelación por anticipación y manejo robusto de concurrencia.
- La restricción única de socio/clase impide volver a reservar esa misma clase después de cancelarla; debe ajustarse si el negocio permite re-reservas.
- La interfaz muestra listados y acciones puntuales; no contiene formularios para todos los CRUD ni una pantalla para crear reservas.
- Los reportes tienen endpoints y descarga CSV, pero faltan filtros por fechas, gráficos y controles interactivos.
- La configuración móvil declara dependencias; cámara QR, ubicación, almacenamiento seguro y construcción Android siguen pendientes.
- No se ha configurado Swagger/OpenAPI ni una suite automática de pruebas de servicios.
- Se debe reemplazar la clave JWT y las contraseñas de demostración antes de cualquier despliegue público.

El seguimiento por áreas y la explicación de sus dependencias están en [docs/estado_proyecto.md](docs/estado_proyecto.md).

## 7. GitHub y commits

El trabajo está organizado en commits locales:

1. `fd6419f` — base de base de datos y Docker.
2. `348b4f4` — APIs Business y Data.
3. `a19cbea` — web Angular y base móvil.
4. `34a351b` — documentación.

El remoto configurado es `https://github.com/AxlHB85/proyecto_desarrollo_4.git`. El intento de push quedó pendiente porque Git Credential Manager necesita que el usuario complete la autenticación con GitHub:

```powershell
git push -u origin master
```

No se almacenó contraseña ni token GitHub en el repositorio.
