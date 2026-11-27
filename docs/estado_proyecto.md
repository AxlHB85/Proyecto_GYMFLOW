# Estado del proyecto y plan de continuación

**Actualizado:** 27 de noviembre de 2026
**Resumen:** versión local con administración de membresías, roles y portales de entrenador/socio; quedan pendientes otras funciones del proyecto final.

## 1. Qué está listo

| Área | Estado | Explicación |
|---|---|---|
| Análisis de referencia | Hecho | Se revisó `C:\CitasMedicas`; se conservó el stack Slim/PHP, Angular, MySQL y separación Business/Data. |
| Base SQL | Implementada | Además del esquema inicial, `04_training_portal.sql` agrega relaciones entrenador-socio, mediciones y asignaciones diarias de rutina/alimentación. |
| Datos demo | Implementado | Roles, tres cuentas, un entrenador, un socio, planes, clases, membresía, reserva y pago. |
| API Data | Operativa | Altas de cuenta y membresía, búsqueda de socios, renovación por duración de plan, asignaciones y mediciones. Las solicitudes requieren una credencial interna de Business. |
| API Business | Operativa | Emite JWT y aplica permisos Admin/Trainer/Member en rutas; transmite identidad verificada a Data para operaciones personales. |
| Web Angular | Operativa para estas funciones | Administración/recepción busca vencimientos, crea cuentas y selecciona roles; entrenadores gestionan clientes y planes; socios consultan su día, entrenadores, membresía y progreso. |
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
- La compilación de Angular 22 y la construcción de las dos imágenes PHP se completaron con Docker.

Estas son comprobaciones de construcción y humo. Todavía no hay cobertura unitaria/integración suficiente para afirmar que todos los módulos cumplen la rúbrica.

## 3. Pendientes importantes

### Prioridad 1 — Corrección y seguridad de reglas

- Limitar la publicación del puerto de Data a la red privada al preparar un despliegue; sus rutas ya exigen una credencial interna.
- Unificar el manejo de errores de Business cuando Data devuelve 4xx/5xx.
- Incorporar validación de entradas y respuestas específicas por entidad.
- Ajustar reserva/cancelación para mantener el contador de cupos correcto bajo concurrencia.
- Implementar regla de cancelación con mínimo de horas, traslapes y reprogramación.
- Decidir cómo manejar re-reservas cuando se canceló una reserva anterior.

### Prioridad 2 — Completar funciones de producto

- Formularios web para editar clases, planes, pagos y asistencias.
- Formulario para buscar clases y crear reserva desde la web.
- Flujos de entrenador para agenda y asistencia; flujo de socio para sus propias reservas.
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

1. Añadir pruebas de autorización y reglas de membresía/entrenamiento.
2. Completar las reglas de reserva/cancelación, porque afectan seguridad y consistencia.
3. Terminar los formularios administrativos que faltan.
4. Completar reportes y filtros.
5. Implementar los flujos móviles y hardware.
6. Cerrar documentación, pruebas de aceptación y publicación en GitHub.
