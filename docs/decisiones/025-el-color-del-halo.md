# El color del halo (la tanda K: «accent» o un hex, decidido por la forma)

Con el halo ya en la ventana, el usuario pidió lo único que le faltaba:
elegir **de qué color** brilla. Un solo color para todo el halo —base y
latido—, que fue exactamente lo acordado: se propuso también un color
aparte para el golpe y se descartó.

**Una clave con dos formas, no dos claves.** `haloColor` guarda o la
palabra `"accent"` (el color del tema, lo de siempre) o un `"#rrggbb"`
elegido a mano. Es el mismo patrón que `spectrumColor`: el modo se
deduce de la FORMA de lo guardado, porque una clave para el modo y otra
para el color podrían guardar dos respuestas contradictorias a una
pregunta que solo admite una. A diferencia del espectro, aquí **no hay
`"rgb"`, ni `"source"`, ni paletas**: el halo es una sola luz, no una
fila de barras. Por eso el saneador es propio (`normalizarColorDeHalo`:
`"accent"`, o un hex a minúsculas, o el valor de serie) y **no**
reutiliza `normalizarColor` — el del espectro habría dejado pasar un
`"rgb"` guardado a mano y la variable CSS habría acabado valiendo la
palabra «rgb», que no pinta nada. Ese caso venenoso tiene su prueba.

**La ausencia es el mecanismo.** El CSS del halo pasó de
`var(--ytmpip-accent)` a `var(--ytmpip-halo-color, var(--ytmpip-accent))`,
y `sincronizarHalo` hace una sola cosa nueva: si el color guardado
empieza por `#`, lo escribe en línea sobre la capa; si es `"accent"`,
**quita** la variable en vez de escribir el hex del tema. Copiar el
valor del tema habría sido escribirlo por segunda vez y dejar de
seguirlo al cambiar de tema; sin la variable, la cadena cae sola al
acento. La prueba del CSS se endureció de paso: buscaba
`var(--ytmpip-accent)` y eso es **subcadena del respaldo**, así que
habría pasado igual con la cadena rota; ahora exige la cadena completa.

**Preferencias, con el patrón del espectro.** Bajo el desplegable del
halo hay ahora «Color del halo» con dos respuestas —«El del tema» y «Un
color mío», las MISMAS claves de catálogo que usa el espectro, porque es
la misma pregunta y debe sonar igual en toda la página— y un cuentagotas
que solo aparece con «Un color mío». El cuentagotas escondido nace con
el rojo sugerido (`COLOR_SUGGESTED`, el mismo estreno que el del
espectro) para que abrirlo no enseñe un negro que nadie eligió. Dos
decisiones con motivo: la fila **se ve también con el halo apagado** (el
color es «a qué volver al encender», como el modo), y al guardar «El del
tema» se escribe la palabra `"accent"`, no el hex resuelto. La página
deduce el desplegable de lo guardado con el MISMO `normalizarColorDeHalo`
exportado de settings.js, no con una copia de la regla escrita allí. La
ayuda del halo dejó de decir «del color del tema», que ya no es verdad
siempre.

**Las pruebas** (3 nuevas en `pip-halo`, 2 en opciones, 1 en settings,
más el round-trip de settings que aprende la clave sin ser prueba
nueva):
de serie la capa NO lleva la variable en línea; un color propio la
escribe y volver al tema la QUITA; el camino completo
storage→saneador→capa baja mayúsculas a minúsculas sin pedir gesto
ninguno; opciones carga/guarda en las dos direcciones y estrena el
cuentagotas con el rojo sugerido; el round-trip de settings aprende
`haloColor` (con un hex, lejos del valor de serie) y la basura —incluido
el `"rgb"` venenoso— cae al tema.

**Las mutaciones: 10 mutantes, recuentos comprometidos antes, y por
primera vez en varias tandas SIN CONFESIONES** — los diez cayeron con
los números exactos:

1. El saneador devuelve el crudo en vez del valor de serie: 3, clavados
   (storage vacío, la basura, opciones sin color guardado).
2. Sin `toLowerCase()`: 2, clavados.
3. `normalize()` ignora lo guardado (siempre `"accent"`): 3, clavados.
4. `sincronizarHalo` nunca escribe la variable: 2, clavados.
5. Siempre la escribe (con `"accent"` de valor): 2, clavados.
6. La variable mal escrita (`--ytmpip-halo-colo`): 2, clavados.
7. El CSS sin el respaldo: 1, clavado (gracias a la regex endurecida;
   la vieja no lo habría visto).
8. Opciones guarda siempre `"accent"`: 1, clavado.
9. Opciones nunca deduce «Un color mío» al cargar: 1, clavado.
10. Las líneas de visibilidad del cuentagotas borradas: 1, clavado.

Restaurado todo: **844/844** la suite (838 + 3 de pip-halo + 2 de
opciones + 1 de settings) y el ZIP reempaquetado. Sin medición viva
pendiente propia: el mecanismo es una variable CSS en línea, el mismo
que `--ytmpip-halo-golpe` ya validado en vivo en la tanda J.
