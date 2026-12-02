# La fase 0: el sitio real, por fin delante

Toda la extensión se había construido contra fixtures que imitaban a YouTube
Music; la fase 0 era ponerla delante del original. Se hizo con la extensión
cargada de verdad en Chrome, música sonando de verdad, y el DOM vivo
interrogado selector por selector.

**El mapa de selectores, confrontado entero.** De las 24 claves del
adaptador, 22 atinan con su selector de máxima prioridad en el DOM de hoy.
Las dos fuentes de tiempo coinciden entre sí y con el `<video>` (`1:52/3:53`
= deslizador `112/233` = `currentTime` 113). **Repetir y aleatorio, los que
llevaban el aviso de «SIN VERIFICAR contra HTML real», quedan saldados**:
`.repeat` y `.shuffle` existen tal cual. Y la cola respondió las cuatro
preguntas de `diagnostico-cola.js`: 78 elementos en el DOM **con el panel
cerrado** (la cola vive siempre, no a ratos), el `[selected]` presente y
coincidiendo exacto con la barra, y título y byline legibles donde se buscan.
`like-status="INDIFFERENT"` confirmó en vivo la señal sin idioma.

**La ventana flotante real, sobre el sitio real.** El clic del usuario en el
popup la abrió (la activación de usuario vía `chrome.scripting.executeScript`
funciona). Desde dentro se verificó lo que jsdom solo pudo fingir: el velo
local con sus números de producción (mini redefiniendo el relleno a −5/−8,
`z-index: −1`, degradado 0.78 — y el veredicto a ojo del usuario: «se ve
bien»); la región `aria-live` **vacía al abrir** (la canción que ya sonaba es
«la primera» y calló como debe); y el circuito entero de los mandos: el clic
en «siguiente» **de la ventana** movió la página real, la cola pasó su
`[selected]` del 6 al 7, y la región anunció «Ahora suena Ganjah en mi
habitación, de Zona Ganjah» — el anuncio validado con NVDA en el banco,
ahora visto en producción. Repetir cerró su ciclo completo desde la ventana
(`NONE → ALL → ONE → NONE`, el atributo `repeat-mode` de la barra real
respondiendo a cada clic) y quedó exactamente como estaba.

**El préstamo del `<video>`, la prueba que jsdom jamás pudo montar.** Con un
videoclip de verdad (`OMV_PREFERRED`): el `<video>` apareció dentro de la
ventana en su `ytmpip-video-slot`, reproduciendo, y **ausente de la página**;
al cerrar la ventana volvió a su padre original (`html5-video-container`, no
al contenedor de último recurso), sonando sin corte (segundo 82 al cerrar →
87 en la página), sin congelarse y pintado a tamaño completo.

**El hallazgo que pedía arreglo: las pestañas ya son cuatro.** «A
continuación · Letra · **Comentarios** · Relacionado» — y «Comentarios» entró
DESPUÉS de la de letras, así que la vieja lógica posicional (`headers[1]`)
seguía funcionando **de pura suerte**. Peor: ninguna cabecera lleva
`aria-label`, o sea que el «refuerzo» documentado estaba muerto (0 de 4
selectores de `lyricsTab` encuentran nada). El arreglo: `getLyricsTab()`
ahora busca por TEXTO («Letra»/«Lyrics», regex anclada y sin distinguir
mayúsculas) entre las `.tab-header` de la página del reproductor —texto
siempre atado a estructura, nunca suelto, como manda la regla de la casa— y
solo cae a la posición cuando el idioma no se reconoce. Confrontado con el
DOM vivo antes de fiarse: elige «Letra», el mismo elemento que la ruta
vieja, o sea que hoy nada cambia y el día del reordenamiento nada muere.
Los recuentos de su tanda están arriba.

**Lo que queda honestamente fuera.** El mensaje de «letra no disponible»
(`lyricsMessage`) sigue sin verse en vivo: no sonó ninguna canción sin letra.
Y **aleatorio no se pulsó a propósito**: existe, está en la ventana y su
selector es el mismo patrón que el de repetir (que sí cerró su ciclo), pero
pulsarlo reordena la cola del usuario y eso no se deshace — validar no es
excusa para desordenarle la música a nadie.
