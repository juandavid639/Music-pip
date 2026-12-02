# El adaptador de YouTube normal (la tanda 2: el mismo contrato con el sitio al revés)

La tanda 2 de «podemos adaptar la extensión a youtube normal y a spotify»:
`src/content/youtube-adapter.js`, los mismos 36 métodos del contrato,
firmados para `www.youtube.com`.

**El camino al DOM vivo fue el plan B.** La lección de la fase 0 exige mirar
el DOM real antes de escribir un selector, pero el navegador instrumentado se
negó a entrar en youtube.com («Navigation to this domain is not allowed»,
incluso con el permiso concedido dos veces). El plan B: un guion de solo
lectura, `tools/diagnostico/diagnostico-youtube.js`, que el usuario pegó en la consola de
DevTools y cuya salida pegó de vuelta — dos pasadas (un video suelto y un Mix
con 25 elementos en la cola) más un mini-guion para la pregunta de la cola.
Ningún selector del adaptador es una conjetura: cada uno lleva al lado su
evidencia medida, con fecha.

**Lo que midió el diagnóstico** (y cómo lo esquiva el adaptador):

- **La barra de progreso MIENTE con los controles ocultos**: decía
  `aria-valuenow=16` mientras el `<video>` iba por 40.3. Y `video.duration`
  (1318.6 s = 21:58) coincide exactamente con la duración de la pista: en
  YouTube normal no existe la línea de tiempo acumulada de YouTube Music.
  De ahí la decisión más importante del adaptador: `getPageTrackTime()`
  devuelve `null` A PROPÓSITO, con lo que `TrackTimeline` contesta con el
  `<video>` a secas — exactamente al revés que en YTM, donde el `<video>` es
  el que miente y la interfaz la que sabe. La prueba estrella reproduce la
  mentira medida y cae si alguien «arregla» el `null` haciéndolo leer la
  barra.
- **Hay DOS `<video>`** a la vez: el del reproductor y una precarga pausada
  suelta en el body. `#movie_player video` encuentra solo el vivo (medido),
  y la lógica de `elegirVideoVivo` queda de paracaídas.
- **`#title` casa OCHO veces** en la página y `like-button-view-model`
  TRES: título y me gusta van anclados a `ytd-watch-metadata`, y el fixture
  cuenta los señuelos para que nadie pueda recortarlos sin que una prueba
  proteste.
- **Siguiente/anterior son `<a>`, no `<button>`, y están OCULTOS en un
  video suelto** (visibles dentro de una lista, medido en el Mix). Se
  devuelven igual: quien los pulsa es `clickIfPresent` y quien decide qué
  hacer es el reproductor.
- **Me gusta es MEJOR que en YTM**: los dos botones llevan `aria-pressed`
  de verdad (medido «true»/«false» en la página real), así que
  `getLikeStatus()` se compone de ellos en el mismo vocabulario
  LIKE/DISLIKE/INDIFFERENT de siempre — sin necesitar el atributo
  `like-status` del renderer de YTM.
- **La cola, verificada con evidencia y no de chiripa**: el panel
  `ytd-playlist-panel-renderer` EXISTE hasta en un video suelto, pero con 0
  items (primera pasada); dentro del Mix trae los 25, con `selected` en el
  que suena y `#video-title`/`#byline` por dentro (segunda pasada, pedida a
  propósito porque sin ella la capacidad `cola` habría sido una conjetura
  como las de las letras de la fase 0).
- **No hay carátula que leer**: ninguna `<img>` con la portada. Pero
  `ytd-watch-flexy` lleva el atributo `video-id` (medido) y la miniatura
  vive en `i.ytimg.com/vi/<id>/hqdefault.jpg` — `hqdefault` y no
  `maxresdefault`, que devuelve 404 en muchos videos y una carátula rota es
  peor que una modesta. El truco, confesado: el adaptador fabrica UNA
  `<img>` desconectada que hace de portadora de `.src`, para que
  `metadata-reader` siga sin saber nada del sitio. No se inserta en ningún
  DOM y se reutiliza siempre la misma (el lector consulta varias veces por
  segundo).

**Las capacidades, con su evidencia**: `letras: false` (0 cabeceras de
pestañas, ningún panel), `repetir: false` y `aleatorio: false` (0 botones en
la página), `cola: true` (los 25 del Mix), `meGusta: true` (`aria-pressed`
real), `videoPrestable: true` (`#movie_player video` único, padre
`.html5-video-container`) y `audioGrafo: true` (mismo servido por MSE sin
DRM que YTM).

**El desacople multi-sitio que lo sostiene** (hecho en esta misma tanda,
antes del adaptador): `constants.js` ganó `SITIOS_SOPORTADOS` (patrón y
prefijo por sitio) y el service worker perdió sus cuatro literales de
`music.youtube.com` — `chrome.tabs.query` acepta una lista de patrones y
`esUrlSoportada()` pregunta por prefijo. El `manifest.json` es JSON inerte y
no puede leer constantes: sus TRES listas (`host_permissions`,
`content_scripts.matches`, `web_accessible_resources.matches`) se cambiaron
a mano y la prueba del manifiesto las vigila en bloque. `URL_POR_DEFECTO`
sigue siendo YouTube Music a propósito: quien pulsa el icono de Music PiP
sin pestaña abierta quiere música.

**El entorno de pruebas ahora dice la verdad de producción**: los content
scripts cargan AMBOS adaptadores en ambos sitios (la lista del manifest es
una sola) y es el registro quien elige por hostname, así que
`tests/helpers/entorno.js` también carga los dos. Las 715 pruebas de antes
pasaron a vigilar gratis que registrar YouTube no destrona a YTM ni revienta
la carga, y la única aserción que cambió fue la de los ids registrados de
serie (`["youtube-music", "youtube"]`). La URL del JSDOM se volvió opcional
para que las pruebas nuevas vivan en `www.youtube.com`.

**Lo que queda honestamente fuera.**

- Solo `www.youtube.com`: Chrome redirige el dominio pelado, y
  `m.youtube.com` es OTRO DOM que nadie auditó — reclamarlo sería volver a
  los selectores imaginados.
- En páginas que no son de visionado (la portada, con sus previsualizaciones
  al pasar el ratón) el selector de reserva `video` podría engancharse a un
  preview. No está auditado; se confiesa en vez de esconderse.
- Nadie consume `YTMPip.Capacidades` todavía: en youtube.com la ventana
  esconde letras/repetir/aleatorio por la vía del `null` de siempre, no por
  capacidad declarada. El interruptor por capacidad llegará cuando haga
  falta de verdad (Spotify y su `audioGrafo: false`). (Llegó: ver «El
  interruptor de capacidades». El escondido por `null` sigue vivo para lo
  momentáneo, tal como se predijo aquí.)
- `elegirVideoVivo`/`relevoEnPagina` están DUPLICADAS del adaptador de YTM
  a propósito: cada adaptador es autónomo, y una telaraña de dependencias
  entre adaptadores sería peor que sesenta líneas repetidas. La historia de
  por qué existen vive en el de YTM.
- La confesión de andamio de la tanda: el fixture original ponía todos los
  señuelos DETRÁS del elemento bueno, y el guardia contra selectores
  des-anclados estaba en verde de adorno. Se descubrió al predecir la
  mutación M2, se movieron señuelos delante (el peor caso a propósito: el
  diagnóstico midió cuántos hay, no en qué orden) y de paso se corrigió un
  comentario del adaptador que afirmaba ese orden sin evidencia.
