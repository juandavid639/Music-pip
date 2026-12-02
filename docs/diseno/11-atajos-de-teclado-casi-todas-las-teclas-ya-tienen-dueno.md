# Atajos de teclado: casi todas las teclas ya tienen dueño

La parte fácil de un atajo es decidir qué hace la tecla. La difícil es acordarse
de que la tecla **ya era de alguien**, y que quitársela rompe algo que funcionaba.

En la ventana flotante hay campos donde se escribe, un deslizador de volumen, una
barra de progreso arrastrable y una docena de botones. El navegador ya reparte las
teclas entre ellos, y ese reparto no es un detalle de accesibilidad: es la única
forma que tiene de usarse la ventana sin ratón. La lista de dueños previos:

| Quién tiene el foco | Teclas que son suyas |
| --- | --- |
| Un `<button>` (o cualquier cosa con `role="button"`) | La barra espaciadora, que lo pulsa |
| Un `<input type="range">` | Las cuatro flechas, que lo mueven |
| Un `<select>` | Las cuatro flechas, que cambian de opción |
| Un campo de texto o un `contenteditable` | **Todas** las letras, porque se está escribiendo |
| El navegador o el sistema | Cualquier combinación con Ctrl, Alt o Cmd |

`atajoPara(pulsacion, foco)` es una función pura que devuelve el nombre de la
acción o `null`, y todas esas reglas son cláusulas suyas. Está separada del
manejador porque una regla que sólo se puede probar despachando un `KeyboardEvent`
de verdad en una ventana de verdad acaba sin probarse. Y cada regla que **quita**
una tecla tiene al lado una prueba que demuestra que se la **devuelve** en cuanto
el foco cambia: si no, la próxima persona que lea el código no sabrá si la
exclusión era intencionada o un accidente que nadie notó.

Dos detalles que no se ven a simple vista:

- **Las líneas de la letra son botones sin ser `<button>`.** Son
  `<div role="button" tabindex="0">`, porque hacen falta como cajas de texto que se
  pueden pulsar para saltar a ese verso. Una comprobación por etiqueta las habría
  dejado fuera: al enfocar un verso, el espacio habría pausado la música en vez de
  saltar a él. La comprobación mira el rol, no la etiqueta.
- **La lista de tipos de `<input>` está escrita al revés a propósito.**
  `TIPOS_QUE_NO_ESCRIBEN` enumera los que **no** son campos de texto (`button`,
  `checkbox`, `color`, `file`, `hidden`, `image`, `radio`, `range`, `reset`,
  `submit`) y todo lo demás cuenta como escritura. La lista contraria —enumerar los
  que sí son texto— crece con cada versión de HTML, y olvidarse de uno significa
  comerse lo que el usuario está escribiendo. Olvidarse de uno en esta lista sólo
  significa que un atajo no funciona en un sitio raro. Los dos errores no cuestan
  lo mismo.

Mantener pulsada una tecla merece regla propia. `event.repeat` llega decenas de
veces por segundo: mantener la flecha arriba para subir el volumen es razonable, y
mantener la `N` para saltar treinta canciones no lo es. `ADMITEN_REPETICION`
contiene sólo lo que se puede deshacer moviéndose en la dirección contraria
—adelantar, retroceder, subir y bajar el volumen—; pausar, silenciar y cambiar de
canción se ignoran mientras la tecla siga hundida.

El volumen se movió a `mandarVolumen(porcentaje)`, que acota a `[0, 100]`, mueve el
deslizador y manda la orden. El arrastre del deslizador y las flechas entran por
esa misma puerta, porque **una regla duplicada en dos archivos no es una regla, son
dos**: si el acotado sólo viviera en el manejador del arrastre, subir el volumen con
la flecha desde el 98 % pediría un 103 %. Lo que **no** hace falta es el guardián
`changingVolume`: esa bandera significa "el dedo del usuario está sobre el
deslizador", y `setVolume` en `player-controller.js` es síncrono (`media.volume = …`),
así que no hay carrera que ganar.

**Dos errores míos, por si sirven.** El primero: `wireEvents` cableaba el teclado
sobre `pipWindow.document`, que es lo correcto en producción y `null` en el banco
de pruebas, donde la interfaz se monta en un `createHTMLDocument` aparte. La prueba
que comparaba "la tecla manda lo mismo que el botón" falló, y la tentación era
tocar la prueba. Se cambió el código a `els.root.ownerDocument`, que es cierto en
los dos sitios y además es la pregunta correcta: *dónde vive esta interfaz*, no
*qué ventana hay abierta*. El segundo, peor: para arreglarlo añadí al banco una
segunda puerta, `cablearTodo`, junto a la que ya había, `montar`. Llamar a las dos
—que es exactamente lo que iba a pasar— habría registrado `wireSeekBar` dos veces,
y un solo arrastre habría mandado dos `SEEK_TO`. La solución fue quitar la puerta
nueva y que `montar` llame a `wireEvents`: al banco se entra por un sitio.
