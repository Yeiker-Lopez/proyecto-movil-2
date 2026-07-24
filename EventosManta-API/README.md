# EventosManta — API REST

Backend Laravel 13 con Sanctum y PostgreSQL para la app móvil EventosManta.

Documentación general: **[README principal](../README.md)**  
Referencia de endpoints: **[API.md](./API.md)**

---

## Instalación

```bash
composer install
copy .env.example .env
php artisan key:generate
```

Configura PostgreSQL en `.env`, luego:

```bash
php artisan migrate --seed
php artisan storage:link
php artisan serve --host=0.0.0.0 --port=8000
```

---

## Endpoints principales

| Método | Ruta | Descripción |
|--------|------|-------------|
| POST | `/api/register` | Registro cliente |
| POST | `/api/login` | Login |
| GET | `/api/me` | Usuario autenticado |
| PUT | `/api/me` | Actualizar perfil |
| GET | `/api/events` | Listar eventos |
| POST | `/api/tickets` | Comprar entrada |
| POST | `/api/tickets/validate` | Validar QR |
| GET | `/api/scans/recent` | Historial escaneos |
| GET/POST/DELETE | `/api/favorites` | Favoritos |
| POST | `/api/reviews` | Reseñas |

---

## Base de datos

- Nombre: `eventosmanta`
- Tablas: `users`, `events`, `tickets`, `favorites`, `reviews`, `scan_logs`, …

---

## Usuarios de prueba

Ver tabla completa en [API.md](./API.md#usuarios-de-prueba-seeders).
