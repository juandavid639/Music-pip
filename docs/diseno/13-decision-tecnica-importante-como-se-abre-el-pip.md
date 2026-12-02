# Decisión técnica importante: cómo se abre el PiP (activación de usuario)

Al probar en Chrome real (Fase 0) se confirmó que con `default_popup` configurado,
`chrome.action.onClicked` nunca se dispara, y el clic dentro del popup solo activa
*ese* contexto — no viaja hasta la pestaña de YouTube Music. `documentPictureInPicture.requestWindow()`
exige activación de usuario en el mismo contexto y fallaba en silencio.

Solución: se quitó `default_popup` del manifest. El icono de la extensión ahora
dispara `chrome.action.onClicked` directamente sobre la pestaña activa, y el
service worker inyecta (`chrome.scripting.executeScript`, mundo `ISOLATED`) una
llamada directa a `self.YTMPip.PipView.open()` en esa misma pestaña, preservando
la activación. `src/popup/popup.html` se conserva solo como interfaz de la
ventana de respaldo cuando `documentPictureInPicture` no está disponible.

Segunda prueba en Chrome real: incluso vía `chrome.action.onClicked` +
`executeScript`, `requestWindow()` sigue fallando — la activación de usuario NO se
transfiere desde el contexto del navegador hasta el documento de la pestaña.

> **Actualización (1.2.1, tanda AP):** el icono vuelve a tener `default_popup`
> y abre el menú con pestañas. Lo que se describe aquí sigue siendo verdad (el
> icono no puede abrir la ventana), y por eso mismo no se pierde nada: ver «El
> icono abre el menú».

**Conclusión (Fase 0):** el único disparador confiable es un clic real dentro del
propio documento de YouTube Music. Por eso `pip.js` inyecta un botón flotante
"PiP" en la página (abajo a la derecha, sobre la barra del reproductor); su
handler de clic llama a `requestWindow()` con activación garantizada. El clic en
el icono de la extensión se conserva como disparador secundario/best-effort.

### El error reportado: `NotAllowedError` señalando una línea inocente

Lo que el usuario vio en `chrome://extensions`:

```
Uncaught (in promise) NotAllowedError: Failed to execute 'requestWindow' on
'DocumentPictureInPicture': Document PiP requires user activation

Contexto: https://music.youtube.com/search?q=metal+rock
Seguimiento de la pila: src/pip/pip.js:792 (función anónima)
```

La línea 792 es `const max = Number(els.seek.max) || 0;`, dentro de
`showSeekPreview()`: **la vista previa de la barra de progreso, que no tiene nada
que ver con abrir la ventana**. Perseguir esa línea habría sido perder la tarde.
Un rechazo de promesa que nadie atiende no tiene pila propia, así que Chrome lo
cuelga del fotograma que pilla; el número de línea era ruido y el mensaje era el
dato.

El mensaje decía dos cosas a la vez:

1. **La ventana no se abrió.** Ya sabíamos desde la Fase 0 que el icono no puede
   abrirla; esto es lo esperado, no la novedad.
2. **Nadie recogió el fallo.** Eso sí era un defecto, y estaba en el service
   worker:

```js
// Antes
func: () => {
  if (self.YTMPip && self.YTMPip.PipView) {
    self.YTMPip.PipView.open();   // async, y sin nadie detrás
    return "opened";              // mentira: aún no se sabe
  }
  ...
}
```

`open()` es `async`. Devolver `"opened"` sin esperarla rompía dos cosas de golpe:
el rechazo se escapaba —el error que veía el usuario— y la rama de aviso del
propio `chrome.action.onClicked` (`if (result !== "opened")`) **no podía saltar
nunca**, porque el resultado siempre era `"opened"`. Un aviso que no puede
dispararse es un aviso que no existe.

Ahora la promesa se devuelve, con su rechazo atendido **dentro de la página**:

```js
return self.YTMPip.PipView.open().then(
  () => "opened",
  (err) => (err && err.name) || "error"
);
```

El `.then(ok, err)` va dentro del `func:` inyectado a propósito, y no en un
`await` del service worker: así el rechazo queda atendido en la pestaña aunque
`executeScript` no esperase la promesa devuelta. Que la espere solo sirve para
enterarse del motivo.

**Y una contradicción que llevaba tiempo escrita.** El comentario de
`chrome.action.onClicked` afirmaba que el clic en el icono *sí* daba la activación
de usuario; el comentario del botón inyectado en `pip.js` afirmaba lo contrario,
que es lo que este mismo README ya había concluido en la Fase 0. Dos comentarios
opuestos en el mismo repositorio: uno se escribió desde la evidencia y el otro
desde la esperanza. Lo zanjó el error del usuario, no una relectura del código.
El comentario equivocado ya no está.

**Qué hace ahora el icono cuando no puede abrir la ventana.** Antes: nada visible,
más un error rojo. Ahora reconoce `NotAllowedError` como lo que es —no un fallo
reintentable, sino una API diciendo que le falta un gesto en la propia página— y
llama la atención sobre el botón «PiP», que sí es ese gesto: `destacarLanzador()`
lo crea si no está y lo hace parpadear tres veces.

El parpadeo usa la API de animaciones (`Element.animate`) y no unos `@keyframes`:
meter CSS propio en `music.youtube.com` es dejar rastro en una página que no es
nuestra, y esto dura tres segundos. La guarda `typeof btn.animate !== "function"`
no es decorativa —jsdom no la implementa— y su hermana `if (!btn) return false`
tampoco: sin `<body>` no hay botón que crear, y sin esa guarda el adorno tumbaría
el aviso con un `TypeError`.

Esa segunda guarda **sobrevivió a la primera ronda de mutación**: cambiar su
`false` por `true` no rompía ninguna prueba, porque el valor devuelto no lo
comprobaba nadie —ni el test ni el service worker, que lo tiraba a la basura—.
No se borró, porque no es código muerto: es la única rama que evita el
`TypeError`. Se hizo lo contrario, darle un trabajo de verdad; ahora el service
worker distingue los dos casos y dice cuál es:

```
[YTMPip] ... se ha destacado el botón PiP de la página.
[YTMPip] ... y tampoco hay botón PiP en la página; recarga la pestaña (F5).
```
