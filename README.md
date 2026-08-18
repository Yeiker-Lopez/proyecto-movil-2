# EventosManta

Plataforma móvil para **descubrir, publicar y gestionar eventos locales en Manta
(Ecuador)**. App en React Native + Expo, API REST en Laravel + PostgreSQL.

> Documento único del proyecto. Todo lo que aparece aquí está **verificado contra el
> código y la base de datos en ejecución** el 13 de agosto de 2026, no copiado de una
> plantilla.

---

## Índice

1. [De qué trata](#1-de-qué-trata)
2. [Arquitectura](#2-arquitectura)
3. [Stack real](#3-stack-real)
4. [Puesta en marcha](#4-puesta-en-marcha)
5. [Base de datos](#5-base-de-datos)
6. [API](#6-api)
7. [La app por dentro](#7-la-app-por-dentro)
8. [Reglas del proyecto](#8-reglas-del-proyecto)
9. [Estado real](#9-estado-real)
10. [Limpieza pendiente](#10-limpieza-pendiente)

---

## 1. De qué trata

Un **marketplace de eventos locales**. Dos roles con recorridos distintos:

**Cliente**
Explora eventos por categoría, precio y fecha · compra entradas con **QR único** ·
guarda favoritos · deja reseñas · consulta su historial.

**Organizador**
Publica y edita eventos con ubicación e imágenes · consulta asistentes y ventas ·
**valida entradas escaneando el QR** · revisa el historial de escaneos.

**Administrador**
Revisa las solicitudes de organizador con las fotos de su local, aprueba o rechaza
con motivo, y retira eventos que incumplan las normas.

### Lo que hace especial al proyecto

Dos piezas que suelen hacerse mal y aquí están bien resueltas:

- **Compra sin sobreventa.** `TicketController::store` usa `lockForUpdate()` dentro de
  una transacción: dos compras simultáneas de la última entrada no pueden colarse las dos.
- **QR que no se revalida.** El escaneo comprueba el estado *dentro* de la transacción,
  así que un mismo código escaneado dos veces a la vez solo pasa una.

---

## 2. Arquitectura

```
proyecto-movil-2/
├── ProyectoMovil/          App móvil — React Native + Expo Router
│   ├── app/                31 rutas (el enrutado es la estructura de carpetas)
│   ├── src/screens/        21 pantallas con la lógica
│   ├── src/services/       Cliente HTTP y mapeo API ↔ app
│   ├── src/context/        Sesión, tema y avisos
│   ├── components/         Piezas reutilizables
│   └── constants/theme.ts  Sistema de color (claro y oscuro)
│
└── EventosManta-API/       Backend — Laravel + Sanctum + PostgreSQL
    ├── app/Http/           9 controladores, 10 FormRequests, 4 Resources
    ├── app/Models/         6 modelos
    ├── database/           8 migraciones, 7 seeders, 4 suites de pruebas
    └── routes/api.php      30 rutas
```

**Flujo:** la app llama a la API con un *bearer token* de Sanctum. No hay estado
compartido: el móvil no guarda datos de negocio, solo la sesión en `AsyncStorage`.

---

## 3. Stack real

### Móvil — 32 dependencias, todas en uso

| Área | Paquetes |
|---|---|
| **Núcleo** | `expo` 54 · `react-native` 0.81 · `react` 19 · `typescript` (modo `strict`) |
| **Navegación** | `expo-router` 6 · `@react-navigation/*` · `react-native-screens` |
| **Interfaz** | `expo-linear-gradient` · `expo-blur` · `react-native-safe-area-context` — **sin librerias de iconos** |
| **Gestos y animación** | `react-native-gesture-handler` · `react-native-reanimated` · `react-native-worklets` |
| **Cámara y QR** | `expo-camera` (escáner) · `react-native-qrcode-svg` + `react-native-svg` (dibuja el QR) |
| **Mapas y ubicación** | `react-native-maps` · `expo-location` |
| **Imágenes** | `expo-image-picker` |
| **Almacenamiento** | `@react-native-async-storage/async-storage` (solo la sesión) |
| **Otros** | `expo-haptics` · `@react-native-community/datetimepicker` |

Las 10 que no aparecen importadas en el código (`expo-font`, `expo-splash-screen`,
`expo-constants`, `expo-linking`, `expo-system-ui`, `react-native-screens`,
`react-native-worklets`…) son **dependencias de plataforma**: las exige Expo Router,
Reanimated o el propio Expo. No sobran.

> Se retiraron `expo-image` y `expo-web-browser`, que estaban declaradas y no se
> importaban en ningún sitio.

### Backend — 4 dependencias de producción

```
php ^8.3 · laravel/framework ^13.8 · laravel/sanctum · laravel/tinker
```

En desarrollo: `pint` (formato), `pail` (logs en vivo), `phpunit`, `faker`,
`collision`, `mockery`.

**Sin dependencias superfluas.** No hay paquetes de terceros para colas, permisos ni
generación de PDF: todo lo que hace el backend lo hace con Laravel.

---

## 4. Puesta en marcha

### Requisitos

| | |
|---|---|
| Node.js | 18+ (probado con 24) |
| PHP | 8.3+ con `pdo_pgsql`, `mbstring`, `openssl`, `zip` |
| Composer | 2.x |
| PostgreSQL | 14+ (aquí en el puerto **5433**) |
| Móvil | Expo Go, o emulador Android |

> En Windows, Laragon trae PHP y Composer listos. No hace falta usar su Apache:
> `php artisan serve` es suficiente.

### Backend

```bash
cd EventosManta-API
composer install
cp .env.example .env
php artisan key:generate
php artisan migrate --seed
php artisan storage:link
php artisan serve --host=0.0.0.0 --port=8000
```

`.env` mínimo:

```env
APP_URL=http://TU_IP_LAN:8000     # NO 127.0.0.1: las imágenes de storage usan esta URL
DB_CONNECTION=pgsql
DB_HOST=127.0.0.1
DB_PORT=5433
DB_DATABASE=eventosmanta
DB_USERNAME=postgres
DB_PASSWORD=
```

### Móvil

```bash
cd ProyectoMovil
npm install
cp .env.example .env       # EXPO_PUBLIC_API_URL=http://TU_IP_LAN:8000/api
npx expo start -c
```

Escanea el QR con **Expo Go** (mismo Wi-Fi) o pulsa `a` para emulador Android.

### Desde VS Code

`Ctrl+Shift+P` → `Tasks: Run Task` → **`Todo: API + Movil`**.
Las tareas están en `.vscode/tasks.json`; `.vscode/settings.json` añade PHP al `PATH`
de la terminal integrada.

### Datos de prueba

```bash
php artisan db:seed --class=DemoEventSeeder   # 60 eventos con fechas relativas a hoy
```

| Rol | Email | Contraseña |
|---|---|---|
| Cliente | `cliente@eventosmanta.com` | `password123` |
| Organizador | `organizador@eventosmanta.com` | `password123` |
| Organizador | `org1@eventosmanta.com` · `org2@eventosmanta.com` | `org123` |
| Admin | `admin@eventosmanta.com` | `admin123` |

### Probar en el teléfono

1. PC y móvil en la **misma Wi-Fi**.
2. Regla de firewall (PowerShell **como administrador**):
   ```powershell
   New-NetFirewallRule -DisplayName "EventosManta API (8000)" -Direction Inbound `
     -Protocol TCP -LocalPort 8000 -RemoteAddress LocalSubnet -Action Allow
   ```
3. En el navegador **del móvil**: `http://TU_IP:8000/api/events` debe devolver JSON.

> **Si el puerto 8000 falla** con *«acceso a un socket no permitido»*, no es de permisos:
> algo lo ocupa. `Get-NetTCPConnection -State Listen | Where-Object LocalPort -eq 8000`.

---

## 5. Base de datos

PostgreSQL, **15 tablas**: 6 del dominio y 9 de infraestructura de Laravel
(`cache`, `jobs`, `sessions`, `migrations`, `personal_access_tokens`…).

### Tablas del dominio

| Tabla | Columnas clave |
|---|---|
| **users** | `nombre`, `email`, `password`, **`role`** (`cliente` \| `organizador` \| `admin`) |
| **events** | `titulo`, `descripcion`, `categoria`, `fecha`, `hora_inicio`, `hora_fin`, `ciudad`, `direccion`, `latitud`, `longitud`, `precio`, `capacidad`, `imagen_url`, `imagenes_extra` (jsonb), **`destacado`**, `organizador_id` |
| **tickets** | `usuario_id`, `evento_id`, **`codigo_unico`**, `titular`, `zona`, `cantidad`, `precio_pagado`, `total_pagado`, `escaneado`, `escaneado_at` |
| **reviews** | `usuario_id`, `evento_id`, `calificacion`, `comentario` |
| **favorites** | `usuario_id`, `evento_id` |
| **scan_logs** | `organizador_id`, `codigo_unico`, **`status`**, `message`, `titular`, `zona`, `evento_id` |

`events` tiene índices en `fecha`, `categoria` y `destacado`.
`scan_logs.status` usa constantes tipificadas: `valid`, `used`, `forbidden`, `not_found`.

---

## 6. API

**30 rutas.** Base: `/api`. Autenticación por *bearer token* de Sanctum.

### Públicas

| Método | Ruta | Qué hace |
|---|---|---|
| `POST` | `/register` | Alta de usuario (siempre rol `cliente`) |
| `POST` | `/login` | Devuelve token |
| `GET` | `/events` | Listado **paginado y filtrable** |
| `GET` | `/events/{id}` | Detalle |
| `GET` | `/events/{id}/reviews` | Reseñas del evento |

**`GET /events` acepta:**

| Parámetro | Valores | Efecto |
|---|---|---|
| `q` | texto | Busca en título, ciudad, dirección y descripción (`ilike`) |
| `categoria` | texto | Filtra por categoría |
| `precio` | `gratis` \| `pago` | |
| `fecha` | `hoy` \| `semana` \| `mes` | |
| `incluir_pasados` | `1` | Sin esto se ocultan los eventos ya celebrados |
| `page` | número | |
| `per_page` | 1–50 | Por defecto 15, acotado |

Orden: **`fecha`, `hora_inicio`**, con `created_at` como desempate. Es decir, primero
lo más próximo, no lo más recientemente publicado.

### Autenticadas

| Método | Ruta | |
|---|---|---|
| `POST` | `/logout` | |
| `GET` `PUT` | `/me` | Perfil |
| `POST` `PUT` `DELETE` | `/events` · `/events/{id}` | CRUD de eventos |
| `POST` | `/events/{id}/images` | Subida de imagen |
| `GET` | `/events/{id}/attendees` | Asistentes |
| `POST` | `/tickets` | **Compra** (con bloqueo pesimista) |
| `GET` | `/tickets/my` | Mis entradas |
| `POST` | `/tickets/validate` | **Validar QR** |
| `GET` | `/scans/recent` | Historial de escaneos (10 últimos) |
| `GET` `POST` `DELETE` | `/favorites` · `/favorites/{eventoId}` | |
| `POST` | `/reviews` | Reseñar (exige entrada y evento finalizado) |

### Formato de respuesta

```json
{ "success": true, "message": "...", "data": { } }
```

> ⚠️ **Excepción documentada:** `POST /tickets/validate` responde **200 con
> `success: true` incluso cuando el código no existe o ya se usó**. El resultado real
> viaja en el campo `valid`. Está pendiente añadir un campo `status` tipificado.

---

## 7. La app por dentro

### Rutas (28, por convención de carpetas)

```
(tabs)/          index · search · tickets · profile        ← cliente
organizer/       (tabs)/ index · dashboard · create-event · settings
                 attendees · edit-event · scan-qr · stats  ← organizador
                 login · register · event-detail · buy-ticket
                 favorites · purchase-history · reviews
                 notifications · settings · profile-edit
```

### Servicios (`src/services/`)

| Archivo | Responsabilidad |
|---|---|
| `api-client.ts` | `fetch` con token, errores y timeouts |
| `api-mappers.ts` | Traduce el modelo de la API (español) al de la app (inglés) |
| `events-service.ts` | Eventos, **paginación y filtros de servidor** |
| `tickets-service.ts` | Compra y consulta de entradas |
| `favorites-service.ts` | Favoritos |
| `reviews-service.ts` · `organizer-service.ts` | Reseñas y panel |
| `storage-service.ts` | Sesión en `AsyncStorage` |

### Sistema de color (`constants/theme.ts`)

Blanco hueso dominante, **celeste** para la identidad e interacción, **coral** en los
botones. Toda la paleta pasa contraste **WCAG AA**, en claro y en oscuro.

| Token | Claro | Contraste |
|---|---|---|
| `heading` | `#01579B` | 7.02:1 |
| `text` | `#555555` | 7.07:1 |
| `primaryStrong` | `#0277BD` | 4.55:1 |
| `accent` (botones) | `#CC4B37` | 4.54:1 con blanco |
| `accentText` (precios) | `#C0392B` | 5.16:1 |
| `accentSoft` | `#FF6B6B` | decorativo, **nunca con texto encima** |

**Regla:** el color claro decora, el oscuro comunica. El coral `#FF6B6B` con texto
blanco da 2.78:1 y es ilegible: por eso los botones usan `#CC4B37`.

Los degradados de cabecera van **claro arriba y oscuro abajo**, para que el texto
pequeño caiga en la zona legible.

---

## 8. Reglas del proyecto

Tres restricciones no evidentes. Las tres han costado un error antes.

### 8.1 El compilador de React está activo y se desactiva en silencio

`app.json` declara `experiments.reactCompiler: true`. **No hace falta escribir `useMemo`
ni `useCallback`**: el compilador los genera.

Pero **se rinde por archivo** ante código que no sabe analizar, y en producción lo hace
**sin avisar**. Una sola línea deja la pantalla entera sin memoizar.

| Lo desactiva | Alternativa |
|---|---|
| `try { } finally { }` | Pon el código después del bloque |
| `try` sin `catch` | Añade `catch` |
| Ternarios, `??` o `?.` **dentro** de un `try` | Resuélvelos antes |
| `ref.current` durante el render | Muévelo a un efecto |
| `import()` dinámico | Sin alternativa: memoiza a mano |

**Auditoría obligatoria tras tocar el móvil.** Referencia actual:
**`Analizados: 37 | Memoizados: 32 | Sin memoizar: 5`**.
Los 5 esperados: `toast-context`, `scan-qr-screen`, `event-datetime-field`,
`event-location-picker`, `event-map-preview`. **Si sube de 5, algo se rompió.**
`tsc` y `eslint` no detectan nada de esto.

### 8.2 `ListHeaderComponent` va como elemento, no como componente

Las nueve listas usan `FlatList`. Varias tienen un `TextInput` en la cabecera. Si se
pasa un **componente**, `VirtualizedList` lo remonta en cada render y **el buscador
pierde el foco a cada tecla**. Se pasa siempre un **elemento** (`<View>…</View>`).

### 8.3 Los finales de línea se descontrolan

`core.autocrlf` está activo y `.gitattributes` declara `* text=auto eol=lf`. Esa regla
normaliza CRLF pero **no toca los CR aislados**, así que hay retornos de carro sueltos
versionados. Antes de editar un archivo que se resista, comprueba:

```bash
perl -0777 -ne 'print scalar(()=/\r(?!\n)/g)' archivo
```

### 8.4 Las pruebas corren sobre PostgreSQL

El `phpunit.xml` de fabrica usaba SQLite en memoria. La aplicacion usa `ilike`,
`jsonb` y `lockForUpdate`, que SQLite no implementa o ignora en silencio: probar ahi
daria verde sin ejercitar lo que corre de verdad.

Hace falta una base `eventosmanta_testing`:

```bash
psql -U postgres -p 5433 -c "CREATE DATABASE eventosmanta_testing;"
php artisan test
```

**31 pruebas, 92 aserciones.** Cubren sobreventa, los cuatro estados del escaneo,
roles y aprobacion, limite de intentos, registro bifurcado, moderacion, orden por
proximidad y cuadre de estadisticas.

---

## 9. Estado real

| Módulo | Estado |
|---|---|
| Registro, login y sesión | ✅ |
| Explorar, buscar y filtrar (en servidor) | ✅ |
| Paginación con scroll infinito | ✅ |
| CRUD de eventos con imágenes y mapa | ✅ |
| Compra de entradas + QR | ✅ |
| Validación de QR + historial | ✅ |
| Favoritos y reseñas | ✅ |
| Editar perfil | ✅ |
| Listas virtualizadas (9 de 9) | ✅ |
| Control de roles en tres capas | ✅ Sesión → rol → aprobación |
| Registro bifurcado cliente / organizador | ✅ Con fotos del local y estado pendiente |
| Panel de moderación del administrador | ✅ |
| Límite de intentos y caducidad de tokens | ✅ 5/min · 30 días |
| El organizador ve sus eventos pasados | ✅ `GET /events/mine` |
| Interfaz sin iconos gráficos | ✅ Puramente tipográfica |
| **Pruebas automatizadas** | ✅ **31 pruebas, 92 aserciones**, sobre PostgreSQL |
| Pagos reales | ⬜ No implementado — **bloquea cualquier ingreso** |
| Notificaciones push | ⬜ No implementado |
| **Compilación para web** | ❌ Rota: `react-native-maps` importa módulos nativos |

### Comandos útiles

```bash
# Backend
php artisan route:list --path=api
php artisan pail                    # logs en vivo
./vendor/bin/pint                   # formato

# Móvil
node node_modules/typescript/bin/tsc --noEmit
npx expo lint
```

---

## 10. Limpieza

### Hecha

Eliminados por no tener **ninguna referencia** en el proyecto (restos de la plantilla
de Expo), verificando después con `tsc`, `eslint` y la auditoría del compilador:

```
components/external-link.tsx · hello-wave.tsx · parallax-scroll-view.tsx
components/ui/collapsible.tsx · app/modal.tsx
src/screens/organizer/organizer-profile-screen.tsx   ← pantalla huérfana
```

Y dos dependencias declaradas que nadie importaba: `expo-image`, `expo-web-browser`.

> `components/ui/icon-symbol.ios.tsx` y `hooks/use-color-scheme.web.ts` **parecen**
> huérfanos y no lo son: son variantes de plataforma que Metro resuelve por extensión.
> No los borres.

Y en el backend, los **187 retornos de carro sueltos** de `FavoriteController` y
`ReviewController` más las líneas en blanco duplicadas de `TicketController`, que baja
de 642 a 331 líneas. `./vendor/bin/pint --test` pasa limpio.

### Pendiente

- `config/cors.php` → `allowed_origins: ['*']`, sin variante para producción.
- **Pasarela de pagos**: la compra sigue sin cobrar dinero de verdad.
- **Compilación web** rota por `react-native-maps`; se arregla con variantes `.web.tsx`.

---

## Autor

**Antonio Medranda** — repositorio: `Yeiker-Lopez/proyecto-movil-2`

Proyecto académico / portfolio. Uso libre con atribución.
