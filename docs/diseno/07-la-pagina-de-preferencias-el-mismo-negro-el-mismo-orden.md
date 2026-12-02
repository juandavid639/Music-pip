# La página de Preferencias: el mismo negro, el mismo orden

El rediseño del menú se hizo leyendo *"la visual del menú"* como el *popup* de la
barra. Lo era, en parte —el propio `popup.html` se llama a sí mismo «el menú» en su
comentario—, pero la queja apuntaba **también** a la página de Preferencias:
*"lo único que vi que no cambiaste fue la visual de la extensión, sigue siendo negra
y el mismo orden"*. Con la captura delante no había ambigüedad. Es la tercera vez
que este proyecto anota lo mismo: **la descripción del usuario era literal y la
interpretación la puso el que leía.**

Lo que había era una **columna de 420 px**: `label` en bloque, `input` y `select` al
100 % de ancho, todo apilado, `<h2>` separados por una raya. Veintitantas filas
idénticas sin jerarquía, en las que buscar «el tamaño de la ventana» costaba lo
mismo que leerlas todas. Lo que se cambió:

- **Tarjetas por tema y un orden nuevo.** *La ventana flotante* (tamaño, colores,
  qué muestra al abrirse, difuminado), *Mientras suena la música* (vídeo, letra,
  salto de los botones), *Ecualizador* y *Barras de sonido*. Antes lo primero de la
  página eran los segundos de salto y el tamaño de la ventana estaba suelto entre
  ellos.
- **Cada ajuste es una fila**: nombre y explicación a la izquierda, mando a la
  derecha. Los desplegables llevan todos el mismo ancho, así que caen en una
  columna: se ve cuántas decisiones hay sin leer ninguna.
- **El acento pasa de `#ff0033` a `#f15a5a`**, que es el del menú y el de la
  ventana. Eran **dos rojos distintos a un clic de distancia**, cada uno escrito en
  su archivo. Es la regla duplicada de siempre en forma de color, y como los tres
  documentos no pueden compartir hoja, lo que se ha puesto es una prueba de texto
  que compara el `--accent` de la página con el `--ytmpip-accent` de `pip.css`: la
  copia se queda, lo que no se queda es que pueda separarse en silencio.
- **El aviso de que el ecualizador no se deshace** ya no es letra gris entre letra
  gris: lleva marco de color. Es lo único de la página que conviene leer *antes* de
  tocar el mando que tiene debajo.
- **El «Guardado.» flota abajo.** Era un párrafo al final de la página, o sea el
  peor sitio posible: los ajustes se guardan solos y el aviso dura segundo y medio,
  así que quien cambiaba el tamaño de la ventana —arriba del todo— **no llegaba a
  verlo nunca**. Confirmar algo fuera de la pantalla es no confirmarlo. No hizo
  falta tocar `options.js`: se apaga solo con `#status:empty`.
- **Las unidades salen fuera del nombre** (`seg`, `%`). «Altura, en % de la ventana»
  era un nombre con una nota a pie metida dentro.

## Dos filas que son una etiqueta, y por qué

«Cuántas barras» y «Tu color» aparecen y desaparecen según lo que se elija arriba, y
`options.js` los esconde por su id: pone `hidden` en la etiqueta y en el campo, que
son los dos únicos elementos que conoce. Mientras la página fue una columna de
mandos sueltos eso bastaba. Con las filas ya no: si la etiqueta y el campo viven
**dentro** de un contenedor de fila, esconderlos deja la fila puesta —su raya, su
relleno y su hueco separando nada—. No es un error de nadie y no sale por consola.

La solución no fue enseñarle a `options.js` un tercer id, sino que **la fila sea la
etiqueta**: un `<label>` puede contener su propio campo. Hay una prueba que lo fija,
porque es justo lo que un futuro *«voy a dejar todas las filas iguales»* desharía
sin enterarse.

## Los textos estaban escritos para el que los escribió

La otra mitad de la queja: *"la descripción que pusiste la dejaste como para verla
yo, que soy el editor; ajústalo para público, más para usuario que para
desarrollador"*. Y era verdad de arriba abajo. «Velocidad de caída (1 lenta — 60
brusca)» es el nombre de un parámetro; «Cómo bajan las barras · con 1 caen despacio
y se ven suaves, con 60 se desploman a cada golpe» es lo que hace. «Se enciende con
el botón 📊 de la ventana flotante; aquí sólo se decide cómo se ve» describe el
reparto de responsabilidades entre dos archivos.

El caso más claro es el aviso del ecualizador, que ya había cambiado dos veces por
mentir y ahora ha cambiado una tercera **sin mentir**: decía *«La entrada baja 11
dB…»*. «La entrada» es como se llama esto por dentro; no es algo que exista para
quien está oyendo música. Ahora dice *«Todo el sonido baja 11 dB para dejar sitio a
lo que has subido»*. Lo que se cuenta es lo mismo —el precio, con su número, sin
prometer volumen—; lo que cambia es quién lo entiende.

Eso obligó a aflojar dos comprobaciones que citaban las frases enteras, y conviene
decirlo porque aflojar una prueba es sospechoso por defecto: ahora se comprueba lo
que el aviso tiene que **contestar** (cuánto cuesta, sin signo, y dónde está el
volumen de verdad) en vez de las palabras con las que hoy lo contesta. Lo que sí se
sigue citando entero es lo que **no puede volver a decir** —«volumen general», «sólo
actúa cuando hace falta»—, porque ahí la palabra exacta era el fallo.

**Queda a ojo**: si las tarjetas de 620 px se leen bien en la ventana de
preferencias de Chrome, que no es una pestaña completa. jsdom no maqueta y ninguna
prueba de aquí puede contestarlo.
