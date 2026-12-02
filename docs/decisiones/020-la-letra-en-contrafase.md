# La letra en contrafase (la tanda F: el botón que «no hacía nada»)

El reporte, en palabras del usuario: «solo aparece la letra en nuestra
extensión si se pulsa el botón en Spotify; si nosotros la presionamos
desde nuestra extensión no pasa nada». Y la trampa del diagnóstico es
que la función *ya existía*: `OPEN_LYRICS` pulsaba el botón de letras
de la página desde la primera tanda de Spotify. Lo que no hacía nada no
era el comando: era la **contrafase**.

La ventana mandaba `OPEN_LYRICS` al abrir su panel **y también al
cerrarlo**. En YouTube Music eso era inofensivo (re-pulsar la pestaña ya
seleccionada no hace nada), pero el botón de letras de Spotify es un
**alternador**: el comando del cierre cerraba la vista de la página. A
la siguiente apertura la vista amanecía cerrada, el comando la abría, el
siguiente cierre la volvía a cerrar... panel y página vivían
permanentemente al revés, y como el usuario miraba la ventana (donde el
panel sí alternaba), lo único visible era que la letra nunca llegaba:
«el botón no hace nada».

El arreglo son dos guardas, cada una con su porqué:

- **La ventana solo manda `OPEN_LYRICS` al ABRIR** (`pip.js`). Cerrar
  nuestro panel ya no toca la página a propósito: no se le cierra al
  usuario lo que él dejó abierto en su pestaña. Es una decisión, no una
  omisión — la alternativa (mandar un «cerrar» simétrico) haría de
  nuestra ventana la dueña de la vista de la página, y la página es del
  usuario.
- **El controlador no pulsa el alternador a ciegas**
  (`player-controller.js`): `openLyrics()` consulta
  `LyricsReader.isPanelOpen()` y con la vista ya abierta se abstiene. Es
  la misma regla del clic ciego de play/pause: un alternador solo se
  pulsa sabiendo que el estado actual es el contrario del pedido. La
  guarda es un `&&`, no una dependencia: en contextos sin lector de
  letras el clic sale igual.

Las dos guardas se solapan adrede (defensa en profundidad): con la
vista abierta, aunque un comando de cierre se escapara, el controlador
se abstendría. La mutación lo confirmó tal cual se predijo: al mutante
que manda `OPEN_LYRICS` también al cerrar solo lo mata la prueba con la
vista *cerrada*, porque con la vista abierta la guarda del controlador
lo enmascara.

**Lo no medido, confesado**: `isPanelOpen()` sobre Spotify sí está
medido en vivo (el `aria-pressed` del botón), pero el **clic sintético**
sobre ese botón concreto desde el mundo aislado del content script no
se ha visto ejecutar todavía — la vista siempre se abrió a mano en las
mediciones. Es el mismo riesgo residual (y la misma física: un `click()`
sobre el DOM compartido) que el arrastre de la tanda E. El primer pulso
real del botón 🎤 sobre Spotify es esa medición; si no abre la vista,
este README se corrige.

## Las bandas del modo escenario, medidas en vez de fijas

El otro síntoma del reporte («se ve un poco desordenada»): en la letra
en grande, las líneas asomaban entre la barra de tiempo y el transporte
y la atribución de la licencia quedaba en medio de los botones. Los
86/148 px fijos del CSS eran la pila de mandos medida a 380 px de
ancho, y ahí son verdad; pero la fila de extras hace `flex-wrap`, y la
medición en la vista previa enseñó que al partirse en dos líneas (a
~300 px de ancho) la pila de abajo pasa de 131 a **165 px** — más que
la banda reservada, y todo lo anclado a la banda quedaba corto. El
punto de quiebre además depende de **qué botones estén visibles** (en
Spotify `sinMedio` esconde silencio y velocidad, así que la fila se
parte más tarde que en YTM): ningún número escrito a mano vale para
todos los sitios a la vez.

La regla pasó a ser una sola: **la banda mide lo que miden los
mandos**. `ajustarBandasDeMandos()` (llamado al final de
`applyDensity`, después de poner las clases de densidad, porque de
ellas depende qué filas hay) mide con `getBoundingClientRect` la pila
de arriba (cabecera + título) y la de abajo (barra, transporte, extras,
acciones), le suma la franja de la atribución **leída del propio CSS**
(`--ytmpip-atribucion`, no repetida en JS) y escribe
`--ytmpip-mandos-arriba/abajo` en línea. Es el mismo patrón de
`--ytmpip-spectrum-height` y `--ytmpip-played`: pip.js escribe, el CSS
consume. No hay bucle medida-escritura-medida porque la variable solo
mueve el relleno del panel, los degradados y el ancla de la atribución
— nada que cambie la altura de las filas medidas.

Las abstenciones, que son la mitad del diseño:

- **Sin medida no se escribe**: con las filas midiendo 0 (documento aún
  sin maquetar) o sin `--ytmpip-atribucion` legible (la hoja no cargó),
  no se inventa nada y mandan los valores del CSS, que se quedan como
  reserva honesta — mejor un número aproximado que uno fabricado con
  ceros.
- **Al salir del escenario las variables escritas se limpian** con
  `removeProperty`, para que el CSS recupere el mando y una banda vieja
  no se quede pegada a la vuelta.

La aritmética se validó **en vivo en la vista previa** ejecutando el
algoritmo exacto sobre cinco tamaños (380×560, 340×560, 300×560 —el
caso roto del pantallazo—, y los dos minis): en todos, la atribución
quedó exactamente sobre la primera fila de mandos (holgura 0) y la
letra dejó de asomar. Y una confesión de herramienta: la vista previa
(`src/options/vista-previa.html`) **no ejecuta pip.js**, así que allí solo se
ve la reserva del CSS; las bandas medidas solo actúan en la ventana
real.

Sobre jsdom, dos hechos que las pruebas explotan: no maqueta (todo mide
0, perfecto para probar la abstención) pero **sí resuelve variables CSS
en línea** vía `getComputedStyle` (verificado antes de apostar la
prueba a ello), así que la lectura de `--ytmpip-atribucion` se prueba
de verdad y las cajas se suplantan con los números medidos en la vista
previa: lo que se vigila es la aritmética y las abstenciones, no el
motor de layout, que ahí no existe.

**Las mutaciones: siete mutantes, siete muertos, recuentos exactos y
sin confesiones.**

1. `OPEN_LYRICS` también al cerrar (la contrafase resucitada): 1,
   clavado — y la prueba superviviente fue la predicha (ver la
   defensa en profundidad de arriba).
2. La guarda del controlador borrada (pulsar siempre): 3, clavado.
3. El `&&` de tolerancia borrado (`LyricsReader` obligatorio): 1,
   clavado (TypeError donde el lector no está cargado).
4. `applyDensity` olvida llamar a `ajustarBandasDeMandos`: 2, clavado.
5. Sin el `+ atribución` en la banda de abajo: 2, clavado.
6. Sin la limpieza al salir del escenario: 1, clavado.
7. Sin la guarda `Number.isFinite` (escribiría «NaNpx»): 1, clavado.

Restaurado todo: 10/10 la batería nueva (`letras-en-fase.test.js`) y
**806/806** la suite.
