# Tres contextos, una verdad (la tanda V: el ecualizador, Preferencias y la memoria por canción)

Cuarta tanda de la auditoría. Tres fallos que no rompían nada a la vista:
una puerta sin vuelta que solo miraba el elemento, y dos copias de lo
guardado que no se enteraban de lo que escribían los demás.

**1. El ecualizador no preguntaba al sitio.** Cruzar la puerta de
`createMediaElementSource` no tiene vuelta, y la única guarda era mirar si
el elemento trae `mediaKeys` en ese instante. En el modo vídeo de Spotify
hay un `<video>` real que se midió cifrado, pero nadie midió el ORDEN: si el
observer lo ve antes de que la página le ponga las claves, la puerta se
cruzaría con un elemento que minutos después sonaría en silencio hasta
recargar. Spotify ya declaraba `audioGrafo: false` justo por eso, y nadie lo
consultaba antes de esa puerta. Ahora lo consulta `puedeEcualizarse`, que es
el único dueño de la decisión: meterlo en `content-script.js` habría sido
una segunda copia de la regla, justo lo que el comentario de
`sincronizarEcualizador` prohíbe. Sin capacidades publicadas no se veta.

**2. Preferencias pisaba lo cambiado desde la ventana.** La página leía
storage una vez al abrir y su `save` escribe todos los campos en cada
cambio. Con Preferencias abierta, el ✨, el 🌌, el interruptor del
ecualizador, o el ajuste que la memoria por canción pone al empezar otra
canción, se deshacían al tocar cualquier otra cosa de la página. Ahora un
cambio de fuera la repinta con `load`, con dos filtros:
- Solo las claves que SE APLICAN, con la clasificación de `settings.js`
  expuesta como `Settings.seAplica` (la lista que vigila el censo de la
  tanda S). Sin él, `lastKnownState` repintaría la página debajo del ratón
  cada segundo con música.
- No el eco de lo que la propia página acaba de escribir (Chrome avisa
  también de las escrituras propias): eco es que todas las claves cambiadas
  traen justo el valor escrito.

**Trampa que casi cuela**: la primera idea era suscribirse a `Settings`,
que ya vigila storage con ese filtro. No habría funcionado nunca:
Preferencias no carga `messages.js`, así que `Settings.load` sale sin leer
nada (no hay `isContextValid`) y jamás avisa. Por eso la página escucha
`storage.onChanged` ella misma y solo toma prestada la clasificación.

**3. La memoria por canción se pisaba entre pestañas.** Se cargaba una vez
por pestaña y `persistir` escribe el mapa entero: con YouTube Music y
YouTube abiertos, fijar una canción en una pestaña borraba lo que se había
fijado en la otra. Ahora cada escritura de esa clave, venga de donde venga,
sustituye la copia de la pestaña, con el mismo saneado que la carga. Queda
un hueco, dicho claro: dos pestañas fijando en el mismo instante se quedan
con la última escritura. Y se deja a propósito que fijar en una pestaña
cambie cómo suena la otra: el ecualizador es uno para toda la extensión, y
la memoria por canción escribe ahí por diseño.

**Las pruebas**: 3 nuevas en `audio-grafo.test.js`, 7 en
`opciones-en-vivo.test.js` (banco nuevo con un storage que avisa de cada
escritura, propia o ajena, como Chrome) y 4 en
`ecualizador-por-cancion.test.js`, más los archivos que tocan lo cambiado:
todo verde.

**La mutación** (`tools/mutar/mutar-tanda-v.js`): 9 mutantes, todos muertos,
**9 de 9 recuentos exactos**. Dos mutantes se dejaron fuera a sabiendas, y
así consta en la cabecera del script: vetar sin capacidades publicadas
tumbaría casi todo `audio-grafo.test.js` (monta sin adaptador) y no sé
predecir el número exacto, y cambiar `!== false` por `=== true` es
equivalente con capacidades booleanas. Un hallazgo del propio proceso: el
filtro `visibles.length === 0` de Preferencias es redundante con `esEco`
(sobre una lista vacía, `every` da true), así que el mutante que lo quitaba
habría sobrevivido; se mutó el filtro de claves en su lugar.

NO MEDIDO en vivo: el orden real entre el `<video>` del modo vídeo de
Spotify y sus `mediaKeys` (la guarda nueva no depende de él, que es la
idea), y Preferencias abierta junto a la ventana en Chrome de verdad.
