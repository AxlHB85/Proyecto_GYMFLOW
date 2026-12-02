# GymFlow Mobile

La app Android reutiliza las pantallas Angular de `Presentation`. La preferencia para mostrar avisos de membresía se guarda en el almacenamiento nativo de Capacitor Preferences.

## Preparar Android

Requiere Node.js 24, Android Studio y el Android SDK.

```powershell
Set-Location ..\Presentation
npm install
npm run build

Set-Location ..\mobile-app
npm install
npm run add:android
npm run sync
npm run android
```

`npm run add:android` se ejecuta una sola vez. Para las siguientes compilaciones, basta con `npm run sync`.

## API en el emulador

En un emulador Android, la app usa `http://10.0.2.2:4200/api`, que se conecta al puerto web de Docker y de ahí al backend. Asegúrate de tener la aplicación web levantada con `docker compose up -d`.

`server.cleartext` está habilitado para desarrollo local con HTTP. No uses esta configuración para publicar una versión de producción; en producción configura HTTPS y la URL del servidor correspondiente.
