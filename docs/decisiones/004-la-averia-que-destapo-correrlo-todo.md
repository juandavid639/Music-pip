# La avería que destapó correrlo todo

Al cerrar la función de la cola se corrió la suite completa para cotejar el total,
y la suite **no terminaba nunca**: el runner se quedaba esperando para siempre a
`pip-color-fuente.test.js`. Primero se sospechó de la cola (era lo recién tocado),
así que se desactivaron temporalmente sus dos costuras en `render()` y se volvió a
correr: fallaba igual. La avería era anterior, y llevaba tandas escondida
precisamente porque cada tanda corría solo sus archivos nuevos. Eran tres cosas
trenzadas:

1. **`pararMuestreoFuente` olvidaba el color aunque no hubiera muestreo en
   marcha.** La función corre en cada render con el espectro escondido, y el
   olvido incondicional borraba un color recién fijado antes de que nadie llegara
   a pintarlo: el espectro en modo «el de la portada» se pintaba con el acento.
   Su propio comentario describe el olvido como cosa de la transición
   encendido→apagado, así que el arreglo fue alinear el código con su comentario:
   sin nada en marcha, no hay nada que parar ni que olvidar. Tres pruebas del
   archivo fallaban por esto; ahora explican por qué la guarda existe.

2. **Una prueba pedía el camino largo del círculo de tonos.** Al suavizar de 0 a
   200 grados esperaba pasar por el 100, pero 200 grados es más de media vuelta y
   `mezclarHsl` va por el camino corto a propósito (su comentario lo dice: «de
   350 a 10 grados hay 20, no 340»), así que el color retrocede por el 360 y el
   intermedio legítimo es un 348, no un 50. Aquí el arreglo fue **de la prueba**,
   no del código: el código hacía exactamente lo que su comentario prometía. Es
   la lección de las auditorías otra vez, en dirección contraria: antes de
   arreglar lo raro, leer el comentario de al lado.

3. **El colgadero en sí: intervalos de verdad sin ventana que cerrar.** Las
   pruebas del muestreo encienden un `setInterval` real en la ventana de jsdom y
   nadie lo apagaba al terminar, así que el proceso del archivo no moría nunca y
   `node --test` esperaba eternamente (de ahí venían también dos procesos `node`
   zombis de días anteriores, uno con horas de CPU quemadas). El archivo ahora
   apunta sus ventanas y las cierra al final; con eso la suite completa terminó
   por primera vez: **645 de 645, en 45 segundos**. (Los 45 segundos también son
   noticia: mientras los zombis vivían, la misma suite tardaba minutos en llegar
   a la mitad.)

La moraleja quedó arriba, en «Pruebas»: el total del README ya no es una suma
manual sino el número que imprime el runner, y la suite completa merece correrse
al cerrar cada función, no solo los archivos nuevos — es exactamente el tipo de
avería que «correr solo lo tocado» no puede ver.
