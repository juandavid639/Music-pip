# Saltos y volumen en Spotify (la tanda E: escribir donde solo se leía)

Hasta esta tanda, en el modo audio de Spotify la ventana era de solo
lectura para el tiempo y el volumen: sin `<video>` en el DOM no había
`currentTime` ni `volume` que escribir, y la barra, los ±10 s y el
deslizador se escondían o quedaban muertos. La medición del 16-09-2026
(`tools/diagnostico/diagnostico-seek-volumen.js`, pegado por el usuario en su
pestaña real) cambió el mapa: **los deslizadores de la propia página
aceptan la escritura sintética**. Escribiendo el `value` por el setter
del prototipo (`HTMLInputElement.prototype.value`, el truco que React no
puede interceptar por instancia) y despachando `input` y `change`
burbujeando, el salto de +5 s **se oyó** y el texto de posición lo
siguió; el volumen subió de forma audible y volvió al restaurarlo.

Lo medido que manda sobre el código:

- **El censo son CUATRO ranges**, y dos son señuelos: los tiradores de
  ancho de los paneles (`LayoutResizer__resize-bar`, min=72 max=420 y
  min=280 max=362) son `input[type=range]` de verdad y van antes y
  después de los buenos en orden de documento. Todo selector de esta
  tanda ancla por `data-testid` (`playback-progressbar`, `volume-bar`);
  uno genérico movería un panel creyendo mover la canción. Los fixtures
  traen los cuatro y las pruebas cuentan el censo como premisa.
- **La barra de progreso habla en MILISEGUNDOS** (max=161983 para la
  canción de 2:41) y va cuantizada a `step=5000`; el contrato habla en
  segundos, así que la conversión ×1000 vive en el adaptador de Spotify
  y en ningún otro sitio.
- **El volumen es 0..1 con `step=0.1`**: la página cuantiza a décimas.
  Se escribe el valor pedido tal cual y Spotify asienta el suyo (0.85 →
  0.9); no imitamos la cuantización, la leemos de vuelta.

**Los métodos del contrato son TRES, no los dos aprobados** — la
confesión de diseño de esta tanda. `seekPageTo(segundos)` y
`setPageVolume(0..1)` eran el plan; `getPageVolume()` apareció al
escribir el lector de metadatos: el deslizador de la ventana pinta
`state.volume`, y sin medio ese número se inventaba en 1 — el mando
marcaría 100 % con la página al 40 % y saltaría de vuelta tras cada
arrastre. Sin lector, los dos escritores producían una ventana mentirosa.
Los tres son del adaptador de Spotify; YTM y YouTube contestan
`false`/`null` (su escritura va por el `<video>`; la vía de página no
está medida allí y ofrecerla sería un embuste).

Las decisiones con su porqué:

- **La sonda es el escritor llamado sin número**: `seekPageTo()` a secas
  contesta «¿hay dónde escribir?» sin tocar nada. Es la pregunta que la
  ventana hace antes de destapar cada mando, en vivo y por mando (los
  dos ranges son elementos distintos y ninguno está garantizado), con el
  cortocircuito de siempre: capacidad declarada `true` no mira ningún
  DOM.
- **El controlador enruta medio primero, página después**: la conducta
  de YTM/YouTube queda byte a byte; la vía nueva solo se pisa sin medio.
  La regla «subir volumen des-silencia» NO se replica en la vía de
  página: el botón de mute de Spotify no está medido y el deslizador
  real tampoco la aplica por nosotros.
- **En la ventana ya no caen los cinco mandos juntos**: silencio y
  velocidad siguen cayendo con el medio (no tienen segunda vía);
  adelantar/retroceder caen con la sonda de saltos y el volumen con la
  suya. La barra se habilita por la misma sonda en cada pintado: si
  Spotify quita el range, vuelve a solo lectura en el mismo latido.
  Cuatro pruebas viejas codificaban la conducta anterior («los cinco
  escondidos», «la barra no se arrastra», volumen inventado en 1) y se
  actualizaron con su historia escrita en el comentario.
- **En el adaptador NO hay cotas numéricas a propósito**: la cota de
  pista ([0, duración]) y la de volumen ([0, 1]) son del controlador, y
  el recorte final a [min, max] lo hace el propio range por spec
  (sanitización de `value`, comprobada también en jsdom: 999999999 →
  «161983»). Una tercera copia de la misma regla sería un mutante
  inmortal: código que ninguna prueba puede ver fallar.

**La cuantización, confesada**: la página puede asentar el salto en el
múltiplo de 5 s más cercano y el volumen en décimas. No es pérdida
nuestra sino resolución de Spotify, y el ciclo es honesto: se escribe
0.85, la página asienta 0.9, `getPageVolume()` publica 0.9 y el mando
pinta 90 %.

**El veredicto mentiroso del diagnóstico, arreglado**: en la pasada real
el guion imprimió «la página lo REVIRTIÓ» mientras el volumen SE OYÓ
subir. Era la cuantización en el borde del umbral: se escribió 0.85, la
página asentó 0.9 y `|0.9 − 0.85| = 0.05` fallaba el `< max*0.05` justo
en el límite. El guion compara ahora contra el objetivo cuantizado al
`step` del range, que es lo máximo que la página puede asentar.

**El riesgo residual, confesado**: la medición fue desde la consola de
la pestaña (mundo de la página); la extensión escribe desde el mundo
aislado del content script. El `value` y los eventos viajan por el DOM
compartido y el listener delegado de React debería recibirlos igual,
pero *debería* no es *medido*: el primer arrastre real de la barra sobre
Spotify es esa medición. Si no mueve la música, este README se corrige.

**Las mutaciones, con una confesión.** Ocho mutantes, ocho muertos, un
recuento fallado a la primera:

1. El ancla del testid cambiada por un selector genérico de range (caería
   en el señuelo): predije 6 y la primera pasada dio **5**. La prueba de
   los eventos usaba `deepStrictEqual` sobre nodos del DOM, y dos nodos
   jsdom distintos comparan «iguales» en profundidad (sin propiedades
   propias enumerables): un evento salido del SEÑUELO pasaba por bueno.
   Arreglada la aserción a identidad estricta, la repetición con el
   mutante puesto dio los 6 prometidos. La mutación hizo su trabajo dos
   veces: mató al mutante y destapó una aserción floja.
2. Sin el ×1000 (segundos donde van milisegundos): 4, clavado.
3. La sonda que escribe (guard borrado): 1, clavado.
4. Sin el despacho de `input` (la mitad del truco que React escucha): 1,
   clavado.
5. El controlador olvida la ruta de página en `SET_VOLUME`: 1, clavado.
6. `getPageVolume()` siempre `null`: 2, clavado (la batería nueva y el
   estado completo de la batería de Spotify).
7. `aplicarCapacidades` vuelve a apagar los cinco en bloque: 3, clavado.
8. El `disabled` de la barra ignora la sonda: 2, clavado.

Restaurado todo: 10/10 la batería nueva y **796/796** la suite.
