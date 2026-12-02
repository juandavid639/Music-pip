# SoundCloud, con permiso opcional (la tanda AV)

La mejora 6 de la lista, con la forma que eligió el autor: **permiso opcional
por sitio**. Añadir un sitio a `host_permissions` desactiva la extensión a
todos los usuarios al actualizar, hasta que aceptan el permiso nuevo. Con
`optional_host_permissions` nadie ve ningún aviso: cada uno lo activa cuando
quiere.

**El adaptador, medido en vivo** (2026-10-08, en el navegador integrado, sobre
una pista pública y sin cuenta; las cookies se rechazaron):

- **Ni `<audio>` ni `<video>` en el DOM**, como en Spotify. Sin elemento de
  audio no hay ecualizador ni barras (`audioGrafo: false`), y si suena o no
  se lee de la clase `playing` del botón.
- El enlace del título lleva delante una frase para lectores de pantalla
  («Pista actual: …»); el título limpio está en su `span[aria-hidden]`.
- La carátula es un `background-image` de 50×50, y SoundCloud sirve la misma
  a 500×500 cambiando `-t50x50`. Se devuelve un objeto con `src` y no un
  `<img>`, que la descargaría otra vez.
- El tiempo está en la barra de progreso, en segundos
  (`aria-valuenow`/`aria-valuemax`). **Saltar funciona** escribiendo un clic
  en la barra: se midió del segundo 35 al 107 de 213.
- Repetir sin clase es «apagado» y luego `m-one`/`m-all`/`m-none`.
  Aleatorio usa `m-shuffling`.
- «Me gusta» exige cuenta y la cola solo existe con su panel abierto, así que
  esos mandos no se ofrecen. Tampoco hay letra ni volumen (el deslizador solo
  existe con el ratón encima).
- `tests/fixtures/soundcloud-sonando.html` reproduce lo medido.

**El permiso en marcha**:

- `SITIOS_OPCIONALES` en `constants.js`.
- El service worker registra el content script del sitio con
  `chrome.scripting.registerContentScripts` cuando el permiso está, y lo
  quita cuando no. Usa los mismos archivos que el bloque fijo del
  manifiesto, sin una segunda lista, y `persistAcrossSessions`.
- Se repasa al instalar, al arrancar y con `permissions.onAdded`/`onRemoved`.
  Al concederlo, además lleva el script a las pestañas de SoundCloud ya
  abiertas.
- Buscar la pestaña musical cuenta los sitios opcionales **solo con el
  permiso concedido**.
- Los recursos de la ventana (`web_accessible_resources`) se exponen también
  en SoundCloud. La prueba del manifiesto pide ahora que sean la unión de los
  permisos fijos y los opcionales.

**En Preferencias**, la tarjeta «Más sitios» tiene una fila por sitio,
construida desde la constante: Deezer no tocará el HTML. Pinta lo que Chrome
dice del permiso en ese momento (no se guarda nada en storage, porque el
usuario puede retirarlo también desde `chrome://extensions`). «Activar» lo
pide en el clic y «Desactivar» lo retira. La política de privacidad y la
justificación de la ficha cuentan el permiso opcional.

Pruebas:
- `adaptador-soundcloud.test.js`: 7.
- `opciones-sitios.test.js`: 5.
- `service-worker.test.js`: 5 nuevas. Su doble de `tabs.query` respeta ahora
  el filtro de URL, porque sin eso no se podía ver lo del permiso.

La prueba de saltar se movió a un cuarto de la pista: en la mitad, un salto
que siempre cayera en medio la habría pasado. Mutación
(`tools/mutar/mutar-tanda-av.js`): 11 de 11, exactas.

**No medido en vivo**: la extensión de verdad en SoundCloud. Falta activar
desde Preferencias, abrir la ventana con el botón PiP y comprobar mandos,
saltos y que la pestaña ya abierta reciba el script sin recargar.
