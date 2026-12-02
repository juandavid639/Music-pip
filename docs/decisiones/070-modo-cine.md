# Modo cine (la tanda BA)

La otra mitad del mismo mensaje, con captura: con la ventana agrandada para
ver el vídeo, título, volumen y las filas de abajo se comían medio alto.

Ya existía el superpuesto (vídeo a ventana entera, mandos flotando encima y
apartándose solos), pero solo con la ventana pequeña o la letra en grande.
El modo cine es ese mismo superpuesto pedido a mano: un botón nuevo en la
cabecera (`#ytmpip-cinema-toggle`, esquinas de pantalla completa). Solo
existe con vídeo, a cualquier tamaño. `layoutFor` recibe un quinto
argumento, y el superpuesto pasa a ser `letra || (vídeo && (mini || cine))`.
La clase `ytmpip-cine` además quita volumen, Letras, Siguientes y Volver.
Dura lo que la ventana, como «solo carátula». Si la canción deja de traer
vídeo, se apaga sin quedarse a medias.

**Visto en una ventana flotante real** (Playwright, Big Buck Bunny,
1000×640): sin cine el vídeo usa unos 700×395 en el centro; con cine ocupa
el ancho entero, con la barra y el transporte encima.

Pruebas: `pip-lanzador` (+5), `service-worker` (+2), `popup` (+1),
`pip-density` (+2) y `pip-cine.test.js` (5). Mutación
(`tools/mutar/mutar-tanda-az-ba.js`): 13 de 13, recuentos exactos. Dos
mutaciones del espectro que apuntaban a la línea del superpuesto se
reanclaron y se verificaron.
