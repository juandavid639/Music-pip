# El vídeo flotante del navegador (el botón 🎬 y el DRM que no se toca)

La pregunta que abrió esta tanda fue directa: «¿del vídeo entonces no es
posible?». La respuesta honesta es que los cuadros del vídeo de Spotify
no se pueden tener: van cifrados (Widevine) y los descifra el módulo del
navegador sin enseñárselos jamás a JavaScript. Adoptar el elemento rompe
la sesión de claves (por eso `videoPrestable` es `false` en ese
adaptador), y `captureStream` o un canvas devuelven negro. Ningún
permiso local cambia eso: el DRM protege los bytes.

Pero no protege la ventana. El navegador tiene su propio vídeo flotante
(`requestPictureInPicture`), que él mismo compone sin entregar cuadros a
nadie, y la medición en vivo (2026-09-16, guion de consola pegado por el
usuario en su pestaña) dijo que la puerta está abierta: en el vídeo de
Spotify `disablePictureInPicture` es `false`, el documento lo permite, y
la llamada **abrió la ventanita nativa con el vídeo cifrado dentro,
293x165**. Esta ventana no puede CONTENER ese vídeo, pero sí puede
INVOCAR la del navegador.

Eso es todo lo que hace el botón 🎬:

- **La señal la decide el estado** (`nativePipAvailable`, en
  `metadata-reader.js`): pista con imagen de verdad (la misma vara que el
  modo vídeo: en modo canción el `<video>` de YTM mide 0x0 y no hay nada
  que flotar), la API presente, sin veto de la página y con permiso del
  documento. Es estructural, no un caso especial de Spotify. No viaja en
  la firma del estado, con el mismo criterio que `lyrics.activeLine`:
  solo la consume esta ventana.
- **La ventana solo pinta y alterna**: el botón aparece únicamente con la
  señal, el clic pide la ventanita al vídeo del adaptador (la misma vía
  local que ya usa el latido de la letra) y el segundo clic la recoge
  con `exitPictureInPicture`. `aria-pressed` cuenta si flota.
- **El rechazo se dice en voz alta**: `requestPictureInPicture` exige
  activación de usuario, y el clic ocurre en ESTA ventana, no en la
  página dueña del vídeo. Si Chrome no propaga el gesto entre las dos,
  cae `NotAllowedError`: el anuncio `aria-live` lo cuenta («El navegador
  pidió un clic en la página para abrir su vídeo flotante») y la consola
  dice el porqué, en vez de reventar en silencio o fingir que se abrió.

**Lo que ninguna prueba de aquí puede medir**: si el gesto se propaga
desde la ventana PiP hasta la página. La medición de hoy se hizo desde
la consola de la propia pestaña de Spotify, donde el gesto es local. El
primer clic real sobre 🎬 ES esa medición: si abre la ventanita, la
puerta funciona entera; si cae `NotAllowedError`, el mensaje del anuncio
es la confesión y habrá que buscar un plan B (probablemente reenviar el
clic a la página por mensaje). Este README se corregirá con lo que diga
ese clic.

**Las mutaciones, otra vez sin confesión.** Cinco mutantes, cinco
muertos, cinco recuentos clavados: la señal sin exigir imagen real (el
0x0 flotaría), 1 fallo; sin la puerta del veto, 1; el botón que nunca se
esconde, 2; el clic que nunca recoge la ventanita, 1; el rechazo que se
calla, 1. Restaurado todo, 30/30 en verde (la batería de 7 más las del
lector de metadatos).
