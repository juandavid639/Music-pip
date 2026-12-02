# El contador y la barra nunca se contradicen

Reportado desde el uso real: al encadenar automáticamente la siguiente canción,
"el contador sigue ejecutándose y se suma el tiempo a la barra".

Nuestro código no tiene un solo temporizador ni una sola suma — los números salen
tal cual del `<video>`. Lo que sí tenía era esto: la barra se acotaba con
`Math.min(tiempo, duración)` y el contador de texto pintaba el tiempo **crudo**.
Las dos mitades de la misma información se calculaban por separado, así que en
cuanto el reproductor daba un tiempo mayor que la duración, los dígitos subían
mientras la barra estaba clavada en el tope.

Ahora los dos salen del mismo número (`timelineFor`, función pura y probada). Si
la duración es desconocida —`0`, `NaN` o `Infinity`, que es lo que devuelve un
`MediaSource` al que aún no le han fijado la duración— no se arrastra el tiempo
de la pista anterior: se muestra `0:00`. Preferimos decir "todavía no lo sé" a
mentir con seguridad.

Un tiempo *absurdo* (negativo, `NaN`, `Infinity`) también cae a 0. Escribí el
test esperando que `Infinity` se acotara a la duración y falló; repasándolo, el
código tenía razón y el test no: dejar la barra en el tope es afirmar que la
canción ha terminado, y eso no lo sabemos.
