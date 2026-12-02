# La ventana que anuncia el cambio de canción (y el contraste con las cuentas hechas)

La mitad de la accesibilidad de esta ventana ya existía sin llamarse así: los
atajos de teclado, los `aria-label` que cambian con el estado, el
`:focus-within` que no le esconde los mandos a quien navega con tabulador. Lo
que faltaba era lo contrario de todo eso: algo para el momento en que **nadie
está mirando la ventana** y la música avanza sola. Eso es el anuncio.

**Una región `aria-live` cosida en el HTML desde el montaje.** Los lectores de
pantalla solo vigilan regiones que ya existían al montarse el documento;
crearla en caliente es hablarle al vacío. Por eso `#ytmpip-anuncio` vive en
`pip.html` con `role="status"`, `aria-live="polite"` y `aria-atomic="true"`
—`role="status"` ya implica los otros dos, pero escritos son la parte que las
pruebas pueden leer sin adivinar qué implica qué en cada lector— y pip.js solo
le escribe el texto. Es además el **único nodo del HTML que nace vacío a
propósito**, sin español de reserva ni marcas `data-t`: un texto de fábrica se
anunciaría al montar como si sonara una canción que no existe. La regla de «el
español queda escrito en el HTML como plan B» tiene aquí su primera excepción
deliberada, y una prueba vigila que siga siendo excepción.

**Quién decide cuándo anunciar: la misma pregunta que ya se contestaba.** La
animación del cambio de canción ya tenía la única pieza que importa —¿esto que
llegó es OTRA canción?— guardada en `lastSongKey`. El anuncio no duplica esa
memoria: la función se renombró (`maybeAnimateSongChange` →
`alCambiarDeCancion`) y ahora hace las dos caras de la misma noticia, animar
para quien mira y anunciar para quien no. Tres negativas deliberadas:

- **La primera canción no se anuncia**: no es un cambio, es el estado con el
  que la ventana nace, y quien acaba de abrirla tiene el título delante.
- **El repintado no se anuncia**: `render()` corre con cada latido, muchas
  veces por canción; reescribir la región en cada uno haría que el lector
  repitiera la noticia sin parar — el anuncio se volvería la razón para
  silenciar al lector.
- **La nada no se anuncia**: al acabarse la cola cambia la firma de la
  canción, pero «Ahora suena» sin canción es ruido para quien no puede
  ignorarlo con la vista.

Y un detalle de dicción: sin artista se usa la clave corta («Ahora suena X»),
porque la larga con el hueco vacío sería leer la costura en voz alta («Ahora
suena X, de»).

**La clase que oculta sin silenciar.** `.ytmpip-solo-lector` es la receta
clásica del *visually hidden* (1×1, `clip-path`, absoluto) y NO puede ser
`display:none` ni `visibility:hidden`: los dos sacan el nodo del árbol de
accesibilidad, que sería ocultar la región exactamente para su único público.
Una prueba textual lo vigila, y comprueba también que la receta de verdad
oculte — un bloque vacío pasaría el «no silencia» sin hacer nada.

**El contraste, calculado y no prometido.** La otra mitad del pendiente de
fase 3 era «contraste en ambos temas», y la respuesta es una prueba que hace
las cuentas oficiales de WCAG (luminancia relativa, composición alfa) sobre
las variables reales de `pip.css`: texto y texto tenue sobre el fondo de cada
tema ≥ 4.5 (AA), el acento como tinta de componentes ≥ 3, el blanco fijo del
botón de reproducir sobre el acento ≥ 3 (leído del CSS, no copiado), y la
promesa del velo —«garantiza contraste del texto sea cual sea la imagen», dice
pip.html— puesta a prueba en su extremo inferior con el peor disco posible:
portada blanca pura contra el tema oscuro, negra pura contra el claro. Todos
los pares pasan hoy; la prueba existe para que el próximo que toque un color
se entere en el acto y no en una queja.

**Lo que la excavación destapó, para que conste.** Al modelar el velo salió
una verdad incómoda que el plan aprobado no cubría y que se deja escrita en
vez de barrida: el degradado del velo protege el texto del cuerpo (abajo,
0.88 de opacidad) pero la **cabecera vive bajo el tramo débil** (0.55). Con
una portada blanca pura en tema oscuro, el texto tenue del estado («Conectado
a YouTube Music», 11 px) queda en ≈ **4.2:1**, un pelo por debajo del 4.5 de
AA; y con la letra en grande (`--ytmpip-fondo: 0.8`, la portada como único
dibujo) baja hasta ≈ **2.8:1**. No es teórico del todo —hay discos blancos—
pero tampoco es el caso común, y arreglarlo tiene un conflicto de diseño de
verdad: subir el velo a lo que pide la cuenta (≈ 0.72 arriba) mataría
exactamente lo que «la letra en grande» quiere, que es ver la portada. Queda
en Pendiente como decisión de diseño abierta (¿velo local para la cabecera?,
¿tinta plena para el estado?), no como descuido: las cuentas están hechas y
los números son estos. *(Una tanda después la decisión se tomó con una maqueta
delante y ganó el velo local: la historia sigue en la sección siguiente.)*
