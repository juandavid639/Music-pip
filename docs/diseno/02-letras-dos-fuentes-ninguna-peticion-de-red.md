# Letras: dos fuentes, ninguna petición de red

La regla no ha cambiado: **solo se lee lo que ya está en la página**. No se
consulta ninguna API externa, no se hace scraping de terceros y no se almacena
el texto. Lo que sí ha cambiado es que en esa página puede haber **dos** paneles
de letras, y se miran en este orden:

1. **Better Lyrics**, si el usuario tiene esa extensión instalada.
2. El panel nativo de YouTube Music (LyricFind).

El orden no es un capricho. Better Lyrics **oculta** el panel nativo (le pone la
clase `blyrics-hidden`) y planta el suyo encima. Con el orden inverso pasaba
esto: la canción no tenía letra en LyricFind, `isLyricsTabDisabled()` cortaba en
seco y devolvíamos "no disponible"… mientras el usuario tenía la letra delante,
puesta por Better Lyrics. Y lo peor no era fallar, sino que estábamos
contestando sobre un panel que ya nadie ve.

## El fixture inventado, y lo que costó

Este apartado estuvo mal escrito, y merece contarse porque el error fue de
método, no de código.

El fixture de Better Lyrics decía estar *"copiado de la fuente de Better Lyrics
(`injectLyrics.ts`)"*. **No lo estaba.** Estaba inventado a partir de lo que
parecía razonable. Y como el lector se escribió contra ese fixture, las pruebas
pasaban en verde mientras en la página real la letra salía así:

```
Walkingdownthestreettonight
I'vecometosharebadintentions
```

Dos suposiciones falsas, las dos plausibles:

- Que el texto vivía en un `.blyrics-line-main`. **Ese elemento no existe** en la
  versión publicada de Better Lyrics; es de una reescritura que todavía no han
  lanzado. El selector fallaba siempre y se caía a la rama de reserva.
- Que entre los `<span>` de cada palabra había espacio. **Nunca lo hay**: Better
  Lyrics descarta los trozos en blanco al construir el DOM y pinta el hueco con
  CSS (`margin-right` sobre los que llevan `blyrics--has-trailing-space`). Los
  espacios no se perdían por el camino — no existían, y `textContent` no podía
  inventarlos.

Lo grave es que el fixture inventado llevaba saltos de línea entre los `<span>`.
El HTML los convierte en nodos de texto en blanco, así que `textContent`
devolvía las palabras separadas. **El fixture no sólo no cazaba el defecto: lo
tapaba**, y encima generó un "arreglo" (colapsar espacios) para un problema que
sólo existía en él. Un fixture inventado es peor que no tener fixture, porque da
confianza en lugar de quitarla.

Ahora está contrastado contra el código real del repositorio
`better-lyrics/better-lyrics`, y hay **dos** fixtures: el de la versión publicada
y el de la reescritura sin publicar, que llegará sola a los navegadores sin que
nosotros toquemos nada. El lector distingue las dos y da el mismo resultado.

De paso salió un tercer defecto que nadie había notado: los coros de fondo se
colaban en la letra. Se filtraba `.blyrics-background-line`, que es el nombre de
la versión **no publicada**; en la instalada se llama `.blyrics-background-lyric`
y no lo quitaba nadie.

Lo que sí sigue siendo cierto: no se lee el `textContent` de la línea entera,
porque cada línea lleva colgadas la traducción, la romanización y los coros, y
concatenarlas da un renglón ilegible. Es la misma trampa del `.footer` con
"Fuente: LyricFind", con otro disfraz.

Un detalle contraintuitivo: el espacio se pone **sólo** donde Better Lyrics dice
que lo hay, nunca entre todas las palabras. Separarlas todas es la solución
ingenua y rompe con las palabras largas, que la extensión trocea en varios
`<span>` para poder cortar de línea: "intentions" saldría como "inten tions".

Si Better Lyrics marca `data-no-lyrics="true"` (tampoco la ha encontrado ella),
se cede el turno a la ruta nativa en vez de pisarla. Mirar primero no significa
ganar siempre: significa ganar cuando se tiene algo que ofrecer.

La atribución se conserva: la fuente se muestra como `LRCLIB (Better Lyrics)`,
con el proveedor real que Better Lyrics declara en su pie.

## La letra deja de ser un bloque: sincronizada e interactiva

Petición directa de uso real: *"si la canción no tiene vídeo, que aparezca la
carátula y la letra recorriendo; y la letra sería mejor interactiva y no
estática"*.

La materia prima ya estaba en la página: cada línea de Better Lyrics lleva un
`data-time` con el segundo en que empieza a cantarse (es lo que la propia
extensión usa para su animación). El lector ahora entrega la letra **partida en
líneas, cada una con su tiempo**, además del texto plano de siempre — que sigue
existiendo porque es la firma con la que se detecta que la letra cambió y el
formato que entienden el popup y la ventana de respaldo.

Con tiempos, la ventana flotante hace tres cosas:

- **Resalta la línea que suena** y desplaza la lista hasta ella. La decisión de
  *cuál* suena es una función pura (`activeLyricAt`), probada como `timelineFor`:
  la de mayor tiempo de inicio que ya haya empezado, sin asumir que las líneas
  vengan ordenadas. La trampa que vigila su prueba más importante: `null <= 30`
  es `true` en JavaScript, así que sin filtrar los `time` null una letra sin
  tiempos entera "empezaría" en el segundo 0.
- **Saltar con un clic** (o Enter/espacio: cada línea con tiempo es un botón
  para el teclado) a ese momento de la canción.
- **Modo karaoke sin vídeo**: si la canción no tiene vídeo y hay letra, el panel
  se abre solo — sin redimensionar la ventana, porque agrandar la ventana que el
  usuario dejó pequeña es decidir por él. Si el panel no cabe (ventana
  compacta), lo que aparece es **la línea que se está cantando bajo el título**,
  y un clic sobre ella despliega la letra completa.

Esa línea bajo el título nació como un subtítulo: 12px, cursiva, un solo renglón
con puntos suspensivos. El uso real la puso en su sitio — *"Sin ti ya no podre
escu…"* — la mitad de cada verso se perdía. Ahora es la protagonista de la
ventana pequeña: más grande y en negrita que el artista, con **dos renglones**
antes de recortar (un verso casi nunca necesita más), y el título y el artista
se comprimen para dejarle sitio, que fue justo lo que sugirió el usuario
(*"puede ser subiendo el titulo y el artista"*). La compresión sólo ocurre
cuando la línea está de verdad a la vista (modo karaoke con el panel oculto por
tamaño): en una ventana grande con panel propio, el título no cede nada.

### Lo que viene después

Segunda petición sobre la misma línea: *"puede mostrar que viene después, más
pequeño y no en negrita pero que se sepa que sigue esa frase siguiente; si está
la ventana más grande que permita ver más letra"*. Debajo de la línea que suena
van hasta tres versos apagados, cada uno un poco más que el anterior, para que se
lean como una cola y no como cuatro frases del mismo rango.

Las dos decisiones que tiene esto:

- **Cuáles.** Las siguientes con texto, saltándose los separadores de estrofa —
  que en la letra vienen como líneas en blanco. De adelanto no dicen nada: la
  pregunta que responde esto es «qué frase viene», no «cuánto falta para la
  próxima estrofa». Un hueco donde se esperaba una frase parecería un fallo.
- **Cuántas.** Se preparan **tres siempre** en JavaScript y las recorta el CSS de
  densidad por altura: tres en ventana grande, dos en `tight`, una en `mini`.
  Podría haberse decidido en JS leyendo el alto, y sería la misma regla escrita
  en dos sitios — el error que este proyecto ya ha pagado cinco veces. El «cuántas
  caben» vive donde ya viven las reglas que esconden el álbum, los extras y las
  acciones. Por eso las pruebas cubren *cuáles* y no *cuántas*: comprobar el
  recorte desde JavaScript significaría escribir esos umbrales por segunda vez.

La línea que suena y su adelanto se esconden **siempre juntos**, desde una única
función (`ocultarLineaEnVivo`). Un adelanto suelto, sin la frase actual encima,
es letra sin contexto en mitad de la ventana; había tres sitios distintos
ocultando la línea y ahora los tres llaman a esa función. Los párrafos se
reconstruyen sólo cuando cambia el texto (se compara una firma): `updateNowLine`
corre varias veces por segundo y rehacerlos en cada pasada haría parpadear la
letra.

Tres renuncias deliberadas:

- La letra nativa (LyricFind) **no trae tiempos y no se inventan**: se pinta por
  líneas pero sin resaltar ni saltar. `time: null` significa "no sé cuándo
  empieza", nunca 0, que afirmaría "empieza al principio".
- El autodesplazamiento **se aparta 4 segundos** cuando el usuario hace scroll
  en el panel: está leyendo otra parte de la letra y arrancarle el scroll de las
  manos cada 300 ms dejaría el panel inusable. Saltar a una línea lo reactiva.
- Cerrar el panel a mano es una orden: el modo karaoke **no vuelve a abrirlo**
  en esa ventana.

El resalte va por temporizador propio de la ventana flotante (los timers de
`pipWindow` mueren con ella, no puede quedar un tick huérfano) leyendo
`currentTime` directamente del `<video>`, en vez de esperar al siguiente
mensaje de estado.

### La cabecera que desaparecía: `scrollIntoView` desplaza de más

Dos síntomas reportados que parecían no tener nada que ver — *"al cambiar la
ventana de tamaño aparece el error visual en la parte inferior"* y *"se oculta la
opción de poner vídeo"* — eran el mismo fallo, y ninguno de los dos lo conseguí
reproducir en `tools/vista-previa.html`. A los tamaños exactos del pantallazo la
vista previa pintaba todo en su sitio. Así que en vez de arreglar a ciegas
escribí `tools/diagnostico/diagnostico-ventana.js`, que se pega en la consola de la pestaña y
alcanza la ventana flotante por `documentPictureInPicture.window`. La respuesta
fueron dos líneas:

```
body.scrollTop: 43.63
cabecera   y=-36..-10   → FUERA de la ventana
```

El documento entero estaba desplazado 43 px hacia arriba. La cabecera se salía
por arriba llevándose el botón de vídeo dentro (síntoma 2), y por abajo quedaba
el hueco que dejaba (síntoma 1). Un solo fallo con dos caras.

Lo provocaba el autodesplazamiento de la letra. `scrollIntoView` no desplaza el
contenedor con scroll: desplaza **todos los antepasados** hasta dejar el elemento
a la vista, y el `<body>` es uno de ellos. Y aquí está lo que no es evidente y
por eso el CSS parecía correcto: `html, body { overflow: hidden }` **ya estaba
puesto** y no protege de nada. `overflow: hidden` prohíbe el scroll del usuario,
no el programático; un contenedor así se sigue pudiendo desplazar desde
JavaScript. La vista previa no lo reproducía porque allí no corre el temporizador
de la letra: no era un fallo de maquetación, era la maquetación siendo movida.

El arreglo es dejar de pedirle al navegador que centre y calcularlo: se desplaza
el panel y nada más. La cuenta está aparte (`centrarEnElPanel`), es pura y se
mide con rectángulos y no con `offsetTop`, que se mide contra el antepasado
*posicionado* — el día que alguien le ponga `position: relative` a un contenedor
intermedio, la letra se iría a otro sitio sin que nada más cambiara. Las pruebas
no comprueban que la línea quede centrada (eso necesita maquetación, y jsdom no
la tiene) sino **quién se desplaza**, que es exactamente lo que falló.

Honestidad sobre cobertura: lo automatizable sin una ventana PiP real es
`activeLyricAt`, la extracción de líneas con tiempo y la elección del adelanto
(probadas y verificadas por mutación). El temporizador, el autodesplazamiento y
el recorte del adelanto por altura están verificados leyendo el código, en la
vista previa y usándolo, no por pruebas.

### "El Conectado sobre el PiP": qué cede cuando el texto no cabe

Reportado con un pantallazo de una ventana de 385×160 en modo karaoke: *"aparece
el conectado sobre el pip y los controles también"*. Esta vez la vista previa sí
lo reprodujo, y midiéndola salió el número que lo explica todo: el bloque de
texto pedía **69 px** de alto y el hueco que le quedaba era de **53**.

Los 16 px que sobraban no desaparecían: el cuerpo centra su contenido con
`align-items: center`, así que se repartían **a los dos lados**. Por arriba el
título subía hasta meterse debajo del "Conectado" de la cabecera; por abajo el
adelanto se plantaba encima de la barra de progreso. Dos quejas, un solo
desbordamiento partido por la mitad.

La tentación era restar píxeles hasta que cuadrara. No lo hice porque un
presupuesto ajustado a mano se rompe con la primera línea larga, con la primera
canción de título kilométrico o con el primer idioma que ocupe más. Un número
exacto no es una regla: es una coincidencia con fecha de caducidad. Lo que había
que decidir era **qué cede**, y de eso este archivo ya tenía doctrina escrita
(primero el álbum, luego los extras, luego las acciones de texto). Faltaba
continuarla dentro del bloque de la letra:

- el bloque se **estira** al hueco (`align-self: stretch`) en vez de crecer fuera
  de él, y lo que no quepa se recorta **dentro**, nunca sobre el vecino;
- el **adelanto** es lo único que se encoge (`min-height: 0`), que es justo lo más
  subordinado que hay en pantalla: ya está apagado, sin negrita y en gris;
- título, artista y línea actual llevan `flex-shrink: 0`.

Ese último punto lo añadí después de medir, no antes, y es el error que estuve a
punto de dejar pasar. Con sólo las dos primeras reglas, flex reparte el
encogimiento entre **todos** los hijos: a 385×130 el título quedaba en 8 px de
alto con las letras cortadas por la mitad. Ceden porque llevan `overflow: hidden`
para los puntos suspensivos, y ese `overflow` anula el mínimo automático de flex
sin que se note absolutamente nada hasta el día en que falta sitio.

El centrado lleva `justify-content: safe center`: centra mientras cabe y se pega
al principio en cuanto no cabe. Sin el `safe`, el propio centrado empuja el
título por encima del borde superior y lo recorta por arriba, que es volver al
mismo síntoma por otro camino.

Y lo que se pidió explícitamente —*"si los puedes poner más pequeños y
opacidad"*—: en `mini` la cabecera baja a botones de 22 px y el transporte a 24
(30 el de reproducir), y cabecera, estado y controles se quedan al **70 %** de
opacidad, volviendo al 100 % con el ratón encima o con `:focus-within`, que es lo
que evita dejar al teclado navegando a ciegas por unos botones a medio ver. Se
atenúan, no se esconden: en una ventana de bolsillo lo que se mira es la canción,
pero los mandos siguen ahí y siguen pulsándose. Con `prefers-reduced-motion` se
conserva la atenuación y se quita el fundido — es contraste, no movimiento.

Sin pruebas nuevas: aquí no hay una sola decisión en JavaScript, es CSS de punta
a punta, y la regla acordada es probar donde hay lógica y mirar el resto en
`tools/vista-previa.html`. Se comprobó midiendo cajas reales en seis tamaños; los
dos del caso reportado (385×160 y 385×130) quedan en la rejilla para que no haya
que volver a montarlos a mano.

Dónde está el suelo, dicho sin maquillaje: a 385×160 entran título, artista,
línea actual y una línea de adelanto, con 5 px de aire por arriba y por abajo. Por
debajo de unos 145 px de alto el adelanto ya vale 0 y la línea actual empieza a
recortarse **dentro de su caja**. Sigue siendo un recorte, no un solape: se pierde
texto, pero nada se pinta encima de nada.
