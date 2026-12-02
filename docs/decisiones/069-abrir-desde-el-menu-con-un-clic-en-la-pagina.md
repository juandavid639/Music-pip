# Abrir desde el menú con un clic en la página (la tanda AZ)

El autor, con una captura del menú: al pulsar «Abrir ventana flotante» le
mandaba a abrirla en la página («Pulsa el botón PiP de la página de
música»). Abrirla desde el menú **no se puede**:
`documentPictureInPicture.requestWindow()` exige un gesto en la propia
página, y el clic del menú ocurre en la extensión (lo demostró en su día el
error del usuario, ver el comentario de `abrirPipDesdeElNavegador`).

Lo más cerca que se llega: el service worker trae la pestaña musical al
frente (pestaña activa y su ventana enfocada) y le pide
`PipView.esperarClicParaAbrir()`. La página entera se vuelve el botón: una
capa oscura con la tarjeta roja «Haz clic para abrir la ventana flotante».
El siguiente clic, caiga donde caiga, abre la ventana. La capa se lo traga,
así que no pausa el vídeo ni abre un enlace. También con Intro o Espacio,
Esc la quita, y se va sola a los 15 segundos. El menú dice «Haz clic en la
página de música para abrirla» y se cierra solo. Si la capa no se puede
poner, el botón PiP parpadea como antes.

**Medido con Playwright** contra YouTube real: la capa aparece y un clic en
la página abre la ventana. Una sorpresa: en el Chromium de Playwright el
menú abre la ventana **directamente** (`"opened"`), porque el Chromium
automatizado no exige el gesto. El camino bloqueado que vio el autor no se
puede reproducir ahí; la capa se probó llamando a la función del service
worker. **No medido**: el recorrido entero en el Chrome del autor.
