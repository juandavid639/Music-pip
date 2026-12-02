# El velo local de la cabecera (la decisión abierta, cerrada con la maqueta delante)

La decisión no se tomó discutiendo sino mirando: antes de tocar producción se
construyó una maqueta (`tools/comparacion-cabecera.html`, servida por el
servidor de vista previa de siempre) que **lee las variables del `pip.css`
real por `fetch`** —sin copias que se desincronicen—, compone el peor caso
exacto capa a capa (fondo del tema ← portada extrema a la opacidad del modo ←
parada débil del velo general) y pinta las tres cabeceras lado a lado —hoy,
velo local, tinta plena— con el contraste calculado debajo de cada celda.

**Lo que la maqueta enseñó que las cuentas a mano no habían dicho:**

- **El tema claro también fallaba.** El hallazgo original estaba documentado
  con números del tema oscuro; la maqueta mostró que con portada negra pura y
  la letra en grande el estado del tema claro quedaba en **3.97:1**. El
  problema era de los dos temas.
- **La tinta plena no arregla «Sin conexión».** La opción B dejaba el estado
  normal con nota alta (hasta 13.4:1) y tenía precedente en el propio CSS
  (los botones de la cabecera sobre el video ya usan `--ytmpip-text`), pero el
  estado desconectado usa la tinta de acento —no puede pasarse a tinta plena
  sin perder su señal de error— y se quedaba en **1.75:1** en el peor caso, en
  las ocho casillas. Y es justamente el estado que más necesita leerse.
- **La opción A ya existía sin nombre.** El modo superpuesto (video pequeño)
  tenía desde antes su propia banda de 42 px detrás de la cabecera (el
  `::before` de `.ytmpip-content`): el velo local no es un invento nuevo sino
  la misma respuesta que el proyecto ya se había dado para el video, ahora
  para el resto de modos. Por eso en el superpuesto el velo local **se apaga**
  (`display: none`): banda sobre banda no vela más, solo tapa más.

**Cómo está hecho.** Una variable por tema (`--ytmpip-velo-cabecera`: 0.78 en
oscuro, 0.85 en claro, que parte con menos contraste y pide más velo), pintada
por un `::before` de la cabecera con `z-index: -1` y `pointer-events: none`.
Tres decisiones con intención:

- **Sólido mientras hay texto, desvanecido solo en la cola.** El degradado
  mantiene el alfa entero hasta `calc(100% - 12px)` y muere en los 12 px que
  asoman por debajo de la cabecera (`bottom: -12px` — una prueba vigila que
  cola y desborde midan lo mismo). Así las cuentas del contraste valen con el
  alfa entero, y el pacto con «la letra en grande» se cumple: la portada se
  sigue viendo del título hacia abajo.
- **El relleno del contenido pasó a variables** (`--ytmpip-relleno-arriba/lado`)
  porque el velo las **resta** para llegar a los bordes de la ventana, y mini
  las redefine (5/8 px) en un solo sitio. Escrito como número suelto, cambiar
  el relleno dejaría una tira sin velo en el borde — la lección que ya había
  enseñado `--ytmpip-fondo`.
- **El atenuado lo hereda gratis.** Por vivir dentro de `.ytmpip-content`, el
  velo baja y vuelve con el mismo `opacity` que el texto que protege: nunca
  queda la banda sin texto ni el texto sin banda.

**Los números después** (los ocho peores casos, calculados por la prueba, no
prometidos): tema oscuro con portada blanca pura, estado **8.12:1** en reposo
y **7.59:1** con la letra en grande, «Sin conexión» **5.15:1** y **4.81:1**;
tema claro con portada negra pura, estado **6.46:1** y **6.31:1**, «Sin
conexión» **4.73:1** y **4.62:1**. Todo ≥ 4.5 (AA para el texto de 11 px).

**Para que conste, lo que no salió redondo.** La captura de la rejilla real
con el velo puesto nunca llegó: los espectros animados de los 29 marcos no
dejan reposar al renderizador y la foto expiraba una y otra vez. La
verificación se hizo leyendo los estilos computados de los 29 marcos (velo con
relleno 8/10 en modos normales, 5/8 en mini, apagado en todos los superpuestos)
más la maqueta, que para eso se construyó primero. Y las tres pruebas nuevas
pasaron a la primera con las nueve mutaciones cazadas — el detalle de los
recuentos está arriba, en la tanda del velo de la cabecera.
