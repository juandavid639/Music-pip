# Cuatro temas (la tanda Y: «Automático» y la ventana teñida con el color de lo que suena)

Primera función nueva desde la 1.0.2, de la lista de mejoras visuales
que eligió el autor (V1). El tema de la ventana pasa de dos respuestas a
cuatro: **Oscuro**, **Claro**, **Automático** (el del sistema) y **Del vídeo
o la carátula**, que tiñe la ventana entera con el color de lo que suena.
La cuarta reutiliza la palabra `source` y el texto del catálogo que ya
usan el halo y el espectro para esta misma idea.

**Automático** pregunta al sistema con `prefers-color-scheme` al aplicar
las preferencias, y `openPip` deja escuchando el cambio en la propia
ventana (la consulta muere con ella, como sus temporizadores). No hay una
segunda puerta: el cambio del sistema vuelve a pasar por `applySettings`.

**La ventana teñida** es el TERCER cliente del muestreo del color, después
del espectro y del halo (tanda M), y no añade muestreo nuevo. Dos
decisiones la sostienen:

1. **Una sola variable de canales.** El fondo, el velo general y el velo de
   la cabecera repetían `15, 15, 15` a mano cada uno. Ahora salen de
   `--ytmpip-bg-rgb` (`rgba(var(--ytmpip-bg-rgb), 0.55)`, lo mismo en el
   tema claro), así que teñir la ventana es escribir DOS variables en línea
   sobre `<html>`: esos canales y el acento. Sin color, o con otro tema,
   se quitan y gana la hoja: la ausencia es el mecanismo, como en el halo.
   La prueba de accesibilidad aprendió a resolver `var()` como la cascada.
2. **El acento se elige por luminancia, no por luz.** El acento se usa como
   texto («Sin conexión» en la cabecera) y como fondo de la tinta blanca
   del botón grande, y la tanda N dejó escrito que el rojo pasa AA sin
   margen. Un color de carátula cualquiera no pasaría: con la misma luz
   HSL, un azul es tres veces más oscuro que un amarillo a ojos de WCAG.
   Así que se conserva el tono y se busca la luz que da **luminancia 0,28**
   (una bisección en `ColorFuente.temaDeLaFuente`), el hueco que dejan las
   dos reglas: por abajo, «Sin conexión» bajo el peor velo (unos 0,25); por
   arriba, la tinta blanca del botón (unos 0,30). El fondo es el tono casi
   negro (luz 0,07) y poco saturado, para que todas las cuentas del tema
   oscuro sigan valiendo.

**El baile del vídeo.** Con vídeo, el muestreo lee un fotograma cada 400 ms y
el tono baila unos grados (4 de media, medido en la tanda M). El halo lo
absorbe con una `transition`; el fondo no puede, porque una variable CSS
sin registrar no se anima, y un fondo que tiembla es peor que ningún tema.
`ColorFuente.cambiaElTema` solo repinta si el tono se mueve 12° o más (por
encima del baile, por debajo de una franja de voto de 15°), o si cambian
mucho la saturación o la luz.

**Comprobado a ojo** en la vista previa, escribiendo a mano las dos
variables: fondo, velos, barra de progreso, volumen, botón grande y halo
siguen al color. La primera captura enseñó el halo aún rojo: era su
`transition` de 600 ms a medio camino.

**Las pruebas**: 14 en `pip-tema.test.js` (`openPip` de verdad con las
preferencias sembradas y un `matchMedia` de mentira) y 2 en
`accesibilidad.test.js`. La central recorre los 24 tonos de la votación con
tres saturaciones y las dos luces extremas de `normalizarLuz` (144 colores)
y les hace las MISMAS cuentas que a los temas fijos: texto, tenue y acento
sobre el fondo, tinta del botón sobre el acento, y el estado y «Sin
conexión» bajo el peor velo, en reposo y en el escenario. Todos pasan.

**La mutación** (`tools/mutar/mutar-tanda-y.js`): 12 mutantes, todos muertos,
recuentos exactos contra una predicción **refijada por escrito** tras una
primera pasada que dejó dos lecciones:
- **OneDrive bloqueó `constants.js` justo al restaurarlo**, y el archivo
  se quedó mutado (`THEME_ACCENT_LUMINANCE` en 0,4) hasta devolverlo a mano.
  El arnés de esta tanda escribe ahora con reintentos. Los arneses viejos
  siguen sin ellos: es un riesgo conocido de trabajar dentro de OneDrive.
- **Un mutante sobrevivió con razón**: la prueba de reabrir cerraba con
  `pagehide`, que ya destiñe por otro camino, así que el olvido de
  `openPip` no lo vigilaba nadie. Ahora la prueba es la de la ventana que
  muere sin despedirse, que es el caso para el que existe. Y otro mutante
  mutó la llamada equivocada, porque su texto aparecía dos veces (el
  script lo avisó con «OJO» y lo pasé por alto): cayeron 3 en vez de 1.

NO MEDIDO en vivo: si `prefers-color-scheme` de la ventana flotante sigue
al sistema en Chrome de verdad, y el primer tinte con una carátula real.
