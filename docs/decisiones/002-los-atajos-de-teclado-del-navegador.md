# Los atajos de teclado del navegador (y el botón que la maqueta no tenía)

Primera mejora de funcionalidad tras los arreglos: cuatro atajos declarados en el
manifiesto (`commands`) que funcionan **sin tener la pestaña de YouTube Music
delante** — y, si el usuario los marca como «Globales» en
`chrome://extensions/shortcuts`, sin tener Chrome delante.

- `Alt+Shift+P` — abrir la ventana flotante
- `Alt+Shift+K` — reproducir o pausar
- `Alt+Shift+L` — canción siguiente
- `Alt+Shift+J` — canción anterior

J/K/L no es capricho: es la convención del propio YouTube (retroceder / pausar /
avanzar), así que las manos que ya la conocen no aprenden nada nuevo.

**Tres decisiones que merecen explicación:**

1. **`abrir-ventana` comparte el camino del icono, con su misma limitación.** La
   Fase 0 demostró que la activación de usuario **no viaja** del contexto del
   navegador al documento de la página: `requestWindow()` lanza `NotAllowedError`
   tanto desde el clic en el icono como desde un atajo. El atajo reutiliza
   `abrirPipDesdeElNavegador()` (el cuerpo del clic del icono, ahora extraído y
   parametrizado): intenta abrir y, si Chrome lo niega, **destaca el botón PiP de
   la página** para que el clic real lo dé el usuario. La descripción del comando
   en el manifiesto lo avisa, para no prometer lo que la plataforma no da.

2. **Nació `TOGGLE_PLAY`, un comando nuevo, en vez de reutilizar `PLAY`/`PAUSE`.**
   Quien pulsa el atajo no está mirando la pestaña: no sabe si suena o no. El
   service worker tampoco lo sabe *seguro* — solo tiene una caché del último
   estado, que puede mentir. El único que lo sabe es el `<video>`, así que la
   decisión viaja hasta él: `togglePlay()` le pregunta `paused` y delega en
   `play()`/`pause()` existentes. Sin `<video>`, pulsa el botón de la página, que
   ya es un alternador.

3. **Sin pestaña de YouTube Music, los atajos de reproducción no hacen nada**
   (salvo un `console.info`). La alternativa —crear la pestaña— sería absurda:
   nadie quiere que «pausar» abra una página. `abrir-ventana` sí la crea, porque
   ahí la intención es exactamente ésa, igual que con el icono.

**El error honesto de esta tanda:** la prueba «TOGGLE_PLAY sin `<video>` pulsa el
botón» reventó a la primera con `Cannot read properties of null` — la maqueta
`controles-completos.html` **no tiene** ningún botón que los selectores del
adaptador reconozcan como play/pause. La prueba ahora crea el botón ella misma
(`id="play-pause-button"`, el selector primario) y **asevera la premisa** antes de
actuar (`el adaptador no ve el boton`): si un día la maqueta gana ese botón o el
adaptador cambia de selector, la prueba dirá exactamente qué supuesto se rompió en
vez de fallar con un null críptico.

**Pruebas: 5 nuevas (31 de 31 en verde; solo se corrieron los dos archivos
afectados).** Cuatro de `togglePlay` en `player-controller.test.js` (sonando →
pausa, pausado → reproduce, sin `<video>` → botón, y que el comando llega por
`execute`) con espías sobre `play`/`pause` y `paused` redefinido con
`defineProperty`. La quinta, en `manifiesto-tienda.test.js`, es un puente textual
**en los dos sentidos**: cada atajo del manifiesto debe aparecer citado en el
service worker, y cada atajo que el service worker escucha debe estar declarado en
el manifiesto. Una regla en dos archivos no es una regla, son dos; esta prueba las
vuelve a atar.

**Mutación dirigida: 5 de 5 muertas.** Invertir la decisión de `togglePlay` → 2 en
rojo; quitar la rama sin media → 1; quitar el `case TOGGLE_PLAY` → 3; renombrar un
atajo **solo** en el service worker → 1; renombrarlo **solo** en el manifiesto → 1.
Las dos últimas son el puente haciendo su trabajo: cualquiera de los dos lados que
se mueva sin el otro, se enciende. Archivos restaurados y verificados con `diff`.

**Lo que ninguna prueba de este proyecto puede verificar:** que Chrome dispare de
verdad los atajos y que `Alt+Shift+J/K/L/P` no choquen con otra extensión o con el
sistema. Eso solo se comprueba en un Chrome real, en
`chrome://extensions/shortcuts`. Queda anotado en la validación manual pendiente.
