# El adaptador de Spotify (la tanda 3: el sitio donde el audio no está en la página)

La tanda 3 y última del plan multi-sitio: `src/content/spotify-adapter.js`,
el tercer firmante del contrato, para `open.spotify.com`. La evidencia:
CUATRO guiones de solo lectura (`tools/diagnostico/diagnostico-spotify.js` a `-4.js`)
que el usuario pegó en la consola sobre páginas reales, más DOS experimentos
de clic pedidos a propósito (los tres estados de repetir, los dos del
aleatorio). Ningún selector es una conjetura.

**El hallazgo que define el adaptador: el audio NO ESTÁ en el DOM.** Con
música sonando, dos pasadas midieron CERO elementos `<video>`/`<audio>` en
toda la página; la tercera encontró uno solo, y era el «Canvas» (un bucle
visual de 6,9 s, silenciado, en el panel lateral). Spotify reproduce el
audio fuera del árbol del documento. De ahí cae todo lo demás:
`getMediaElement()` devuelve `null` SIEMPRE (devolver el Canvas sería
mentir: está mudo, dura 7 segundos y no sabe nada de la canción),
`audioGrafo: false` (no hay elemento del que colgar un grafo, y con DRM
además saldría silencio), `videoPrestable: false` (lo único prestable sería
el bucle mudo), y el tiempo y el estado de reproducción salen de LA PÁGINA
o no salen.

**El método 37 del contrato nació aquí**: `isPagePlaying()`. En YTM y en
YouTube el `<video>` dice si suena; en Spotify lo dice el DIBUJO del botón
de play/pausa (el `aria-label` viene traducido, el path del SVG no): el
icono de pausa a la vista significa que suena, el de play que está pausado,
y un dibujo desconocido es `undefined`, nunca una mentira. Los otros dos
adaptadores lo firman devolviendo `undefined` a propósito —su `<video>` es
la verdad— y `metadata-reader` solo pregunta a la página cuando no hay
medio, convirtiendo el `undefined` en `false` con `=== true`.

**Lo que midió el diagnóstico** (y cómo lo esquiva el adaptador):

- **El tiempo es la TERCERA variante de la misma pregunta**: en YTM el
  `<video>` miente (acumula la cola) y la interfaz sabe; en YouTube el
  `<video>` sabe y la barra miente; en Spotify NO HAY `<video>` y la barra
  inferior es lo único que lo sabe. El transcurrido sale del TEXTO
  (`0:19` → 19, avanza de 1 en 1 s, medido) y nunca del `value` del
  `<input>`, que va cuantizado a saltos de 5000 ms (medido: texto «0:19»
  con `value=20000`). La duración sale del `max` del `<input>`, que está
  en milisegundos exactos (`max=161983` para la canción de 2:41), con el
  texto de reserva. `TrackTimeline` sin medio publica el tiempo de la
  página tal cual.
- **El aleatorio FANTASMA**: el botón existe, se ve y se clica, pero es el
  único de la zona de controles SIN `data-testid` (medido: 5 botones, 4
  con nombre) — se caza por esa ausencia, que es lo único estable que
  tiene. Y no lleva `aria-checked` ni `aria-pressed` en NINGUNO de los dos
  estados (medido con los dos clics del usuario): botón clicable, estado
  honestamente ilegible, `shuffleOn: undefined`.
- **Repetir, medido a tres clics**: `aria-checked` habla sin idioma y da
  `"false"` → NONE, `"true"` → ALL, `"mixed"` → ONE. La trampa esquivada:
  el `aria-label` describe el SIGUIENTE clic, no el estado («Repetir una
  canción» corresponde a ALL).
- **El `data-testid` del me gusta es TRAICIONERO**: `add-button` casó con
  el botón de guardar del álbum en una pasada y con ninguno en otra. La
  señal fiable es otra: el ÚNICO botón con `aria-checked` dentro de la
  ficha de «sonando ahora» (medido: 1). Sin «no me gusta» en el
  reproductor (medido), el estado solo tiene dos posiciones honestas:
  LIKE o INDIFFERENT.
- **La cola se separa por ESTRUCTURA, no por idioma**: el panel derecho
  trae DOS `<ul>` (medido: «Estás escuchando» con 1 fila y lo que viene
  con 12), pero esos rótulos llegan traducidos y las filas no llevan
  `selected` ni `aria-current` (medido: `null` en todas). «Seleccionada»
  es pertenecer al primer `<ul>`. El título va por su clase encore medida
  (`e-10860-line-clamp`, que rotará) con búsqueda estructural de reserva,
  y el envoltorio de artistas es el PADRE del primer enlace de la fila:
  su `textContent` ya trae «Nico Hernández, Banda Los Recoditos» con las
  comas puestas.
- **Las letras son una RUTA, no un panel**: 33 `lyrics-line` medidas con
  la vista `/lyrics` abierta, 0 con ella cerrada. Viven en divs sueltos y
  el lector nativo espera UN elemento con `\n`, así que el adaptador
  fabrica un portador sintético desconectado y reutilizado (el mismo truco
  que la carátula derivada de YouTube normal). El botón de letras lleva
  `aria-pressed` de verdad (medido «true» con la vista abierta), y esa es
  la tercera señal que ganó `isPanelOpen()` en el lector.
- **El Canvas LE ROBA el hueco a la carátula**: una pasada entera del
  diagnóstico sin ningún `cover-art-image` en la barra porque el bucle
  mudo ocupaba su sitio. En ese caso no hay elemento que devolver y la
  ventana cae a su carátula de reserva, que es la respuesta honesta.

**Las capacidades, con su evidencia**: `letras: true` (33 líneas medidas,
botón con `aria-pressed`), `cola: true` (2 `<ul>` medidos, 1 + 12 filas),
`repetir: true` (los tres estados a tres clics), `aleatorio: true` (existe
y se clica; su ESTADO es ilegible y así se publica), `meGusta: true` (botón
único con `aria-checked`), `videoPrestable: false` (en modo audio solo el
Canvas mudo; en modo video hay un `<video>` real pero con DRM medido — ver
el párrafo siguiente) y `audioGrafo: false` (el audio no está en el DOM:
no hay de dónde colgar un grafo).

**El modo video, medido después (2026-09-16).** Probando el temporizador
sobre un video musical («Cambiar a audio» visible), el usuario notó que la
ventana no mostraba el video, y se midió en vivo lo que las cuatro pasadas
originales —todas con música normal— no habían visto: en modo video SÍ hay
un `<video>` en el DOM, y no es el Canvas. Tres pasadas de consola: `blob:`,
2560×1080, sin silenciar, duración 164,36 s (la pista entera de 2:44),
colgado de `data-testid='video-player-npv'`… y con `mediaKeys` presente:
DRM (EME). Adoptar un `<video>` cifrado en otro documento rompe la sesión
de claves, así que el préstamo daría negro o parada: `videoPrestable`
sigue `false`, ahora POR CIFRADO MEDIDO y no por ausencia, y la carátula
en la ventana es lo declarado, no una regresión. La misma sesión dejó dos
verificaciones de regalo: en modo audio volvió a medirse CERO medios (la
evidencia original sigue vigente), y `isPagePlaying()` leyó bien el dibujo
del botón EN MODO VIDEO en ambos estados (sonando → prefijo de pausa,
pausado → prefijo de play): el botón de la barra inferior es el mismo en
los dos modos, y la regla nueva del clic ciego funciona también ahí. Lo
que se dejó a propósito sin hacer: devolver ese video desde
`getMediaElement()` encendería `medioEscribible` en modo video (saltos y
volumen directos, que el DRM no bloquea), pero las capacidades hoy son
fijas por adaptador y no por modo — es una tanda futura, no un arreglo de
pasada. (La tanda llegó: ver «El medio por modos».)

**El entorno de pruebas, tercera silla en la mesa**: el manifest carga los
TRES adaptadores en todos los sitios y elige el registro, así que
`tests/helpers/entorno.js` también carga los tres. El fixture
`spotify-sonando.html` reproduce el estado medido (canción sonando, cola
abierta, vista de letras abierta) con los señuelos delante del elemento
bueno y las letras de RELLENO (las reales no se copian). Once pruebas
nuevas, tres arreglos en la prueba del contrato (37 métodos, el adaptador
falso mudado a `musica.falsa.example` porque `open.spotify.com` ya tiene
dueño real, tres ids de serie) y siete mutaciones con los recuentos
clavados: 733 en verde.

**Lo que queda honestamente fuera.**

- **Los mandos que escriben sobre el medio están MUERTOS**: volumen,
  silencio, velocidad y arrastrar la barra escriben sobre un `<video>` que
  no existe. La ventana los sigue enseñando porque nadie consume
  `YTMPip.Capacidades` todavía — es el mismo suelto confesado en la tanda
  2, ahora con su primer caso real. Se confiesa en vez de esconderlo tras
  un arreglo no pedido. (Pedido y saldado después: ver «El interruptor de
  capacidades» y su capacidad octava, `medioEscribible`.)
- Sin espectro, sin ecualizador, sin velocidad: `audioGrafo: false` existe
  exactamente para esto, y esto es lo que declara.
- Una canción SIN letra se queda en «cargando» en vez de «no disponible»:
  la señal de Spotify es el `aria-label` traducido del botón («Parece que
  no tenemos la letra...»), y antes que leer español, no se sabe.
- Las líneas de letra van sin tiempos (`time: null`): la vista de Spotify
  no los expone al DOM, así que ni resaltado sincronizado ni saltar con un
  clic — igual que la ruta nativa de LyricFind en YTM.
- La confesión de andamio de la tanda: el guardia contra des-anclar el
  selector del me gusta estaba en verde de adorno (ningún `aria-checked`
  antes de la ficha en el fixture). Se descubrió al predecir la mutación
  M2 y se reforzó el fixture con el señuelo MEDIDO (el `add-button` de la
  página de álbum, con `aria-checked="true"`) antes de ejecutar ninguna
  mutación.
