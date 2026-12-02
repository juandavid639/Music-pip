# Hablar el idioma del navegador (la localización)

La extensión nació hablando español y así se queda por dentro: el español es el
`default_locale` y el inglés es la traducción, no al revés. Los catálogos viven
en `_locales/es/messages.json` y `_locales/en/messages.json` (178 claves cada
uno) y el navegador elige el idioma solo — no hay selector propio porque Chrome
ya tiene uno y duplicarlo sería mantener dos respuestas a la misma pregunta.

El módulo `src/shared/textos.js` es la única puerta hacia `chrome.i18n`, con dos
caminos para dos clases de texto:

- **`t(clave, sustituciones)`** para lo que JavaScript escribe en caliente
  («Pausar»/«Reproducir», «Adelantar 10 segundos»). Si nadie contesta, devuelve
  la **clave pelada**, no un texto vacío: una clave a la vista es un fallo que se
  ve y se arregla; un `""` es un botón mudo que nadie reporta.
- **`aplicar(doc)`** para lo que ya está escrito en el HTML, marcado con
  `data-t` (contenido), `data-t-title`, `data-t-aria` y `data-t-alt`. El español
  **se queda escrito dentro del HTML a propósito**, con el mismo criterio que los
  emoji detrás de los SVG: es lo que se ve si esto no llega a correr. Y como toda
  redundancia se desincroniza en silencio, una prueba recorre los tres HTML y
  exige que cada texto inline y su entrada del catálogo español sean **el mismo
  texto** — el catálogo español se generó desde el propio HTML precisamente para
  arrancar con esa igualdad byte a byte.

La caché de `textos.js` no es una optimización: es el **paracaídas del contexto
invalidado**. Cuando la extensión se recarga con la ventana abierta,
`chrome.i18n.getMessage` deja de contestar (o revienta); sin caché, cada
repintado iría borrando las etiquetas que el usuario ya tenía delante. Con ella,
el último texto bien resuelto se sigue sirviendo, cacheado por clave **y**
sustituciones, porque «Adelantar 10 segundos» y «Adelantar 30 segundos» son
respuestas distintas de la misma clave.

Lo que **no** se traduce, a propósito: la marca «Music PiP» (un nombre propio),
los mensajes de consola (hablan con quien depura, no con quien oye música) y las
claves internas de presets o comandos (identificadores, no frases). Los nombres
de presets y de bandas del ecualizador van por **catálogo con respaldo**: se
pide `preset_voz` al catálogo y, si no contesta, se cae a
`EQUALIZER_PRESET_LABELS.voz` — y una prueba exige que catálogo y respaldo digan
lo mismo, para que el texto no dependa de quién contestó.

La ficha de la tienda también se localizó: la descripción del manifiesto es
`__MSG_extension_descripcion__` y las pruebas de la tienda ahora resuelven el
`__MSG__` **por cada idioma** — el tope de 132 caracteres y el descargo de «no
oficial» se comprueban en español y en inglés con expresiones propias por
idioma, y un idioma nuevo sin descargo registrado falla a propósito.

**Los errores de esta tanda, para que consten:**

1. **Tres pruebas del interruptor del ecualizador amanecieron con claves peladas
   en los `aria-label`** («ecualizador_estado» donde debía decir el estado). La
   causa no estaba en el interruptor: ese archivo de pruebas construye su propio
   `win.chrome` a mano (para su doble de storage con memoria) y ese objeto
   **reemplaza entero** al del arnés, así que quedó sin `i18n` aunque
   `textos.js` sí estaba cargado — `mensaje()` devolvía `null` y `t()` hacía
   exactamente lo prometido: enseñar la clave. El arreglo fue darle al chrome
   artesanal el mismo `i18nFalso` del arnés. La lección es vieja: un doble que
   reemplaza en vez de extender hereda la obligación de reponer lo que quitó.
2. **La prueba «un preset sin nombre enseña su clave» habría pasado a mentir**:
   con el catálogo puesto, silenciar solo la constante ya no deja al preset sin
   nombre, porque el catálogo contesta por él. El sabotaje ahora silencia **las
   dos fuentes**, que es lo que de verdad le pasaría a un preset recién nacido
   sin bautizar. Se detectó al razonar la tanda, no corriéndola — pero por poco.
3. **Un error de dedo propio**: en un comentario quedó escrito `&#47;` (la
   entidad HTML) donde iba una barra `/`, herencia de generar texto pensando en
   HTML mientras se escribía JavaScript. Sin consecuencia funcional; corregido.

El arnés ganó `i18nFalso(opciones)`: un `chrome.i18n.getMessage` de mentira que
lee el **catálogo español real**, para que las pruebas de etiquetas afirmen lo
que el usuario ve (si el catálogo se desvía, las pruebas lo sienten), y que con
`contextoValido: false` **revienta** igual que el Chrome de verdad, que es lo
que ejercita el paracaídas.
