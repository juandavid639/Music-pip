# La vista previa dice lo que se verá, y deja de ser de otro (la tanda W)

Quinta tanda de la auditoría: el marco `src/options/vista-previa.html`, que
Preferencias incrusta como «lo que se verá», y la accesibilidad de la
propia página. El marco viaja en el paquete y hasta aquí no lo cargaba
ninguna prueba.

**1. Letra ajena en el paquete.** La canción de ejemplo tenía título,
artista y álbum de una canción real y cuatro versos en inglés atribuidos a
ella. La auditoría no pudo confirmar si eran la letra real, y no hacía
falta: un ejemplo no necesita arriesgarse a distribuir letra ajena sin
permiso. Ahora es «Luz de madrugada», de «Los Ejemplos», con cuatro versos
escritos para esta vista previa. La prueba no puede demostrar que un texto
no sea de nadie; fija que no vuelvan los de antes.

**2. No hablaba el idioma del navegador.** El marco no cargaba `textos.js`,
así que con Chrome en inglés el `pip.html` incrustado seguía en español, y
«Conectado» y «Letra: Better Lyrics» iban escritos a mano (el segundo,
además, distinto de lo que pinta la ventana, que dice «Fuente: …» con la
clave `fuente`). Ahora pasa por `Textos.aplicar` como la ventana. **Trampa
que casi cuela**: el marco vive en dos sitios, y en la rejilla de
`tools/vista-previa.html` se sirve fuera de la extensión, sin `chrome.i18n`.
Allí el `t()` de la ventana habría devuelto la clave pelada («conectado»),
que en la ventana es un fallo que se ve y aquí sería uno que no es. Por eso
el marco lleva su propio `t()` con el español como respaldo. El censo de
`localizacion.test.js` vigila ahora también `vista-previa.js`.

**3. Treinta botones que no hacían nada.** Quien navegaba Preferencias con
el teclado entraba en los botones del marco uno por uno, y el lector de
pantalla los anunciaba como botones. Ahora el cuerpo del marco es `inert`
(ni foco ni árbol de accesibilidad) y el iframe lleva `tabindex="-1"`; su
`title` sigue diciendo qué es.

**4. Preferencias**, dos cosas pequeñas: el «Guardado.» aparecía y se iba
sin que un lector lo dijera (ahora `role="status"`), y la página no tenía
región principal (el contenedor de las tarjetas pasa de `<div>` a
`<main>`, con la misma clase y el mismo aspecto: comprobado en la
rejilla, `display:flex` y 760 px como antes).

**Las pruebas**: 5 nuevas en `vista-previa.test.js` (el marco cargado de
verdad en jsdom, dentro y fuera de la extensión), más los archivos que
tocan lo cambiado: todo verde. Comprobado también a ojo con el servidor de
la rejilla: la vista previa y Preferencias se ven igual, con la canción
nueva.

**La mutación** (`tools/mutar/mutar-tanda-w.js`): 8 mutantes, todos muertos,
**8 de 8 recuentos exactos**. NO MEDIDO: la vista previa con Chrome en
inglés dentro de la extensión de verdad (el banco le da un catálogo inglés
de mentira) y un lector de pantalla real recorriendo Preferencias.
