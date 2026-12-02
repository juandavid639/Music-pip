# La letra que sincroniza la página (Spotify sin tiempos)

**El suelto.** La letra de Spotify llegaba a la ventana pero como bloque
estático: sus líneas no traen tiempos (`time: null` desde el portador
sintético) y toda la sincronía de la ventana —resalte, autodesplazamiento,
letra en grande— colgaba del reloj del `<video>` contra los `data-time` de
Better Lyrics. Sin tiempos, nada se encendía. La petición era la letra
como la pinta Spotify: grande, la línea que suena encendida, el resto
apagado, siguiendo la canción.

**La medición (2026-09-16, dos pasadas con el guion espejo en la pestaña
del usuario).** Las líneas son `[data-testid='lyrics-line']` y no llevan
NINGÚN atributo estructural que diga cuál suena: solo `dir`, `class` y
`data-testid`. La señal está en las clases: la línea que se canta lleva
una clase que ninguna otra repite, y esa marca SE MUEVE con la canción
(diez fotos en veinte segundos: índices 3→4→4→5→5→6→7→7→8→8). Dos cosas
más que gobiernan el diseño: las clases vienen minificadas y ROTAN entre
despliegues (cazar un nombre moriría en el siguiente build de Spotify), y
la jerarquía visual es SOLO color — activa `rgb(255,255,255)`, vecinas
`rgb(189,208,226)`, ambas con `font-weight` 700 clavado.

**La decisión, en cuatro piezas.**

- **El contrato crece a 38**: `getActiveLyricsLineIndex()` — «qué línea se
  canta, según la propia página». En YouTube Music y YouTube devuelve
  `undefined` y es la verdad, no una carencia: allí la sincronía va por
  tiempos o no existe.
- **El adaptador de Spotify CALCULA, no busca**: cuenta en cuántas líneas
  aparece cada clase y gana la línea que tenga una de recuento uno. Sin
  marca, o con DOS líneas marcadas (un DOM a medio mutar, un rediseño),
  abstención: `undefined`, nunca un verso al azar. Dos clases únicas en la
  MISMA línea cuentan como una sola marca — es la forma medida (el `class`
  de la activa traía dos clases y no se midió cuál comparten las vecinas).
- **El índice viaja con el estado**: el lector publica
  `lyrics.activeLine` (solo la ruta nativa; `Number.isInteger`, porque el
  índice 0 es tan válido como cualquiera y un truthy se lo comería, con
  cota contra el desfase del `trim()`). No hace falta latido nuevo: el
  `MutationObserver` ya vigila `class` en todo el subtree, así que cada
  mudanza de la marca dispara el estado. Y `activeLine` NO entra en la
  firma del service worker a propósito: su único consumidor es la ventana
  local, que recibe `onStateUpdate` siempre — mismo criterio que el minuto
  del temporizador.
- **La regla de qué fuente manda vive en el latido (`tickLyrics`), en un
  solo sitio**: con tiempos manda el reloj (late cada 300 ms y permite
  saltar con un clic); sin tiempos manda la página; sin ninguna de las
  dos, bloque estático, como siempre fue. La rama de la página no exige
  medio: en Spotify modo audio no hay `<video>` que consultar, y la puerta
  vieja («sin medio no se decide») habría dejado el resalte muerto justo
  donde esta tanda lo enciende. La línea en vivo (letra en grande) acepta
  la sincronía de la página igual que la del reloj; el salto con clic NO:
  saltar necesita un tiempo al que ir, y sigue sin haberlo.

**El CSS copia lo medido**: el énfasis pasa a ser SOLO color — el peso
(600) lo llevan ahora todas las líneas por igual y la activa solo cambia
de color. Antes la activa engordaba a 650, y con el mismo peso en todas,
mover el resalte ya no puede mover ni un píxel la maquetación.

**Las pruebas (once nuevas más el contrato actualizado a 38).** El
fixture calca la estructura medida, no los nombres: clase base común a
las tres líneas y marca en la segunda, con guardias que cuentan (si la
base no fuera de todas, «tener clase» ya distinguiría a la marcada y la
prueba vigilaría un cálculo más tonto que el real). En el adaptador: el
singleton señala la línea, el cálculo sobrevive al renombre completo de
clases (y el 0 viaja como 0 hasta el estado), abstención sin marca y con
dos marcas, y dos clases únicas en la misma línea son una sola marca. En
la ventana, con el latido de verdad: el resalte obedece al índice sin
tiempos y ninguna línea sale clicable, la marca se muda con cada estado
SIN reconstruir el DOM (misma firma), la regresión gemela (LyricFind:
sin tiempos y sin índice, nada se resalta), la abstención y el índice
fuera de rango apagan en vez de dejarse el resalte clavado, con tiempos
manda el reloj aunque el estado traiga un índice contradictorio, y la
línea en vivo se enciende con la letra de la página y se apaga sin ella.

**Las mutaciones, con confesión.** Siete mutantes, siete muertos, seis
con el recuento clavado: toda clase es marca (`>= 1`), 4 fallos; sin la
puerta de ambigüedad, 2; el lector no pregunta, 2; la rama de página no
hace nada, 4; siempre el reloj, 4; la puerta vieja de la línea en vivo,
1. La confesión es el sexto: «la abstención conserva el índice viejo»
prometía 1 fallo y cayeron 2 — la segunda mitad de la prueba de la línea
en vivo también pasa por la abstención (un estado sin `activeLine` debe
apagarla) y no la conté. Ambas caídas son la misma vía; el mutante estaba
igual de muerto, pero el recuento se predijo mirando los títulos de las
pruebas y no sus cuerpos.

**Lo que la tanda NO hace**: inventar tiempos para las líneas de Spotify
(el clic-para-saltar sigue siendo de Better Lyrics), leer nombres de
clases minificadas, mandar `activeLine` al service worker, ni tocar la
ruta de Better Lyrics, que queda exactamente como estaba — con la prueba
del reloj contradicho vigilando que siga mandando.

## El desfase que enseñó la segunda medición: las vacías del frente

La tanda funcionó en vivo… dos versos corrida. El reporte fue literal —
«está desfasada la sincronización»— y la captura lo mostraba: la página
cantaba «I finally took a break» y el PiP resaltaba «They tried to kill
me once». El guion de consola de siempre (pegado por el usuario en SU
pestaña) dio los números exactos: **68 `lyrics-line` en el DOM, 65
líneas emitidas**. Spotify pinta líneas VACÍAS — dos al frente (la
intro), separadores de estrofa por dentro y una de cierre — y el
portador sintético del adaptador, al unir los textos, remata con un
`trim()` que se come las de los bordes (las interiores sobreviven: son
los separadores). El método 38 devolvía el índice contando TODO el DOM,
el PiP contaba solo la letra emitida, y la diferencia era exactamente
las 2 vacías del frente: el desfase medido.

**El arreglo vive en un solo sitio**: `getActiveLyricsLineIndex()`
ahora devuelve el índice **en el espacio de la letra emitida** — cuenta
las vacías del frente y las resta. Es el adaptador quien conoce cómo su
propio portador recorta el texto (misma casa, mismo archivo), así que ni
el lector ni el PiP cambian. Los dos bordes se reparten: marca sobre una
vacía del frente → el índice mapeado sería negativo y el adaptador se
abstiene él mismo; marca sobre la vacía del final → el índice queda
fuera de rango y lo caza la cota que el lector ya tenía (`activa <
lineas.length`), escrita en su día «por si acaso» y que aquí demostró
por qué existe.

**Los fixtures copian la forma medida**: 2 vacías al frente + 3 con
texto + 1 interior + 1 al final. Con eso, las pruebas viejas que
esperaban índice 1 siguen esperando 1 — pero ahora en el espacio
emitido, con lo que se volvieron regresión del desfase sin tocarles la
expectativa. Tres pruebas nuevas fijan los bordes: las interiores no se
restan (restar todas volvería a desfasar justo después de cada estrofa),
la marca en una vacía del frente abstiene al adaptador, y la marca en la
vacía del final documenta el reparto (el adaptador mapea sin juzgar la
cola; la cota del lector convierte el fuera-de-rango en abstención).

**Las mutaciones, esta vez sin confesión.** Cuatro mutantes, cuatro
muertos, cuatro recuentos clavados: no restar (el desfase renace), 7
fallos; restar TODAS las vacías anteriores, 3; sin la puerta del
negativo, 1; sin la cota del lector, 1. Restaurado todo, la batería
volvió a 57/57.
