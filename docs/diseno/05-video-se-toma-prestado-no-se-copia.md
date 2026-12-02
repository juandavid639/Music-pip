# Vídeo: se toma prestado, no se copia

Cuando la pista trae imagen, la ventana flotante **mueve** el `<video>` de YouTube
Music a su propio documento (es el patrón previsto por Document PiP: `appendChild`
entre documentos adopta el nodo y la reproducción continúa). No se duplica el
stream ni se abre una segunda conexión.

Eso obliga a dos cosas. La primera: al cerrar hay que devolver el elemento a su
sitio exacto, con su `style` original, o YouTube Music se queda sin reproductor.
La segunda: en cuanto el `<video>` sale de la página, `document.querySelector` deja
de encontrarlo, y **todo** pasa por `getMediaElement()` (play, pausa, tiempo,
volumen). Por eso el adaptador guarda la referencia prestada y la prioriza mientras
siga siendo la buena. Para saber si lo sigue siendo se mira si la página ha vuelto
a tener un `<video>` propio (ver más arriba: `isConnected` no vale para esto y
durante un tiempo creímos que sí).

Detalle que no es obvio: en modo "canción" YouTube Music reproduce **solo audio**,
pero el `<video>` existe igualmente con tamaño 0x0. Si bastara con que el elemento
existiera, la ventana mostraría un rectángulo negro en todas las canciones; por eso
la detección mira `videoWidth`/`videoHeight` y no la mera presencia del elemento.

## Alternar entre vídeo y carátula

Petición de uso: poder ver la portada aunque la canción traiga vídeo. El botón
🖼 / 🎬 de la cabecera hace exactamente eso, y las cuatro decisiones que lo
rodean merecen explicación porque ninguna es la obvia.

**Por qué en la cabecera y no en la fila de extras.** La fila de extras
(`.ytmpip-extras`, donde viven ♡, volumen, aleatorio y repetir) es
`display: none` en compacto, ajustado y mini — que son justo los tamaños en los
que se ve vídeo. Un botón para alternar vídeo que desaparece cuando hay vídeo
no sirve de nada. La cabecera sobrevive en todas las densidades, incluida la
superpuesta, donde se desvanece junto con el resto de los controles y vuelve al
mover el ratón. Nace `hidden`: sin vídeo no hay nada que alternar, y un botón
que se pulsa y no hace nada parece una ventana rota.

**Por qué no se guarda en preferencias.** Existe ya un ajuste `videoPreference`
en el almacenamiento, y la tentación era escribir ahí. Sería responder una
pregunta con otra: `videoPreference` significa «quiero vídeo en general», y
pisarla desde este botón convertiría el capricho de una canción en un ajuste
permanente que el usuario no recordaría haber tocado. La elección vive en una
variable de la ventana y dura lo que dure la ventana. En sentido contrario, sí
manda: si el ajuste dice «sin vídeo», el botón ni se ofrece — si no, habría dos
sitios distintos decidiendo lo mismo, que es la forma exacta en que este
proyecto se ha roto antes.

**Por qué aguanta el cambio de canción.** Si la elección se reiniciara con cada
pista, la siguiente canción con vídeo se lo plantaría otra vez en la cara y
habría que volver a pulsar. Mismo criterio que `lyricsClosedByUser`.

**`returnVideo()` y no `discardVideo()`.** No es un matiz de nombres:
`discardVideo()` llama a `remove()`, y la especificación dice que sacar un
elemento multimedia de su documento lo **pausa**. Si alternar a carátula tirase
el `<video>`, pedir la portada pararía la música. Hay una prueba dedicada a eso
(`el video se DEVUELVE a YouTube Music, no se tira`) porque el fallo sería
silencioso: la portada aparecería, que es lo que se pidió, y el usuario tardaría
un segundo en darse cuenta de que se ha quedado sin sonido.

Y una nota sobre cómo está escrito, porque es la lección de la quinta aparición
del error del tiempo aplicada a propósito. El botón **no calcula** si hay que
enseñarse: `syncVideoMode()` ya resuelve «¿hay vídeo?» y «¿lo permite el
ajuste?» para decidir el préstamo, y el botón se pinta con esa misma respuesta.
Al escribir el banco de pruebas caí en la trampa una vez más: puse un
`pulsarAlternarVideo()` que repetía el cuerpo del manejador del clic. Eso es
literalmente lo que causó el recuadro negro de la quinta aparición — una regla
en dos sitios no es una regla, son dos. Está extraído en `alternarEscenario()`,
y tanto el `addEventListener` como el banco apuntan a esa única función.

Del tamaño del emoji no supuse nada: en la vista previa se veía a 11px como una
mancha junto a los glifos geométricos `⤢` y `✕`, así que sube a 14px. El estado
pulsado se marca solo con fondo, sin `color`, porque un emoji a color se pinta
con su propia paleta y la regla de color no llegaba a verse; el peso de la señal
lo lleva el propio emoji, que pasa de cuadro a claqueta.

## El mismo botón, segundo papel: la letra a pantalla completa

Petición de uso: *"si el usuario solo elije ver la letra sin cover de la canción
utiliza el cover como de fondo de pantalla borroso y la letra sobre el cover"*.

No hace falta un botón nuevo. El de la cabecera ya responde a una pregunta —
**qué ocupa el escenario** — y en una canción sin vídeo esa pregunta tiene otras
dos respuestas posibles: la portada o la letra. Así que el botón cambia de papel
según lo que ofrezca la canción (🖼/🎬 con videoclip, 🎤/🖼 sin él) en vez de
añadir un cuarto icono a una cabecera que en `narrow` ya va justa. La portada no
se pierde: pasa a ser el fondo difuminado que **ya se pintaba con esa misma
imagen**, así que no hay ninguna descarga nueva; sólo sube de opacidad, porque
deja de competir con la miniatura.

Lo interesante es cómo está repartida la decisión, y es otra vez la lección de
siempre:

- `syncVideoMode()` sigue siendo la **única** dueña de la regla del vídeo, pero
  ya no pinta el botón: **devuelve** su respuesta.
- `render()` es dueño de la del karaoke.
- `pintarBotonDeEscenario()` recibe las dos respuestas ya calculadas, decide el
  papel y lo anota.
- El manejador del clic **lee** ese papel; no lo vuelve a deducir. Si lo
  dedujera, el caso «hay videoclip pero el usuario está viendo la portada» lo
  rompería: ahí la ventana está en modo karaoke y el botón sigue siendo el del
  vídeo. Hay una prueba dedicada a eso.
- Y los dos papeles guardan la elección en **variables distintas**. Un solo flag
  sería más corto y estaría mal: quien pidió portada en un videoclip no ha dicho
  nada sobre qué quiere ver en la siguiente canción, que a lo mejor ni trae
  vídeo.

Pedir la letra en grande implica el panel abierto — sin él, quitar la portada
dejaría la ventana vacía — y esa apertura pasa por encima del «lo cerré yo», que
es una orden anterior y menos específica. Aquí la verificación por mutación se
ganó el sueldo: la regla estaba escrita **dos veces**, en `render()` y en el
manejador del clic, y romper la del manejador no hacía fallar ninguna prueba
porque la otra copia tapaba el agujero. Se quedó una sola, en `render()`.

En CSS el modo es una clase (`.ytmpip-lyrics-stage`) con cuatro reglas: se oculta
el escenario, sube el fondo, el cuerpo deja de ser elástico y el panel se queda
con todo el hueco sin la línea que lo separaba del reproductor (ya no separa
nada: es el contenido principal). Van al final del archivo a propósito, porque
empatan en peso de selector con las reglas de densidad que esconden el panel en
`mini` y en `compact` y tienen que ganarlas: si el usuario ha pedido la letra, el
tamaño de la ventana ya no decide por él. Comprobado en la vista previa a
380×480 y a 425×268 (`?letra=1&escenario=1`): el panel se ve en los dos y no
sobra un solo píxel por abajo.

## Y la letra acabó llevándose la ventana entera

Petición de uso, después de usarlo un rato: *"para esta opción quiero que
tambien se proveche la visual, por que la barra cubre la letra entonces coloca
el menu de la aplicación (botones de play etc) sobre el contendio igual que lo
hacemos como video y la barra de sonido en la parte inferior"*.

Lo importante está en cuatro palabras: **«la barra cubre la letra»**. No es una
queja de estilo ni una metáfora — este proyecto ya pagó cinco arreglos fallidos
por leer los reportes del usuario como metáforas. Es literal: la fila de
transporte se colocaba *encima* de las líneas, y lo que se tapaba era justo lo
que se había venido a leer.

**No hay modo nuevo.** `layoutFor` ya sabía hacer exactamente esto: es el modo
superpuesto que se inventó para el vídeo en ventana pequeña, donde la ventana
*es* el contenido y los mandos flotan encima desvaneciéndose. La letra a
pantalla completa es el mismo caso con otro contenido, así que lo único que
cambia es que ahora hay **dos** motivos para pedir el mismo modo:

```js
const overlay = Boolean(letraEnGrande) || (mini && hasVideo);
```

Y ahí hay una decisión que casi tomo mal. Mi primer impulso fue meterle un
umbral de alto, como el que ya lleva `mini`: superponer sólo en ventanas
pequeñas, donde «no cabe». Está mal porque el problema **no era la falta de
sitio**. En una ventana grande la fila de mandos tapa exactamente igual —y esas
son precisamente las ventanas en las que uno se pone a leer la letra. Un umbral
habría arreglado el caso menos molesto y dejado intacto el que se reportó.

El argumento entra en `layoutFor` en vez de que la función mire el DOM por su
cuenta, y en `render()` la clase `.ytmpip-lyrics-stage` se pone **antes** de
llamar a `applyDensity()`, porque es de ahí de donde `applyDensity` lee la
respuesta. Al revés se leería el render anterior y el modo llegaría siempre con
una canción de retraso.

En CSS los mandos flotan y las líneas se apartan de ellos con dos huecos con
nombre (`--ytmpip-mandos-arriba: 86px`, `--ytmpip-mandos-abajo: 148px`) en vez
de dos números sueltos repartidos por el archivo. El espectro se va abajo del
todo, que es la otra mitad de lo que se pidió («la barra de sonido en la parte
inferior»).

**Lo que rompí sin enterarme, y cómo apareció.** La atribución de la licencia
(«Fuente: LyricFind») no está flotando: viaja al final de `.ytmpip-lyrics-lines`,
detrás del aire de centrado que ese contenedor lleva como `padding-bottom: 40%`.
Y el relleno en porcentaje se resuelve **siempre contra el ancho**, nunca contra
el alto — así que en una ventana apaisada ese «40 %» es mucho más de lo que
parece. Resultado medido, no supuesto: en 380×480 la atribución caía en
y=341..354 con la barra de progreso empezando en 350, o sea partida por la
mitad; y en la ventana mini se iba a y=335 dentro de una ventana de 268 px, es
decir, **fuera de la ventana**.

La tentación era ponerle un `bottom: 160px` y seguir. Eso habría sido un cuarto
número suelto que hay que acordarse de mover cada vez que cambien los mandos —
una regla en dos sitios, otra vez. Va anclada a la **misma** variable que la
banda de mandos:

```css
bottom: calc(var(--ytmpip-mandos-abajo) - var(--ytmpip-atribucion));
```

`--ytmpip-atribucion` no es un número nuevo: el hueco de abajo ya la incluía sin
saberlo (los mandos de verdad ocupan 130 px de los 148, y 78 de los 96 en mini),
así que la variable sólo le pone nombre al sobrante y lo hace utilizable.
Vuelto a medir: 335..348 contra la barra en 350, y 175..188 contra 190.

Y una nota sobre cómo se verificó, porque no fue mirando una captura. Se
barrieron los **29 casos** de la vista previa preguntándole al DOM por la
geometría de cada pieza: 29/29 cargan, nada se sale de ninguna ventana, y los 15
solapes que salieron marcados son los del modo superpuesto, que son a propósito.
Un JPEG no habría cazado la atribución partida por la mitad; un `getBoundingClientRect`
sí. (Además el `preview_screenshot` se caía por tiempo una y otra vez, así que
tampoco había JPEG que mirar — pero medir era la opción más estricta de todos
modos.)

**Un superviviente de mutación más, y este no se puede matar desde aquí.** Si se
le quita a `applyDensity` la lectura de la clase de la letra, no falla ninguna
prueba. No es que falte la prueba: `applyDensity` mide la ventana **viva**
(`innerWidth`/`innerHeight` de la ventana flotante de verdad), y jsdom no tiene
ninguna que medir. Lo que sí está probado, y con dos mutaciones, es la decisión
—`layoutFor`, que es pura— y que las tres maquetaciones sean excluyentes. Lo que
queda sin cubrir es el cable entre la clase y la llamada, y ése se comprueba en
la vista previa, que sí tiene ventanas de verdad. Queda anotado en vez de
disimulado.

## Sólo carátula: el botón «Aa»

Petición de uso: *"que sea uno de solo ver carátula sin nombre ni artista"*.

Aquí sí propuse ahorrarme el botón: activarlo con un clic sobre la portada, para
no meter un cuarto icono en una cabecera que en `narrow` ya iba justa. El usuario
lo descartó — *"usemos un botón pues ya tenemos los otros botones"* — y tenía
razón por un motivo que yo no había pesado bien: un gesto oculto no se descubre,
y la cabecera **no iba tan justa como yo suponía**. Lo medí después, que es lo
que debí hacer antes de recomendar nada: cinco botones de 26 px caben en una
ventana de 260 px de ancho sin que `.ytmpip-header-actions` desborde un solo
píxel, porque quien cede primero es el «Conectado», que en `narrow` ya se
encogía a cero. La suposición me habría costado una función escondida.

La decisión va en su **propia** variable (`soloCaratula`), no compartida con las
otras dos que ya vivían en la cabecera. Es la misma razón de siempre: «qué ocupa
el escenario» y «se ve el texto» son preguntas distintas, y hay una prueba que
comprueba que una pulsación no mueve las dos.

En CSS son dos reglas y ninguna toca la altura de nada:

```css
#ytmpip-root.ytmpip-sin-texto .ytmpip-info  { display: none; }
#ytmpip-root.ytmpip-sin-texto .ytmpip-stage { flex: 1 1 auto; max-height: none; aspect-ratio: auto; }
```

La segunda va **al final del archivo**, por lo mismo que el bloque de la letra en
grande: empata en peso de selector con `#ytmpip-root.compact .ytmpip-stage`, que
clava la portada en 96 px cuadrados, y sin ganarle por orden de documento el modo
no haría nada visible en ventana pequeña. Casi lo escribo a mitad de archivo;
medirlo en la vista previa fue lo que lo destapó. Comprobado a 340×360 y a
340×200 (`?limpio=1`): el escenario pasa de 320×152 a 320×197 en el primero y de
96×96 a 324×109 en el segundo.

Una cosa que decidí **no** hacer: una excepción para que con la letra en grande
se conservara el título. El botón promete quitar el título y el artista; hacerlo
a veces sí y a veces no obliga a explicar cuándo, y nadie ha pedido esa
combinación.

## Los emoji se van: cada botón pasa a llevar su dibujo

Petición de uso: *"podemos cambiar los iconos usados por ejemplo de adelantar 10
segundos etc, que se vea más profesional y limpio"*.

El proyecto ya sabía que los emoji no daban la talla, pero lo sabía **de tres en
tres**. El botón de arriba dice «Aa» y no un emoji porque —está escrito en
`pip.html`— *"a 10 px un emoji a color queda en una mancha"*; lo mismo valía para
`⤢` y `✕`. Eran tres excepciones a una regla que nadie había escrito. Esto es la
regla.

Tres cosas de los emoji que no se arreglan eligiendo otro emoji:

- **Los pinta el sistema, no nosotros.** El mismo `⏪` es gris y plano en Windows,
  azul y con volumen en Android y otra cosa en Linux. La ventana se veía distinta
  en cada máquina y no había forma de igualarla.
- **Vienen a color, y el color es suyo.** `color: var(--ytmpip-accent)` no tiñe un
  emoji. Esto no era teórico: `#ytmpip-video-toggle[aria-pressed="true"]` llevaba
  el comentario *"solo fondo, sin `color`: el glifo es un emoji a color […] así
  que la regla de color no llegaba a verse"*. Y «me gusta» encendido y apagado se
  distinguían **cambiando de dibujo** (`♡` por `♥`) en vez de por el color, como
  todo lo demás de la interfaz.
- **No son del mismo juego.** `⏪` y `🔀` los dibujó gente distinta con criterios
  distintos: pesan distinto, ocupan distinto y no se alinean.

**Cómo entran sin rehacer la maquetación**, que era la parte con riesgo. El tamaño
de los botones está repartido por una docena de reglas de `font-size` en
`pip.css`, una por densidad (`mini`, `tight`, `overlay`…). Reescribirlas todas
para dar anchos en píxeles habría sido rehacer el sistema de densidades entero.
En vez de eso los dibujos se miden en `em`:

```css
.ytmpip-ico { width: 1.25em; height: 1.25em; fill: currentColor; }
```

Así el `font-size` que ya estaba sigue mandando y **no se tocó ni una** de esas
reglas. El `1.25` es lo único que da tamaño y está en un solo sitio: un emoji
ocupa casi toda su caja y un SVG de 24×24 gasta unas dos unidades de margen por
lado, así que a `1em` todos los botones habrían encogido de golpe.

Y `fill: currentColor` arregla de paso lo de arriba: `:hover` y
`[aria-pressed="true"]` **por fin se ven**, después de llevar ahí desde el
principio sin hacer nada. Dos reglas que existían dejaron de ser decorativas, y
el botón de vídeo perdió las dos excepciones de `font-size` que sólo estaban para
compensar que su emoji quedaba en una mancha.

Dos decisiones que conviene dejar escritas:

- **El emoji se queda en el HTML**, detrás de cada `data-ico`. No es un resto: es
  lo que se ve si `iconos.js` no llega a cargar. Para que eso no fuera una
  promesa falsa, `pip.js` resuelve el módulo contra un doble inerte que avisa por
  consola — sin esa red, la primera llamada reventaría `cacheElements` y no
  habría ventana en la que ver el emoji. Un dibujo es decoración y no debe
  impedir que la ventana abra.
- **Los segundos no van dentro del icono.** El icono clásico de saltar lleva el
  número escrito en el arco. Aquí no: estos botones bajan a 24 px en `mini` y la
  cifra saldría a unos cinco píxeles. Un número que no se puede leer es peor que
  ninguno. Siguen en el `aria-label` y el `title`, que además son los de verdad —
  los reescribe `applySettings` cuando se cambia la preferencia, cosa que un «10»
  pintado dentro no podría hacer.

La lista de qué botón lleva qué dibujo vive en los `data-ico` del HTML y no en
`iconos.js`: el HTML es quien sabe qué botones hay, el módulo sólo sabe dibujar.
Añadir un botón con su icono es añadir un atributo.

**Una prueba que había dejado de mirar nada.** `pip-repetir.test.js` comprobaba
que repetir-una y repetir-lista se distinguen comparando el `textContent` del
botón. Con un `<svg>` dentro, ese valor es `""` para los dos: el assert habría
seguido pasando —`"" === ""`— sin volver a comprobar nada nunca. Ahora compara
`data-ico`, que es el nombre del dibujo que el módulo deja escrito al pintarlo.

El menú de la barra (`popup.html`) usa los mismos tres dibujos y del mismo
módulo. No es simetría por gusto: el menú y la ventana se abren desde el mismo
sitio y se ven casi seguidos, así que dejar emoji ahí habría devuelto justo el
problema —dos juegos distintos para el mismo botón.

## Velocidad de reproducción, y un botón que no puede mentir

Un botón más en la fila de extras que recorre **1× → 1,25× → 1,5× → 0,75×** y
vuelve a empezar. Es `video.playbackRate`, una propiedad normal: no toca el grafo
de audio, no cruza ninguna puerta de un solo sentido y no puede dejar la música
muda. Se pide `preservesPitch` explícitamente aunque hoy sea el valor por defecto
en Chrome —sin corrección de tono, 1,25× no suena «un poco más rápido», suena
medio tono más arriba, y ése es un fallo que sólo se detecta escuchando.

**Es el único botón de la fila que lleva texto y no dibujo**, por la misma razón
que «Aa»: hay que enseñar un número y no existe un icono que diga «1,25×». Lleva
ancho automático y `tabular-nums` para que la fila no dé un salto cada vez que se
pulsa.

**La decisión que sostiene todo lo demás: el botón enseña lo que dice el
`<video>`, no lo último que se pidió.** Por especificación, `playbackRate` vuelve
a su valor por defecto cada vez que el elemento hace `load()`, y YouTube Music
recarga la pista por su cuenta sin avisar. Un botón que recordase el 1,5× que
mandó seguiría enseñándolo con la música ya a velocidad normal, y un mando que no
coincide con lo que se oye es peor que no tener mando. Por eso el ciclo tampoco
lleva un índice propio: busca la velocidad actual en la lista cada vez, así que
siempre avanza desde donde está la música de verdad.

Lo que **no** se ha hecho: reaplicar la velocidad al empezar cada canción. Sería
fácil e inventaría una política —«la velocidad es pegajosa»— que nadie ha pedido.
Antes hay que saber si YouTube Music la resetea de verdad, y eso no se responde
leyendo la especificación: `tools/diagnostico/diagnostico-velocidad.js`.

### Dos listas que parecen la misma

`PLAYBACK_RATES` es lo que **ofrece** el botón; `PLAYBACK_RATE_LIMITS` es lo que
**acepta** el reproductor. Están separadas porque contestan preguntas distintas,
pero no son independientes: ofrecer algo que el controlador va a acotar sería un
botón que enseña 3× y suena a 2×. Una prueba las cose. Y el **orden de la lista
es el ciclo**, no una ordenación: empieza en 1 y vuelve a 1, de modo que quien no
reconozca la velocidad actual aterrice en la normal y no en la lenta.

### La prueba que afirmaba proteger algo que no protegía

La mutación encontró tres huecos, y el tercero era el interesante. Había escrito
un test que comprobaba que las velocidades sobrevivían a
`JSON.parse(JSON.stringify(...))`, con un comentario muy convincente sobre el
viaje por `chrome.runtime.sendMessage`. **JSON transporta cualquier `double` sin
perder un bit**, incluido `0,1 + 0,2`: aquel test pasaba siempre, con cualquier
lista, y no protegía nada. Lo destapó una mutación que metía un decimal inexacto
y sobrevivió tan tranquila.

El peligro real no era la serialización, era la **aritmética**. Mientras la
velocidad viaje copiada tal cual, `indexOf` acierta aunque el decimal sea feo; se
rompe el día que alguien la *calcule*. La prueba ahora fija lo que de verdad hace
falta: que las cuatro sean cuartos exactos.

Los otros dos supervivientes eran del lector de estado: cambiarlo para que
publicara **siempre** velocidad normal no ponía en rojo ni un test, porque las
pruebas del botón le pasan el estado a mano y ninguna miraba de dónde sale ese
número. Es exactamente el fallo que el diseño quería evitar, y no estaba
defendido. Con los tres tapados: **15 de 15 mutaciones detectadas, 0 sobreviven.**

## Temporizador de apagado: dos relojes para un solo plazo

Un botón más en la fila de extras. Apagado enseña una luna; cada clic recorre
**15 → 30 → 60 minutos** y el cuarto clic apaga, exactamente el patrón del botón
de velocidad: el orden de la lista *es* el ciclo, «apagado» no está en la lista
porque es la ausencia de plazo, y una prueba cose lo que el botón ofrece con lo
que el temporizador acepta. Mientras hay plazo, el botón deja la luna y enseña
los minutos que quedan —«29′», con la prima de los minutos y la misma tipografía
tabular que «1,5×»— y nunca dice «0′»: el último minuto se enseña como «1′»,
porque un contador en cero con la música sonando sería un mando que miente.

**El plazo vive en el content script, y es una decisión, no una comodidad.**
Habría sido natural ponerlo en el service worker con `chrome.alarms`, pero eso
cuesta un permiso más en la revisión de la Chrome Web Store, y sobre todo cambia
el significado: un temporizador que sobrevive a la pestaña se despertaría sin
nada que pausar. «Apaga esta música en 30 minutos» muere con la pestaña, y quien
tiene el `<video>` es esa página: pausar desde allí es una llamada, no un
mensaje que puede no llegar. El comando `SET_SLEEP_TIMER` viaja por el reenvío
genérico que ya existía —**cero cambios en el service worker**— y lo despacha
`PlayerController`, para que la pregunta «cómo se pausa» siga teniendo una sola
respuesta.

**Dos relojes para un solo plazo, y cada uno cubre el hueco del otro.** El
principal es el latido: mientras suena la música, `timeupdate` llega unas cuatro
veces por segundo y `comprobar()` atrapa el vencimiento con un cuarto de segundo
de error como mucho. Pero el latido tiene un punto ciego: pausada la música no
hay eventos, y un plazo vencido se quedaría armado esperando… al «play» de
mañana, que pausaría la música nada más arrancarla. Ese caso lo cubre un
`setTimeout` de respaldo que vence un pelín después de la hora, consume el plazo
y pausa —y pausar lo ya pausado no hace nada—. Consumir es tan importante como
pausar: un plazo vencido que se quedara puesto sería una trampa armada.

**El plazo es de pared, no de música**: pausar a mano no lo congela, como en los
temporizadores de dormir de toda la vida. «En 30 minutos» significa a las 23:30,
no «tras 30 minutos de reproducción».

**El tope de las 12 horas no es una manía.** `setTimeout` guarda el retraso en
32 bits: por encima de ~24,8 días dispara *al momento*, así que un pedido
absurdo, sin tope, pausaría la música al instante en vez de nunca. Se acota en
vez de rechazarse, y una prueba vigila el número exacto
(`MAX_MINUTES × 60000 + 250 < 2³¹`).

**El clic pregunta al módulo, no al último estado recibido.** El resto de
botones ciclan sobre `lastState`, pero aquí ese estado tiene dos agujeros: dos
clics seguidos caen dentro del debounce de 150 ms y ciclarían 15 → 15, y con la
música pausada no hay latido, así que el estado puede tener días. La ventana y
el temporizador comparten página y realm: el módulo *es* la verdad, y el botón
se repinta en el acto sin esperar un latido que pausado no llega. La firma del
estado, eso sí, cuenta el restante en **minutos**, no en milisegundos: si no,
ningún estado se parecería al anterior y saldrían cuatro envíos por segundo
hacia el service worker para contar una cifra que cambia una vez por minuto.

**Los errores de esta tanda, que también se cuentan.** Primero, los objetos
cruzados de realm: `deepStrictEqual` compara prototipos y un objeto nacido en la
ventana de jsdom no es «igual» a uno de Node aunque tenga lo mismo dentro — la
misma trampa que ya habían pagado los arrays de la cola, ahora con objetos
planos. Y segundo, el arreglo del primer error se hizo mal: se escribió un
`plano()` local en el archivo de pruebas **sin mirar que el arnés ya exportaba
uno**, recursivo y mejor. Una regla duplicada en dos sitios no es una regla, son
dos; el archivo quedó refactorizado para usar el del arnés y el comentario que
dejó la limpieza cuenta la historia.

**Lo que ninguna de estas pruebas puede ver**: el contador del botón se congela
mientras la música está pausada (sin latido no hay repintado) hasta el próximo
evento o clic — se asume, porque el plazo de verdad lo llevan los dos relojes,
no el dibujo—; y el `setTimeout` de respaldo con sus 15 minutos reales sólo se
puede ver vencer en la página de verdad con un reloj de pared.

### La superviviente anunciada que no lo era

Al planear la mutación se anunció una superviviente: borrar el término del
temporizador de la firma del estado no pondría nada en rojo, porque el primer
envío pasa igual —otros campos ya difieren—. La predicción **estaba mal**, y por
un mecanismo mejor que el previsto: el orquestador ya había enviado un estado
durante su arranque, así que con el término borrado, fijar el plazo no cambia la
firma, **no sale ningún envío nuevo** y la prueba del latido —que se añadió
después de aquella predicción, justo para ejercitar la costura con el
orquestador de verdad— lo caza: el último estado enviado se queda sin
`sleepTimer`. La mutación se corrió igualmente para comprobar la confesión antes
de escribirla, y lo que había que confesar era lo contrario: **8 de 8
mutaciones detectadas, 0 sobreviven**, incluida la que iba a vivir.

## Ecualizador por canción: una chincheta y ninguna verdad duplicada

Un botón más junto a las barritas del ecualizador: una chincheta. Pulsarla fija
**lo que suena ahora mismo** a la canción actual —no elige ajustes, congela el
que hay— y desde entonces, cada vez que esa canción vuelva a sonar, su ajuste se
pone solo. El segundo clic la suelta, y soltar no toca el sonido: quitar la
chincheta significa «no lo pongas la próxima vez», no «quítalo ya». La etiqueta
dice **qué** quedó fijado («Fijado a esta canción: Nocturno»), por lo mismo que
la del ecualizador dice cuál está puesto: el usuario puede tocar el ecualizador
después de fijar, y un botón que sólo dijera «fijado» invitaría a creer que fijó
lo de ahora.

**La decisión que sostiene todo: la memoria no tiene camino propio hacia el
audio.** Cuando una canción fijada empieza, el módulo *escribe* el ajuste
guardado con `Settings.guardarEcualizador`, exactamente igual que si el usuario
lo hubiera elegido en Preferencias. Todo lo demás pasa solo: el grafo se remonta
porque ya está suscrito a Settings, el interruptor de la ventana se repinta
porque ya se repinta con cada cambio, y Preferencias enseña el ajuste real
porque lee la clave de siempre. La alternativa —un «ecualizador efectivo»
calculado aparte, con la preferencia global intacta debajo— parecía más
respetuosa y era una mentira estructural: habría **dos** respuestas a «cómo
suena ahora» y cada mando de la extensión tendría que saber cuál de las dos
enseñar. El comentario de `EQUALIZER` en `constants.js` dice que esa clave
significa *cómo suena ahora*; si la canción fijada suena con su ajuste, eso es
lo que la clave tiene que decir. Un mando que enseña la preferencia global
mientras suena otra cosa es un mando que miente.

**El precio de esa honestidad es devolver.** Al acabar la canción fijada hay que
reponer lo que sonaba antes, y sólo si el usuario no tocó el ecualizador en
medio. De eso se ocupa `pendiente = { anterior, aplicado }`: `aplicado` es la
prueba del delito —la máquina sólo deshace lo que consta que puso ella—. Si al
llegar una canción sin fijar el valor global ya no es `aplicado`, lo último lo
escribió el usuario, y devolverle «lo de antes» sería pelearle el volante. Las
cadenas de canciones fijadas conservan el `anterior` **original**: al salir de
la cadena se vuelve a lo de antes de la cadena, no al eslabón previo.

**El error encontrado derivando a mano, antes de la primera prueba.** Al
escribir los casos sobre papel apareció uno que la primera versión hacía mal:
fijar una canción **justo después de una devolución**. `alEmpezar` («lo que
sonaba cuando empezó esta canción») se apuntaba al entrar en `alSonar`, *antes*
de devolver, así que decía el ajuste de la canción fijada anterior; si el
usuario fijaba entonces, ese ajuste retirado se colaba de `anterior` y
**reaparecía dos canciones más tarde**. El arreglo es una línea —corregir
`alEmpezar` después de devolver— y tiene su prueba de regresión con el hallazgo
contado en el nombre.

**El mutante que sobrevivió, y la prueba que le costó.** En la mutación a mano,
quitar el retorno temprano de «misma canción» en `alSonar` dejó las 22 pruebas
en verde. El hueco estaba en un cruce que ninguna miraba: canción **fijada**
sonando, el usuario cambia el ajuste, y el siguiente latido trae **la misma**
canción. Sin ese retorno, `alSonar` la trata como recién llegada y le vuelve a
plantar el ajuste fijado encima de la elección del usuario, cada pocos segundos,
hasta que la canción acabe. «El usuario toma el mando» no lo veía porque
cambiaba de canción justo después de tocar, y «cero escrituras» repetía el
latido con una canción *sin* fijar, donde repetir el trabajo no escribe nada.
La prueba nueva («latido repetido sobre la fijada») reproduce el cruce y ahora
el mutante muere; la lección es la de siempre: los huecos viven donde dos
propiedades probadas por separado se cruzan.

**Lo guardado se criba con la propia normalización.** Los valores válidos son
los **puntos fijos** de `Ecualizador.normalizar` (normalizar un valor canónico
lo devuelve tal cual). Lo corrupto se **tira**, no se normaliza: normalizar aquí
convertiría basura en «off», y un «off» fijado a una canción es una orden real
(«esta canción, sin ecualizar»), no el residuo de un dato roto. La memoria
persiste como **lista de pares** `[clave, valor]` donde el orden es la edad:
caben 200 canciones y la expulsión come por el principio, con recolocación al
final en cada fijado (lo recién usado es lo más reciente). La clave es
`título + "\n" + artista` y **no** reutiliza el `songKeyOf` del orquestador
aunque los dos peguen título y artista: aquél compara dos lecturas separadas por
milisegundos para descartar una carrera y le da igual el separador; ésta
identifica una canción a través de días y sesiones, y su separador («||») puede
aparecer en un título real, cosa que un salto de línea no sobrevive al DOM.
Mismo aspecto, contratos distintos; una sola función con dos contratos acaba
rompiendo uno de los dos.

**La carga es una carrera y se corre a propósito.** `cargar()` es asíncrona;
hasta que el storage contesta, la memoria está vacía y el latido no fija nada
—el mismo trato que recibe cualquier preferencia antes de `Settings.load()`—.
Pero la canción que **ya sonaba** al abrir la página habría pasado por el latido
antes de que la memoria supiera que estaba fijada, así que al terminar la carga
se olvida la canción actual (`actual = null`) y el siguiente latido vuelve a
decidir con la memoria puesta. La prueba reproduce la carrera entera: latido
síncrono antes de los microtasks (nada se fija), la carga llega, y el mismo
latido repetido enciende el ajuste.

**Lo que ninguna de estas pruebas puede ver**: el `chrome.storage.local` de
verdad entre sesiones (el arnés lo dobla; que lo fijado sobreviva a cerrar
Chrome se comprueba en el navegador real) y la puerta de un solo sentido del
grafo de audio cruzándose sola al empezar una canción fijada con el ecualizador
global apagado — el remontado lo dispara la misma suscripción de Settings de
siempre, pero verlo cruzar con música sonando es cosa de la página real.

## Espectro de la música

Petición de uso: *"me gustaría un espectro de la música ¿es posible?"*. Sí, pero
la respuesta honesta necesitaba comprobarlo antes, y comprobarlo tenía un riesgo
que conviene explicar.

**Por qué no `createMediaElementSource()`.** Es el camino de manual para analizar
el audio de un `<video>`, y es una puerta de un solo sentido: desde esa llamada
el sonido deja de salir por su ruta normal y sale por el `AudioContext`. Si el
contexto se queda suspendido —y se suspende solo, por política de
autorreproducción o al pasar la pestaña a segundo plano— la música se calla y no
se arregla sin recargar la página. No hay deshacer. En una extensión cuyo único
propósito es escuchar música, ese riesgo no se corre ni para hacer una prueba.

`captureStream()` entrega una **copia** del audio y deja el elemento sonando por
donde sonaba. Si este módulo entero falla, lo peor que pasa es que no hay
espectro. Por lo mismo la cadena termina en el analizador y **nunca** se conecta
a `ctx.destination`: eso sonaría una segunda vez, con eco.

Con eso escribí `tools/diagnostico/diagnostico-espectro.js` para pegarlo en la consola de
`music.youtube.com` y contestar la pregunta con datos en vez de con una
suposición. Lo ejecutó el usuario sobre su sesión real:

```
DRM: no
pistas de audio: 1 (live)
movimiento: 35 de 35
banda mas alta vista: 255 de 255
seguia sonando: si (524.1 → 526.1)
VEREDICTO: hay señal. El espectro se puede hacer sin tocar la reproduccion.
```

Si algún día YouTube Music sirviera la música cifrada, `video.mediaKeys` existiría
y el botón **no se ofrecería**. No se inventa un espectro a partir del tiempo de
la canción: sería una animación disfrazada de dato.

**El reparto de barras es la única parte que decide cómo se ve, y es pura.** El
analizador entrega bandas lineales en frecuencia: con 128 bandas hasta ~22 kHz, la
primera mitad del espectro cubre de 0 a 11 kHz, donde no hay casi nada de música.
Repartidas a partes iguales, tres cuartas partes de las barras se quedan clavadas
a cero y el resultado parece roto. El oído percibe la frecuencia de forma
logarítmica, así que los cortes se reparten igual. Las barras suben de golpe y
bajan con freno: un golpe de batería dura menos que un fotograma, y con bajada
inmediata la barra estaría abajo antes de que el ojo la viera.

**Dónde vive el canvas.** Dentro del escenario y en `position: absolute`, así que
no ocupa ni una fila de alto. Reservarle sitio propio habría sido repetir el error
que este archivo ya ha corregido dos veces —cualquier altura fija acaba empujando
los controles fuera de la ventana— y en `mini` ni siquiera cabría. Medido: con el
espectro encendido, el hueco entre el canvas y el botón de reproducir sigue siendo
de 75 px a 340×360 y de 31 px a 340×200; en modo superpuesto se solapan 28 px a
propósito, y ahí `elementFromPoint` confirma que quien pinta encima es el botón y
que el canvas lleva `pointer-events: none`.

**Lo que la verificación por mutación me corrigió.** Dos mutaciones sobrevivieron
en la primera vuelta, y ninguna de las dos era una prueba que faltase: eran dos
trozos de código míos que no hacían nada.

1. En `cortesDeBarras` había un `cortes[barras] = numBandas` con el comentario
   «si el redondeo se quedó corto, se estira». No puede quedarse corto: en la
   última vuelta el exponente es `i / barras === 1` exacto y `Math.pow(n, 1)`
   devuelve `n`. Una red que no puede atrapar nada sólo hace creer que hay red.
   Borrada.
2. `sincronizarEspectro()` comprobaba `espectroDisponible` antes de encender…
   pero `conectar()` ya se lo pregunta a `puedeMedirse()` por dentro. La misma
   regla escrita dos veces, otra vez, y esta vez la pilló la mutación y no yo.
   Se quedó una sola; arriba sigue haciendo falta, porque enseñar el botón no
   pasa por `conectar`.

Segunda vuelta: **16 de 16 mutaciones detectadas, 0 supervivientes**
(`node tools/mutar/mutar-espectro.js`). Con el arreglo del apartado siguiente son
**20 de 21**, y el superviviente que queda es deliberado; se explica ahí. Con todo
lo que vino después —las preferencias del espectro y el tercer intento contra el
congelado— ese mismo mutador va por **42 de 45, con 3 supervivientes**, los tres
deliberados y los tres explicados en su sitio.

## El espectro se moría al cambiar de canción

> «cuando cambia de canción y tengo el espectro activado y se cambia de canción
> deja de servir el espectro y toca oprimir nuevamente»

El «toca oprimir nuevamente» es el dato: apagar y encender lo arreglaba. Es decir,
lo único que hacía falta era **volver a capturar**, y nadie lo estaba haciendo.

Este módulo ya se protegía del relevo de `<video>` —YouTube Music crea un elemento
nuevo al encadenar canciones, un fallo que este proyecto ha visto tres veces— con
una comparación de identidad:

```js
if (video === elementoConectado && analizador) return true;
```

Esa guarda vigila **el elemento**, y hay dos cosas que pueden caducar:

1. **El elemento**, cuando YouTube Music crea uno nuevo. Cubierto.
2. **La pista capturada**. `captureStream()` entrega una copia del audio de *ese
   momento*; cuando el elemento cambia de fuente, esa copia se termina aunque el
   elemento siga siendo **el mismo objeto**. El analizador sigue montado,
   `conectado()` sigue diciendo que sí, y lo que se lee son ceros.

Comparar el elemento no puede cubrir el caso 2, porque en el caso 2 el elemento no
ha cambiado. Son dos preguntas distintas y hacían falta las dos:

```js
if (video === elementoConectado && analizador && !pistaTerminada()) {
  if (ctx && ctx.state === "suspended") ctx.resume().catch(() => {});
  return true;
}
```

De paso, la segunda línea tapa otra forma de leer ceros con todo aparentemente
montado: la política de autoreproducción puede suspender el `AudioContext`
**después** de crearlo (al mandar la pestaña al fondo, por ejemplo). Se reanudaba
sólo al montarlo, y ahí ya nadie volvía a mirar.

**Por qué la pregunta está escrita al revés.** `pistaTerminada()` comprueba
`readyState === "ended"`, no `!== "live"`, y no es un detalle de estilo. Una
`MediaStreamTrack` real siempre dice una de las dos; pero si alguna vez no dijera
nada, «no consta que esté viva» obligaría a remontar el analizador en **cada
refresco**: un `AudioContext` nuevo varias veces por segundo. Sólo se remonta ante
una señal positiva de muerte. Hay una prueba para eso, porque la mutación que
invierte la pregunta sobrevivió a la primera vuelta: era invisible mientras todas
las pistas de las pruebas supieran decir cómo estaban.

**Otro fixture que no podía fallar.** El doble de pista de las pruebas era
`{ stop() {} }`, sin `readyState`. Una pista que no puede morir no puede reproducir
el caso en el que muere, así que el fallo reportado era literalmente intestable
mientras ese doble siguiera ahí. Es el mismo error que el botón de repetir
inventado, cometido en otro archivo el mismo mes.

**El superviviente que se queda.** `desconectar()` pone `pistaConectada = null`, y
esa línea sobrevive a la mutación: no puede cambiar el comportamiento, porque
`pistaConectada` sólo se lee dentro de una guarda que exige
`video === elementoConectado`, y eso ya es imposible con el elemento a `null`. No se
borra —a diferencia del `cortes[barras] = numBandas` de más arriba— porque no es
una red que no atrapa nada: `desconectar()` promete soltarlo **todo**, y quedarse
agarrado a una pista muerta mientras se sueltan las otras cinco cosas sería una
promesa a medias. Queda en la lista del mutador, marcada, para que siga diciéndolo
en voz alta.

**Lo que estaba razonado y no observado — y salió mal.** La causa de arriba (que
lo que caduca es la pista) está deducida de cómo funciona `captureStream()`, no
medida: el bloque `--- VEREDICTO DEL ESPECTRO ---` del diagnóstico no llegó a
pegarse. El arreglo no es incorrecto, pero **no era el fallo**, y el espectro
siguió muriéndose. La historia de cómo se midió de verdad está tres apartados más
abajo, en «El espectro se moría al cambiar de canción, tercer intento».

**Lo que estas pruebas no cubren, dicho claro.** Que las barras se vean bien es
cosa de mirar la ventana: jsdom devuelve `null` en `canvas.getContext("2d")` y no
tiene `AudioContext`. El `AudioContext` de las pruebas está fingido a propósito y
sólo sirve para comprobar **cuándo** se monta y **cuándo** se suelta, que es donde
están los fallos caros (uno acumulado por cada apertura de la ventana, o un
analizador clavado a un `<video>` muerto tras encadenar canciones — el fallo que
este proyecto ya ha visto tres veces por otros motivos). Fingir sus números no
probaría nada que no fuera mi propia invención.

## El espectro medía una cosa u otra según lo que sonara

Aquí decía, como limitación asumida, que en ventana pequeña *con* texto el
espectro era un rectángulo de 96×33 «pequeño pero honrado», y que la salida era
pulsar «Aa». El reporte fue que eso no vale:

> «así es la visual de vídeo, pero la de carátula […] me gustaría que también se
> aprovechara el espacio para que aparezca igual que en la de vídeo»

Y tenía razón, porque la causa no era una limitación de sitio: era **de quién
colgaba el canvas**. Estaba dentro de `.ytmpip-stage`, y un elemento en
`position: absolute` mide contra su ancestro posicionado. El escenario mide la
ventana entera cuando hay vídeo y 96 px cuando hay carátula, así que el mismo
espectro salía de 420×102 o de 96×33 según lo que estuviera sonando. No había
ninguna regla que dijera «con carátula, más pequeño»; salía de rebote.

El canvas pasa a colgar de `.ytmpip-body`, que mide lo mismo en los dos casos.
Medido en `tools/vista-previa.html` antes y después:

| Caso | Antes | Después |
| --- | --- | --- |
| Espectro, mini (340×200) | 96×33 | **324×37** |
| Espectro (340×360) | 320×52 | **320×67** |
| Sólo carátula + espectro | 320×67 | 320×67 |
| Espectro sobre vídeo (420×300) | 420×102 | 420×102 |

El modo vídeo no se mueve ni un píxel —era el que estaba bien— y los controles
siguen sin recibir ningún empujón: quedan 8 px de aire en las ventanas normales y
5 px en `mini`, y el solape del modo superpuesto sigue siendo el de siempre, que
es a propósito.

**El efecto colateral que sí hubo que arreglar.** Al salir del escenario, el
canvas quedaba *después* del texto en el HTML y pasó a pintarse **encima** del
título. Se arregla levantando el texto un piso (`.ytmpip-info` con `z-index: 1`),
no bajando el canvas: si se hundiera el canvas acabaría también por debajo de la
carátula, que es opaca, y las barras desaparecerían justo en la mitad que se
quería aprovechar. Comprobado con `elementFromPoint` en el centro del título en
los seis casos con espectro: manda `ytmpip-title`, no el canvas.

## Cuatro cosas del espectro que ahora se eligen

El espectro tenía cuatro números escritos a mano en el código: cuántas barras,
cuánto tardan en caer, qué alto ocupan y de qué color son. La petición fue clara:

> «me gusta las opciones que dices, numero de barras, velocidad, altura y color,
> coloca opción también color rgb»

Y antes de eso, dónde ponerlas:

> «las que son de gusto y se tocan una vez […] a la página de opciones, que es la
> que está infrautilizada; el popup se queda para lo de un clic»

Así que van a `src/options/`, en una sección **Espectro** nueva. Dos de las cuatro
son de dos campos, porque llevan dentro dos preguntas: las barras son
«automático» **o** un número, y el color es «el del tema» **o** un `#rrggbb` de un
`<input type="color">`. El segundo campo sólo aparece cuando hace falta.

**Los valores por defecto no son valores nuevos.** Son exactamente lo que hacía el
programa antes: `auto`, caída 12, alto 34 %, color del tema. Quien no abra las
opciones no debe notar que existen. Eso no es una intención, es una prueba: las
del cable comparan lo que llega al bucle de dibujo con lo que llegaba antes.

**El vacío que parecía un cero.** Al escribir la prueba de «borro la casilla del
número de barras», salió 8 en vez del número sugerido. `Number("")` es `0`, no
`NaN`: la casilla recién borrada pasaba el filtro de «esto es un número finito» y
se acotaba al mínimo. Borrar la casilla daba ocho barras en silencio. Vacía
significa «no he puesto nada», no «ocho», y ahora se aparta a mano antes de mirar
si es finito. Lo encontró una prueba mía, no el usuario, que es de las pocas veces
que puedo decirlo en este documento.

**La misma cifra, dos intenciones.** Hay dos funciones que parecen la misma y no
lo son. Al **leer** de `chrome.storage`, un 5 significa «esto viene corrupto» y lo
seguro es volver al valor por defecto. Al **escribirlo a mano** en la casilla, un
5 significa «quiero pocas», y mandar el desplegable de vuelta a «automático» sería
deshacerle al usuario lo que acaba de elegir. Por eso `normalizarBarras` rechaza y
`unirBarras` acota, y por eso lo acotado se devuelve a la casilla: para que no
guarde 8 mientras enseña 3.

**Un superviviente de mutación más, y a propósito.** Quitar la línea que aparta
`"auto"` en `normalizarBarras` no rompe ninguna prueba, porque el valor por
defecto *casualmente* es `"auto"`: sin esa línea, `"auto"` se convierte en `NaN`,
cae al `fallback` y vuelve a salir `"auto"`. Acertar por accidente. Se queda la
línea, igual que se quedó la de `desconectar`, porque enuncia lo que promete la
función; distinto de la red de `cortesDeBarras`, que se borró porque no podía
atrapar nada. Cuando cambie el valor por defecto, el accidente deja de acertar.

**Lo que costó no duplicar el 34 %.** El alto ahora es
`height: var(--ytmpip-spectrum-height)` **sin valor de reserva**, a propósito: el
valor por defecto vive en `DEFAULT_SETTINGS` y repetirlo en el CSS sería tenerlo
en dos sitios. El precio es que el marco de vista previa (hoy
`src/options/vista-previa.html`) ya no hereda nada
gratis, porque ahí no corre `pip.js`. Escribe las dos variables él mismo leyendo
las mismas constantes — que además es más honesto, porque ahora la vista previa
comprueba el valor por defecto de verdad y no una copia suya en el CSS.

Medido en `tools/vista-previa.html`, en la ventana de 340×360:

| Alto elegido | Canvas |
| --- | --- |
| 10 % (el mínimo) | 320×20 |
| 34 % (por defecto) | 320×67 |
| 100 % (el máximo) | 320×197 |

Los seis casos que ya existían miden lo mismo que antes, hasta el píxel. Y al
100 %, que es donde cabría esperar que el espectro tapara algo,
`elementFromPoint` sigue devolviendo `ytmpip-title` sobre el título y
`ytmpip-play-pause` sobre el botón de reproducir.

## El arcoíris del ordenador gamer

Petición de uso: *"Agrega colores o combinación de colores , RGB decia algo asi
como los computadores gamer , que cambian de color constante, digamso para
hacerlo visualmente más atractivo"*.

Esa frase pide **dos cosas a la vez**, y hace falta darse cuenta o sale a medias:

- **El reparto.** Cada barra con un tono distinto — si no, no es una combinación
  de colores, es un color.
- **El giro.** Que todo eso se mueva — si no, es un arcoíris de foto.

Cualquiera de las dos sola parece razonable y no es lo que se pidió: sólo
reparto da un arcoíris clavado, y sólo giro da el espectro entero de un color
liso que va cambiando. Hay una mutación para cada mitad, precisamente porque las
dos «casi» funcionan.

La cuenta entera cabe en una función pura:

```js
matizRgb(ahora, indice, total)   // -> [0, 360)
```

Tres decisiones dentro, y ninguna es obvia:

**El arco es de 300 grados, no de 360.** Con la rueda entera, el tono de la
primera barra y el de la última serían **el mismo**, y el arcoíris se vería con
una costura justo donde se cierra. Hay una prueba que afirma exactamente lo
contrario de lo que uno escribiría por inercia: que los dos extremos **no**
coinciden.

**El módulo sí cierra la vuelta.** El giro se saca del reloj (`RGB_PERIODO_MS =
6000`), así que sin un `% 360` el tono se saldría de la rueda al cabo de un rato.
Comprobado en el punto que importa y no en uno cómodo: el tono a los 0 ms, a los
6 000 ms y a los 600 000 ms es el mismo.

**Una sola barra no divide por cero.** El reparto va sobre `total - 1`, que con
una barra es 0. Sale `NaN`, `hsl(NaN, ...)` no es un color, y el espectro
desaparecería sin decir nada. Apartado y con prueba.

Y un aviso sobre el nombre, porque la coincidencia es de las que confunden a
quien lea el código dentro de seis meses: el modo se llama `"rgb"` porque así lo
llamó quien lo pidió, y **no tiene nada que ver** con la función CSS `rgb(...)`,
que en este archivo sigue estando prohibida (`normalizarColor` sólo admite
`#rrggbb` en su forma larga, porque un color que el navegador no entienda deja el
espectro invisible sin avisar).

Lo que sí hubo que cuidar es que `"rgb"` **no es un color**: es un modo, y no
puede acabar dentro de `fillStyle` ni dentro de la variable CSS del acento. Hay
una prueba dedicada a eso, y `applySettings` ya no enumera los modos a mano — le
pregunta a `partirColor` por la **forma** del valor. Enumerarlos era lo que
obligaba a acordarse de este archivo cada vez que se añade un modo; y ya se
añadió uno.

## Una paleta propia, y la etiqueta que no decía nada

Dos peticiones en la misma frase, y la segunda es un informe de fallo disfrazado:

> *"en la configuración de espectro en el color una opción dice el del tema, pero
> nada cambia, no sé a qué se refiere, y uno mío sería muy bueno poder seleccionar
> o tener una paleta, para agregar colores que uno quiera, por ejemplo iniciar con
> un rojo y terminar con un azul, con un verde en el medio"*

**Empiezo por la parte en la que me equivoqué**, porque es la que enseña algo. De
*"el del tema… nada cambia"* deduje que el color no llegaba a pintarse, y monté la
hipótesis de que `getComputedStyle` devolvía el literal `var(--ytmpip-accent)` y
que el canvas lo rechazaba en silencio. Un `tools/diagnostico/diagnostico-*.js` en la ventana
real la tumbó en una línea:

```
guardado: var(--ytmpip-accent)   resuelto: #f15a5a
```

`getComputedStyle` **sí** sustituye la variable. El color funcionaba desde el
primer día. El defecto era el otro que él había reportado en la misma frase y que
yo había leído como un adorno: **"no sé a qué se refiere"**. Era una etiqueta
ciega. Con «Un color mío» el color se ve en el cuentagotas; con ésta había que
elegirla, guardar y abrir la ventana flotante para averiguar de qué se estaba
hablando. La corrección es una muestra de color al lado de la etiqueta.

**De dónde sale el color de esa muestra**, que es la parte delicada. El acento
**no es el mismo en los dos temas** (`#f15a5a` en oscuro, `#d32f2f` en claro) y
vive en `src/pip/pip.css`. Copiar los dos hexadecimales en `options.js` habría
sido la trampa de siempre: coincidirían hoy, y el día que alguien retoque el CSS
la muestra enseñaría un color y la ventana pintaría otro — peor que no enseñar
nada, porque la primera versión sí acierta y nadie vuelve a mirar. Así que la
página de opciones **lee el CSS de verdad**, y lo busca **por selector** y no por
orden de aparición:

```js
const SELECTOR_POR_TEMA = { dark: ":root", light: "html.ytmpip-theme-light" };
```

Mover el bloque del tema claro dentro del archivo no debe intercambiar los
colores de la muestra. Si el selector cambia de nombre, avisa por consola en vez
de callarse.

**La paleta.** Va a lo **ancho**: el primer color en la barra de la izquierda, el
último en la de la derecha, los de en medio repartidos por igual, y entre dos
contiguos se interpola. De 2 a 5 colores.

Está **quieta**, a diferencia del arcoíris de arriba, y esa decisión la tomó su
propia petición sin querer: pidió *"iniciar con un rojo y terminar con un azul"*.
Si el degradado avanzara con el reloj, el rojo no estaría *al iniciar* más que un
instante de cada seis segundos. **Girar y "empezar en" son incompatibles**, y aquí
manda el segundo.

**Se interpola en HSL, no en RGB**, y la diferencia se ve a simple vista: el punto
medio de `#ff0000` y `#00ff00` en RGB es `(128,128,0)`, un verde oliva sucio que
no está en ninguno de los dos extremos; en HSL el tono cruza de 0 a 120 grados por
el camino corto y en el medio hay un amarillo limpio. Un degradado entre dos
colores vivos con un barrizal en mitad parece un fallo. Hay una prueba que exige
ese amarillo, y existe para que el día que alguien "simplifique" a RGB se entere.

El caso que se escapa si no se mira: **un extremo sin saturación** —blanco, negro
o gris— no tiene tono, y su `h` vale 0 por convenio… que resulta ser el rojo.
Interpolando negro con azul a pelo, ese cero de mentira arrastraría el tono desde
el rojo y el degradado cruzaría por morados que nadie eligió. Cuando uno de los
dos es gris se usa el tono del **otro** y sólo se mueven la luz y la saturación.

**Dónde vive la regla, y por qué no donde parecía.** `colorDePaleta` nació en
`pip.js`, al lado del arcoíris. Duró hasta escribir la vista previa de la página
de opciones: `options.html` **no carga `pip.js`** —es otro documento, con su
propia lista de scripts—, así que la única forma de tener el degradado allí era
copiarlo. Una vista previa que interpola distinto que el espectro no es una vista
previa, es un dibujo que se le parece. Se sacó a `src/shared/paleta.js`, que es el
mismo movimiento que ya se hizo con las constantes y por el mismo motivo: **una
regla duplicada en dos archivos no es una regla, son dos.**

La alternativa cómoda para la vista previa era un `linear-gradient` de CSS, que es
una línea de código. No vale: **CSS interpola en otro espacio de color** y el
resultado no es el de `colorDePaleta`. La mentira sería la misma, sólo que más
difícil de ver. La vista previa se pinta columna a columna llamando a la misma
función que pinta las barras.

Dos cosas que aparecieron al integrar y que ninguna prueba habría cazado sola:

- `paleta.js` leía `YTMPip.Constants` y el módulo se exporta como
  `YTMPip.CONSTANTS`. Eso no rompe la paleta: **revienta al cargar la extensión
  entera**, porque el `content_scripts` se evalúa en orden.
- En `options.html`, `.ytmpip-pista { display: flex }` pesa lo mismo que
  `[hidden]` (0-1-0) y va escrita después, así que ganaba el empate: el aviso de
  «El del tema» se habría visto **siempre**, también con la paleta elegida. De ahí
  el único `!important` del archivo, con el porqué al lado.

La paleta se guarda en la **misma** clave que el color suelto (`spectrumColor`),
como texto con comas, y el modo se deduce de la **forma** de lo guardado. Tener
además un `spectrumPalette` sería poder almacenar dos respuestas a la vez a una
pregunta que sólo admite una, y antes o después se contradicen.

Y una corrección a un alarde que había en `settings.js`: decía que añadir un
cuarto modo de color no obliga a tocar `unirColor`. **Era verdad a medias.** El
truco sólo funciona con los modos que **son** su propio valor guardado
(`"accent"`, `"rgb"`); los que **llevan un dato dentro** —`"custom"` con su color,
`"palette"` con su lista— hay que nombrarlos por fuerza, porque alguien tiene que
decir de dónde sale el dato. Son dos familias y sólo una era gratis.

## El espectro empieza abajo del todo

Petición de uso: *"el espectro debería comenzar desde abajo"*.

El `<canvas>` ha vivido en **tres** sitios y los dos primeros estaban mal por
motivos distintos:

1. **Dentro del escenario.** Ahí heredaba su tamaño: con vídeo el escenario es la
   ventana entera y el espectro salía ancho, pero con carátula es una miniatura de
   96 px y el espectro salía de 96×33.
2. **Dentro del cuerpo.** Arreglaba lo anterior, pero el cuerpo termina donde
   empieza la barra de progreso, así que el espectro **tocaba fondo a media
   ventana** y se veía flotando encima de los controles. Eso es exactamente lo que
   se reportó.
3. **Hermano del cuerpo y de los controles.** Como `.ytmpip-content` no está
   posicionado, el `position: absolute` del canvas se resuelve contra
   `#ytmpip-root`, o sea contra la ventana entera.

Lo que hizo falta borrar fue un `position: relative` en `.ytmpip-body` cuyo propio
comentario decía que estaba puesto para que el canvas *"no tapara también los
controles"*. Ese comentario describía el bug: era el bloque contenedor que ataba
el espectro a media ventana. Antes de quitarlo se comprobó que el espectro era el
único descendiente del cuerpo posicionado en absoluto.

Efecto secundario que conviene saber: la preferencia **"altura del espectro"**
significa por fin lo que su comentario en `constants.js` decía desde el primer
día —*"porcentaje del alto de la VENTANA, 100 es la ventana entera"*—. Con el
canvas colgando del cuerpo, ese 100 % era el 100 % de un trozo. **El mismo número
guardado se ve ahora más alto**, y eso no es un fallo nuevo: es que antes mentía.

## La ventana se atenúa mientras suena

Petición de uso: *"Quisiera una opción para colocar transparente el pip mientras
se reproduce la música"*.

**Empiezo por lo que esto NO hace**, porque es la parte honesta. Lo implementado
baja la opacidad del **contenido** (`#ytmpip-root`), así que por debajo asoma el
fondo de la propia ventana flotante — no el escritorio. Se ve, y se ve bien, pero
no es una ventana traslúcida de verdad.

¿Puede una ventana Document PiP llegar a ser traslúcida? **No lo sé, y no pienso
afirmarlo sin medirlo.** Depende del compositor del sistema y de lo que Chrome
decida para este tipo de ventana, y ninguna de las dos cosas se puede preguntar
desde JavaScript. Por eso existe `tools/diagnostico/diagnostico-transparencia.js`: deja la
ventana en el estado en el que **sería** traslúcida si el navegador lo
permitiera —quita los tres fondos opacos y esconde el difuminado de la portada— y
le dice a la persona qué mirar. Si se ve el escritorio, la transparencia real es
posible y se puede ofrecer. Si se ve blanco o negro liso, lo que ya está hecho es
todo lo que se puede dar. Esa pregunta la contesta el usuario mirando, no yo
suponiendo.

La regla es una función pura de dos líneas y aun así me equivoqué **dos veces**
en ella.

**Error mío nº 1: la coma flotante.** La escribí como `1 - transparencia / 100`,
que es la forma natural. Con un 80 eso da `0.19999999999999996`, y ese número
—los diecisiete dígitos— habría acabado tal cual dentro de una variable CSS. Lo
cazó una prueba mía, no el usuario. Se escribe `(100 - transparencia) / 100`, que
es exacta para enteros, y hay una mutación que devuelve la resta antigua para que
nadie la «simplifique» de vuelta.

**Error mío nº 2, que es la lección de siempre.** `aplicarAtenuado` leía el
porcentaje por dentro, de `YTMPip.Settings.get()`. En producción funcionaba: los
dos sitios que la llaman lo hacen siempre con la caché ya cargada. Pero eso la
convertía en una **segunda fuente** de la misma preferencia, y en el momento en
que dos pruebas le pasaron un objeto de preferencias sintético a `applySettings`,
la función se dio media vuelta y leyó la caché. *Una regla duplicada en dos
archivos no es una regla, son dos* — y esta vez la duplicación ni siquiera
cruzaba de archivo, estaba a veinte líneas de distancia. Ahora el porcentaje
entra por argumento en las dos llamadas, que ya lo tenían a mano.

Dos detalles más, los dos con prueba:

- **En pausa no se atenúa nunca.** Se pidió «mientras se reproduce la música», y
  una ventana que se queda medio borrada con la música parada parece una ventana
  rota. Pausar lo deshace solo.
- **El tope es 80 %, no 100 %.** Al 100 la ventana sería invisible, y una ventana
  invisible no se puede volver a encontrar para pulsarle nada. Al 80 queda una
  silueta. Hay una mutación que le quita el tope.

Y una regla de CSS que no estaba pedida pero sin la cual esto sería una trampa:
**acercarse la devuelve entera** (`#ytmpip-root:hover, :focus-within`). Si no,
los botones estarían medio borrados justo en el momento en que se van a usar. A
diferencia de los mandos superpuestos, esto **no** va dentro de
`@media (hover: hover)`: allí el autoocultado lo decide la extensión y sin ratón
no habría forma de recuperar los controles, mientras que aquí el desvanecimiento
lo ha pedido el usuario a propósito — y además queda el `:focus-within`, que en
una pantalla táctil salta al tocar cualquier botón.

Y el porcentaje es **lo que se quita, no lo que queda**: pedir 20 % de
transparencia deja la ventana al 80 % de opacidad. Suena a perogrullada hasta que
se escribe al revés, cosa que hace una mutación.

## El espectro se moría al cambiar de canción, tercer intento

Los dos arreglos anteriores no valieron. El reporte volvió:

> «El espectro se vuelve a pausar si se cambia de canción»

y más tarde llegó la frase que lo resolvió todo:

> «La gráfica funciona bien si la canción se cambia automáticamente, pero si el
> usuario decide cambiar la canción con el siguiente ahí es donde deja de
> funcionar»

**Mi primer diagnóstico no podía contestar la pregunta.** Separaba «congelado» de
«plano» mirando si el canvas estaba vacío. Pero `pip.js` pinta cada barra con
`Math.max(1, ...)`, así que con las barras a cero sigue dejando una raya de un
píxel: el canvas **nunca** queda vacío. Un bucle vivo leyendo silencio se
informaba como `CONGELADO`, que es exactamente la causa contraria. Las dos
posibilidades daban la misma respuesta, y una respuesta que no distingue no es una
respuesta. El usuario me mandó un log lleno de `CONGELADO` y yo estuve a punto de
irme a `pip.js` a buscar un bucle que estaba perfectamente vivo.

**El segundo diagnóstico que escribí también estaba mal, y por la misma trampa de
siempre.** Iba a contar fotogramas parcheando `HTMLCanvasElement.prototype.getContext`
desde la consola. No funciona: los mundos aislados tienen **sus propios
prototipos**, y un parche puesto en el mundo de la página no lo ve el content
script. Habría contado cero fotogramas pasara lo que pasara y me habría
«confirmado» que el bucle estaba muerto aunque fuera a sesenta por segundo. Se
tiró antes de mandárselo al usuario. Es la tercera vez que la separación de mundos
me tumba algo en este proyecto.

**Lo que sí cruza entre mundos es el estado del DOM.** Los prototipos son de cada
mundo, pero el nodo es uno solo, así que `canvas.width` sirve de sonda: se le pone
un valor absurdo, se esperan 150 ms y se mira si alguien lo reescribió. Si volvió,
`pip.js` está dibujando. Eso es `tools/diagnostico/diagnostico-espectro-bucle.js`, y su
veredicto fue inequívoco:

```
[diag2] ===== CAMBIO: "South" -> "All of My Problems…" |
        elemento video#1 -> video#1 (EL MISMO, solo cambio la fuente) =====
[diag2]        fuente nueva: blob:https://music.youtube.com/56e3b52b-…
[diag2 10s] BUCLE VIVO PERO MUDO (barra mas alta 1 px) -> la causa esta en la CAPTURA DE AUDIO
```

**La tercera cosa que puede caducar.** Al pulsar «siguiente» a mano, YouTube Music
reutiliza el **mismo** `<video>` y sólo le cambia el blob, y la pista capturada se
queda en `live` **sin llevar audio**. Ni la identidad del elemento ni la muerte de
la pista se enteran de nada. Por eso el salto automático sí funcionaba: allí la
pista sí llega a terminarse, y el arreglo anterior la cazaba. Son tres preguntas y
ninguna implica a las otras:

```js
if (video === elementoConectado && analizador && !pistaTerminada() && !fuenteCambio(video)) {
```

La fuente **vacía** no cuenta como fuente nueva. Entre dos canciones el elemento
pasa varios segundos sin `currentSrc` —en el diagnóstico se ven, con el vídeo en
pausa a `t=0.0`— y tratar eso como «otra fuente» montaría un `AudioContext` en cada
refresco de todo ese hueco. Vacía significa «todavía no sé», no «otra».

**Y otro fixture que encerraba una suposición mía.** El doble decía
`matarPistaCapturada`: ponía `readyState = "ended"` porque **yo di por hecho** que
eso hacía el navegador al cambiar de fuente. El diagnóstico dice que no. La prueba
pasaba, y pasaba sobre una invención mía. Ahora el doble se llama
`cambiarFuenteSinMatarPista` y su gracia es lo que **no** hace: no mata la pista,
igual que el navegador de verdad. Es el mismo error que el botón de repetir
inventado y que el `{ stop() {} }` sin `readyState`, cometido por tercera vez en el
mismo archivo.

**Una prueba escrita y borrada el mismo día.** Añadí «`desconectar` olvida la
fuente» y en el comentario del código escribí que esa línea «sí cambia el
comportamiento, y hay una prueba que lo dice». Las dos cosas eran mentira:
`fuenteConectada` sólo se lee tras comprobar `video === elementoConectado`, y
`desconectar()` deja el elemento a `null`. La prueba pasaba por otra razón, y la
mutación «`desconectar` se queda con la fuente apuntada» **sobrevivió con la prueba
en verde**. La línea se queda —soltar seis de siete cosas es una promesa a
medias— y ahora es el tercer superviviente deliberado. La prueba se borró, con una
nota en su hueco: una prueba que da sensación de cobertura sin darla es peor que
no tenerla.

**Y una lección sobre el propio mutador.** Al cambiar esa guarda, dos mutaciones
viejas dejaron de encontrar su texto y el script las marcó `??` — «el texto a
mutar ya no existe: la mutación no prueba nada». Sin ese aviso habrían pasado por
supervivientes silenciosos. Se reapuntaron, y las dos vuelven a matar.

## Antes de escribir el ecualizador: preguntar si se puede

> Este apartado se escribió cuando el ecualizador **no existía**, y se ha dejado
> tal cual porque es la mitad honesta de la historia: el permiso para intentarlo.
> Lo que pasó al construirlo de verdad —tres versiones de una atenuación mal
> puesta, un preset afinado tres veces y un instrumento que se rompió él solo—
> está en los apartados siguientes.

El espectro sólo *mira* el sonido. Un ecualizador de verdad —subir graves, elegir
un preajuste— tendría que *tocarlo*, y eso obliga a pasar el audio por
`createMediaElementSource`, que es **una puerta de un solo sentido**: una vez que
un `<video>` se enchufa a un `AudioContext`, su sonido ya no sale por los altavoces
salvo a través del grafo. Si el grafo se rompe, el usuario se queda en silencio en
la página de YouTube Music, sin ninguna pista de que fuimos nosotros.

Por eso no se escribió el ecualizador: se escribió `tools/diagnostico/diagnostico-ecualizador.js`
para preguntar antes. La respuesta, medida en la página real, es que **sí se puede**:
el filtro `lowshelf` entrega exactamente los **+12,0 dB** que se le piden en la banda
de 20–120 Hz, la banda de control de 2–6 kHz apenas se mueve en comparación
(**8,5 dB de selectividad**), no hay DRM que corte el audio al cruzar la puerta, y
`ctx.resume()` devuelve el sonido después de un `suspend()` deliberado —confirmado
de oído, no sólo por consola—.

**Lo que cuesta contar es que el instrumento mintió dos veces, y las dos veces el
error era mío.**

La primera versión medía con `getByteFrequencyData` y exigía una subida del 15 %.
Eso es un error de categoría: esos bytes **no son volumen, son decibelios**. La
escala reparte el rango `[-100, -30] dB` en 256 pasos, o sea **0,2745 dB por paso**,
y todo lo que supere -30 dB se aplasta contra el 255. La medición partía de 224
bytes ≈ **-38,5 dB**, así que quedaban **8,5 dB** hasta el techo… y mi umbral del
15 % de 224 pedía 33,6 bytes, es decir **+9,2 dB**. Le estaba exigiendo al filtro
más margen del que la propia regla permitía representar: era imposible aprobar.
El filtro funcionaba y el instrumento decía que no.

Arreglado eso —`getFloatFrequencyData`, que da decibelios reales sin techo;
`smoothingTimeConstant = 0`, porque el 0,8 por defecto arrastra cada lectura hacia
la anterior y eso sirve para dibujar barras pero no para medir un cambio; y la banda
de graves movida a 20–120 Hz, donde un `lowshelf` con esquina en 200 Hz entrega
todo su refuerzo en vez de la mitad— **el veredicto siguió siendo falso**. Con unos
números perfectos (+12,0 dB clavados en los graves) devolvía «no concluyente»,
porque la banda de control se había movido +3,5 dB y yo había puesto un límite
absoluto de 3 dB.

El fallo: la banda de control estaba en **-71,9 dB**, prácticamente el ruido de
fondo, donde tres decibelios arriba o abajo son lo normal; la de graves estaba en
**-38,2 dB**, unas 2500 veces más energía. Comparar las dos con el mismo listón
absoluto no tiene sentido. Lo que hay que mirar es la **diferencia entre bandas**
(`graves − control ≥ 6 dB`), que es justo lo que cancela cualquier subida general
del volumen —y era exactamente para eso para lo que yo había puesto la banda de
control—. La había construido bien y la estaba usando mal.

Las dos equivocaciones están escritas en comentarios permanentes dentro del
diagnóstico, con la aritmética entera. Un instrumento que ya se ha roto dos veces
merece llevar encima el registro de cómo.

## El ecualizador, ya construido: cinco bandas y una puerta

Cinco filtros en serie —`lowshelf` a 60 Hz, tres `peaking` a 250 Hz, 1 kHz y
4 kHz, `highshelf` a 12 kHz—, de ±12 dB, con cuatro preajustes y la posibilidad
de dejar los cinco números a mano. Se elige en Preferencias, donde están los
deslizadores, y se enciende y apaga desde el botón 🎛 de la ventana flotante.

La puerta de un solo sentido sigue ahí y manda sobre el diseño entero:

- **El valor de fábrica es «Apagado»**, y apagado significa que el audio *no*
  entra en el grafo. Nadie cruza esa puerta sin pedirlo.
- **«Plano» no es «Apagado»**, por mucho que suenen igual. Plano cruza la puerta
  y deja las cinco bandas a cero. Existe porque es el sitio al que se vuelve
  después de trastear, y porque poner cinco ceros a mano sería absurdo.
- **Apagar no deshace el cruce**: puentea. La fuente se suelta de los filtros y
  se conecta directa a la salida. Cerrar el `AudioContext` sería la reacción
  intuitiva y es la peor posible —deja al usuario sin audio hasta que recargue—.
- **Con el ecualizador apagado los deslizadores ni se ven.** Moverlos sin querer
  cruzaría la puerta.

## La atenuación: la misma mentira contada de tres formas

Esta es la parte que costó tres versiones, y las tres veces el fallo lo encontró
el usuario **escuchando**, no una prueba.

El problema real es de la plataforma: **YouTube Music entrega la música sin
ninguna holgura**, pegada al techo digital. Sobre material así, subir una banda
no cabe: hay que hacerle sitio bajando la entrada. Eso es física, no una opción.
Lo que se puede elegir mal —tres veces— es *cuánto* se baja y *qué se le cuenta
al usuario*.

**Versión 1: cobrar de más y llamarlo normal.** La preamplificación valía
`-(subida + 3)`. Ese `+3` era un colchón «por si acaso», y su consecuencia es que
la banda más alta acababa **siempre 3 dB por debajo** de donde estaba con el
ecualizador apagado, hiciera lo que hiciera el usuario. El ecualizador no podía
subir nada: sólo bajar el resto. Y el aviso de la página lo *justificaba* —«subir
los graves baja el volumen general»—, que es por lo que aguantó tanto: el texto
estaba defendiendo el fallo en vez de delatarlo. Lo tumbó una frase:

> «me parece curioso que apagado suena más fuerte que con esta configuración,
> ¿es normal?»

**Versión 2: no cobrar nada y esconder el peaje.** Se quitó la preamplificación
entera y se le fió el trabajo a un `DynamicsCompressorNode` con el umbral en
−1 dB, contándolo como un limitador que «sólo actúa cuando hace falta». Sonaba
mejor. El usuario volvió a decir lo mismo con otras palabras: *«no diría que
suena más fuerte particularmente»*.

Aquí ya no valía discutir de oído, así que se escribió
`tools/diagnostico/diagnostico-limitador.js`, que mide `DynamicsCompressorNode.reduction`
sobre la canción real. Tres canciones, tres géneros, seis vueltas. El resultado
fue unánime:

| fase | el limitador trabaja | cuánto recorta |
|---|---|---|
| «Más graves» | **85–100 %** del tiempo | 2,3–3,2 dB |
| «Plano», las cinco bandas a CERO | **63–99 %** del tiempo | — |

Las dos filas duelen, pero la segunda es peor: **«Plano» estaba comprimiendo**.
Con el umbral por debajo del propio material, un ajuste que promete no tocar nada
estaba aplastando la música todo el rato.

La conclusión fue que **no habíamos quitado la atenuación: la habíamos
escondido**. Los 3 dB fijos y visibles de la versión 1 se habían cambiado por
2–3 dB dinámicos, invisibles y con bombeo. El peaje viejo era peor de tamaño y
mejor de forma: al menos estaba escrito en la pantalla.

**El error, nombrado con precisión:** yo estaba usando la respuesta de una
pregunta para contestar otra. `margenDelLimitador()` contesta a *«¿cuánto puede
absorber sin que se escape nada por la salida?»* → 19 dB. La pregunta que decide
**cómo suena** es *«¿cuánto puede absorber sin empezar a trabajar?»*, y ésa la
contesta la holgura de la canción, que es **cero**.

**Versión 3: cobrar lo justo y decirlo.** El arreglo resultó ser un solo número.
Como `margenDelLimitador() = UMBRAL_DB × (1 − RATIO)`, poner el umbral en **0**
hace que el margen sea 0, y entonces `preamplificacion` pasa a cobrar la subida
del pico **entera y exacta**, sin tocarle una línea al cuerpo de la función. Las
dos correcciones que parecían distintas —«preamplificar de verdad» y «subir el
umbral para que el limitador vuelva a ser una red»— eran literalmente el mismo
cambio.

Medido después, en la página real:

| fase | el limitador trabaja |
|---|---|
| «Más graves» | **0 %** |
| lo mismo, pero sin preamplificar | **99 %** |

El limitador volvió a ser lo que tenía que ser: una red que está ahí y no toca
nada. (Dato honesto que salió de paso: «Plano» **todavía** recorta el 43 % del
tiempo, aunque sólo −0,6 dB de media. La música de esta plataforma llega tan al
tope que ni con el umbral en 0 dBFS se libra. A ese nivel es inaudible, pero no
es cero y no conviene decir que lo es.)

**Y el texto de la interfaz, que cambió con el arreglo.** No puede prometer
volumen. Sólo puede decir lo que cuesta:

> Todo el sonido baja 4 dB para dejar sitio a lo que has subido: eso es lo que
> cuesta. Un ecualizador reparte el sonido, no lo sube; para subir el volumen, el
> control del sistema.

*(Ésa es ya la cuarta redacción, y la única que no cambió por mentir: las tres
primeras hablaban de «la entrada», que es como se llama esto por dentro. Está
contado en «Los textos estaban escritos para el que los escribió».)*

## El `-0` que rompe pruebas de forma desconcertante

Con el umbral a cero, `margenDelLimitador()` calcula `0 * (1 - 20)`, y eso en
coma flotante no da `0`: da **`-0`**. `Object.is(-0, 0)` es `false`, y
`assert.strictEqual` usa `Object.is`. Una prueba que comparaba contra cero
empezó a fallar enseñando `0 !== 0`.

Se arregló en los dos sitios, y de dos formas distintas a propósito:

- En `ecualizador.js`, un `+ 0` al final de la cuenta —con **su propia mutación**
  que lo borra, para que nadie lo quite pensando que es un adorno—.
- En la prueba, comprobando `preamplificacion(preset) + pico === 0` en vez de
  `preamp === -pico`. Esquiva el `-0` y, de paso, **dice mejor la propiedad**:
  que lo que sube el pico es exactamente lo que baja la entrada.

## Un preset tiene dos números: lo que sube y lo que cuesta

«Más graves» se afinó tres veces, y las tres las pidió el oído del usuario.

| versión | ganancias | precio |
|---|---|---|
| 1.ª | `[8, 3, 0, 0, 1]` | **−11 dB** |
| 2.ª | `[7, 0, 0, 0, 1]` | **−7 dB** |
| 3.ª | `[0, 4, -6, -2, 1]` | **−4 dB** |

De la primera a la segunda: *«suena muy flojo con más graves, los otros se
escuchan bien»*. Los otros costaban 7 y 3, así que 7 era el presupuesto conocido.
Y al mirar de dónde salían esos 11 se veía que casi la mitad **no estaba
comprando graves**: el `+3` de 250 Hz es vecino del estante de 60 Hz, así que
además de sus 3 dB propios pagaba el solape. Tres de los once decibelios los
pagaba todo el mundo por una banda que no era la que se venía a buscar.

**La tercera la encontró el usuario a mano, y es mejor que las dos mías.** Su
curva tiene la banda de graves **en cero**: el preajuste que se llama «Más
graves» no sube los graves ni un decibelio. Se oyen más porque ha bajado lo que
competía con ellos —6 dB en medios, 2 en claridad—, y el grave, que sigue
exactamente donde estaba, pasa a ser lo más alto que hay.

Y por eso es el más barato: **bajar no cuesta nada.** El precio lo pone
`subidaDelPico`, que sólo mira lo que sube. Los −6 y los −2 son gratis; el pico
lo pone el +4 de 250 Hz, que además ya no tiene vecina subida y tampoco paga
solape.

> La moraleja, que vale para cualquier preajuste que se añada: cuando algo suena
> flojo, la reacción es subir la banda que se quiere oír, y ésa es justo la cara.
> Bajar sus competidoras da un resultado parecido y sale gratis.

Queda una deuda anotada en el código: el desplegable dice «Más graves» y esto es
más bien un escalonado. Suena a lo que promete, así que el nombre se queda, pero
el nombre y las ganancias ya no dicen lo mismo.

## El instrumento también se rompió, y tres veces

`tools/diagnostico/diagnostico-limitador.js` es el que dio el veredicto, pero antes falló él.
Merece la pena porque los tres fallos son de familias distintas:

**1. `%c` sólo se interpreta en el primer argumento.** El ayudante `log()` ya
gastaba su `%c` en pintar la etiqueta `[limitador]`, así que cualquier `%c`
posterior salía **impreso como texto**. Las líneas escritas para destacar eran
las menos legibles de la consola. Se descubrió sólo porque el usuario pegó la
salida en crudo:

```
[limitador] %cLA PUERTA YA ESTABA CRUZADA. color:#f15a5a;font-weight:bold
```

**2. El `AudioContext` que se quedaba abierto.** Al chocar contra
`InvalidStateError` —el `<video>` ya estaba dentro de otro contexto—, el contexto
recién creado se quedaba huérfano. Chrome los limita por página, así que a la
sexta intentona el error habría cambiado y **habría dejado de mencionar la
puerta**, que era justo el dato. Un `ctx.close()` en la rama de error.

Y con él, la trampa que hizo perder el primer intento entero: para medir hay que
tener el ecualizador **apagado**, y en la lista de opciones «Apagado» y «Plano»
son vecinos. **«Plano» también cruza la puerta.** Ahora el propio error lo avisa.

**3. El peor: mi guarda invalidó tres mediciones buenas.** El resumen comparaba
las dos vueltas y, si el **nivel** se movía más de la cuenta, declaraba «LA
MEDIDA NO VALE». El usuario corrió el diagnóstico tres veces, con tres canciones
y tres géneros, y las tres se lo tiró.

Las tres eran válidas. El veredicto no se apoyaba en el nivel, se apoyaba en el
**porcentaje de tiempo activo** — y ése era estable (85–100 % en las seis
vueltas) mientras el nivel derivaba hasta 9 dB con la canción. Estaba guardando
una conclusión con el ruido de un número que no era el suyo.

> **Cada conclusión hay que guardarla con la dispersión del número en que se
> apoya.** Ahora se calculan dos, y cada afirmación mira la suya.

Fue un defecto de mi instrumento y costó tres vueltas del usuario. Está escrito
dentro del diagnóstico, con el mismo criterio que las dos mentiras de su
antecesor.

## Las pruebas que se pusieron rojas por buenos motivos, y las que casi se quedan verdes por malos

Cambiar el umbral a 0 tumbó **cinco pruebas de golpe**, todas por la misma razón
estructural: la rama alcanzable se invirtió. Antes la preamplificación valía cero
en todo ajuste pedible con los mandos, así que las pruebas perturbaban `RATIO`
para *llegar* a la defensa; ahora la defensa está siempre viva y lo inalcanzable
es lo contrario, así que perturban `UMBRAL_DB`.

Dos archivos **no** se cayeron —`audio-grafo.test.js` y
`ecualizador-cable.test.js`— porque comparan contra `plan(...)` en vez de contra
números escritos a mano. Ese diseño se pagó solo ese día.

Lo interesante vino con el tercer preset. La curva del usuario deja la banda de
60 Hz en **cero**, y había dos pruebas de integración mirando **exactamente esa
banda**:

- Una comprobaba que las ganancias que llegan a los nodos «son las del preset, no
  ceros». Con `graves[0] === 0` habría comparado cero contra cero: **verde,
  comprobando la nada**, y ciega precisamente al fallo que existe para cazar.
- La otra comprobaba que cambiar de preajuste se oye sin esperar a la canción
  siguiente, midiendo el «antes» y el «después» de esa misma banda. Los dos
  valían 0: **verde aunque guardar no moviera nada**.

Las dos miran ahora las cinco bandas, y además afirman **por separado** la
premisa —que el preajuste toca algo, que el después es distinto del antes—. Una
comparación y su premisa son dos afirmaciones distintas y hacen falta las dos.

**Y una tercera, más tonta y más instructiva:** `deepStrictEqual` falló con el
mensaje *«same structure but are not reference-equal»* enseñando dos listas
idénticas una encima de otra. El preajuste vive dentro de la ventana de jsdom, o
sea que es un `Array` con **otro prototipo**. Se arregla con `Array.from`.

La lección general, que ya tiene nombre en este proyecto —*una regla duplicada en
dos archivos no es una regla, son dos*— se aplicó aquí a los **datos de prueba**:
cada número del preajuste escrito a mano en una prueba es una copia esperando a
quedarse atrás. Se cambiaron todos por lecturas de `EQUALIZER_PRESETS`.

## Renunciar a algo para no duplicar suele significar que el dato está mal colocado

El botón 🎛 de la ventana flotante decía sólo «Ecualizador: encendido», nunca
cuál. Y estaba **razonado** en el código: los nombres que lee una persona
—«Más graves», «Voz»— vivían escritos en el desplegable de `options.html`, así
que copiarlos al PiP sería tenerlos en dos sitios.

El razonamiento era correcto y la conclusión estaba mal. Lo que había que
arreglar no era el botón: era que el **nombre de un preajuste viviera dentro del
HTML de una página**. Movido a `EQUALIZER_PRESET_LABELS`, no queda nada que
copiar — `options.js` lo escribe en el desplegable y `pip.js` lo lee para el
botón, que ahora dice «Ecualizador: Más graves».

Sigue siendo un **interruptor**, no una rueda: enciende y apaga, y al encender
vuelve al último ajuste. Pasar de preajuste en preajuste desde una ventana de
340 px le borraría los cinco números a quien los tenga puestos a mano, sin forma
de recuperarlos. Lo que ha cambiado no es lo que el botón hace, es lo que cuenta
de sí mismo.

Los cinco números a mano no tienen nombre que dar, y ahí el PiP sí escribe uno
propio —«ajuste propio»—. No es la copia de ninguna etiqueta: el desplegable lo
llama «A mi gusto» porque allí es una opción que se elige, y aquí es lo que hay
puesto.

## Las barritas: cuando el nombre de un preajuste cuenta lo contrario

El botón ya decía **cómo se llama** lo que hay puesto. Petición siguiente:
*"algo más visible en la ventana, unas barritas o la curva"*. Y tenía más razón
de la que parece, porque el nombre de este preajuste en concreto **miente sin
querer**: «Más graves» tiene los 60 Hz **en cero**. No sube ningún grave; baja
lo que compite con ellos. Quien lea el nombre entiende una cosa y quien mire el
dibujo entiende la que es. Para unos números puestos a mano, además, no hay
nombre que dar: ahí el dibujo es lo único que puede contar qué hay.

**Barritas y no curva**, y no es una preferencia estética: hay **cinco** bandas,
no una respuesta continua. Una curva suave tendría que inventarse qué pasa entre
60 Hz y 250 Hz, y lo que hay entre esas dos frecuencias no es un dato del
programa, es una interpolación bonita. Las barras son exactamente lo que existe.
La raya del cero es la misma que se le puso a cada deslizador en Preferencias, a
propósito: dos superficies que enseñan lo mismo conviene que se parezcan.

Tres decisiones, y las tres son la misma clase de decisión —qué significa cada
cosa que se ve—:

- **Las barras las crea `pip.js`, no el HTML.** Escribir cinco `<span>` a mano
  sería escribir el número de bandas por segunda vez. (En `options.html` sí
  están a mano, y allí hay un motivo que aquí no existe: cada `<label>` necesita
  apuntar al `id` de su deslizador.)
- **Apagado no dibuja plano: se esconde.** Cinco barras a cero y ninguna barra
  se ven casi igual y significan lo contrario — «plano» cruza la puerta de
  `createMediaElementSource` y «off» no la cruza.
- **Una banda a cero sigue teniendo barra**, pegada a la raya. Es el caso del
  preajuste de fábrica: sin eso se vería con cuatro barras y un agujero, y un
  agujero se lee como «aquí no hay banda», que no es «esta banda está plana».

Y una trampa que no da ningún error. El atributo `hidden` esconde porque la hoja
del navegador trae `[hidden] { display: none }`, pero **cualquier regla de autor
con el mismo peso le gana por venir después** — y `.ytmpip-eq-bandas { display:
flex }` lo tiene. Sin una regla que lo desactive a mano, `caja.hidden = true`
pondría el atributo, la prueba que mira el atributo seguiría verde, y las barras
se quedarían a la vista con el ecualizador apagado.

**Aquí me equivoqué, y la corrección es más interesante que el acierto.** Al
añadir las barritas escribí una regla nueva, `.ytmpip-eq-bandas[hidden] { display:
none }`, con un comentario al lado explicando por qué hacía falta. Era **código
muerto**: `pip.css` ya trae, desde mucho antes, un `[hidden] { display: none
!important }` global que cubre todo el archivo con `!important`, y el `!important`
es justo lo que hace que gane. Mi regla no cambiaba nada y su comentario afirmaba
lo contrario de lo que ocurría en el archivo.

Peor: la mutación que yo había escrito para «proteger» esa regla **moría**, lo cual
la daba por buena. Moría contra una prueba que lee el CSS como **texto**, así que
lo único que demostraba era que el texto seguía ahí — y el texto no hacía nada.
Ésa es la lección que quedó escrita en `tools/mutar/mutar-mandos.js`: *una mutación que
muere contra una prueba de texto sólo demuestra que el texto sigue ahí*. Ahora la
regla borrada, el `[hidden]` global documentado, la prueba apuntando a él y la
mutación quitándole el `!important`, que es la mitad que de verdad sostiene el
peso. Sigue siendo una prueba de texto, y también está dicho.

Lo que no se prueba, y no por olvido: que **quepa**. Es lo primero que ensancha
la fila de extras desde que entró el botón del ecualizador, hay `flex-wrap`
puesto, y jsdom no maqueta. Eso se mira en `tools/vista-previa.html`. Y en los
tamaños compacto, *tight* y mini la fila entera está en `display: none`, así que
allí no hay barritas — ni botón: el ecualizador vive entero en esa fila.

Una prueba de aquí es rara y merece explicarse: **comprueba un comentario**. El
código mira el *número* de barras ya dibujadas, no si hay alguna, y el comentario
promete que por eso una sexta banda reconstruiría el dibujo. Escrito y nada más,
ese `!==` se podía cambiar por un `=== 0` sin que se enterara nadie, porque hoy
se comportan igual. Una promesa que ninguna prueba sostiene se rompe justo el día
que hace falta, que es el día en que nadie está mirando ese archivo.

## El panel de Preferencias: lo que se pliega y lo que no

La sección del ecualizador acumulaba once líneas de letra pequeña **antes** del
primer mando, y el efecto de eso no es que se lean: es que se deje de leer
también el único aviso que cambia, el del precio, que está abajo del todo.

- **Arriba, sin plegar, una sola línea**: la que avisa de algo irreversible.
  Es la única que no se puede permitir que nadie se salte.
- **Lo demás, dentro de un `<details>` cerrado**, titulado con la pregunta que la
  gente se hace de verdad: *«¿Por qué al subir una banda suena más flojo?»*.
  Plegado, no borrado: lo que sobra no es la información, es que ocupe media
  sección para siempre.
- **Una raya vertical en el centro de cada deslizador.** Los mandos van de −12 a
  +12 y el cero está en el centro exacto, pero el control nativo no lo marca: con
  las cinco bandas puestas se veían cinco puntos a alturas distintas sin ninguna
  referencia. La forma del conjunto —qué sube y qué baja— *es* el dato de un
  ecualizador, y sin la línea del cero esa forma no se lee.
- **El aviso del precio, fuera del gris.** Era un `.pista` más, con el mismo
  aspecto que los párrafos fijos que nadie relee, y es lo único de la página que
  se mueve al tocar un mando. Ahora lleva fondo propio y una barra de color a la
  izquierda, que es lo que significa: consecuencia de lo de arriba.

Lo único de la maquetación que se puede comprobar gratis —y que falla en
silencio— es una regla de CSS escrita para una clase que la página no usa:
`.ytmpip-banda` frente a `.ytmpip-bandas` es una `s`, y equivocarse no da ningún
error, sólo deja los mandos con el aspecto de fábrica. Esa prueba existe, y con
estos cambios **tuvo dos falsos positivos** que se arreglaron en el guardián y no
bajando la guardia: `querySelectorAll(".x::before")` devuelve cero *siempre*
—un pseudoelemento no es un nodo—, y `[open]` no casaba con nada porque el
`<details>` nace cerrado. Ahora se le quita el `::loquesea` al selector y se
abren todos los `<details>` antes de comprobar, en vez de perdonar los dos
selectores por su nombre —que dejaría pasar un `[opne]` mal escrito—.

## Dos avisos del mutador que no eran del ecualizador

Al pasar `tools/mutar/mutar-mandos.js` sobre todo esto salieron dos cosas, y ninguna
tenía que ver con el rediseño.

**Una mutación viva.** El bucle que escribe los nombres en el desplegable
termina en `etiqueta || opcion.value`: si algún día un preajuste se queda sin
nombre, la lista enseña su clave —«nocturno», feo pero elegible— en vez de una
fila en blanco, que es un preajuste imposible de nombrar al pedir ayuda. Ese
`|| opcion.value` se podía **borrar entero sin poner roja ni una prueba**, y con
razón: hoy no falta ningún nombre. Probarlo pedía una rendija en el banco de
pruebas —cargar las constantes, quitarle un nombre, y sólo entonces cargar
`options.js`— y ahora hay dos pruebas ahí: una dice que cada opción se lee con
lo que dice `constants.js` *y que no sale muda* (sin esa segunda mitad la
comparación sería entre dos vacíos), y la otra quita un nombre a propósito.

**Y una mutación que había dejado de ser equivalente.** Estaba marcada a mano
como imposible de matar, con su párrafo explicando por qué: `clavesEcualizador`
normaliza el valor antes de guardarlo, y los dos únicos caminos que llegaban
allí —el desplegable y los deslizadores— traían el valor ya canónico. Era
cierto **cuando se escribió**. Lo que abrió un tercer camino fue el interruptor
del PiP: ese botón se pulsa con lo que hubiera en storage, incluida basura de
una versión vieja, y ahí el valor llega sin normalizar.

Es la lectura que se le suele dar del revés a una mutación equivalente. No dice
«aquí sobra código»: dice **«aquí todavía no hay ningún camino que lo
ejercite»**. La línea llevaba meses siendo una garantía sin uso, y en cuanto
apareció el uso pasó a ser lo único que impide guardar una cosa y oír otra.

## La carátula late con los graves

Petición aprobada de la lista: que la portada *palpite* con el bombo. Parecía la
más barata de las cuatro pendientes —el espectro ya captura el audio, así que
sólo había que leerlo distinto— y en lo grande lo fue. Lo que no era barato es
que **el analizador que ya existía no puede ver los graves.**

La aritmética no deja margen: el espectro usa `fftSize = 256`, o sea 128 bandas
repartidas entre 0 y 22.050 Hz. Eso son **172 Hz por banda**. El rango de graves
entero (20–120 Hz) cabe dentro de la **banda 0**… que es además la componente
continua, el valor medio de la señal, que no es sonido. Pedirle el bombo a ese
analizador es pedirle un número que no tiene.

La salida fácil era subirle el `fftSize` al analizador de las barras, y está
descartada a propósito: el reparto logarítmico de las barras se calcula sobre
cuántas bandas haya, así que cambiar ese número **reagrupa todas las barras** y
cambia un dibujo que nadie pidió tocar. En su lugar hay un **segundo
`AnalyserNode` colgado del mismo `MediaStreamSource`**, con `fftSize = 2048`:
1024 bandas, **21,5 Hz cada una**, y los graves caen en las bandas 1–6. Un
analizador más sobre la misma fuente no cuesta una captura nueva ni toca la
reproducción; los dos efectos comparten un único grafo y el `AudioContext` sólo
se suelta cuando **ninguno** de los dos lo quiere.

Dos detalles heredados del diagnóstico del ecualizador, y por los mismos motivos:

- **`getFloatFrequencyData`, no `getByte…`**. Los bytes reparten `[-100, -30] dB`
  en 256 pasos y **aplastan contra el 255 todo lo que supere -30 dB**. Los graves
  de una canción masterizada viven por encima de ese techo: con bytes, justo las
  canciones que más pegan darían una línea plana.
- **`smoothingTimeConstant = 0`** en el analizador de graves (el de las barras se
  queda en 0,5). Suavizar mezcla cada lectura con la anterior, que es lo que hace
  bonito un dibujo y lo que **borra** un golpe cuando lo que se quiere medir es
  precisamente el cambio.

**Un golpe es algo relativo.** No hay un nivel de decibelios que signifique
"bombo": lo hay en una canción y no en la siguiente. Lo que se mide es *estar por
encima de lo que se ha estado últimamente*, contra una referencia que persigue al
nivel actual con constante de **1,5 s**; `GOLPE_DB = 9` dB por encima de esa
referencia es un pulso entero. Subir es inmediato (un golpe no espera a que caiga
el anterior) y bajar tarda **250 ms**, que es lo que separa un latido de un
parpadeo. La adaptación se mide **en milisegundos reales, no en fotogramas**
(`alfaPara(ms, msAdaptacion)`), o una pantalla de 120 Hz latiría al doble de
velocidad que una de 60. Y ese alfa se acota a 1: tras un parón largo la
referencia **salta** al presente en vez de inventarse un golpe al volver.

**El JS mide, el CSS decide cuánto se nota.** Lo único que publica el código es
`--ytmpip-pulse`, un número de 0 a 1; el tamaño vive en `--ytmpip-pulse-strength:
0.06` dentro de `pip.css`, y `prefers-reduced-motion` lo pone a cero **sin que el
JavaScript se entere**. El crecimiento es `transform: scale()`, no `width`: así no
hay reflujo y la portada puede cambiar de tamaño 60 veces por segundo sin mover
el título, los controles ni la letra.

Un detalle de nombres que costó una corrección: **«latido» ya estaba cogido**. Es
como se llama desde hace tiempo el tic de 300 ms que repara la barra de progreso
(`pip-latido.test.js`). Esta función se llama **«pulso»** en todo el código por
eso. El renombrado por expresión regular alcanzó de rebote seis comentarios sobre
el tic de la barra y los convirtió en «pulso» —justo la ambigüedad que el nombre
venía a evitar—; están restaurados a mano.

**Lo que la verificación por mutación encontró no fue un fallo del código, fueron
dos redes de más y un doble falso.** El doble falso: el analizador de mentira de
las pruebas rellenaba **todas** las bandas con el mismo número e ignoraba el
suavizado, así que subir el `fftSize`, mover la banda de graves o suavizar antes
de medir eran cambios *invisibles* para el banco —tres mutaciones vivas—. Con un
doble que sabe a qué frecuencia corresponde cada banda y mezcla con el fotograma
anterior, las tres mueren. Las dos redes:

- `Math.min(valores.length - 1, …)` al elegir la última banda: **no puede cambiar
  el resultado** (leer fuera de un `Float32Array` da `undefined`, que el filtro de
  abajo descarta igual). Se queda porque acota **el bucle**, y está marcada como
  superviviente deliberada en `tools/mutar/mutar-pulso.js` en vez de fingir una prueba
  que la proteja.
- `Math.max(0, ahora - msUltimo)`: esa era la **misma regla escrita por tercera
  vez**. Los dos únicos sitios que usan ese hueco ya preguntan si es mayor que
  cero, porque tienen que tratar el primer fotograma de todas formas. **Se
  borró**, y en su lugar hay dos mutaciones contra las guardas que sí sostienen
  algo. Una regla duplicada en dos archivos no es una regla, son dos.

Y una equivocación mía en las pruebas que merece quedar escrita: varias empezaban
en `ms = 0`, y como el hueco anterior se guarda inicializado a 0, la **segunda**
lectura también veía "cero tiempo" y la referencia saltaba entera. Estaban pasando
por un camino degenerado al que un reloj de `requestAnimationFrame` real —que
cuenta desde que se cargó la página— no llega nunca. Ahora todas arrancan en un
`T0` que no es cero.

Lo que ningún número dice es si **queda bien**. Para eso está
`tools/diagnostico/diagnostico-pulso.js`, que hay que correr en `music.youtube.com` con una
canción de graves; el veredicto final es mirarlo.

### El diagnóstico rompía lo que estaba midiendo

Primera medición real, una salsa con el bombo marcado. El veredicto: «los números
dan un pulso usable», tres preguntas contestadas que sí. El usuario, mirándolo:
*"funciona, no se ve tan bien pero sí funciona"*.

En el informe había un número que decía la verdad y que nadie miró:

```
fotogramas: 483 (312 en silencio)
```

**Dos de cada tres fotogramas no traían dato.** Y eso no es "suena bajito":
`getFloatFrequencyData` sólo devuelve `-Infinity` cuando la magnitud es cero, o
sea con el búfer entero a ceros mientras la canción suena. Eran agujeros.

Ahí se explicaba también el reparto que parecía un pulso flojo —76 % del tiempo
por debajo de 0,2—: casi todo ese 76 % **eran los agujeros**, no un efecto tímido.
Cada racha muda le resta al pulso 1 por cada 250 ms, así que se lo lleva por
delante. El arreglo intuitivo —bajar `GOLPE_DB`— habría sido subirle el volumen a
una señal que lo que tenía eran cortes.

La causa resultó ser **el propio instrumento**. El diagnóstico abre su propia
`captureStream()` del mismo `<video>` que ya estaba capturando la extensión, y las
dos se estorban. Apagando el pulso y el espectro en la ventana flotante y
repitiendo la medida:

| | con la extensión midiendo | con la extensión apagada |
|---|---|---|
| fotogramas sin dato | 312 de 483 (**64,6 %**) | 6 de 476 (**1,3 %**) |
| reparto del pulso | 76 % pegado a cero | 30/21/23/15/11 % |
| golpes por minuto | 45 | 142 |

Los 6 fotogramas que quedan son una sola racha al arrancar, mientras el FFT llena
sus 2048 muestras. **La medición estaba sana; el que la rompía era el que la
tomaba.**

Esta es la tercera vez que un diagnóstico de este proyecto miente, y las tres
veces por un motivo distinto: primero un umbral imposible de aprobar (la regla del
15 % sobre bytes), después un listón absoluto donde hacía falta comparar dos
bandas, y ahora **un instrumento que perturba lo que mide**. Las dos primeras eran
errores de aritmética; ésta es de método, y no se ve leyendo el código: sólo
aparece cambiando una condición del experimento.

El archivo lleva ahora las dos defensas que le faltaban. Cuenta los huecos como
resultado de primera clase —cuántos, en cuántas rachas, la más larga—, imprime el
reparto **dos veces** (sobre todos los fotogramas y sólo sobre los que traen dato,
que es lo que separa "pulso flojo" de "medida rota") y, si falta más del 10 %,
**se niega a dictaminar** y explica cómo descartar que el culpable sea él mismo.
De paso, el listón de «el pulso casi no despega» estaba en el 95 %: por eso dejó
pasar como bueno un 76 %. Ahora está en el 85 % y se mide sobre los fotogramas con
dato.

### Lo que de verdad se veía mal: era la forma, no el tamaño

Con la medida limpia, el reparto es éste:

```
0,0-0,2: 30,5 %   0,2-0,4: 20,6 %   0,4-0,6: 22,7 %
0,6-0,8: 15,1 %   0,8-1,0: 11,1 %      valor medio: 0,41
```

Sano para medir, y sin embargo ahí está la respuesta al *"no se ve tan bien"*: la
carátula pasaba **el 70 % del tiempo por encima de 0,2**. No descansaba nunca,
siempre a un tamaño intermedio. Eso no se ve como un latido, se ve como una
vibración continua. Y subirle la amplitud —que era el arreglo que yo tenía
preparado— sólo habría dado un temblor más grande.

Lo que le faltaba no era tamaño, era **forma**. El número se multiplica ahora por
sí mismo en `pip.css`, con la fuerza subida al 10 %: la parte baja del recorrido
se aplasta y la alta se queda entera. Medido en la vista previa, sobre una
carátula de 191 px:

| pulso | escala | crecimiento |
|---|---|---|
| 0,2 | 1,004 | 0,8 px — reposo invisible |
| 0,4 | 1,016 | 3 px |
| 0,6 | 1,036 | 7 px |
| 0,8 | 1,064 | 12 px |
| 1,0 | 1,100 | 19 px — golpe inconfundible |

Con el reparto de arriba, la mitad del tiempo queda por debajo del 2 % —que es lo
que debe ser el reposo— y el 11 % de los fotogramas conserva el golpe entero.

Va en la hoja de estilos y no en el analizador por lo de siempre: el módulo de
audio contesta *cuánto golpe hay* y esa respuesta es verdad tal cual; **cómo de
brusca se quiere la respuesta es una decisión de aspecto**. Eso obligó a comprobar
una cosa más, porque el cambio creaba un riesgo que antes no existía: hasta ahora
`prefers-reduced-motion` ponía la fuerza a cero contra un *valor por defecto*, y
ahora tiene que ganarle a una declaración real con la misma especificidad. Lo
decide el orden en el archivo, así que está verificado leyendo el CSSOM (regla 25
frente a regla 26: gana la de movimiento reducido), y no de memoria.

Verificado también en las **18 configuraciones** de la vista previa que el
crecimiento no rompe ninguna maquetación: el `overflow: hidden` del escenario lo
contiene en todas, desde 4 px en la ventana más pequeña hasta 32 px en la mayor.
Crece hacia dentro, no empuja.

### El pulso también late con el vídeo

Preguntado si el pulso podía valer también para el vídeo. Sí, y **casi gratis**,
que es la parte que merece explicarse: el número ya estaba publicado en
`#ytmpip-root` como `--ytmpip-pulse`, así que cualquier descendiente puede leerlo.
No hay un segundo analizador, ni una segunda FFT, ni un `AudioContext` más. La
medida es la misma; lo único que cambia es **quién la lee**.

Lo que había en `pip.js` era esto, con su motivo escrito al lado:

```js
pulsoActivo = conectado && pulsoPedido && !videoMode;
// "el pulso solo tiene sentido sobre una PORTADA; en modo video la caratula
//  esta en display:none, asi que escalarla no se ve"
```

La primera mitad era una **suposición** y la segunda era verdad. Cierto que
escalar una carátula escondida detrás del vídeo no se ve; falso que no hubiera
nada que hacer latir: en modo vídeo el escenario está ocupado por el vídeo, y
escalar **ese** sí se ve. El arreglo no añade nada a esta línea, le quita la
condición.

Tres decisiones que no son obvias:

- **Se escala `.ytmpip-video-slot`, no el `<video>`.** El `<video>` es el elemento
  real de YouTube Music tomado prestado, con estilos en línea que hay que
  devolverle tal cual estaban. Al hueco —un `<div>` nuestro— se le puede hacer lo
  que se quiera. `transform: scale()` además no reflowea, cosa que importa más con
  vídeo que con una imagen.
- **Una sola regla para los dos**, con la única diferencia metida en una variable
  (`--ytmpip-pulse-strength`). La curva es una: si el `calc` se copiara a un
  segundo selector, afinarla más adelante significaría acordarse de dos sitios, y
  ésa es la regla que este proyecto persigue desde el principio.
- **El vídeo late menos: 0,06 contra 0,1.** La carátula entra con `object-fit:
  cover` —ya viene recortada—, así que crecer un 10 % se come borde de portada. El
  vídeo entra con `contain`, o sea que se ve **entero**, y en modo superpuesto
  ocupa la ventana de lado a lado: ahí el mismo 10 % recorta cara, letra
  sobreimpresa o créditos. **Esto es un juicio, no una medición**, y conviene
  decirlo: el 0,1 de la carátula salió del reparto que midió
  `tools/diagnostico/diagnostico-pulso.js`, pero eso midió la *señal*, que es idéntica para
  los dos. Cuánto recorte tolera un vídeo no lo mide esa herramienta ni ninguna
  otra de aquí. Si al usarlo se queda corto o largo, el número a mover es ése y
  sólo ése.

Lo que **sigue** apagando el pulso es la letra en grande, y por un motivo distinto:
con la letra ocupando el escenario no hay ni carátula ni vídeo a la vista, y ahí la
FFT por fotograma sí sería para nadie. Esa condición vive en `alguienQuiere`, no en
`pulsoActivo`, y tiene mutación propia para que no se borre de paso.

De rebote, la etiqueta del botón: decía **«Pulso de la carátula»** mientras hacía
latir un videoclip. Ahora dice «la imagen». Se descartó la salida fácil —cambiar el
texto según `videoMode`, que está ahí mismo y salía gratis— porque el botón pasaría
a decir dos cosas distintas según la canción, y lo que hace es una. **Vago y cierto
antes que preciso y cambiante.** Hay una prueba que lo comprueba en los dos estados
y en el HTML, porque una etiqueta que cuenta lo contrario de lo que pasa es peor que
una vaga, y quien va con lector de pantalla no tiene otra cosa que leer.

**Lo que no se puede verificar aquí**: si 0,06 es la cantidad correcta. jsdom no
maqueta, así que las pruebas comprueban que la regla existe, que el hueco del vídeo
está dentro, y que su fuerza es **menor** que la de la carátula —el sentido de la
decisión— pero no el número. Se ve o no se ve mirándolo.
