# Pendiente (ver documento de arquitectura completo)

- Fase 0: **validada sobre `music.youtube.com` real** (ver «La fase 0: el
  sitio real, por fin delante»): selectores confrontados con el DOM vivo
  —incluidos repetir y aleatorio, y las cuatro preguntas de la cola—, la
  activación de usuario del popup, el velo a ojo, el anuncio en producción y
  el préstamo y devolución del `<video>` en un videoclip. Sueltos quedan solo
  el mensaje de «letra no disponible» (no sonó ninguna canción sin letra) y
  el clic real sobre aleatorio, que no se pulsó a propósito porque reordena
  la cola del usuario.
- Fase 3: el anuncio `aria-live` del cambio de canción, la verificación de
  contraste de ambos temas y el velo local de la cabecera ya están (ver «La
  ventana que anuncia el cambio de canción» y «El velo local de la cabecera»;
  la decisión de diseño que estuvo abierta aquí se cerró con la maqueta de
  `tools/comparacion-cabecera.html`). El anuncio ya se validó con NVDA real
  sobre la ventana real y quedó registro escrito (ver «El anuncio, oído por un
  lector de pantalla de verdad»); queda VoiceOver, que pide un Mac que aquí no
  hay, y mirar el velo con los ojos sobre `music.youtube.com` real, que es
  parte de la validación manual de fase 0.
- Fase 5: Chrome Web Store (política de privacidad, capturas, descripción,
  versionado). Nota nueva: cada sitio que se sume (YouTube normal, Spotify)
  añade `host_permissions`, y más permisos es revisión más estricta.
- Multi-sitio: las tres tandas están — el contrato (tanda 1, ver «El
  contrato del adaptador»), el adaptador de YouTube normal con su manifest
  y service worker multi-sitio (tanda 2, ver «El adaptador de YouTube
  normal») y el de Spotify con sus recortes confesados (tanda 3, ver «El
  adaptador de Spotify»: sin espectro, sin ecualizador, sin velocidad —
  `audioGrafo: false` declara exactamente eso). El suelto que dejaban las
  tres —nadie consumía `YTMPip.Capacidades`— está saldado: la ventana
  esconde los mandos muertos por capacidad declarada (ver «El interruptor
  de capacidades»). El clic ciego de `PlayerController.pause()` sin
  medio, confesado allí, también está saldado: el alternador solo se
  pulsa sabiendo el estado contrario (ver «El clic ciego»). Y el suelto
  del modo video de Spotify —un `<video>` real (con DRM: no prestable)
  que `getMediaElement()` no devolvía— también está saldado:
  `medioEscribible: false` ya se lee como «sin garantía» y los mandos
  siguen al medio vivo por pista (ver «El medio por modos»). Y el último
  recorte grande del modo audio —ni saltos ni volumen— cayó con la
  escritura sintética sobre los deslizadores de la página (ver «Saltos y
  volumen en Spotify»); del trío original de Spotify quedan fuera solo
  espectro, ecualizador y velocidad, que sí piden el audio en el grafo.

## Para la 1.6.0 (anotado al cerrar la 1.5.0)

- **Buy Me a Coffee**: un enlace discreto para quien quiera donar, en
  Preferencias (cabecera o pie), al pie de la bienvenida junto a
  «Privacidad» y, como mucho, pequeño al pie del menú. Nunca en la ventana
  flotante ni como aviso que salte. Es un enlace externo: no recoge nada y
  la política de privacidad no cambia. Falta el enlace del autor.
- **La fila de mandos en ventanas pequeñas**: en la 1.5.0 se agrupó con
  rayas; en tamaños estrechos, los menos usados podrían ir tras un «⋯».
- **Más idiomas** (portugués, francés, alemán): unos 330 textos cada uno.
- **Novedades al actualizar**: una marca discreta en el menú que lleve al
  CHANGELOG, sin ventanas que salten.
