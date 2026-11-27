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

## 2. Cuentas de demostración

| Rol | Usuario | Contraseña |
|---|---|---|
| Administrador / recepción | `admin` | `password` |
| Entrenador | `entrenador1` | `password` |
| Socio | `socio1` | `password` |

Son cuentas locales para demostración. Cambia las credenciales de ejemplo antes de cualquier despliegue público.

## 3. Iniciar sesión

1. Escribe el nombre de usuario y contraseña.
2. Pulsa **Ingresar**.
3. La aplicación abre el espacio correspondiente al rol.
4. Pulsa **Cerrar sesión** para terminar la sesión.

Los permisos se validan en la API, no solo ocultando opciones en la interfaz.

## 4. Administrador y recepción

En **Socios**, escribe al menos dos letras del nombre. Aparece una lista desplegable de coincidencias con nombre y documento para distinguir a personas con nombres iguales. Al seleccionar un socio, consulta el plan, la fecha de vencimiento y los días restantes.

Para renovar, elige un plan y pulsa **Renovar membresía**. El vencimiento se calcula usando la duración del plan. Si la membresía actual aún está vigente, la nueva comienza al día siguiente de su vencimiento.

En **Crear cuenta**, registra nombre completo, usuario y contraseña inicial (mínimo ocho caracteres), y selecciona uno de los roles disponibles:

- **Socio:** requiere documento, fecha de nacimiento y plan inicial; se crea su membresía con inicio de hoy y vencimiento según la duración del plan.
- **Entrenador:** requiere disciplina y número de licencia.
- **Administrador:** puede usarse también para la operación de recepción/caja.

En **Roles de las cuentas** se puede cambiar el rol si la cuenta ya tiene un perfil compatible de socio o entrenador.

## 5. Entrenador

En **Entrenamiento**, busca un socio por nombre y agrégalo a tu cartera. Solo los socios asignados a ti se pueden seleccionar para crear planes.

Al seleccionar un cliente puedes consultar las medidas y notas que ha registrado. Para asignar un plan, selecciona el socio, el tipo **Rutina del día** o **Alimentación del día**, la fecha, un título y las indicaciones. Puedes revisar tus asignaciones cambiando la fecha de la agenda.

## 6. Socio

En **Mi entrenamiento** puedes:

- ver a tus entrenadores asignados;
- consultar la rutina y alimentación correspondientes al día actual;
- revisar el nombre del plan de gimnasio, su vencimiento y los días restantes;
- registrar peso, estatura y notas para compartir con tu entrenador;
- consultar tu historial reciente de medidas.

Si no aparecen rutinas o dietas, consulta con el entrenador para confirmar que te haya asignado planes para hoy.

## 7. Clases y reportes

La pantalla **Clases** permite consultar las clases registradas, disciplina, horario y ocupación. El Administrador también tiene acceso a reservas y reportes; estos últimos permiten descargar CSV.

## 8. Base de datos existente

La base persiste en el volumen `gymflow_mysql`. La primera inicialización aplica los scripts de `database/`; los scripts de inicialización no vuelven a ejecutarse sobre volúmenes existentes. Al actualizar una base existente a esta versión, ejecuta una vez `database/04_training_portal.sql` para crear las tablas de asignaciones, rutinas y mediciones. Este script es aditivo y no elimina los registros existentes.

## 9. Protección de datos

Business comprueba el JWT y el rol para las operaciones protegidas. Data requiere una credencial interna de servicio y no debe exponerse directamente en un entorno publicado. No compartas el token interno; configura secretos distintos de los valores de ejemplo antes de desplegar.
