# El estado en el icono de la barra (la tanda AC)

Quinta y última mejora elegida (V8). Sobre el icono de la extensión, una
etiqueta corta: **▶** si suena, **❚❚** en pausa, o **los minutos que le
quedan al temporizador**, que mandan sobre lo demás porque son lo único que
caduca (redondeados hacia arriba, como en la ventana: «30′» con 29,5
minutos). Sin música, nada.

**La pinta el service worker**, porque es quien ya recibe el estado de la
pestaña recordada (tanda T), y la pinta con el MISMO estado que guarda: el
icono y el menú de respaldo no pueden contar dos cosas distintas, y una
pestaña que no es la recordada no toca el icono. Cerrar la pestaña lo
limpia. No pide permisos: `setBadgeText` viene con el icono.

**El color**: el acento cuando suena y gris en pausa. El rojo se toma de
`COLOR_SUGGESTED`, que ya es una de las seis copias del acento que vigila
la prueba de la tanda N; escribirlo a mano habría sido una séptima copia
fuera del censo.

**Se puede apagar** en Preferencias («Estado en el icono»), encendido de
serie: una etiqueta fija sobre un icono no le gusta a todo el mundo.
Cambiarla se ve al momento: el service worker escucha la clave y repinta
con el último estado guardado. La lee una vez por despertar y la mantiene
al día con ese mismo oyente, en vez de leer storage con cada estado.

**Las pruebas**: 6 en `service-worker.test.js` (el banco apunta lo que se
pinta en el icono; el color va un paso asíncrono detrás del texto y la
primera versión de una prueba miraba demasiado pronto), 1 en
`opciones-en-vivo.test.js` y el round-trip de las preferencias.

**La mutación** (`tools/mutar/mutar-tanda-ac.js`): 12 mutantes, todos muertos,
**12 de 12 recuentos exactos**. NO MEDIDO: cómo se ven ▶ y ❚❚ en la
etiqueta real de Chrome (el tamaño de los glifos depende del sistema).
