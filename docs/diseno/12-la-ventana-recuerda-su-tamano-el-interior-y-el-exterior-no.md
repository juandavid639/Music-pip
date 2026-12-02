# La ventana recuerda su tamaño: el interior y el exterior no miden igual

«Como la dejé la última vez» es un valor más del desplegable **Tamaño al abrirla**,
no una casilla aparte. Tres respuestas excluyentes a una sola pregunta —pequeña,
grande, como la dejé— caben en un desplegable; una casilla al lado plantearía la
pregunta de qué pasa si se marca *y* se elige "pequeña", que es una pregunta sin
respuesta buena. El tamaño se anota siempre, se haya elegido esa opción o no: anotarlo es
barato y así elegirla surte efecto desde el primer momento, en vez de tener que
mover el borde una vez para "estrenarla".

**El fallo que esto podría haber tenido, y que no se ve el primer día.** Una
ventana tiene dos medidas: el hueco donde se pinta (`innerWidth`/`innerHeight`) y
la ventana entera con su marco (`outerWidth`/`outerHeight`). Si se anota una y se
pide la otra, la ventana **encoge el grosor del marco en cada sesión**: 700, 660,
620… hasta pegarse al mínimo. El día uno no se nota nada. El día diez el usuario
tiene una ventana diminuta y ninguna forma de relacionarlo con nada. Se anota el
exterior (`outerWidth || innerWidth || 0`, con el interior de reserva por si el
navegador no da el exterior) y se escribió `tools/diagnostico/diagnostico-tamano-ventana.js`
para comprobar en Chrome de verdad sobre cuál de las dos actúa `resizeTo`, en vez
de suponerlo: jsdom no puede responder a eso.

Medido en Chrome, y por poco: una ventana flotante de **342×278** por fuera mide
**296×215** por dentro. El margen del navegador es de **46 px de ancho y 63 px de
alto** — no es un detalle de un par de píxeles. Confundirlas habría encogido la
ventana 46×63 en cada apertura: 342, 296, 250… clavada en el mínimo en cuatro o
cinco sesiones, y sin ninguna forma de que el usuario relacionara el síntoma con
la causa. El diagnóstico confirmó además que `resizeTo()` pide el **exterior**,
que es lo que se anota, así que el tamaño se conserva exacto.

Anotar el tamaño **no** pasa por el camino de las preferencias en vivo.
`CLAVES_QUE_SE_APLICAN` excluye `pipLastSize` de la lista que dispara
`chrome.storage.onChanged`, porque si no, arrastrar un borde relanzaría
`applySettings` —tema, alto del espectro, atenuado, `syncVideoMode`— decenas de
veces seguidas por un dato que a la ventana abierta no le importa. Hay una prueba
de cada lado: que mover el borde no repasa nada, y que cambiar el tema sí lo
repasa. Un filtro sin la segunda prueba es un filtro que algún día se lo traga todo.

Cuándo anotar tiene la misma forma que el resto del proyecto: `resize` con un
rebote de medio segundo (arrastrar un borde dispara decenas de eventos y escribir
en cada uno sería absurdo), más un volcado inmediato en `pagehide` para que cerrar
justo después de mover el borde no pierda el último tamaño. Los dos eventos no son
una suposición: `applyDensity` ya dependía del primero y `returnVideo` del segundo,
así que están comprobados en uso real. El volcado va **dentro** del manejador de
`pagehide` que ya existía, en su primera línea, y no como un segundo oyente: ese
manejador termina poniendo `pipWindow = null`, y el orden importa.

**El error que cazó la mutación.** La prueba «se anota la ventana ENTERA, no el
hueco donde se pinta» estaba escrita con un exterior de 700×500 y un interior de
700×460: distinto alto, **mismo ancho**. Pasaba en verde, y la mutación que hacía
que el ancho se leyera del interior sobrevivió tan campante. La prueba sólo
vigilaba la mitad de la regla que decía vigilar. Ahora el interior es 684×460 —más
estrecho *y* más bajo, como en un navegador de verdad— y se comprueban las dos
dimensiones; y hay una mutación por cada una, en pareja, para que olvidarse de un
lado vuelva a notarse.
