/*
 * QUITAR LOS COMENTARIOS DEL PAQUETE (1.5.0).
 *
 *   node tools/quitar-comentarios.js <carpeta>
 *
 * Lo llama tools/empaquetar.ps1 sobre la copia de dist/_staging, NUNCA
 * sobre src/: los comentarios son la mitad del proyecto (el porque de cada
 * decision) y se quedan en el repositorio. Lo que no tiene por que viajar
 * es esa mitad a cada navegador: en src/ son casi el 60 % de los .js y dos
 * tercios de pip.css, y cada pestaña de YouTube los descargaba, los leia y
 * los descartaba.
 *
 * Solo se quitan comentarios. No se minifica nada: los nombres, el sangrado
 * y las lineas de codigo quedan como estan, asi que un error de la consola
 * del usuario sigue señalando una linea legible (otra, pero legible).
 *
 * LA RED. Un comentario no se puede encontrar con una expresion regular: un
 * "//" puede estar dentro de una cadena ("https://...") o de una expresion
 * regular. Por eso en .js los encuentra espree, el mismo analizador de
 * ESLint, y despues se COMPRUEBA: el codigo sin comentarios se vuelve a
 * analizar y su arbol sintactico tiene que ser identico al del original. Si
 * no lo es, no se escribe nada y el empaquetado se para.
 *
 * El .css no tiene analizador a mano; su lector de abajo respeta las
 * cadenas, y la comprobacion es mas modesta: el resultado no puede tener
 * comentarios ni cambiar el numero de llaves, y quitar otra vez no puede
 * cambiar nada.
 *
 * Los .html se quedan como estan: sus comentarios van entre marcado y su
 * peso es pequeño al lado del resto.
 */
const fs = require("node:fs");
const path = require("node:path");
const espree = require("espree");

const OPCIONES = { ecmaVersion: "latest", sourceType: "script", comment: true, range: true };

/*
 * Que hacer con el hueco de un comentario de [desde, hasta):
 *  - Si ocupa sus propias lineas (solo espacios antes y despues), se va la
 *    linea entera, salto incluido: no deja lineas en blanco de relleno.
 *  - Si va junto a codigo, se cambia por un espacio, o por un salto si el
 *    comentario tenia saltos. El salto importa: para la insercion
 *    automatica de punto y coma un comentario con saltos cuenta como fin
 *    de linea, y `return /*\n*\/ x` no es lo mismo que `return x`.
 * Lo que hay fuera de los comentarios no se toca nunca (ni siquiera los
 * espacios del final de linea: podrian estar dentro de una plantilla).
 */
function quitarRangos(codigo, rangos) {
  let salida = "";
  let cursor = 0;
  for (const [desde, hasta, esDeLinea] of rangos) {
    const inicioLinea = codigo.lastIndexOf("\n", desde - 1) + 1;
    const antes = codigo.slice(inicioLinea, desde);
    let finLinea = codigo.indexOf("\n", hasta);
    if (finLinea === -1) finLinea = codigo.length;
    const despues = codigo.slice(hasta, finLinea).replace(/\r$/, "");
    const texto = codigo.slice(desde, hasta);

    if (inicioLinea >= cursor && /^[ \t]*$/.test(antes) && /^[ \t]*$/.test(despues)) {
      salida += codigo.slice(cursor, inicioLinea);
      cursor = Math.min(codigo.length, finLinea + 1);
    } else {
      salida += codigo.slice(cursor, desde);
      salida += esDeLinea ? "" : /[\r\n]/.test(texto) ? "\n" : " ";
      cursor = hasta;
    }
  }
  return salida + codigo.slice(cursor);
}

// El arbol sin posiciones: lo unico que puede cambiar al quitar comentarios.
function arbol(codigo) {
  const ast = espree.parse(codigo, Object.assign({}, OPCIONES, { comment: false, range: false }));
  return JSON.stringify(ast, (clave, valor) =>
    clave === "start" || clave === "end" || clave === "loc" || clave === "range" ? undefined : valor
  );
}

function quitarDeJs(codigo, nombre = "codigo") {
  const { comments } = espree.parse(codigo, OPCIONES);
  const limpio = quitarRangos(
    codigo,
    comments.map((c) => [c.range[0], c.range[1], c.type === "Line"])
  );
  if (arbol(limpio) !== arbol(codigo)) {
    throw new Error(`${nombre}: sin comentarios el codigo ya no dice lo mismo; no se toca`);
  }
  return limpio;
}

/*
 * Los comentarios de un .css: /* ... *\/ fuera de cadenas. Las cadenas de
 * CSS van entre comillas simples o dobles y admiten \ para escapar.
 */
function rangosCss(codigo) {
  const rangos = [];
  let i = 0;
  while (i < codigo.length) {
    const c = codigo[i];
    if (c === '"' || c === "'") {
      i++;
      while (i < codigo.length && codigo[i] !== c) i += codigo[i] === "\\" ? 2 : 1;
      i++;
    } else if (c === "/" && codigo[i + 1] === "*") {
      const fin = codigo.indexOf("*/", i + 2);
      if (fin === -1) throw new Error("comentario de CSS sin cerrar");
      rangos.push([i, fin + 2, false]);
      i = fin + 2;
    } else {
      i++;
    }
  }
  return rangos;
}

function llaves(codigo) {
  return (codigo.match(/[{}]/g) || []).length;
}

function quitarDeCss(codigo, nombre = "hoja") {
  const original = rangosCss(codigo);
  const limpio = quitarRangos(codigo, original);
  // Las llaves de dentro de los comentarios no cuentan.
  const llavesFuera = llaves(codigo) - original.reduce((n, [d, h]) => n + llaves(codigo.slice(d, h)), 0);
  if (rangosCss(limpio).length || llaves(limpio) !== llavesFuera || quitarRangos(limpio, []) !== limpio) {
    throw new Error(`${nombre}: la hoja sin comentarios no cuadra; no se toca`);
  }
  return limpio;
}

const POR_EXTENSION = { ".js": quitarDeJs, ".css": quitarDeCss };

function archivosDe(carpeta) {
  return fs.readdirSync(carpeta, { withFileTypes: true }).flatMap((e) => {
    const ruta = path.join(carpeta, e.name);
    return e.isDirectory() ? archivosDe(ruta) : POR_EXTENSION[path.extname(e.name)] ? [ruta] : [];
  });
}

/*
 * Primero se limpia TODO en memoria y solo despues se escribe: si un
 * archivo no pasa la comprobacion, la carpeta se queda como estaba.
 */
function quitarDeCarpeta(carpeta) {
  const resultados = archivosDe(carpeta).map((ruta) => {
    const antes = fs.readFileSync(ruta, "utf8");
    const despues = POR_EXTENSION[path.extname(ruta)](antes, path.relative(carpeta, ruta));
    return { ruta, antes, despues };
  });
  for (const r of resultados) fs.writeFileSync(r.ruta, r.despues);
  return resultados.map(({ ruta, antes, despues }) => ({
    ruta,
    antes: Buffer.byteLength(antes),
    despues: Buffer.byteLength(despues)
  }));
}

module.exports = { quitarDeJs, quitarDeCss, quitarDeCarpeta };

if (require.main === module) {
  const carpeta = process.argv[2];
  if (!carpeta || !fs.existsSync(carpeta)) {
    console.error("uso: node tools/quitar-comentarios.js <carpeta>");
    process.exit(2);
  }
  try {
    const hechos = quitarDeCarpeta(carpeta);
    const antes = hechos.reduce((n, h) => n + h.antes, 0);
    const despues = hechos.reduce((n, h) => n + h.despues, 0);
    console.log(
      `  comentarios fuera: ${hechos.length} archivos, ${Math.round(antes / 1024)} KB -> ${Math.round(despues / 1024)} KB`
    );
  } catch (err) {
    console.error("  " + err.message);
    process.exit(1);
  }
}
