# El icono abre el menú (la tanda AP)

Lo destapó el autor al probar la 1.2.1: «no está funcionando cuando hago
click», con un `Fallo al abrir el PiP` en la consola del service worker. El
menú con pestañas de la tanda AO **no se podía abrir**. Desde la fase 0 el
manifiesto no tenía `default_popup`, porque el icono intentaba abrir la
ventana directamente (`chrome.action.onClicked`), y `popup.html` solo se
usaba como ventana de respaldo. Construí el menú sin mirar cómo se llegaba a
él, y las pruebas lo montaban directamente, así que tampoco lo vieron.

El autor eligió que el icono abra el menú, como en Better Lyrics. **No se
pierde nada**: la fase 0 ya demostró que el clic en el icono no le pasa la
activación a la pestaña, y lo único que conseguía era hacer parpadear el
botón PiP de la página. Eso lo hace ahora el botón «Abrir ventana flotante»
del menú (`OPEN_PIP_REQUEST` → `intentarAbrir`, tanda T). El atajo
Alt+Shift+P y el botón de la página siguen igual.

- `manifest.json`: `action.default_popup` apunta a `src/popup/popup.html`.
- El `onClicked` del service worker **se quitó**. Con menú, Chrome no lo
  dispara, y dejarlo era código que parece que hace algo. Sus dos pruebas
  pasan ahora por el atajo, que llama a la misma función; el oyente del atajo
  devuelve su resultado (Chrome lo ignora) para que se pueda esperar.
- Una prueba exige el `default_popup` y otra que no vuelva un `onClicked`.
  Mutación 2 de 2, exactas.

El error concreto de la consola no se llegó a ver entero (la captura mostraba
la línea del código, no el mensaje). Con el icono abriendo el menú, ese
camino ya no se recorre al pulsarlo; el atajo sí lo recorre. Si vuelve a
salir con Alt+Shift+P, hace falta el mensaje completo.
