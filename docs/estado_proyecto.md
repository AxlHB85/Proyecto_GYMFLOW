# Estado del proyecto y plan de continuación

**Actualizado:** 24 de noviembre de 2026  
**Resumen:** versión inicial construida y desplegada localmente con Docker. Aún no representa el cierre de todos los requerimientos del proyecto final.

## 1. Qué está listo

| Área | Estado | Explicación |
|---|---|---|
| Análisis de referencia | Hecho | Se revisó `C:\CitasMedicas`; se conservó el stack Slim/PHP, Angular, MySQL y separación Business/Data. |
| Base SQL | Base implementada | Tablas de usuarios/roles, socios, entrenadores, planes, membresías, clases, reservas, pagos y asistencias; restricciones e índices iniciales. |
| Datos demo | Implementado | Roles, tres cuentas, un entrenador, un socio, planes, clases, membresía, reserva y pago. |
| API Data | Base operativa | Conexión Eloquent, lecturas paginadas, CRUD genérico inicial, autenticación de credenciales, reglas iniciales de reserva y cuatro reportes. |
| API Business | Base operativa | Proxy HTTP a Data, login con JWT, validación de token en rutas protegidas, CORS y respuestas JSON. |
| Web Angular | Base ejecutable | Login, guard, interceptor, Dashboard, listados de clases/socios/reservas y pantalla de reportes/CSV. |
| Docker | Operativo local | MySQL, Data, Business y Web; volumen persistente y healthcheck de MySQL. |
| Documentación | En progreso | README, documento técnico, manual, modelo ER, Postman y este estado. |
| App móvil | Solo preparación | Configuración Capacitor y dependencias declaradas; no hay flujos móviles funcionales. |
| Git | Commits locales hechos | El remoto está configurado; el push queda pendiente de autenticación de GitHub. |

## 2. Comprobaciones completadas

- `docker compose config` validó el archivo Compose.
- Se construyeron las imágenes de Data, Business y Web.
- Los cuatro contenedores iniciaron; MySQL reportó estado saludable.
- `GET /health` respondió correctamente tanto en Business como en Data.
- La web respondió HTTP 200.
- El login demo de `socio1` produjo respuesta correcta y JWT.

Estas son comprobaciones de construcción y humo. Todavía no hay cobertura unitaria/integración suficiente para afirmar que todos los módulos cumplen la rúbrica.

## 3. Pendientes importantes

### Prioridad 1 — Corrección y seguridad de reglas

- Aplicar autorización real por rol y validar que Socio solo acceda a sus propios datos.
- No exponer Data fuera de la red privada en ambientes publicados.
- Unificar el manejo de errores de Business cuando Data devuelve 4xx/5xx.
- Incorporar validación de entradas y respuestas específicas por entidad.
- Ajustar reserva/cancelación para mantener el contador de cupos correcto bajo concurrencia.
- Implementar regla de cancelación con mínimo de horas, traslapes y reprogramación.
- Decidir cómo manejar re-reservas cuando se canceló una reserva anterior.

### Prioridad 2 — Completar funciones de producto

- Formularios web para crear/editar/eliminar socios, clases, entrenadores, planes, membresías, pagos y usuarios.
- Formulario para buscar clases y crear reserva desde la web.
- Flujos de entrenador para agenda y asistencia; flujo de socio para sus propias reservas y membresía.
- Búsqueda y filtros de listas, metadatos de paginación en la interfaz.
- Filtros de período, gráficos y exportaciones más completas en reportes.
- CRUD y estado visual para pagos, membresías y asistencias.

### Prioridad 3 — Móvil y pruebas

- Crear la aplicación Android Capacitor y configurar el proceso reproducible de build.
- Implementar login y almacenamiento seguro de token.
- Implementar cámara/QR o GPS en una pantalla de check-in.
- Añadir pruebas unitarias para servicios/reglas de negocio y pruebas de API.
- Probar Angular y la integración web contra todos los servicios Docker.

### Prioridad 4 — Entrega académica

- Añadir Swagger/OpenAPI y colección Postman alineada con todas las rutas.
- Ampliar documento técnico y manual a medida que se completen pantallas.
- Capturar pantallas reales para el manual.
- Revisar credenciales/secrets y dejar valores de ejemplo solo para desarrollo.
- Publicar los commits locales en GitHub una vez que el usuario autentique Git Credential Manager.

## 4. GitHub

Commits locales:

| Commit | Contenido |
|---|---|
| `fd6419f` | Base SQL, seed, Compose y diagrama |
| `348b4f4` | APIs PHP Business/Data |
| `a19cbea` | Web Angular y preparación móvil |
| `34a351b` | Documentación inicial |

Remoto configurado: `https://github.com/AxlHB85/proyecto_desarrollo_4.git`. El push no se completó porque Git Credential Manager no pudo abrir el flujo interactivo de inicio de sesión en esta sesión. Después de iniciar sesión en GitHub desde Git en el equipo, ejecutar:

```powershell
git push -u origin master
```

## 5. Secuencia recomendada de trabajo

1. Completar autorización por rol y reglas de reserva/cancelación, porque afectan seguridad y consistencia.
2. Agregar pruebas para esas reglas antes de ampliar pantallas.
3. Terminar CRUD y flujos web sobre las APIs verificadas.
4. Completar reportes y filtros.
5. Implementar los flujos móviles y hardware.
6. Cerrar documentación, pruebas de aceptación y publicación en GitHub.
