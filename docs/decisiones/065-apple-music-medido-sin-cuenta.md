# Apple Music, medido sin cuenta (la tanda AY)

Al autor no le funcionó Deezer y pidió probar Apple Music, sin quitar el
código de Deezer. Se midió music.apple.com en el navegador integrado, **sin
cuenta**: Apple Music deja oír avances de 90 segundos sin iniciar sesión.

- **Hay un `<audio>` de verdad**: el avance, servido desde el CDN de iTunes.
  También hay un `<video>`, pero es la **carátula animada** del álbum, no la
  música. El adaptador toma siempre el `<audio>` y nunca presta el vídeo.
- **Escribir en el `<audio>` funciona**: `currentTime` 65 → 10 (la barra
  de la página lo siguió) y `volume` 0,5 → 0,3. Por eso `medioEscribible`:
  saltos, volumen y velocidad van al elemento, como en YouTube, sin clics
  sintéticos.
- **Sin Web Audio**: el avance es de otro origen sin CORS, así que medirlo
  daría silencio. Con cuenta, el audio entero lleva DRM. `audioGrafo: false`
  apaga el ecualizador (la puerta de la tanda V ya lo hacía). El espectro y
  el latido **no la miraban**: `puedeMedirse` de `audio-spectrum.js` ahora
  también la consulta. Sin eso, el halo se quedaría quieto sin decir por qué.
- El título y la línea «Artista — Álbum» van en marquesinas, y **cada texto
  sale dos veces** para el desplazamiento. El adaptador toma el primero y
  rehace «Artista • Álbum», que el lector de metadatos ya sabe partir.
- La carátula va en el `srcset` del `<source>` de un `<picture>` (40 y 80
  px); el `src` del `<img>` se queda en un gif de 1×1. Se toma la del
  `srcset` y se pide a 600×600. (La primera versión leía el `<img>` y daba
  el gif: lo destapó la prueba con Chromium real.)
- **Reproducir y pausar son dos botones** que están siempre en el DOM; el
  que no toca lleva `aria-hidden="true"`. El adaptador toma el visible (la
  primera versión tomaba siempre el de reproducir, también sonando).
- El progreso es un `input[role=slider]` **dentro de un shadow root**. Con
  el `<audio>` a mano no hace falta leerlo.
- **En avances la barra solo tiene reproducir/pausar** (y la insignia
  «Avance»): no hay siguiente, anterior, repetir ni aleatorio. La salud de
  la tanda AK echaría en falta «siguiente» y avisaría de «El sitio cambió»
  cuando no ha cambiado nada. Por eso el registro acepta un método opcional
  del adaptador, `piezasNoVitalesAhora()`. Apple Music devuelve
  `["getNextButton"]` mientras esté la insignia de avance; fuera de un
  avance, la falta sí se avisa. Quien no lo implementa exige todas las
  piezas, como siempre.
- Siguiente y anterior, con suscripción, **no se midieron**. Se buscan por
  su etiqueta («next»/«siguiente», «previous»/«anterior») dentro de los
  mandos. Repetir, aleatorio, me gusta, cola y letra no se ofrecen hasta
  medirlos.

Es un tercer sitio opcional en `SITIOS_OPCIONALES` (`music.apple.com`), con
su nota en Preferencias. Política y ficha lo nombran.
`tests/fixtures/applemusic-sonando.html` reproduce lo medido.
`adaptador-apple-music.test.js`: 11 pruebas. Una más en
`espectro-y-grafo.test.js` para la puerta. Mutación
(`tools/mutar/mutar-tanda-ay.js`): 10 de 10, recuentos exactos. Uno de la
tanda AV (recursos de la ventana en SoundCloud) se reancló en su vecino de
delante, que ya no se mueve.

**Medido después con la extensión de verdad** (el autor dijo que no le
aparecía). Chromium limpio de Playwright, con la extensión cargada y
music.apple.com concedido. El script se registra y el botón PiP aparece.
Con un avance sonando, el estado trae título, artista, álbum, tiempo,
«sonando» y ninguna pieza en falta. Pausar y reanudar con el botón que
elige el adaptador funciona, y la ventana flotante se abre con canción,
carátula y estilos. Esa prueba destapó los dos fallos de arriba (el gif de
1×1 y el botón oculto). Sin cuenta, Apple tapa la página con un aviso de
suscripción que también tapa el botón PiP: hay que cerrarlo con la X. El
«Play» grande del álbum no suena sin cuenta; las filas «Preview» sí.

**No medido**: cualquier cosa con suscripción (canción entera,
siguiente/anterior, DRM).
