# Lo que escuchaste (la tanda AT)

La mejora 8 de la lista: un historial que **solo existe si el usuario lo
enciende**. Viene apagado, por decisión del autor: nadie empieza a tener su
escucha anotada por una actualización sin enterarse.

- **Qué es una escucha** (`shared/historial.js`, puro). Una canción cuenta
  una vez cuando lleva 30 segundos sonando, o la mitad si es más corta, como
  hacen los servicios de «scrobbling»; en pausa no cuenta. Si la misma
  canción vuelve a empezar (repetir), puede contar otra vez. Se guardan 90
  días y como mucho 1.000 escuchas.
- **Quién anota**: el service worker, en el mismo camino donde ya guarda el
  último estado. Así solo cuenta la pestaña recordada, y dos pestañas
  sonando no cuentan doble. La marca de la canción en curso vive en
  `storage.session`, como la pestaña recordada, porque el service worker se
  duerme. El interruptor se lee una vez por despertar y lo mantiene al día un
  oyente de storage, igual que la etiqueta del icono.
- **Dos claves nuevas**: `historyPreference` (`off` de serie) es una
  preferencia, así que se exporta y Preferencias la enseña. `listeningHistory`
  es una anotación de este equipo, **fuera de «lo que se aplica»**: si no,
  cada escucha anotada haría releer las preferencias a todas las pestañas. El
  censo de `settings-recargas.test.js` clasifica las dos.
- **Dónde se ve**: `src/historial/` («Lo que escuchaste»), con las más
  escuchadas, los artistas y lo último en 7 días, 30 días o todo, y botones
  para apagar y borrar. Desde Preferencias (una fila con su interruptor y un
  enlace) y desde la pestaña «Ajustes» del menú. Los títulos vienen de las
  páginas de música y se pintan **siempre con `textContent`**: hay una prueba
  con un título que es una etiqueta `<img onerror>`. El menú pasa a medir
  573 px, todavía bajo el tope de 600.
- **La política de privacidad** lo cuenta en los dos idiomas: «una cuarta
  cosa, solo si la enciendes».

Visto en el panel con datos de prueba (página de usar y tirar, borrada).
`tests/unit/historial.test.js`: 12 pruebas. Mutación
(`tools/mutar/mutar-tanda-at.js`): 7 de 7 muertas. En la primera pasada un mutante
estaba **mal hecho**: quitaba una coma y rompía la sintaxis de
`settings.js`, así que caía todo. Se rehízo para quitar la clave, que era el
olvido que se quería probar, y salió exacto.
