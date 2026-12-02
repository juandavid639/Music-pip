# La página de bienvenida (la tanda AR)

Primera de las mejoras elegidas para la siguiente versión (2026-10-08).
También eligió las 4, 6, 8, 9 y 10 de la lista, y aparcó «escuchar juntos».

**Por qué.** El clic en el icono no puede abrir la ventana: Chrome no le pasa
la activación a la pestaña (ver «Decisión técnica importante»). Lo primero
que hace quien instala es pulsar el icono, así que si nadie le cuenta que la
ventana se abre con el botón PiP de la propia página, ve un menú, no ve
ninguna ventana y desinstala. `src/bienvenida/` se lo enseña en tres pasos:
abre tu música (con enlaces a los tres sitios), pon una canción y pulsa el
botón PiP. El botón aparece dibujado con las mismas medidas y colores que el
de verdad. También explica que el icono abre el menú y cómo fijarlo.

- Se abre **solo al instalar** (`onInstalled`, `reason === "install"`) y
  nunca al actualizar. Si no se puede abrir, la extensión sigue igual.
- Los textos van por el catálogo, en inglés o en español, y se comprobaron
  en el panel en los dos idiomas y a 375 px.
- La prueba de localización **descubre** ahora todas las páginas de `src/`
  en vez de listarlas a mano. La lista tenía tres y se había quedado sin
  `vista-previa.html`, que se excluye por nombre porque es un marco sin
  texto propio.
- El zip suma dos archivos.

Mutación (`tools/mutar/mutar-tanda-ar.js`): 2 de 2, exactas.
