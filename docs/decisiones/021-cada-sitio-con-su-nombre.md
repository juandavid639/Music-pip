# Cada sitio con su nombre (la tanda G: Preferencias y menú dejan de decir «YouTube Music» en todas partes)

La extensión empezó siendo de YouTube Music y los textos se quedaron
ahí: el menú de la barra decía «Conectado a YouTube Music» también
sobre una pestaña de Spotify, y la página de Preferencias ofrecía
ajustes de vídeo y ecualizador sin avisar de que en Spotify no
funcionan (no por pereza: el DRM y la ausencia de `<audio>`/`<video>`
en su DOM están medidos y documentados en las tandas anteriores). Nada
de esto daba error; simplemente mentía en voz baja.

**El menú.** El estado ahora viaja con `siteName`: el lector de
metadatos le pregunta al registro de adaptadores
(`YTMPip.Adaptadores.activo().nombre`), que ya obligaba a cada
adaptador a declarar su nombre humano desde la tanda D (fue lo que
arregló el «Volver a YouTube Music» sobre Spotify). El campo va
**fuera de `stateSignature`** a propósito, como `nativePipAvailable`:
el sitio no cambia en la vida de una página, no hay nada que
«detectar». Sin nombre (un estado viejo, un registro sin exponer) el
menú cae a «Conectado» a secas: genérico antes que inventado. Las
claves `buscando_ytm`, `conectado_a_ytm` y `ytm_no_encontrado` se
renombraron a sus versiones sin sitio (`buscando_musica`,
`conectado_a_sitio` con `$1`, `musica_no_encontrada`) en ambos
catálogos.

**Las Preferencias.** Tres piezas:

- **Chips de sitio** («YouTube · YouTube Music» en Vídeo, EQ y Barras;
  «YouTube Music · Spotify» en Letra). Son nombres propios y por eso
  **no llevan `data-t`**: solo se traduce el tooltip
  (`donde_funciona`). Debajo de EQ y Barras va la razón medida
  (`nota_sin_audio`): en Spotify el sonido no está al alcance de la
  página, así que no hay nada que tocar ni medir.
- **La tarjeta «Sólo en Spotify»**: le pone cara a `canvasPreference`
  (el fondo Canvas del botón 🌌, que hasta ahora solo se alternaba
  desde la ventana; la clave y su saneado ya existían en settings.js) y
  cuenta lo del PiP nativo 🎬 (`nota_pip_nativo`): el vídeo cifrado no
  se puede pintar en la ventana, pero el vídeo flotante del navegador
  sí puede con él.
- **Textos viejos corregidos**: la ayuda de Letra ya no promete la
  pestaña solo «cuando YouTube Music tiene la letra», el aviso del EQ
  dice «la pestaña de la música» y el vacío de la cola de la ventana
  dice «la página» en vez del sitio concreto.

De propina se arregló un selector muerto que la propia batería de la
página cazó (`ninguna regla del <style> apunta a una clase que no
existe`): la regla `.ytmpip-sitios + .ytmpip-fila` no casaba con nada
porque los chips de tarjeta llevan SIEMPRE su nota debajo; se quitó esa
mitad y quedó solo `.ytmpip-nota-sitio + .ytmpip-fila`.

**Las pruebas nuevas (8).** Dos del menú (la frase con el sitio de
verdad, comprobada con `strictEqual` contra el catálogo real para que
un «Conectado a Spotify undefined» no pase; y el respaldo genérico sin
nombre), tres del lector (`siteName` con fixture de YTM, con fixture de
Spotify y su URL, y `undefined` sin registro, sin que reviente el resto
de la lectura), y tres de la página de opciones: el viaje de ida y
vuelta de `canvasPreference` (con «hidden» al abrir, que no es el de
serie: solo el que no es de fábrica demuestra que se lee el storage), el
arranque en el valor de serie, y **los chips cotejados contra los
`nombre` que declaran los tres adaptadores** leyendo sus fuentes, para
que la errata «Youtube Music» no viva en silencio.

**Las mutaciones: siete mutantes, siete muertos, recuentos exactos y
sin confesiones.**

1. `readSiteName` devuelve siempre `undefined`: 2, clavado (la prueba
   del «sin registro» sobrevive a propósito: espera `undefined`).
2. `siteName` fuera del estado: 2, clavado.
3. El menú sin la rama del sitio (siempre «Conectado»): 1, clavado.
4. El menú sin el respaldo genérico (siempre `conectado_a_sitio`): 1,
   clavado — y la prueba vieja de `/Conectado/i` sobrevivió como
   estaba predicho, porque «Conectado a » también le casa.
5. `canvasPreference` sin cargar del storage: 1, clavado.
6. `canvasPreference` sin guardar: 1, clavado.
7. La errata «Youtube Music» en un chip del HTML: 1, clavado.

Restaurado todo: **814/814** la suite.
