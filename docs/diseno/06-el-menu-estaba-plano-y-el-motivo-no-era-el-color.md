# El menú estaba plano, y el motivo no era el color

El menú de la barra (el *popup*) llevaba desde el principio sin tocar y sin una
sola prueba. La queja fue *"se ve muy plano, nada atractivo"*, y la tentación
inmediata es subirle contrastes y redondear esquinas. El diagnóstico de fondo era
otro: **el menú no tenía nada de la canción salvo dos líneas de texto de 12 px**.
Una carátula de 48 px, un título y un artista del mismo peso, y tres botones
cuadrados idénticos. No es que estuviera mal pintado; es que no había nada que
pintar.

Lo que se le puso:

- **La carátula difuminada de fondo**, la misma idea que en la ventana flotante,
  con su velo degradado encima. Hace dos cosas a la vez: da profundidad —hay algo
  detrás, así que las superficies se ven como superficies— y hace que **el menú
  cambie con la música**, que es de lo que va la extensión. Sin canción se queda
  vacío y vuelve al color plano, que es lo correcto: no hay nada que enseñar.
- **Jerarquía en los tres botones.** Eran tres cuadrados grises del mismo tamaño,
  o sea una jerarquía plana: el menú no decía cuál es el botón que se viene a
  pulsar. Reproducir/pausar es redondo, más grande y del color de acento; anterior
  y siguiente se quedan de acompañamiento.
- **Un punto de estado** junto a la frase de «Conectado a YouTube Music». La frase
  contesta la primera pregunta del menú —*¿me está viendo YouTube Music?*— y era la
  línea que menos se veía, en gris de 11 px. Un color se lee antes que una palabra.
  Va en **verde y no en el rojo de acento**: el acento marca lo *pulsable* en toda
  la extensión, y darle además el significado de «conectado» le pondría dos
  sentidos al mismo color. Y no va solo: al lado sigue la frase, porque un estado
  contado únicamente con color no lo lee quien no distingue ese color, y el punto
  mide 8 px. Por eso mismo el punto es `aria-hidden`: duplicaría lo que ya se dice.

## Dos fallos que llevaban ahí desde el principio

Ninguno de los dos se ve en una captura, ninguno lanza un error en consola, y los
dos salieron al escribirle las primeras pruebas:

1. **`els.artwork.src = state.artworkUrl || ""`.** La cadena vacía no significa
   «sin imagen»: un `src` vacío **se resuelve contra la URL de la página**, así que
   el navegador se pedía `popup.html` a sí mismo como si fuera un PNG y pintaba el
   icono de imagen rota. Se ve justo cuando el menú se abre sin canción, que es la
   primera vez que se abre. Ahora se pone la misma carátula de reserva que usa la
   ventana flotante, y **antes** del primer estado además: el `<img>` nacía sin
   `src` y hasta que contestaba la pestaña se veía el icono roto. Es un parpadeo
   corto, pero es el primer fotograma del menú **cada vez** que se abre.
2. **`disabled` en un botón de cuatro, y sin ninguna regla en la hoja.** Sin
   YouTube Music abierto se apagaba sólo «Abrir ventana flotante». Los tres del
   transporte seguían encendidos, respondían al clic y mandaban un comando a
   ninguna parte: el usuario pulsa «siguiente», no pasa nada, y no hay forma de
   saber si ha fallado él, la extensión o la canción. Y aun apagándolos, en
   `popup.css` **no había ninguna regla para `:disabled`**: el navegador sí impide
   el clic, lo que faltaba era *contarlo*. Un botón que ignora los clics con la
   misma pinta que uno que los atiende es peor que no tener botón. Ahora hay
   opacidad, `cursor: not-allowed` —la opacidad sola se confunde con «todavía está
   cargando»— y los `:hover` llevan `:not(:disabled)`, porque iluminar un botón
   muerto al pasar por encima es la señal contraria a la que se acaba de dar.

## Por qué `popup.css` se parece tanto a `pip.css`

Los nombres y los valores son los mismos a propósito: el menú y la ventana flotante
se abren desde el mismo icono y se ven casi seguidos, así que si uno usara gris
opaco y el otro blanco translúcido parecerían dos programas.

**Esta copia no es la regla duplicada que este proyecto persigue**, y conviene
decirlo porque la frase se parece mucho a la excusa que suele preceder a una: son
dos **documentos** distintos, con dos hojas de estilo, y no hay forma de que el menú
cargue la de la ventana flotante —ni siquiera importándola, porque `pip.css` da por
hecho un `#ytmpip-root` a pantalla completa con escenario, letra y mandos, nada de
lo cual existe allí—. Lo que sí sería duplicar de verdad, y no se hace, es el
**dibujo** de los iconos: salen los dos de `shared/iconos.js`.

Lo que no se ha traído: **el tema claro**. La ventana flotante lo cambia porque lo
guardan las preferencias; el menú no lee preferencias, y hacérselas leer por un
color significaría un `chrome.storage` asíncrono y el menú parpadeando de blanco a
negro al abrirse. Se queda oscuro.

**Queda a ojo**: si con una carátula muy clara el velo degradado basta para que el
texto blanco siga legible. Se eligió el degradado precisamente por eso —media
discografía tiene la portada blanca— pero jsdom no resuelve la cascada y ninguna
prueba de aquí puede contestarlo.
