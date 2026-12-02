# El logo es código (la tanda O: los tres PNG salen de un generador)

La petición: «el logo de la app cambiarlo», con una imagen de referencia
(ventana oscura con una tarjeta roja redondeada y una nota musical
blanca), y después «genera el logo por código SI PUEDES». Se pudo, y esa
decisión es la tanda entera: los tres PNG de `assets/icons/` ya no son
binarios sueltos sino la salida determinista de
`tools/generar-iconos.js`, sin ninguna dependencia. Para cambiar el logo
se edita ese archivo y se vuelve a correr `node tools/generar-iconos.js`.

**El dibujo.** En 128 y 48 el icono cuenta la historia de la extensión
en un cuadro: la ventana grande oscura es la página de música, dos
barras grises arriba a la izquierda sugieren su contenido, y la tarjeta
roja con la nota blanca —abajo a la derecha, porque ahí viven las
ventanas PiP— ES la ventanita flotante. En 16 queda solo la tarjeta con
la nota: la ventana de atrás sería un borde de un píxel ilegible. La
nota es una corchea doble de ejes rectos a propósito (círculos y
rectángulos): una corchea suelta pide banderola inclinada, que a 16
píxeles es una mancha. El rojo de la tarjeta es el `#ff0000` de la casa
—otra copia deliberada del censo de la tanda N, vigilada por prueba de
texto contra el acento oscuro de `pip.css`—. El gris de la ventana NO es
el `#0f0f0f` del fondo real, a propósito: es `#202124`, un punto más
claro, porque contra la barra de herramientas oscura de Chrome el fondo
real no dibuja silueta y sin silueta no hay historia.

**La técnica.** Formas por campos de distancia (rectángulos redondeados
y círculos), supermuestreo 8×8 por píxel, y el promedio de submuestras
EN PREMULTIPLICADO: promediar el RGBA recto cuenta lo transparente como
negro y los bordes contra el vacío salen con un cerco oscuro, el fallo
clásico de los antialiasing caseros. El PNG se codifica en el propio
generador: firma, IHDR (RGBA de 8 bits), un solo IDAT (deflate de
`node:zlib` sobre filas con filtro 0) e IEND, con el CRC32 de la
especificación implementado a mano.

**Lo que un logo generado permite probar** (`iconos-generados.test.js`,
9 pruebas). La central: los tres PNG comprometidos en el repo son byte a
byte lo que el generador produce hoy — un icono retocado a mano, o un
generador cambiado sin regenerar, caen al instante. Alrededor: el CRC32
propio contra el vector conocido de la especificación (`"123456789"` →
`0xcbf43926`, sin él verificar los CRC de los chunks con la misma
función sería circular); la estructura del PNG leída con un lector a
mano independiente y el IDAT descomprimido por `inflateSync` (el inverso
independiente); el censo de tamaños cotejado contra las DOS
declaraciones del manifiesto (`icons` y `action.default_icon`); un píxel
de muestra por capa en el 128, elegido por geometría; que el 16 no tenga
ni un píxel del gris de la ventana; que todo borde con alfa parcial del
16 sea rojo PURO (el síntoma del premultiplicado, no su fórmula); y la
coherencia del rojo con `pip.css`.

**La mutación**: 9 mutantes, todos muertos con los recuentos exactos
comprometidos antes de correr, sin confesión — 2/2/1/2/2/2/3/2/2
(tarjeta al coral viejo, nota borrada, radio de la ventana a cero,
filtro a 1, `crc32` a cero, colortype a RGB, el 16 con escena completa,
promedio recto, archivo renombrado). Dos debilidades ANUNCIADAS antes de
correr y confirmadas: los píxeles de muestra comparan contra `COLORES`
(autorreferentes: documentan la capa; el VALOR lo guardan el cotejo byte
a byte y la prueba del rojo), y el retoque fino del radio solo lo caza
el cotejo global — que para eso existe. La prueba de CRCs de chunks pasó
autoconsistente bajo el mutante del `crc32` a cero, exactamente como
estaba anunciado: el vector conocido es quien vigila esa puerta.

**873/873** la suite (864 + 9) y el ZIP reempaquetado — los iconos
viajan dentro. Para verlo: recargar la extensión (Chrome puede tardar en
refrescar el icono de la barra; a veces pide reiniciar el navegador).
