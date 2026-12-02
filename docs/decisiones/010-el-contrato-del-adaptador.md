# El contrato del adaptador (la cimentación multi-sitio)

La petición, literal: «podemos adaptar la extensión a youtube normal y a
spotify». Antes de escribir el segundo adaptador había que nombrar la
interfaz que el primero cumplía sin decirlo. El plan son tres tandas —el
contrato, YouTube normal, Spotify— y esta es la primera: **sin cambio
visible**, pura cimentación.

**Los 36 métodos, contados de verdad.** La interfaz «de unos ~30 métodos»
resultó tener 36 al contarla sobre el adaptador real. El módulo nuevo,
`src/content/adapter-registry.js` (`YTMPip.Adaptadores`), guarda la lista
como `METODOS_DEL_CONTRATO` y `registrar()` la exige entera: un adaptador a
medio escribir muere al cargar la extensión, con un `Error` que nombra el
método que falta, no en el latido número mil cuando el orquestador llame al
que no existe. Y la lista no puede quedarse atrás en silencio: una prueba
recorre los métodos públicos del adaptador de YouTube Music y exige que
todos estén en ella — si mañana un consumidor nuevo empieza a llamar un
método 37, o entra al contrato o la suite lo delata.

**Las siete capacidades: qué TIENE el sitio, no qué devuelve el DOM.**
`letras, cola, repetir, aleatorio, meGusta, videoPrestable, audioGrafo`,
todas obligatorias y booleanas. La distinción importa: `getRepeatButton()`
puede devolver `null` un instante porque la barra aún no pintó, pero
YouTube Music TIENE repetir. Y al revés, hay ausencias que el DOM jamás
confesará: en Spotify el audio viaja con DRM (Widevine), y conectar un
`<video>` con EME a `createMediaElementSource` no falla — **silencia el
sonido**. Ese es el porqué de `audioGrafo`: el día de Spotify, el espectro
y el ecualizador se apagarán por capacidad declarada, no por un error que
nunca llega. La validación también mata la capacidad inventada («aletorio»
en vez de «aleatorio» sería una mentira muda en un rincón que nadie lee) y
el id duplicado.

**La elección por hostname, con red.** Al registrarse cada adaptador se
relee `location.hostname`: gana el primero registrado que lo declare, y si
ninguno coincide, el primero registrado a secas — así los entornos de
prueba y cualquier contexto raro nunca se quedan sin adaptador. El elegido
se publica como `YTMPip.Adapter` (el nombre que todos los consumidores ya
usaban, que por eso no cambió) y sus capacidades como `YTMPip.Capacidades`.
Se publica **el mismo objeto**, no una copia: la mutación que probó a
publicar una copia cayó ante dos pruebas, y con razón de fondo — el
préstamo del `<video>` (`setBorrowedMedia`) vive en la clausura del
original, y una copia partiría ese mecanismo en dos mitades que no se
hablan.

**El cableado, mecánico y confesado.** El registro carga justo antes del
adaptador en el `manifest.json`, en los dos entornos de `tests/helpers/entorno.js`
y en las 25 pruebas que cargan el adaptador con lista propia (27 inserciones:
dos archivos tienen dos listas; hechas con un guion desechable que respetó
sangría y fin de línea de cada archivo y se borró después). Las 709 pruebas
de antes pasaron sin tocar una aserción.

**Lo que queda honestamente fuera.** Nadie CONSUME `YTMPip.Capacidades`
todavía: `pip.js` sigue ocultando botones por `null` (su mecanismo implícito
de siempre) y el interruptor `audioGrafo` espera a la tanda de Spotify.
(Saldado después: ver «El interruptor de capacidades».) Los
adaptadores de YouTube normal y Spotify no existen aún: el falso
«spotify-falso» de las pruebas es un clon del de YTM y solo ejercita el
registro, no sabe nada del sitio real. Y la lección de la fase 0 sigue en
pie para las tandas 2 y 3: los selectores se escriben DESPUÉS de mirar el
DOM vivo, no antes.
