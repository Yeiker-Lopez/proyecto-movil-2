# Plan de acción — EventosManta

**Estado:** ✅ **CERRADO** · **Última actualización:** 28 de agosto de 2026
**Origen:** auditoría de código sobre el commit `14702aa`.
**Reverificado** fase por fase el 28 de agosto de 2026 sobre `46655ee`, ya con el
backend en ejecución. El detalle de esa comprobación está en *Estado actual verificado*.

> ## Todas las fases de este plan están completadas
>
> El trabajo se fusionó a `main` y está en el remoto. La rama
> `trabajo/rediseno-y-roles` ya no existe.
>
> | Fase | | Fase | |
> |---|---|---|---|
> | 1 · Entorno | ✅ | 9 · N+1 y Policy | ✅ |
> | 2 · Filtros de fecha | ✅ | 10.1 · Virtualizar (9/9) | ✅ |
> | 3 · Código muerto | ✅ | 10.2 · Compilador (104/106) | ✅ |
> | 4 · Formato con Pint | ✅ | 10.3 · Favoritos | ✅ |
> | 5 · Roles y acceso | ✅ | 11 · Validaciones | ✅ |
> | 6 · Paginación | ✅ | 12 · Pruebas (61) | ✅ backend |
> | 7 · Contrato del QR | ✅ | 13 · Empaquetado | ✅ |
> | 8 · Endpoints organizador | ✅ | 14 · SafeAreaView | ✅ |
>
> ### Los tres cabos sueltos que quedaban, cerrados el 28 de agosto
>
> 1. **`search-screen.tsx` era la única de las nueve listas sin virtualizar** —la
>    cabecera anterior cantaba 9/9 y eran 8/9—. Ya usa `FlatList`, con el buscador en
>    `ListHeaderComponent` **como elemento**, según la regla 4 de más abajo.
> 2. **Fase 9.3 hecha.** El formateo de horas, que estaba por triplicado, vive en
>    `Event::formatearHora`.
> 3. **`config/cors.php`** fijaba `allowed_origins` a `['*']` en el código. Ahora se
>    lee de `CORS_ALLOWED_ORIGINS`, que acepta varios dominios separados por comas.
>    El valor por defecto sigue siendo `*`, así que en desarrollo nada cambia; en
>    producción basta ponerlo en el `.env`, sin tocar código.
>
> Al cerrar el primero se auditó la cobertura del compilador de React en los 106
> archivos, no solo en los 36 de la Fase 10.2: **quedaban 6 archivos fuera sin querer,
> entre ellos los dos contextos que envuelven la aplicación entera.** Recuperados.
> Detalle y causas nuevas, en la Fase 10.2.
>
> El resto de la Fase 13 sí se cerró: el `README` apunta al remoto correcto,
> `package.json` se llama `eventsmanta`, el icono es PNG y `usesCleartextTraffic`
> desapareció de `app.json`. `API.md` fue eliminado del repositorio.
>
> **Lo que este plan no cubría y sigue pendiente:**
>
> 1. **Pasarela de pagos** — bloquea cualquier ingreso
> 2. **El móvil no tiene ninguna prueba**: la Fase 12 solo cubrió el backend
> 3. Notificaciones push · enlaces profundos · QR a pantalla completa · entradas sin conexión
> 4. Compilación web rota por `react-native-maps`
>
> El trabajo restante está en [`PLAN-DE-PRODUCTO.md`](PLAN-DE-PRODUCTO.md) (negocio) y
> [`PLAN-DE-MEJORAS-UX.md`](PLAN-DE-MEJORAS-UX.md) (~100 mejoras de uso, de las que se
> hicieron unas 15). El estado real del proyecto está en el [`README.md`](README.md).
>
> **Lo que sigue vigente de este documento son las _Reglas del proyecto_**, más abajo:
> las cuatro trampas que ya costaron un error. Léelas antes de tocar nada.

Documento de traspaso. La sección **Completado** describe el punto de partida;
la sección **Pendiente** queda como registro histórico de cómo se abordó cada fase,
con su criterio de verificación.

---

## Estado actual verificado

Lo siguiente **se ejecutó** sobre el commit `46655ee` el 28 de agosto de 2026, no se
dedujo:

| Comprobación | Comando | Resultado |
|---|---|---|
| Suite del backend | `php artisan test` | **61 de 61 en verde** |
| Formato del backend | `./vendor/bin/pint --test` | **passed** |
| Retornos de carro sueltos | `perl` sobre `app/Http/Controllers/Api/*.php` | **0** en los 12 archivos |
| Listas virtualizadas | `grep -c FlatList` en las 9 pantallas | **9 de 9** |
| Cobertura del compilador | `node scripts/auditar-compilador.js` | **104 de 106** (2 a propósito) |
| PHP en PATH | `php -v` | ✅ 8.4.25 |
| Composer en PATH | `composer -V` | ✅ 2.10.3 |
| `vendor/` del backend | `ls EventosManta-API/vendor` | ✅ existe |
| API en marcha | `curl /api/events` | ✅ HTTP 200, 60 eventos |

> **El backend ya se ejecuta.** La Fase 1 está cerrada: la clave `config.cafile` que
> rompía `composer install` desapareció de `composer.json`, y el entorno arranca de
> punta a punta. Los hallazgos de la API dejan de ser lectura de código: la suite los
> ejercita.

Dos avisos para quien monte el entorno en una máquina nueva:

- El README fija PostgreSQL en el **puerto 5433**. Es el puerto de una instalación
  concreta, no una constante del proyecto: `.env` manda, y ahí va el puerto real.
- `phpunit.xml` **hereda** host, puerto y credenciales del `.env`; solo fija
  `DB_DATABASE=eventosmanta_testing`. Esa base debe existir antes del primer
  `php artisan test`, y ha de ser distinta de la de desarrollo, porque
  `RefreshDatabase` ejecuta `migrate:fresh`.

### Cómo levantar el proyecto

```bash
# Móvil
cd ProyectoMovil && npm install && npx expo start -c

# Backend (requiere completar la Fase 1 antes)
cd EventosManta-API && composer install
cp .env.example .env && php artisan key:generate
php artisan migrate --seed
php artisan serve --host=0.0.0.0 --port=8000
```

### Convención de commits

Conventional Commits en español, imperativo, sin punto final, sin tildes en el
mensaje (consistencia con el historial existente).

```
<tipo>(<ámbito>): <resumen en imperativo>

<cuerpo: qué y por qué, no cómo>
```

Ámbitos en uso: `api`, `movil`, `auth`, `eventos`, `tickets`, `qr`, `deps`, `docs`.

---

## Reglas del proyecto

Cuatro restricciones no evidentes. La primera ya provocó una regresión.

### 1. El compilador de React está activo y se desactiva en silencio

`app.json` declara `experiments.reactCompiler: true`. La bandera llega al build por:

```
app.json → Expo CLI → @expo/metro-config/build/babel-transformer.js:81
        → babel-preset-expo/build/common.js:113 (getReactCompiler)
        → babel-preset-expo/build/index.js:74 (activa babel-plugin-react-compiler)
```

Eso significa que **no hace falta escribir `useMemo` ni `useCallback` a mano**: el
compilador los genera. Compilando el patrón real del proyecto, la salida es:

```js
if ($[0] !== colors) { t0 = getStyles(colors); $[0] = colors; $[1] = t0; }
else { t0 = $[1]; }
const styles = t0;
```

**El problema:** el compilador se rinde **por archivo** ante construcciones que no
sabe analizar, y en producción lo hace en silencio (`panicThreshold: 'NONE'` en
`babel-preset-expo/build/index.js:90`). Una sola línea no soportada deja la pantalla
entera sin memoizar, sin ningún aviso.

Construcciones que **desactivan** el compilador, comprobadas en este proyecto:

| Construcción | Alternativa |
|---|---|
| `try { … } finally { … }` | Si el `catch` no relanza, pon el código después del bloque |
| `try` sin `catch` | Añade `catch` |
| Ternarios, `??` o `?.` **dentro** de un `try` | Resuélvelos en variables antes del `try` |
| Acceso a `ref.current` durante el render | Muévelo a un efecto o un manejador. Si solo guardas un valor estable —un `Animated.Value`—, `useState` con inicializador perezoso |
| Un ternario como valor por defecto de un parámetro | Calcúlalo en el cuerpo con `??` |
| Una regla `react-hooks/*` desactivada en el archivo | Reescribe para no necesitar el `disable`: basta uno para perder el archivo entero |
| `import()` dinámico | Sin alternativa: memoiza a mano ese archivo |

**Antes de dar por buena una optimización de render, ejecuta la auditoría:**

```bash
node scripts/auditar-compilador.js              # todo el proyecto
node scripts/auditar-compilador.js ruta/x.tsx   # un archivo
```

Sale con código 1 si alguno se ha caído. `tsc` y `eslint` no detectan nada de esto:
las tres últimas filas de la tabla se descubrieron precisamente así, con seis archivos
fuera del compilador sin que nada lo indicara.

### 2. Los finales de línea se van de las manos

`core.autocrlf` está en `true` y `EventosManta-API/.gitattributes` declara
`* text=auto eol=lf`. Esa regla normaliza CRLF→LF pero **no toca los CR aislados**,
por lo que hay retornos de carro sueltos versionados en el repositorio
(ver Fase 4). Si tu editor guarda con CR, se cuelan sin que Git proteste.

Aparecieron además archivos con terminadores **`CR CR LF`** y otros con una línea en
blanco entre cada sentencia. Si un editor se niega a aplicar un cambio sin motivo
aparente, comprueba primero los finales de línea:

```bash
perl -0777 -ne 'print scalar(()=/\r(?!\n)/g)' archivo   # debe dar 0
```

### 3. El layout raíz de Expo Router debe montar siempre el navegador

Renderizar el splash **en lugar** del `<Stack>` deja la aplicación en blanco: sin
navegador montado no hay nada que enrutar. El splash va como capa encima, y con un
relevo por tiempo, porque una capa a pantalla completa no puede depender solo del
callback de una animación.

### 4. La cabecera de una lista va como elemento, no como componente

Varias pantallas tienen un `TextInput` en `ListHeaderComponent`. Pasar una función
hace que `VirtualizedList` la remonte en cada render y **el buscador pierde el foco a
cada tecla**.

---

# ✅ Completado

Cuatro commits sobre `main`, historial lineal desde `14702aa`.

| Commit | Fase | Resumen |
|---|---|---|
| `8a74a1f` | — | Plan de acción inicial |
| `a9b52b4` | 2 | Filtrado por fecha y guardado de eventos |
| `e36a33b` | 3 | Retirada del código heredado de AsyncStorage |
| `bd53189` | 10 (parcial) | Cobertura del compilador de React |

### Fase 2 — Funcionalidades rotas del móvil · `a9b52b4`

- **Filtros de fecha:** los chips `Hoy`, `Esta semana` y `Este mes` ejecutaban la
  misma comparación codificada contra `"2026-07"`. Ahora `matchesDateFilter` en
  [`src/utils/event-helpers.ts`](ProyectoMovil/src/utils/event-helpers.ts) calcula el
  rango real, recibe la fecha de referencia por parámetro (inyectable para pruebas) y
  toma el lunes como inicio de semana, igual que el `startOfWeek()` de Carbon.
  Verificado con 20 comprobaciones, incluidas semanas a caballo entre dos meses.
- **Bug de zona horaria descubierto de paso:** `formatStorageDate` usaba
  `toISOString()`, que convierte a UTC. En Ecuador (UTC-5) un evento creado a partir
  de las 19:00 se guardaba con la fecha del día siguiente. Corregido.
- **Manejo de errores:** publicar y editar evento llamaban a la API sin `try/catch`;
  un 422 o una caída de red dejaba el botón bloqueado en «guardando», sin mensaje.
  Añadido también al refresco de búsqueda y al marcado de favoritos. Corregido el tipo
  de retorno de `updateEvent`, que declaraba `null` sin poder devolverlo nunca.
- **Placeholders invisibles:** dos buscadores usaban `inputBackground`, el mismo color
  que el fondo del campo.

### Fase 3 — Código muerto del móvil · `e36a33b`

−156 líneas netas y el lint de 8 avisos a **0**.

Eliminados sin referencias: `mock-events.ts`, el tipo `StoredAccount` (que modelaba
contraseñas en claro), 7 de 9 claves de `StorageKeys`, y las funciones `saveEvents`,
`getTicketByCode`, `markTicketScanned` y `getFavoriteEvents`.
`decreaseEventAvailability` devolvía `true` sin hacer nada y aun así se invocaba tras
cada compra.

**Consolidación:** `getAllTickets` y `getTicketsForUser` resultaron ser la misma
consulta a `/tickets/my` (la segunda con un filtro por usuario redundante, porque el
endpoint ya está acotado al token). Unificadas en `getMyTickets()`. Por el mismo
motivo, las funciones de favoritos dejaron de recibir un `userId` que ignoraban.

> **Ojo:** `getFirstErrorMessage` **no** era un duplicado, aunque la auditoría inicial
> lo dijera. La versión de `event-form-validation` ordena los errores según la
> secuencia de campos del formulario; la genérica depende del orden de inserción.
> Ambas se conservan a propósito.

`useRequireRole` sigue sin uso **deliberadamente**: la Fase 8 lo aplica.

### Fase 10.2 — Cobertura del compilador · `bd53189`

**El hallazgo original de la auditoría era falso.** Proponía añadir `useMemo` a 36
llamadas a `getStyles`; el compilador de React ya las memoiza (ver *Reglas del
proyecto*). Ejecutarlo habría tocado 36 archivos para no ganar nada.

Lo que sí importaba: auditando los 36 archivos con el plugin, **8 quedaban fuera del
compilador y 4 de ellos por el `try/finally` introducido en la propia Fase 2**, entre
ellos inicio y búsqueda — las dos pantallas con las listas más pesadas.

Reescritos esos bloques (sin `finally`, con el `try` envolviendo solo la llamada que
puede fallar y los operadores lógicos resueltos fuera). En inicio, además, eventos y
favoritos pasaron a pedirse en paralelo en lugar de en serie.

Los 4 archivos restantes se memoizan a mano y **no deben forzarse**:
`event-location-picker` y `event-map-preview` usan `import()` dinámico para no cargar
`react-native-maps` si no hace falta, y eso vale más que la memoización.

**Resultado medido: de 28 a 32 de 36 automáticos, más 4 manuales.** 8 archivos
tocados en lugar de 36.

> **Ampliado el 28 de agosto de 2026.** Aquella medida cubría los 36 archivos con
> `getStyles`, no el proyecto entero. Auditados los **106** `.tsx`, quedaban 8 fuera
> —no 4—, y solo 2 a propósito. Los otros 6 se recuperaron: los dos contextos que
> envuelven la aplicación (`auth-context`, `theme-context`), `toast-context`,
> `scan-qr-screen`, `event-datetime-field` y `useRequireRole`. **Hoy: 104 de 106.**
>
> Los 2 restantes son `event-location-picker` y `event-map-preview`, fuera por el
> `import()` dinámico que evita cargar `react-native-maps` cuando no hace falta.
>
> La auditoría ya no depende de recordar cómo se hacía:
> `node scripts/auditar-compilador.js` la ejecuta sobre todo el proyecto y sale con
> código 1 si algún archivo se ha caído. Dos causas nuevas, que no estaban en la
> tabla de las *Reglas del proyecto*:
>
> | Construcción | Alternativa |
> |---|---|
> | `useRef(...).current` leído en el render | `useState` con inicializador perezoso |
> | Un ternario como valor por defecto de un parámetro | Calcularlo en el cuerpo con `??` |
> | Una regla `react-hooks/*` desactivada en el archivo | Reescribir para no necesitar el `disable` |

---

# ⬜ Pendiente

**Orden recomendado:** 1 → 4 → 5 → 7 → 6 → 8 → 9 → 10.1 → 10.3 → 11 → 12 → 13.

Las fases **10.1, 10.3 y parte de la 11** no necesitan PHP: se pueden abordar hoy
mismo en paralelo mientras alguien resuelve el entorno de backend.

| # | Fase | Bloquea a | Necesita PHP | Esfuerzo |
|---|---|---|---|---|
| 1 | Desbloquear el entorno de backend | 4-9, 12 | — | 30 min |
| 4 | Normalizar el formato del backend | — | Sí | 20 min |
| 5 | Roles y autenticación | 8, 12 | Sí | 2 h |
| 6 | Paginación y filtros en servidor | — | Sí | 3 h |
| 7 | Contrato de validación de QR | — | Sí | 1 h |
| 8 | Endpoints propios del organizador | — | Sí | 3 h |
| 9 | Rendimiento del backend | 12 | Sí | 2 h |
| 10.1 | Virtualizar listas con `FlatList` | — | **No** | 3 h |
| 10.3 | Favoritos sin ida y vuelta extra | — | **No** | 30 min |
| 11 | Unificar reglas de validación | — | Parcial | 1 h |
| 12 | Pruebas automatizadas | — | Sí | 3 h |
| 13 | Documentación y empaquetado | — | — | 1 h |

---

## Fase 1 — Desbloquear el entorno de backend

**Bloquea las fases 4 a 9 y la 12.** Hoy el proyecto no se puede levantar en una
máquina limpia.

### Problema verificado

[`EventosManta-API/composer.json:84`](EventosManta-API/composer.json) fija una ruta de
certificados de **otro usuario de Windows**:

```json
"cafile": "C:\\Users\\Usuario\\AppData\\Local\\Microsoft\\WinGet\\Packages\\PHP.PHP.8.3_...\\cacert.pem"
```

Comprobado: esa ruta no existe. `composer install` falla para cualquiera que clone el
repositorio.

### Tareas

1. Instalar PHP 8.3+ y Composer; confirmar `php -v` y `composer -V`.
2. Eliminar la clave `cafile` del bloque `config` de `composer.json`.
3. Si tu PHP necesita el certificado, configurarlo **fuera del repositorio**:
   `composer config -g cafile "<ruta real>"`.
4. `composer install`, `.env`, `key:generate`, `migrate --seed`, `storage:link`.

### Verificación

```bash
composer install                     # sin errores
php artisan route:list --path=api    # 20 rutas
curl http://127.0.0.1:8000/api/events
```

### Commit

```
fix(deps): eliminar ruta de cafile local de composer.json

La clave config.cafile apuntaba a un certificado bajo C:\Users\Usuario, una
ruta que no existe fuera de la maquina donde se genero. composer install
fallaba en cualquier clon limpio del repositorio.

El certificado, si hace falta, va en la configuracion global de Composer y no
versionado.
```

---

## Fase 4 — Normalizar el formato del backend

> Requiere Fase 1 (`vendor/` con `laravel/pint`, ya en `require-dev` y nunca ejecutado).

### Problema verificado

- `app/Http/Controllers/Api/FavoriteController.php`: **106** retornos de carro sueltos.
- `app/Http/Controllers/Api/ReviewController.php`: **97**.
- `app/Http/Controllers/Api/TicketController.php`: sin problema de `\r`, pero con
  líneas en blanco duplicadas entre cada sentencia — 642 líneas para ~320 reales.

Los CR **están dentro del blob de Git**, no solo en disco:
`git show HEAD:...FavoriteController.php | file -` los reporta.

### Tareas

```bash
./vendor/bin/pint
git add --renormalize .
perl -0777 -ne 'print scalar(()=/\r(?!\n)/g)' app/Http/Controllers/Api/*.php   # debe dar 0
```

Este commit debe contener **solo** formato, para que el diff de las fases siguientes
sea legible.

### Commit

```
style(api): normalizar formato y finales de linea con Pint

FavoriteController y ReviewController contenian 106 y 97 retornos de carro
sueltos, versionados en el repositorio: la regla text=auto de .gitattributes
normaliza CRLF pero no CR aislados. TicketController arrastraba lineas en
blanco duplicadas entre cada sentencia.

Solo cambios de formato.
```

---

## Fase 5 — Aplicar el modelo de roles y endurecer la autenticación

> Requiere Fase 1.

### Problemas verificados

**5.1 · El middleware de roles existe y no lo usa ninguna ruta.**
`CheckRole` está implementado y registrado como alias `role` en
`bootstrap/app.php:19`. `grep` sobre `routes/` no encuentra **ni una** referencia a
`role:`. Las comprobaciones se repiten a mano en cinco controladores.

`routes/api.php:26` expone `POST /events` a cualquier usuario autenticado y
`EventController::store` no verifica el rol — su docblock lo admite: *«Crear evento
(cualquier usuario autenticado)»*. **Un `cliente` puede publicar eventos**, en contra
del `README.md`.

**5.2 · Sin límite de intentos en login ni registro.**
`grep -rn "throttle" routes/ bootstrap/` no devuelve nada. En Laravel 11+ el grupo
`api` no incluye `throttle` por defecto. `POST /login` (`routes/api.php:13`) acepta
intentos ilimitados.

**5.3 · Los tokens no caducan y se acumulan.**
`config/sanctum.php:53` → `'expiration' => null`. `AuthController::login` crea un
token nuevo sin revocar los anteriores.

**5.4 · ~~Código muerto en el arranque.~~ Diagnóstico erróneo, no ejecutar.**
El plan original daba por muerto el callback de `redirectGuestsTo` de
`bootstrap/app.php` porque devuelve `null`. **No lo está.** Devolver `null` significa
«no redirijas nunca», que es justo lo que necesita una API sin vistas: sin ese
callback, Laravel intenta redirigir al invitado a la ruta `login` —inexistente aquí— y
una petición sin sesión responde **500 en vez de 401**. El bloque está en su sitio, hoy
con un comentario que lo explica. Borrarlo, como pedía este plan, sería una regresión.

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

// AuthController::login, antes de crear el token
$user->tokens()->where('name', 'eventosmanta-mobile')->delete();
```

Eliminar el bloque `redirectGuestsTo` de `bootstrap/app.php`.

### ⚠️ Decisión de producto pendiente

Hoy `AuthController::register` fuerza `User::ROLE_CLIENTE` y **no existe forma de
convertirse en organizador desde la app**. Al cerrar `POST /events` por rol, publicar
eventos deja de ser posible para cualquier cuenta creada desde el móvil.

Hay que elegir **una** vía y registrarla en el `README.md`:

- **(a)** Alta de organizadores solo por seeder o administrador — coherente con el
  README actual.
- **(b)** Campo de rol en el formulario de registro.
- **(c)** Endpoint `POST /me/solicitar-organizador` con aprobación.

Sin esta decisión la fase no se puede cerrar.

### Verificación

```bash
php artisan route:list --path=api   # las 4 rutas de eventos con middleware role
# 6 intentos de login fallidos -> el 6º devuelve 429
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
caducidad de 30 dias a los tokens de Sanctum, que eran permanentes y se
acumulaban en cada inicio de sesion sin revocar el anterior.

Se elimina el callback redirectGuestsTo, que devolvia null en ambas ramas.
```

---

## Fase 6 — Paginación y filtros reales

> Requiere Fase 1. Toca ambos lados.

### Problemas verificados

**6.1 · Solo se ven 15 eventos en toda la aplicación.**
`EventController::index` pagina de 15 en 15 (`EventController.php:71`) y devuelve
metadatos de paginación. El móvil llama `apiGet("/events")` sin `?page`
([`events-service.ts:31`](ProyectoMovil/src/services/events-service.ts)) y **nunca**
lee el campo `pagination`. Con 16 o más eventos, del 16 en adelante son invisibles en
inicio, búsqueda, favoritos y panel de organizador.

**6.2 · La ordenación anula el criterio de fecha.**
`EventController.php:68-70`:
```php
->orderByDesc('created_at')   // decide el orden completo
->orderBy('fecha')            // inalcanzable: created_at casi nunca empata
->orderBy('hora_inicio')      // inalcanzable
```
No se muestran los 15 eventos *más próximos*, sino los 15 *creados más recientemente*.
Un evento publicado hace un mes que ocurre mañana no aparece.

**6.3 · Los filtros del servidor no se usan.**
El backend implementa `?q=`, `?categoria=`, `?precio=` y `?fecha=` correctamente, con
`ilike` (`EventController.php:29-65`). El móvil no envía **ninguno**: filtra en
JavaScript en `home-screen.tsx:124` y `search-screen.tsx:73`.

### Tareas

**Backend** — invertir la ordenación a `fecha, hora_inicio` con `created_at` como
desempate; permitir `?per_page` acotado.

**Móvil** — `getEvents(params)` con `q`, `categoria`, `precio`, `fecha`, `page`;
devolver también `pagination`; que inicio y búsqueda envíen sus filtros al servidor y
paginen con `onEndReached`.

> **Sinergia con la Fase 10.1:** `onEndReached` es una prop de `FlatList`. Conviene
> hacer la 10.1 antes, o coordinar ambas.

El `useDebouncedValue` de 300 ms que ya existe pasa a tener sentido real: hoy solo
retrasa un filtrado en memoria.

### Verificación

Sembrar más de 15 eventos y comprobar que aparecen al desplazarse; `?q=jazz` devuelve
resultados que no están en la primera página.

### Commit

```
feat(eventos): paginar y filtrar los eventos en el servidor

La API paginaba de 15 en 15 y devolvia metadatos de paginacion que el cliente
nunca leia, por lo que a partir del evento numero 16 nada era visible en la
aplicacion. La ordenacion agravaba el efecto: orderByDesc(created_at) iba
primero y dejaba inalcanzables los criterios por fecha y hora, de modo que se
mostraban los ultimos eventos creados y no los mas proximos.

Los filtros q, categoria, precio y fecha ya existian en el backend y no se
usaban: el movil descargaba una pagina y filtraba en memoria.
```

---

## Fase 7 — Corregir el contrato de validación de QR

> Requiere Fase 1.

### Problema verificado

`TicketController::respuestaQr` (`TicketController.php:536-568`) no usa el helper
`ApiResponse` y devuelve **`success: true` con HTTP 200 incluso cuando el código no
existe, no pertenece al organizador o la entrada ya fue usada**. El resultado real
viaja en un campo `valid`, fuera del contrato del resto de la API.

Eso obliga al cliente a deducir el motivo leyendo el texto del mensaje
([`organizer-service.ts:114-126`](ProyectoMovil/src/services/organizer-service.ts)):

```ts
if (normalized.includes("utilizada"))    return "used";
if (normalized.includes("no pertenece")) return "forbidden";
```

La lógica del escáner depende de la redacción en español: corregir una tilde rompe la
clasificación en silencio.

Las constantes correctas **ya existen**: `ScanLog::STATUS_VALID`, `STATUS_USED`,
`STATUS_FORBIDDEN` y `STATUS_NOT_FOUND` se usan en `registrarEscaneo`
(`TicketController.php:572`) para persistir el log, pero no se devuelven.

### Tareas

1. Añadir `status` (una de las cuatro constantes) al cuerpo de la respuesta de
   `POST /tickets/validate`, junto a `valid`.
2. En el móvil, leer `status` y **eliminar** `classifyValidationMessage`.
3. Documentar en `API.md` que el endpoint responde 200 con `valid: false` para los
   casos de negocio, y por qué.

Mantener `valid` por compatibilidad: `status` es aditivo, así que el orden de
despliegue entre API y app no importa.

### Commit

```
fix(qr): devolver el estado de validacion como codigo, no como texto

POST /tickets/validate respondia siempre 200 con success:true, incluso para
codigos inexistentes o entradas ya usadas, y el motivo real solo se podia
deducir del mensaje. El movil clasificaba el resultado buscando las subcadenas
"utilizada" y "no pertenece", de forma que reformular un mensaje rompia el
escaner sin previo aviso.

La respuesta incluye ahora el campo status con las constantes de ScanLog, que
ya se usaban para persistir el log de escaneos. Se conserva valid por
compatibilidad.
```

---

## Fase 8 — Endpoints propios del organizador

> Requiere Fases 1 y 5.

### Problemas verificados

**8.1 · El organizador no ve sus eventos pasados.**
[`events-service.ts:79`](ProyectoMovil/src/services/events-service.ts) implementa
`getEventsByOrganizer` reutilizando `getEvents()` y filtrando en el cliente. Pero
`GET /events` filtra `fecha >= hoy` salvo que se envíe `incluir_pasados`
(`EventController.php:63`), y el móvil no lo envía. **No existe nada que ya haya
ocurrido** en el panel, las estadísticas ni los asistentes.

Afecta a: `dashboard-screen.tsx:46`, `organizer-home-screen.tsx:41`,
`organizer-stats-screen.tsx:41`, `profile-screen.tsx:57`.

**8.2 · Las estadísticas disparan una petición por evento.**
`organizer-service.ts` → `getEventsByOrganizer` (1 petición) → `getOrganizerTickets`
→ una llamada a `/events/{id}/attendees` **por cada evento**. Un organizador con 10
eventos genera 11 peticiones para pintar tres cifras.

**8.3 · La zona `/organizer` solo exige sesión, no rol.**
[`app/organizer/_layout.tsx:7`](ProyectoMovil/app/organizer/_layout.tsx) usa
`useRequireAuth()`. El hook `useRequireRole()` existe, está bien escrito y **no se usa
en ningún sitio** (se conservó en la Fase 3 precisamente para esto). Cualquier cliente
con sesión puede navegar a `/organizer/dashboard`.

**8.4 · Los administradores se convierten en clientes.**
[`api-mappers.ts:102`](ProyectoMovil/src/services/api-mappers.ts):
`role: user.role === "organizador" ? "organizador" : "cliente"`. El rol `admin` cae en
el `else`, y el tipo `UserRole` (`src/types/index.ts:1`) no lo contempla.

### Tareas

1. `GET /api/events/mine` — eventos del organizador autenticado, incluidos los
   pasados, paginados.
2. `GET /api/organizer/stats` — eventos activos, entradas vendidas e ingresos
   resueltos con agregados SQL en **una** consulta.
3. Sustituir `getEventsByOrganizer` y `getOrganizerStats` por los nuevos endpoints.
4. Aplicar `useRequireRole("organizador")` en `app/organizer/_layout.tsx`.
5. Añadir `"admin"` a `UserRole` y respetarlo en `mapApiUserToAuthUser`.

### Verificación

Con un organizador que tenga eventos pasados y futuros: el panel muestra ambos, y las
estadísticas se resuelven en **una** petición (verificable con `php artisan pail`).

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
`TicketResource.php:29` anida `new EventResource($this->evento)`, y ese evento se carga
sin `withSum` / `withAvg` / `withCount`. `EventResource` tiene respaldos que lanzan una
consulta cada uno:

- `EventResource.php:19` → `?? $this->entradasVendidas()`
- `EventResource.php:22` → `?? $this->reviews()->avg('calificacion')`
- `EventResource.php:43` → `?? $this->reviews()->count()`

**3 consultas por cada entrada.** Un usuario con 20 entradas provoca más de 60
consultas en una sola petición.

**9.2 · Autorización duplicada literalmente.**
`autorizarGestionEvento()` es idéntico, palabra por palabra, en
`EventController.php:165` e `ImageController.php:60`. Caso de uso exacto de las
Policies de Laravel.

**9.3 · Formateo de horas triplicado.**
La misma lógica `is_string(...) ? substr(...) : ->format('H:i')` está en
`EventResource::formatearHora`, `TicketController::formatearHorario`
(`TicketController.php:612`) y `Event::haFinalizado()`.

### Tareas

1. Cargar los agregados en el `with()` de `TicketController::myTickets` y `::attendees`;
   convertir los respaldos de `EventResource` en `whenLoaded` o nulos explícitos, para
   que un N+1 se note en vez de esconderse.
2. Crear `EventPolicy` con `update`, `delete` y `uploadImage`; sustituir el método
   duplicado por `$this->authorize(...)`.
3. Mover el formateo de horas a accessors de `Event`.

### Verificación

Con `php artisan pail` o Telescope, `GET /tickets/my` con 20 entradas debe pasar de más
de 60 consultas a menos de 5.

### Commit

```
perf(api): eliminar las consultas N+1 al serializar entradas

TicketResource anida EventResource, y el evento se cargaba sin los agregados
de entradas vendidas, media de resenas y numero de resenas. Los respaldos de
EventResource lanzaban entonces tres consultas por cada entrada: mas de
sesenta en una peticion de un usuario con veinte entradas.

Se sustituye ademas autorizarGestionEvento, duplicada palabra por palabra
entre EventController e ImageController, por una EventPolicy, y se unifica en
accessors del modelo el formateo de horas repetido en tres sitios.
```

---

## Fase 10.1 — Virtualizar las listas · **sin dependencias**

### Problema verificado

`grep -rn "FlatList" src components app` → **0 coincidencias**. Todas las listas usan
`<ScrollView>` + `.map()`: sin virtualización, sin `keyExtractor`, sin renderizado
diferido. Con 200 eventos se montan 200 componentes con imágenes remotas de golpe.

Colecciones de longitud no acotada, verificadas una a una:

| Pantalla | Línea | Colección |
|---|---|---|
| `home-screen` | 210, 274 | destacados / listado |
| `search-screen` | 203 | resultados |
| `favorites-screen` | 80 | favoritos |
| `tickets-screen` | 122 | entradas |
| `purchase-history-screen` | 77 | compras |
| `attendees-screen` | 72 | asistentes |
| `dashboard-screen` | 148 | eventos |
| `organizer-home-screen` | 94, 156 | eventos |
| `organizer-stats-screen` | 78 | eventos |

### ⚠️ No es un reemplazo mecánico

La mayoría son un `ScrollView` con cabecera, filtros y lista dentro. **El contenedor
externo pasa a ser el `FlatList`** y todo lo demás a `ListHeaderComponent` /
`ListEmptyComponent`. Anidar un `FlatList` vertical dentro de un `ScrollView` vertical
es un antipatrón que React Native avisa por consola.

Los carruseles horizontales de `home-screen` sí pueden vivir dentro del
`ListHeaderComponent`: distinta orientación, sin conflicto.

**Quedan fuera a propósito:**

- Los `ScrollView` que envuelven formularios (`create-event`, `edit-event`, `settings`,
  `profile-edit`): ahí su uso es correcto.
- `scan-qr-screen:243` — el historial lo limita el backend a 10 elementos.
- `event-reviews-section.tsx:127` — vive dentro del `ScrollView` de `event-detail`;
  virtualizarlo exigiría reestructurar la pantalla de detalle entera, y las reseñas por
  evento son pocas. `.map()` es aquí la respuesta pragmática.

### Recomendación de ejecución

Empezar por **inicio y búsqueda**, validarlas en Expo Go, y solo entonces replicar el
patrón en las 7 restantes. Si el patrón de cabecera no encaja, corregirlo en dos
pantallas es barato; en nueve, no.

### Verificación

`tsc` y `eslint` **no** detectan una regresión visual aquí. Hace falta abrir la app:
con más de 50 eventos sembrados, comprobar desplazamiento fluido, cabecera fija, estado
vacío centrado y que no aparezca el aviso *«VirtualizedLists should never be nested»*.

Y comprobar que la pantalla sigue siendo elegible para el compilador:

```js
// auditar-compilador.js — ejecutar desde ProyectoMovil/
const babel = require("@babel/core");
const { execSync } = require("child_process");
// El patron busca `getStyles(` a secas, no `const styles = getStyles(`:
// los archivos ya memoizados a mano no contienen la segunda forma y quedarian
// fuera del recuento, que es justo donde hay riesgo.
const archivos = execSync('grep -rl "getStyles(" src components',
  { encoding: "utf8" }).trim().split("\n");
const bailouts = []; let ok = 0;
for (const archivo of archivos) {
  const eventos = [];
  try {
    const out = babel.transformFileSync(archivo, {
      plugins: [["babel-plugin-react-compiler",
        { logger: { logEvent: (_f, e) => eventos.push(e) } }]],
      parserOpts: { plugins: ["jsx", "typescript"] }, configFile: false, babelrc: false,
    });
    const fallos = eventos.filter((e) => e.kind === "CompileError" || e.kind === "CompileSkip");
    if (fallos.length) bailouts.push([archivo, fallos.map((f) =>
      f.detail?.reason ?? f.detail?.description ?? f.kind).join("; ")]);
    else if (/_c\(/.test(out.code)) ok++;
    else bailouts.push([archivo, "sin cache generada"]);
  } catch (e) { bailouts.push([archivo, "excepcion: " + String(e.message).slice(0, 80)]); }
}
console.log(`Analizados: ${archivos.length} | Memoizados: ${ok} | Sin memoizar: ${bailouts.length}`);
for (const [a, r] of bailouts) console.log(`  - ${a}\n      ${r}`);
```

Referencia actual sobre `bd53189`: **`Analizados: 37 | Memoizados: 32 | Sin memoizar: 5`**.

Los 5 esperados son `toast-context`, `scan-qr-screen`, `event-datetime-field`,
`event-location-picker` y `event-map-preview`: todos memoizan a mano y están
documentados en *Reglas del proyecto*. **Si la cifra sube de 5, la migración ha
desactivado el compilador en alguna pantalla.**

### Commit

```
perf(movil): virtualizar las listas de eventos y entradas

Ninguna pantalla usaba FlatList: las nueve listas de longitud variable se
renderizaban con ScrollView y map, montando todos los elementos y sus imagenes
remotas a la vez.

El contenedor externo pasa a ser el FlatList y la cabecera, los filtros y el
estado vacio se mueven a ListHeaderComponent y ListEmptyComponent, para no
anidar listas virtualizadas dentro de un ScrollView de la misma orientacion.
Los carruseles horizontales de inicio se conservan en la cabecera, donde no
hay conflicto de orientacion.
```

---

## Fase 10.3 — Favoritos sin ida y vuelta extra · **sin dependencias**

### Problema verificado

[`favorites-service.ts:30`](ProyectoMovil/src/services/favorites-service.ts):

```ts
export async function toggleFavorite(eventId: string): Promise<boolean> {
  const currentlyFavorite = await isFavorite(eventId);   // GET /favorites completo
  if (currentlyFavorite) { await apiDelete(...); return false; }
  await apiPost(...); return true;
}
```

`isFavorite` hace un `GET /favorites` que devuelve el payload completo de cada evento
favorito, **con sus agregados**, solo para saber si un id está en la lista. Dos viajes
de red por cada pulsación en el corazón, y el estado ya está en memoria en
`favoriteIds`.

### Tareas

`toggleFavorite(eventId, isCurrentlyFavorite)` recibiendo el estado por parámetro;
eliminar la consulta previa. Call sites: `home-screen.tsx:104`,
`event-detail-screen.tsx:116`.

Alternativa mejor si se toca el backend: un `POST /favorites/toggle` idempotente.

### Commit

```
perf(movil): evitar la consulta previa al alternar un favorito

toggleFavorite pedia la lista completa de favoritos, con los agregados de cada
evento, solo para averiguar si un identificador estaba en ella: un estado que
la pantalla ya tenia en memoria. Cada pulsacion en el corazon costaba dos
viajes de red.
```

---

## Fase 11 — Unificar las reglas de validación

Comparación verificada entre `src/utils/*-validation.ts` y `app/Http/Requests/*.php`:

| Campo | Móvil | API | Efecto |
|---|---|---|---|
| Título de evento | máx 100 | máx 200 | el cliente rechaza títulos válidos |
| Descripción | máx 500 | sin máximo | ídem |
| Nombre de usuario | máx 80 | máx 100 | ídem |
| Precio | máx 9999 | `decimal(8,2)` → 999999,99 | ídem |
| Comentario de reseña | **obligatorio**, mín 5, máx 400 | **opcional**, máx 1000 | no se puede valorar solo con estrellas |
| Categoría «Otro» | rechazada (`event-form-validation.ts:70`) | aceptada | aparece en el selector y no se puede usar |

**Criterio:** la API es la fuente de verdad. El móvil valida para dar respuesta
inmediata, nunca con límites más estrictos que el servidor.

### Además

- **`category: EventCategory | string`** (`src/types/index.ts:20`) colapsa a `string`:
  el enum no valida nada y transmite una falsa sensación de seguridad. El backend
  acepta cualquier cadena (`'categoria' => [$required, 'string', 'max:80']`), así que
  o se tipa como `string` a secas, o se restringe también en el servidor.
- **Valores inventados:** `api-mappers.ts:111` y `:140` recurren a `"19:00 - 23:00"`
  si falta el horario — muestra una hora falsa en lugar de indicar que no hay.
  `buy-ticket-screen.tsx:35` usa `?? "1"`: sin parámetro, intenta comprar el evento 1.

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

> Requiere Fases 1, 5 y 9.

### Estado verificado

Backend: únicamente los dos `ExampleTest` de fábrica.
Móvil: sin Jest, sin `@testing-library/react-native`, sin ningún `.test.ts`.

### Prioridad

Cubrir primero **lo que ya está bien resuelto**, que es lo que más cuesta recuperar si
una refactorización lo rompe. El bloqueo pesimista de la compra
(`TicketController.php:75-141`) y la doble verificación del escaneo
(`TicketController.php:401-433`) son las dos piezas de mayor valor del proyecto.

| # | Prueba | Cubre |
|---|---|---|
| 1 | Compra concurrente no supera la capacidad | `lockForUpdate` |
| 2 | Un QR ya escaneado no se revalida | transacción del escaneo |
| 3 | Reseñar sin entrada → 422 | regla de negocio |
| 4 | Reseñar un evento no finalizado → 422 | regla de negocio |
| 5 | Editar un evento ajeno → 403 | `EventPolicy` (Fase 9) |
| 6 | Un cliente no puede crear eventos → 403 | `CheckRole` (Fase 5) |
| 7 | Sexto intento de login → 429 | throttle (Fase 5) |

En el móvil, empezar por `matchesDateFilter` y `event-form-validation.ts`: lógica pura,
sin dependencias de React. `matchesDateFilter` ya acepta la fecha de referencia por
parámetro precisamente para esto.

### Commit

```
test(api): cubrir las reglas de negocio de compra y validacion de entradas

El proyecto solo conservaba los ExampleTest de la instalacion de Laravel. Se
cubren primero las dos piezas mas delicadas y ya correctas, para poder
refactorizar sin arriesgarlas: el bloqueo pesimista que impide la sobreventa y
la doble verificacion que impide revalidar un QR ya escaneado.
```

---

## Fase 13 — Documentación y empaquetado

### Puntos verificados

- **`README.md`** marca ✅ en «Eventos CRUD (organizador)» y en las estadísticas, pero
  el organizador no ve sus eventos pasados (Fase 8). Actualizar al cerrar esa fase.
- **`README.md`** apunta a `AntonioMedranda10/EventosManta`; el remoto real es
  `Yeiker-Lopez/proyecto-movil-2`.
- **`API.md`** (562 líneas) está bien redactado, pero documenta `/tickets/validate` sin
  advertir que responde `success: true` para códigos inválidos (Fase 7).
- **`ProyectoMovil/package.json:2`** → `"name": "mi-app"`.
- **`app.json:6`** → el icono es `./assets/images/eventosss.jpg`. Los iconos de
  aplicación deben ser **PNG** cuadrados de 1024×1024; un JPG puede fallar en el build
  de producción.
- **`app.json`** → `android.usesCleartextTraffic: true`, necesario para HTTP en
  desarrollo y que debe retirarse antes de publicar.
- **`config/cors.php`** → `allowed_origins => ['*']`, sin variante para producción.
- **`scripts/`** en la raíz está vacío.

### Commit

```
docs: actualizar la documentacion y los metadatos de la aplicacion

El README marcaba como completas funcionalidades que estaban a medias, apuntaba
a un repositorio distinto del remoto real, y API.md no advertia que la
validacion de QR responde 200 con success:true para codigos invalidos.

Se renombra el paquete movil, que seguia llamandose mi-app, y se sustituye el
icono JPG por un PNG cuadrado, formato que exigen las compilaciones de
produccion.
```

---

# Fase 14 — Migrar `SafeAreaView` *(hallazgo nuevo, no estaba en el plan original)*

### Problema verificado

`SafeAreaView` de `react-native` está **deprecado**. **14 archivos** lo importan de
ahí, mientras que **9** ya usan el correcto, de `react-native-safe-area-context` — que
además es dependencia declarada del proyecto. Convivencia de dos APIs para lo mismo.

Archivos afectados:

```
src/screens/auth/login-screen.tsx           src/screens/client/purchase-history-screen.tsx
src/screens/auth/register-screen.tsx        src/screens/client/reviews-screen.tsx
src/screens/client/buy-ticket-screen.tsx    src/screens/client/search-screen.tsx
src/screens/client/event-detail-screen.tsx  src/screens/client/settings-screen.tsx
src/screens/client/home-screen.tsx          src/screens/client/tickets-screen.tsx
src/screens/client/notifications-screen.tsx src/screens/organizer/organizer-profile-screen.tsx
src/screens/client/profile-edit-screen.tsx  src/screens/client/profile-screen.tsx
```

No es un `sed`: el de `safe-area-context` acepta la prop `edges`, y varias pantallas
tendrán que declararla para no duplicar el margen superior. Conviene hacerlo **después**
de la Fase 10.1, que ya reestructura la mayoría de esas pantallas.

### Commit

```
refactor(movil): migrar SafeAreaView a react-native-safe-area-context

El SafeAreaView de react-native esta deprecado y catorce pantallas seguian
importandolo de ahi, mientras otras nueve ya usaban el de
react-native-safe-area-context, que es dependencia declarada del proyecto.
```

---

## Anexo — Lo que este plan no afirma

Por transparencia, estos puntos **no** se han comprobado ejecutando código:

- **Ningún hallazgo de backend se ejecutó.** Sin PHP ni Composer instalados, todo el
  análisis de la API proviene de lectura de código con números de línea verificados por
  `grep -n`. El conteo real de consultas N+1 y la eficacia de los bloqueos bajo
  concurrencia deben confirmarse con `php artisan pail` y las pruebas de la Fase 12.
- **La aplicación nunca se abrió.** No se ejecutó Expo Go ni un emulador en ningún
  momento. Los cambios ya integrados pasan `tsc` y `eslint` y no dejan referencias
  rotas, pero **ninguno se ha visto funcionando**. Las pantallas tocadas en las fases
  2, 3 y 10.2 merecen una pasada visual: inicio, búsqueda, publicar evento, editar
  evento, entradas, favoritos e historial de compras.
- **El impacto de rendimiento del móvil no está medido.** Que no hubiera `FlatList` y
  que 8 archivos quedaran fuera del compilador son hechos verificados; que eso produzca
  tirones perceptibles es una inferencia razonable, no una medición. Conviene tomar una
  referencia con el profiler de React DevTools antes de la Fase 10.1.
- **La base de datos nunca se levantó.** No se comprobó el estado de las migraciones ni
  de los seeders contra un PostgreSQL real.
