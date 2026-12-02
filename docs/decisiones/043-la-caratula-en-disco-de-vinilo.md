# La carátula en disco de vinilo (la tanda AA)

Tercera mejora visual elegida (V5). Preferencia nueva `coverStyle`
(`square` de serie, `vinyl`): la carátula se vuelve un disco —círculo,
agujero en el centro, borde oscuro— que **gira mientras suena**. Casi todo
es CSS; `pip.js` solo pone dos clases en la raíz: `ytmpip-vinilo` (la
preferencia) y `ytmpip-sonando` (el estado, que no dice nada del disco y
sirve a cualquier otra cosa que quiera moverse solo con música).

Tres decisiones:
- **El giro es la propiedad `rotate` y no `transform`.** La portada ya
  late con los graves escalando por `transform` (tanda J); una animación
  de `transform: rotate()` pisaría ese `scale` y el disco dejaría de latir
  mientras gira. `rotate` se compone con `transform`: comprobado en la
  vista previa, `rotate` avanzando y `transform` escalando a la vez.
- **Una vuelta cada 8 s**, no a 33⅓ rpm (1,8 s): una portada girando como
  un disco de verdad marea, y lo que se busca es que se note que suena.
- **El agujero es una máscara** (transparente en el centro), no un
  círculo pintado encima: deja ver lo que hay detrás, que es lo que se ve
  a través del agujero de un disco.

Con «reducir movimiento» el disco no gira. En modo vídeo la carátula no
está y el escenario no se redondea. Y el anillo de la tanda Z recorta un
**círculo** en vez del cuadrado cuando la carátula es un disco: con el
cuadrado quedaba un hueco en las diagonales entre el disco y el arranque
de los rayos.

**Lo que enseñó mirarlo.** La primera prueba a ojo en la vista previa (con
las dos clases puestas a mano) enseñó un **cuadrado girando**, recortado
por el escenario en forma de hexágono. La regla de la ventana ampliada
(`#ytmpip-root.expanded .ytmpip-artwork`, radio de 10 px) tenía la misma
especificidad que la del disco y ganaba por ir después en la hoja. Las
reglas del disco llevan ahora `.ytmpip-stage` en medio, y una prueba
compara las dos especificidades.

**Las pruebas**: 7 en `pip-vinilo.test.js` (las clases de la raíz con la
ventana montada; la hoja leída como texto para las decisiones: `rotate` y
no `transform`, parado de serie y en marcha al sonar, la máscara, menos
movimiento y la especificidad), 1 en `pip-espectro.test.js` (el recorte
circular del anillo), 1 en `opciones-en-vivo.test.js` y el round-trip.

**La mutación** (`tools/mutar/mutar-tanda-aa.js`): 12 mutantes, todos muertos,
**12 de 12 recuentos exactos**. NO MEDIDO: el disco con una carátula real
y audio de verdad en la ventana flotante, y en la ventana compacta (la
vista previa se miró ampliada).
