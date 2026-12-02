# Qué hace Music PiP, función a función

*(Era el principio del README hasta la reorganización de la 1.5.0: la presentación
y la lista completa de lo que hace, con las notas de cómo llegó a hacerlo.)*

Extensión de Chrome (Manifest V3, no oficial, no afiliada a Google/YouTube) que abre una
ventana flotante (Document Picture-in-Picture) para controlar YouTube Music, YouTube y
Spotify: portada, título, artista, progreso, controles de reproducción y letras (solo
las que la propia página ya muestra en pantalla, sean del sitio o de Better Lyrics).

*(Aquí ponía «para controlar YouTube Music» a secas, escrito antes de que llegaran
YouTube y Spotify; lo encontró la auditoría del 2026-09-28 junto con los demás datos
caducados de esta página, corregidos en la tanda X.)*

*(Se llamaba «YouTube Music PiP». El nombre se acortó al preparar la publicación,
por dos motivos: llevar una marca ajena en el nombre es la causa de rechazo más
previsible que tenía el paquete, y el plan es ampliarlo más allá de YouTube Music.
La marca sigue apareciendo en la descripción, que es donde describe con qué
funciona y no qué es. El cambio tocó seis archivos; abajo está por qué eso no se
puede arreglar y sí se puede sujetar.)*

## Estado actual

Publicada en la Chrome Web Store (la 1.0.0 el 2026-09-25; lo que ha cambiado desde
entonces está en `CHANGELOG.md`), en JavaScript plano sin paso de build. Nació como
prototipo de la Fase 1 del documento de arquitectura, y esta lista es la de aquel
backlog de prioridad crítica, ampliada tanda a tanda:

- Manifest V3, permisos mínimos de verdad (`storage`, `scripting`, y permiso de host
  solo para los tres sitios: `music.youtube.com`, `www.youtube.com` y
  `open.spotify.com`). *(Ponía «solo para `music.youtube.com`», de antes de la
  tanda multi-sitio.)*

  *(Aquí ponía además `activeTab`. Se pedía y no se usaba en ninguna línea de
  código: aparecía solo en el manifiesto. Todo el acceso a pestañas pasa por
  `chrome.tabs.query({ url: … })` filtrando por `music.youtube.com`, que lo cubre
  el permiso de host. Un permiso que sobra no rompe nada —por eso llevaba ahí
  desde el primer día— pero en la ficha de la tienda hay que justificar cada uno
  por escrito, y no hay forma de justificar el que no se usa.)*
- Detección de la pestaña de YouTube Music desde el service worker.
- Lectura de metadatos (título, artista, álbum, portada, tiempo/duración) vía
  `youtube-music-adapter.js`, con selectores por prioridad (accesibilidad → rol →
  elemento nativo → atributo estable → clase CSS).
- Apertura de la ventana Document PiP con fallback a una ventana emergente normal
  cuando la API no está disponible.
- Reproducir/pausar, anterior/siguiente, adelantar/retroceder 10s.
- Sincronización automática al cambiar de canción vía `MutationObserver` (debounced).
- Manejo básico de desconexión (cierre/pérdida de la pestaña).
- Preferencias efectivas: todas las opciones de `src/options/` se aplican de
  verdad en la ventana PiP (segundos de seek, tema claro/oscuro, tamaño inicial,
  sección abierta por defecto, mostrar/ocultar letras, mostrar/ocultar vídeo,
  transparencia mientras suena, ecualizador, y las cuatro del espectro: número
  de barras, velocidad de caída, altura y color) y se propagan en vivo vía
  `chrome.storage.onChanged`, sin reabrir la ventana.

  *(Aquí ponía «las once opciones». Eran doce cuando alguien se molestó en
  contarlas. Un número en la prosa envejece en cuanto se añade una preferencia
  y nadie vuelve a leer esta línea, así que se ha quitado el número en lugar de
  corregirlo.)*
- Vídeo real en la ventana flotante, barra de progreso arrastrable, y controles de
  volumen, "me gusta", repetir y aleatorio.
- Botón para alternar entre el vídeo y la carátula sin tocar la música ni las
  preferencias guardadas; en canciones sin vídeo, ese mismo botón cambia entre
  la carátula y la letra a pantalla completa sobre la portada difuminada.
- Letra sincronizada e interactiva cuando la página da los tiempos (Better
  Lyrics): línea actual resaltada, adelanto de los versos siguientes,
  autodesplazamiento, clic para saltar, y modo karaoke (carátula + letra) cuando
  la canción no tiene vídeo.
- Modo «sólo carátula» (botón `Aa`): quita el título y el artista y la imagen se
  queda con el hueco que dejan.
- Espectro de la música sacado del audio real con `captureStream()`, sin tocar la
  reproducción. El botón sólo aparece si la pista se puede medir.
- **Iconos propios en SVG** en lugar de emoji, en la ventana flotante y en el
  menú de la barra: mismo trazo para todos, medidos en `em` (así el sistema de
  densidades sigue mandando) y pintados con `currentColor`, que es lo que hace
  que `:hover` y los estados encendidos por fin se vean.
- **Velocidad de reproducción** en la fila de extras: 1× → 1,25× → 1,5× → 0,75×
  y vuelta a empezar, con corrección de tono. El botón enseña la velocidad que
  de verdad tiene el `<video>`, no la última que se pidió.
- **Temporizador de apagado** (botón con luna): la música se pausa sola pasado
  el plazo —15, 30 o 60 minutos, y el cuarto clic lo quita—. Mientras está
  puesto, el botón deja la luna y enseña los minutos que quedan («29′»). El
  plazo es de reloj de pared: pausar a mano no lo congela, y muere con la
  pestaña, que es justo lo que significa «apaga *esta* música».
- Con la letra a pantalla completa, los controles se superponen y se apartan
  solos igual que sobre el vídeo, y el espectro se queda abajo del todo: la letra
  ocupa la ventana entera y nada le come sitio en reposo.
- Espectro en modo **RGB**: el arcoíris repartido por las barras y girando
  despacio, como los ventiladores de un ordenador gamer.
- Espectro con **paleta propia**: de 2 a 5 colores elegidos a mano, repartidos a
  lo ancho del primero al último e interpolados en HSL, con vista previa en la
  página de opciones pintada por la misma función que pinta las barras.
- El espectro arranca **desde el fondo de la ventana**, no desde el fondo del
  cuerpo, así que la altura en % significa por fin lo que dice.
- **Los mandos se apagan solos** a los tres segundos sin actividad —botones y
  barra de progreso, en todas las vistas— y vuelven con el ratón o con el
  teclado.
- Atenuación de la ventana **mientras suena la música** (0–80 %), configurable, y
  que se deshace sola al pausar.
- **Atajos de teclado** en la ventana flotante: espacio o `K` pausan, flechas
  izquierda/derecha (o `J`/`L`) mueven la canción los segundos configurados,
  flechas arriba/abajo suben y bajan el volumen de cinco en cinco, `N` y `P`
  cambian de canción y `M` silencia. Ninguno le quita la tecla a quien ya la
  tenía: si el foco está en un campo de texto, en un deslizador o en un botón,
  manda el navegador.
- **Ecualizador de cinco bandas** (60 Hz, 250 Hz, 1 kHz, 4 kHz, 12 kHz), con
  cuatro ajustes hechos —«Plano», «Más graves», «Voz», «Nocturno»— y los cinco
  mandos a mano en Preferencias. Viene **apagado**, y eso no es timidez:
  encenderlo cruza `createMediaElementSource()`, que es una puerta de un solo
  sentido, y nadie que sólo quería una ventana flotante debería cruzarla sin
  pedirlo. El botón 🎛 de la ventana enciende y apaga, y su etiqueta dice cuál
  está puesto («Ecualizador: Más graves»), no sólo que está encendido.
- **Y se ve la forma del ajuste**: al lado del botón, cinco barritas con una
  raya en el cero —las que suben salen de la raya, las que bajan cuelgan de
  ella— y los decibelios exactos al pasar el ratón. Hace falta porque el nombre
  puede contar lo contrario de lo que hace: «Más graves» tiene los 60 Hz a cero.
- **El ecualizador no revienta la señal.** Subir bandas satura, así que la
  entrada se baja antes de entrar al filtro, en la cantidad exacta que va a
  subir el pico. Medido, no supuesto: con el arreglo puesto, el preset «Más
  graves» activa el limitador el **0 %** del tiempo; sin preamplificar, el
  **99 %**. La cifra sale de `tools/diagnostico/diagnostico-limitador.js`.
- **El ecualizador se puede fijar a una canción** (botón con chincheta junto a
  las barritas): fija el ajuste que suena a la canción actual y, cada vez que
  esa canción vuelva, se pone solo; al llegar la siguiente sin fijar se
  devuelve el que había. Si en medio el usuario toca el ecualizador, manda él:
  la máquina sólo deshace lo que consta que puso ella. Recuerda hasta 200
  canciones y sobrevive a cerrar la pestaña.
- **La imagen late con los graves** (botón propio, junto al del espectro): crece
  un pelín cuando el bombo pega, y sólo cuando pega. Se mide contra una
  referencia que se mueve, así que una canción masterizada baja late igual que
  una alta. Vale para la carátula **y para el vídeo**, con la misma medida y la
  misma curva; el vídeo late menos porque se ve entero y el mismo porcentaje le
  recortaría cara y subtítulos.
- **El menú de la barra no es una caja gris.** Lleva la carátula difuminada de
  fondo con su velo, así que cambia con la música; el botón de reproducir es el
  grande y de color y los de anterior/siguiente acompañan; y un punto verde junto
  a la frase de estado contesta de un vistazo la primera pregunta, *¿me está
  viendo YouTube Music?*. Sin pestaña se apagan **los cuatro** botones, y se ve
  que están apagados.
- **La ventana recuerda su tamaño**: el desplegable "Tamaño al abrirla" de las
  opciones tiene una tercera respuesta, «Como la dejé la última vez». El tamaño se
  anota siempre al soltar el borde y al cerrar, se elija o no esa opción.
- **Las Preferencias están escritas para quien usa la extensión**, no para quien
  la escribió: tarjetas por tema en vez de una columna de veintitantas filas
  iguales, cada ajuste con una línea que dice para qué sirve, y los nombres en
  palabras de quien oye música («Cómo bajan las barras», no «Velocidad de caída
  (1 lenta — 60 brusca)»). El rojo es el mismo que el del menú y el de la ventana,
  que antes eran dos.

## Estructura

Ver `manifest.json` y la carpeta `src/` (background, content, pip, popup, shared,
options). La lógica específica de cada sitio está encapsulada en su adaptador
—`src/content/youtube-music-adapter.js`, `src/content/youtube-adapter.js` y
`src/content/spotify-adapter.js`—, para poder actualizarla sin tocar el resto;
los tres firman el contrato de `src/content/adapter-registry.js` y es el
registro quien publica `YTMPip.Adapter` según el `hostname`.
