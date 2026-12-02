# El recorrido de la línea y lo que viene (la tanda BC)

Better Lyrics pone `data-time` y `data-duration` en cada línea **y en cada
palabra**. El lector manda ahora, por línea, su duración y, si las palabras
traen tiempos, `[letras, inicio, duración]` de cada una (los coros de fondo
no cuentan). `avanceDeLinea` (pura, expuesta) da de 0 a 1 lo cantado:
por letras de las palabras si las hay, por la duración de la línea si no, y
hasta la línea siguiente si no hay ni eso. El texto de cada línea va ahora
en un `<span>` en línea con un degradado recortado al texto
(`background-clip: text`) que avanza con `--ytmpip-avance`. Un elemento en
línea reparte el degradado entre los renglones como si fueran uno seguido,
así que una línea partida en dos se llena en orden. Mientras la letra está
a la vista y suena, lo mueve el único `requestAnimationFrame` de la
ventana; de paso la línea cambia en el fotograma justo y no a los 300 ms del
latido, que queda de red.

Lo que viene va al 60 % de opacidad (al 35 % en la letra en grande),
pedido por el autor: «pondría un poco más oscuro la letra que sigue».
