# GymFlow

GymFlow es un sistema web de gestión de gimnasios inspirado en CitasMedicas. Adapta el flujo de citas a reservas de clases y mantiene una arquitectura en tres capas.

## Stack

- PHP 8.5, Slim 4, PHP-DI
- Eloquent 12 y MySQL 9.7
- Angular 22 y RxJS Signals
- Capacitor 8
- Docker Compose y nginx

## Inicio rápido

```powershell
Copy-Item .env.example .env
docker compose up -d --build
```

URLs:

- Web: http://localhost:4200
- API Business: http://localhost:9090
- API Data: http://localhost:8080
- MySQL: localhost:3307

## Credenciales

- `admin` / `password`
- `entrenador1` / `password`
- `socio1` / `password`

## Construcción local

```powershell
docker compose build
docker compose up -d
```

Angular puede compilarse dentro de su Dockerfile con Node 24.

## Pruebas

```powershell
docker compose exec webnegocio php --version
docker compose build web webdatos webnegocio
```

Las pruebas estructurales del front-end se ubican junto a los componentes.

## Documentación

- [Documento técnico](docs/documento_tecnico.md)
- [Modelo ER](docs/diagrama_er.md)
- [Manual de usuario](docs/manual_usuario.md)
- [Colección Postman](docs/postman_collection.json)
- [App móvil](mobile-app/README.md)
