# El escenario limpio (la tanda L: «o lees, o mandas»)

**El síntoma, con pantallazo y palabras del usuario:** «se ve muy feo,
hay muchas cosas en pantalla... parece como un error de diseño», junto a
la captura de otra extensión con la vista que sí quería: la línea que
suena grande y entera, las vecinas apagadas, y casi nada más en
pantalla. El diagnóstico importó: el estado en REPOSO del modo letra ya
era así de limpio (todos los mandos se desvanecen solos desde la tanda
F); lo feo era el estado CON EL CURSOR DENTRO, cuando volvían las cinco
filas flotantes de golpe encima de la letra entera, con el texto pasando
por detrás del deslizador. No había que copiar a nadie: había que
decidir qué pasa cuando los mandos y la letra piden el mismo píxel.

Tres decisiones, las tres en `pip.css` (la tanda no toca ni una línea de
JS ejecutable):

**1. «O lees, o mandas».** Cuando los mandos entran (cursor o foco
dentro de la ventana), la letra se aparta a `opacity: 0.25` — presente
para no desorientar, sin competir. La excepción es el cursor sobre la
PROPIA letra: las líneas son pulsables (saltan a su verso) y atenuar lo
que se está apuntando sería esconder el blanco. El reparto lo hace la
prueba del impacto: los mandos flotan por encima (z 2) y no son hijos
del panel, así que el cursor sobre un botón no enciende el `:hover` del
panel, y en el centro de la ventana —donde solo hay letra— sí. Las dos
reglas empatan en peso (1,5,0) y gana la que va después: **el orden
atenuar→devolver es comportamiento**, y hay una prueba que vigila
exactamente eso. Todo vive dentro de `@media (hover: hover)` con el
resto del autoocultado: en táctil no hay cursor que acercar y un
`:focus-within` tras cualquier toque dejaría la letra al 25 % sin forma
de recuperarla (también con su prueba, anclada a la llave de apertura
del bloque porque el texto del media vive además en dos comentarios).

**2. La fila secundaria fuera del escenario, a todos los tamaños.** En
mini ya faltaba, y el motivo de mini valía en realidad para todos: al
acercar el cursor se acumulaban cinco filas flotantes y apenas quedaba
letra a la vista. Ninguna de sus tres acciones queda sin salida:
«Letras» tiene su gemelo en el botón de escenario de la cabecera, y
«Siguientes» y «Volver a…» se alcanzan saliendo del modo letra, que es
un clic. La fila de extras con el volumen SÍ se queda: se pidió a
propósito en su día. Y la banda de abajo no hay que retocarla: desde la
tanda F `pip.js` la MIDE con `getBoundingClientRect`, y una fila con
`display: none` mide cero — la lista de candidatas de
`ajustarBandasDeMandos` conserva la fila a propósito (la visibilidad
decide, no la lista), con su comentario para que nadie la «limpie». El
banco de las bandas ahora suplanta esa caja con 0, que es lo que mide de
verdad.

**3. La jerarquía del escenario.** La regla base del karaoke —énfasis
solo por color, sin reflujo, medida en Spotify— sigue intacta en el
panel pequeño, y el escenario pasa a ser su excepción DELIBERADA, con el
porqué escrito en ambos carteles: aquí la letra es el único dibujo de la
ventana y a 13 px heredados todas las líneas se leían del mismo rango; y
el reflujo que la regla base evita aquí no duele, porque el
desplazamiento automático vuelve a centrar la línea activa con cada
verso — el mismo movimiento que causa el pelo lo corrige. Las líneas
suben a 16 px con `opacity: 0.5`; la activa, a 19 px y entera. El
apagado va por opacidad y no oscureciendo el color: el fondo es la
portada difuminada, que cambia con cada canción, y la opacidad se apoya
en el color del tema, que ya resolvió ese contraste. La activa NO
redeclara su color: la regla base de la activa ya se lo da, y una copia
aquí habría sido un mutante inmortal.

La letra chica de la accesibilidad: el bloque de `prefers-reduced-motion`
ganó dos entradas con el PESO COMPLETO de los selectores nuevos (llevan
el id, y las clases sueltas de la lista vieja perderían el empate contra
ellos): el apagado y el tamaño se conservan —son contraste, no
movimiento—, el fundido se quita.

**Las pruebas (6 nuevas en `letras-en-fase.test.js`, sección 4):** jsdom
ni maqueta ni resuelve `:hover`, así que vigilan que las decisiones
estén TOMADAS en la hoja, leyéndola como texto (las mismas armas que
pip-halo): la fila secundaria con `display: none` y sin el posicionado
viejo; el atenuado al 0.25 y la vuelta bajo el propio cursor; el ORDEN
de esas dos reglas; que vivan dentro del `@media (hover: hover)`; la
jerarquía comparando tamaños entre sí (los píxeles exactos son un juicio
estético; la relación es la decisión); y las entradas del movimiento
reducido con su peso completo. Además el banco de bandas modela la fila
escondida midiendo 0.

**Las mutaciones: 11 mutantes, recuentos comprometidos antes, y otra vez
SIN CONFESIONES** — los once cayeron con los números exactos:

1. La regla de la fila secundaria vaciada: 1, clavado.
2. La regla vieja de la fila (posicionado sin `display: none`): 1,
   clavado.
3. El atenuado a `opacity: 1`: 1, clavado.
4. La regla de devolver borrada: 2, clavados (la mitad «vuelve» y la
   premisa de la prueba del orden).
5. Atenuar y devolver intercambiadas: 1, clavado (solo la del orden: el
   empate de peso lo decide quién va después).
6. Las tres reglas fuera del `@media (hover: hover)`: 1, clavado.
7. La activa al tamaño de las vecinas: 1, clavado.
8. Las vecinas sin apagar: 1, clavado.
9. El movimiento reducido sin las entradas del escenario: 1, clavado.
10. Las entradas sin el id (perderían el empate de peso): 1, clavado.
11. Las líneas del escenario sin crecer (13 px heredados): 1, clavado.

Restaurado todo (verificado byte a byte contra el respaldo):
**850/850** la suite (844 + 6 de letras-en-fase) y el ZIP
reempaquetado.

**Lo NO medido de esta tanda:** el reparto del `:hover` entre panel y
mandos se razonó sobre la prueba del impacto (los mandos no son hijos
del panel), pero jsdom no hace hit-testing y la vista previa no ejecuta
`pip.js`: la primera pasada del cursor real por el escenario ES esa
medición. Si fallara, el síntoma sería la letra quedándose al 25 %
también con el cursor sobre las líneas. Queda ofrecida y NO aprobada la
segunda idea del pantallazo de referencia: la portada en columna junto a
la letra en ventanas anchas.
