# La ficha dice la verdad (la mini-tanda I: la descripción nombra los tres sitios)

El pendiente que la tanda G dejó señalado por escrito: la clave
`extension_descripcion` de ambos catálogos —el texto que la tienda
enseña como ficha— seguía diciendo solo «YouTube Music», cuando la
extensión funciona en tres sitios y hasta el menú ya lo dice bien.
La ficha era el último rincón donde la extensión mentía sobre sí misma.

**Los textos.** En español pasa de «Ventana flotante para YouTube Music…»
a:

> «Ventana flotante para YouTube Music, YouTube y Spotify: portada,
> letra, ecualizador y atajos. No oficial ni afiliado.»

y en inglés a:

> «Floating window for YouTube Music, YouTube and Spotify: artwork,
> lyrics, equalizer and shortcuts. Unofficial, not affiliated.»

El descargo quedó genérico («No oficial ni afiliado», sin nombrar a
Google ni a Spotify) por el presupuesto: la ficha admite **132
caracteres** y nombrar a las dos empresas lo reventaba —el primer
borrador con «no afiliado a Google ni a Spotify» ya pasaba del tope, y
fue la propia regla de la batería de la tienda (la que nació cuando la
descripción de 137 caracteres iba a hacer rechazar el ZIP) la que
marcó el límite del diseño antes de escribirlo. Los descargos por
idioma (`no oficial|sin relaci` / `unofficial|not affiliated`) siguen
casando con los textos nuevos.

**La prueba nueva** (`manifiesto-tienda.test.js`): «LA DESCRIPCION
NOMBRA LOS TRES SITIOS DONDE FUNCIONA, EN CADA IDIOMA». No escribe los
nombres a mano: los **lee de las fuentes de los tres adaptadores**
(el `nombre: "..."` que el registro obliga a declarar desde la tanda
D), igual que la prueba de chips de la tanda G — si un adaptador se
renombra, la prueba exige que la ficha lo siga. Límite confesado en el
propio comentario: «YouTube» es subcadena de «YouTube Music», así que
`includes()` no distingue una descripción que solo dijera «YouTube
Music» de una que nombrara a los dos; el orden «YouTube Music, YouTube
y Spotify» del texto real sí los separa, pero la prueba por sí sola no
lo vigila.

**Las mutaciones: cuatro mutantes, cuatro muertos, recuentos exactos y
sin confesiones.**

1. El catálogo español vuelve al texto viejo (solo YouTube Music): 1,
   clavado.
2. El catálogo inglés vuelve al texto viejo: 1, clavado.
3. El descargo español desaparece de la descripción: 1, clavado (la
   regla del descargo, que ya existía, lo caza).
4. El descargo inglés desaparece: 1, clavado.

Restaurado todo: **821/821** la suite. La ficha ya no requiere
recargar nada en la pestaña: la descripción solo vive en el manifiesto
y en la tienda.
