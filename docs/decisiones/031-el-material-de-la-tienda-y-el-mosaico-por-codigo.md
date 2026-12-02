# El material de la tienda y el mosaico por código (la tanda Q)

Con el rediseño confirmado en vivo, el usuario pidió «seguir con la
publicación». La mitad de eso es papeleo que ninguna prueba puede sujetar
y vive en la carpeta **`tienda/`** —fuera de la lista blanca del
empaquetador a propósito: es material para la consola de desarrollador,
no para el paquete—: `ficha.md` (descripciones larga en dos idiomas,
declaración de propósito único, justificación por escrito de cada
permiso, respuestas de privacidad y el orden de faena en la consola),
`politica-de-privacidad.html` (bilingüe, lista para alojar; Google la
exige aunque todo viva en `chrome.storage.local`, y decir exactamente eso
es toda la política) y `capturas-receta.md` (el reparto: el usuario
captura pantalla completa, aquí se recorta a los 1280×800 exactos).

La otra mitad sí es código: **el mosaico promocional de 440×280 sale de
`tools/generar-mosaico.js`**, hermano panorámico del generador de
iconos. Para eso el generador de la tanda O se generalizó primero:
`pintarEscena(ancho, alto, escena)` pinta rectángulos y habla **en
píxeles** (con un lienzo no cuadrado las coordenadas normalizadas
estiran los círculos a elipses), `pintarIcono` queda como el caso
cuadrado de siempre, y `codificarPng` escribe `ancho`/`alto` de verdad
en el IHDR — antes escribía `tamano` dos veces, y un mosaico cuadrado de
440×440 habría pasado todo menos la tienda. El refactor se validó por la
vía más corta: regenerar los iconos y cotejar las huellas SHA256 de
antes — **byte a byte idénticos**, la prueba central de la tanda O de
red. El respaldo «si no hay ancho, usa tamano» en el codificador **no
existe a propósito**: nadie lo usaría y sería el mutante inmortal
clásico, anunciado antes de escribirlo.

El dibujo reusa las formas exportadas del generador de iconos (reusar,
no copiar): la ventana oscura llena el lienzo entero —los mosaicos de la
ficha van a sangre; un PNG con agujeros se ve roto sobre el fondo blanco
de la tienda—, las dos barras grises, y la tarjeta roja con la corchea
abajo a la derecha. Lo único nuevo es el **halo**: un resplandor rojo
alrededor de la tarjeta que cae **al cuadrado** con la distancia, la
misma curva que el golpe del halo real de la tanda J — el guiño a la
función estrella, y el único degradado del dibujo (vive en el mosaico y
no en los iconos porque a 16 píxeles un degradado es barro). Las barras
se pintan **por encima** del halo a propósito: la punta de la primera
entra en su zona y no debe teñirse.

**Las pruebas** (5 nuevas en `iconos-generados.test.js`, sección 5;
14/14 la batería): la central es el mismo cotejo byte a byte
disco-contra-generador de los iconos —un binario que se publica merece
las mismas pruebas que uno que se instala—; el PNG bien formado con el
lector independiente y **440×280 en el IHDR** (el motivo del refactor,
dicho en un assert); ni un píxel transparente; las capas por geometría
(esquina gris pura, barras grises puras, tarjeta roja, cabeza de la
nota blanca); y el halo que existe, es rojo de verdad (el canal rojo
manda sobre el verde) y **cae con la distancia** comparando dos puntos
del mismo eje.

**La mutación**: 9 mutantes, todos muertos, recuentos comprometidos
antes de correr y clavados — **2/2/2/3/2/1/1/2/5, sin confesión**. Los
dos de un punto (caída lineal en vez de cuadrática, halo pintado antes
que las barras) se anunciaron así: la curva exacta y el orden de capas
solo los sujeta el cotejo global, como el radio de las esquinas en la
tanda O. El del promedio recto confirmó el razonamiento inverso: mató
las dos de los iconos y **ninguna** del mosaico, porque a sangre la
cobertura siempre es plena y `r/a` y `r/64` son el mismo número.
Debilidad anunciada que sigue viva: la muestra de la nota usa
`TARJETA.cx/cy` del propio módulo (autorreferente — documenta la capa;
la posición la sujeta el cotejo).

El proyecto vive en https://github.com/juandavid639/Music-pip (licencia
MIT) y la política ya lleva el correo de contacto; con GitHub Pages
encendido queda alojada en una URL pública (los pasos exactos, en
`tienda/ficha.md`, sección 8). Quedan del lado del usuario: la cuenta de
desarrollador, encender Pages, las capturas crudas y subir el zip. El
mosaico no exige recarga: no viaja en el paquete.
