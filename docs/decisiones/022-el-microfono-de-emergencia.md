# El micrófono de emergencia (la tanda H: la letra vuelve a tener puerta en la ventana bajita)

**El síntoma, con las palabras del usuario:** «encontré un error en la
aplicación desde Spotify, y es que no aparece la opción de activar la
letra y la canción sí tenía la letra». Venía con dos pantallazos: una
ventana bajita sin rastro del botón «Letras», y la misma ventana con la
línea karaoke fluyendo — la letra existía, lo que faltaba era la puerta.

**El diagnóstico, por partes.** El botón «Letras» vive en la fila de
extras, y la densidad mini (ventana de menos de 310 px de alto,
`PIP_BREAKPOINTS.HEIGHT_MINI`) esconde esa fila entera con
`display:none` — en todos los sitios, no sólo en Spotify. En YouTube
Music eso no dejaba huérfano a nadie: la línea karaoke bajo el título
seguía siendo una entrada visible. Pero en Spotify con la vista de
letras de la página **cerrada** el lector se queda en `LOADING` (cero
`lyrics-line` que leer, y `isLyricsTabDisabled` confiesa que no puede
distinguir «no hay letra» de «no está abierta»), así que tampoco hay
karaoke. Resultado: **cero entradas a la letra** en una ventana baja.
El «Aa» que el usuario rodeó en el pantallazo era Sólo carátula, no
letras: hasta el botón equivocado parecía el candidato, porque el
bueno no estaba.

**El arreglo: un botón 🎤 en la cabecera**, que sobrevive a todas las
densidades. No tiene política propia: su clic es **el mismo manejador**
que «Letras» (`alternarPanelDeLetra`), con la regla de la tanda F
incluida (OPEN_LYRICS sólo al abrir; cerrar lo nuestro no toca la vista
del usuario). Y como abrir el panel en una ventana baja ya agranda la
ventana (regla existente de `setLyricsVisible`), pulsar 🎤 en mini hace
crecer la ventana y enseña el panel de verdad — el mismo
comportamiento que habría tenido «Letras» si se hubiera visto.

**Cuándo se enseña: sólo cuando no hay otra entrada a la vista.** Las
tres condiciones viven en `sincronizarMicDeCabecera`:

- **en mini**: con la ventana alta la fila «Letras» ya se ve y este
  botón sería el mismo dos veces;
- **sin el botón de escenario ofreciendo ya el micrófono**: con letra
  disponible y sin vídeo, aquel botón pinta el mismo dibujo para otra
  cosa (la letra en grande), y dos dibujos iguales con significados
  distintos es justo el fallo contra el que avisa iconos.js;
- **con las letras permitidas en Preferencias** — la misma llave que
  esconde «Letras», y leída del `hidden` que esa llave ya escribió en
  aquel botón, no de `Settings.get()`: el manejador de preferencias
  corre también como suscriptor de storage, o sea antes de que lo nuevo
  esté en la caché, y leer la caché ahí sería leer lo viejo.

La función se repasa en tres costuras: `applyDensity` (acaba de poner o
quitar `ytmpip-mini`), `pintarBotonDeEscenario` (el rol acaba de
cambiar, y antes del `return` temprano a propósito) y el manejador de
preferencias (la llave acaba de girar). El `aria-expanded` del 🎤 se
espeja en `setLyricsVisible` junto al de «Letras»: dos mandos del mismo
panel, o dicen lo mismo o uno miente. El dibujo es el `letra` que ya
existía en iconos.js, y las claves de catálogo son las de «Letras»
(`mostrar_ocultar_letras`, `letras`): ni icono nuevo ni texto nuevo,
sólo una puerta nueva a lo mismo.

**Lo que sigue sin medir** (heredado de la tanda F y anotado allí): el
`click()` sintético sobre el `lyrics-button` de Spotify desde el mundo
aislado de la extensión. El primer pulso real del 🎤 con la vista de la
página cerrada es esa medición.

**Las pruebas (6 nuevas, `tests/unit/mic-de-cabecera.test.js`):** el
síntoma entero (en mini el 🎤 aparece), la ventana alta lo esconde, el
rol «letra» del escenario lo esconde (y el rol «vídeo» no), la llave de
preferencias lo apaga al momento, el clic es el manejador de verdad
(abre el panel, pulsa la página una sola vez y al cerrar no la toca) y
los dos mandos del panel anuncian lo mismo.

**Las mutaciones: ocho mutantes, ocho muertos, recuentos exactos y sin
confesiones.**

1. La visibilidad ignora `mini` (siempre «sí»): 1, clavado.
2. La visibilidad ignora el rol del escenario: 1, clavado.
3. La visibilidad ignora la llave de preferencias: 1, clavado.
4. `pintarBotonDeEscenario` sin el repaso del mic: 1, clavado.
5. `applyDensity` sin el repaso del mic: 4, clavado (caen el síntoma,
   la ventana alta y las dos premisas de mini de rol y preferencias).
6. El manejador de preferencias sin el repaso del mic: 1, clavado.
7. El clic del 🎤 sin cablear: 1, clavado.
8. `setLyricsVisible` sin espejar el `aria-expanded`: 2, clavado.

Restaurado todo: **820/820** la suite.
