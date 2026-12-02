# Pruebas

```bash
npm install   # solo la primera vez (jsdom es la única dependencia)
npm test
```

Las pruebas usan el runner nativo de Node (`node --test`) y jsdom, y piden **Node 21 o
más** (`engines` en `package.json`): el patrón `"tests/**/*.test.js"` de `npm test`
lo expande el propio `node --test` solo desde la 21, y en la 20 no encuentra ningún
archivo. *(Aquí ponía «806 pruebas»: eran 891 cuando la auditoría lo leyó. Se quita el
número por la misma regla que el de las preferencias de arriba.)* **La extensión
sigue sin paso de compilación**: el arnés de `tests/helpers/entorno.js` evalúa los
archivos de `src/` tal cual, sin transformarlos. Funciona porque todos los módulos
son `(function (root) { ... })(self ?? globalThis)`, así que dentro de jsdom
`self` es la ventana y `YTMPip` se construye igual que en un content script real.

> **El número de arriba es medido, no sumado.** Aquí hubo durante meses una
> suma manual: cada tanda corría solo sus archivos nuevos y sumaba sus pruebas al
> total anterior, y esa aritmética se fue quedando corta sin que nadie la
> cotejara (llegó a decir 463 cuando había 645). Al cerrar la función de la cola
> se corrió por fin la suite ENTERA (`npm test`, todo en verde), el runner contó
> 645, y desde entonces la regla es correrla completa al cierre de cada función:
> el 665 lo contó el runner al cerrar el temporizador de apagado, el 688 al
> cerrar el ecualizador por canción, el 697 al cerrar la localización, el 704
> al cerrar la accesibilidad, el 707 al cerrar el velo de la cabecera, el 709
> al cerrar la fase 0, el 715 al cerrar el contrato del adaptador y el 722 al
> cerrar el adaptador de YouTube normal; desde entonces cada tanda deja su
> recuento en su propia sección (el último: 806 al cerrar la letra en fase).
> Aquella primera
> corrida completa destapó además una avería real que llevaba tandas escondida
> precisamente porque nadie lo corría todo; está contada en «La avería que
> destapó correrlo todo», más abajo.

> **Qué se corrió en la tanda del adaptador de YouTube normal**: primero el
> archivo nuevo, `adaptador-youtube.test.js` (**7 de 7 a la primera**), junto
> con el del contrato, que cambió UNA aserción (los ids registrados de serie
> ahora son dos, porque el entorno carga ambos adaptadores como el manifest).
> La confesión de esta tanda no fue de código sino de andamio: el fixture
> original ponía TODOS los señuelos detrás del elemento bueno, así que
> des-anclar el selector del título habría seguido acertando por puro orden
> de documento y el guardia estaba en verde de adorno. Se descubrió al
> predecir la mutación M2, y el fixture pasó a poner señuelos DELANTE a
> propósito (el diagnóstico midió cuántos hay, no en qué orden están). Al
> cierre, la suite ENTERA: **722 de 722**, el total medido de arriba (715 + 7).
>
> **Mutación dirigida, a mano** (cinco mutaciones aplicadas y restauradas una
> a una, verificando cada restauración con la corrida en verde). **5 de 5
> detectadas, 0 sobreviven, 7 fallos provocados en total — y los siete
> predichos con su prueba exacta ANTES de ejecutar**: hacer que
> `getPageTrackTime` lea la barra helada (1 — la prueba estrella contesta 16
> en vez de 40.3), des-anclar el título a `#title` (2 — el señuelo previo
> gana), des-anclar el like a su selector suelto (1 — `closest` delata al
> señuelo), quitarle a `mediaElement` el selector del reproductor (2 — gana
> la precarga y el tiempo sale del video equivocado) y mentir con la
> capacidad `letras: true` (1 — las capacidades se recorren por la lista del
> contrato). La historia está en «El adaptador de YouTube normal».

> **Qué se corrió en la tanda del contrato del adaptador**: primero el archivo
> nuevo solo, `contrato-adaptador.test.js` (**5 de 6 a la primera**; el sexto
> fallo era del andamio y no del código: `registradosIds()` devuelve un Array
> del reino de jsdom y `deepStrictEqual` también compara prototipos — se cruza
> con `Array.from` y quedó **6 de 6**), y al cierre la suite ENTERA: **715 de
> 715**, que es el total medido de arriba (709 + 6). Las 709 de antes pasaron
> SIN tocar una aserción, que era la promesa de la tanda: cimentación invisible.
>
> **Mutación dirigida, a mano** (cinco mutaciones aplicadas y restauradas una a
> una, verificando la restauración con la corrida en verde y con un grep de
> `MUTACION` que volvió vacío). **5 de 5 detectadas, 0 sobreviven, 6 fallos
> provocados en total**: la elección ignora el hostname y devuelve siempre el
> primero (1 — el falso de Spotify deja de encontrarse), apagar la validación
> de métodos (1 — el adaptador sin `getRepeatMode` firma sin morir), tolerar
> la capacidad desconocida (1 — el «aletorio» del error de tecleo vive),
> publicar una COPIA del adaptador en vez del objeto (2 — las dos pruebas de
> identidad lo cazan: la copia rompería `setBorrowedMedia`, que vive en el
> clausurado del original) y romper la red de seguridad del primer registrado
> (1 — el hostname que nadie declara se queda sin adaptador). La historia está
> en «El contrato del adaptador».

> **Qué se corrió en la tanda de la fase 0 (la pestaña de letras por texto)**:
> primero el archivo tocado, `lyrics-reader.test.js` (**30 de 30 a la
> primera** — la prueba consagrada de «la segunda cabecera» reescrita para
> contar la verdad nueva: por texto primero, y con tres pestañas texto y
> posición deben coincidir; el mundo temido de las cuatro pestañas con la
> intrusa «LETRAS DEL MOMENTO» en la posición [1] y `read()` sobreviviendo
> con AVAILABLE; y el francés `SUIVANT · PAROLES · SIMILAIRES`, donde ningún
> texto se reconoce y manda la posición), y al cierre la suite ENTERA:
> **709 de 709**, que es el total medido de arriba (707 + 2).
>
> **Mutación dirigida, a mano** (cuatro mutaciones aplicadas y restauradas una
> a una, verificando cada restauración con la corrida en verde). **4 de 4
> detectadas, 0 sobreviven, 4 fallos provocados en total**: volver a la
> posición pura de ayer (1 — el mundo temido la mata), desanclar la regex
> (1 — el señuelo «LETRAS DEL MOMENTO» existe exactamente para eso), quitarle
> la `/i` (1 — el «LETRA» en mayúsculas del fixture deja de reconocerse y se
> cae en la intrusa) y torcer el último recurso a `headers[0]` (1 — la
> francesa vigila al último recurso en persona). La historia está en «La fase
> 0: el sitio real, por fin delante».

> **Qué se corrió en la tanda del velo de la cabecera**: primero el archivo de
> accesibilidad con sus tres pruebas nuevas, `accesibilidad.test.js` (**10 de
> 10 a la primera** — el velo existe en los dos temas, llega a los bordes
> restando las variables del relleno y no roba clics; el estado y el acento de
> «Sin conexión» pasan AA en los ocho peores casos, con la superficie compuesta
> capa a capa; y el degradado muere antes del título, con la cola y el desborde
> midiendo lo mismo), y al cierre la suite ENTERA: **707 de 707**, que es el
> total medido de arriba (704 + 3).
>
> **Mutación dirigida, a mano** (nueve mutaciones aplicadas y restauradas una a
> una, verificando cada restauración con la corrida en verde). **9 de 9
> detectadas, 0 sobreviven, 11 fallos provocados en total**: debilitar el velo
> oscuro a 0.4 (1 — el mensaje dice «sin conexión» = 3.84 < 4.5: el acento es
> el primero en caer, como predijo la maqueta), borrar el velo del tema claro
> (3 — y una de las cuentas enseña el desastre de heredar en silencio: el velo
> oscuro compuesto sobre el tema claro deja el estado en 1.65), `z-index: 1` en
> vez de −1 (1), quitar `pointer-events: none` (1), volver el relleno del
> contenido un número suelto (1), última parada del degradado opaca a 0.3 (1),
> desborde de abajo a −24px con la cola del degradado en 12 (1), borrar la
> excepción del superpuesto (1) y quitarle a mini sus variables de relleno (1).
> La historia está en la sección del velo de la cabecera.
>
> **Qué se corrió en la tanda de la accesibilidad**: primero el archivo nuevo
> solo, `accesibilidad.test.js` (**7 de 7 a la primera** — la región aria-live
> cosida y vacía en el HTML, la clase que oculta sin silenciar, el anuncio del
> cambio de canción con sus tres negativas —la primera no, el repintado no, la
> nada no—, la animación que sobrevivió a la mudanza, y el contraste WCAG de los
> dos temas con las cuentas hechas), y al cierre la suite ENTERA: **704 de
> 704**, que es el total medido de arriba (697 + 7).
>
> **Mutación dirigida, a mano** (diez mutaciones aplicadas y restauradas una a
> una, verificando cada restauración con la corrida en verde). **10 de 10
> detectadas, 0 sobreviven, 15 fallos provocados en total**: anunciar también
> la primera canción (2 — la del anuncio y la premisa de la animación),
> anunciar sin título (1), usar siempre la clave larga y leer la coma huérfana
> (1), quitarle la memoria al detector de cambios (4 — sin `lastSongKey`
> escrito, «primera» no deja de serlo nunca y no se anuncia ni se anima nada),
> quitarle el `role="status"` a la región (1), darle texto de fábrica (2 — la
> estática y la de comportamiento, que esperaba la región vacía tras la primera
> canción), `display:none` en la clase oculta (1), aclarar el texto tenue del
> tema claro a `#9e9e9e` (1 — el mensaje dice 2.68 < 4.5, el mismo número de la
> cuenta a mano), borrar la redefinición de `--ytmpip-text` en el tema claro
> (1) y debilitar el tramo inferior del velo oscuro a 0.2 (1 — 3.88 < 4.5). La
> historia está en la sección de la accesibilidad.
>
> **Qué se corrió en la tanda de la localización**: primero el archivo nuevo
> solo, `localizacion.test.js` (**9 de 9 a la primera** — paridad de claves entre
> catálogos, el español del HTML contra el del catálogo byte a byte, toda clave
> usada existe en los dos idiomas, los huecos `$1` coinciden, el catálogo dice lo
> mismo que las constantes de respaldo, `_locales` viaja en el paquete, y el
> comportamiento de `textos.js`: clave pelada sin catálogo, `aplicar()` que no
> toca lo que no resuelve, y la caché como paracaídas), y al cierre la suite
> ENTERA: **697 de 697**, que es el total medido de arriba (688 + 9).
>
> **Mutación dirigida, a mano** (nueve mutaciones aplicadas y restauradas una a
> una, verificando cada restauración con la corrida en verde). **9 de 9
> detectadas, 0 sobreviven, 11 fallos provocados en total**: quitar el
> `cache.set` del paracaídas (1), hacer que `t()` devuelva `""` en vez de la
> clave pelada (2 — también mata la del paracaídas, porque su tercera aserción
> exige la clave para lo nunca resuelto), hacer que `aplicar()` escriba siempre y
> vacíe el nodo sin clave (1), escribir `aria` en vez de `aria-label` (1),
> desincronizar «La ventana flotante» del catálogo respecto del HTML (1), borrar
> `guardado` del catálogo inglés (2 — la paridad de claves y la de claves
> usadas), quitarle el `$1` a `adelantar_segundos` en inglés (1), cambiar el
> respaldo `voz: "Voz"` por `"Vocal"` (1) y sacar `_locales` de la lista blanca
> del empaquetador (1). La historia está en la sección de la localización.
>
> **Qué se corrió en la tanda del ecualizador por canción**: primero el archivo
> nuevo solo, `ecualizador-por-cancion.test.js` (**22 de 22 a la primera** —la
> clave y la criba, la máquina de devoluciones, la chincheta con el `pip.js` de
> verdad, la carrera de la carga y el latido con el orquestador entero— y
> **23 de 23** tras la prueba que dejó el mutante superviviente), y al cierre la
> suite ENTERA: **688 de 688**, que es el total medido de arriba (665 + 23).
>
> **Mutación dirigida, a mano otra vez** (ocho mutaciones aplicadas y
> restauradas una a una, verificando cada restauración con la corrida en
> verde). **7 de 8 detectadas a la primera, con 9 fallos provocados**: `cargar()`
> deja de olvidar la canción actual (1), se pierde la corrección de «lo que
> sonaba al empezar» tras una devolución (2, incluida la regresión derivada a
> mano), la prueba del delito vuelta `true` (1), la criba de punto fijo
> desaparece (2), la expulsión come por el final (1), el orquestador pierde la
> llamada del latido (1) y el clic de la chincheta deja de repintar (1). La
> octava —quitar el retorno temprano de «misma canción»— **SOBREVIVIÓ a las 22**
> y destapó un agujero real: el latido repetido sobre una canción fijada le
> volvería a quitar el mando al usuario. Ganó su prueba, se volvió a aplicar el
> mutante para verla fallar (1 fallo, exactamente ella), y con ella son **8 de 8
> y 10 fallos**. La historia está en la sección del ecualizador por canción.
>
> **Qué se corrió en la tanda del temporizador de apagado**: primero el archivo
> nuevo solo, `temporizador-apagado.test.js` (**20 de 20** — la lista, el módulo
> con el reloj inyectado, el botón con la luna, y dos con el orquestador de
> verdad en marcha), y al cierre la suite ENTERA: **665 de 665**, que es el
> total medido de arriba (645 + 20, y por una vez la suma y la medida
> coinciden).
>
> **Mutación dirigida, esta vez a mano** (ocho mutaciones puntuales aplicadas y
> restauradas una a una, sin escribir un mutador: ninguno de los existentes toca
> estos archivos y ocho ediciones no ameritan una herramienta). **8 de 8
> detectadas, 0 sobreviven, 13 fallos provocados en total**: quitar la criba de
> basura en `fijar` (1), no consumir el plazo al vencer (3), quitar el tope de
> las 12 horas (1), quitar la salida del ciclo del botón (2), quitar el suelo de
> «1′» (1), quitar el repintado inmediato del clic (1), quitar el caso
> `SET_SLEEP_TIMER` de `PlayerController` (3) y borrar el término del
> temporizador de la firma del estado (1 — la que estaba anunciada como
> superviviente y no lo era; la historia está en la sección del temporizador).
> Tras cada mutación se restauró y se verificó con `node --check` y la corrida
> en verde.
>
> **Qué se corrió en la tanda de la preparación para publicar en la Chrome Web
> Store**: los **cuatro archivos afectados**, y solo ésos. **70 de 70**:
> `manifiesto-tienda.test.js` (**8, nuevo** — el manifiesto no tenía ninguna),
> `popup.test.js`, `opciones-ecualizador.test.js` y `pip-lanzador.test.js`, los
> tres últimos porque el renombrado tocó sus archivos. El total de entonces, 454,
> sumaba las 8 nuevas a las 446 que había — una de las sumas manuales que el
> recuento medido de arriba dejó atrás. Las restantes no se tocaron y no se
> volvieron a correr en aquella tanda.
>
> **Mutación dirigida**: `tools/mutar/mutar-manifiesto.js` (**nuevo**), **10 de 10**.
> Ninguno de los otros nueve mutadores toca el manifiesto ni el empaquetador, así
> que no se corrieron.
>
> **Las dos mutaciones que valen el archivo entero** son las que no rompen nada:
> «vuelve la descripción de 137 caracteres» y «vuelve `activeTab`». Con las dos
> aplicadas la extensión se instala, suena y se ve exactamente igual. Lo único
> que pasa es que no se puede publicar. Está contado en «Publicar es otro
> programa», más abajo.
>
> *(Las tandas de abajo se llamaban «la anterior», «dos tandas atrás». Se han
> renombrado por lo que fueron. Un ordinal relativo en un registro que crece por
> arriba caduca **cada vez que se añade una entrada**, y al añadir ésta había ya
> dos «la tanda anterior» distintas seguidas. Es el mismo error que la sangría
> de `mutar-mandos.js`: escribir una referencia que depende de algo que se mueve.)*
>
> **Qué se corrió en la tanda del rediseño de Preferencias y sus textos**: los
> **dos archivos afectados**, y solo ésos. **58 de 58**:
> `opciones-ecualizador.test.js` (38, **2 nuevas**) y
> `pip-tamano-recordado.test.js` (20, que lee el desplegable del tamaño en
> crudo). El 446 de arriba suma las 2 nuevas a las 444 que había. Las ~388
> restantes no se tocaron y no se volvieron a correr.
>
> **No a la primera, y merece decirse**: la primera pasada dejó tres reglas
> denunciadas como huérfanas —`select:focus-visible` y compañía— por un fallo
> de la propia prueba, no del CSS. Está contado en «Tres formas de tener un
> arnés de mutación roto y en verde», más abajo.
>
> **Mutación dirigida**: sólo `tools/mutar/mutar-mandos.js`, que es el único de los
> cinco que toca esta página. **41 de 41**, y esa cuenta vale además como
> comprobante de otra cosa: una de sus mutaciones dependía de la sangría del
> HTML y hubo que repuntarla al partir la página en tarjetas. Si la nueva
> cadena no existiera, el arnés la habría contado como superviviente.
>
> **Qué se corrió en la tanda del pulso sobre el vídeo y el rediseño del menú**:
> los **cinco archivos afectados**, y solo ésos. **145 de 145**:
> `popup.test.js` (**18, nuevo** — el menú no tenía ninguna),
> `pip-pulso.test.js` (43), `interruptor-ecualizador.test.js`, `iconos.test.js`
> y `pip-espectro.test.js`. El 444 de arriba suma los 18 nuevos a los 426 que
> había. Los ~299 restantes no se tocaron y no se volvieron a correr.
>
> **Mutación dirigida, en serie** (no se pueden lanzar a la vez: reescriben el
> mismo árbol de fuentes). `tools/mutar/mutar-pulso.js` **37 de 37**,
> `tools/mutar/mutar-menu.js` **15 de 15** (nuevo), `tools/mutar/mutar-mandos.js` **41 de
> 41** y `tools/mutar/mutar-interruptor.js` **28 de 28**. Cero supervivientes no
> previstos, pero **no a la primera**: la historia de las dos que fallaron está
> justo debajo de la tabla, y las dos son fallos del arnés, no del código.
>
> **La tanda del ajuste del pulso no añadió pruebas, y hay que decir por qué.** El ajuste del
> pulso tras mirarlo en la ventana real tocó `pip.css` (la curva y la fuerza) y
> `tools/diagnostico/diagnostico-pulso.js`, que no se empaqueta. Ningún archivo de `src/`
> con lógica cambió: se corrió `pip-pulso.test.js` (**38 de 38**) por ser el de
> la funcionalidad, y nada más. Lo que sí se verificó, porque jsdom no maqueta y
> ninguna prueba unitaria puede verlo, fue **en el servidor de vista previa**: que
> el `calc` computa en vez de quedarse en `none`, la curva entera de 0 a 1, que
> `prefers-reduced-motion` sigue ganando el orden del CSSOM ahora que compite
> contra una declaración real, y que el crecimiento no desborda en ninguna de las
> 18 configuraciones. Está contado arriba.
>
> **Qué se corrió de verdad en la tanda del pulso de la carátula**: los
> **archivos afectados**, y solo esos. **125 de 125**: `pip-pulso.test.js` (38,
> nuevo), `pip-espectro.test.js` (38, porque `audio-spectrum.js` cambió debajo),
> `iconos.test.js`, `pip-latido.test.js`, `pip-video.test.js` y
> `pip-solo-caratula.test.js`. El 426 de arriba suma los 38 nuevos a los 388 que
> había; los ~301 restantes (letras, opciones, service worker, vídeo prestado,
> velocidad) no se tocaron y no se volvieron a correr.
>
> **Mutación dirigida**: `node tools/mutar/mutar-pulso.js`, **33 de 33 detectadas, 0
> sobreviven**, más **1 que vive a propósito y está documentada** (el acotado de
> `mediaDb`, que no puede cambiar el resultado; la historia entera está arriba).
> A la primera pasada sobrevivieron siete: tres porque el analizador de mentira
> era demasiado complaciente, dos por pruebas que faltaban, una por ser
> inmatable y una porque el código tenía una guarda de más, que se borró. Esas
> 33 mutaciones son de esta funcionalidad; las 109 del banco general no se
> corrieron.
>
> La tanda anterior (la velocidad) fueron seis archivos, **90 de 90**, con
> `node tools/mutar/mutar-velocidad.js` en **15 de 15**; y la de antes (los iconos),
> los 16 archivos que cargan `pip.js`, **207 de 207**.
>
> Correr las 426 y las 109 mutaciones en cada mejora cuesta tiempo y no aporta
> información sobre lo que se acaba de tocar; se hace cuando hay motivo, y el
> motivo se acuerda antes.

## Por qué existen estas pruebas

Los selectores de letras estuvieron rotos desde la primera versión y **fallaron en
silencio**: un `querySelector` que devolvía `null` se traducía a "esta canción no
tiene letra". El usuario veía un mensaje perfectamente plausible y nadie sospechaba
del selector. Un test con HTML de fixture lo habría cazado en el primer minuto.

Los fixtures de `tests/fixtures/` reproducen la estructura **real** de YouTube
Music, incluidos el `.header` ("Letra") y el `.footer` ("Fuente: LyricFind") que
rodean al texto: son exactamente la trampa en la que cayó el primer lector, que
devolvía los tres concatenados.

Eso de "real" es la condición que hace que un fixture valga para algo, y no es
gratis: el botón de repetir de `controles-completos.html` estuvo inventado durante
meses y sostuvo una lectura del estado que en el navegador no funcionó nunca (la
historia entera, más arriba). Un fixture escrito de memoria no prueba el código,
prueba que uno se acuerda de lo que supuso. De ahí que cada afirmación sobre el DOM
de YouTube Music se compruebe antes con un script de `tools/diagnostico/diagnostico-*.js` en la
página de verdad.

El caso más importante es `letras-panel-cerrado.html`: la canción **sí** tiene
letra, pero el panel aún no se ha renderizado. Eso debe dar `LOADING`, no
`UNAVAILABLE`. Confundir ambos era el fallo original.

`letras-better-lyrics.html` es el segundo caso reportado desde el uso real, y
está construido para reproducirlo entero: pestaña nativa `disabled`, panel nativo
con `blyrics-hidden`, y el panel de Better Lyrics con una traducción, una
romanización, un coro de fondo y un interludio sin texto. Las trampas van a
propósito: si el lector se relaja, el fixture lo dice.

## Verificado por mutación

Un suite en verde no demuestra nada hasta que se comprueba que sabe ponerse en
rojo. Se rompió a propósito cada invariante y se comprobó que fallan justo las
pruebas que le corresponden:

| Mutación | Pruebas que fallan |
|---|---|
| Selectores de letras vueltos a las conjeturas originales (`.lyrics`, `#contents`) | 3 (las de "canción CON letra") |
| `LOADING` colapsado en `UNAVAILABLE` | 2 (panel cerrado, página sin reproductor) |
| `try/catch` síncrono quitado de `sendMessageSafe` | 1 (la marcada como `REGRESION`) |
| `hasVideo` devuelve `true` con cualquier `<video>` | 1 (pista de solo audio) |
| `isToggleActive` devuelve `false` en vez de `undefined` | 2 (estado inventado de aleatorio) |
| `getMediaElement` ignora el vídeo prestado | 2 (adaptador y `SEEK_TO` sobre el prestado) |
| Acotado numérico vuelto a `Number()` + `isFinite` | 1 (`SEEK_TO` con valor basura) |
| `densityFor` deja que `mini` y `tight` sean ciertos a la vez | 2 (exclusividad, ventana diminuta) |
| `densityFor` mide el ancho mirando el alto | 2 (límites exactos, ancho y alto por separado) |
| `layoutFor` superpone los controles aunque no haya vídeo | 3 (las tres de maquetación) |
| Better Lyrics se consulta **después** de la ruta nativa | 9 (todas las de Better Lyrics con letra) |
| Se lee el `textContent` crudo de la línea (el fallo original) | 4 (los dos casos reportados, orden, palabra partida) |
| Se separan **todas** las palabras con espacio | 2 (palabra larga partida, orden) |
| No se filtran los coros de fondo | 2 (coro colado, orden) |
| No se quita el clon de animación de la maquetación nueva | 1 (`streetstreet`) |
| `data-no-lyrics` ignorado | 1 (no se inventa una letra) |
| El contador vuelve a pintarse sin acotar | 3 (las tres de `timelineFor`) |
| Vuelve el `isConnected` muerto en `getMediaElement` | 5 (préstamo caducado + las 4 de encadenado) |
| `attachMediaListeners` no se desengancha del vídeo viejo | 2 (suscripciones acumuladas, latido en el muerto) |
| Quitada la guarda de "es el mismo elemento" | 1 (movimientos de suscripción) |
| `activeLyricAt`: `<=` vuelto `<` | 1 (el instante exacto de inicio ya suena) |
| `activeLyricAt`: las líneas con `time` null entran a la comparación | 1 (letra sin tiempos nunca tiene línea activa) |
| `activeLyricAt`: "la última del recorrido" en vez de "la de mayor tiempo" | 1 (no se asume orden) |
| Un `data-time` con basura se queda en `NaN` en vez de caer a null | 1 (basura → null, no 0) |
| El `data-time` deja de leerse | 2 (los tiempos de las dos maquetaciones de Better Lyrics) |
| La ruta nativa deja de emitir líneas | 2 (líneas sin tiempo, unir las líneas reconstruye el texto) |
| El adaptador vuelve a quedarse con el **primer** `<video>` de la página | 4 (cadáver abandonado, reinsertado, empate, sin metadatos) |
| El filtro de "está sonando" acepta cualquier vídeo | 2 (los dos en pausa, sonando contra pausado) |
| El filtro de "está sonando" desaparece | 1 (uno sonando le gana a uno pausado a medias) |
| Los vídeos terminados vuelven a contar como candidatos | 1 (con los dos en pausa gana el que va a medias) |
| Se pierde el medio segundo de margen del final de pista | 1 (el cadáver parado en 222.7 de 223) |
| En empate gana el primero del documento en vez del último | 1 (empate total: gana el más reciente) |
| El latido de la barra desaparece (vuelve a depender sólo de los mensajes) | 6 (todas las del latido) |
| El latido lee el último estado recibido en vez del `<video>` | 6 (todas las del latido) |
| El latido pregunta por la página en vez de por el vídeo prestado | 1 (modo vídeo) — **la mutación sobrevivió primero: faltaba la prueba** |
| El latido pisa la barra mientras el usuario la arrastra | 1 (arrastre) |
| Soltar el pulgar deja de terminar el arrastre | 1 (soltar sin mover) |
| Vuelve la regla antigua: cualquier `<video>` de la página releva al prestado | 2 (el cadáver a medias, en el adaptador y en `pip.js`) |
| El préstamo no se suelta ni ante un `<video>` de la página que **suena** | 2 (relevo legítimo, adaptador y `pip.js`) |
| El préstamo no se suelta aunque nuestra pista haya **terminado** | 5 (todo el encadenado) |
| Se quita la guarda del prestado suelto, sin documento | 1 (vídeo prestado sin documento) |
| **La asimetría, invertida**: se le exige "terminado" al de la página en vez de al nuestro | 2 (el cadáver a medias) |
| `pip.js` recupera su copia privada de la regla en `syncVideoMode` | 1 (tirábamos el vídeo que sonaba) |
| El tiempo se lee del `<video>` a pelo (**el fallo original**) | 1 (suavidad) — la red de seguridad de `read()` absorbe el resto |
| El desplazamiento se recalcula en cada lectura | 1 (el contador tiembla hacia atrás) |
| `MARGEN` a 0: cualquier redondeo mueve el desplazamiento | 1 (misma) |
| La duración vuelve a ser la de la cola | 6 (el caso reportado, en `TrackTimeline`, en el estado y en el latido) |
| `toMediaTime` olvida el desplazamiento | 2 (las dos de traducción de tiempos) |
| `toMediaTime` acota contra el `<video>` y no contra la pista | 2 (salto fuera de la canción, `SEEK_TO` al final) |
| Se cae el respaldo del texto `1:35 / 3:18` | 1 (deslizador ilegible) |
| Un deslizador sin valores se da por bueno | 17 (medio suite: se envenena todo lector de tiempo) |
| El latido vuelve a leer el `<video>` a pelo | 1 (la barra pinta la cola entera) |
| El estado publicado vuelve a leer el `<video>` a pelo | 9 (`MetadataReader` entero) |
| Alternar a carátula **tira** el vídeo en vez de devolverlo (pararía la música) | 3 (se devuelve, vuelve a su sitio, aguanta el cambio de canción) |
| El botón de alternar no consulta la elección: siempre pide vídeo | 2 (el caso pedido, y volver a pulsar) |
| La elección se reinicia con cada canción | 1 (aguanta el cambio de canción) |
| El botón se enseña siempre, haya vídeo o no | 2 (sin vídeo, y con el ajuste en "sin vídeo") |
| El botón ignora `videoPreference` y se ofrece con el vídeo desactivado | 1 (ajuste en "sin vídeo") |
| El botón no anuncia su estado (`aria-pressed` fijo) | 2 (aparece y anuncia, volver a pulsar) |
| Pulsar cambia la variable pero no vuelve a pintar | 1 (el caso pedido) |
| El adelanto empieza en la línea que suena en vez de en la siguiente | 2 (qué viene después, cerca del final) |
| Los separadores de estrofa se cuelan como adelanto | 1 (la línea en blanco) |
| El adelanto no tiene tope de tres | 1 (nunca más de tres) |
| El adelanto lee más allá de la última línea | 1 (cerca del final) |
| La línea que suena se esconde sin su adelanto | 1 (aparecen y desaparecen juntos) |
| Los párrafos del adelanto se rehacen en cada latido | 1 (repintar no reconstruye) |
| El papel del escenario: todo lo alternable se trata como vídeo | 3 (sin vídeo pero con letra, el caso pedido, volver a pulsar) |
| El botón sólo se ofrece con vídeo (comportamiento anterior) | 1 (sin vídeo pero con letra) |
| El estado pulsado se lee siempre del flag del vídeo | 2 (sin vídeo con letra, el caso pedido) |
| Un solo flag para los dos papeles del botón | 2 (una pulsación no mueve las dos decisiones, el caso pedido) |
| La letra en grande no reabre el panel que el usuario cerró | 1 (pedirla en grande lo reabre) |
| La letra en grande no comprueba que no haya vídeo | 1 (en un videoclip, pedir la portada da la portada) |
| Vuelve `scrollIntoView` (**el fallo reportado**: arrastra al `<body>`) | 1 (no se desplaza nada fuera del panel) |
| Se desplaza el documento en vez del panel | 1 (misma) |
| El centrado olvida dónde está ya el panel | 1 (cuenta desde donde está) |
| El centrado alinea arriba en vez de al medio | 2 (centrada, ya centrada) |
| El centrado mide la línea contra la ventana y no contra el panel | 1 (ya centrada) |
| El centrado ignora el alto de la propia línea | 2 (centrada, ya centrada) |
| `puedeMedirse` deja pasar el audio cifrado | 3 (rechaza lo no medible, el botón ni se ofrece, el botón deja de mentir) |
| `puedeMedirse` no exige `captureStream` | 1 (rechaza lo no medible) |
| El reparto de barras vuelve a ser lineal | 1 (el reparto es logarítmico) |
| Los cortes pueden repetirse, y quedan barras vacías | 1 (ninguna barra se queda vacía) |
| Cada barra pasa a ser el **máximo** de su grupo, no la media | 1 (cada barra es la media) |
| El suavizado deja de frenar la bajada | 4 (sube de golpe y baja con freno, y las tres de la velocidad configurable) |
| `conectar` se queda pegado al `<video>` anterior | 2 (`REGRESION` del relevo, el botón deja de mentir) |
| `barrasParaAncho` pierde el tope de arriba | 1 (topes en los dos extremos) |
| `barrasParaAncho` pierde el tope de abajo | 1 (la misma) |
| El espectro sigue encendido con la letra en grande | 1 (se apaga pero la petición se guarda) |
| El espectro se enciende **sin** conectar el analizador | 16 (todas las de ciclo de vida) |
| Apagar el espectro no suelta el `AudioContext` | 1 (apagar suelta el contexto) |
| El botón del espectro se ofrece siempre | 2 (con audio cifrado ni se ofrece, el botón deja de mentir) |
| La clase de sólo carátula no se pone nunca | 3 (el caso pedido, aguanta el cambio de canción, con la letra en grande) |
| El botón «Aa» mueve además la elección del escenario | 1 (quitar el texto no toca el escenario) |
| Sólo carátula se reinicia con cada canción | 4 (el caso pedido, volver a pulsar, cambio de canción, independencia) |
| `destacarLanzador` no crea el botón si no está | 4 (todas las que necesitan botón) |
| `destacarLanzador` dice que sí aunque no haya botón | 1 (sin `<body>`) — **sobrevivió primero: el valor devuelto no lo miraba nadie** |
| Se cae la guarda de `animate` (revienta sin Web Animations) | 4 (todas las que necesitan botón) |
| El parpadeo ocurre una sola vez y se pierde de vista | 1 (cuando el navegador sabe animar) |
| La animación se queda con un solo fotograma | 1 (la misma) |
| El lanzador se duplica en cada aviso | 1 (destacar dos veces no deja dos botones) |
| `PipView` deja de exponer `destacarLanzador` al service worker | 5 (todas menos la forma de `open`) |
| `open()` deja de ser `async` (**el `.then` del service worker revienta**) | 6 (todas) |
| El adaptador vuelve a leer el estado del botón, que es `null` (**el fallo original**) | 3 (las tres posiciones, el modo en el estado, el resumen) |
| `getRepeatMode` se traga cualquier valor sin validarlo | 1 (un modo desconocido se trata como desconocido) |
| Sin barra, el adaptador se inventa que no hay repetición | 2 (sin barra no hay modo, no se inventa estado de los toggles) |
| `repeatOn` deja de distinguir `NONE` del resto | 2 (el resumen, y sin barra) |
| El modo deja de viajar en el estado (sólo llega el resumen) | 2 (el modo viaja, el resumen no se lo traga) |
| Sin modo conocido, la ventana se inventa "apagado" | 1 (`REGRESION`: no se inventa un estado) |
| Repetir una canción se pinta igual que repetir la lista | 1 (no se confunden) |
| Las tres posiciones comparten el mismo texto | 3 (el síntoma reportado, no se confunden, se anuncia) |
| El botón se enciende también con `NONE` | 1 (sin repetir, el botón se apaga) |
| El botón **nunca** se enciende (el síntoma reportado, tal cual) | 2 (el síntoma reportado, no se confunden) |
| El estado se ve pero no se anuncia a quien no ve el glifo | 1 (se anuncia con `aria-label`) |
| `render` deja de pintar el modo | 4 (las cuatro que miran el botón) |
| Vuelve la guarda antigua: sólo mira el elemento (**el fallo reportado**) | 2 (los dos síntomas: cambio automático y cambio a mano) |
| La pista capturada no se guarda: nunca consta que muera | 1 (la misma) |
| `pistaTerminada` pregunta al revés: remonta el analizador cada refresco | 1 (una pista que no dice si vive) — **sobrevivió primero: todos los dobles sabían decirlo** |
| `desconectar` olvida la pista | **sobrevive a propósito** (ver arriba) |
| `conectar` deja de mirar la fuente (**el fallo del cambio de canción a mano**) | 1 (el síntoma reportado, segunda parte) |
| El hueco sin fuente cuenta como fuente nueva (un `AudioContext` por refresco) | 1 (el hueco entre dos canciones) |
| `fuenteCambio` compara al revés: se remonta cuando la fuente es la misma | 5 (todas las que cuentan analizadores) |
| `desconectar` se queda con la fuente apuntada | **sobrevive a propósito** (igual que la pista, ver arriba) |
| Un contexto suspendido después de montarlo ya no se reanuda | 1 (se reanuda en el refresco) |
| `entero` deja de mirar el rango: cualquier número vale | 4 (fuera de rango, preferencia corrupta, acotar contra rechazar, el tope del atenuado) |
| `entero` rechaza los decimales en vez de redondearlos | 1 (los decimales se redondean) |
| `normalizarBarras` no aparta `"auto"` | **sobrevive a propósito** (acierta por accidente: ver arriba) |
| `normalizarColor` acepta la forma corta `#abc`, que `fillStyle` lee distinta | 1 (sólo `#rrggbb` en minúsculas) |
| `normalizarColor` no normaliza a minúsculas | 1 (la misma) |
| `normalizarColor` acepta cualquier cadena | 3 (la misma, preferencia corrupta, `"RGB"` en mayúsculas no cuela) |
| `unirBarras` deja de acotar: guarda lo que se escriba | 1 (acota donde `normalizarBarras` rechaza) |
| `unirBarras` vuelve a tratar la casilla vacía como un cero (**el fallo real**) | 1 (vaciarla no manda el desplegable a "automático") |
| `unirBarras` ignora el modo y siempre guarda un número | 2 (el modo automático manda, partir y unir son inversas) |
| `unirColor` ignora el modo y guarda siempre el color del cuentagotas | 2 (el modo del tema manda, partir y unir son inversas) |
| `partirBarras` deja la casilla vacía al elegir un número fijo | 2 (reparte el valor, con `auto` la casilla no nace vacía) |
| `partirColor` mete el nombre del modo dentro del cuentagotas | 3 (el cuentagotas nace con algo, con un `#rrggbb` que acepta, y `"rgb"` no lo abre) |
| `barrasParaAncho` ignora el número elegido en preferencias | 2 (el número preferido manda sobre el ancho, y el cable) |
| `leerBarras` ignora la velocidad y usa siempre la de fábrica | 1 (más velocidad baja más en el mismo fotograma) |
| `leerBarras` sin velocidad se queda sin caída (barras clavadas arriba) | 1 (sin velocidad se usa la de siempre, no cero) |
| El bucle de dibujo no le pasa el número de barras preferido | 1 (el cable) |
| El bucle de dibujo no le pasa la velocidad preferida | 1 (el cable) |
| El bucle de dibujo vuelve a leer el acento en vez del color del espectro | 1 (el cable) |
| `applySettings` no escribe el alto del espectro | 1 (alto y color se traducen a variables CSS) |
| `applySettings` sólo escribe el color cuando es propio (se queda pegado) | 3 (la misma, volver al tema no deja pegado el anterior, `"rgb"` no acaba en la variable CSS) |
| `unirColor` vuelve a escribir `accent` a mano y se traga el modo `rgb` | 1 (partir y unir son inversas) |
| `partirColor` decide el modo por el nombre y no por la forma del valor | 2 (`"rgb"` en la variable CSS, `"rgb"` no abre el cuentagotas) |
| `applySettings` vuelve a enumerar los modos en vez de preguntarle a `partirColor` | 1 (`"rgb"` no acaba en la variable CSS como si fuera un color) |
| **El arcoíris se queda quieto** (sólo reparto, sin giro) | 2 (el giro, y con una sola barra sigue habiendo color) |
| **El espectro entero se pinta de un color liso** (sólo giro, sin reparto) | 3 (el reparto, los dos extremos distintos, el cable) |
| Una sola barra divide por cero y sale sin pintar | 2 (el tono cae dentro de la rueda, con una sola barra sigue habiendo color) |
| El tono se sale de la rueda al cabo de un rato (sin cerrar la vuelta) | 1 (el tono siempre dentro de `[0, 360)`) |
| El arco cierra la vuelta entera: los dos extremos del espectro coinciden | 2 (el reparto, los dos extremos no acaban del mismo color) |
| El modo `rgb` deja de pintar barra a barra (vuelve al color fijo) | 1 (el cable: cada barra con su color) |
| `normalizarColor` no conoce `"rgb"`: el modo nuevo cae al de siempre | 4 (el cable, partir/unir, se guarda tal cual, no abre el cuentagotas) |
| La ventana se atenúa **también en pausa** | 3 (en pausa nunca, el caso pedido, subir el porcentaje en pausa) |
| El porcentaje se lee al revés: pedir 20 % deja la ventana al 20 % | 5 (medio bloque del atenuado) |
| Vuelve la resta con coma flotante (`0.19999999999999996` dentro del CSS) | 2 (el tope del rango, y el cambio en opciones) |
| `render` deja de atenuar: la preferencia no se nota nunca | 4 (todas las de extremo a extremo) |
| `render` atenúa siempre, sin mirar si suena | 1 (el caso pedido) |
| Cambiar el porcentaje en opciones no se nota hasta el estado siguiente | 2 (se nota sin esperar, volver a cero lo deshace) |
| `applySettings` vuelve a la caché en vez de usar las preferencias que recibe | 2 (las mismas) — **el defecto real: una segunda fuente de la misma preferencia** |
| El atenuado pierde su tope: se puede pedir la ventana entera invisible | 1 (fuera de `[0, 80]` se vuelve al cero) |
| **La letra en grande deja de superponer** (el síntoma reportado, tal cual) | 2 (los mandos flotan sea cual sea el tamaño, y las otras dos maquetaciones se apagan) |
| Superponer la letra no apaga la fila compacta: dos familias de CSS a la vez | 1 (las tres maquetaciones son excluyentes) |
| Superponer la letra no apaga la columna: dos familias de CSS a la vez | 1 (la misma) |
| El argumento nuevo se ignora: `layoutFor` vuelve a decidir sin la letra | 2 (las dos de superposición) |
| `applyDensity` no lee la clase de la letra | **sobrevive a propósito** (hace falta una ventana PiP real: ver arriba) |
| Los atajos se quedan con Ctrl+P y Alt+Flecha | 2 (la combinación es del navegador, y el atajo corta el evento) |
| Escribir en un campo de texto vuelve a pausar y silenciar | 2 (en un campo de texto se escribe; escribir no manda ninguna orden) |
| La lista de tipos de `<input>` se lee al revés: sólo hay atajos donde se escribe | 4 (campo de texto, casilla y botón, deslizador, escribir no manda nada) |
| Un `<div contenteditable>` deja de contar como campo de texto | 1 (en un campo de texto se escribe) |
| El deslizador de volumen pierde las flechas (se las come el atajo) | 1 (un deslizador enfocado se queda con las flechas) |
| El espacio sobre un botón enfocado pausa en vez de pulsarlo | 2 (el botón se queda con el espacio, y las líneas de la letra son botones) |
| Sólo cuentan los `<button>`: las líneas de la letra dejan de serlo | 1 (`role="button"` también es un botón) |
| Las mayúsculas dejan de valer (con Bloq Mayús no hay atajos) | 1 (con mayúsculas hace lo mismo) |
| Se pasa **todo** a minúsculas: `ArrowUp` deja de existir | 4 (el mapa, la repetición, los pasos de volumen, el acotado) |
| El mapa se consulta sin guardia: una tecla cualquiera devuelve basura | 1 (una tecla que no es de nadie no hace nada) |
| Mantener la `N` pulsada salta treinta canciones | 1 (sólo se repite lo que se puede deshacer) |
| Ninguna acción admite repetición: no se puede subir el volumen manteniendo la flecha | 1 (la misma, por el otro lado) |
| El atajo no corta el evento: el espacio pausa **y** hace scroll | 1 (el atajo corta el evento; una tecla ajena lo deja pasar) |
| El teclado no se cablea: los atajos no existen | 6 (todo el bloque de extremo a extremo) |
| Las flechas mueven el volumen de uno en uno | 2 (los pasos de cinco, y el acotado) |
| El volumen se sale del rango (se puede pedir un 105 %) | 1 (no se sale del cero ni del cien) |
| La música sube pero el deslizador se queda quieto | 2 (el deslizador acompaña, y el acotado) |
| El arrastre del volumen se sale de `mandarVolumen` y vuelve a decidir por su cuenta | 1 (arrastrar manda lo mismo que las flechas) — **la regla duplicada, otra vez** |
| Adelantar deja de leer los segundos de las preferencias | 1 (el teclado usa los segundos configurados) |
| Una anotación diminuta abre una ventana sin borde que agarrar | 2 (el acotado al abrir, y la criba al cargar de storage) |
| El alto anotado pierde sus topes | 2 (las mismas) |
| Un tamaño negativo o cero cuenta como tamaño | 2 (media anotación no es una anotación; no se anota nada) |
| Un `NaN` guardado en storage cuenta como tamaño | 3 (no consta ninguno ≠ uno pequeño; y las dos anteriores) |
| El tamaño guardado no pasa por la criba al cargarse | 1 (lo de storage pasa por la misma criba) |
| «El último» sin ninguno anotado revienta al abrir la ventana | 1 (la primera vez se abre compacta) |
| Una ventana recordada grande nace sin ampliar: el botón ⤢ la encoge | 1 (cuenta como ampliada) |
| El umbral de «ya está ampliada» se corre un píxel | 1 (la misma) |
| «Ya está ampliada» se decide por el ancho, que no es lo que el botón enseña | 2 (el caso pedido, y el umbral) |
| «El último» se impone a la preferencia elegida | 1 (no le quita el sitio a la elegida) |
| Anotar el tamaño no toca la caché: reabrir usa el de anteayer | 2 (caché y storage en la misma llamada) |
| Anotar el tamaño no llega a storage: se olvida al recargar | 6 (todo el bloque del cable) |
| Una medida imposible borra la anotación buena | 1 (no se anota en ningún sitio) |
| Mover el borde vuelve a repasar tema, espectro, atenuado y vídeo | 1 (mover el borde NO repasa las preferencias) |
| La excepción se lleva por delante **todos** los cambios en vivo | 1 (cambiar una preferencia de verdad sí repasa) |
| **Se anota el ancho del hueco interior**: la ventana encoge una sesión tras otra | 1 (se anota la ventana entera) |
| **Se anota el alto del hueco interior** | 1 (la misma) — la pareja de la anterior |
| Sin exterior no se anota nada, en vez de caer al interior | 1 (el interior es mejor que nada) |
| Redimensionar deja de anotar el tamaño | 2 (soltar el borde anota; varios tirones anotan una vez) |
| El vigilante no escucha el `resize` de la ventana | 2 (las mismas) |
| Se anota en cada tirón del borde, sin esperar a que suelte | 2 (las mismas) |
| Cerrar recién movido el borde pierde el tamaño | **sobrevive a propósito** (el volcado vive en `pagehide`, dentro de `openPip`, y jsdom no puede montar una ventana PiP real) |
| El vídeo vuelve a no latir (`&& !videoMode`, el comportamiento anterior) | 3 (el caso pedido, volver a una canción sin vídeo, y la regresión del cero) |
| La letra en grande deja de parar el pulso (se mide para nadie) | 3 (las dos de la letra en grande, y la regresión) |
| **CSS**: la regla del pulso vuelve a ser sólo de la carátula | 1 (el hueco del vídeo también crece) |
| **CSS**: el vídeo se queda sin fuerza propia y crece como la carátula | 1 (la misma) — **sobrevivió primero: la prueba miraba la regla equivocada** |
| **CSS**: `prefers-reduced-motion` se lo pierde salvo en los videoclips | 1 (quien pide menos movimiento tampoco quiere el vídeo latiendo) |
| El botón vuelve a prometer «carátula» mientras hace latir un vídeo | 1 (el botón no promete una carátula) |
| **MENÚ**: vuelve el `src` vacío (el navegador se pide `popup.html` como PNG) | 2 (el dibujo de reserva, y que no se difumine) |
| **MENÚ**: el `<img>` nace sin `src` (icono de imagen rota al abrir) | 1 (la reserva está puesta antes de que conteste la pestaña) |
| **MENÚ**: el fondo se queda con la carátula de la canción anterior | 1 (sin portada el fondo se vacía) |
| **MENÚ**: se difumina el dibujo de reserva (un blur para enseñar gris) | 2 (el fondo se vacía, y no se difumina la reserva) |
| **MENÚ**: la clase del fondo no se quita nunca (rectángulo oscuro sin portada) | 1 (sin portada el fondo se vacía) |
| **MENÚ/CSS**: el fondo con portada se queda sin opacidad | 1 (cuánto se ve lo decide la hoja) |
| **MENÚ**: vuelve a apagarse un botón de cuatro (el fallo original) | 3 (los cuatro se apagan, se vuelven a encender, un botón apagado no manda comando) |
| **MENÚ**: los botones se apagan pero no se vuelven a encender | 1 (vuelven al aparecer la pestaña) |
| **MENÚ/CSS**: el botón apagado vuelve a tener la pinta del encendido | 1 (un botón apagado se ve apagado) |
| **MENÚ/CSS**: el `:hover` se enciende también en los botones apagados | 1 (el hover no se enciende apagado) |
| **MENÚ**: el punto se enciende y ya no se apaga | 1 (se enciende con la pestaña y se apaga sin ella) |
| **MENÚ/CSS**: el punto de «conectado» se pinta con el color de lo pulsable | 1 (el verde no es el rojo de acento) |
| **MENÚ/HTML**: el punto deja de esconderse del lector de pantalla | 1 (el color no va solo) |
| **MENÚ**: el título de la canción deja de llegar a su sitio | 1 (título y artista llegan) |
| **MENÚ**: el botón grande deja de cambiar de dibujo | 1 (cambia de dibujo y de etiqueta) |
| **TEMPORIZADOR**: `fijar` pierde la criba de basura (`null <= 0` es cierto: un campo perdido APAGA el plazo) | 1 (basura no apaga un plazo en marcha) |
| **TEMPORIZADOR**: `comprobar` pausa pero no consume el plazo (la trampa para el próximo «play») | 3 (se consume, no se pausa dos veces, y el latido con el orquestador de verdad) |
| **TEMPORIZADOR**: se cae el tope de las 12 horas (un pedido enorme desborda `setTimeout` y pausa al instante) | 1 (lo absurdo se acota) |
| **TEMPORIZADOR**: el ciclo del botón pierde la salida (un temporizador que no se puede quitar) | 2 (el cuarto clic apaga, y la reacción al clic) |
| **TEMPORIZADOR**: el botón pierde el suelo del minuto (diría «0′» con la música sonando) | 1 (nunca 0′) |
| **TEMPORIZADOR**: el clic deja de repintar en el acto (pausado, el botón no cambiaría hasta el próximo latido) | 1 (reacciona al clic) |
| **TEMPORIZADOR**: `PlayerController` pierde el caso `SET_SLEEP_TIMER` (el comando muere en silencio) | 3 (el cable del comando y las dos del ciclo del botón) |
| **TEMPORIZADOR**: la firma del estado pierde el término del plazo | 1 (el plazo viaja con el estado) — **anunciada como superviviente y no lo era**: el arranque ya envió un estado, sin cambio de firma no sale otro, y la del latido lo caza |
| **ECUALIZADOR POR CANCIÓN**: `cargar()` deja de olvidar la canción actual (la que ya sonaba se quedaría sin su ajuste hasta la siguiente) | 1 (la carrera de la carga) |
| **ECUALIZADOR POR CANCIÓN**: se pierde la corrección de «lo que sonaba al empezar» tras una devolución (el ajuste retirado reaparecería dos canciones después) | 2 (la cadena, y la regresión derivada a mano) |
| **ECUALIZADOR POR CANCIÓN**: la prueba del delito vuelta `true` (se devolvería por encima de la elección del usuario) | 1 (el usuario toma el mando) |
| **ECUALIZADOR POR CANCIÓN**: se pierde el retorno temprano de «misma canción» en `alSonar` | **sobrevivió a las 22** — el cruce «fijada + usuario tocó + latido repetido» no estaba mirado; ganó su prueba y ahora 1 (latido repetido sobre la fijada) |
| **ECUALIZADOR POR CANCIÓN**: la criba de punto fijo desaparece (lo corrupto entra a la memoria) | 2 (entrada corrupta que se tira, y la criba de `cargar()`) |
| **ECUALIZADOR POR CANCIÓN**: la expulsión come por el final (se echaría lo recién fijado) | 1 (se echa a las más antiguas) |
| **ECUALIZADOR POR CANCIÓN**: el orquestador pierde la llamada del latido (la memoria queda sorda) | 1 (el cable entero) |
| **ECUALIZADOR POR CANCIÓN**: el clic de la chincheta deja de repintar en el acto | 1 (la chincheta al clic) |

Recuento de la última pasada de `tools/mutar/mutar-espectro.js`: **104 de 109 mutaciones
detectadas, 5 supervivientes**, y los cinco son los marcados arriba como
intencionados. Los otros dos mutadores siguen en **8 de 8** (`mutar-lanzador.js`)
y **12 de 12** (`mutar-repetir.js`), ambos sin supervivientes.

### Tres formas de tener un arnés de mutación roto y en verde

La tanda del pulso sobre vídeo dio dos casos a la vez y el rediseño de las
Preferencias añadió el tercero. Ninguno es un defecto del código de la extensión:
son defectos **de las pruebas y del arnés**, que es exactamente lo que la mutación
existe para encontrar.

**Una prueba que miraba la regla equivocada.** Para comprobar que el vídeo tiene su
propia fuerza de pulso se había escrito esto:

```js
assert.match(hoja, /\.ytmpip-video-slot\s*\{\s*--ytmpip-pulse-strength:/);
```

Parece que busca la regla propia del vídeo. Encaja con la **compartida**: el
selector de arriba es `.ytmpip-artwork,\n.ytmpip-video-slot {` —o sea que también
termina en `.ytmpip-video-slot {`— y lo primero que lleva dentro es
`--ytmpip-pulse-strength: 0.1`. La comprobación se cumplía sola con la regla que ya
estaba comprobada tres líneas antes, y **borrar entera la fuerza propia del vídeo la
dejaba en verde**. No lo vio ninguna relectura; lo enseñó la mutación al sobrevivir.
Lo de ahora parte la hoja en reglas y busca una cuyo selector sea *exactamente*
`.ytmpip-video-slot`, y además comprueba que su fuerza sea **menor** que la de la
carátula —el sentido de la decisión— sin clavar el 0,06, que es un juicio y se
afina a ojo.

**Una mutación que apuntaba al vacío.** `tools/mutar/mutar-interruptor.js` tenía una
mutación cuyo texto era `!YTMPip.Ecualizador.estaApagado(valor)`. El día que
`pintarEcualizador` se guardó el módulo en un `const Eq` de una línea —un
renombrado de los que no cambian nada— ese texto dejó de existir, y desde entonces
la mutación no protegía ninguna prueba. Se caza porque el arnés **cuenta como
superviviente lo que no encuentra**, en vez de saltárselo en silencio; si se
limitara a no aplicarla, el informe seguiría diciendo «0 sobreviven» con una
comprobación menos.

**Una prueba que preguntaba por algo que no puede pasar.** La que comprueba que
ninguna regla del `<style>` de las Preferencias apunta a una clase inexistente
contaba los elementos que casan con cada selector y denunciaba los que daban cero.
Con el rediseño aparecieron los primeros `:hover` y `:focus-visible` de esa hoja, y
los denunció todos: **en un documento que nadie está tocando no hay nada
enfocado ni nada bajo el ratón**, así que el cero no significaba «esta clase no
existe» sino «esto no se puede preguntar así». Era el mismo error que ya se había
arreglado una vez con los `::before` —un pseudoelemento tampoco es un nodo del
documento—, cometido otra vez con la familia de al lado. Ahora se le quita el
estado al selector y se comprueba el elemento que lo lleva, que es lo único que
esta prueba sabe hacer y sigue cazando la errata de la `s` para la que se escribió.
Lo que **no** se toca son `:first-of-type`, `:last-child` o `:empty`: ésos sí casan
en un documento quieto, y ahí la pregunta seguía teniendo sentido.

Y un detalle que costó una pasada: en `/:(hover|active|focus|focus-visible|...)/`,
la alternancia de una expresión regular coge la **primera** que encaja, no la más
larga, así que `focus` se comía `:focus-visible` y lo dejaba en `-visible`. Las
largas van primero.

**Una mutación repuntada a tiempo, esta vez.** `tools/mutar/mutar-mandos.js` borra la
línea del preset «nocturno» del desplegable, con su sangría y su salto, para no
dejar un hueco en blanco. Al partir la página en tarjetas ese `<option>` bajó dos
niveles: de seis espacios a doce. La cadena vieja dejó de existir y la mutación se
habría contado como superviviente. **Se fue a buscar antes de tocar el archivo**,
precisamente por lo que había pasado con `mutar-interruptor.js` un día antes, y
está escrito en el propio mutador para que la próxima también se vaya a buscar.

La moraleja de las tres juntas: un banco de mutaciones **también se pudre**, y se
pudre callado. Vale lo mismo que un suite en verde que nadie ha intentado poner en
rojo.

Las dos filas del hueco interior van **en pareja**, una por dimensión, y esa
pareja es la moraleja de esta tanda. La primera versión de la prueba usaba un
exterior de 700×500 y un interior de 700×460: distinto alto, **mismo ancho**.
Estaba en verde y no vigilaba más que la mitad de la regla que decía vigilar; la
mutación del ancho sobrevivió sin despeinarse y fue el único superviviente no
previsto de la pasada anterior (102 de 108). Una prueba que sólo comprueba una de
las dos mitades de una regla es una prueba que miente sobre lo que cubre, y no hay
forma de saberlo mirándola: hace falta romper el código a propósito por los dos
lados.

La tercera cubre el fallo que apareció tres veces en uso real: al recargar la
extensión, `chrome.runtime.sendMessage` lanza de forma **síncrona**, y un
`.catch()` no atrapa un throw síncrono.

Dos filas —la del vídeo prestado y la del acotado numérico— no son hipotéticas;
salieron de encontrar el defecto con la prueba puesta:

- Las pruebas del vídeo prestado **pasaban con el código roto** en su primera
  versión, porque movían el `<video>` a otro `<div>` de la misma página y el
  adaptador lo seguía encontrando con su selector de reserva. Ahora el elemento se
  traslada a un `document` aparte (`createHTMLDocument`), que es lo que ocurre de
  verdad, y cada prueba afirma primero su propia premisa: que desde la página ya no
  se ve ningún `<video>`.
- El acotado numérico era un defecto real que encontró el test: `Number(null)` vale
  `0`, que es finito, así que un `SEEK_TO` al que se le hubiera perdido el campo por
  el camino pasaba el filtro y **saltaba al principio de la canción**. Peor que no
  hacer nada, porque parece intencionado. Lo mismo habría silenciado la música con
  `SET_VOLUME`.

> Nota para quien toque el arnés: `crearEntorno` **debe** pasar
> `runScripts: "outside-only"` a jsdom. Sin esa opción, `window.eval` existe, no
> lanza y **no hace nada**; los módulos parecen cargarse y `win.YTMPip` queda
> `undefined`. `cargar()` lleva una comprobación explícita para que eso reviente
> con un mensaje claro en vez de repetir el mismo fallo silencioso que estas
> pruebas existen para evitar.
