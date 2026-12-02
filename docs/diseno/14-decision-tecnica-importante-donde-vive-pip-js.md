# Decisión técnica importante: dónde vive `pip.js`

La API `documentPictureInPicture` crea una ventana nueva cuyo `document` se puebla
manipulando el DOM desde el contexto que la abrió. Un `<script src="...">` cargado
**dentro** de esa ventana correría en un realm sin acceso a `chrome.runtime`. Por eso
`src/pip/pip.js` se inyecta como content script más en `music.youtube.com` (mismo
mundo aislado que `content-script.js`) y construye/actualiza el `document` de la
ventana PiP directamente vía DOM, cargando `pip.html`/`pip.css` como recursos web
accesibles (`fetch` + `<link>`).

## Y cuándo llega: solo al abrir la ventana (carga perezosa, 1.5.0)

`pip.js` y lo que solo pinta dentro de la ventana (`paleta.js`, `color-fuente.js`,
`formas-espectro.js`, `iconos.js`, `audio-spectrum.js`) eran casi la mitad de lo que
se inyectaba en **cada** pestaña de YouTube o Spotify, aunque nadie abriera la ventana.
Ya no van en `content_scripts`: la lista vive en `CONSTANTS.ARCHIVOS_DE_VENTANA` y el
service worker los inyecta en el mismo mundo aislado cuando hace falta.

- En la página desde el principio queda `src/content/lanzador.js`: el botón PiP, la
  capa de «clic para abrir» y un `PipView` provisional que guarda el último estado y el
  modo degradado hasta que llega el de verdad (que los recoge al cargarse).
- El clic en el botón pide la ventana (`CARGAR_VENTANA`) y, cargada, llama a
  `requestWindow()`. La activación transitoria del clic dura unos segundos y no se
  gasta por esperar; el viaje al service worker son milisegundos. Aun así se adelanta:
  pasar el ratón por el botón (o darle el foco) ya precarga, y el icono, el menú y el
  atajo cargan la ventana **antes** de tender la capa.
- Lo que suena con la ventana cerrada (ecualizador, temporizador, memoria por canción,
  lectura del estado) sigue en el manifiesto.
- `pip.js` se niega a cargarse dos veces en el mismo mundo.

## `pip.js` por partes

`pip.js` pasaba de las 5000 líneas. Lo que no depende de la ventana se ha sacado a
archivos propios, que se cargan con ella y antes que `pip.js`:

- `src/pip/calculos.js` (`YTMPip.PipCalculos`): las cuentas puras — densidad y
  maquetación por tamaño, tamaño inicial, opacidad, tema, barra de tiempo, línea activa
  y recorrido de la letra, ciclo de velocidades y del temporizador.
- `src/pip/atajos.js` (`YTMPip.PipAtajos`): qué tecla hace qué y cuándo una pulsación no
  es nuestra (`atajoPara`, `focoDe` y sus tablas). El cableado (`ACCIONES`,
  `manejarAtajo`) sigue en `pip.js`.

`pip.js` las recoge con sus nombres de siempre, así que ninguna llamada cambió. Lo que
queda en `pip.js` comparte estado (la ventana, el `<video>` prestado, la letra pintada)
y separarlo pide antes un objeto de estado común: es el siguiente paso, no este.
