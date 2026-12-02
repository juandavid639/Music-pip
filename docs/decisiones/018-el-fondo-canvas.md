# El fondo Canvas (el botón 🌌 y el bucle visual de Spotify)

Spotify acompaña muchas canciones con un «Canvas»: un bucle visual
vertical de unos segundos que gira en el panel lateral. Esta tanda lo
pone de fondo de la ventana flotante. Tres mediciones en vivo
(2026-09-16, guiones de consola pegados por el usuario en su pestaña)
decidieron todo el diseño:

- **El elemento**: un `<video>` vertical 321x574, `muted`, `loop` y —la
  medición que abre la puerta— `mediaKeys` en `null`: el Canvas **no
  lleva DRM**, a diferencia del vídeo de pista. Su ancla estable más
  cercana es el `data-testid` `NPV_Panel_OpenDiv` (las clases minificadas
  rotan).
- **La vía A, muerta**: su `src` es un `blob:` ya revocado; reutilizar la
  URL en otro `<video>` da `ERR_FILE_NOT_FOUND`. No se puede «copiar el
  enlace».
- **La vía B, viva**: `captureStream()` sobre el elemento de la página
  entregó un chorro real (1080x1920, una pista de vídeo, y el `<video>`
  receptor reprodujo). Es la única vía, y funciona porque el Canvas no
  está cifrado; con el vídeo de pista daría cuadros negros.

Cómo quedó repartido, con la misma frontera de siempre:

- **El adaptador entrega el elemento** (`getCanvasVideo()`, método 39 del
  contrato): busca bajo el ancla y filtra por las señas medidas del bucle
  —no ser el vídeo de pista, `loop`, `muted`, sin `mediaKeys`— porque el
  selector del ancla también ve el vídeo DRM cuando lo hay; eligen las
  guardas, no el orden del documento (la batería lo fija desordenando el
  panel). YouTube Music y YouTube normal devuelven `null`: su único vídeo
  ES la pista. Panel cerrado, `null`: degradación honesta al fondo
  difuminado de siempre.
- **El estado lleva un booleano** (`canvasAvailable`, en
  `metadata-reader.js`): un elemento no cabe en un mensaje, así que la
  ventana se lo vuelve a pedir al adaptador en el momento de capturar.
  Fuera de la firma del estado, como `nativePipAvailable`: es una señal
  local, no un cambio de pista.
- **La ventana captura y pinta**: un `<video>` de fondo hermano posterior
  del fondo difuminado y en su misma capa (el orden del documento lo pone
  encima sin números nuevos), con el velo de siempre garantizando la
  legibilidad y `object-fit: cover` porque el bucle es vertical y la
  ventana apaisada. `autoplay muted playsinline` y ningún `play()`: a un
  chorro silencioso Chrome lo deja arrancar solo.
- **El botón 🌌 aparece solo con la señal** y guarda la preferencia
  (`canvasPreference`, `"shown"` de serie): quien no quiera fondo no
  tiene que apagarlo en cada canción. Apagarlo, perder la señal, cerrar
  la ventana (`pagehide`: el chorro corre en la PÁGINA y no muere con la
  ventana) o reabrirla **sueltan las pistas** con `stop()` — un chorro
  vivo seguiría copiando cuadros para nadie. Canción nueva es Canvas
  nuevo: se suelta el viejo y se recaptura; el mismo elemento no se
  recaptura en cada latido.

De propina, la tanda arregló un rótulo que mentía: la ventana decía
«Volver a YouTube Music» encima de Spotify. Ahora cada adaptador declara
su `nombre` al registrarse (`validar()` lo exige) y la ventana compone
«Volver a $1» desde el catálogo; el español escrito en la plantilla queda
de reserva.

**Un hueco de jsdom confesado en la batería**: jsdom no inicializa la
propiedad `muted` desde el atributo (`<video muted>` da `muted: false`);
Chrome sí, por spec. Las pruebas reponen la propiedad a mano, igual que
ya simulan dimensiones y tiempos.

**Lo que no está medido**: si el Canvas existe en el DOM con el panel
lateral CERRADO (todas las pasadas se hicieron con la Fila de
reproducción abierta). Si no existe, la señal se apaga y el fondo se
recoge solo — la degradación ya es la honesta. Tampoco está medido el
throttling: si Chrome congela el `<video>` de la página al perder el
foco, el fondo se quedaría en el último cuadro. El primer uso real lo
dirá, y este README se corregirá con lo que se vea.

**Las mutaciones, sin confesión.** Seis mutantes, seis muertos, seis
recuentos clavados: las guardas anti-pista quitadas de `getCanvasVideo`
(con el panel desordenado devolvería el vídeo DRM), 1 fallo; la señal
siempre apagada, 1; el botón que nunca se esconde, 1; el `stop()` que no
se llama, 3; la recaptura en cada latido, 1; el rótulo que no se compone,
1. Restaurado todo, 10/10 la batería y 786/786 la suite.
