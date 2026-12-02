# El fundido entre carátulas (la tanda AB)

Cuarta mejora visual elegida (V6). Cambiar el `src` de la portada la
cambiaba de golpe, y además con un instante vacío mientras llegaba la
nueva. Ahora `cambiarCaratula` deja la vieja encima como una **copia
«saliente»** mientras la nueva se descarga, y solo cuando la nueva se puede
pintar (`decode()`) la copia se desvanece en 400 ms y se va. Nunca hay
hueco: o se ve la vieja entera, o las dos fundiéndose.

Guardas, cada una con su porqué:
- **La misma URL no hace nada.** `render` corre con cada estado, cuatro
  veces por segundo con música, y reasignaba la portada cada vez: sin esta
  guarda habría una copia nueva cada 250 ms.
- La primera portada no funde (no hay de dónde venir), y con **«reducir
  movimiento»** no hay fundido, solo el cambio.
- La copia no lleva `id` (serían dos elementos con el mismo), lleva
  `aria-hidden` (el lector leería dos portadas) y lleva en línea
  `animation: none` y el `rotate` que tuviera la original: con el disco de
  vinilo, la copia giraría desde cero y se vería saltar hacia atrás. En
  línea porque la regla del disco lleva un id y una clase no le gana.
- Si `decode()` falla (una URL rota), la copia se va igual: una portada
  rota no se arregla dejando la anterior encima para siempre.

**El fondo difuminado no necesitaba nada.** La hoja ya declaraba
`transition: background-image 420ms` en `.ytmpip-backdrop`, y Chrome sabe
fundir imágenes de fondo: se comprobó en vez de suponerlo, con
`getAnimations()` en plena transición (`background-image running`).

**Comprobado en Chrome** con el `pip.js` real (página temporal, borrada):
la copia con la carátula vieja, el desvanecido tras `decode()`, la copia
fuera al medio segundo, y ninguna copia al reasignar la misma URL.

**Las pruebas**: 7 en `pip-fundido.test.js`. jsdom no carga imágenes ni
tiene `decode()`; el código trata «sin decode» como «lista ya», que es lo
que deja probar el reparto de la copia.

**La mutación** (`tools/mutar/mutar-tanda-ab.js`): 12 mutantes, todos muertos,
**12 de 12 recuentos exactos**. NO MEDIDO: el fundido con carátulas reales
de YouTube Music (que tardan más en llegar que un SVG en línea).
