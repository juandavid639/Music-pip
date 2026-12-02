# Direcciones dinámicas y `tools/` ordenado (la tanda AU)

La mejora 10 de la lista. Son dos cosas sin relación entre sí, las dos de
mantenimiento.

**`use_dynamic_url`** (la R12 que en su día se dejó fuera). La ventana
flotante usa tres recursos de la extensión desde la página de música
(`pip.html`, `pip.css` y la portada de reserva), y por eso están en
`web_accessible_resources`. Sin más, cualquier web podía pedir
`chrome-extension://<id>/src/pip/pip.html` y saber que tienes Music PiP: una
huella para seguirte. Con `use_dynamic_url`, el id de esa dirección es
aleatorio en cada sesión. Según el [PSA de
Chrome 130](https://groups.google.com/a/chromium.org/g/chromium-extensions/c/Nr3QNKFv74c/m/PYLvA7dOAAAJ),
Chrome lo respeta desde la 130 y `chrome.runtime.getURL` devuelve esa
dirección dinámica; las versiones anteriores lo ignoran. El riesgo era real:
una dirección escrita a mano o una ruta relativa dentro de la ventana
dejarían de cargar, y la ventana no abriría. Por eso antes se comprobó que
todo pasa por `getURL`, y `tests/unit/recursos-dinamicos.test.js` lo vigila
desde ahora: la opción está puesta, no hay ningún `chrome-extension://`
escrito en `src/`, y `pip.html` y `pip.css` no cargan nada por ruta.
**Medido en vivo** después, con la prueba de humo de la tanda AX: en el
Chromium de Playwright (1.64, muy por encima de la 130), la ventana flotante
real se abre con su HTML y con su hoja de estilos.

**`tools/` ordenado.** Tenía 74 archivos sueltos. Ahora están así:
`tools/diagnostico/` (los guiones de consola), `tools/mutar/` (los scripts
de mutación con su arnés) y, en la raíz, lo de construir (`empaquetar.ps1`,
`revisar-zip.js`, los generadores, el servidor de vista previa y sus
páginas).
- Se movieron con `git mv` (la historia sigue a cada archivo) y se
  **mantuvieron los nombres**. Así, cambiar las rutas fue reescribir
  `tools/diagnostico-` y `tools/mutar-` en todos los archivos de texto del
  repo, 80 en total, y todas las referencias de este README, de la ficha y de
  los comentarios del código siguen siendo válidas.
- Los scripts de mutación bajan un nivel (su raíz es `../..`), y las dos
  pruebas que montaban la ruta en código se ajustaron a mano.
- Al revisar los anclajes de todos los scripts aparecieron **dos rotos por
  cambios de hoy**, no por la mudanza. El de `mutar-manifiesto` se rompió con
  `use_dynamic_url`: la línea de `matches` de los recursos también acaba en
  coma y quedó idéntica a la de los content scripts. Los de `mutar-recargas`
  se rompieron porque la lista de exclusiones acaba ahora en el historial
  (tanda AT). Se reapuntaron y todas sus mutaciones siguen muriendo. Es
  justo lo que la guarda de la tanda AG existe para cazar.
