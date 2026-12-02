# Lo que una ventana le dejaba a la siguiente (la tanda U: `openPip` por fin con pruebas)

Tercera tanda de la auditoría. Todos sus fallos vivían en el mismo sitio:
la apertura de la ventana, el único trozo de `pip.js` que ninguna prueba
ejecutaba, porque necesita `documentPictureInPicture` y jsdom no lo tiene.

**El banco nuevo** (`tests/unit/pip-apertura.test.js`) le da a la página un
`requestWindow` que devuelve una segunda ventana jsdom y un `fetch` que
sirve `pip.html` del disco; cerrar es lo que hace Chrome (`pagehide` y
`closed`). Todo lo demás corre tal cual: cablear, aplicar preferencias, el
latido de 300 ms. **Trampa que ya costó un cuelgue**: el doble de `close`
tiene que acabar llamando al `close` de jsdom, porque la red de
`tests/helpers/entorno.js` cierra las ventanas con ese mismo `close`, y si
no llega al de verdad el latido mantiene vivo el proceso para siempre.

**1. La barra se congelaba con un atajo.** Tras un clic el foco se queda
en la barra de tiempo, y su `keydown` marcaba «arrastrando» con cualquier
tecla. Espacio, K, M o N son atajos de la ventana, no mueven el
deslizador, así que `change` no llegaba nunca y `seeking` se quedaba en
true hasta que el foco se fuera: con N se veía la canción nueva con la
barra y el contador congelados. Ahora solo empiezan arrastre las teclas
que un `range` atiende (flechas, Inicio, Fin, AvPág, RePág), y soltar la
tecla termina, igual que soltar el puntero, porque Inicio en el segundo
cero tampoco cambia el valor.

**2. Cuatro variables recordaban la ventana anterior.** `openPip` ya
reiniciaba con cuidado las que APUNTAN a algo de la ventana vieja (el rAF,
los temporizadores), pero no las que RECUERDAN algo de ella, y por eso
nadie las echó de menos:
- `seeking` y `changingVolume`: cerrar con el dedo en la barra o en el
  volumen (Ctrl+W a mitad de arrastre) hacía nacer la ventana nueva con
  ese control congelado.
- `lastQueueSignature`: con la ventana cerrada `render` no llega a pintar
  la cola, así que la firma seguía siendo la de la vieja. Si la cola no
  había cambiado, la ventana nueva se quedaba diciendo «la cola no está a
  la vista» con canciones en ella.
- `lastSongKey`: cerrar, dejar que cambie la canción y reabrir hacía que
  la primera canción se anunciara («Ahora suena…») y se animara como un
  cambio, contra lo que dice el propio `alCambiarDeCancion`.

**3. Dos aperturas a la vez.** La guarda de «ya hay ventana» no cubría el
hueco en que `requestWindow` está pendiente. Dos peticiones seguidas (un
doble clic, o el botón y el icono) pedían dos ventanas, y la continuación
de la primera cableaba la SEGUNDA otra vez: listeners duplicados (Espacio
pausaba y reanudaba, o sea «no hace nada»), dos latidos y una suscripción
a preferencias perdida. Ahora hay una apertura en curso como mucho, y la
segunda petición recibe la misma promesa. La llamada de dentro sigue
siendo síncrona hasta `requestWindow`: envolverla no gasta la activación
de usuario.

**4. Accesibilidad**, tres cosas pequeñas:
- El texto que el lector dice de la barra llevaba un «de» escrito a mano
  («1:02 de 3:40» también en inglés); ahora sale del catálogo
  (`tiempo_de_total`).
- La línea en vivo de la letra respondía al clic pero no al teclado. Ahora
  es `role="button"` con `tabindex`, Enter y Espacio la despliegan, y
  Espacio no llega a pausar porque `atajoPara` ya le deja la barra
  espaciadora a todo lo que tenga rol de botón.
- Ningún documento declaraba bien su idioma: menú y Preferencias llevaban
  `lang="es"` fijo y la ventana ninguno, así que con Chrome en inglés el
  lector leía inglés con voz española. Ahora lo pone `Textos.aplicar`, que
  ya pasa por los tres, y sale del CATÁLOGO (clave `idioma`) y no de
  `getUILanguage()`: con Chrome en francés el texto que se ve es el español
  por defecto, y solo el catálogo que contestó sabe en qué idioma contestó.

**Un hallazgo descartado**: la auditoría marcó como riesgo que la URL de la
carátula entre sin escapar en `url("…")` del fondo. Es un falso positivo:
la URL sale siempre de `img.src`, que el navegador ya serializa (las
comillas llegan como `%22` y las barras invertidas pasan a `/` en http), así
que no puede cerrar la cadena.

**Las pruebas**: 14 nuevas en `pip-apertura.test.js` y 3 en
`localizacion.test.js`, más los 9 archivos que tocan lo cambiado: todos
verdes (103 en esos archivos). Dos pruebas se reforzaron ANTES de fijar la
predicción, porque habrían dejado vivos a sus mutantes: no había ninguna
que mirara el volumen al reabrir, y la del «de» pasaba igual con el texto a
mano, porque el catálogo del banco es el español (ahora le da a esa clave
una respuesta en inglés).

**La mutación** (`tools/mutar/mutar-tanda-u.js`): 11 mutantes, todos muertos,
**11 de 11 recuentos exactos**. NO MEDIDO en vivo: el doble clic real sobre
el botón PiP (el banco no pide activación de usuario) y cómo pronuncia un
lector de pantalla de verdad con el `lang` nuevo.
