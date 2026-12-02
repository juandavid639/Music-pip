# El vídeo abandonado: por qué "siguiente canción" lo arreglaba

Lo anterior arreglaba lo que se *pintaba*, pero no explicaba lo que se estaba
*leyendo*. La captura que llegó después fue la prueba decisiva: la barra
flotante **llena del todo** mientras la página marcaba `0:16 / 3:29`.

Como el tiempo y la duración salen los dos del **mismo** elemento (ver
`MetadataReader.read`), una barra llena no puede significar "vamos retrasados".
Sólo puede significar que estábamos leyendo el último fotograma de la canción
anterior, congelado.

La causa: al encadenar, YouTube Music **se fabrica un `<video>` nuevo** y
abandona el anterior sin avisar. El nuestro seguía siendo el prestado a la
ventana flotante, y `getMediaElement()` lo daba por bueno comprobando
`borrowedMedia.isConnected`. Esa comprobación llevaba un comentario diciendo que
servía para descartar un vídeo destruido, y no servía para nada: el elemento
prestado vive en el documento de la ventana flotante, donde `isConnected` es
**siempre** `true`. No podía ser falsa mientras el préstamo estuviera vigente.
La prueba que la "cubría" pasaba porque usaba un `<video>` creado y nunca
insertado, una situación que no se da.

El elemento abandonado ya no emite `timeupdate`, y con él se paraba el bucle
entero. Eso explica el síntoma más raro del informe —*"si le doy siguiente
canción ahí se vuelve a reiniciar"*—: `handleCommand` fuerza un
`scheduleUpdate()` a mano, así que ese botón concreto era lo único que revivía
la ventana.

Dos arreglos:

- Lo que delata el préstamo caducado ya no es `isConnected`, sino que la página
  vuelva a tener un `<video>` propio: sólo puede ser uno nuevo, porque el suyo
  nos lo habíamos llevado.
- `attachMediaListeners()` se **muda** al elemento nuevo en vez de acumularse.
  Antes se suscribía con una flecha anónima creada dentro del bucle, lo que hace
  la suscripción irreversible: `removeEventListener` necesita la misma
  referencia y esa referencia se perdía. Cada cambio de canción dejaba otro
  juego de cinco suscripciones sobre un elemento muerto.

Esto se prueba en `tests/integration/encadenado.test.js`, con el content script
realmente en marcha: no llama a ninguna función directamente, sino que monta la
situación (vídeo viejo prestado y terminado, vídeo nuevo en la página) y observa
los mensajes que emite el bucle, que es justo lo que se rompía.

## …y aun así seguía congelado: el cadáver ganaba el selector

Con todo lo anterior arreglado, el fallo **seguía apareciendo**. Detectar el
relevo no bastaba, y la razón es incómoda:

`syncVideoMode()` detectaba el vídeo nuevo y llamaba a `returnVideo()`, que
devuelve el prestado a su **posición original** — que está *antes* del nuevo en
el orden del documento. Nuestro propio selector (`ytmusic-player video`) se queda
con el primero que encuentra. Así que acto seguido `borrowVideo()` **volvía a
prestarse el cadáver** y la ventana quedaba exactamente igual de congelada. El
arreglo se deshacía a sí mismo en la misma pasada. Y de propina, la página
acumulaba un `<video>` huérfano por cada canción encadenada.

Ahora, cuando YouTube Music ya se ha fabricado otro, el prestado **se tira**
(`discardVideo()`) en vez de devolverse. Devolverlo sólo tiene sentido cuando
sigue siendo el suyo.

Al separar las dos salidas apareció una trampa que conviene dejar señalada:
`returnVideo` estaba registrado *directamente* como manejador de `pagehide`. Si
se le hubiera añadido un parámetro `descartar`, habría recibido el `Event` — que
siempre es *truthy* — y **una simple recarga de pestaña habría dejado a YouTube
Music sin reproductor**. Por eso son dos funciones con nombre y no un booleano, y
por eso el `addEventListener` lleva una flecha que la llama sin argumentos.

Honestidad sobre la cobertura: el hecho que obligaba a tirarlo estaba fijado en
una prueba propia — *"un `<video>` muerto reinsertado gana el selector"* — cuya
afirmación se ha **invertido** desde entonces (ver la siguiente sección). El
cableado de `discardVideo()` dentro de `syncVideoMode()` **no** tiene prueba
automática, porque necesitaría una ventana Document PiP real, que jsdom no
tiene. Esa parte está verificada leyendo el código, no ejecutándola.

Dos cosas que la verificación por mutación corrigió sobre la marcha:

- La prueba de "no se re-suscribe si el vídeo no ha cambiado" **no fallaba** al
  quitar la guarda. Contaba suscripciones vivas, y la baja y el alta se compensan
  en el mismo tick: medir el saldo no distingue "no se hizo nada" de "se deshizo
  y se rehizo". Ahora cuenta movimientos.
- Se había añadido un `scheduleUpdate()` al mudarse de elemento. Quitarlo no
  rompía ninguna prueba, así que se fue a mirar por qué: los dos únicos sitios
  que llaman a esa función ya lo hacen justo después. Era código que parecía
  prudente y no hacía nada; se quitó en vez de dejarlo.

## Tercera aparición: el cadáver que YouTube Music deja en su propia página

El fallo volvió una tercera vez — *"se sigue presentando el problema de que se
junta el tiempo entre canciones, pensé que ya se habia arreglado"* — y la
captura traía el dato que faltaba: el **título ya era el de la canción nueva**
con la barra clavada casi llena, mientras la página marcaba `0:18 / 3:51`. El
título actualizado descarta que el bucle esté parado (eso era el fallo
anterior): el render corre, pero **lee el tiempo de otro elemento**.

Los dos arreglos anteriores compartían un supuesto: que el cadáver era *el
nuestro* — el vídeo que la ventana flotante tenía prestado. Por eso no cubrían
el modo carátula, donde no hay préstamo ninguno: el `<video>` nunca sale de la
página. Al encadenar pistas, YouTube Music a veces **abandona el elemento de la
canción anterior en su propio DOM**, delante del nuevo, y nuestro adaptador se
quedaba con el primero que encontrara el selector. `discardVideo()` no podía
ayudar: sólo tira cadáveres fabricados por nosotros, y éste es de YouTube Music.

El arreglo cambia la pregunta del adaptador: ya no "¿cuál es el primer `<video>`
de la página?" sino "¿**cuál de todos** está vivo?" (`elegirVideoVivo`). Se
recogen todos los candidatos —respetando la prioridad entre selectores, para que
el `video` a secas del final no cuele un elemento de otra parte de la página— y
se elige por este orden:

1. Uno que esté **reproduciendo** (ni pausado ni terminado) gana siempre.
2. Si no, uno que **no haya llegado al final**: pausado a mitad de canción es el
   usuario con la pausa puesta; parado al final (con medio segundo de margen,
   porque los reproductores casi nunca llegan al último milisegundo) es un resto
   de la pista anterior.
3. En empate, el **último en orden de documento**: YouTube Music añade los
   elementos nuevos después de abandonar los viejos.

Un vídeo recién creado sin metadatos (`duration` aún `NaN`) **no** cuenta como
terminado: está empezando, no acabando, y declararlo cadáver sería devolver al
muerto justo en el peor momento.

Esto invirtió la afirmación de una prueba existente: *"un `<video>` muerto
reinsertado gana el selector"* pasó a *"YA NO gana"*. `discardVideo()` se queda
de todas formas — evita acumular un `<video>` huérfano por canción encadenada, y
no obligar al adaptador a adivinar es una defensa más.

## Cuarta aparición, y por fin la pregunta correcta: por qué la letra nunca se congeló

Tampoco bastó. Volvió, y esta vez también **con vídeo**. Dos capturas: la página
por `2:13 / 3:10` y por `0:11 / 5:00`, la barra flotante casi llena en las dos, y
—el dato que lo cambió todo— **la carátula de la ventana ya era la de la canción
nueva**. El render corre. La barra no.

Llegados a la cuarta vez, la pregunta útil dejó de ser "¿qué eslabón se rompió
esta vez?" y pasó a ser otra: **¿por qué la letra sincronizada nunca se congela?**
El propio usuario lo había dicho sin darle importancia: *"va sincronizado
perfecto"*. Misma ventana, mismo `<video>`, mismo instante — y una de las dos
cosas siempre funciona.

La respuesta estaba en el código, en la asimetría entre dos funciones a 100
líneas de distancia:

- El resalte de la letra lee `currentTime` **directamente del `<video>` cada
  300 ms**. Un eslabón.
- La barra se alimentaba **sólo de los mensajes del content script**. Cuatro
  eslabones: acertar con el `<video>` vivo → tener los listeners puestos en *ese*
  elemento → que el mensaje se envíe → que llegue.

Los tres arreglos anteriores fueron, cada uno, un parche a un eslabón distinto de
esa cadena de cuatro. Todos correctos, todos insuficientes por el mismo motivo:
mientras la barra dependa de que los cuatro aguanten, **siempre habrá una quinta
forma de romperla**.

Así que la barra ahora tiene el mismo latido que la letra: cada 300 ms lee el
`<video>` que suena y se repinta. Deja de importar cuál de los cuatro eslabones
falle — la barra se repara sola en 300 ms. El estado por mensajes sigue existiendo
para lo que sí necesita (título, carátula, "me gusta", letra), que no se puede
leer de un `<video>`.

Un solo temporizador para las dos cosas, y un solo sitio que pinta barra y
contador (`paintTimeline`), porque la invariante *"el contador y la barra nunca se
contradicen"* no sobrevive a dos copias del mismo cálculo — que es exactamente
como se rompió la primera vez.

De paso cayó una trampa con el mismo síntoma: `change` en un `<input type=range>`
**sólo se dispara si el valor cambia**. Un clic sobre el pulgar donde ya estaba
dejaba la bandera `seeking` en `true`, y con esa bandera colgada el render deja de
tocar la barra *y el contador* — barra congelada durante el resto de la canción,
por un camino completamente distinto. Ahora `pointerup` y `pointercancel` también
terminan el arrastre.

**Y esta vez hay pruebas.** Lo que permitió que el fallo volviera tres veces es
que nada dentro de la ventana flotante estaba probado: abrir una de verdad exige
`documentPictureInPicture`, que jsdom no tiene, así que cada arreglo se
"verificaba" leyéndolo. `tests/unit/pip-latido.test.js` monta los elementos sobre
un documento normal y ejercita el latido, incluida la reproducción exacta de la
captura: se le entrega a la ventana un estado con el final de la pista anterior,
se comprueba que la barra queda casi llena, y se exige que un solo tick la
devuelva a `0:11 / 5:00`.

La verificación por mutación encontró aquí un hueco que yo no había visto:
cambiar `getMediaElement()` por `getPageMediaElement()` en el latido **no rompía
ninguna prueba**, y era precisamente el caso del último reporte — en modo vídeo el
elemento vive en el documento de la ventana flotante y desde la página no se ve.
Esa prueba existe ahora porque la mutación sobrevivió, no porque se me ocurriera.

## Quinta aparición: la que provoqué yo

Volvió. Y la captura descartaba de entrada todo lo anterior: la ventana marcaba
**`7:46 / 9:00`** y YouTube Music iba por **`0:35 / 3:40`**. Fijarse en la
**duración**, no en el tiempo. Una barra congelada conserva la duración de su
canción; que estuviera mal significa que el número no venía de una barra parada
sino de **otro `<video>`, leído en vivo**. El latido funcionaba. Le estaba
preguntando al elemento equivocado.

El culpable era una regla que había escrito yo en el tercer arreglo:

> si la página tiene un `<video>` distinto del prestado, el prestado ya no vale

Sonaba impecable —el nuestro nos lo llevamos a la ventana, luego cualquier otro
tiene que ser el nuevo— y le faltaba un caso: **el `<video>` que queda cuando el
usuario se salta una canción por la mitad**. Ése ni es el nuestro ni es el que
suena, y como no había llegado a su final, ninguna comprobación lo rechazaba.

El error de fondo es una asimetría que había puesto al revés. *"Terminado"* hay
que exigírselo **al nuestro para soltarlo**, no al de la página para descartarlo:
«el de la página no ha terminado, luego está vivo» da por bueno cualquier cadáver
que se quedó a la mitad. Ahora abandonar el préstamo exige una prueba de verdad —
que el candidato de la página esté **sonando**, o que nuestra pista haya
**terminado**.

Y había una segunda mitad, más cara, que explica el recuadro negro de la captura:
esa misma regla estaba escrita **dos veces**, una en el adaptador y otra dentro de
`syncVideoMode()`. La copia de `pip.js` no se limitaba a leer mal el tiempo:
llamaba a `discardVideo()`, que no devuelve el elemento sino que lo **borra**. Es
decir, tirábamos el `<video>` que estaba sonando para quedarnos con el cadáver, y
el cadáver no tenía fotogramas que enseñar. Hoy hay una sola regla
(`Adapter.getReplacementFor`) y `pip.js` la consulta en vez de reimplementarla.

La lección, que es la misma de la primera aparición con otro disfraz: **una regla
duplicada en dos archivos no es una regla, son dos** — y aquí la que leía y la que
borraba discrepaban. `tests/unit/pip-video.test.js` existe para eso: prueba la
mitad de `pip.js`, que hasta ahora no ejercitaba nadie. Al mutarla para devolverle
su copia privada de la regla, la única prueba que la mata es una de ese archivo
nuevo.

## Sexta aparición: la respuesta estaba en el primer mensaje

Volvió otra vez, y esta vez el usuario no se limitó a reportarlo: lo **diagnosticó**.

> «Lo que yo entiendo es que se están sumando los tiempos, o sea el vídeo anterior
> duraba 3:36 y este nuevo vídeo dura 3:18 entonces la barra se va sumando.»

Tenía razón, y la captura lo demuestra con aritmética de una línea. La ventana
marcaba **`5:12 / 6:54`** mientras YouTube Music iba por **`1:35 / 3:18`**, y la
canción anterior duraba **`3:36`**:

```
3:36 + 3:18 = 6:54     la duración era la SUMA de las dos
5:12 - 1:35 = 3:37     el tiempo llevaba dentro la pista anterior
```

No era el `<video>` equivocado. **YouTube Music reutiliza el mismo `<video>` y le
va añadiendo las pistas a la misma línea de tiempo** — así consigue el encadenado
sin cortes. `currentTime` y `duration` son acumulados **de toda la cola**. Su
propia barra muestra 3:18 porque le resta el desplazamiento de lo ya sonado.

Es decir: los cinco arreglos anteriores discutieron **a cuál** de los `<video>`
preguntar. Ninguno comprobó si la pregunta tenía sentido. Y no tenerlo era
comprobable desde el primer día: bastaba sumar los dos números de una captura.

Lo que más incomoda de esta es que el usuario lo había dicho literalmente en su
primer mensaje —*«se junta el tiempo entre canciones»*— y yo lo leí como *«se
congela»* durante cinco iteraciones. Se juntaba. Ésa era la palabra exacta.

El arreglo es `src/content/track-timeline.js`, la única fuente de tiempo del
proyecto a partir de ahora:

- La **duración** de la pista sale siempre de la interfaz de YouTube Music
  (`aria-valuemax` del deslizador, y el texto `1:35 / 3:18` como respaldo), que es
  la única que la sabe.
- El **transcurrido** se calcula como `currentTime - desplazamiento`, no leyendo
  la página directamente: la página publica segundos enteros y la barra iría a
  saltos de un segundo.
- El **desplazamiento se guarda** y sólo se recalcula cuando cambia de verdad
  (cambio de pista o salto del usuario). Recalcularlo en cada lectura haría que el
  redondeo de la página lo moviese y el contador **temblaría hacia atrás**.
- Sirve en las dos direcciones: para saltar al minuto 2 de la canción hay que
  escribir `desplazamiento + 120` en el `<video>`, no 120. Y el acotado del salto
  es contra la **duración de la pista**, porque acotar contra la del `<video>`
  dejaba que un salto adelante cerca del final aterrizase en la canción siguiente.

Si Google se lleva por delante las dos fuentes de la página, se cae al `<video>` a
secas: incorrecto a partir de la segunda canción de la cola, exacto en una cola de
una sola, y en todo caso mejor que un `0:00` congelado.

**Los selectores, esta vez, sí están verificados.** Todo esto depende de leer
`#progress-bar` y `.time-info` de la página, y en la primera versión eran
conjeturas mías validadas sólo contra un fixture que también había escrito yo — es
decir, exactamente el error que costó los cinco intentos anteriores. Si los dos
fallan, `getPageTrackTime()` devuelve `null` y la extensión se cae **en silencio**
a los números acumulados. Así que antes de dar nada por bueno se ejecutó
`tools/diagnostico/diagnostico-tiempo.js` (se pega en la consola de DevTools con música
sonando) sobre `music.youtube.com` real:

```
progressBar  #progress-bar            -> aria-valuenow=133  aria-valuemax=520
timeInfo     .time-info               -> "\n    2:13 / 8:40\n  "
```

Existen, y las dos fuentes coinciden entre sí (`133 s` = `2:13`, `520 s` = `8:40`).
De paso salió algo que mi fixture no contemplaba: el texto real viene **envuelto
en saltos de línea y sangría**, no como el `1:35 / 3:18` limpio que yo había
supuesto. Se parseaba bien por el `trim()` de `aSegundos`, pero era casualidad, no
diseño, así que hay una prueba con la cadena literal que devolvió la página.

Y hay un detalle de la verificación por mutación que merece decirse porque
contradice lo que yo esperaba: al mutar el cálculo para leer el `<video>` a pelo
—**el fallo original, literalmente**— la prueba del caso reportado **no** falla. La
mata sólo la de suavidad. El motivo es que el `read()` tiene una red de seguridad
(«si el cálculo se sale de la pista, manda la página») que absorbe la mutación y
devuelve el número correcto, sólo que a saltos. Es tranquilizador para producción
y engañoso para las pruebas: sin el test de suavidad, esa regresión pasaría
desapercibida.
