# La piel del segundo rediseño (la tanda P: Preferencias a la manera de la maqueta)

La petición, con tres pantallazos de una maqueta generada en Google AI
Studio: «edita el html de edición de la pagina principal de la aplicación
por algo muy parecido a lo siguiente. Me gustan las barras que usan en el
ejemplo». Y el alcance aprobado: «dale, incluye la matriz y la vista
previa incrustada también». La maqueta era React 19 con Tailwind; lo que
se tomó de ella es el **lenguaje visual** —píldoras en vez de
desplegables, deslizadores con su valor vivo y sus marcas, cabecera
pegajosa con logo y ancla por sección— reescrito en el CSS de la casa,
sin ninguna dependencia nueva.

**La decisión que sostiene la tanda: los `<select>` no se van, se
esconden.** Cada grupo de píldoras declara en `data-para` el id de su
select; los botones escriben el `value`, repintan la piel y disparan el
`change` de siempre. Las píldoras **no guardan, empujan**: `save()` y
`load()` siguen hablando solo con los selects, así que ni una prueba
vieja de guardado tuvo que cambiar de mecánica (dos sí de ancla: rascaban
`<select id="...">` con el `>` pegado y ahora el select lleva
`class="ytmpip-select-real"`). El estado visible es `aria-pressed`, no
una clase: lo que se ve y lo que oye un lector de pantalla son el mismo
atributo. Un censo al arrancar compara píldoras contra opciones —mismos
valores, mismo orden— y protesta por consola: una píldora de menos sería
una respuesta que existe pero no se puede elegir, sin ningún error.

**Los deslizadores de la maqueta.** Los cinco numéricos
(atenuado, salto, barras, caída, alto del espectro) son ahora
`input[type=range]` con el valor vivo al lado, el carril lleno hasta el
valor (`--lleno`, el patrón de `--ytmpip-played`) y tres marcas debajo:
mínimo, «valor · recomendado» y máximo. Las marcas se escriben desde el
propio input y desde `DEFAULT_SETTINGS` —en el HTML serían una copia
silenciosa— y la de en medio solo existe si hay valor de fábrica propio
estrictamente entre los extremos: el atenuado nace en 0 (ya es el
extremo) y el número de barras no tiene valor propio (la clave de serie
es la conjunta `spectrumBars`).

**La vista previa incrustada es la ventana de verdad.** El marco de la
rejilla de `tools/` se mudó a `src/options/vista-previa.html` (+ su
`.js`, porque la CSP de Manifest V3 ignora los `<script>` en línea) y
ahora **viaja en el paquete**: carga el `pip.html` y el `pip.css` reales
con una canción de mentira, y los dos botones lo ponen a los dos tamaños
de apertura leyendo `PIP_DIMENSIONS` — las mismas medidas que usa
`openPip`. La rejilla de desarrollo apunta al marco en su sitio nuevo.

**La matriz de sitios** dice lo medido, no lo deseado: siete funciones ×
tres sitios, con la leyenda de por qué falta lo que falta (el vídeo de
Spotify va cifrado, su sonido no pasa por la página, YouTube no tiene
panel de letra). Las columnas reusan `.ytmpip-sitio` a propósito: la
prueba que coteja los chips contra los `nombre` de los adaptadores vigila
también las cabeceras de la tabla.

**El catálogo**: `opciones_lema` murió (su segunda mitad es ahora el chip
«Los cambios se guardan solos») y nacieron 10 claves en ambos idiomas
(`opciones_sublema`, `cambios_se_guardan`, `marca_recomendado`, las
cuatro de la matriz y las dos de la vista previa).

**Las pruebas** (12 nuevas en `opciones-ecualizador.test.js`, sección 9):
el censo píldoras/opciones con sabotaje que verifica la denuncia; una
encendida por grupo y **el HTML estático ya la trae** (comparado contra
el DOM sin ejecutar nada: el instante antes de que arranque options.js);
pulsar guarda exactamente una vez y repetir sobre la encendida no
escribe; lo guardado enciende su píldora; las píldoras de presets copian
su nombre de la opción; mover una banda enciende «A mi gusto» **sin
soltar**; el carril 0 %/100 % en los extremos; las marcas leídas de
constants; la matriz fijada celda a celda; cada ancla de la cabecera
lleva a una tarjeta; y la vista previa existe en `src/`, nace pequeña de
verdad y alterna.

**La mutación**: 12 mutantes, todos muertos, recuentos comprometidos
antes de correr — 2/3/1/1/4/1/1/1/1/1/1/1, con una confesión y un
superviviente cazado. La confesión (M2, el censo con `===`): predije 2 y
cayeron 3, porque el aviso del censo cita las listas de valores y una de
ellas contiene «nocturno» — lo mató el recuento exacto de una prueba
vieja del preset sin nombre. El superviviente (M7, quitar el repintado
del listener de banda): la primera versión de la prueba soltaba el ratón,
y `save()` repinta la piel por su propio camino enmascarando justo la
llamada vigilada; endurecida a mirar **en mitad del arrastre** (rojo con
el mutante, verde al restaurar).

**885/885** la suite (873 + 12) y el ZIP reempaquetado con los dos
archivos nuevos del marco. Para verlo: recargar la extensión y abrir
Preferencias.
