# Autoajuste: la maquetación depende del tamaño real, no de la preferencia

La ventana la puede redimensionar el usuario en cualquier momento, así que decidir
la maquetación a partir de la preferencia de tamaño (`compact` / `expanded`) estaba
mal de raíz: arrastrar la esquina no cambiaba nada y el contenido acababa saliéndose.
Ahora un `ResizeObserver` mide el alto y el ancho **reales** y `applyDensity()`
traduce esa medida a tres niveles (`PIP_BREAKPOINTS` en `src/shared/constants.js`):

| Nivel    | Cuándo             | Qué desaparece                                     |
| -------- | ------------------ | -------------------------------------------------- |
| `tight`  | alto < 400 px      | álbum y fila de extras                             |
| `mini`   | alto < 310 px      | lo anterior + acciones secundarias y panel de letras |
| `narrow` | ancho < 290 px     | etiquetas de tiempo y texto de estado              |

El orden no es arbitrario: primero lo que repite información que ya está en pantalla
(el álbum), luego lo accesorio, y **nunca** portada/vídeo, título, barra de progreso
y transporte, que son la razón de ser de la ventana. Ancho y alto se deciden por
separado, para que una ventana estrecha pero alta no pierda los extras.

Con vídeo el orden se invierte: **manda la imagen**. En un videoclip el título es
información que el propio vídeo ya está dando, así que al escasear el alto lo que
cede es el texto (primero el álbum, luego el artista, y el título se queda en una
línea). Por debajo del nivel `mini` se pasa a **controles superpuestos**: el vídeo
ocupa la ventana entera y la barra y el transporte flotan encima sobre un degradado.
Repartir 300 px de alto entre texto y vídeo deja las dos cosas inservibles;
apilarlos deja el vídeo útil y los controles a mano.

Debajo de eso hay una regla más simple que resultó ser la importante: **lo que cede
sitio es siempre la imagen, nunca los controles**. Los dos fallos de maquetación que
ha habido eran el mismo error en dos sitios distintos — algo con altura rígida
empujando la fila de controles fuera de un `body` con `overflow: hidden`. En columna
era un `aspect-ratio` que hacía que el alto lo dictase el ancho; en la fila compacta,
una portada clavada a 56 px con el cuerpo en `flex: 0 0 auto`. Ambas piezas son ahora
elásticas (`flex: 1 1 0` + `min-height: 0`), así que no hay altura mínima por debajo
de la cual se corte nada.

La ventana solo se redimensiona **sola** una vez, al aparecer el primer vídeo. A
partir de ahí manda el tamaño que haya elegido el usuario y lo único que se adapta es
el contenido.

Es maquetación, y eso no lo cubren las pruebas unitarias. Lo que sí está aislado y
probado son las dos decisiones puras: `densityFor()` (umbrales, exclusividad de
`mini`/`tight`, límites exactos) y `layoutFor()` (que nunca se activen dos
maquetaciones a la vez, y que con vídeo no se caiga en la miniatura de 56 px). Que
nada se salga por abajo se comprobó rindiendo el CSS real a **520 tamaños** distintos
con y sin vídeo, de 110×220 a 620×560, verificando además con `elementFromPoint` que
el degradado superpuesto no le roba los clics a ningún botón (ver `tools/`).
