# Plan de acción — EventosManta

**Autor:** Angel17jc · **Repositorio:** `proyecto-movil-2` (rama `main`)
**Base del plan:** auditoría de código del 6 de agosto de 2026 sobre el commit `14702aa`.

Cada fase es autocontenida, termina en un commit verificable y no depende de las
siguientes. Las fases de frontend (2, 3, 8, 9) y las de backend (1, 4, 5, 6, 7)
pueden avanzar en paralelo.

---

## 0. Estado verificado

Lo siguiente **se ejecutó**, no se dedujo:

| Comprobación | Comando | Resultado |
|---|---|---|
| Tipos del móvil | `node node_modules/typescript/bin/tsc --noEmit` | **0 errores** (con `strict: true`) |
| Lint del móvil | `npx expo lint` | **0 errores, 8 warnings** (solo imports sin usar) |
| Dependencias móvil | `npm install` | OK, 610 paquetes |
| PHP en PATH | `php -v` | ❌ `command not found` |
| Composer en PATH | `composer -V` | ❌ `command not found` |
| `vendor/` del backend | `ls EventosManta-API/vendor` | ❌ no existe |
| Ruta `cafile` de `composer.json` | `ls "C:/Users/Usuario/.../cacert.pem"` | ❌ no existe en esta máquina |
| Identidad de Git | `git config user.name` / `user.email` | `Angel17jc` / `e1316369600@live.uleam.edu.ec` ✅ |
| `core.autocrlf` | `git config core.autocrlf` | `true` |

> **Consecuencia:** ningún cambio de backend se puede ejecutar ni testear localmente
> hasta completar la **Fase 1**. Todos los hallazgos de backing de este plan provienen
> de lectura directa del código con números de línea verificados vía `grep -n`, no de
> ejecución. Las fases de backend incluyen su propio criterio de verificación manual
> para cuando el entorno esté levantado.

### Convención de commits

Conventional Commits en español, imperativo, sin punto final. Un commit por fase
(salvo la Fase 2, que se divide en dos por tocar dominios distintos).

```
<tipo>(<ámbito>): <resumen en imperativo>

<cuerpo: qué y por qué, no cómo>
```

Ámbitos: `api`, `movil`, `auth`, `eventos`, `tickets`, `qr`, `deps`, `docs`.

---

## Fase 1 — Desbloquear el entorno de backend

**Por qué primero:** ninguna fase de backend es verificable sin esto, y hoy el
proyecto no se puede levantar en una máquina limpia.

### Problema verificado

`EventosManta-API/composer.json:84` fija una ruta de certificados de **otro usuario
de Windows**:

```json
"cafile": "C:\\Users\\Usuario\\AppData\\Local\\Microsoft\\WinGet\\Packages\\PHP.PHP.8.3_...\\cacert.pem"
```

Comprobado: esa ruta no existe en esta máquina. `composer install` falla para
cualquiera que clone el repositorio, incluido tú en tu equipo actual.

### Tareas

1. Instalar PHP 8.3+ y Composer, y confirmar `php -v` y `composer -V`.
2. Eliminar la clave `cafile` del bloque `config` de `composer.json`.
3. Si tu PHP necesita el certificado, configurarlo **fuera del repositorio**:
   `composer config -g cafile "<ruta real>"`.
4. `composer install` → debe terminar sin errores y crear `vendor/`.
5. `copy .env.example .env` → `php artisan key:generate` → `php artisan migrate --seed`.
6. `php artisan serve --host=0.0.0.0 --port=8000` y comprobar `GET /api/events`.

### Verificación

```bash
composer install            # sin errores
php artisan route:list --path=api   # 20 rutas
curl http://127.0.0.1:8000/api/events   # JSON con success:true
```

### Commit

```
fix(deps): eliminar ruta de cafile local de composer.json

La clave config.cafile apuntaba a un certificado bajo C:\Users\Usuario, una
ruta que no existe fuera de la máquina donde se generó. composer install
fallaba en cualquier clon limpio del repositorio.

El certificado, si hace falta, va en la configuración global de Composer y
no versionado.
```

---

## Fase 2 — Corregir funcionalidades rotas del móvil

**No depende de la Fase 1.** Son tres defectos que el usuario ve de inmediato.

### 2.1 Filtro de fecha codificado a julio de 2026

`ProyectoMovil/src/screens/client/search-screen.tsx:70`

```ts
const matchesDate = !activeDate || event.date.includes("2026-07");
```

Los tres chips (`Hoy`, `Esta semana`, `Este mes`, declarados en la línea 24) ejecutan
la **misma** comparación y filtran a julio de 2026 sin mirar qué opción se eligió ni
qué día es hoy. La función es incorrecta para las tres.

**Corrección:** calcular el rango real a partir de `new Date()` y comparar contra
`event.date` (formato `YYYY-MM-DD`). Extraer la lógica a
`src/utils/event-helpers.ts` como `matchesDateFilter(date, filter)` para poder
reutilizarla y testearla.

### 2.2 Placeholder invisible en dos buscadores

- `src/screens/client/home-screen.tsx:152`
- `src/screens/organizer/organizer-home-screen.tsx:81`

```ts
placeholderTextColor={colors.inputBackground}
```

Verificado en `constants/theme.ts`: `inputBackground` es `#f3e5d8` (claro) y
`#30261d` (oscuro), y es exactamente el `backgroundColor` del propio `TextInput`
en ambas hojas de estilo. El texto del placeholder se pinta del color del fondo.

Los otros **16** usos de `placeholderTextColor` del proyecto usan
`colors.secondaryText`. Estas dos son la desviación.

**Corrección:** `placeholderTextColor={colors.secondaryText}` en ambos sitios.

### 2.3 Publicar y editar evento se cuelgan si la API falla

Verificado: `create-event-screen.tsx` y `edit-event-screen.tsx` tienen **cero**
bloques `try` (`grep -c "try {"` → 0 en ambos).

`create-event-screen.tsx:135-154`:
```ts
setSaving(true);
await createEvent({ ... });   // lanza si la API rechaza
setSaving(false);             // nunca se ejecuta
showToast(`"${name}" ya está visible en la app.`, "success");
```

Ante un 403, un 422 o red caída: promesa rechazada sin capturar, el botón queda en
estado «guardando» de forma permanente y el usuario no recibe ningún mensaje. No hay
forma de reintentar sin salir de la pantalla.

`edit-event-screen.tsx:165-186` tiene el mismo patrón, agravado: la guarda
`if (!updated)` de la línea 181 es **inalcanzable**, porque `updateEvent` devuelve un
evento mapeado o lanza — nunca devuelve `null`, pese a declarar `Promise<EventItem | null>`.

**Corrección:** envolver ambas llamadas en `try/catch/finally`, mostrar el error con
`getValidationMessage()` (ya existe en `api-client.ts`), liberar el estado en
`finally`, y ajustar el tipo de retorno de `updateEvent` a `Promise<EventItem>`.

Mismo tratamiento en `search-screen.tsx:52-56`, donde `onRefresh` deja el spinner
de `RefreshControl` girando para siempre si `load()` lanza, y en
`home-screen.tsx:75-90`, donde `handleToggleFavorite` no captura nada.

### Verificación

```bash
npx expo lint && node node_modules/typescript/bin/tsc --noEmit
```
Manual: con el backend apagado, pulsar «Publicar» → toast de error y botón liberado.
Elegir «Hoy» en Buscar → solo eventos de la fecha actual.

### Commits

```
fix(movil): calcular los filtros de fecha a partir de la fecha actual

Los chips Hoy, Esta semana y Este mes ejecutaban la misma comparación
codificada contra "2026-07", por lo que las tres opciones devolvían los
eventos de julio de 2026 con independencia de la selección y del día en curso.

El rango se calcula ahora en matchesDateFilter, en event-helpers, para
poder cubrirlo con pruebas.
```

```
fix(movil): manejar los fallos de red al guardar eventos

Las pantallas de publicar y editar evento llamaban a la API sin try/catch:
un 422 o una caída de red dejaba el botón bloqueado en estado de guardado,
sin mensaje y sin posibilidad de reintentar.

Se libera el estado en finally y se informa del error con
getValidationMessage. De paso se corrige el tipo de retorno de updateEvent,
que declaraba null pero siempre lanza, y el color del placeholder en los
dos buscadores donde coincidía con el fondo del campo.
```

---

## Fase 3 — Eliminar código muerto del móvil

Restos de la etapa previa a la API, cuando el estado vivía en `AsyncStorage`.
Todo lo listado está verificado con `grep` sobre `src/`, `app/` y `components/`.

| Elemento | Ubicación | Referencias |
|---|---|---|
| `mock-events.ts` (99 líneas) | `src/data/mock-events.ts` | **0** |
| `StoredAccount` (guarda `password` en claro) | `src/types/index.ts:62` | **0** |
| `useRequireRole()` | `src/hooks/useRequireRole.tsx:5` | **0** |
| `saveEvents()` (cuerpo vacío) | `src/services/events-service.ts:44` | **0** |
| `getTicketByCode()` | `src/services/tickets-service.ts:64` | solo `markTicketScanned` |
| `markTicketScanned()` | `src/services/tickets-service.ts:121` | **0** |
| 7 de 9 claves de `StorageKeys` | `src/services/storage-service.ts:3` | **0** |

Dos matices verificados que **cambian el tratamiento**:

- `decreaseEventAvailability()` (`events-service.ts:83`) devuelve `true` sin hacer
  nada, pero **sigue invocándose** en `buy-ticket-screen.tsx:145`. Hay que borrar la
  llamada antes que la función.
- `getTicketsForUser()` (`tickets-service.ts:48`) **sí está en uso** (4 llamadas:
  `profile-screen:55`, `purchase-history-screen:44`, `tickets-screen:44`,
  `reviews-service:76`). No se elimina; solo se le quita el `.filter()` por
  `userId`, redundante porque `GET /tickets/my` ya devuelve únicamente las entradas
  del usuario autenticado.

También sobran: los parámetros `userId` ignorados en `favorites-service.ts:16` y
`:28`, la duplicación literal de `hasFieldErrors()` entre
`auth-form-validation.ts:104` y `form-validation-helpers.ts:63`, y los 8 imports
sin usar que reporta `expo lint`.

**Nota:** `useRequireRole()` no se borra — se **usa** en la Fase 6, que es su
propósito original.

### Verificación

```bash
npx expo lint            # debe bajar de 8 warnings a 0
node node_modules/typescript/bin/tsc --noEmit
```

### Commit

```
refactor(movil): retirar el código heredado del almacenamiento local

Antes de migrar a la API el estado vivía en AsyncStorage. Quedaron sin uso
mock-events, el tipo StoredAccount (que modelaba contraseñas en claro),
siete claves de StorageKeys y varias funciones stub.

decreaseEventAvailability se seguía llamando desde la compra de entradas
pese a no hacer nada; getTicketsForUser se conserva porque sí está en uso,
solo se le quita el filtrado redundante por usuario. Se unifica también
hasFieldErrors, duplicada literalmente en dos módulos de validación.
```

---

## Fase 4 — Normalizar el formato del backend

> Requiere Fase 1 (`vendor/` con `laravel/pint`, ya declarado en `require-dev`).

### Problema verificado

- `app/Http/Controllers/Api/FavoriteController.php`: **106** retornos de carro
  sueltos (`\r` sin `\n`).
- `app/Http/Controllers/Api/ReviewController.php`: **97**.
- `app/Http/Controllers/Api/TicketController.php`: sin problema de `\r`, pero con
  **líneas en blanco duplicadas entre cada línea de código** — de ahí sus 642
  líneas para ~320 reales. Se ve como un fallo de guardado del editor.

Comprobado además que los `\r` sueltos **están dentro del blob de Git**, no solo en
disco: `git show HEAD:...FavoriteController.php | file -` los reporta. El
`.gitattributes` declara `* text=auto eol=lf`, pero esa normalización convierte
CRLF→LF y **no** toca los CR aislados, por eso sobrevivieron al commit.

### Tareas

1. `./vendor/bin/pint` sobre `app/`, `database/`, `routes/`.
2. Renormalizar finales de línea:
   ```bash
   git add --renormalize .
   ```
3. Confirmar que no quedan CR sueltos:
   ```bash
   perl -0777 -ne 'print scalar(()=/\r(?!\n)/g)' app/Http/Controllers/Api/*.php
   ```

Este commit **solo** debe contener cambios de formato — sin mezclar lógica, para que
el diff de las fases siguientes sea legible.

### Commit

```
style(api): normalizar formato y finales de linea con Pint

FavoriteController y ReviewController contenian 106 y 97 retornos de carro
sueltos, versionados en el repositorio: la regla text=auto de .gitattributes
normaliza CRLF pero no CR aislados. TicketController arrastraba lineas en
blanco duplicadas entre cada sentencia, lo que inflaba el archivo a 642
lineas frente a unas 320 reales.

Solo cambios de formato. Pint ya estaba en require-dev sin haberse ejecutado.
```

---

## Fase 5 — Aplicar el modelo de roles y endurecer la autenticación

> Requiere Fase 1.

### Problemas verificados

**5.1 · El middleware de roles existe y no lo usa ninguna ruta.**
`CheckRole` está implementado y registrado como alias `role` en
`bootstrap/app.php:19`. `grep` sobre `routes/` no encuentra **ni una** referencia a
`role:`. Las comprobaciones se repiten a mano dentro de cinco controladores.

Consecuencia directa: `routes/api.php:26` expone `POST /events` a cualquier usuario
autenticado y `EventController::store` no verifica el rol — su propio docblock lo
admite: *«Crear evento (cualquier usuario autenticado)»*. **Un `cliente` puede
publicar eventos**, en contra de lo que documenta el `README.md`.

**5.2 · Sin límite de intentos en login ni registro.**
`grep -rn "throttle" routes/ bootstrap/` no devuelve nada. En Laravel 11+ el grupo
`api` no incluye `throttle` por defecto. `POST /login` (`routes/api.php:13`) acepta
intentos ilimitados.

**5.3 · Los tokens no caducan y se acumulan.**
`config/sanctum.php:53` → `'expiration' => null`. Además `AuthController::login`
crea un token nuevo sin revocar los anteriores: cada inicio de sesión deja un token
permanentemente válido en `personal_access_tokens`.

**5.4 · Código muerto en el arranque.**
`bootstrap/app.php:23-31`: el callback de `redirectGuestsTo` devuelve `null` tanto
dentro del `if` como fuera. El bloque completo no tiene efecto.

### Tareas

```php
// routes/api.php
Route::post('/login', [AuthController::class, 'login'])->middleware('throttle:5,1');
Route::post('/register', [AuthController::class, 'register'])->middleware('throttle:5,1');

Route::middleware(['auth:sanctum', 'role:organizador,admin'])->group(function () {
    Route::post('/events', [EventController::class, 'store']);
    Route::put('/events/{event}', [EventController::class, 'update']);
    Route::delete('/events/{event}', [EventController::class, 'destroy']);
    Route::post('/events/{event}/images', [ImageController::class, 'store']);
});
```

```php
// config/sanctum.php
'expiration' => 60 * 24 * 30,   // 30 días
```

```php
// AuthController::login — antes de crear el token
$user->tokens()->where('name', 'eventosmanta-mobile')->delete();
```

Y eliminar el bloque `redirectGuestsTo` de `bootstrap/app.php`.

**Decisión pendiente:** hoy los usuarios se registran siempre como `cliente`
(`AuthController::register` fuerza `User::ROLE_CLIENTE`) y no existe forma de
convertirse en organizador desde la app. Al cerrar `POST /events` por rol, publicar
eventos deja de ser posible para cualquier cuenta creada desde el móvil. Hay que
elegir **una** vía y dejarla registrada en el `README.md`:

- (a) alta de organizadores solo por seeder/admin — coherente con el README actual;
- (b) un campo de rol en el registro;
- (c) un endpoint `POST /me/solicitar-organizador`.

### Verificación

```bash
php artisan route:list --path=api    # las 4 rutas de eventos con middleware role
# 6 peticiones seguidas a /login con credenciales malas -> la 6ª devuelve 429
# POST /events con token de cliente -> 403
```

### Commit

```
feat(auth): aplicar el control de roles y limitar los intentos de acceso

El middleware CheckRole estaba implementado y registrado como alias, pero
ninguna ruta lo usaba: POST /events aceptaba a cualquier usuario autenticado,
de modo que un cliente podia publicar eventos. Las comprobaciones de rol
estaban ademas duplicadas a mano en cinco controladores.

Se anade throttle 5,1 a login y registro, que no tenian limite alguno, y
caducidad de 30 dias a los tokens de Sanctum, que hasta ahora eran
permanentes y se acumulaban en cada inicio de sesion sin revocar el anterior.

Se elimina el callback redirectGuestsTo, que devolvia null en ambas ramas.
```

---

## Fase 6 — Paginación y filtros reales

> Requiere Fase 1. Toca ambos lados.

### Problemas verificados

**6.1 · Solo se ven 15 eventos en toda la aplicación.**
`EventController::index` pagina de 15 en 15 (`EventController.php:71`) y devuelve
metadatos de paginación. El móvil llama `apiGet("/events")` sin `?page` y **nunca**
lee el campo `pagination`. Con 16 o más eventos publicados, del 16 en adelante son
invisibles en inicio, búsqueda, favoritos y panel de organizador.

**6.2 · La ordenación anula el criterio de fecha.**
`EventController.php:68-70`:
```php
->orderByDesc('created_at')   // decide el orden completo
->orderBy('fecha')            // inalcanzable: created_at casi nunca empata
->orderBy('hora_inicio')      // inalcanzable
```
No se muestran los 15 eventos *más próximos*, sino los 15 *creados más
recientemente*. Un evento publicado hace un mes que ocurre mañana no aparece.

**6.3 · Los filtros del servidor no se usan.**
El backend implementa `?q=`, `?categoria=`, `?precio=` y `?fecha=` correctamente
(con `ilike`, `EventController.php:29-65`). El móvil no envía **ninguno**: descarga
la primera página y filtra en JavaScript con `.filter()`
(`home-screen.tsx:92-98`, `search-screen.tsx:59-72`). Buscar «concierto» solo
inspecciona los 15 eventos creados más recientemente.

### Tareas

**Backend** — invertir la ordenación a `fecha, hora_inicio` y dejar `created_at`
como desempate; permitir `?per_page` acotado.

**Móvil** — `getEvents(params)` con `q`, `categoria`, `precio`, `fecha`, `page`;
devolver también `pagination`; que `home-screen` y `search-screen` envíen sus
filtros al servidor y paginen con `onEndReached`. El `useDebouncedValue` de 300 ms
que ya existe pasa a tener sentido real: hoy solo retrasa un filtrado en memoria.

### Verificación

Sembrar más de 15 eventos y comprobar que aparecen al desplazarse; `?q=jazz`
devuelve resultados que no están en la primera página.

### Commit

```
feat(eventos): paginar y filtrar los eventos en el servidor

La API paginaba de 15 en 15 y devolvia metadatos de paginacion que el cliente
nunca leia, por lo que a partir del evento numero 16 nada era visible en la
aplicacion. La ordenacion agravaba el efecto: orderByDesc(created_at) iba
primero y dejaba inalcanzables los criterios por fecha y hora, de modo que se
mostraban los ultimos eventos creados y no los mas proximos.

Los filtros q, categoria, precio y fecha ya existian en el backend y no se
usaban: el movil descargaba una pagina y filtraba en memoria. Ahora viajan
como parametros y el debounce de 300 ms pasa a evitar peticiones reales.
```

---

## Fase 7 — Corregir el contrato de validación de QR

> Requiere Fase 1.

### Problema verificado

`TicketController::respuestaQr` (`TicketController.php:536-568`) no usa el helper
`ApiResponse` y devuelve **`success: true` con HTTP 200 incluso cuando el código no
existe, no pertenece al organizador o la entrada ya fue usada**. El resultado real
viaja en un campo `valid` fuera del contrato del resto de la API.

Eso obliga al cliente a deducir el motivo del fallo leyendo el texto del mensaje
(`ProyectoMovil/src/services/organizer-service.ts:114-126`):

```ts
if (normalized.includes("utilizada"))    return "used";
if (normalized.includes("no pertenece")) return "forbidden";
```

La lógica del escáner depende de la redacción en español de los mensajes: corregir
una tilde o reformular una frase rompe la clasificación silenciosamente.

Lo llamativo es que las constantes correctas **ya existen**: `ScanLog::STATUS_VALID`,
`STATUS_USED`, `STATUS_FORBIDDEN` y `STATUS_NOT_FOUND` se usan en
`registrarEscaneo` (`TicketController.php:572`) para persistir el log, pero no se
devuelven en la respuesta.

### Tareas

1. Añadir `status` (una de las cuatro constantes de `ScanLog`) al cuerpo de la
   respuesta de `POST /tickets/validate`, junto a `valid`.
2. En el móvil, leer `status` directamente y **eliminar**
   `classifyValidationMessage`.
3. Documentar en `API.md` que este endpoint responde 200 con `valid: false` para los
   casos de negocio, y por qué.

Mantener `valid` por compatibilidad; `status` es aditivo, así que el orden de
despliegue entre API y app no importa.

### Verificación

Escanear un código inexistente, uno ya usado y uno de otro organizador: los tres
deben devolver el `status` correcto sin depender del texto.

### Commit

```
fix(qr): devolver el estado de validacion como codigo, no como texto

POST /tickets/validate respondia siempre 200 con success:true, incluso para
codigos inexistentes o entradas ya usadas, y el motivo real solo se podia
deducir del mensaje. El movil clasificaba el resultado buscando las
subcadenas "utilizada" y "no pertenece", de forma que reformular un mensaje
rompia el escaner sin previo aviso.

La respuesta incluye ahora el campo status con las constantes de ScanLog, que
ya se usaban para persistir el log de escaneos. Se conserva valid por
compatibilidad.
```

---

## Fase 8 — Endpoints propios del organizador

> Requiere Fase 1.

### Problemas verificados

**8.1 · El organizador no ve sus eventos pasados.**
`events-service.ts:90` implementa `getEventsByOrganizer` reutilizando `getEvents()`
y filtrando en el cliente por `createdBy`. Pero `GET /events` filtra
`fecha >= hoy` salvo que se envíe `incluir_pasados` (`EventController.php:63`), y el
móvil no lo envía. Resultado: en el panel, las estadísticas y la lista de asistentes
**no existe nada que ya haya ocurrido**. Afecta a cinco pantallas
(`dashboard-screen:46`, `organizer-home-screen:41`, `organizer-stats-screen:43`,
`profile-screen:57`, y de forma indirecta `attendees`).

**8.2 · Las estadísticas disparan una petición por evento.**
`organizer-service.ts:71` → `getEventsByOrganizer` (1 petición) →
`getOrganizerTickets` (`tickets-service.ts:41`) → una llamada a
`/events/{id}/attendees` **por cada evento**. Un organizador con 10 eventos genera
11 peticiones HTTP para pintar tres cifras.

**8.3 · La zona `/organizer` solo exige sesión, no rol.**
`app/organizer/_layout.tsx:7` usa `useRequireAuth()`. El hook `useRequireRole()`
existe, está bien escrito y **no se usa en ningún sitio**. Cualquier cliente con
sesión puede navegar a `/organizer/dashboard`. El backend sí valida la propiedad de
cada evento, así que no hay fuga de datos, pero las pantallas se abren vacías.

**8.4 · Los administradores se convierten en clientes.**
`api-mappers.ts:97`: `role: user.role === "organizador" ? "organizador" : "cliente"`.
El rol `admin` cae en el `else`, y el tipo `UserRole` (`src/types/index.ts:1`) no lo
contempla. La cuenta `admin@eventosmanta.com` del README entra como cliente normal.

### Tareas

1. `GET /api/events/mine` — eventos del organizador autenticado, incluidos los
   pasados, paginados.
2. `GET /api/organizer/stats` — eventos activos, entradas vendidas e ingresos
   resueltos con agregados SQL en una sola consulta.
3. Sustituir `getEventsByOrganizer` y `getOrganizerStats` por llamadas a los nuevos
   endpoints.
4. Aplicar `useRequireRole("organizador")` en `app/organizer/_layout.tsx`.
5. Añadir `"admin"` a `UserRole` y respetarlo en `mapApiUserToAuthUser`.

### Verificación

Con un organizador que tenga eventos pasados y futuros: el panel muestra ambos, y
las estadísticas se resuelven en **una** petición (verificable en la pestaña de red
o en `php artisan pail`).

### Commit

```
feat(api): anadir endpoints propios del organizador

El panel reutilizaba GET /events y filtraba por autor en el cliente, pero ese
listado excluye por defecto las fechas pasadas: un organizador no podia
consultar el historico de sus eventos, sus asistentes ni sus ingresos ya
cerrados. Las estadisticas ademas encadenaban una peticion de asistentes por
cada evento.

Se anaden GET /events/mine y GET /organizer/stats, este ultimo resuelto con
agregados en una sola consulta. Se aplica useRequireRole, que estaba escrito y
sin usar, y se reconoce el rol admin, que el mapeador degradaba a cliente.
```

---

## Fase 9 — Rendimiento del backend

> Requiere Fase 1.

### Problemas verificados

**9.1 · N+1 en `/tickets/my` y `/events/{id}/attendees`.**
`TicketResource.php:29` anida `new EventResource($this->evento)`, y ese evento se
carga sin `withSum` / `withAvg` / `withCount`. `EventResource` tiene respaldos que
lanzan una consulta cada uno:

- `EventResource.php:19` → `?? $this->entradasVendidas()`
- `EventResource.php:22` → `?? $this->reviews()->avg('calificacion')`
- `EventResource.php:43` → `?? $this->reviews()->count()`

Son **3 consultas adicionales por cada entrada**. Un usuario con 20 entradas provoca
más de 60 consultas en una sola petición.

**9.2 · Autorización duplicada literalmente.**
El método privado `autorizarGestionEvento()` es idéntico, palabra por palabra, en
`EventController.php:165` y `ImageController.php:60`. Es exactamente el caso de uso
de las Policies de Laravel.

**9.3 · Formateo de horas triplicado.**
La misma lógica `is_string(...) ? substr(...) : ->format('H:i')` aparece en
`EventResource::formatearHora`, `TicketController::formatearHorario`
(`TicketController.php:612`) y `Event::haFinalizado()`.

### Tareas

1. Cargar los agregados en el `with()` de `TicketController::myTickets` y
   `::attendees`, y convertir los respaldos de `EventResource` en `whenLoaded` o
   valores nulos explícitos, para que un N+1 se note en vez de esconderse.
2. Crear `EventPolicy` con `update`, `delete` y `uploadImage`; sustituir el método
   duplicado por `$this->authorize(...)`.
3. Mover el formateo de horas a accessors de `Event`.

### Verificación

Con `php artisan pail` o Telescope, `GET /tickets/my` con 20 entradas debe pasar de
más de 60 consultas a menos de 5.

### Commit

```
perf(api): eliminar las consultas N+1 al serializar entradas

TicketResource anida EventResource, y el evento se cargaba sin los agregados
de entradas vendidas, media de resenas y numero de resenas. Los respaldos de
EventResource lanzaban entonces tres consultas por cada entrada: mas de
sesenta en una peticion de un usuario con veinte entradas.

Los agregados se cargan ahora en la consulta principal. Se sustituye ademas
autorizarGestionEvento, duplicada palabra por palabra entre EventController e
ImageController, por una EventPolicy, y se unifica en accessors del modelo el
formateo de horas que estaba repetido en tres sitios.
```

---

## Fase 10 — Rendimiento del móvil

**No depende de la Fase 1.**

### Problemas verificados

**10.1 · Cero `FlatList` en todo el proyecto.**
`grep -rn "FlatList" src components app` → **0 coincidencias**. Todas las listas se
renderizan con `<ScrollView>` + `.map()`, sin virtualización, sin `keyExtractor` y
sin renderizado diferido. Con 200 eventos se montan 200 componentes con imágenes
remotas de golpe.

Colecciones de longitud no acotada, verificadas una a una:

| Pantalla | Línea | Colección |
|---|---|---|
| `home-screen` | 181, 245 | eventos destacados / listado |
| `search-screen` | 186 | resultados |
| `favorites-screen` | 80 | favoritos |
| `tickets-screen` | 122 | entradas |
| `purchase-history-screen` | 76 | compras |
| `attendees-screen` | 72 | asistentes |
| `dashboard-screen` | 148 | eventos |
| `organizer-home-screen` | 94, 156 | eventos |
| `organizer-stats-screen` | 80 | eventos |
| `event-reviews-section` | 127 | reseñas |

Quedan fuera los `ScrollView` que envuelven formularios (`create-event`,
`edit-event`, `settings`, `profile-edit`), donde su uso es correcto, y
`scan-qr-screen:243`, cuyo historial el backend limita a 10 elementos.

**10.2 · ~~`StyleSheet.create()` se ejecuta en cada render, en 36 archivos.~~**
**Corregido: el hallazgo original era falso.**

La primera versión de este plan proponía añadir `useMemo` a las 36 llamadas
`const styles = getStyles(colors)`. Al ir a ejecutarlo se comprobó que
`app.json` declara `experiments.reactCompiler: true`, que
`babel-plugin-react-compiler` v1.0.0 está instalado, y que la bandera llega
al build por esta cadena:

```
app.json → Expo CLI → @expo/metro-config/build/babel-transformer.js:81
        → babel-preset-expo/build/common.js:113 (getReactCompiler)
        → babel-preset-expo/build/index.js:74 (activa el plugin)
```

Compilando el patrón real a través del plugin, la salida es:

```js
if ($[0] !== colors) { t0 = getStyles(colors); $[0] = colors; $[1] = t0; }
else { t0 = $[1]; }
const styles = t0;
```

Es decir, **el compilador ya genera exactamente ese `useMemo`**. Añadirlo a
mano habría sido ruido en 36 archivos sin ninguna ganancia.

Lo que sí importa es que el compilador **se desactiva en silencio** por archivo
cuando encuentra construcciones que no sabe analizar (en producción
`panicThreshold: 'NONE'`). Auditando los 36 archivos con el plugin, 8 quedaban
fuera, **4 de ellos por culpa del manejo de errores introducido en la Fase 2**
(`try/finally` y `try` sin `catch`), incluidas las dos pantallas con las listas
más pesadas.

El trabajo real es, por tanto:

1. Devolver la elegibilidad a las pantallas afectadas reescribiendo esos
   bloques — sin `finally`, con el `try` envolviendo solo la llamada que puede
   fallar y los operadores lógicos resueltos fuera.
2. Poner `useMemo` a mano **solo** en los archivos que el compilador no puede
   procesar por motivos estructurales que no compensa forzar:
   `scan-qr-screen` (refs en render), `event-datetime-field` (expresión
   condicional no reordenable) y `event-location-picker` /
   `event-map-preview` (`import()` dinámico, deliberado para no cargar
   `react-native-maps` salvo que haga falta).

Resultado medido: de 28 a **32 de 36** archivos memoizados por el compilador,
más 4 memoizados a mano. Cobertura completa tocando 8 archivos en vez de 36.

**10.3 · Dos peticiones de red por cada pulsación en el corazón.**
`favorites-service.ts:28-42`: `toggleFavorite` llama a `isFavorite`, que hace un
`GET /favorites` completo (con los agregados de cada evento) antes de decidir si
enviar `POST` o `DELETE`. El estado ya está en memoria en `favoriteIds`.

### Tareas

1. Migrar las diez listas de la tabla a `FlatList` con `keyExtractor`.
2. `const styles = useMemo(() => getStyles(colors), [colors])` en los 36 archivos.
3. `toggleFavorite(eventId, isCurrentlyFavorite)` recibiendo el estado por
   parámetro; eliminar la consulta previa.

### Verificación

```bash
node node_modules/typescript/bin/tsc --noEmit && npx expo lint
```
Manual: con más de 50 eventos sembrados, el desplazamiento en Inicio debe ser fluido.

### Commit

```
perf(movil): virtualizar las listas y memoizar las hojas de estilo

Ninguna pantalla usaba FlatList: las diez listas de longitud variable se
renderizaban con ScrollView y map, montando todos los elementos y sus
imagenes remotas a la vez.

getStyles se invocaba dentro del cuerpo del componente en 36 archivos, de
modo que StyleSheet.create se reconstruia en cada render; solo toast-context
lo memoizaba. Se generaliza ese patron.

toggleFavorite consultaba la lista completa de favoritos antes de cada
alternancia para averiguar un estado que la pantalla ya tenia en memoria.
```

---

## Fase 11 — Unificar las reglas de validación

Las validaciones se escribieron dos veces, con límites distintos. Comparación
verificada entre `src/utils/*-validation.ts` y `app/Http/Requests/*.php`:

| Campo | Móvil | API | Efecto |
|---|---|---|---|
| Título de evento | máx 100 | máx 200 | el cliente rechaza títulos válidos |
| Descripción | máx 500 | sin máximo | ídem |
| Nombre de usuario | máx 80 | máx 100 | ídem |
| Precio | máx 9999 | `decimal(8,2)` → 999999,99 | ídem |
| Comentario de reseña | **obligatorio**, mín 5, máx 400 | **opcional**, máx 1000 | no se pueden dejar reseñas de solo estrellas |
| Categoría «Otro» | rechazada (`event-form-validation.ts:79`) | aceptada | aparece en el selector y no se puede usar |

Dos valores inventados que conviene revisar:

- `api-mappers.ts:104` recurre a `"19:00 - 23:00"` si falta el horario: muestra una
  hora falsa en lugar de indicar que no hay horario.
- `buy-ticket-screen.tsx:34`: `const eventId = params.id ?? "1"` — sin parámetro,
  la pantalla intenta comprar el evento con id 1.

**Criterio:** la API es la fuente de verdad. El móvil valida para dar respuesta
inmediata, nunca con límites más estrictos que el servidor.

### Commit

```
fix(movil): alinear las validaciones del cliente con las de la API

El movil y los FormRequest declaraban limites distintos para el mismo campo:
titulo, descripcion, nombre y precio se rechazaban en el cliente por encima de
umbrales inferiores a los del servidor, y el comentario de resena era
obligatorio en la app pese a ser opcional en la API, lo que impedia valorar un
evento solo con estrellas. La categoria Otro figuraba en el selector y era
rechazada al validar.

Se retiran ademas dos valores de respaldo inventados: el horario ficticio de
19:00 a 23:00 cuando el evento no lo trae, y el identificador de evento 1 por
defecto en la pantalla de compra.
```

---

## Fase 12 — Pruebas automatizadas

> Requiere Fase 1.

### Estado verificado

Backend: únicamente los dos `ExampleTest` que trae Laravel de fábrica
(`tests/Feature/ExampleTest.php`, `tests/Unit/ExampleTest.php`).
Móvil: sin Jest, sin `@testing-library/react-native`, sin ningún archivo `.test.ts`.

### Prioridad

Cubrir primero **lo que ya está bien resuelto**, porque es lo que más cuesta
recuperar si una refactorización lo rompe. El bloqueo pesimista de la compra
(`TicketController.php:75-141`) y la doble verificación del escaneo
(`TicketController.php:401-433`) son las dos piezas de mayor valor del proyecto.

| # | Prueba | Cubre |
|---|---|---|
| 1 | Compra concurrente no supera la capacidad | `lockForUpdate` en la compra |
| 2 | Un QR ya escaneado no se revalida | transacción del escaneo |
| 3 | Reseñar sin entrada → 422 | regla de negocio |
| 4 | Reseñar un evento no finalizado → 422 | regla de negocio |
| 5 | Editar un evento ajeno → 403 | `EventPolicy` (Fase 9) |
| 6 | Un cliente no puede crear eventos → 403 | `CheckRole` (Fase 5) |
| 7 | Sexto intento de login → 429 | throttle (Fase 5) |

En el móvil, empezar por `matchesDateFilter` (Fase 2) y por
`event-form-validation.ts`: lógica pura, sin dependencias de React.

### Commit

```
test(api): cubrir las reglas de negocio de compra y validacion de entradas

El proyecto solo conservaba los ExampleTest de la instalacion de Laravel. Se
cubren primero las dos piezas mas delicadas y ya correctas, para poder
refactorizar sin arriesgarlas: el bloqueo pesimista que impide la sobreventa
y la doble verificacion que impide revalidar un QR ya escaneado.

Se anaden tambien los limites de autorizacion introducidos en las fases de
roles y policies.
```

---

## Fase 13 — Documentación y empaquetado

### Puntos verificados

- `README.md` marca ✅ en «Eventos CRUD (organizador)» y en las estadísticas, pero
  el organizador no ve sus eventos pasados (Fase 8), los filtros de fecha están rotos
  (Fase 2) y publicar se cuelga ante un error (Fase 2). Actualizar tras cerrar esas
  fases.
- `API.md` (562 líneas) está bien redactado, pero documenta `/tickets/validate` sin
  advertir que responde `success: true` para códigos inválidos (Fase 7).
- `ProyectoMovil/package.json:2` → `"name": "mi-app"`.
- `app.json:6` → el icono es `./assets/images/eventosss.jpg`. Los iconos de
  aplicación deben ser **PNG** cuadrados de 1024×1024; un JPG puede fallar en el
  build de producción.
- `app.json` → `android.usesCleartextTraffic: true`, necesario para HTTP en
  desarrollo y que debe retirarse antes de publicar.
- `scripts/` en la raíz del repositorio está vacío.
- `config/cors.php` → `allowed_origins => ['*']`, documentado como «desarrollo» pero
  sin variante para producción.

### Commit

```
docs: actualizar la documentacion y los metadatos de la aplicacion

El README marcaba como completas funcionalidades que estaban a medias y API.md
no advertia que la validacion de QR responde 200 con success:true para codigos
invalidos. Se corrigen tras los cambios de las fases anteriores.

Se renombra el paquete movil, que seguia llamandose mi-app, y se sustituye el
icono JPG por un PNG cuadrado, formato que exigen las compilaciones de
produccion.
```

---

## Resumen de commits

| # | Fase | Tipo | Depende de | Esfuerzo |
|---|---|---|---|---|
| 1 | Desbloquear backend | `fix(deps)` | — | 30 min |
| 2 | Funcionalidades rotas del móvil | `fix(movil)` ×2 | — | 2 h |
| 3 | Código muerto del móvil | `refactor(movil)` | — | 1 h |
| 4 | Formato del backend | `style(api)` | 1 | 20 min |
| 5 | Roles y autenticación | `feat(auth)` | 1 | 2 h |
| 6 | Paginación y filtros | `feat(eventos)` | 1 | 3 h |
| 7 | Contrato de QR | `fix(qr)` | 1 | 1 h |
| 8 | Endpoints del organizador | `feat(api)` | 1, 5 | 3 h |
| 9 | Rendimiento del backend | `perf(api)` | 1 | 2 h |
| 10 | Rendimiento del móvil | `perf(movil)` | — | 4 h |
| 11 | Validaciones unificadas | `fix(movil)` | 1 | 1 h |
| 12 | Pruebas | `test(api)` | 1, 5, 9 | 3 h |
| 13 | Documentación | `docs` | todas | 1 h |

**Orden recomendado:** 1 → 2 → 4 → 5 → 7 → 6 → 8 → 3 → 9 → 10 → 11 → 12 → 13.

Las fases 2, 3 y 10 no necesitan PHP: se pueden abordar hoy mismo, mientras se
resuelve el entorno de backend.

---

## Anexo — Lo que este plan no afirma

Por transparencia, estos puntos **no** se pudieron comprobar ejecutando código y
quedan como hipótesis a validar en la Fase 1:

- **Ningún hallazgo de backend se ejecutó.** Sin PHP ni Composer instalados, todo el
  análisis del lado de la API proviene de lectura del código con números de línea
  verificados mediante `grep -n`. Las conclusiones sobre comportamiento en ejecución
  —el conteo de consultas N+1, la eficacia real de los bloqueos bajo concurrencia—
  deben confirmarse con `php artisan pail` y con las pruebas de la Fase 12.
- **El impacto de rendimiento del móvil no está medido.** Que no haya `FlatList` y
  que `StyleSheet.create` se ejecute en cada render son hechos verificados; que eso
  produzca tirones perceptibles es una inferencia razonable, no una medición. Antes
  de la Fase 10 conviene tomar una referencia con el profiler de React DevTools.
- **No se probó la aplicación en un dispositivo.** No se abrió Expo Go ni un
  emulador; no hay verificación de la interfaz, de los permisos de cámara y
  ubicación, ni del flujo de compra de extremo a extremo.
- **La base de datos nunca se levantó.** No se comprobó el estado de las migraciones
  ni de los seeders contra un PostgreSQL real.
