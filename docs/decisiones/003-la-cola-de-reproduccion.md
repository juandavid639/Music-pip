# La cola de reproducción (y los selectores que aún son conjeturas)

La ventana flotante ganó un botón «Siguientes» que enseña las próximas cinco
canciones de la cola de YouTube Music: título y artista, en el orden en que van a
sonar. Los datos salen del mismo latido de estado que todo lo demás: el lector
(`readUpNext` en `metadata-reader.js`) busca en el DOM los elementos
`ytmusic-player-queue-item`, localiza el que lleva la marca `selected` (la canción
que suena) y se queda con las cinco siguientes.

**Las decisiones, y por qué:**

1. **Corta el lector, no la interfaz.** `QUEUE_MAX_ITEMS = 5` vive en
   `constants.js` y el corte se hace en el lector, antes de que el estado viaje al
   service worker. La cola real puede traer cientos de elementos; recorrerlos y
   enviarlos todos en cada actualización para que la ventana enseñe cinco sería
   pagar el trabajo grande para usar el resultado pequeño.

2. **El corte va ANTES que el filtro de filas vacías, a propósito.** Una fila sin
   título (un separador, o una fila a medio pintar por el scroll virtual) consume
   su hueco: quedan cuatro y la sexta no sube a ocupar el quinto puesto. Cortar
   después sería recorrer la cola entera buscando cinco títulos válidos, y es
   exactamente el recorrido que el punto anterior quería evitar. Hay una prueba
   cuyo único trabajo es que este orden no cambie en silencio.

3. **Sin la marca `selected` no se adivina: lista vacía.** Es la misma política
   que repetir y aleatorio: preferimos no enseñar cola a enseñar una inventada,
   porque sin la marca no hay forma de distinguir lo que viene de lo que ya sonó.

4. **Los selectores de la cola son conjeturas, y está escrito en el código.** Se
   escribieron sin HTML real de la página delante, que es el mismo pecado que
   costó el bug de las letras («no disponible» siempre, sin un solo error en
   consola). Esta vez la deuda quedó declarada: el adaptador lleva un aviso, y
   `tools/diagnostico/diagnostico-cola.js` existe para pegarlo en la consola de la página real
   y responder cuatro preguntas: si hay elementos de cola en el DOM (y si existen
   sin abrir el panel lateral), si alguno lleva `selected`, si el título y el
   artista están donde se buscan, y cuántos hay en total (por si la lista está
   virtualizada y «las siguientes» ni siquiera están todas en el DOM).

5. **Un solo hueco elástico: letra y cola no conviven.** Los dos paneles comparten
   el mismo espacio flexible de la ventana; abiertos a la vez, ninguno diría nada.
   Abrir uno cierra el otro, en ambos sentidos. Y la mitad delicada: cuando la
   cola desplaza a la letra, se anota como decisión del usuario, porque si no el
   modo karaoke —que abre el panel de letra por su cuenta en cada estado con letra
   disponible— la reabriría encima de la cola y el clic en «Siguientes» duraría
   exactamente un estado. El render, además, comprueba explícitamente que la cola
   no esté abierta antes de auto-abrir la letra.

6. **La firma del estado lleva los títulos, no el tamaño.** La deduplicación de
   envíos compara títulos concatenados: al pasar a la siguiente canción, la cola
   rota manteniendo el tamaño (sale una, entra otra), y una firma que solo contara
   elementos dormiría la actualización.

**El error honesto de esta tanda:** las primeras cuatro pruebas del lector
fallaron con un mensaje desconcertante: «Values have same structure but are not
reference-equal», comparando dos arrays idénticos a la vista. La causa no estaba
en el lector sino en el arnés: los arrays del lector nacen en la ventana de jsdom,
y `deepStrictEqual` distingue el `Array` de un *realm* del `Array` de otro (mismo
contenido, prototipos distintos). El arreglo fue de las pruebas, no del código:
`Array.from` para «nacionalizar» los arrays al realm de la prueba antes de
compararlos. El resto de suites no había pisado esta mina porque comparan valores
sueltos, no estructuras que cruzan la frontera.

**Pruebas: 12 nuevas, 12 de 12** (y después, por primera vez en varias tandas, la
suite completa: 645 de 645 — lo que eso destapó tiene su propia sección más
abajo). Seis del lector
(`cola.test.js`, con el fixture `cola.html`: la canción sonando en medio, una
anterior y seis por venir —una más que el máximo, para que el corte tenga algo que
cortar—) y seis de la ventana (`pip-cola.test.js`: pintado, mensaje de vacío,
botón con `aria-expanded`, exclusión mutua en los dos sentidos y el karaoke
respetando la cola abierta, con su control: sin cola abierta, ese mismo estado SÍ
abre la letra).

**Mutación dirigida: 7 de 7 muertas.** Empezar el corte EN `selected` en vez de
después (la que suena se cuela) → 4 en rojo; quitar la guarda de `selected`
ausente → 1; quitar el corte a `QUEUE_MAX_ITEMS` → 3; quitar el filtro de filas
sin título → 1; abrir la letra sin cerrar la cola → 1; abrir la cola sin cerrar la
letra → 1; el karaoke ignorando la cola abierta → 1. Archivos restaurados y
verificados volviendo a correr las 12 en verde.

**Lo que ninguna prueba de este proyecto puede verificar:** que los selectores de
la cola existan en la página real, que la marca se llame `selected` de verdad, y
que la cola esté en el DOM sin abrir el panel lateral del reproductor. El fixture
es la estructura que el adaptador ESPERA, no una copiada de Google. Eso se
comprueba en un Chrome real con `tools/diagnostico/diagnostico-cola.js`; queda anotado en la
validación manual pendiente.
