# El halo late desde el principio (la tanda AM)

Lo reportó el autor con la 1.2.0: «cuando coloco el pip el halo responde,
pero no está funcionando con los bajos, me toca pulsar el botón nuevamente
para que funcione correctamente». Era la **regla del gesto** de la tanda J.
El latido es una preferencia guardada, y se razonó que al abrir la ventana
«no hay gesto que valga». Un AudioContext sin gesto nace suspendido, así que
el halo salía FIJO hasta el primer clic que tocara el audio. Por eso
funcionaba tras apagar y encender el ✨.

El razonamiento era media verdad. Chrome no exige un gesto *ahora*: le basta
con que la página haya tenido **alguno** (la activación «pegajosa»,
`navigator.userActivation.hasBeenActive`). Para abrir la ventana el usuario
acaba de pulsar el botón PiP, porque `requestWindow` lo exige, y casi
siempre le dio a reproducir antes. Ahora `paginaConGesto()` desbloquea el
latido igual que un clic de la sesión. Si el navegador no tiene la API, o la
página nunca tuvo un gesto, manda la regla de antes. El contexto del
analizador vive en la página (`audio-spectrum.js`), que es la activación que
cuenta.

Tres pruebas nuevas en `pip-halo.test.js`: el caso reportado, la página sin
ningún gesto, y que el gesto no haga latir un halo en modo fijo. Mutación
(`tools/mutar/mutar-tanda-am.js`): 3 de 3, con 2 de 3 recuentos exactos en la
primera pasada y refijada por escrito. **No medido en vivo**: abrir la
ventana con el halo en latido en Chrome de verdad.
