# Manual de usuario — GymFlow

Esta guía explica cómo iniciar GymFlow localmente y qué se puede demostrar en la versión actual. La interfaz continúa en desarrollo; por eso también se indica qué tareas todavía se realizan solo mediante la API.

## 1. Antes de entrar

Necesitas Docker Desktop iniciado. Abre PowerShell en la carpeta del proyecto y ejecuta:

```powershell
Copy-Item .env.example .env
docker compose up -d --build
```

Espera a que Docker indique que MySQL está saludable y que los cuatro contenedores están iniciados:

```powershell
docker compose ps
```

Luego abre http://localhost:4200.

Si la página no abre, confirma que Docker esté corriendo y consulta:

```powershell
docker compose logs web
docker compose logs webnegocio
docker compose logs webdatos
```

## 2. Cuentas de demostración

| Perfil asignado a la cuenta | Usuario | Contraseña |
|---|---|---|
| Administrador | `admin` | `password` |
| Entrenador | `entrenador1` | `password` |
| Socio | `socio1` | `password` |

Estas cuentas sirven para probar localmente. Aunque las cuentas tienen un rol guardado, la versión actual todavía no limita cada acción según ese rol; cualquiera que inicie sesión puede llegar a las rutas de Business protegidas por JWT.

## 3. Iniciar sesión

1. Escribe el nombre de usuario.
2. Escribe la contraseña.
3. Pulsa **Ingresar**.
4. Si las credenciales son válidas, la aplicación almacena el token de sesión en el navegador y muestra el Dashboard.
5. Pulsa **Cerrar sesión** para quitar el token del almacenamiento del navegador y regresar al Login.

Si aparece un error, revisa que los contenedores estén iniciados y que las credenciales se escriban exactamente como aparecen en la tabla.

## 4. Dashboard

El Dashboard consulta datos de la API y muestra cuatro cantidades:

- número de socios;
- número de clases;
- número de reservas;
- número de pagos.

Debajo presenta una lista resumida de reservas con su socio, clase y estado. Son conteos/listados informativos; aún no hay filtros de fechas ni gráficos en el Dashboard.

## 5. Clases

La pantalla **Clases** muestra las clases almacenadas, con nombre, disciplina, fecha/hora y cupos reservados sobre el total.

En esta versión la pantalla es de consulta. La creación y edición de clases está expuesta por la API, pero aún no hay formulario en la web.

## 6. Reservas

La pantalla **Reservas** muestra reservas guardadas y ofrece la acción **Cancelar**. La acción pregunta confirmación antes de enviar una actualización a la API. Si no se puede actualizar, se muestra un mensaje de error.

La interfaz todavía no tiene formulario para reservar una clase nueva. La creación se puede demostrar desde Postman:

1. inicia sesión con `socio1` en `POST http://localhost:9090/api/auth/login`;
2. copia `data.accessToken` de la respuesta;
3. agrega el encabezado `Authorization: Bearer <token>`;
4. envía `POST http://localhost:9090/api/reservations` con:

```json
{"member_id":1,"class_id":2}
```

Para que la reserva se acepte, el socio debe tener una membresía vigente, la clase debe existir y disponer de cupo, y no debe haber una reserva activa duplicada.

## 7. Socios

La pantalla **Socios** permite consultar documento, nombre, correo y estado activo. No hay todavía formularios web para crear, editar o eliminar socios.

## 8. Reportes

La pantalla **Reportes** consulta:

- reservas por clase y estado;
- ingresos agrupados por fecha;
- porcentaje de ocupación de clases;
- cantidades de membresías por estado.

El botón **Exportar CSV** descarga la información disponible para cada reporte. En esta versión no hay gráficos, filtros interactivos por fecha ni exportación PDF/Excel.

## 9. Qué significa el token y qué permisos existen

Después del login, Angular agrega el token JWT en el encabezado de cada petición a Business. Business comprueba que el token esté firmado correctamente y no haya expirado.

El token sirve como autenticación básica. **Todavía no existen permisos por perfil completos**: la interfaz no oculta módulos según el rol y la API no aplica una matriz Admin/Entrenador/Socio en cada acción.

## 10. Cerrar o reiniciar el sistema

Para parar los contenedores conservando datos:

```powershell
docker compose down
```

Para iniciarlos nuevamente:

```powershell
docker compose up -d
```

Los registros están en el volumen `gymflow_mysql`; por eso permanecen aunque se detengan los contenedores. No elimines el volumen si necesitas conservar la información.

## 11. Capturas pendientes

Agregar capturas reales después de iniciar el sistema:

- [CAPTURA: pantalla de login]
- [CAPTURA: Dashboard con datos demo]
- [CAPTURA: listado de clases]
- [CAPTURA: reservas y confirmación de cancelación]
- [CAPTURA: reportes y descarga CSV]
