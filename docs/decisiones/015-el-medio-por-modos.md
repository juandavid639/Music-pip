# El medio por modos (`medioEscribible` deja de ser un veto)

**El suelto que motivó la tanda.** En el modo video de Spotify hay un
`<video>` real, medido en vivo (ver «El modo video, medido después»):
`blob:`, la pista entera, colgado de `data-testid='video-player-npv'`, con
DRM. El adaptador seguía contestando `null` en `getMediaElement()` y la
ventana escondía volumen, silencio, velocidad y saltos — mandos que en ese
modo SÍ podrían funcionar, porque el DRM protege los bytes, no las
propiedades: escribir `currentTime`, `volume` o llamar a `pause()` sobre
un elemento cifrado funciona; lo que rompe es ADOPTARLO en otro documento
(la sesión de claves muere y la pantalla queda negra).

**La decisión, en dos piezas.**

- **El adaptador** (`spotify-adapter.js`): `getMediaElement()` devuelve el
  `<video>` anclado a `video-player-npv` cuando existe, y `null` en modo
  audio, que sigue siendo la verdad medida (cero medios). El ancla no es
  adorno: un `querySelector('video')` a secas devolvería el Canvas, el
  bucle mudo que este adaptador lleva prohibido entregar desde su primera
  medición. El préstamo NO cambia: `getPageMediaElement()` y
  `getReplacementFor()` siguen en `null` (`videoPrestable: false`, por
  cifrado medido), y las puertas de Web Audio no necesitan enterarse
  porque espectro y grafo ya exigen `!mediaKeys` por su cuenta.
- **La ventana** (`pip.js`): `medioEscribible: false` pasa de VETO a «SIN
  GARANTÍA, compruébalo». `medioEscribibleAhora()` pregunta en orden:
  capacidad declarada `true` → `true` SIN mirar el DOM (la promesa
  anti-parpadeo de YouTube Music, donde el `<video>` puede faltar un
  instante en cada cambio de pista); declarada `false` → se pregunta por
  el medio VIVO. Y se re-consulta en el latido de 300 ms de la línea de
  tiempo, porque en Spotify el medio va y viene POR PISTA: a un video
  musical le puede seguir una canción de audio, y unos mandos escondidos
  de una sola vez al montar se quedarían mintiendo al primer cambio.

**Las pruebas** (ocho, una de ellas ya existente): el fixture nuevo
`spotify-video.html` calca el de siempre más el bloque `npv`, con el
Canvas señuelo PRIMERO en orden de documento para que el ancla tenga algo
que ganar. En el adaptador, el medio de modo video es el anclado y no el
Canvas (y el préstamo sigue en `null`); el modo audio lo vigila la prueba
que ya existía. En el controlador, `SET_VOLUME` escribe sobre el medio
real y no sobre el Canvas, `PAUSE` pausa el medio SIN tocar el alternador
(la otra mitad de la regla del clic ciego) y `SEEK_TO` escribe
`currentTime` directo (desplazamiento ≈ 0: el `<video>` lleva la pista
entera, no la cola encadenada de YouTube Music). En la ventana, el modo
video muestra los cinco mandos y habilita el arrastre de la barra; quitar
el bloque `npv` y dar un latido los re-esconde; y la gemela anti-parpadeo:
YouTube Music sin `<video>` ni un instante NO esconde nada, porque la
capacidad declarada `true` es la promesa de que vuelve.

**Las mutaciones, con confesión de recuentos.** Cinco mutantes, cinco
muertos, y los recuentos comprometidos en la propuesta (5/2/1/1/1) se
quedaron CORTOS: se recalcularon sobre la batería ya escrita —la prueba
del latido lleva una premisa de arranque que también muere, y la suite
vieja del modo audio y del clic ciego vigila el mismo selector— y
salieron clavados los cinco: `getMediaElement()` devolviendo `null`
siempre, 6 fallos; el selector SIN ancla, 11 fallos (el Canvas envenena
hasta las pruebas del clic ciego: `isPagePlaying` decía «sonando» mientras
el falso medio decía «pausado»); `medioEscribibleAhora` sin la rama viva,
2; el orden invertido (mirar el DOM siempre), 1 — solo el anti-parpadeo lo
distingue; y quitar `aplicarCapacidades()` del latido, 1. Que la
predicción vieja fallara y la recalculada no se anota entero: los
recuentos se predicen sobre pruebas escritas, no sobre pruebas imaginadas.

**Lo que la tanda NO hace**: prestar el video (DRM), encender
`videoPrestable` o `audioGrafo`, ni tocar `TrackTimeline`, que ya era
genérico (con desplazamiento ≈ 0 en Spotify las cuentas salen solas). La
ventana sigue mostrando la carátula en modo video: lo declarado, no una
regresión.

**La regresión que la tanda SÍ trajo, vista por el usuario.** Tras
recargar, el usuario mandó una captura con el botón 🖼 de la cabecera
rodeado en rojo: «modo video sigue sin funcionar». El botón era el
fallo: `hasVideo` se calcula mirando `videoWidth` del medio, y al
devolver `getMediaElement()` el video del modo video, pasó a `true` — y
`syncVideoMode` ofreció el conmutador carátula/vídeo de un video que el
préstamo jamás podrá adoptar (`getPageMediaElement()` es `null` por DRM:
adoptar rompería la sesión de claves). Un botón a la vista que no puede
hacer lo que ofrece es la mentira exacta que el interruptor de
capacidades prohíbe, con agravante: el rol «letra en grande» del mismo
botón desaparecía por darle prioridad al video imposible. El arreglo es
una puerta en la única dueña de la regla: `syncVideoMode` exige ahora
`hasVideo` Y `capacidad("videoPrestable")` — `hasVideo` dice la verdad
de la PÁGINA (la pista trae imagen), `videoPrestable` la de la VENTANA
(ese video se puede adoptar aquí), y desde esta tanda en Spotify
discrepan. Tres pruebas nuevas: Spotify modo video no ofrece el
conmutador, la gemela de YouTube Music con el mismo `hasVideo` sí lo
ofrece, y la red de seguridad (sin capacidades publicadas la puerta no
cierra: solo veta el `false` declarado). Tres mutantes, tres muertos con
los recuentos clavados: quitar la puerta, 1 fallo; invertirla, 3; acceso
directo estricto saltándose `capacidad()`, 1 — solo la red de seguridad
distingue «no publicado» de «true». Y la respuesta honesta al reporte
original queda escrita: la IMAGEN del video no va a verse en la ventana,
ni con este arreglo ni con ninguno — es el DRM medido, no un pendiente.
