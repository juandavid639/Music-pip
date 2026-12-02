# Tres formas para el espectro (la tanda Z: barras, onda y anillo)

Segunda mejora visual elegida (V4). Además de las barras de siempre, el
espectro puede dibujarse como una **onda** o como un **anillo de rayos
alrededor de la carátula**. Es una preferencia nueva, `spectrumStyle`
(`bars` de serie, `wave`, `ring`), en su propia clave y no como un modo
más del color: forma y color son dos preguntas, y los cinco modos de color
(tema, propio, arcoíris, paleta y «de la fuente») valen con las tres
formas. En Preferencias va la primera de la sección del espectro, porque
decide qué son las de debajo: «cuántas barras» es también cuántos puntos
de la onda o cuántos rayos. El censo de `settings-recargas.test.js` obligó
a clasificarla (preferencia que se aplica en vivo), y la prueba de ida y
vuelta de las preferencias la aprendió con un valor distinto del de serie.

**La geometría es pura y está probada**: `puntosDeOnda` (un punto por
barra, centrado en su franja; el silencio a un píxel, como las barras,
para que se vea una línea y no nada) y `rayosDelAnillo` (dos rayos por
barra en espejo: los graves arriba, los agudos abajo, porque un círculo no
tiene izquierda y repartir las barras en la vuelta entera dejaría graves y
agudos pegados). El dibujo usa esas listas: la onda con curvas
cuadráticas y un relleno tenue (con color por barra, un degradado con una
parada por barra, porque una línea no puede cambiar de color a mitad), y
el anillo con trazos redondeados.

**Un solo lienzo.** En modo anillo el mismo `<canvas>` pasa a ocupar la
ventana entera (una clase y una regla en `pip.css`) y el dibujo mide en
cada fotograma dónde está la carátula, porque la maquetación la mueve. Si
no está a la vista (vídeo, letra en grande), vuelve a barras en la banda
de abajo que dice la altura del espectro.

**Lo que enseñó mirarlo.** No hay forma de ver esto en la vista previa de
Preferencias (pinta sus propias barras de mentira), así que se montó una
página temporal que carga el `pip.js` real con un `chrome` de mentira; ya
está borrada. Mirar la primera versión del anillo enseñó que **los rayos
pintaban sobre las esquinas de la carátula**: el círculo de salida (la
mitad del lado) queda dentro del cuadrado en las esquinas, y el lienzo
está por encima de la portada. Ahora el cuadrado de la carátula se
recorta del dibujo (`clip` con `evenodd`) y los rayos parecen salir de
detrás. Con el disco de vinilo de la tanda siguiente el círculo encaja.
**Limitación a la vista**: en la ventana compacta la carátula está pegada
al borde izquierdo y el anillo se corta por ese lado; luce en la ampliada,
con la carátula centrada.

**Las pruebas**: 11 nuevas en `pip-espectro.test.js` (con un contexto 2d
que APUNTA las órdenes, porque jsdom no pinta), 1 en
`opciones-en-vivo.test.js` (cargar y guardar la forma, añadida ANTES de
fijar la predicción porque sin ella dos mutantes habrían sobrevivido) y el
round-trip de `settings.test.js`.

**La mutación** (`tools/mutar/mutar-tanda-z.js`, con el arnés de reintentos de
la tanda Y): 12 mutantes, todos muertos, **12 de 12 recuentos exactos**.
NO MEDIDO: las tres formas con audio de verdad en la ventana flotante, y
el coste por fotograma del anillo (más trazos que las barras; la medición
de rendimiento se puede repetir con `tools/diagnostico/diagnostico-rendimiento.js`).
