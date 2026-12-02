# Estado que se muestra y estado que no

"Me gusta" se lee del atributo `like-status` del renderer (`LIKE` / `DISLIKE` /
`INDIFFERENT`): es independiente del idioma, así que se refleja con confianza.

**Aleatorio** no tiene equivalente: nadie expone su estado. El adaptador devuelve
`undefined` y la ventana flotante se abstiene de pintar el botón como activo. Es una
decisión deliberada: preferimos no mostrar estado a mostrar uno inventado que además
no cambiaría al pulsar.

**Repetir** sí se puede saber, pero no donde lo estábamos buscando. Ver más abajo.

## El botón de repetir que nunca se encendía (y el fixture que yo mismo inventé)

El reporte fue exacto, como siempre:

> «se oprime el botón de repetir pero no sé si está activo o no, el de aleatorio sí
> porque cambia de canción»

Es decir: la orden llegaba —la canción se repetía— pero el botón no lo contaba. Y el
usuario supo separar las dos cosas: de aleatorio no se queja de que no se vea, se
conforma con deducirlo del cambio de canción.

Este proyecto tenía escrito, en esta misma sección, que el estado de repetir **no se
podía saber**. Era mentira, y llevaba meses ahí. La escribí yo, y encima la
"comprobé": en `tests/fixtures/controles-completos.html` el botón de repetir era

```html
<button class="repeat" aria-label="Repetir uno" aria-pressed="true"></button>
```

Ese HTML **nunca existió en YouTube Music**. Me lo inventé al escribir el fixture, con
la forma que me pareció razonable, y a partir de ahí las pruebas daban por buena una
lectura del estado que en el navegador no funcionaba jamás. Un fixture inventado no es
una prueba: es la misma suposición escrita dos veces, una en el código y otra en el
test, dándose la razón mutuamente.

`tools/diagnostico/diagnostico-relevo.js`, ejecutado en la página real con música sonando, lo
zanjó en tres líneas:

```
boton de repetir: yt-icon-button | atributos: {class: 'repeat style-scope ytmusic-player-bar', title: 'Repetir una', label: 'Repetir una'}
aria-pressed: null
cambio 1 en repetir: en el BOTON: {title: '"Repetir una" -> "No repetir"'} en la BARRA: {repeat-mode: '"ONE" -> "NONE"'}
```

Tres hallazgos de golpe:

1. No es un `<button>`, es un `yt-icon-button`.
2. Su `aria-pressed` es `null` **siempre**. La ventana flotante hacía exactamente lo
   correcto con lo que le llegaba —abstenerse—, y por eso el botón no se encendía
   nunca. El defecto no estaba en la ventana, estaba en la lectura.
3. El estado real vive en `ytmusic-player-bar[repeat-mode]`, y **no está traducido**.
   El `title` del botón sí lo está (`"Repetir una"`, `"No repetir"`), que es justo por
   lo que se había descartado como fuente.

Siguiendo el ciclo completo del observador: `"ONE" -> "NONE" -> "ALL" -> "ONE"`.

## Repetir no es un interruptor, son tres posiciones

Ese ciclo obliga a un cambio de fondo. `repeatOn: true/false` no puede representar
tres estados: con un booleano, «repetir toda la lista» y «repetir esta canción» son el
mismo *encendido*, y el usuario sigue sin saber qué va a pasar cuando acabe la
canción — que es exactamente la pregunta que hacía al pulsar.

Así que el estado publica las dos cosas:

```js
const repeatMode = Adapter.getRepeatMode();   // "NONE" | "ALL" | "ONE" | undefined
...
repeatMode,
repeatOn: repeatMode === undefined ? undefined : repeatMode !== "NONE",
```

Una sola lectura para los dos campos, a propósito: leer dos veces permite que el modo
cambie entre medias y que el estado se contradiga a sí mismo (`repeatMode: "ALL"` con
`repeatOn: false`). `repeatOn` se conserva porque es lo que ya consumía el resto del
código, pero es un resumen derivado, nunca una fuente.

En la ventana, cada posición se pinta distinta —glifo, `title` y `aria-label`—:

| `repeat-mode` | Glifo | Texto | `aria-pressed` |
| --- | --- | --- | --- |
| `NONE` | 🔁 | Repetir: desactivado | `false` |
| `ALL` | 🔁 | Repetir: toda la lista | `true` |
| `ONE` | 🔂 | Repetir: esta canción | `true` |
| desconocido | 🔁 | Repetir | *(sin atributo)* |

El `aria-label` acompaña siempre al `title`: quien no distinga 🔁 de 🔂 necesita que su
lector de pantalla se lo diga. Y la última fila es la regla que ya tenía el proyecto y
que **no** se pierde con el cambio: si YouTube Music deja de exponer el modo, mejor un
botón sin estado que un botón afirmando «apagado» sin haberlo comprobado. El color de
acento lo pone el CSS con `.ytmpip-icon-button[aria-pressed="true"]`, y eso se mira en
`tools/vista-previa.html`, no en las pruebas.
