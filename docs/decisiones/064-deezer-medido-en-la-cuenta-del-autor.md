# Deezer, medido en la cuenta del autor (la tanda AW)

Deezer pide sesión iniciada. El guion de consola
(`tools/diagnostico/diagnostico-deezer.js`) funcionó, pero su resultado no
llegó a pegarse en el chat. El autor propuso que lo midiera yo, y se midió
en su Chrome con Claude en Chrome, en su sesión y en una pestaña nueva:
solo se leyó la barra y se reprodujo y pausó una canción. **Favoritos no
se pulsó**, porque cambiaría su cuenta. Su cuenta no tiene Premium, así que
Deezer da **avances de 30 segundos**; el adaptador lee lo que haya.

- **Ni `<audio>` ni `<video>` en el DOM**: sin ecualizador ni barras.
- **El estado va en el `data-testid`**: `play_button_pause` mientras
  suena, `repeat_button_off` → `all` → `single`,
  `shuffle_play_button_off`/`on`, `add_to_favorite_button_off`. Los
  `aria-label` **describen la acción siguiente** («Repetir esta canción»
  cuando ya repite la lista): leer el estado de ahí sería leerlo al revés.
- El progreso es un `<input type=range>` en segundos, y «remaining_time»
  enseña la duración, pese al nombre. La carátula ya viene a 500×500.
- Los artistas son enlaces seguidos y separados por comas sin espacio. El
  adaptador devuelve un `<span>` aparte con «, » entre ellos.
- **Saltar** costó tres intentos medidos. Escribir el range con el setter
  nativo e `input`/`change` (lo que sirve en Spotify) **no salta**. Un clic
  sintético en la barra (lo que sirve en SoundCloud) **tampoco**. Salta la
  secuencia de arrastrar: pulsar, escribir el valor y **soltar** (17 → 7).
  Deezer confirma el salto al soltar.
- El volumen y la cola solo existen con su panel abierto, así que no se
  ofrecen.
- Favoritos se lee del testid. El final `_on` se infiere del `_off`
  medido; **no se midió**.

Es un sitio opcional más en `SITIOS_OPCIONALES` (`www.deezer.com`), con su
nota en Preferencias. Todo lo de la tanda AV (registro en marcha, recursos
de la ventana y tarjeta) lo cubre sin una línea nueva fuera del adaptador.
Política y ficha nombran a los dos sitios opcionales.
`tests/fixtures/deezer-sonando.html` reproduce lo medido.
`adaptador-deezer.test.js`: 6 pruebas. Mutación
(`tools/mutar/mutar-tanda-aw.js`): 7 de 7. Un mutante, el que lee repetir
del `aria-label`, cayó en dos pruebas y no en una, con razón: apagado, el
label dice «todas». Se refijó por escrito.

**No medido**: la extensión de verdad en Deezer (activar el permiso, abrir
la ventana con el botón PiP de la página y usar sus mandos).
