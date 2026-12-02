# La letra a la par de Better Lyrics (la tanda BB)

El autor, con una captura: «en vivo va una línea adelante y nosotros no
hemos pasado a esa línea», como medio segundo. Dos causas, las dos medidas.

**El reloj de la página.** `TrackTimeline` calcula el tiempo de la canción
como `currentTime - desplazamiento`, y el desplazamiento sale de restar el
deslizador de YouTube Music. Medido en music.youtube.com con Playwright
(2026-10-21): el deslizador da **segundos enteros y llega tarde**. Pasó a 1
con el `<video>` en 1,267, a 2 en 2,088, a 3 en 3,139, a 4 en 4,213 y a 5
en 5,307. Cada lectura da el desplazamiento de verdad **más** un error de
0,09 a 1,3 s, nunca menos. El código se quedaba con la **primera** lectura
y la conservaba toda la canción: hasta 1,3 s de atraso fijo. Ahora se queda
con la **más pequeña** vista, que a los pocos segundos ronda los 0,1 s. Solo
baja, así que el contador nunca retrocede. Las lecturas con el medio
saltando (`seeking`) no cuentan: ahí el deslizador puede ir por delante.

**El adelanto de Better Lyrics.** En su código (3.0.0, leído del disco)
Better Lyrics suma `--blyrics-timing-offset: 0.115s` al tiempo: enciende
cada línea 0,115 s antes de su `data-time` (0,150 s con la letra por
palabras). La ventana usa el mismo adelanto (`ADELANTO_LETRA`).
