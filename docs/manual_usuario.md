# Manual de usuario — GymFlow

## 1. Iniciar el sistema

Necesitas Docker Desktop iniciado. En PowerShell, desde la carpeta del proyecto:

```powershell
Copy-Item .env.example .env
docker compose up -d --build
docker compose ps
```

Cuando MySQL esté saludable, abre http://localhost:4200. Para detener los contenedores sin borrar datos:

```powershell
docker compose down
```

## Compartir acceso temporalmente

Para que otras personas abran la aplicación desde un enlace de VS Code, comparte únicamente el puerto `4200`. La interfaz envía las llamadas a `/api` en el mismo origen y Nginx las reenvía a Business dentro de Docker. No compartas los puertos `3307`, `8080` ni `9090`: corresponden a MySQL y las API, y solo deben estar disponibles localmente.

La aplicación incluye cuentas y contraseñas de demostración conocidas. Utiliza este acceso solo para pruebas, no ingreses datos reales o sensibles y limita el puerto compartido a las personas que deban probarlo.

## 2. Cuentas de demostración

| Rol | Usuario | Contraseña |
|---|---|---|
| Administrador / recepción | `admin` | `password` |
| Entrenador | `entrenador1` | `password` |
| Socio | `socio1` | `password` |

Son cuentas locales para demostración. Cambia las credenciales de ejemplo antes de cualquier despliegue público.

La base incluye 50 cuentas: 3 administradores, 10 entrenadores y 37 socios. Los nombres de ejemplo usan ortografía española y tildes. Las cuentas añadidas por `database/07_seed_demo_users.sql` usan la contraseña temporal `GymDemo2026!`; las cuentas existentes conservan sus contraseñas. El script agrega solo las cuentas que falten para llegar a esos totales.

## 3. Iniciar sesión

1. Escribe el nombre de usuario y contraseña.
2. Pulsa **Ingresar**.
3. La aplicación abre el espacio correspondiente al rol.
4. Pulsa **Cerrar sesión** para terminar la sesión.

Los permisos se validan en la API, no solo ocultando opciones en la interfaz.

## 4. Administrador y recepción

En **Socios**, escribe al menos dos letras del nombre. Aparece una lista desplegable de coincidencias con nombre y documento para distinguir a personas con nombres iguales. Al seleccionar un socio, consulta el plan, la fecha de vencimiento y los días restantes.

Al registrar un socio o renovar una membresía, selecciona tanto el plan de duración como el nivel de acceso:

- **Entrenamiento:** áreas de pesas y cardio (1.00× el precio del plan).
- **Entrenamiento + piscina:** áreas de entrenamiento y piscina (1.40×).
- **Acceso completo:** entrenamiento, piscina y clases grupales (1.80×).

La pantalla muestra el total estimado antes de guardar. Estos multiplicadores son una propuesta de configuración del proyecto y no una cotización de un gimnasio local. El vencimiento se calcula usando la duración del plan. Si la membresía actual aún está vigente, la nueva comienza al día siguiente de su vencimiento. Cada alta o renovación registra también un pago por el total del plan multiplicado por el nivel de acceso elegido.

En **Crear cuenta**, registra nombre completo, usuario y contraseña inicial (mínimo ocho caracteres), y selecciona uno de los roles disponibles:

- **Socio:** requiere documento, fecha de nacimiento y plan inicial; se crea su membresía con inicio de hoy y vencimiento según la duración del plan.
- **Entrenador:** requiere disciplina y número de licencia.
- **Administrador:** puede usarse también para la operación de recepción/caja.

En **Roles de las cuentas** se puede cambiar el rol si la cuenta ya tiene un perfil compatible de socio o entrenador. Desde esa lista también puedes desactivar o reactivar otras cuentas. Desactivar una cuenta de socio cancela sus membresías vigentes; reactivarlo no las restaura, por lo que requiere una nueva membresía. No es posible desactivar la cuenta con la que tienes la sesión iniciada.

En **Socios por entrenador**, selecciona un entrenador para consultar su cartera y quitarle socios asignados.

Las afectaciones son información de uso exclusivo del entrenador: solo el entrenador asignado puede registrarlas y consultarlas.

En **Clases y asignar socios**, crea una actividad (por ejemplo, Zumba), indica su disciplina y entrenador, el periodo de inscripción, la fecha y hora de inicio y fin de la sesión, y el cupo. El periodo de inscripción debe cerrar antes de que inicie la clase. Luego elige un socio activo para agregarlo durante ese periodo. Cuando cierre la inscripción, la clase desaparece de las listas activas; la clase y sus reservas se conservan para el historial. La reserva solo se crea si el socio tiene una membresía vigente.

## 5. Entrenador

En **Entrenamiento**, busca un socio por nombre y agrégalo a tu cartera. Solo los socios asignados a ti se pueden seleccionar para crear planes o registrar afectaciones. Al seleccionar un cliente puedes consultar las afectaciones guardadas para esa persona.

Al seleccionar un cliente puedes consultar las medidas, notas y afectaciones que ha registrado. Para crear una afectación, agrega un título y los detalles; el sistema guarda automáticamente la fecha actual. Para asignar un plan, selecciona el socio, el tipo **Rutina del día** o **Alimentación del día**, la fecha, un título y las indicaciones. La agenda permite navegar por los siete días de la semana y cambiar entre ellos para revisar, modificar (incluida la fecha) o eliminar asignaciones.

## 6. Socio

En **Mi entrenamiento** puedes:

- ver a tus entrenadores asignados;
- consultar la rutina y alimentación correspondientes al día actual;
- revisar el nombre del plan, el nivel de acceso, su vencimiento y los días restantes;
- registrar peso, estatura y notas para compartir con tu entrenador;
- consultar tu historial reciente de medidas.

Si no aparecen rutinas o planes de alimentación, consulta con el entrenador para confirmar que te haya asignado planes para hoy.

## 7. Clases y reportes

La pantalla **Clases** permite consultar actividades, disciplina, horario y ocupación. El Administrador puede crear clases y agregar socios con membresía vigente; también puede consultar reservas y reportes, y descargar estos últimos como CSV.

## 8. Base de datos existente

La base persiste en el volumen `gymflow_mysql`. La primera inicialización aplica los scripts de `database/`; los scripts de inicialización no vuelven a ejecutarse sobre volúmenes existentes. Al actualizar una base existente, aplica los scripts `database/04_training_portal.sql` hasta `database/10_spanish_cr_names.sql`, una sola vez y en orden:

```powershell
docker compose exec -T db sh -c 'mysql -uroot -p"$MYSQL_ROOT_PASSWORD" "$MYSQL_DATABASE" < /docker-entrypoint-initdb.d/04_training_portal.sql'
docker compose exec -T db sh -c 'mysql -uroot -p"$MYSQL_ROOT_PASSWORD" "$MYSQL_DATABASE" < /docker-entrypoint-initdb.d/05_coach_membership_access.sql'
docker compose exec -T db sh -c 'mysql -uroot -p"$MYSQL_ROOT_PASSWORD" "$MYSQL_DATABASE" < /docker-entrypoint-initdb.d/06_user_full_names.sql'
docker compose exec -T db sh -c 'mysql -uroot -p"$MYSQL_ROOT_PASSWORD" "$MYSQL_DATABASE" < /docker-entrypoint-initdb.d/07_seed_demo_users.sql'
docker compose exec -T db sh -c 'mysql -uroot -p"$MYSQL_ROOT_PASSWORD" "$MYSQL_DATABASE" < /docker-entrypoint-initdb.d/08_normalize_demo_names.sql'
docker compose exec -T db sh -c 'mysql -uroot -p"$MYSQL_ROOT_PASSWORD" "$MYSQL_DATABASE" < /docker-entrypoint-initdb.d/09_class_registration_window.sql'
docker compose exec -T db sh -c 'mysql --default-character-set=utf8mb4 -uroot -p"$MYSQL_ROOT_PASSWORD" "$MYSQL_DATABASE" < /docker-entrypoint-initdb.d/10_spanish_cr_names.sql'
```

Los scripts agregan las tablas/campos requeridos, completan los totales de cuentas de demostración y normalizan los nombres de ejemplo en español. No eliminan el volumen ni los registros existentes.

## 9. Protección de datos

Business comprueba el JWT y el rol para las operaciones protegidas. Data requiere una credencial interna de servicio y no debe exponerse directamente en un entorno publicado. No compartas el token interno; configura secretos distintos de los valores de ejemplo antes de desplegar.
