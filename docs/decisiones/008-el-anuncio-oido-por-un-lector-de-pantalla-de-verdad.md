# El anuncio, oído por un lector de pantalla de verdad

El pendiente decía «que jsdom no puede oír», y era literal: las siete pruebas
del anuncio verifican el texto de la región `aria-live`, pero ninguna puede
jurar que un lector real lo **pronuncia** cuando cambia la canción y **calla**
cuando debe callar. Se validó con NVDA 2026.2 en Windows, y la evidencia no es
«lo escuché» sino un registro escrito de cada frase que NVDA dijo.

**El montaje.** Un banco nuevo (`tools/validacion-anuncio.html`, servido por el
servidor de vista previa de siempre) monta la ventana flotante **real** —
`pip.html` + `pip.css` + `pip.js`, sin copias — dentro de un iframe cuyo
documento se escribe **de una pieza al nacer**: la región `aria-live` existe al
montarse el documento, que es la condición que los lectores exigen. Lo único
fingido es `chrome.*`, un remedo mínimo cuyo `chrome.i18n` lee el catálogo
español real de `_locales`. Con `?auto` el guion corre solo en bucle (numera
las canciones en cada vuelta para que «otra canción» siga siendo otra). NVDA
se instaló portátil, sin permisos de administrador, con el **sintetizador de
silencio** y el registro de depuración a nivel entrada/salida: cada frase que
NVDA pronuncia queda escrita como `Speaking [...]` con marca de tiempo. La
evidencia se lee, no se recuerda.

**El veredicto, con las líneas del registro delante:**

| Comportamiento | Esperado | El registro de NVDA |
|---|---|---|
| Primera canción | CALLAR | «Vals de medianoche 1»: **0 apariciones** |
| Cambio de canción | ANUNCIAR | `15:23:52 Speaking ['Ahora suena Luna llena 1, de Trío Nocturno']` (y las vueltas 2 y 4) |
| La misma repintada | CALLAR | 0 duplicados en la captura limpia |
| Sin artista | corto, sin coma huérfana | `15:24:44 Speaking ['Ahora suena Sola 2 ']` |
| Cola vacía | CALLAR | 0 anuncios vacíos |

**Para que conste: hicieron falta tres capturas, y las dos sucias enseñaron
más que la limpia.** La primera trajo frases que el guion numerado no podía
producir y una «Luna llena 1» repetida que el paso 3 prohíbe; en vez de cantar
victoria se leyó el registro con lupa. Los contaminantes fueron dos: la
ventana de vista previa de la prueba de humo seguía abierta con el mismo banco
(un segundo documento con la misma región viva) y, peor, una **pestaña
fantasma de Edge con una versión vieja del arnés** —sus frases iban sin
número, esa fue la huella que la delató— llevaba media hora en bucle. La
segunda captura destapó otra regla que conviene saber: con Edge en segundo
plano el registro se llenó de Zoom y Outlook y **ni un solo anuncio**, porque
NVDA solo anuncia regiones vivas de la aplicación en primer plano (y los
temporizadores de las pestañas de fondo se estrangulan). No es un defecto del
código: es cómo funcionan los lectores, y significa que el anuncio del PiP
suena solo cuando la ventana flotante —o quien la contenga— tiene el foco.
La tercera captura, con una sola pestaña viva, dio la tabla de arriba; los
anuncios que faltan en ella («Sola 1», «Vals 2», la vuelta 3 entera) coinciden
al segundo con recordatorios de Outlook y ventanas de Zoom robando el primer
plano en una máquina de trabajo real — el mismo comportamiento, visto del
otro lado.

**Lo que queda honestamente fuera.** VoiceOver pide un Mac y esta máquina es
Windows: queda pendiente, dicho sin adorno. El banco no se empaqueta
(`tools/` está fuera de la lista blanca del empaquetador) y no tocó ni una
línea de producción: la validación confirmó lo que las pruebas ya vigilaban,
que es exactamente lo que una validación debe hacer.
