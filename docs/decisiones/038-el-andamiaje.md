# El andamiaje (la tanda X: la integración continua, Node 21 y un revisor de zip que lee el índice)

Sexta tanda de la auditoría, y la única que no toca la extensión: lo que
hay alrededor para que las pruebas corran y el paquete salga limpio.

**1. Integración continua.** `.github/workflows/pruebas.yml` corre la suite
entera en cada push a `main` y en cada pull request, en Linux con Node 22.
Hasta aquí la única red era `npm test` a mano, y la suite entera se
reservaba para antes de empaquetar porque tarda un par de minutos: justo el
paso que se salta un día con prisa. Correr en Linux vigila además lo que en
Windows no se ve (mayúsculas en rutas, finales de línea). No empaqueta: el
empaquetador es PowerShell de Windows y el zip se sube a mano.

**2. Node 21 como mínimo, escrito.** `npm test` usa el patrón
`"tests/**/*.test.js"`, y ese patrón lo expande el propio `node --test` solo
desde la 21: en la 20 LTS no encuentra ni un archivo. No estaba escrito en
ningún sitio. Ahora `package.json` lo declara en `engines`, y una prueba
(`andamiaje.test.js`) exige que el flujo de CI use un Node que lo cumpla.

**3. El revisor del zip leía mal (en potencia).** `tools/revisar-zip.js`
buscaba la firma de cabecera local (`PK\x03\x04`) por todo el archivo,
datos comprimidos incluidos: cuatro bytes cualesquiera de un PNG o de un
deflate que formaran esa firma se leían como un archivo más, con un nombre
de basura que podía tumbar la revisión de un paquete sano. Ahora lee el
directorio central, el índice que el zip declara de sí mismo a partir del
registro de fin (EOCD), que es también lo que lee Chrome. Dicho con
honestidad: **el fallo estaba latente**. Sobre los tres zips reales de
`dist/` el revisor viejo y el nuevo cuentan exactamente lo mismo (40, 40 y
29 archivos); ninguno lo había disparado. Queda además importable
(`nombresDelZip`, `revisar`) para poder probarlo, y usa `subarray` en vez
del `Buffer.slice` obsoleto.

**4. Datos caducados en esta página y en la ficha**, corregidos con su
nota en el sitio (el estilo de siempre de este README): la introducción
decía «para controlar YouTube Music» a secas; «Estado actual» decía
«Prototipo funcional (Fase 1)» de una extensión ya publicada; los permisos
decían «host solo para `music.youtube.com`»; las pruebas decían «806» (se
quita el número, por la misma regla que el de las preferencias); el
empaquetado prometía `dist/music-pip-1.0.0.zip` y una lista blanca sin
`_locales/` (la ficha repetía esa lista incompleta); y el ejemplo de uso
del revisor citaba `youtube-music-pip-0.1.0.zip`.

**Las pruebas**: 9 en `revisar-zip.test.js`, con zips construidos a mano
(el caso de la firma escondida dentro de un archivo que imita a `tools/`,
campos extra, comentarios, un índice que apunta mal, lo que no es un zip) y
una que lee los zips reales de `dist/` si existen; 2 en
`andamiaje.test.js`. Dos de las del zip (campo extra y comentario de
entrada) se añadieron ANTES de fijar la predicción, porque sin ellas dos
mutantes habrían sobrevivido.

**La mutación** (`tools/mutar/mutar-tanda-x.js`): 9 mutantes, todos muertos,
**9 de 9 recuentos exactos**. NO MEDIDO: la primera ejecución del flujo en
GitHub (hace falta un push, y eso lo decide el autor), ni por tanto que la
suite pase entera en Linux.

**La suite entera, por fin contada** (cierre de las tandas S a X, con
permiso del autor): **973 de 973**, en Windows. Las tandas S a W habían
dejado su total «sin contar», porque por decisión del autor en cada una
solo se corrían sus archivos; esta es la cuenta que las cierra a todas.
