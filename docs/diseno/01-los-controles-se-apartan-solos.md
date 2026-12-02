# Los controles se apartan solos

En modo superpuesto (ventana pequeña **y** con vídeo) la ventana *es* el vídeo, y
una barra de transporte permanente encima tapa justo lo que se ha venido a ver.
Los controles se desvanecen cuando el cursor no está encima y vuelven al entrar.

Tres salvaguardas, ninguna opcional:

- **`@media (hover: hover)`**. En una pantalla táctil no existe "pasar el cursor
  por encima": los controles se esconderían y no habría forma de recuperarlos.
- **`:focus-within`**. Quien navega con teclado tabula hasta el botón de play sin
  tocar el ratón; sin esto tendría el foco en un control invisible, que es peor
  que no tenerlo.
- **No se tocan `visibility` ni `pointer-events`**, solo la opacidad. Con
  `pointer-events: none` se perdería el primer clic, que es precisamente el que
  el usuario quería dar.

Verificado en el banco de pruebas, no de memoria: los 3 tamaños superpuestos dan
opacidad 0 en reposo y los otros 7 se quedan intactos; al enfocar vuelven a 1 y
al soltar el foco bajan a 0; y `elementFromPoint` confirma que **los 8 controles
siguen siendo clicables con opacidad 0**, que es lo que hace cierto lo del primer
clic. La primera medición dio "el foco no los devuelve": era la transición de 180
ms, que aún no había terminado cuando medí.

## …y también sin vídeo: los mandos se apagan a los tres segundos

Petición de uso: *"los botónes se deberían ocultar automáticamente, lo mismo con
esta otra vista"*. Lo anterior sólo actuaba en modo superpuesto y sólo dependía
del cursor; esto vale en **todas** las vistas y depende del tiempo.

Cuatro respuestas suyas fijaron el comportamiento, y las cuatro apuntan a la misma
idea:

- **Siempre**, no sólo mientras suena la música. Preguntado explícitamente.
- **La barra de progreso también** — *"la barra también, o sea se pone tenue y se
  oculta"*. Es lo que más sitio ocupa; dejarla puesta habría dejado la mitad del
  trabajo hecha.
- **Tres segundos.**
- **Ratón y teclado**, las dos cosas: *"sería absurdo que subieras el volumen y no
  vieras moverse el control"*.

Esa última frase es la que decide el detalle que costaría más encontrar a mano:
**los oyentes van en fase de CAPTURA**.

```js
doc.addEventListener(SENALES_DE_VIDA[i], despertarMandos, true);
```

Los atajos de teclado de esta ventana llaman a `preventDefault` y
`stopPropagation` — tienen que hacerlo, media docena de teclas ya tenían dueño.
Un oyente registrado en la fase de burbuja **nunca se enteraría** de esas
pulsaciones, así que manejar la ventana sólo con el teclado la habría ido
apagando mientras se usaba: exactamente el absurdo que él describió. Hay una
prueba que corta el evento en el primer elemento que lo toca y exige que la
ventana despierte igual.

El panel de letra queda **fuera** del desvanecido a propósito: quien lo abre lo
ha abierto para leerlo, y estar leyendo no es estar quieto. `:focus-within`
también rescata todo el grupo, por la misma razón que en el modo superpuesto.
