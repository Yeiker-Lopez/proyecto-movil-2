# EventosManta — Documentación de la API REST

API backend para la app móvil **EventosManta** (React Native + Expo).  
Permite publicar eventos locales, comprar entradas con código QR, favoritos y reseñas.

---

## Información general

| Concepto | Valor |
|----------|-------|
| **Base URL (local)** | `http://127.0.0.1:8000/api` |
| **Formato** | JSON (`Content-Type: application/json`) |
| **Autenticación** | Laravel Sanctum — header `Authorization: Bearer {token}` |
| **Base de datos** | PostgreSQL (`eventosmanta`) |
| **CORS** | `*` (desarrollo móvil) |

### Arrancar el servidor

```powershell
cd EventosManta-API
php artisan serve --host=127.0.0.1 --port=8000
```

### Formato de respuestas

**Éxito:**
```json
{
  "success": true,
  "data": { ... },
  "message": "Texto opcional"
}
```

**Error:**
```json
{
  "success": false,
  "message": "Descripción del error",
  "errors": { "campo": ["mensaje"] }
}
```

### Códigos HTTP

| Código | Significado |
|--------|-------------|
| 200 | OK |
| 201 | Recurso creado |
| 401 | No autenticado / token inválido |
| 403 | Sin permisos (rol o no es dueño del recurso) |
| 404 | Recurso no encontrado |
| 422 | Validación o regla de negocio |
| 500 | Error del servidor |

---

## Roles

| Rol | Valor en BD | Permisos |
|-----|-------------|----------|
| Cliente | `cliente` | Registro libre, comprar tickets, favoritos, reseñas |
| Organizador | `organizador` | CRUD de sus eventos, ver asistentes, validar QR |
| Admin | `admin` | Acceso completo (solo seeder / admin) |

---

## Usuarios de prueba (seeders)

| Rol | Email | Password |
|-----|-------|----------|
| Admin | `admin@eventosmanta.com` | `admin123` |
| Organizador | `org1@eventosmanta.com` | `org123` |
| Organizador | `org2@eventosmanta.com` | `org123` |
| Organizador demo | `organizador@eventosmanta.com` | `password123` |
| Cliente | `cliente@eventosmanta.com` | `password123` |
| Cliente | `luis@email.com` | `123456` |
| Cliente | `ana@email.com` | `123456` |
| Cliente | `pedro@email.com` | `123456` |

Recargar datos de prueba:

```powershell
php artisan migrate:fresh --seed
```

---

## Autenticación

### POST `/register` — Registro (público)

Crea cuenta **solo como cliente**.

**Body:**
```json
{
  "nombre": "María López",
  "email": "maria@email.com",
  "password": "12345678",
  "password_confirmation": "12345678"
}
```

**Respuesta 201:**
```json
{
  "success": true,
  "data": {
    "user": { "id": 9, "nombre": "María López", "email": "maria@email.com", "role": "cliente" },
    "token": "1|abc..."
  },
  "message": "Cuenta creada correctamente."
}
```

---

### POST `/login` — Iniciar sesión (público)

**Body:**
```json
{
  "email": "cliente@eventosmanta.com",
  "password": "password123"
}
```

**Respuesta 200:**
```json
{
  "success": true,
  "data": {
    "user": { "id": 8, "nombre": "Cliente Demo", "email": "cliente@eventosmanta.com", "role": "cliente" },
    "token": "2|xyz...",
    "role": "cliente"
  },
  "message": "Sesión iniciada correctamente."
}
```

---

### POST `/logout` — Cerrar sesión 🔒

Revoca el token actual.

**Respuesta 200:**
```json
{ "success": true, "message": "Sesión cerrada correctamente." }
```

---

### GET `/me` — Usuario autenticado 🔒

**Respuesta 200:**
```json
{
  "success": true,
  "data": {
    "user": { "id": 8, "nombre": "Cliente Demo", "email": "cliente@eventosmanta.com", "role": "cliente" }
  }
}
```

---

### PUT `/me` — Actualizar perfil 🔒

**Body:**
```json
{
  "nombre": "Luis Antonio",
  "email": "cliente@eventosmanta.com"
}
```

**Respuesta 200:** `data.user` actualizado y mensaje `Perfil actualizado correctamente.`

---

## Eventos

### GET `/events` — Listar eventos (público)

**Query params opcionales:**

| Param | Valores | Descripción |
|-------|---------|-------------|
| `q` | texto | Búsqueda en título, ciudad, dirección (ILIKE) |
| `categoria` | texto | Ej: `Música`, `Deporte` |
| `precio` | `gratis` \| `pago` | Filtrar por precio |
| `fecha` | `hoy` \| `semana` \| `mes` | Filtrar por fecha |
| `page` | número | Paginación (15 por página) |

**Ejemplo:** `GET /events?q=jazz&precio=pago&page=1`

**Respuesta 200:** lista en `data.events` + `data.pagination`.

Cada evento incluye: `disponibles`, `entradas_vendidas`, `promedio_calificacion`, `organizador`.

---

### GET `/events/{id}` — Detalle de evento (público)

**Respuesta 200:** objeto en `data.event`.

---

### POST `/events` — Crear evento 🔒 Organizador

**Body:**
```json
{
  "titulo": "Concierto en la Playa",
  "descripcion": "Música en vivo frente al mar en Manta.",
  "categoria": "Música",
  "fecha": "2026-09-20",
  "hora_inicio": "19:00",
  "hora_fin": "23:00",
  "ciudad": "Manta",
  "direccion": "Malecón Escénico",
  "latitud": -0.9496,
  "longitud": -80.7297,
  "precio": 15,
  "capacidad": 200,
  "destacado": false,
  "imagen_url": "https://example.com/foto.jpg"
}
```

**Respuesta 201:** `data.event`

---

### PUT `/events/{id}` — Actualizar evento 🔒 Dueño o admin

Mismos campos que crear (todos opcionales con `sometimes`).

**Respuesta 200:** `data.event`

---

### DELETE `/events/{id}` — Eliminar evento 🔒 Dueño o admin

**Respuesta 200:**
```json
{ "success": true, "message": "Evento eliminado correctamente." }
```

---

### POST `/events/{id}/images` — Subir imagen 🔒 Dueño o admin

**Content-Type:** `multipart/form-data`  
**Campo:** `imagen` (archivo JPG, PNG o WEBP, máx. 5 MB)

- Si el evento no tiene imagen principal → guarda en `imagen_url`.
- Si ya tiene principal → agrega a `imagenes_extra` (máx. 3).

**Respuesta 201:**
```json
{
  "success": true,
  "data": {
    "imagen_url": "http://127.0.0.1:8000/storage/events/abc123.png",
    "tipo": "principal",
    "imagenes_extra": []
  },
  "message": "Imagen principal subida correctamente."
}
```

**Postman:** Body → form-data → key `imagen`, type **File**.

---

## Tickets

### POST `/tickets` — Comprar entradas 🔒 Cliente

**Body:**
```json
{
  "evento_id": 1,
  "cantidad": 2,
  "zona": "General",
  "titular": "Cliente Demo"
}
```

| Campo | Obligatorio | Notas |
|-------|-------------|-------|
| `evento_id` | Sí | ID del evento |
| `cantidad` | Sí | 1–10 |
| `zona` | No | Default `General` |
| `titular` | No | Default nombre del usuario |

**Reglas:** evento no finalizado, hay cupos disponibles.

**Respuesta 201:** `data.ticket` con `codigo_unico` formato `EVT-{evento_id}-{8CHARS}`.

---

### GET `/tickets/my` — Mis entradas 🔒 Cliente

**Respuesta 200:** `data.tickets[]` con datos del evento anidados.

---

### GET `/events/{id}/attendees` — Asistentes 🔒 Dueño o admin

**Respuesta 200:**
```json
{
  "success": true,
  "data": {
    "evento": { "id": 1, "titulo": "...", "fecha": "2026-07-18" },
    "resumen": {
      "total_tickets": 4,
      "total_entradas": 7,
      "entradas_escaneadas": 2,
      "entradas_pendientes": 5
    },
    "attendees": [ ... ]
  }
}
```

---

### POST `/tickets/validate` — Validar QR 🔒 Organizador

**Body:**
```json
{
  "codigo_unico": "EVT-1-LBRSJFZ6"
}
```

**Entrada válida (200):**
```json
{
  "success": true,
  "valid": true,
  "message": "Entrada válida. Acceso permitido.",
  "data": {
    "titular": "Ana Demo",
    "zona": "General",
    "cantidad": 1,
    "usuario": { "nombre": "Ana Demo", "email": "ana@email.com" },
    "evento": { "id": 1, "titulo": "Festival de Jazz en la Playa" }
  }
}
```

**Ya utilizada (200):**
```json
{
  "success": true,
  "valid": false,
  "message": "Entrada ya utilizada.",
  "data": { "escaneado_at": "2026-07-06T00:20:17+00:00" }
}
```

**No encontrada (200):**
```json
{
  "success": true,
  "valid": false,
  "message": "Código no encontrado."
}
```

---

### GET `/scans/recent` — Historial de escaneos 🔒 Organizador

Devuelve las últimas 10 validaciones QR del organizador autenticado. Cada escaneo queda registrado en la tabla `scan_logs`.

**Respuesta 200:**
```json
{
  "success": true,
  "data": {
    "scans": [
      {
        "id": 1,
        "codigo_unico": "EVT-3-ZKW2WEKK",
        "status": "valid",
        "message": "Entrada válida. Acceso permitido.",
        "titular": "Luis Antonio",
        "evento_titulo": "Torneo de Beach Volley",
        "created_at": "2026-07-06T03:08:32+00:00"
      }
    ]
  }
}
```

Valores de `status`: `valid`, `used`, `not_found`, `forbidden`.

---

## Favoritos

### GET `/favorites` — Listar favoritos 🔒 Cliente

**Respuesta 200:** `data.favorites[]` (eventos completos) + `data.total`.

---

### POST `/favorites` — Agregar favorito 🔒 Cliente

**Body:**
```json
{ "evento_id": 4 }
```

**Respuesta 200:**
```json
{ "success": true, "message": "Agregado a favoritos." }
```

---

### DELETE `/favorites/{evento_id}` — Quitar favorito 🔒 Cliente

**Ejemplo:** `DELETE /favorites/4`  
**Body:** ninguno.

**Respuesta 200:**
```json
{ "success": true, "message": "Eliminado de favoritos." }
```

> `{evento_id}` en la URL es el **ID del evento**, no el ID del registro favorito.

---

## Reseñas

### GET `/events/{id}/reviews` — Reseñas de un evento (público)

**Respuesta 200:**
```json
{
  "success": true,
  "data": {
    "evento": { "id": 6, "titulo": "Noche de Salsa en el Malecón" },
    "promedio_calificacion": 4.5,
    "total_resenas": 2,
    "reviews": [
      {
        "id": 1,
        "calificacion": 5,
        "comentario": "Excelente ambiente...",
        "usuario": { "nombre": "Luis Mendoza" }
      }
    ]
  }
}
```

---

### POST `/reviews` — Publicar reseña 🔒 Cliente

**Body:**
```json
{
  "evento_id": 7,
  "calificacion": 5,
  "comentario": "Muy buena experiencia."
}
```

**Reglas:**
- Evento ya finalizado.
- Usuario tiene entrada comprada para ese evento.
- Una reseña por usuario y evento.

**Respuesta 201:** `data.review`

---

## Reglas de negocio

| Regla | Descripción |
|-------|-------------|
| Capacidad | `disponibles = capacidad - sum(tickets.cantidad)` |
| Código ticket | `EVT-{evento_id}-{8 caracteres}` |
| QR | Un código escaneado no puede validarse de nuevo |
| Reseña | Solo post-evento + con entrada comprada |
| Favoritos | Un evento por usuario (unique) |
| Imágenes | 1 principal + hasta 3 en `imagenes_extra` |
| Organizador | Solo edita/elimina **sus** eventos |

---

## Eventos de prueba (IDs aproximados tras seed)

| ID | Título | Organizador | Fecha |
|----|--------|-------------|-------|
| 1 | Festival de Jazz en la Playa | org1 | Futuro |
| 2 | Expo Arte Urbano | org2 | Futuro |
| 3 | Torneo de Beach Volley | org1 | Futuro |
| 4 | Feria Gastronómica Local | org2 | Futuro |
| 5 | Taller de Emprendimiento | organizador@ | Futuro |
| 6 | Noche de Salsa en el Malecón | org1 | Pasado |
| 7 | Maratón Costero 5K | org2 | Pasado |
| 8 | Festival del Ceviche | organizador@ | Pasado |

---

## Configuración (.env)

```env
APP_URL=http://127.0.0.1:8000

DB_CONNECTION=pgsql
DB_HOST=127.0.0.1
DB_PORT=5433
DB_DATABASE=eventosmanta
DB_USERNAME=postgres
DB_PASSWORD=postgres123
```

Enlace de storage (imágenes públicas):

```powershell
php artisan storage:link
```

---

## Prueba rápida con Postman

1. `POST /login` → copiar `token`.
2. En peticiones 🔒: Authorization → Bearer Token.
3. `GET /events` (sin token).
4. `POST /tickets` (cliente) → comprar entrada.
5. `GET /tickets/my` → ver entradas.
6. `POST /tickets/validate` (org1) → escanear QR.
7. `GET /favorites` / `POST /favorites` / `DELETE /favorites/{id}`.
8. `GET /events/6/reviews` / `POST /reviews`.
9. `POST /events/5/images` (form-data, campo `imagen`).

---

## Pendiente (fuera de esta API)

- Integración de pagos reales (pasarela).
- Conexión del frontend Expo con esta API.
- Despliegue en servidor de producción.

---

*EventosManta — Proyecto final · Aplicaciones Móviles Híbridas · 2026*
