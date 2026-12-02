# El clic ciego (el alternador solo se pulsa sabiendo)

**El peligro que quedó confesado.** `PlayerController.pause()` sin medio
hacía un clic ciego sobre el botón de reproducción de la página. Ese
botón es un ALTERNADOR: pulsarlo sin conocer el estado hace lo contrario
de lo pedido la mitad de las veces. En Spotify —donde el medio es `null`
SIEMPRE, medido en vivo— esa mitad era real: «pausar lo ya pausado»
ARRANCABA la música. Y el temporizador de apagado manda PAUSE al
expirar: música sonando de madrugada por haber pedido silencio.

**La regla nueva.** Un alternador solo se pulsa sabiendo que el estado
actual es EL CONTRARIO del pedido. Quien lo sabe es `isPagePlaying()`,
el método 37 del contrato, que existe exactamente para esto: en Spotify
lee el dibujo del botón (el icono de pausa significa «sonando», el de
play significa «pausado»); en YouTube Music y YouTube contesta
`undefined`, porque ahí la verdad es el `<video>` y las ramas sin medio
casi no existen. Con `undefined` el controlador SE ABSTIENE, por la
asimetría de los fallos: no obedecer deja las cosas como estaban;
pulsar a ciegas puede hacer lo contrario. Es la misma regla que el
botón de repetir con el modo ilegible: mejor no inventar. `TOGGLE_PLAY`
no necesita nada de esto — alternar es lo único que un alternador hace
bien a ciegas.

**Los dos errores que se cancelaban.** Al revisar quién manda PLAY y
PAUSE apareció que el botón de la ventana flotante
(`alternarReproduccion` en `pip.js`) calculaba el comando leyendo el
medio: una SEGUNDA COPIA de la decisión que el controlador ya toma
delante del `<video>`. En Spotify la copia además mentía —sin medio
elegía PLAY siempre, sonara o no— y solo funcionaba porque el clic
ciego del controlador degeneraba en alternador: dos errores
cancelándose. Arreglar solo el controlador habría ROTO el botón de la
ventana en Spotify. Ahora la ventana pide `TOGGLE_PLAY` (el botón ES un
alternador; pide alternar y quien sabe decide) y el popup se queda como
estaba a propósito: manda PLAY o PAUSE explícitos desde su estado
cacheado, que es lo correcto para un mando a distancia, y el
controlador ya verifica el estado fresco al ejecutar.

**Las pruebas** (cinco en `tests/unit/player-controller.test.js`, más el
CASO PEDIDO de `pip-atajos` que ahora espera `TOGGLE_PLAY` del espacio y
del botón por igual): un banco de Spotify con los TRES adaptadores
cargados como en el manifest, donde el estado de la página se cambia
escribiendo el dibujo del svg del botón — exactamente lo que
`isPagePlaying()` lee en vivo. PAUSE con Spotify ya pausado no pulsa
(el peligro reportado), PAUSE sonando pulsa una vez, PLAY sonando no
corta por accidente, PLAY pausado pulsa, y sin poder saber (YouTube
Music sin vídeo) PLAY y PAUSE se abstienen mientras `TOGGLE_PLAY` sí
pulsa.

**Las mutaciones, con confesión de recuentos.** Cinco mutantes, cinco
muertos: quitar la condición de `pause()` (2 fallos), quitar la de
`play()` (2 fallos), invertir el sentido en `pause()` (2 fallos,
clavados), devolver `alternarReproduccion` al cálculo viejo (1 fallo,
clavado) y `!== false` en `pause()`, que pulsa también con `undefined`
(1 fallo, clavado: solo la prueba de abstención distingue `=== true` de
`!== false`). Los dos primeros recuentos se predijeron en 1 y salieron
2: quitar la condición ENTERA muere por dos flancos, el peligro
reportado y además la abstención, porque sin condición también se pulsa
con `undefined`. El mutante murió de más, no de menos, y por eso se
anota en vez de esconderse.

**Verificado en vivo después**: probando el temporizador sobre un video
musical de Spotify, `isPagePlaying()` leyó bien el dibujo del botón
también en MODO VIDEO, en ambos estados (ver «El modo video, medido
después» en la sección del adaptador de Spotify). La regla del estado
contrario funciona en el modo que las mediciones originales no cubrían.
Y la validación de punta a punta llegó el mismo día: el usuario dejó el
temporizador de 15 minutos corriendo sobre Spotify real y al expirar la
música SE PAUSÓ — el escenario exacto que motivó la tanda, el que antes
podía arrancar la música de madrugada, observado funcionando en vivo.
