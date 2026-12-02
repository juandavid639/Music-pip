# Desarrollo y publicación

## Cargar en modo desarrollador

1. Abrir `chrome://extensions`.
2. Activar "Modo de desarrollador".
3. "Cargar descomprimida" y seleccionar esta carpeta.
4. Abrir `music.youtube.com`, reproducir algo, y usar el icono de la extensión.

## Ver la ventana flotante sin abrir la extensión

```bash
node tools/servidor-vista-previa.js   # -> http://127.0.0.1:8347/
```

Una rejilla con la **misma** ventana flotante a varios tamaños a la vez. Carga el
`pip.css` y el `pip.html` de verdad y solo cambia el origen de los datos, así que lo
que se ve ahí es lo que se verá en la ventana real; dentro de cada iframe
`innerWidth`/`innerHeight` valen lo que mide el recuadro, que es justo la señal que
usa `applyDensity()`.

Cada recuadro es un `src/options/vista-previa.html` con parámetros (el marco vive
en `src/options/` porque la página de Preferencias lo incrusta), y se pueden abrir
sueltos para mirar un estado concreto a un tamaño cualquiera:

| Parámetro | Estado que pinta |
|---|---|
| `?video=1` | pista con imagen: el `<video>` ocupa el escenario |
| `?letra=1` | karaoke: la línea que suena bajo el artista, con su adelanto |
| `?letra=1&escenario=1` | la letra se lleva el escenario entero (panel completo) |
| `?limpio=1` | sólo carátula: sin título ni artista, como con el botón «Aa» |
| `?espectro=1` | el canvas del espectro, con barras inventadas a propósito |

Las barras del espectro son de mentira **a propósito**: lo único que hay que poder
mirar aquí es dónde cae el canvas y cuánto tapa, y para eso da igual de dónde
salgan los números. Copiar `barrasParaAncho` sería tener la misma regla en dos
sitios, que es el error que este proyecto ya ha pagado tres veces; la vista previa
sólo carga con una copia, la de densidad, y al menos lee los mismos umbrales de
`constants.js`.

Existe porque los dos fallos de maquetación se entregaron sin haberlos mirado nunca:
eran puramente visuales y ninguna prueba unitaria los podía ver. El servidor es un
estático de treinta líneas sin dependencias (hace falta uno porque el marco usa
`fetch()` sobre `pip.html`, y `fetch()` no funciona en `file://`). Nada de `tools/`
se empaqueta.

## Empaquetado

```bash
npm run empaquetar   # -> dist/music-pip-<versión del manifest>.zip
```

`tools/empaquetar.ps1` copia solo `manifest.json`, `_locales/`, `src/` y `assets/` mediante
lista blanca, y aborta si detecta `better-lyrics-master`, `tools`, `tests`,
`node_modules` o `.git`. No usa `Compress-Archive`: en Windows PowerShell 5.1
escribe las rutas internas con barra invertida y la especificación ZIP exige barra
normal.

**Sin comentarios en el zip (1.5.0).** En la copia que se empaqueta (nunca en `src/`),
`tools/quitar-comentarios.js` quita los comentarios de los `.js` y `.css`: eran casi el
60 % del peso, y el zip pasa de unos 370 KB a unos 165 KB. No minifica: nombres,
sangrado y líneas de código quedan igual. Cada `.js` se comprueba volviendo a
analizarlo con espree (el analizador de ESLint): sin comentarios tiene que dar el mismo
árbol sintáctico que el original, o el empaquetado se para sin escribir nada. Para
depurar algo que solo falla empaquetado: `tools/empaquetar.ps1 -ConComentarios`.

Ojo al probarlo: el zip se llama como la versión del manifiesto y **pisa** el de esa
versión en `dist/`. Si la versión aún es la publicada, aparta antes su zip.

## Publicar en la Chrome Web Store

### Publicar es otro programa

Todo lo que hay en este README hasta aquí trata de que la extensión **funcione**.
Publicarla resultó ser un problema de otra clase, y el día que se preparó el
paquete salieron dos defectos que lo dejan claro:

- la descripción del manifiesto tenía **137 caracteres** y la ficha admite **132**;
- se pedía **`activeTab`** y no aparece en ninguna línea de código, solo en el
  manifiesto.

Con los dos defectos puestos, la extensión se instala, suena, se ve bien y pasa
las 446 pruebas que había. No rompen nada. Lo único que hacen es impedir que se
publique, y la forma de enterarse es subir el ZIP, esperar, y leer un mensaje en
una pantalla de Google que no dice cuál de las quince cosas está mal.

Esa asimetría —defectos invisibles desde dentro, caros desde fuera— es la razón
de `tests/unit/manifiesto-tienda.test.js`. Las reglas de la tienda vivían donde
peor pueden vivir unas reglas: **en la documentación de otra empresa y en un
formulario web**, o sea, en ningún sitio que se ejecute. La prueba baja aquí las
que se pueden comprobar sin cuenta y sin red:

| Lo que sujeta | Por qué duele si se rompe |
| --- | --- |
| La descripción cabe en 132 | El ZIP se rechaza al subirlo, no al instalarlo |
| Y sigue diciendo «no oficial» | Es lo primero que sobra cuando recortas para que quepa |
| El nombre del manifiesto es el que lee el usuario | La tienda anunciaría un nombre y el producto enseñaría otro |
| Ningún permiso sin justificación, ninguna justificación caducada | En la ficha hay que explicar cada permiso por escrito |
| El dominio, igual en los tres sitios | Un content script que entra donde no tiene permiso de host falla en silencio |
| Todo archivo nombrado existe | Un `src` mal escrito no lo ve nadie hasta instalar |
| Todo archivo nombrado **viaja en el paquete** | Ver abajo: es el caro |
| La versión no se cuenta dos veces | `package.json` y el manifiesto se separan solos |

**La fila cara es la del paquete.** El empaquetador usa lista blanca:
`manifest.json`, `src`, `assets`. El día que alguien meta en `content_scripts` un
`vendor/algo.js`, el ZIP se construirá sin protestar, pesará lo de siempre, se
subirá bien, pasará la revisión, y la extensión estará rota en cuanto se instale,
porque ese archivo no va dentro. El manifiesto seguiría siendo correcto; lo
incorrecto sería el sobre. La prueba **lee la lista blanca del propio `.ps1`** en
vez de copiarla: si se copiara, seguiría en verde después de cambiarla allí.

### El nombre estaba escrito a mano en seis sitios

Al renombrar de «YouTube Music PiP» a «Music PiP» apareció otra vez la lección de
siempre. El nombre vivía en el manifiesto, en el título del menú, en el título y
en el encabezado de Preferencias, y en las dos etiquetas del botón que se inyecta
en la página. Seis copias de una cosa que se cambia entera o no se cambia.

No se puede dejar de repetirlo —son tres documentos sin nada compartido, igual
que el rojo del acento— pero sí se puede exigir que las copias coincidan, y eso
es lo que hace `EL NOMBRE DEL MANIFIESTO ES EL QUE LEE EL USUARIO`. La mutación
que lo comprueba deja el manifiesto con un nombre y el producto con otro: es
justo el detalle que un revisor lee como «esto no es lo que dice ser».

### Lo que ninguna prueba de aquí puede decir

Si el paquete se acepta. La mitad de las reglas las aplica **una persona
leyendo**, y contra eso no hay arnés. En concreto, tres cosas quedan fuera del
alcance de este repositorio y son de quien publica:

1. **La cuenta de desarrollador y la tarifa única de registro.** La
   documentación oficial no publica el importe; lo dice el panel al pagar.
2. **El material gráfico que no existe aquí**: capturas (mínimo 1, máximo 5, a
   1280×800) y el mosaico promocional de 440×280. El icono de tienda de 128×128
   sí está, en `assets/icons/`.
3. **Las declaraciones de privacidad.** Google exige política de privacidad
   **aunque los datos solo se guarden en local**, y las preferencias de esta
   extensión se guardan en local. Hace falta una URL donde alojarla.

Y una advertencia que conviene no perder: aunque el nombre ya no lleve la marca,
la descripción sí la nombra. Eso es uso descriptivo —dice con qué funciona, no
qué es— y por eso el descargo «no oficial, no afiliado a Google» está sujeto por
una prueba. No es una garantía: es lo único que se puede sujetar desde aquí.
