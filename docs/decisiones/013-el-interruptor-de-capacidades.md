# El interruptor de capacidades (los mandos muertos se esconden)

El suelto que las tres tandas confesaron en fila, saldado: la ventana ya
consume `YTMPip.Capacidades`. En Spotify, volumen, silencio, velocidad y
los dos saltos escribían sobre un `<video>` que no existe (medido: cero
`<video>`/`<audio>` con música sonando); no fallaban con estrépito —cada
escritura moría en el `if (!media) return` del controlador— y ese silencio
era la mentira: un mando a la vista que no hace nada.

**Primero le faltaba una palabra al contrato.** Ninguna de las siete
capacidades decía si esos cuatro mandos tienen sobre qué escribir:
`audioGrafo` habla de Web Audio y `videoPrestable` del préstamo visual. De
ahí la octava, `medioEscribible` («hay `<video>`/`<audio>` sobre el que
escribir volumen/velocidad/saltos»): `true` en YouTube Music y YouTube,
`false` en Spotify. Las dos pruebas de adaptador cayeron solas al añadirla
—`capacidad medioEscribible`, exactamente las dos predichas— porque
recorren la lista DEL CONTRATO contra sus `esperadas`: es el mecanismo
funcionando, una capacidad nueva no puede entrar sin que cada adaptador la
decida por escrito.

**El consumidor, con cada regla en su dueño.** `pip.js` es el primer (y
único) consumidor, y el interruptor son tres piezas, no una:

- **Los cinco mandos, al montar** (`aplicarCapacidades`, llamada desde
  `cacheElements` igual que los iconos): con `medioEscribible: false` se
  esconden de una sola vez, porque las capacidades son estáticas — el
  hostname no se muda en una SPA. Esto es distinto del escondido por
  `null` de siempre (repetir/aleatorio en `renderExtras`), que sigue
  existiendo para lo momentáneo: la capacidad dice qué TIENE el sitio, el
  `null` dice qué falta ahora mismo.
- **La barra de tiempo, en su único pintor** (`paintTimeline`): visible a
  propósito —el progreso sí funciona, sale de los textos de la página—
  pero con el arrastre deshabilitado. Dos motivos para deshabilitar, cada
  uno con su dueño: sin duración no hay dónde saltar (lo dice
  `timelineFor`) y sin medio el salto no tiene sobre qué escribir.
- **El ecualizador, en su único pintor** (`pintarEcualizador`, con
  `audioGrafo`): botón, chincheta y barritas se esconden en CADA
  repintado, no al montar, porque la preferencia del ecualizador es
  GLOBAL — encendida en YouTube Music, un escondido de una sola vez se
  desharía en el siguiente `applySettings` y Spotify luciría un botón
  activo sobre una música a la que el grafo no toca (con DRM ni podría:
  silenciaría). La preferencia NO se toca: en el sitio que sí puede,
  sigue sonando como estaba.

**Lo que a propósito NO hace.** Los atajos de teclado equivalentes no se
desactivan: la regla «sin medio no se escribe» ya vive en
`PlayerController` y repetirla en la ventana sería la misma regla en dos
archivos esperando a discrepar (la clase de error que la mutación ya ha
castigado antes). El espectro y el pulso tampoco necesitan nada: ya
preguntan con `puedeMedirse()`, que sin medio contesta que no. Y solo el
`false` DECLARADO esconde: sin registro publicado (un banco de pruebas
montado a pelo, un contexto raro) todo queda como antes.

**Las pruebas** (`tests/unit/interruptor-capacidades.test.js`, siete):
cada prueba de esconder tiene su gemela de MOSTRAR sobre YouTube Music,
porque un interruptor que esconde de más es tan mentiroso como uno que
esconde de menos y sin la gemela un `hidden = true` incondicional pasaría
toda la batería. Se montan las dos ventanas con los TRES adaptadores
cargados, como el manifest de verdad, y decide el hostname. Cinco
mutaciones con los recuentos clavados: el interruptor que nunca esconde
(1), la red de seguridad al revés (1), el arrastre sin capacidad (1), el
trío del ecualizador siempre a la vista (1) y la mentira en el propio
adaptador — `medioEscribible: true` en Spotify — que tumba tres pruebas
en dos archivos (3).

**Lo que quedó honestamente fuera, y ya está saldado.** Esta sección
confesaba que `PlayerController.pause()` sin medio hacía un clic CIEGO
sobre el botón alternador de la página — en Spotify «pausar lo ya
pausado» arrancaría la música, y el temporizador de apagado manda PAUSE
al expirar. El arreglo pasaba por `isPagePlaying()` (el método 37) y
era un cambio del controlador, no de la ventana, así que se dejó
pendiente de decisión en vez de esconderlo tras un arreglo no pedido.
La decisión llegó y el clic ciego ya no existe (ver «El clic ciego»).
