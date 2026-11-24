# GymFlow Mobile — estado de preparación

Esta carpeta contiene una **base de configuración**, no una aplicación móvil terminada.

## Preparado

- Identificador/nombre de app de Capacitor.
- Dependencias de Android para Capacitor.
- Dependencias declaradas para Cámara, Geolocalización y Preferences.
- Intención de reutilizar la API Business en `http://localhost:9090` durante el desarrollo local.

## Pendiente antes de poder demostrarla como app

- Generar y mantener el proyecto nativo Android (`android/`).
- Definir el proceso de build y sincronización con el artefacto Angular.
- Implementar pantallas móviles de login, clases, reservas, membresía y perfil.
- Reutilizar servicios y configurar una URL de API adecuada para emulador/dispositivo.
- Implementar almacenamiento seguro de sesión y manejo de expiración JWT.
- Implementar un flujo real de cámara/QR para check-in y/o lectura de ubicación.
- Solicitar y manejar permisos de Android, errores y pruebas en dispositivo.

Los paquetes declarados por sí solos no activan cámara, GPS ni persistencia segura. Consulte [estado_proyecto.md](../docs/estado_proyecto.md) para el plan general.
