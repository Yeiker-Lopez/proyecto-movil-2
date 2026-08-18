# Plan de producto y negocio — EventosManta

**Estado:** propuesta · **Fecha:** 7 de agosto de 2026 · **Horizonte:** 18 meses
**Complementa a** [`PLAN-DE-ACCION.md`](PLAN-DE-ACCION.md), que cubre la deuda técnica.
Este documento cubre **qué construir y cómo ganar dinero**; el otro, **qué arreglar**.

---

## 0. Resumen ejecutivo

EventosManta tiene una base funcional real: compra de entradas con QR único, validación
con doble verificación, bloqueo pesimista contra sobreventa, favoritos y reseñas. Eso es
más de lo que tienen muchos proyectos en esta fase, y es la parte cara de construir.

Lo que **no** tiene es lo que convierte una app en un negocio:

1. **No cobra dinero.** No hay pasarela de pagos. Hoy la compra es simbólica.
2. **No distingue quién es quién.** Un cliente puede publicar eventos: el middleware de
   roles existe pero ninguna ruta lo usa.
3. **No sabe quién es su usuario.** El registro pide nombre, correo y contraseña. Sin
   datos no hay segmentación, y sin segmentación no hay publicidad ni recomendaciones.

Este plan propone: **(a)** un modelo de acceso por niveles inspirado en BAX, **(b)** ocho
vías de monetización con una secuencia recomendada, y **(c)** un catálogo completo de
mejoras de producto ordenado por impacto.

> **Una advertencia que conviene leer antes de invertir:** el orden importa. Cobrar dinero
> en una aplicación donde el login no tiene límite de intentos y los tokens no caducan no
> es una oportunidad, es un pasivo. Las fases 1, 5, 7 y 12 del plan técnico son requisito
> previo, no trabajo opcional. Están cuantificadas: unas 11 horas.

---

## 1. Dónde estamos, sin adornos

### Lo que ya funciona y tiene valor

| Pieza | Por qué importa |
|---|---|
| Compra con bloqueo pesimista (`lockForUpdate`) | Impide sobreventa bajo concurrencia. Es difícil de hacer bien |
| QR único + doble verificación al escanear | Impide revalidar una entrada ya usada |
| `scan_logs` con estados tipificados | Auditoría de accesos ya persistida |
| Favoritos y reseñas | Señal de interés: materia prima para recomendar |
| Campo `destacado` en `events` | La infraestructura de promoción **ya existe** en la base |

### Lo que falta para poder cobrar

| Hueco | Consecuencia comercial |
|---|---|
| Sin pasarela de pagos | **Bloqueante absoluto.** Sin esto no hay ningún modelo de ingresos |
| Roles sin aplicar | Cualquiera publica eventos. Imposible cobrar comisión a un «organizador» que no existe como figura |
| Sin caducidad de tokens ni límite de intentos | Riesgo de fraude en cuentas con saldo o medios de pago |
| Sin facturación | Vender en Ecuador exige comprobantes electrónicos del SRI |
| Solo 15 eventos visibles | La app no escala más allá de la primera página. Con catálogo real, invisible |
| Sin notificaciones push | El canal de retención más barato, sin usar |
| Sin pruebas automatizadas | Cada cambio arriesga la lógica de cobro |

---

## 2. El modelo de acceso: invitado → comprador → organizador

Esto responde a tu requisito: **la app abre en la interfaz actual, sin login**, y la sesión
se exige solo al comprar o publicar.

### 2.1 Qué aprender de BAX (y qué no)

BAX es la app oficial de la Ciudad de Buenos Aires: concentra trámites, turnos, documentos
y agenda cultural. **No es una app de entradas.** Copiar su catálogo de funciones sería un
error.

Lo que sí es transferible es su arquitectura de identidad, heredada de la cuenta **miBA**:
**niveles de verificación progresivos**. Empiezas con una cuenta mínima y, a medida que
validas tu identidad, desbloqueas servicios de mayor responsabilidad (acceder a documentos
oficiales exige identidad validada).

Ese patrón encaja perfectamente aquí, porque **comprar** y **vender** tienen exigencias de
confianza muy distintas.

### 2.2 Los cuatro niveles

| Nivel | Cómo se alcanza | Qué desbloquea |
|---|---|---|
| **0 · Invitado** | Nada. Es el estado al abrir | Explorar, buscar, filtrar, ver detalle, leer reseñas, ver mapa |
| **1 · Cuenta** | Correo *o* teléfono + código de verificación (OTP), o login social | Favoritos, seguir organizadores, notificaciones, recordatorios |
| **2 · Comprador** | Nivel 1 + nombre completo, fecha de nacimiento, cédula | **Comprar entradas**, recibir factura, transferir entrada |
| **3 · Organizador** | Nivel 2 + verificación de identidad (cédula + selfie), RUC, cuenta bancaria | **Publicar eventos**, cobrar, ver asistentes, escanear QR |

**Esto resuelve la decisión que bloqueaba la Fase 5 del plan técnico.** Ahí quedaron tres
opciones abiertas (alta solo por seeder / campo de rol en el registro / solicitud con
aprobación). La respuesta es la tercera, refinada: **el rol no se elige, se gana verificando
identidad**. Nadie publica eventos y cobra dinero rellenando un desplegable.

### 2.3 Principio rector: pedir tarde, no pronto

Pides «múltiple información» en el login, y tiene sentido para el negocio. Pero conviene
matizar el *cuándo*: **cada campo añadido al registro inicial reduce la conversión**. La
solución no es pedir menos, es pedir **en el momento en que el dato tiene sentido para el
usuario**.

```
Explora sin cuenta
        ↓ (pulsa «Comprar»)
«Para tu entrada necesitamos saber quién eres»  → Nivel 1: teléfono + OTP  (20 s)
        ↓
«Tu entrada es nominativa: va a tu nombre»      → Nivel 2: nombre + cédula (40 s)
        ↓
Compra
```

El usuario entiende por qué le pides la cédula **cuando la entrada lleva su nombre**. No lo
entiende en una pantalla de registro antes de haber visto nada.

### 2.4 Qué datos pedir y por qué

Ningún campo entra «por si acaso». Cada uno paga su sitio:

| Dato | Momento | Para qué sirve (valor real) |
|---|---|---|
| Teléfono + OTP | Nivel 1 | Recuperación de cuenta, antifraude, canal WhatsApp. En Ecuador el teléfono es identificador más fiable que el correo |
| Correo | Nivel 1 | Envío de entradas, comunicación transaccional |
| Nombre y apellido | Nivel 2 | Entrada nominativa, comprobante |
| Fecha de nacimiento | Nivel 2 | **Control de eventos +18** (obligación legal en fiestas con alcohol) y segmentación por edad |
| Cédula | Nivel 2 | Entrada nominativa antirreventa, dato obligatorio para el comprobante del SRI |
| Ciudad / barrio | Nivel 1 | Ordenar por cercanía y **preparar la expansión a otras ciudades** |
| Intereses (categorías) | Nivel 1, opcional | Recomendaciones y **push segmentado — esto es lo que se monetiza en la vía 3** |
| Género | Opcional, con «prefiero no decirlo» | Informes agregados para patrocinadores |
| Foto | Opcional | Perfil social, confianza en reseñas |
| RUC + cuenta bancaria | Nivel 3 | Liquidaciones y retenciones |
| Selfie + cédula | Nivel 3 | Verificación antifraude del organizador |

### 2.5 Acceso: cómo entrar

- **Login social**: Google y Apple. *Apple es obligatorio en iOS si ofreces cualquier otro
  login social* — sin él, App Store rechaza la app.
- **Teléfono + OTP** como método principal: en Ecuador convierte mejor que correo.
- **Correo + contraseña** como alternativa.
- **Biometría** (huella / Face ID) para reentrar. Sin fricción y percibido como seguro.

### 2.6 Requisitos que no son negociables

- **Borrado de cuenta desde la app.** Apple y Google lo exigen si permites crear cuenta. Su
  ausencia es motivo de rechazo en la tienda.
- **Política de privacidad y términos** enlazados desde el registro, con aceptación
  explícita y registrada (fecha, versión, IP).
- **Consentimientos separados**: uno para el servicio, otro distinto para marketing. Marcar
  ambos con una sola casilla no es consentimiento válido.

> ⚠️ **Advertencia legal, y es seria.** Ecuador tiene desde 2021 la **Ley Orgánica de
> Protección de Datos Personales**, con régimen sancionador aplicable desde 2023. Pedir
> cédula, fecha de nacimiento y biometría convierte a EventosManta en responsable de
> tratamiento con obligaciones concretas: base legal por finalidad, política de privacidad,
> derechos ARCO, notificación de brechas y posiblemente delegado de protección de datos.
> **Recomendación: consultar con un abogado antes de lanzar el nivel 2.** Recolectar mucho
> y decidir después para qué es exactamente lo que la ley penaliza.

---

## 3. Ocho vías para generar dinero

Ordenadas por cercanía al negocio, no por atractivo.

### Vía 1 · Comisión por entrada — **el núcleo**

El modelo estándar de los marketplaces de eventos. Cobras un porcentaje de cada entrada.

**Quién paga la comisión** — es la decisión de diseño más importante:

| Modelo | Cómo se ve | Cuándo conviene |
|---|---|---|
| La paga el comprador | «$10 + $1,20 de gestión» | Estándar del sector. El organizador ve ingreso íntegro y le encanta |
| La paga el organizador | Comprador ve $10, organizador recibe $8,80 | Precio más limpio, mejor conversión. Cuesta más vender a organizadores |
| Repartida | $0,60 y $0,60 | Compromiso razonable al arrancar |

**Recomendación:** comisión al comprador, visible y desglosada. Es lo que el mercado espera
y no penaliza la captación de organizadores, que al principio es el cuello de botella.

**Rango de referencia:** entre el 5 % y el 12 % más una cantidad fija por transacción para
cubrir el coste de la pasarela. **Estas cifras son hipótesis de partida, no datos: hay que
validarlas contra las tarifas reales de la pasarela que se contrate.**

**Ventaja de Ecuador:** la economía está dolarizada. Sin riesgo cambiario ni conversión.

**Eventos gratuitos:** comisión cero. Son el motor de adquisición — llenan el catálogo, dan
tráfico y convierten organizadores.

### Vía 2 · Suscripción para organizadores (SaaS)

Ingreso recurrente y predecible, que es lo que valora un inversor.

| Plan | Precio orientativo | Incluye |
|---|---|---|
| **Gratis** | $0 | 1 evento activo, comisión estándar, estadísticas básicas |
| **Pro** | ~$25/mes | Eventos ilimitados, comisión reducida, equipo de validadores, exportación, códigos de descuento |
| **Business** | ~$80/mes | Marca blanca, API, informes avanzados, soporte prioritario, liquidación semanal |

La comisión reducida en los planes de pago es la palanca: al organizador le sale a cuenta
suscribirse a partir de cierto volumen, y tú ganas previsibilidad.

### Vía 3 · Visibilidad pagada — **la victoria más rápida**

**El campo `destacado` ya existe en la tabla `events`.** La infraestructura está construida;
falta convertirla en producto.

- **Destacar en inicio**: aparecer en el carrusel de «Eventos populares». Tarifa por día.
- **Destacar por categoría**: primero en «Música» durante el fin de semana.
- **Push segmentado**: notificar a quienes marcaron «Música» como interés y están en Manta.
  *Aquí es donde los intereses del registro se convierten en dinero.*
- **Colecciones patrocinadas**: «Fin de semana en Manta, presentado por X».

Empezar con tarifa fija y horaria. Las subastas requieren volumen para funcionar.

> Toda promoción debe ir **etiquetada como tal**. Publicidad encubierta destruye la
> confianza en el catálogo, que es el activo real.

### Vía 4 · Complementos del evento

Aumentar el ticket medio sin captar un usuario nuevo — el ingreso más rentable que existe.

- Consumiciones anticipadas (bebida incluida)
- Merchandising con recogida en el evento
- Parqueo reservado
- Transporte / traslado
- Combos y paquetes de grupo
- **Entradas por tramos**: *early bird*, general, VIP, mesa

*Early bird* merece mención aparte: crea urgencia real, adelanta el flujo de caja al
organizador y no cuesta casi nada implementar.

### Vía 5 · Servicios financieros

Requiere volumen y músculo. **No antes del año 2.**

- **Adelanto de taquilla**: anticipar al organizador parte de lo vendido antes del evento, a
  cambio de una comisión. Muy demandado y muy rentable.
- **Pago en cuotas** para entradas caras, vía la pasarela.
- **Seguro de entrada**: reembolso si el comprador no puede asistir. Se cobra un porcentaje.
- **Saldo en la app**: los reembolsos como saldo retienen dinero en el sistema.

> Manejar dinero de terceros puede constituir actividad regulada. **Hay que estructurarlo
> siempre a través de una pasarela con licencia**, nunca acumulando fondos por cuenta propia.

### Vía 6 · Sector público y turismo

Manta es ciudad turística y portuaria. Hay presupuesto público para promoción cultural.

- Convenio con el **Municipio de Manta**: agenda cultural oficial dentro de la app.
- **Ministerio de Turismo** / cámaras de comercio: eventos como producto turístico.
- Datos agregados de asistencia como servicio a la ciudad.

Ingresos por convenio, no por transacción. Estabiliza y da legitimidad.

### Vía 7 · Marca blanca y expansión geográfica — **la vía de escala**

Aquí está el techo alto del proyecto.

El producto no tiene nada específico de Manta salvo el nombre. **Portoviejo, Bahía de
Caráquez, Montecristi, Salinas, Esmeraldas** son el mismo problema. El modelo:

1. Consolidar Manta como caso de éxito medido.
2. Replicar por ciudades con el mismo código y catálogo segmentado.
3. Vender la plataforma en marca blanca a organizadores grandes, universidades o municipios.

El campo `ciudad` ya existe en `events`. La arquitectura no lo impide; falta producto.

### Vía 8 · Inteligencia de mercado

Informes agregados: qué categorías crecen, qué rangos de precio convierten, qué días llenan.
Compradores: locales, marcas, patrocinadores, el propio municipio.

> **Solo datos agregados y anonimizados, nunca individuales.** Vender comportamiento
> identificable infringe la LOPDP y quema la confianza del usuario de forma irreversible.

### Secuencia recomendada

| Fase | Vías | Por qué en este orden |
|---|---|---|
| **Meses 1-3** | Pagar deuda técnica + pasarela | Sin esto no hay ingreso posible |
| **Meses 3-6** | Vía 1 (comisión) + Vía 3 (destacados) | La comisión es el núcleo; los destacados casi están hechos |
| **Meses 6-12** | Vía 2 (SaaS) + Vía 4 (complementos) | Requieren base de organizadores activos |
| **Meses 12-18** | Vía 6 (público) + Vía 7 (expansión) | Requieren un caso de éxito demostrable |
| **Año 2+** | Vía 5 (financiero) + Vía 8 (datos) | Requieren volumen y estructura legal |

---

## 4. Catálogo completo de mejoras

### A · Descubrimiento — que encuentren el evento

| # | Mejora | Impacto | Esfuerzo |
|---|---|---|---|
| A1 | **Paginación e infinite scroll** — hoy solo se ven 15 eventos | 🔴 Crítico | 3 h |
| A2 | **Orden por proximidad de fecha** — hoy ordena por creación | 🔴 Crítico | 1 h |
| A3 | Filtros al servidor (ya implementados en la API, sin usar) | 🔴 Alto | 2 h |
| A4 | **Mapa de eventos** con agrupación por zonas | 🟡 Alto | 2 sem |
| A5 | «Cerca de mí» por geolocalización, ordenado por distancia | 🟡 Alto | 1 sem |
| A6 | Búsqueda tolerante a errores y sin tildes | 🟡 Medio | 3 d |
| A7 | Recomendaciones según intereses, favoritos e historial | 🟡 Alto | 3 sem |
| A8 | Colecciones curadas: «Este finde», «Gratis con niños» | 🟢 Medio | 1 sem |
| A9 | Filtro por rango de precio y por franja horaria | 🟢 Medio | 3 d |
| A10 | **Enlaces profundos y compartir** — cada evento con URL propia | 🔴 Alto | 1 sem |
| A11 | Vista calendario / agenda | 🟢 Medio | 1 sem |
| A12 | Seguir organizadores y ver su cartelera | 🟡 Medio | 1 sem |

> **A10 merece énfasis.** Sin enlaces compartibles, cada evento es invisible fuera de la app:
> no se puede promocionar en WhatsApp ni en Instagram, que es exactamente donde se difunden
> los eventos en Ecuador. Es la mejora con mejor relación impacto/esfuerzo de toda la lista.

### B · Conversión — que compren

| # | Mejora | Impacto | Esfuerzo |
|---|---|---|---|
| B1 | **Pasarela de pagos real** | 🔴 Bloqueante | 3 sem |
| B2 | Tipos de entrada: general, VIP, early bird, grupo | 🔴 Alto | 2 sem |
| B3 | Códigos de descuento y promociones | 🟡 Alto | 1 sem |
| B4 | Compra de varias entradas en una operación | 🔴 Alto | 1 sem |
| B5 | Reserva temporal del cupo durante el pago (15 min) | 🟡 Alto | 3 d |
| B6 | **Transferir entrada a otra persona** | 🟡 Alto | 1 sem |
| B7 | Política de reembolso y cancelación automatizada | 🟡 Alto | 2 sem |
| B8 | Factura electrónica del SRI | 🔴 Legal | 3 sem |
| B9 | Entrada en Apple Wallet / Google Wallet | 🟢 Medio | 1 sem |
| B10 | Recuperación de carrito abandonado por push | 🟢 Medio | 3 d |

**Sobre B1 — pasarela.** Opciones habituales en Ecuador: **Payphone**, **Kushki**,
**Datafast**, **De Una!** (Banco Pichincha) y **PayPal** para pagos internacionales. La
elección depende de comisiones, tiempos de liquidación y facilidad de integración; **hay que
pedir tarifas actualizadas a cada una antes de decidir.** Conviene además cubrir pago en
efectivo mediante puntos de recaudación: una parte relevante de la población no usa tarjeta.

### C · Retención — que vuelvan

| # | Mejora | Impacto | Esfuerzo |
|---|---|---|---|
| C1 | **Notificaciones push** (segmentadas por interés y ciudad) | 🔴 Alto | 1 sem |
| C2 | Recordatorio automático 24 h y 2 h antes del evento | 🔴 Alto | 3 d |
| C3 | Alertas de eventos similares a los favoritos | 🟡 Alto | 1 sem |
| C4 | Programa de referidos con recompensa | 🟡 Alto | 2 sem |
| C5 | Puntos por asistencia canjeables | 🟢 Medio | 3 sem |
| C6 | «Tu año en eventos» — resumen anual compartible | 🟢 Medio | 1 sem |
| C7 | Reseñas con foto y respuesta del organizador | 🟡 Medio | 1 sem |
| C8 | Añadir al calendario del teléfono | 🟢 Bajo | 2 d |

**C1 y C2 son la pareja de mayor retorno de toda la tabla.** El recordatorio previo, además,
reduce el no-show, que es la métrica que más duele al organizador.

### D · Confianza y seguridad

| # | Mejora | Impacto | Esfuerzo |
|---|---|---|---|
| D1 | **Aplicar roles** (Fase 5) — hoy un cliente publica eventos | 🔴 Crítico | 2 h |
| D2 | **Límite de intentos de login** (Fase 5) | 🔴 Crítico | 30 min |
| D3 | Caducidad de tokens (Fase 5) | 🔴 Alto | 30 min |
| D4 | Verificación del organizador con distintivo visible | 🔴 Alto | 2 sem |
| D5 | QR dinámico rotativo contra capturas de pantalla | 🟡 Alto | 1 sem |
| D6 | Reportar evento sospechoso | 🟡 Medio | 3 d |
| D7 | Soporte y disputas dentro de la app | 🟡 Alto | 2 sem |
| D8 | Doble factor para organizadores | 🟢 Medio | 1 sem |
| D9 | Auditoría de acciones sensibles | 🟢 Medio | 1 sem |

### E · Herramientas del organizador

| # | Mejora | Impacto | Esfuerzo |
|---|---|---|---|
| E1 | **Endpoints propios** (Fase 8) — hoy no ve sus eventos pasados | 🔴 Crítico | 3 h |
| E2 | Panel de ventas en tiempo real | 🔴 Alto | 2 sem |
| E3 | **Escaneo sin conexión** con sincronización posterior | 🔴 Alto | 2 sem |
| E4 | Equipo de validadores con permisos | 🟡 Alto | 1 sem |
| E5 | Exportar asistentes a CSV/Excel | 🟡 Medio | 3 d |
| E6 | Liquidaciones y estado de pagos | 🔴 Alto | 2 sem |
| E7 | Plantillas y duplicar evento | 🟢 Medio | 3 d |
| E8 | Aforo por zonas / mapa de asientos | 🟢 Bajo | 4 sem |
| E9 | Comunicación masiva a asistentes | 🟡 Alto | 1 sem |

**E3, escaneo sin conexión, es más importante de lo que parece.** En una playa o un coliseo
la cobertura falla, y una app que no valida entradas sin datos es una app que no se usa el
día que importa.

### F · Accesibilidad e inclusión

| # | Mejora | Impacto | Esfuerzo |
|---|---|---|---|
| F1 | Etiquetas para lectores de pantalla | 🟡 Alto | 1 sem |
| F2 | Respetar el tamaño de fuente del sistema | 🟡 Alto | 3 d |
| F3 | Contraste conforme a WCAG AA | 🟡 Medio | 3 d |
| F4 | Modo bajo consumo de datos | 🟢 Medio | 1 sem |
| F5 | Modo sin conexión para entradas ya compradas | 🔴 Alto | 1 sem |
| F6 | Marcar eventos accesibles para silla de ruedas | 🟢 Medio | 2 d |

**F5 es crítico:** si el usuario no puede mostrar su QR sin cobertura, no entra al evento.

### G · Rendimiento y calidad

| # | Mejora | Impacto | Esfuerzo |
|---|---|---|---|
| G1 | **Virtualizar listas** (Fase 10.1) — *en curso* | 🔴 Alto | 3 h |
| G2 | Imágenes optimizadas con CDN y miniaturas | 🔴 Alto | 1 sem |
| G3 | **Eliminar N+1** (Fase 9) | 🔴 Alto | 2 h |
| G4 | Caché local con invalidación | 🟡 Alto | 2 sem |
| G5 | **Pruebas automatizadas** (Fase 12) | 🔴 Crítico | 3 h |
| G6 | Monitorización de errores en producción | 🔴 Alto | 3 d |
| G7 | Integración continua | 🟡 Alto | 1 sem |
| G8 | Actualizaciones por aire (OTA) con EAS Update | 🟡 Alto | 3 d |

### H · Analítica — sin esto se decide a ciegas

| # | Mejora | Impacto | Esfuerzo |
|---|---|---|---|
| H1 | Analítica de producto con embudo de compra | 🔴 Crítico | 1 sem |
| H2 | Panel de métricas de negocio | 🔴 Alto | 2 sem |
| H3 | Experimentos A/B | 🟡 Medio | 2 sem |
| H4 | Atribución de instalaciones | 🟡 Medio | 1 sem |

---

## 5. Métricas

**Métrica norte: entradas validadas por mes.**

No «vendidas» — **validadas**. Mide asistencia real, que es lo único que hace volver tanto
al comprador como al organizador. Una entrada vendida y no usada es un reembolso latente y
un organizador descontento.

| Ámbito | Indicador | Referencia inicial |
|---|---|---|
| Adquisición | Instalaciones y coste por instalación | — |
| Activación | % de invitados que llegan a nivel 1 | > 25 % |
| Conversión | % de vistas de evento que acaban en compra | > 3 % |
| Retención | % que vuelve a comprar en 90 días | > 30 % |
| Oferta | Organizadores activos al mes | — |
| Calidad | Ratio de validación (validadas / vendidas) | > 85 % |
| Ingreso | Ingreso por entrada y margen bruto | — |

---

## 6. Hoja de ruta

### Fase 0 · Cimientos (mes 1) — *no negociable*

Cerrar el plan técnico: Fases 1, 4, 5, 7, 9, 12. Roles aplicados, límite de intentos,
tokens caducando, contrato del QR corregido, N+1 eliminado y pruebas sobre compra y
validación.

**Sin esto, todo lo demás se construye sobre arena.**

### Fase 1 · Producto vendible (meses 2-3)

Pasarela de pagos · Facturación SRI · Niveles de acceso 0-2 · Paginación y orden por fecha ·
Enlaces profundos · Notificaciones push · Analítica.

**Hito: la primera entrada cobrada de verdad.**

### Fase 2 · Crecimiento (meses 4-6)

Nivel 3 con verificación de organizador · Destacados de pago · Tipos de entrada · Compra
múltiple · Recordatorios · Mapa · Modo sin conexión para entradas.

**Hito: primer ingreso por publicidad.**

### Fase 3 · Escala (meses 7-12)

Planes de suscripción · Escaneo sin conexión · Panel en tiempo real · Liquidaciones ·
Recomendaciones · Referidos · Complementos.

**Hito: ingreso recurrente estable.**

### Fase 4 · Expansión (meses 13-18)

Segunda y tercera ciudad · Convenio municipal · Marca blanca · Informes de mercado.

**Hito: EventosManta deja de ser solo de Manta.**

---

## 7. Riesgos

| Riesgo | Gravedad | Mitigación |
|---|---|---|
| **Arranque en frío**: sin eventos no hay usuarios, sin usuarios no hay organizadores | 🔴 | Captar 20-30 organizadores a mano antes de lanzar. Eventos gratuitos sin comisión |
| Incumplimiento de la LOPDP | 🔴 | Asesoría legal antes del nivel 2. Minimizar datos |
| Fraude con entradas | 🔴 | QR dinámico, entrada nominativa, límite por cuenta |
| Dependencia de un organizador grande | 🟡 | Ningún cliente por encima del 20 % de ingresos |
| Rechazo en las tiendas | 🟡 | Borrado de cuenta, política de privacidad, login de Apple |
| Competencia de plataformas grandes | 🟡 | Foco local: conocimiento del terreno y trato directo |
| Estacionalidad | 🟡 | Diversificar categorías más allá de fiestas |

---

## 8. Qué **no** hacer

Tan importante como la lista de mejoras:

- **No añadir funciones antes de cobrar.** La app no necesita más pantallas; necesita una
  pasarela.
- **No pedir todos los datos en el registro.** Mata la conversión y multiplica el riesgo
  legal. Progresivo, siempre.
- **No construir mapa de asientos** hasta tener organizadores que lo pidan y paguen.
- **No hacer red social.** Muros, chats y seguidores entre usuarios: mucho trabajo, poco
  retorno, moderación cara.
- **No lanzar en cinco ciudades a la vez.** Una ciudad con densidad real vale más que cinco
  con catálogo vacío.
- **No vender datos individuales.** Nunca.
- **No copiar BAX en amplitud.** BAX es una app de gobierno con presupuesto público. La
  lección es su identidad por niveles, no su catálogo de trámites.

---

## 9. Lo que este plan no afirma

Por coherencia con el plan técnico, conviene explicitar los límites:

- **Las cifras económicas son hipótesis de partida**, no proyecciones. Los rangos de comisión
  y los precios de suscripción provienen de convenciones del sector, no de un estudio del
  mercado ecuatoriano.
- **No se han pedido tarifas a ninguna pasarela.** Payphone, Kushki, Datafast y De Una! se
  citan como candidatas conocidas del mercado; sus comisiones y tiempos de liquidación deben
  confirmarse antes de elegir.
- **No hay validación con usuarios.** Ni entrevistas a organizadores de Manta ni encuestas a
  asistentes. El primer paso real de este plan debería ser hablar con diez organizadores
  locales antes de escribir una línea de código.
- **Las estimaciones de esfuerzo son órdenes de magnitud**, calculadas sobre el código
  actual y sin contar diseño, pruebas con usuarios ni revisión legal.
- **BAX se consultó en su documentación pública**, no mediante uso directo de la aplicación.

---

## Fuentes

- [BAX — Buenos Aires Ciudad](https://buenosaires.gob.ar/gcaba_historico/bax)
- [Llegó BAX, la Inteligencia Artificial de la Ciudad](https://buenosaires.gob.ar/gcaba_historico/noticias/llego-bax-la-inteligencia-artificial-de-la-ciudad-para-que-los-portenos)
- [BAX, la IA de la Ciudad — App Store](https://apps.apple.com/us/app/bax-la-ia-de-la-ciudad/id6755828845)
