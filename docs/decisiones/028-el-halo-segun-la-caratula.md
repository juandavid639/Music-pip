# El halo según la carátula (la tanda M: el borde con el color de lo que suena)

Lo pedido: «el modo de color del halo según la carátula también». El
muestreo del color de la fuente ya existía entero para el espectro
(`color-fuente.js`, medido en vivo en su día); la tanda no inventa un
muestreo nuevo, convierte al halo en su **segundo cliente**.

**El saneador aprende «source».** `normalizarColorDeHalo` acepta ahora
`"accent"`, `"source"` o un hex. «source» estuvo en la lista de
rechazados a propósito (al nacer la clave, el halo no sabía resolverlo);
ese motivo ya no existe y la prueba de settings lo dice con esas
palabras. **«rgb» sigue siendo veneno**: es un modo válido del espectro
que en el halo dejaría la variable CSS valiendo la palabra «rgb».

**La puerta del muestreo tiene dos clientes.** `sincronizarColorFuente`
recibe ahora los settings enteros y calcula
`alguienQuiere = (espectro visible && spectrumColor "source") || (halo
encendido && haloColor "source")`. El deseo del halo se lee de los
SETTINGS y no de `els.halo.hidden` a propósito: en `applySettings` la
puerta corre ANTES que `sincronizarHalo`, o sea antes de que el `hidden`
diga la verdad nueva. Y no lleva `visible` porque el halo no necesita
medio, solo la portada.

**El halo no tiene bucle de fotogramas, y no se le pone uno.** El
suavizado del espectro (`colorDeLaFuente`) acerca el color un paso por
llamada y vive del rAF; con el halo fijo ese bucle no corre, y
arrancarlo solo para acercar un color sería un rAF eterno trabajando
para nadie. `pintarColorFuenteEnHalo` escribe el OBJETIVO tal cual en
`--ytmpip-halo-color` y el suavizado lo pone la hoja: `transition:
box-shadow 600ms ease` sobre `#ytmpip-halo`. Sin color muestreado
(portada en blanco y negro, o muestreo recién parado) la variable SE
QUITA y el CSS cae solo a `var(--ytmpip-accent)` — la misma promesa del
modo fuente del espectro, con el mismo mecanismo con el que «accent»
funciona desde la tanda K.

**El olvido limpia también el halo, y la limpieza vive donde toca.**
`pararMuestreoFuente` llama al pintor con el objetivo ya en null: sin
esa llamada, el borde se quedaría brillando con el color de la canción
que sonaba al apagar. El pintor se abstiene si el halo no sigue a la
fuente (un hex propio no se toca porque el ESPECTRO apague su muestreo).
La prueba que vigila esta limpieza la llama DIRECTO, como hace
`render()`: en el camino de `applySettings` el repintado posterior de
`sincronizarHalo` la enmascararía — está contado en la propia prueba.

**Preferencias: tres respuestas.** El desplegable del color del halo
gana «Del vídeo o la carátula» (reusa `opcion_color_fuente`: misma
pregunta, mismo sonido que en el espectro) con una pista propia nueva
(`pista_halo_fuente`, en ambos catálogos) que avisa de que una imagen
sin color claro vuelve al tema. La deducción del modo ya no es un charAt
de dos caminos: «accent» y «source» son modos con nombre y lo demás es
«custom»; guardar escribe la palabra tal cual. El cuentagotas queda
escondido en este modo, pero conserva su color: es «a qué volver».

Los doce mutantes, con las muertes comprometidas por escrito antes de
correr:

1. El saneador sin `|| "source"`: 5, clavado (settings + 3 del halo + la
   página de opciones — el camino entero desde storage).
2. La puerta sin la mitad del halo: 3, clavado (el segundo cliente + los
   dos olvidos).
3. La puerta con `=== "hidden"` (el deseo al revés): predije 4, **cayeron
   3 — confesión**: la prueba del olvido por `applySettings` pasa
   legítimamente porque `syncVideoMode` dispara un `render()` que vuelve
   a pasar por la puerta con la caché y limpia igual; lo verifiqué con un
   repro paso a paso antes de contarlo como cobertura fantasma.
4. El pintor sin la guarda de `haloSigueLaFuente`: 1, clavado (el hex
   propio arrancado por el apagado del espectro).
5. El pintor sin el `removeProperty`: 3, clavado.
6. `haloSigueLaFuente = false` en `sincronizarHalo`: 3, clavado.
7. `sincronizarHalo` sin la rama de «source»: 3, clavado.
8. `pararMuestreoFuente` sin su llamada al pintor: 1, clavado — y es
   exactamente la prueba de la limpieza directa, nacida de anunciar este
   inmortal ANTES de correr, como manda el ritual.
9. La hoja sin la `transition`: 1, clavado.
10. La página sin la línea que enseña la pista: 1, clavado.
11. Guardar siempre el hex del cuentagotas: 2, clavado (la prueba nueva
    y la vieja de «accent», que sigue haciendo su trabajo).
12. Cargar sin distinguir «source» de un hex: 1, clavado.

**Lo que jsdom no puede matar, confesado:** las llamadas al pintor
dentro de `muestrearFuente` y de la sonda de la portada (el color que
llega DURANTE la reproducción) son el camino del vídeo en vivo —
píxeles y `onload` de imágenes que jsdom no tiene. Es el mismo camino ya
validado en vivo para el espectro con `tools/diagnostico/diagnostico-color-video.js`
y `diagnostico-color-portada.js`; la ventana solo añade una variable CSS
en línea, el mecanismo ya validado del golpe del halo. La primera
canción con el modo puesto es la medición.

Restaurado todo (verificado byte a byte), **864/864** la suite (855 + 9:
2 del segundo cliente, 6 del halo, 1 de opciones) y el ZIP
reempaquetado. Para verlo: recargar la extensión, Preferencias → El halo
de luz → Su color → «Del vídeo o la carátula».
