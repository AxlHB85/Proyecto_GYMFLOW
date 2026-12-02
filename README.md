# GymFlow

GymFlow es un proyecto académico de gestión de gimnasios inspirado en la arquitectura de CitasMedicas. Cambia las citas por reservas de clases, los pacientes por socios, los médicos por entrenadores y las especialidades por disciplinas.

El proyecto está en una **primera versión ejecutable**: la base de datos, los servicios Docker, las dos APIs PHP y una SPA Angular ya están construidos. Se verificaron los builds de Docker, las páginas de salud de las APIs, la respuesta de la web y el inicio de sesión con JWT. Algunas funciones pedidas para la versión final aún están pendientes; se enumeran en [Estado del proyecto](docs/estado_proyecto.md).

## Arquitectura explicada

La aplicación tiene cuatro procesos separados:

1. **Presentation (Angular/nginx):** muestra las pantallas y envía peticiones HTTP.
2. **Business (Slim):** recibe las peticiones del navegador, emite JWT al iniciar sesión y coordina las llamadas a Data.
3. **Data (Slim/Eloquent):** ejecuta consultas contra MySQL y devuelve resultados JSON.
4. **MySQL:** guarda usuarios, socios, entrenadores, clases, reservas, membresías, pagos y asistencias.

El flujo de una operación normalmente es:

```text
Navegador → Business → Data → MySQL
Navegador ← Business ← Data ← MySQL
```

La estructura sigue la separación Business/Data del proyecto de referencia, ajustada a este repositorio.

## Tecnologías

- PHP 8.5, Slim 4 y PHP-DI.
- Eloquent 12 y MySQL 9.7.
- Guzzle para la comunicación entre las APIs.
- Firebase JWT para emitir y validar tokens en Business.
- Angular 22 standalone, Router, HttpClient y Signals.
- Docker Compose y nginx.
- Capacitor 8 preparado como base para la aplicación móvil.

## Requisitos para ejecutar

- Docker Desktop con Docker Compose.
- Git, si se desea clonar el repositorio.
- Un navegador web.

No hace falta instalar PHP, Node o MySQL localmente para levantar el conjunto: Docker construye las imágenes. Para compilar Angular directamente en Windows se necesita una versión de Node compatible con Angular 22; la imagen web usa Node 24.

## Inicio rápido en Windows

Desde PowerShell, en la carpeta del proyecto:

```powershell
Copy-Item .env.example .env
docker compose up -d --build
docker compose ps
```

La primera construcción puede tardar porque descarga imágenes y dependencias. Cuando termine, abre:

- **Aplicación web:** http://localhost:4200
- **API Business:** http://localhost:9090
- **API Data:** http://localhost:8080
- **MySQL desde el equipo:** `localhost:3307`

Para comprobar que las APIs están respondiendo:

```powershell
Invoke-RestMethod http://localhost:9090/health
Invoke-RestMethod http://localhost:8080/health
```

### Compartir la aplicación

Para que otras personas accedan a una instancia temporal, comparte únicamente el puerto `4200` desde VS Code. El navegador usa rutas relativas (`/api`) y Nginx reenvía las solicitudes a Business dentro de Docker. No compartas los puertos `3307`, `8080` ni `9090`; la base de datos y las API se publican solo en la interfaz local de tu equipo.

Las cuentas de demostración y sus contraseñas son públicas en este repositorio. Usa la aplicación compartida solo para pruebas, sin datos reales ni información sensible, y limita quién puede acceder al puerto.

Para detener los contenedores sin borrar la base de datos:

```powershell
docker compose down
```

La base persiste en el volumen `gymflow_mysql`. Los scripts de `database/` se aplican automáticamente cuando MySQL inicializa un volumen vacío; no se vuelven a ejecutar al reiniciar un volumen existente.

## Acceso de demostración

Los usuarios iniciales comparten la contraseña `password`:

| Rol asignado | Usuario | Contraseña |
|---|---|---|
| Administrador | `admin` | `password` |
| Entrenador | `entrenador1` | `password` |
| Socio | `socio1` | `password` |

Son cuentas únicamente para desarrollo y demostración local. No reutilices esta contraseña ni los valores de `.env.example` en un servidor público. Para un entorno real, cambia los secretos y crea credenciales seguras.

La base de demostración incluye 50 cuentas en total: 3 administradores, 10 entrenadores y 37 socios. Los nombres usan ortografía española y tildes. Las cuentas añadidas por `database/07_seed_demo_users.sql` comparten la contraseña temporal `GymDemo2026!`; las cuentas ya existentes conservan sus contraseñas. Cambia las contraseñas temporales antes de usar el sistema fuera de una demostración local.

## Qué se puede probar en la interfaz

- **Login:** valida las credenciales contra Data y guarda el JWT en el navegador.
- **Administrador/recepción:** crea cuentas y elige rol (administrador, entrenador o socio), registra socios con un plan y un nivel de acceso, busca por nombre con sugerencias y consulta/renueva membresías con sus días restantes. Cada alta o renovación registra automáticamente el pago calculado con el nivel de acceso. También puede desactivar cuentas (lo que cancela las membresías vigentes), administrar la cartera de cada entrenador, crear clases con horario y periodo de inscripción, y agregar socios con membresía vigente dentro de ese periodo. Al cerrar la inscripción, las clases dejan de aparecer en las listas activas, pero se conserva el historial.
- **Entrenador:** busca y agrega socios a su cartera, asigna o modifica rutinas y planes de alimentación desde la agenda semanal de siete días, y registra afectaciones de sus socios asignados.
- **Socio:** consulta su membresía, nivel de acceso y días restantes, entrenadores asignados y rutina y alimentación del día; registra peso, estatura y notas para su entrenador.
- **Niveles de acceso:** Entrenamiento (pesas y cardio), Entrenamiento + piscina, y Acceso completo (incluye clases grupales). Se seleccionan aparte de la duración de la membresía. Los multiplicadores 1.00×, 1.40× y 1.80× son una propuesta de configuración para el proyecto, no tarifas verificadas de un gimnasio local.
- **Clases:** lista las actividades con disciplina, horario y ocupación. Las clases, reservas, cuentas y perfiles se guardan en MySQL.
- **Administración:** consulta reservas, reportes y listados disponibles.
- **Reportes:** consulta cinco endpoints, incluido el historial de pagos, y permite descargar los datos recibidos como CSV.

Solo los entrenadores pueden registrar o consultar afectaciones de sus socios asignados. Los permisos se validan en Business y las llamadas a Data requieren una credencial interna de servicio. Para una base existente, aplica los scripts `database/04_training_portal.sql` hasta `database/10_spanish_cr_names.sql` una vez y en orden; los scripts de inicialización no se ejecutan automáticamente sobre un volumen ya creado. El estado detallado se encuentra en [docs/estado_proyecto.md](docs/estado_proyecto.md).

## Prueba de inicio de sesión por API

```powershell
$body = @{ username = 'socio1'; password = 'password' } | ConvertTo-Json
$login = Invoke-RestMethod `
  -Uri 'http://localhost:9090/api/auth/login' `
  -Method Post `
  -ContentType 'application/json' `
  -Body $body
$token = $login.data.accessToken
```

Para consultar un recurso protegido:

```powershell
Invoke-RestMethod `
  -Uri 'http://localhost:9090/api/classes?page=1&pageSize=10' `
  -Headers @{ Authorization = "Bearer $token" }
```

Se puede importar [docs/postman_collection.json](docs/postman_collection.json) en Postman para probar las solicitudes de ejemplo.
El contrato OpenAPI está en [docs/openapi.yaml](docs/openapi.yaml) y puede abrirse en Swagger Editor.

## Estructura principal

```text
Business/       API que atiende la aplicación y emite tokens
Data/           API que consulta y modifica los datos
Presentation/   SPA Angular y configuración de nginx
mobile-app/     Configuración inicial de Capacitor/plugins
database/       Esquema SQL, datos demo y vistas de reportes
docs/           Manuales, diagrama ER y estado del proyecto
docker-compose.yml
IMPLEMENTACION.md
```

## Documentación

- [Estado, alcance actual y pendientes](docs/estado_proyecto.md)
- [Documento técnico: arquitectura, API y base de datos](docs/documento_tecnico.md)
- [Manual de usuario](docs/manual_usuario.md)
- [Diagrama entidad-relación](docs/diagrama_er.md)
- [Colección Postman](docs/postman_collection.json)
- [Registro de implementación](IMPLEMENTACION.md)
- [Preparación móvil](mobile-app/README.md)

## Git y GitHub

El historial local contiene commits separados por etapas (base, APIs, interfaz y documentación). El remoto apunta a `AxlHB85/proyecto_desarrollo_4`. El `git push` aún requiere completar la autenticación de GitHub en el equipo:

```powershell
git push -u origin master
```

Después del primer push, los cambios siguientes se publican con `git push`.
