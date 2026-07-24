# EventosManta

Plataforma móvil para **descubrir, publicar y gestionar eventos locales en Manta (Ecuador)**. Incluye app React Native (Expo) y API REST con Laravel + PostgreSQL.

---

## Descripción

**EventosManta** permite a los usuarios:

- Explorar eventos por categoría, ciudad y búsqueda
- Registrarse e iniciar sesión
- Comprar entradas con código QR único
- Marcar favoritos y dejar reseñas
- Editar perfil (nombre y correo)

**Organizadores** pueden:

- Crear y editar eventos (con ubicación e imágenes)
- Ver asistentes y estadísticas de ventas
- Validar entradas escaneando códigos QR
- Consultar historial de escaneos

---

## Estructura del repositorio

```
EventosManta/
├── ProyectoMovil/       # App móvil (React Native + Expo)
├── EventosManta-API/    # Backend (Laravel 13 + Sanctum + PostgreSQL)
└── README.md            # Este archivo
```

---

## Tecnologías

| Capa | Stack |
|------|--------|
| **Móvil** | React Native, Expo, TypeScript, Expo Router |
| **Backend** | Laravel 13, Sanctum, PostgreSQL |
| **Auth** | Bearer token (API) |
| **Almacenamiento** | PostgreSQL + AsyncStorage (sesión local) |

---

## Requisitos previos

- **Node.js** 18+ y npm
- **PHP** 8.2+ y Composer
- **PostgreSQL** 14+ (puerto configurado, ej. `5433`)
- **Expo Go** en el teléfono (para pruebas) o emulador Android/iOS
- Git

---

## Instalación rápida

### 1. Clonar el repositorio

```bash
git clone https://github.com/AntonioMedranda10/EventosManta.git
cd EventosManta
```

### 2. Backend (API)

```bash
cd EventosManta-API
composer install
copy .env.example .env
php artisan key:generate
```

Edita `.env` con tu PostgreSQL:

```env
APP_URL=http://192.168.100.194:8000
DB_CONNECTION=pgsql
DB_HOST=127.0.0.1
DB_PORT=5433
DB_DATABASE=eventosmanta
DB_USERNAME=postgres
DB_PASSWORD=tu_password
```

Luego:

```bash
php artisan migrate --seed
php artisan storage:link
php artisan serve --host=0.0.0.0 --port=8000
```

Documentación completa de endpoints: [`EventosManta-API/API.md`](EventosManta-API/API.md)

### 3. App móvil

En otra terminal:

```bash
cd ProyectoMovil
npm install
copy .env.example .env
```

Edita `.env` con la IP de tu PC en la red WiFi:

```env
EXPO_PUBLIC_API_URL=http://TU_IP_LOCAL:8000/api
```

Ejemplo: `http://192.168.100.194:8000/api`

```bash
npx expo start -c
```

Escanea el QR con **Expo Go** (mismo WiFi que la PC).

---

## Usuarios de prueba

| Rol | Email | Contraseña |
|-----|-------|------------|
| Cliente | `cliente@eventosmanta.com` | `password123` |
| Organizador demo | `organizador@eventosmanta.com` | `password123` |
| Organizador | `org1@eventosmanta.com` | `org123` |
| Organizador | `org2@eventosmanta.com` | `org123` |
| Admin | `admin@eventosmanta.com` | `admin123` |

---

## Probar en teléfono físico

1. PC y celular en la **misma WiFi**
2. Backend: `php artisan serve --host=0.0.0.0 --port=8000`
3. En el navegador del celular: `http://TU_IP:8000/api/events` → debe mostrar JSON
4. Expo Go → escanear QR de `npx expo start`

> `127.0.0.1` no funciona en el teléfono; usa la IP LAN de tu PC.

---

## Funcionalidades implementadas

| Módulo | Estado |
|--------|--------|
| Auth (registro, login, logout) | ✅ |
| Eventos CRUD (organizador) | ✅ |
| Compra de entradas + QR | ✅ |
| Favoritos | ✅ |
| Reseñas | ✅ |
| Validación QR + historial (`scan_logs`) | ✅ |
| Editar perfil (`PUT /api/me`) | ✅ |
| Imágenes de eventos | ✅ |
| Notificaciones push | ⏳ Próximamente |
| Pagos reales (pasarela) | ⏳ Próximamente |

---

## Scripts útiles

**Backend**

```bash
php artisan migrate          # Migraciones
php artisan migrate --seed   # Datos de prueba
php artisan route:list --path=api
```

**Móvil**

```bash
npm start          # Expo
npx expo start -c  # Limpiar caché
npm run lint       # ESLint
```

---

## Capturas / demo

> Agrega aquí capturas de Inicio, detalle de evento, entradas con QR y panel organizador.

---

## Autor

**Antonio Medranda** — [GitHub](https://github.com/AntonioMedranda10)

---

## Licencia

Proyecto académico / portfolio. Uso libre con atribución.
