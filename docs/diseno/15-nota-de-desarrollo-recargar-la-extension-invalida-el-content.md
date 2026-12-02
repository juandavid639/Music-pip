# Nota de desarrollo: recargar la extensión invalida el content script

Al pulsar "Recargar" en `chrome://extensions`, los content scripts ya inyectados
quedan huérfanos: `chrome.runtime` sigue existiendo pero `chrome.runtime.id` es
`undefined` y `sendMessage()` lanza `Extension context invalidated` **de forma
síncrona** — un `.catch()` no lo atrapa y el error rompe el handler completo (por
eso fallaban a la vez el envío de estado y el botón "volver a la pestaña").

`YTMPip.sendMessageSafe()` y `YTMPip.getURLSafe()` (en `src/shared/messages.js`)
envuelven las llamadas en try/catch y nunca lanzan.

**Modo degradado.** Al detectar el contexto huérfano NO se apaga el observer.
El bucle `MutationObserver → buildState → PipView.onStateUpdate` es puramente
local (lee el DOM de la página, escribe en el `document` de la ventana PiP) y no
necesita `chrome.runtime` para nada; lo único que se desactiva es el envío de
estado al service worker, que solo alimenta al popup / ventana de respaldo. La
ventana PiP sigue actualizando carátula, título y progreso, y muestra
"Extensión recargada · pulsa F5 en la pestaña" en la barra de estado.

**Siempre recarga la pestaña de `music.youtube.com` con F5 después de recargar la
extensión.**
