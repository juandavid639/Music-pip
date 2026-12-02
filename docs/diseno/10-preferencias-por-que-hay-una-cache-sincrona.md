# Preferencias: por qué hay una caché síncrona

`src/shared/settings.js` mantiene las preferencias en memoria y las precarga al
inyectar el content script. Es obligatorio: `openPip()` **no puede hacer `await`
antes de `documentPictureInPicture.requestWindow()`**, porque cualquier `await`
previo consume la activación de usuario del clic y la llamada falla con
`NotAllowedError`. Por eso el tamaño inicial de la ventana se lee de la caché de
forma síncrona y el resto de ajustes se aplican ya con la ventana creada.

El módulo normaliza todo lo que lee de storage (valores fuera de la lista
permitida, `seekSeconds` fuera de [1, 60] o no numérico) en vez de confiar en el
contenido, que puede venir de una versión anterior del esquema.

Aquí viven también las funciones que **parten y unen** los dos valores que llevan
dentro dos preguntas: `spectrumBars` es `"auto"` **o** un número, `spectrumColor`
es `"accent"` **o** un `#rrggbb`, y la página de opciones los pregunta por
separado. Partir y unir están junto a la normalización, y no en `options.js`,
porque los tres hablan de la misma forma del dato: separados, cambiar el formato
guardado obligaría a acordarse de dos archivos.
