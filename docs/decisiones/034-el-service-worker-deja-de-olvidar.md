# El service worker deja de olvidar (la tanda T: la pestaña recordada, la reinyección y las respuestas que no mienten)

Segunda tanda salida de la auditoría del 2026-09-28. El service worker era
el único archivo de la extensión sin ninguna prueba, y la auditoría le
encontró cinco fallos de la familia de siempre: ninguno da error.

**1. Los atajos se iban a otra pestaña.** La pestaña musical vivía solo en
la variable `musicTabId`, y un service worker de MV3 se duerme a los ~30 s
sin eventos. Al despertar valía `null`, y como solo se rehidrataba al
instalar y al arrancar Chrome, `findMusicTab` caía a `tabs[0]`. Con la
música en pausa (ninguna pestaña `audible`), Alt+Shift+K un minuto después
le daba al play de la primera pestaña soportada, que desde que
www.youtube.com es sitio soportado puede ser un tutorial cualquiera. Ahora
la pestaña se recuerda en `chrome.storage.session`, que es justo la vida
que hace falta: sobrevive al sueño y muere al reiniciar el navegador o al
actualizar, que es cuando los ids de pestaña dejan de significar nada.

**2. Cualquier pestaña se quedaba el puesto y escribía el estado.**
`CONTENT_SCRIPT_READY` se quedaba el puesto sin preguntar: abrir la portada
de YouTube bastaba para que los atajos dejaran la música. Y `STATE_UPDATE`
escribía `lastKnownState` viniera de donde viniera: esa misma portada pisaba
con su «sin reproducción» la canción de la pestaña de Spotify. La regla
nueva es una sola: **la pestaña musical es la última que sonó**. Cargar
solo da el puesto si está vacante; empezar a sonar lo gana siempre; y el
último estado solo lo escribe la recordada. Una pestaña `audible` sigue
mandando por encima, como antes. Cerrar la pestaña compara contra la
recordada y no contra la variable: cerrar DESPIERTA al service worker, y
recién despierto la comparación vieja fallaba justo cuando más falta hacía,
con el menú de respaldo pintando «conectado» a una pestaña que ya no existía.

**3. Cada actualización dejaba la extensión muerta hasta un F5.** Este era
el peor, y la auditoría se quedó corta: lo apuntó como «atajos e icono
muertos», pero leyendo el modo huérfano apareció que también el botón PiP de
la propia página estaba muerto, porque `openPip` se niega sin extensión viva
(necesita cargar pip.html). Chrome solo inyecta los content scripts en las
páginas que se cargan después de instalar o actualizar; las que ya estaban
abiertas se quedaban sin nada o con un huérfano. La 1.0.1 recién publicada
ya lo hizo con todos los que la tuvieran abierta.

Ahora el service worker, al instalar y al actualizar, da script a cada
pestaña soportada que no tenga uno vivo, con la lista de archivos leída del
propio manifiesto (una copia sería una segunda lista que no se entera de los
módulos nuevos). Se salta la que está cargando (la cubre Chrome con el
manifiesto al llegar a `document_idle`, e inyectarle también daría dos
copias de todo en el mismo mundo) y la descartada (no tiene documento). Y
como red para lo que eso no alcance, todo mensaje a una pestaña que responde
«no hay nadie al otro lado» le da script y lo intenta una vez más; el icono
hace lo mismo cuando la pestaña no tiene `PipView` en este mundo.

**El segundo problema de la reinyección: el botón del huérfano.** Una
pestaña que no se recargó tiene ahora DOS mundos aislados sobre un solo DOM,
y el huérfano ya dejó su botón PiP puesto. La comprobación de siempre (¿hay
algo con este id?) hacía que el mundo vivo no pusiera el suyo, y el que se
veía era el del huérfano: un botón que no abre nada, justo después de
actualizar. Ahora el mundo vivo ADOPTA: si el botón con ese id no es el
suyo, lo sustituye en el mismo sitio. Y un huérfano ni pone botón ni roba el
ajeno, porque con este mismo código (de la 1.0.2 en adelante) robaría de
vuelta en cada mutación y los dos observers se pasarían la vida quitándose
el botón. El huérfano de la 1.0.1 no necesita esa guarda: solo mira el id,
lo encuentra y se calla.

**Lo que se pierde conviviendo con el huérfano, dicho claro.** Su observer
sigue corriendo hasta el F5 (trabajo repetido, no un fallo). Y si tenía el
ecualizador encendido al actualizar, su grafo de audio sigue sonando con el
último ajuste y el mundo nuevo no puede volver a cruzar ese `<video>`
(`createMediaElementSource` solo se hace una vez por elemento): el
ecualizador queda sin efecto hasta el F5. `fuenteDe` ya atrapa ese fallo y
lo degrada a «sin ecualizar», así que la música no se corta.

**4. El menú recibía «abierto» de una ventana que no se abrió.**
`OPEN_PIP_REQUEST` llamaba a `openPipOnTab`, tiraba el resultado y
contestaba `ok: true`. El clic en una página de la extensión no le da
activación a la pestaña, así que lo normal era un `NotAllowedError` tomado
por éxito, sin plan B. Ahora el menú usa el mismo camino que el icono y el
atajo (`intentarAbrir`), que hace parpadear el botón PiP de la pestaña y
devuelve qué pasó. El menú lo dice con una frase: «Pulsa el botón PiP de la
página de música» o, si no hay botón, «Recarga la pestaña de música (F5)».
Sin esa frase, el botón parpadeaba en una pestaña que el usuario no estaba
mirando. Dos claves nuevas en los dos catálogos.

**5. Un `.catch` que faltaba.** Si `windows.create` fallaba, quien pedía la
ventana de respaldo se quedaba esperando una respuesta que no llegaba nunca.

**El banco nuevo** (`tests/unit/service-worker.test.js`, 24 pruebas) carga
el service worker de verdad en un contexto de `vm` con un `chrome` falso.
Cada pestaña falsa lleva su mundo aislado, y las funciones que el service
worker inyecta con `executeScript({ func })` se ejecutan de verdad dentro de
él, serializadas por su texto como hace Chrome. «Dormirse» es tirar el
contexto y montar otro con la misma sesión, que es exactamente lo que le
pasa a un service worker de MV3. Dos trampas del banco, por si alguien lo
amplía: los objetos que salen del `vm` tienen otro `Object.prototype` y
`deepStrictEqual` los rechaza aunque sean iguales (se aplanan con `plano`),
y `mensaje()` lleva un plazo de 500 ms, porque un `sendResponse` que no
llega nunca (el `.catch` del punto 5) no haría caer la prueba: colgaría la
suite entera. Contra el service worker de la 1.0.1 caen 18 de las 24; las
seis que pasan son reglas que no cambiaron (la pestaña audible manda, no se
inyecta dos veces, sin pestaña se contesta `not_found`…). Además, 3 pruebas
nuevas en `pip-lanzador.test.js` (adopción y huérfano) y 3 en
`popup.test.js` (la frase del menú). Por decisión del autor solo se
corrieron los archivos de la tanda: la suite entera NO SE HA CONTADO.

**La mutación** (`tools/mutar/mutar-tanda-t.js`): 18 mutantes, todos muertos, 9 de
ellos devolviendo una regla a la 1.0.1. Predicción fijada por escrito antes
de correr: 17 de 18 recuentos exactos. **El que fallé**: «no recuerda cuál
es el suyo» (quitar `lanzadorPropio = btn`), predicho 1 y real 2. No conté
que `destacarLanzador` también llama a `ensureLauncher`: sin recordar el
botón propio, destacarlo lo rehace y el parpadeo se le pone a un botón que
acaba de salir del DOM. Lo tumbó la prueba del parpadeo, que no era de esta
tanda. Es un efecto real del mutante, no ruido de la prueba.

**Lo que hay que llevar a la tienda.** La reinyección le da al permiso
`scripting` un uso que su justificación no contaba: se ha añadido en la
ficha (sección de permisos) y en la política, en los dos idiomas. El
permiso no cambia, así que no hay aviso a los usuarios, pero el texto de
la consola hay que pegarlo de nuevo al subir la próxima versión. El
`CHANGELOG.md` estrena una sección «Sin publicar» con esta tanda y la S.

**NO MEDIDO en vivo**, y es lo que más importa medir: la reinyección sobre
una actualización de verdad. La receta para medirla con la versión
desempaquetada: abrir music.youtube.com con una canción, ir a
chrome://extensions y pulsar recargar en Music PiP (Chrome lo trata como
una actualización, `reason: "update"`), y SIN recargar la pestaña: pulsar
el botón PiP de la página (debe abrir la ventana), probar Alt+Shift+K
(debe pausar) y mirar que haya un solo botón PiP. Tampoco medido: si
`storage.session` responde a tiempo en el primer evento tras un despertar
en frío (en el banco responde siempre).
