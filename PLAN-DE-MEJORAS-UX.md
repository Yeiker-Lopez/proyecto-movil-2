# Plan de mejoras de uso — EventosManta

**Estado:** propuesta · **Fecha:** 7 de agosto de 2026
**Alcance:** experiencia de uso e interfaz. El negocio está en
[`PLAN-DE-PRODUCTO.md`](PLAN-DE-PRODUCTO.md); la deuda técnica, en
[`PLAN-DE-ACCION.md`](PLAN-DE-ACCION.md).

Todo lo de aquí busca lo mismo: **que la app se entienda sola, responda rápido y dé ganas de
volver.**

---

## 1. Sistema visual

### 1.1 La paleta que propones

| Nombre | Hex | Uso previsto |
|---|---|---|
| Blanco Hueso | `#F8F9FA` | Fondo principal |
| Celeste Marino | `#4A90E2` | Primario: navegación, botones, interactivos |
| Coral Suave | `#FF6B6B` | Acento: notificaciones, precios, descuentos |
| Gris Pizarra | `#555555` | Texto principal |
| Gris Claro | `#E0E0E0` | Bordes y divisores |

La dirección es buena: **azul para confiar, coral para desear**. Es exactamente el reparto
correcto — el azul guía la acción, el coral marca lo apetecible (precio, oferta, novedad).

**Advertencia de alcance:** el tema actual es cálido terracota
([`constants/theme.ts`](ProyectoMovil/constants/theme.ts): fondo `#f7ede6`, acento `#c85c33`,
textos marrones). Cambiar a esta paleta **no es ajustar cinco valores**: es sustituir el
sistema entero, en modo claro y oscuro, y revisar las 36 pantallas. Es asumible, pero hay que
planificarlo como rediseño.

### 1.2 Auditoría de contraste — dos problemas reales

Calculé los ratios WCAG de tu paleta. Tres combinaciones son excelentes y **dos no se pueden
usar tal cual**:

| Combinación | Ratio | AA texto normal (4.5) | Veredicto |
|---|---|---|---|
| Gris Pizarra `#555555` sobre Blanco Hueso | **7.07 : 1** | ✅ Pasa incluso AAA | Excelente |
| Celeste `#4A90E2` sobre Blanco Hueso | **3.12 : 1** | ❌ Falla | Solo títulos grandes e iconos |
| **Blanco sobre Celeste `#4A90E2`** | **3.29 : 1** | ❌ **Falla** | ⚠️ Es el texto de tus botones |
| Coral `#FF6B6B` sobre Blanco Hueso | **2.63 : 1** | ❌ Falla | No sirve para precios pequeños |
| **Blanco sobre Coral `#FF6B6B`** | **2.78 : 1** | ❌ **Falla claramente** | ⚠️ Etiquetas ilegibles |
| Gris Claro `#E0E0E0` sobre fondo | 1.25 : 1 | — | Bien para divisores, **no para bordes de campo** |

**Qué significa en la práctica:** un botón azul con «Comprar» en blanco, o una etiqueta coral
con «−20 %» en blanco, se leen mal a pleno sol — y en Manta la gente usa el móvil en la calle
y en la playa. Es un problema de uso real, no un tecnicismo.

**La solución no es cambiar tu paleta, es completarla.** Se conservan tus cinco colores como
identidad y se añaden variantes oscuras para las superficies que llevan texto:

| Token nuevo | Hex | Blanco encima | Sobre fondo | Para qué |
|---|---|---|---|---|
| Azul fuerte | `#2B6CB0` | **5.42 : 1** ✅ | **5.14 : 1** ✅ | Botones con texto, enlaces, texto azul |
| Coral fuerte | `#C53030` | **5.47 : 1** ✅ | **5.19 : 1** ✅ | Precios, etiquetas, errores |
| Borde fuerte | `#909090` | — | 3.0 : 1 ✅ | Bordes de campos y controles |

Regla sencilla: **el color claro decora, el oscuro comunica.** `#4A90E2` para fondos amplios,
iconos grandes y estados activos; `#2B6CB0` en cuanto haya texto encima o el texto sea el
color.

### 1.3 Modo oscuro — falta en tu propuesta

La app **ya tiene modo oscuro** ([`theme-context.tsx`](ProyectoMovil/src/context/theme-context.tsx))
y tu paleta solo cubre el claro. Sin equivalentes, el modo oscuro se rompe. Propuesta
verificada en contraste:

| Token | Claro | Oscuro | Ratio en oscuro |
|---|---|---|---|
| `background` | `#F8F9FA` | `#121417` | — |
| `surface` | `#FFFFFF` | `#1C1F24` | — |
| `text` | `#555555` | `#E8EAED` | 14.1 : 1 ✅ |
| `secondaryText` | `#6E7680` | `#A0A6AD` | 7.2 : 1 ✅ |
| `primary` (azul) | `#4A90E2` | `#7FB3F0` | **8.44 : 1** ✅ |
| `primaryStrong` | `#2B6CB0` | `#4A90E2` | 5.9 : 1 ✅ |
| `accent` (coral) | `#FF6B6B` | `#FF8A8A` | **8.13 : 1** ✅ |
| `accentStrong` | `#C53030` | `#FF6B6B` | 6.4 : 1 ✅ |
| `border` | `#E0E0E0` | `#2E3238` | — |
| `borderStrong` | `#909090` | `#4A5058` | — |

> En oscuro los papeles se invierten: el color *claro* pasa a ser el legible. Por eso
> `primary` en oscuro es el azul claro y `primaryStrong` es tu `#4A90E2`.

### 1.4 Una trampa de nombres que hay que resolver antes

En el código actual, el token **`primary` no significa «color primario»: significa «color de
los títulos»**. Se usa así en decenas de sitios:

```ts
sectionTitle: { color: colors.primary }   // es texto, no un botón
```

Si introduces `primary = #4A90E2` sin más, **todos los títulos de la app se vuelven azules
ilegibles** (3.12 : 1). Es el fallo más probable de esta migración.

Renombrado propuesto:

| Hoy | Pasa a | Motivo |
|---|---|---|
| `primary` | `heading` | Es color de titulares |
| `accent` | se divide en `primary` y `accent` | Hoy un solo token hace de CTA **y** de precio; tu paleta los separa |
| — | `primaryStrong`, `accentStrong`, `borderStrong` | Variantes accesibles |

### 1.5 Cómo migrar sin romper nada

1. Añadir los tokens nuevos **sin borrar los viejos**; ambos conviven.
2. Renombrar `primary` → `heading` en todo el proyecto (cambio mecánico, lo verifica `tsc`).
3. Aplicar la paleta nueva **primero en inicio y detalle de evento**, y mirarlas en el móvil.
4. Extender al resto por bloques: cliente → organizador → auth.
5. Retirar los tokens viejos.
6. Tras cada bloque, ejecutar la auditoría del compilador de React (referencia:
   `Sin memoizar: 5`).

**Esfuerzo estimado: 2 semanas** incluyendo revisión visual pantalla por pantalla.

---

## 2. Mejoras transversales

Lo que afecta a todas las pantallas a la vez. **Aquí está el mayor retorno por hora.**

### 2.1 Estados de carga: esqueletos en vez de ruedas

Hoy toda espera muestra un `LoadingState` con texto. Un **esqueleto** con la forma del
contenido que va a llegar se percibe entre un 20 % y un 30 % más rápido, aunque tarde lo mismo.

| # | Mejora | Impacto | Esfuerzo |
|---|---|---|---|
| T1 | Esqueletos en inicio, búsqueda, entradas y detalle | 🔴 Alto | 3 d |
| T2 | Imágenes con desvanecido y color de fondo mientras cargan | 🔴 Alto | 1 d |
| T3 | Mantener el contenido anterior al refrescar, en vez de vaciar | 🟡 Alto | 1 d |

### 2.2 Estados vacíos que enseñan

Ya existe `EmptyState`, bien. El salto está en que **cada vacío proponga la salida**: sin
favoritos → «Explora eventos»; búsqueda sin resultados → «Quita el filtro de fecha» con el
botón que lo quita; sin entradas → «Busca tu primer evento».

| # | Mejora | Impacto | Esfuerzo |
|---|---|---|---|
| T4 | Vacíos con ilustración y acción concreta | 🟡 Alto | 2 d |
| T5 | Sin resultados: sugerir qué filtro relajar | 🟡 Alto | 2 d |

### 2.3 Errores y conexión

| # | Mejora | Impacto | Esfuerzo |
|---|---|---|---|
| T6 | **Aviso persistente de «sin conexión»** con reintento automático | 🔴 Alto | 2 d |
| T7 | Reintento con espera creciente en vez de fallo seco | 🟡 Alto | 1 d |
| T8 | Mensajes de error en lenguaje humano, nunca códigos | 🔴 Alto | 2 d |
| T9 | Que un error no bloquee la pantalla entera si solo falló una parte | 🟡 Medio | 2 d |

### 2.4 Respuesta a la acción

| # | Mejora | Impacto | Esfuerzo |
|---|---|---|---|
| T10 | **Actualización optimista en favoritos**: el corazón cambia al instante | 🔴 Alto | 1 d |
| T11 | Vibración sutil al comprar, al validar QR y al marcar favorito | 🟡 Alto | 1 d |
| T12 | Botones con estado de carga propio y bloqueo de doble pulsación | 🔴 Alto | 1 d |
| T13 | **Deshacer** en acciones destructivas, en vez de diálogo de confirmación | 🟡 Alto | 2 d |
| T14 | Transiciones compartidas entre tarjeta y detalle | 🟢 Medio | 3 d |

> **T10 es de las más rentables.** Hoy marcar favorito hace *dos* viajes de red antes de
> reaccionar (Fase 10.3 del plan técnico). Con actualización optimista el corazón responde en
> el mismo fotograma y la red se resuelve detrás.

### 2.5 Formularios

| # | Mejora | Impacto | Esfuerzo |
|---|---|---|---|
| T15 | Validar al salir del campo, no solo al enviar | 🔴 Alto | 2 d |
| T16 | Teclado adecuado por campo (correo, número, teléfono) | 🔴 Alto | 1 d |
| T17 | «Siguiente» en el teclado que salte al campo correcto | 🟡 Alto | 1 d |
| T18 | Que el teclado no tape el campo activo | 🔴 Alto | 2 d |
| T19 | **Conservar el formulario si la app se cierra** | 🟡 Alto | 2 d |
| T20 | Contador de caracteres donde haya límite | 🟢 Medio | 1 d |
| T21 | Avisar antes de descartar cambios sin guardar | 🟡 Alto | 1 d |

### 2.6 Navegación

| # | Mejora | Impacto | Esfuerzo |
|---|---|---|---|
| T22 | **Volver siempre a un sitio previsible** desde cualquier pantalla | 🔴 Alto | 2 d |
| T23 | Gesto de deslizar para volver en toda la app | 🟡 Alto | 1 d |
| T24 | Doble toque en la pestaña activa = subir al principio | 🟢 Medio | 1 d |
| T25 | Recordar la posición del scroll al volver | 🟡 Alto | 2 d |
| T26 | **Migrar `SafeAreaView`** (14 pantallas con la API obsoleta) | 🟡 Alto | 1 d |

---

## 3. Pantalla por pantalla

### 3.1 Inicio

| # | Mejora | Impacto | Esfuerzo |
|---|---|---|---|
| I1 | **Scroll infinito**: hoy solo se ven 15 eventos de 61 | 🔴 Crítico | 3 h |
| I2 | **Ordenar por fecha próxima**, no por creación | 🔴 Crítico | 1 h |
| I3 | Saludo por franja horaria: «Buenos días / Buenas noches» | 🟢 Bajo | 1 h |
| I4 | Sección «Esta semana en Manta» con cuenta atrás | 🟡 Alto | 2 d |
| I5 | «Continúa donde lo dejaste»: últimos eventos vistos | 🟡 Alto | 2 d |
| I6 | Indicador de página en el carrusel de destacados | 🟢 Medio | 1 d |
| I7 | Buscador que lleve a Búsqueda con el texto ya puesto | 🟡 Alto | 1 d |
| I8 | Chip de ciudad para preparar la expansión | 🟢 Medio | 2 d |

### 3.2 Búsqueda

| # | Mejora | Impacto | Esfuerzo |
|---|---|---|---|
| B1 | **Filtrar en el servidor** (la API ya lo soporta, el móvil no lo usa) | 🔴 Crítico | 2 h |
| B2 | **Búsquedas recientes** y sugerencias al enfocar | 🔴 Alto | 2 d |
| B3 | Ignorar tildes y erratas: «musica» debe encontrar «Música» | 🔴 Alto | 3 d |
| B4 | Contador de filtros activos en el botón | 🟡 Alto | 1 d |
| B5 | «Limpiar todo» siempre visible con filtros puestos | 🟡 Alto | 1 h |
| B6 | Rango de precio con deslizador | 🟡 Medio | 2 d |
| B7 | Selector de rango de fechas, no solo Hoy/Semana/Mes | 🟡 Alto | 2 d |
| B8 | **Guardar una búsqueda y avisar de novedades** | 🟡 Alto | 3 d |
| B9 | Alternar lista / mapa | 🟡 Alto | 1 sem |
| B10 | Botón de voz para buscar | 🟢 Medio | 2 d |

### 3.3 Detalle de evento

La pantalla que decide la compra. **Merece la mayor inversión.**

| # | Mejora | Impacto | Esfuerzo |
|---|---|---|---|
| D1 | **Galería de imágenes** deslizable a pantalla completa | 🔴 Alto | 2 d |
| D2 | **Barra fija inferior con precio y «Comprar»** siempre visible | 🔴 Crítico | 1 d |
| D3 | Escasez honesta: «Quedan 12 entradas» solo si es cierto | 🔴 Alto | 1 d |
| D4 | **Compartir con enlace profundo** e imagen de vista previa | 🔴 Alto | 3 d |
| D5 | Añadir al calendario del teléfono | 🟡 Alto | 1 d |
| D6 | Mapa con «Cómo llegar» y distancia desde tu ubicación | 🟡 Alto | 2 d |
| D7 | Perfil del organizador con sus otros eventos | 🟡 Alto | 2 d |
| D8 | Descripción plegable con «Ver más» | 🟢 Medio | 2 h |
| D9 | Reseñas con resumen visual por estrellas | 🟡 Medio | 2 d |
| D10 | «Eventos parecidos» al final | 🟡 Alto | 2 d |
| D11 | Estado claro si el evento ya pasó o está agotado | 🔴 Alto | 1 d |
| D12 | Avisarme si se agota / si baja de precio | 🟢 Medio | 3 d |

### 3.4 Compra

Cada paso extra aquí cuesta ventas.

| # | Mejora | Impacto | Esfuerzo |
|---|---|---|---|
| C1 | **Quitar el valor inventado**: sin parámetro, hoy intenta comprar el evento 1 | 🔴 Crítico | 30 min |
| C2 | Selector de cantidad con precio total en vivo | 🔴 Alto | 1 d |
| C3 | **Resumen antes de confirmar**: qué, cuándo, cuánto | 🔴 Alto | 1 d |
| C4 | Temporizador visible de reserva del cupo | 🟡 Alto | 2 d |
| C5 | Confirmación celebratoria con animación (ya existe el modal) | 🟡 Alto | 1 d |
| C6 | «Añadir al Wallet» tras comprar | 🟢 Medio | 2 d |
| C7 | Bloquear doble compra por doble pulsación | 🔴 Alto | 2 h |
| C8 | Explicar el desglose de comisiones sin letra pequeña | 🟡 Alto | 1 d |

### 3.5 Mis entradas

| # | Mejora | Impacto | Esfuerzo |
|---|---|---|---|
| E1 | **QR a pantalla completa con brillo al máximo automático** | 🔴 Crítico | 1 d |
| E2 | **Funcionar sin conexión**: la entrada debe verse sin datos | 🔴 Crítico | 3 d |
| E3 | Separar «Próximas» / «Pasadas» en pestañas | 🔴 Alto | 1 d |
| E4 | Cuenta atrás en la entrada del evento más cercano | 🟡 Alto | 1 d |
| E5 | Estado visible: válida, usada, cancelada | 🔴 Alto | 1 d |
| E6 | Transferir entrada a otra persona | 🟡 Alto | 1 sem |
| E7 | Descargar como PDF | 🟢 Medio | 2 d |

> **E1 y E2 son las más críticas de toda la app.** Si en la puerta del evento el QR no se ve
> por el brillo bajo, o no carga por falta de cobertura, el usuario no entra. Ese fallo se
> recuerda para siempre.

### 3.6 Favoritos y perfil

| # | Mejora | Impacto | Esfuerzo |
|---|---|---|---|
| F1 | Avisar cuando un favorito está por empezar | 🟡 Alto | 2 d |
| F2 | Quitar de favoritos deslizando | 🟢 Medio | 1 d |
| F3 | Marcar los favoritos ya pasados | 🟡 Medio | 1 d |
| P1 | Perfil con foto y resumen: asistidos, favoritos, reseñas | 🟡 Alto | 2 d |
| P2 | Ajustes de notificaciones por tipo | 🟡 Alto | 2 d |
| P3 | Elegir tema claro / oscuro / automático | 🟢 Medio | 1 d |
| P4 | **Borrar cuenta desde la app** (lo exigen las tiendas) | 🔴 Legal | 2 d |

### 3.7 Organizador

| # | Mejora | Impacto | Esfuerzo |
|---|---|---|---|
| O1 | **Ver sus eventos pasados** (hoy imposible) | 🔴 Crítico | 3 h |
| O2 | **Restringir la zona por rol**: hoy cualquier cliente entra | 🔴 Crítico | 1 h |
| O3 | Crear evento por pasos con progreso y borrador | 🔴 Alto | 1 sem |
| O4 | Vista previa antes de publicar | 🟡 Alto | 2 d |
| O5 | Duplicar evento anterior | 🟡 Alto | 1 d |
| O6 | Panel con ventas del día y comparativa | 🟡 Alto | 3 d |
| O7 | **Escáner: respuesta grande, con color y sonido** | 🔴 Crítico | 2 d |
| O8 | Escáner en modo continuo, sin confirmar cada QR | 🔴 Alto | 2 d |
| O9 | Contador de aforo en vivo mientras escanea | 🟡 Alto | 2 d |
| O10 | Buscar asistente por nombre o cédula | 🟡 Alto | 2 d |
| O11 | Validación manual si el QR está dañado | 🟡 Alto | 2 d |

> **O7 merece detalle.** Quien escanea está de pie, con prisa y con cola detrás. Necesita
> saber **sin leer** si la entrada es válida: pantalla verde entera + sonido corto para válida,
> roja + vibración larga para inválida, y el motivo en tipografía grande. Hoy el resultado se
> deduce leyendo un mensaje — y encima el móvil clasifica ese mensaje buscando la palabra
> «utilizada» (Fase 7 del plan técnico).

### 3.8 Acceso

| # | Mejora | Impacto | Esfuerzo |
|---|---|---|---|
| A1 | **Explorar sin cuenta**; pedir sesión solo al comprar o publicar | 🔴 Crítico | 3 d |
| A2 | Explicar *por qué* se pide la sesión en ese momento | 🔴 Alto | 1 d |
| A3 | Volver a lo que estaba haciendo tras iniciar sesión | 🔴 Alto | 2 d |
| A4 | Ver/ocultar contraseña y medidor de robustez | 🟡 Alto | 1 d |
| A5 | Entrar con Google y Apple | 🟡 Alto | 1 sem |
| A6 | Biometría para volver a entrar | 🟡 Alto | 2 d |
| A7 | Recuperar contraseña (hoy no existe) | 🔴 Crítico | 3 d |
| A8 | Registro por pasos, no un muro de campos | 🔴 Alto | 3 d |

---

## 4. Primera impresión

Los primeros 30 segundos deciden si la app se desinstala.

| # | Mejora | Impacto | Esfuerzo |
|---|---|---|---|
| N1 | **3 pantallas de bienvenida**, saltables, sin pedir nada | 🔴 Alto | 2 d |
| N2 | Elegir intereses al empezar → inicio ya personalizado | 🔴 Alto | 2 d |
| N3 | Pedir permisos **cuando se entienden**, no al abrir | 🔴 Alto | 2 d |
| N4 | Pantalla de carga con la marca, sin parpadeos | 🟡 Alto | 1 d |
| N5 | Ayudas contextuales la primera vez en cada pantalla | 🟢 Medio | 3 d |
| N6 | Icono en PNG cuadrado 1024×1024 (hoy es un WebP de 600×580) | 🔴 Alto | 1 h |

> **N3 importa más de lo que parece.** Pedir ubicación y notificaciones nada más abrir
> provoca rechazo en la mayoría, y **el rechazo no se puede volver a pedir**. Se pide la
> ubicación cuando pulsa «Cerca de mí», y las notificaciones cuando marca su primer favorito.

---

## 5. Pulido

| # | Mejora | Impacto | Esfuerzo |
|---|---|---|---|
| M1 | Escala tipográfica y de espaciado consistentes (4/8/16/24) | 🟡 Alto | 3 d |
| M2 | Sombras y radios unificados | 🟢 Medio | 2 d |
| M3 | Zonas táctiles de 44×44 mínimo | 🔴 Alto | 2 d |
| M4 | Animar entradas de lista de forma escalonada | 🟢 Medio | 2 d |
| M5 | Pull-to-refresh con animación propia | 🟢 Bajo | 1 d |
| M6 | Sin saltos de maquetación al cargar | 🟡 Alto | 2 d |
| M7 | Fechas en lenguaje natural: «Mañana», «Este sábado» | 🟡 Alto | 1 d |
| M8 | Un solo estilo de mayúsculas en botones y títulos | 🟢 Medio | 1 d |

---

## 6. Accesibilidad

No es opcional y además mejora la app para todos.

| # | Mejora | Impacto | Esfuerzo |
|---|---|---|---|
| X1 | Etiquetas para lector de pantalla en iconos y botones | 🔴 Alto | 3 d |
| X2 | **Respetar el tamaño de fuente del sistema** | 🔴 Alto | 3 d |
| X3 | Contraste AA en toda la interfaz (ver §1.2) | 🔴 Alto | 2 d |
| X4 | Nunca comunicar solo con color: añadir icono o texto | 🔴 Alto | 2 d |
| X5 | Respetar «reducir movimiento» del sistema | 🟡 Medio | 1 d |
| X6 | Orden de foco lógico en formularios | 🟡 Alto | 2 d |
| X7 | Marcar eventos con acceso para silla de ruedas | 🟢 Medio | 1 d |

> **X4 aplica directo a tu paleta:** si el precio en coral es lo único que distingue «gratis»
> de «de pago», quien no distingue rojo de gris no lo percibe. Añadir la palabra «Gratis»
> resuelve.

---

## 7. Velocidad percibida

| # | Mejora | Impacto | Esfuerzo |
|---|---|---|---|
| V1 | **Virtualizar las 9 listas** — *2 de 9 hechas* | 🔴 Alto | 3 h |
| V2 | Miniaturas servidas por CDN, no la imagen completa | 🔴 Alto | 1 sem |
| V3 | Precargar el detalle al ver la tarjeta | 🟡 Alto | 2 d |
| V4 | Caché local: abrir con lo último visto, refrescar detrás | 🔴 Alto | 3 d |
| V5 | Quitar el retardo de 300 ms del buscador cuando ya hay datos | 🟢 Medio | 1 h |
| V6 | Arranque por debajo de 2 s | 🟡 Alto | 3 d |

---

## 8. Por dónde empezar

### Semana 1-2 · Lo que ya está roto

`I1` `I2` `B1` scroll infinito, orden por fecha y filtros al servidor ·
`C1` quitar el evento 1 por defecto · `O1` `O2` organizador · `N6` icono ·
`T26` SafeAreaView

**Casi todo está cuantificado en horas en el plan técnico. Es el mejor retorno del proyecto.**

### Semana 3-4 · Lo que se nota al instante

`T1` esqueletos · `T10` favoritos optimistas · `T12` botones con estado ·
`E1` `E2` QR brillante y sin conexión · `D2` barra fija de compra · `T8` errores humanos

### Semana 5-6 · El sistema visual

Toda la sección §1: tokens, renombrado, migración por bloques.

### Semana 7-8 · Atracción

`N1` `N2` `N3` bienvenida e intereses · `D4` compartir con enlace ·
`B2` búsquedas recientes · `A1` `A7` explorar sin cuenta y recuperar contraseña

### Semana 9-12 · Profundidad

Mapa · reseñas mejoradas · escáner continuo · transferir entrada · accesibilidad completa

---

## 9. Lo que este plan no afirma

- **Ninguna mejora se ha probado con usuarios.** Están ordenadas por criterio de diseño y por
  lo observado en el código, no por evidencia de campo. Cinco sesiones de observación con
  usuarios reales reordenarían esta lista, y probablemente para mejor.
- **Los ratios de contraste sí están calculados**, no estimados: fórmula WCAG 2.1 sobre los
  hex exactos. Lo que no está verificado es cómo se ven en pantalla física a pleno sol.
- **Las estimaciones de esfuerzo son órdenes de magnitud** sobre el código actual, sin contar
  diseño gráfico ni control de calidad.
- **La app nunca se ha abierto en un dispositivo** durante la elaboración de este plan. Las
  observaciones vienen de leer el código. Una pasada real puede revelar problemas que aquí no
  están y descartar algunos que sí.
