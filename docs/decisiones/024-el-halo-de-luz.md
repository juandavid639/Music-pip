# El halo de luz (la tanda J: el borde que puede latir con la música)

La idea llegó en una imagen: el usuario enseñó un arte generado por IA
con la ventana rodeada de un resplandor y preguntó si ese efecto se
podía tener. La respuesta corta es «por dentro sí, por fuera no»: la
ventana del Document Picture-in-Picture es un **rectángulo opaco del
sistema operativo** — fuera de su borde no hay lienzo donde pintar, así
que el resplandor exterior de la imagen es físicamente imposible. Lo
que sí se puede es un **halo interior**: una capa fija pegada al borde
con una sombra `inset` del color de acento del tema, que baña la
cabecera y los mandos como haría un marco de verdad.

**Tres respuestas, dos claves.** El usuario pidió «personalizado, por
defecto fijo, y desde la ventana también». La página de Preferencias
ofrece un desplegable de tres: *Apagado / Fijo (una luz quieta) /
Latiendo con la música*. Pero en storage son **dos claves** —
`haloPreference` (si se ve; `shown` de serie) y `haloMode` (cómo se ve;
`fixed` de serie) — porque el botón ✨ de la ventana solo enciende y
apaga, y si apagar borrara el modo, quien eligió «latiendo» y apaga un
rato recibiría otra cosa al volver a encender. Es el mismo reparto que
`equalizer`/`equalizerLast`. En Preferencias, elegir «Apagado» escribe
solo el interruptor y el modo dormita debajo, intacto.

**El tercer cliente del analizador.** El latido reutiliza `leerPulso`
—la medición de graves del 💓, con su misma justificación medida— pero
escribe una variable CSS **propia**, `--ytmpip-halo-golpe`: si
escribiera `--ytmpip-pulse`, encender el halo en modo latido pondría a
bailar la carátula con el 💓 apagado. En el fotograma la FFT se lee
**una sola vez** y sirve a los dos. En `pip.css` el golpe va **al
cuadrado** en la opacidad, por la misma medición que el pulso de la
carátula: la señal pasa el 70 % del tiempo por encima de 0.2, y en
lineal eso es un parpadeo nervioso, no un latido.

**La regla del gesto, que es lo único de verdad nuevo.** El halo es el
primer cliente cuyo latido es una *preferencia guardada* en vez de un
clic de la sesión, y ahí choca con la regla del `AudioContext`: sin un
gesto del usuario nace suspendido, y conectarse al abrir daría un
latido clavado en cero que parece roto. La solución es la bandera de
sesión `gestoEnSesion`: un latido guardado **sale fijo** y arranca con
el primer clic que toque audio (✨, 💓 o 📊 — cualquiera vale, porque
cualquiera despierta el mismo contexto). El gesto no se hereda entre
ventanas ni se persiste. Y con la letra en grande el halo queda fijo
(mantener la conexión enseñaría el canvas del espectro debajo de la
letra, la regresión documentada), pero el contexto **no se suelta**:
cuenta el *deseo* (`haloQuiereLatir`), no el hecho (`haloLate`), porque
soltar el contexto gastaría un gesto que el usuario ya pagó. En
Spotify, sin `captureStream`, el latido guardado no puede cumplirse y
el halo se queda fijo sin desaparecer: fijo es exactamente lo que allí
se puede prometer.

**La trampa que cazó la primera pasada de la batería.** Cuatro pruebas
rojas de estreno, y el culpable era el arnés, no el código: aplicaba el
modo latido llamando a `applySettings` directamente, pero la caché de
Settings nunca lo aprendía — y `guardarPreferenciaHalo` notifica **con
la caché**, así que el primer clic del ✨ repintaba «fixed» encima de un
latido que solo existía en el aire. Es la misma trampa ya documentada
en la tanda H (la suscripción corre antes que la caché) vista desde el
otro lado. El arreglo fue de fidelidad: el banco ahora **siembra el
almacén y pasa por `Settings.load()`**, que es como el modo llega en la
ventana de verdad.

**El cero enmascarado.** Al preparar los mutantes apareció un hueco: el
cero que apaga la luz al desactivar el halo vive en dos sitios
(`sincronizarEspectro` y la cortesía de `pararAnimacion`), y en todas
las pruebas el apagado también paraba la animación — un mutante que
borrara el cero de `sincronizarEspectro` sobreviviría. La prueba
«apagar el halo CON LA CARÁTULA LATIENDO» cierra el hueco: el 💓
mantiene viva la animación, `pararAnimacion` no corre, y el único cero
posible es el del apagado en sí.

**Las pruebas.** `pip-halo.test.js` (15): la preferencia y el botón, la
regla del gesto entera (guardado sin clic = fijo; el propio ✨ como
gesto; el 📊 desbloquea y comparten UN analizador), variables separadas
en ambos sentidos, los apagados (a mitad de golpe, con la carátula
latiendo, con la letra en grande, en Spotify), la decisión visual leída
de `pip.css` (sombra interior de acento, opacidad con el golpe, sin
robar clics, y el bloque de menos movimiento que anula la fuerza), y el
icono propio. En `opciones-ecualizador.test.js` (+2, junto a los
vecinos de sitios): la traducción tres-respuestas↔dos-claves de la
página, con el «off» que no borra el modo. Y el viaje de ida y vuelta
de `settings.test.js` aprendió las dos claves nuevas, lejos de su valor
de serie a propósito.

**Las mutaciones: once mutantes, once muertos, dos confesiones.**

1. `haloQuiereLatir` sin `gestoEnSesion`: predije 3, cayeron 3, las
   tres exactas (la regla del gesto, el caso pedido por el recuento de
   contextos, la letra en grande por el contexto cerrado).
2. `alguienQuiere` sin `!letraEnGrande`: 1, clavado.
3. `haloLate` sin `conectado`: 3, clavados (gesto, letra, Spotify).
4. Sin el cero del apagado en `sincronizarEspectro`: **confesión —
   predije 1 y cayeron 2**. «Y al revés» también murió, porque su
   «0.000» solo lo escribía la línea mutada: en ese flujo la animación
   nunca se para y la cortesía de `pararAnimacion` jamás corre. Mejor
   cobertura de la que supe predecir.
5. El halo escribe `--ytmpip-pulse`: 6, los seis exactos.
6. `desconectar` ignorando el deseo del halo: 1, clavado.
7. El ✨ sin `gestoEnSesion = true`: 4, los cuatro exactos.
8. `guardarPreferenciaHalo` sin `notify()`: **confesión — predije 2 y
   cayeron 3**. «Con la carátula latiendo» murió por la misma vía que
   «apagar a mitad»: sin aviso el apagado nunca llega a
   `sincronizarHalo` y el borde sigue latiendo.
9. Opciones, guardar «off» por la rama de encendido: 1, clavado (y
   habría escrito `haloMode: "off"`, un modo que no existe).
10. Opciones, cargar ignorando el apagado guardado: 1, clavado.
11. El bloque de menos movimiento borrado de `pip.css`: 1, clavado.

Restaurado todo: **838/838** la suite (821 + 15 del halo + 2 de
opciones) y el ZIP reempaquetado. Queda **sin medir en vivo** el primer
encendido del latido en la ventana real: la regla del gesto está
razonada sobre la especificación del `AudioContext` y el patrón ya
medido del 💓/📊, pero el primer clic real del ✨ en modo latido es esa
medición.
