# La prueba de humo contra el sitio real (la tanda AX)

La mejora 9 de la lista, **solo en local y a mano**, por decisión del autor:
los sitios reales fallan por anuncios, regiones y avisos de cookies, y
harían inestable el CI. `npm run humo` (o `npm run humo -- --ver` para ver
la ventana) carga la extensión **de verdad** con Playwright, en un Chromium
limpio con perfil temporal y sin cuentas, y la pasea por un vídeo público de
YouTube. Comprueba esto:

1. El service worker arranca.
2. Al instalar se abre la bienvenida (AR).
3. Aparece el botón PiP en la página.
4. Con el vídeo sonando, el estado que guarda el service worker trae título
   y «conectado», y **ninguna pieza vital falta** (la salud de la tanda AK,
   contra el sitio de hoy).
5. **La ventana flotante se abre de verdad** con su HTML y su hoja de
   estilos. El clic de Playwright es un gesto real; es la prueba en vivo de
   `use_dynamic_url` (AU).
6. El menú dice «Conectado a YouTube».

**Primera pasada (2026-10-08): las ocho comprobaciones en orden.** No toca
Spotify, Deezer ni SoundCloud: los dos primeros piden cuenta, y el permiso
opcional de SoundCloud se concede en un diálogo nativo de Chrome que la
automatización no puede aceptar. Playwright va en `devDependencies`; su
Chromium (~150 MB) se instala aparte con `npx playwright install chromium`
y no viaja en el CI, que no lo usa. La ficha (sección 10) lo añade a la
receta de publicar, junto al guion de consola de la tanda AL.
