# La persiana de la letra (la tanda BD)

«Con la interfaz donde iniciar la letra se queda muy pequeño y el espacio
de arriba queda sobrando… un arrastrable de la línea para definir el campo
de la letra». Un tirador (`#ytmpip-persiana`, `role=separator`) va pegado
arriba del panel de la letra (sticky: no se va al desplazarla). Arrastrarlo
fija la fracción de la ventana que es letra, entre 0,2 y 0,85. Va en
`--ytmpip-alto-letra` (en vh, así sigue al alto de la ventana) con la clase
`ytmpip-letra-a-medida`. La carátula o el vídeo se encogen, y la fila de
extras (volumen, aleatorio…) se aparta para que la letra gane su sitio.
Doble clic: el alto de siempre. Con el teclado, flechas de 5 en 5. Se
anota al soltar, como el tamaño de la ventana: `lyricsPanelShare` es una
anotación (no despierta a las pestañas ni se exporta).

La vista previa de Preferencias acepta `?letra=1&panel=1&altoLetra=0.6`
para mirar el panel abierto y la persiana movida.

Pruebas: `track-timeline` (+2), `pip-letra-recorrido.test.js` (8),
`pip-persiana.test.js` (8), el censo de claves y «valores válidos» con la
clave nueva. Mutación (`tools/mutar/mutar-tanda-bb-bd.js`): 16 de 16,
recuentos exactos.

**No medido**: la ventana al lado de Better Lyrics en el Chrome del autor,
que es donde se vio el atraso.
