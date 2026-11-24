# GymFlow

Sistema de gestión para gimnasios, inspirado en la arquitectura y convenciones del proyecto de referencia CitasMedicas.

## Arquitectura prevista

- **Business:** API de negocio PHP con Slim, equivalente a la capa de negocio de CitasMedicas.
- **Data:** API de datos PHP con Slim, Eloquent y MySQL.
- **Presentation:** aplicación web Angular standalone. Capacitor será integrado en esta aplicación para la versión móvil.
- **database:** scripts de esquema y datos iniciales.
- **docs:** documentación técnica y de usuario.

El modelo de citas se adaptará a reservas de clases; pacientes a socios; médicos a entrenadores; y especialidades a disciplinas. Los nombres de código se mantendrán en inglés y los textos de interfaz en español.

## Stack de referencia

PHP 8.5, Slim 4, PHP-DI, Eloquent 12, MySQL 9.7, Angular 22, pnpm 12.9.1 y Capacitor 8. Se sigue el stack encontrado en CitasMedicas en lugar de la alternativa ASP.NET Core/SQL Server sugerida inicialmente.

## Estado

Estructura inicial creada. La base de datos, APIs, interfaz, pruebas, contenedores y documentación se incorporarán en las fases siguientes.

## Configuración

1. Copiar `.env.example` a `.env`.
2. Reemplazar los valores de ejemplo por valores locales seguros antes de iniciar servicios.

Las instrucciones completas para instalación, Docker, pruebas y credenciales de demostración se agregarán al finalizar las fases correspondientes.
