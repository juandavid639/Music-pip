/*
 * Pruebas de tools/quitar-comentarios.js, el paso del empaquetado que
 * saca los comentarios de los .js y .css del zip (1.5.0).
 *
 * Lo que se fija: que solo se va lo que es comentario (no un "//" dentro
 * de una cadena o de una expresion regular), que el codigo sigue diciendo
 * lo mismo, y que la red de verdad salta en vez de escribir algo dudoso.
 */
const test = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { quitarDeJs, quitarDeCss, quitarDeCarpeta } = require("../../tools/quitar-comentarios.js");
const { RAIZ } = require("../helpers/entorno.js");

test("los comentarios de linea propia se van con su linea, sin dejar huecos", () => {
  const antes = "const a = 1;\n// explicacion\n/*\n * bloque\n */\nconst b = 2;\n";
  assert.strictEqual(quitarDeJs(antes), "const a = 1;\nconst b = 2;\n");
});

test("un comentario junto a codigo deja el codigo y el sangrado como estaban", () => {
  assert.strictEqual(quitarDeJs("  const a = 1; // nota\n"), "  const a = 1; \n");
  assert.strictEqual(quitarDeJs("f(/* x */ 1);\n"), "f(  1);\n");
});

test("un // dentro de una cadena, una plantilla o una expresion regular NO es un comentario", () => {
  const codigo = [
    'const url = "https://music.youtube.com/*";',
    "const t = `a // b /* c */`;",
    "const re = /\\/\\/[a-z]*/g;",
    ""
  ].join("\n");
  assert.strictEqual(quitarDeJs(codigo), codigo);
});

test("un comentario con saltos sigue contando como fin de linea (punto y coma automatico)", () => {
  // `return /*\n*/ x` devuelve undefined; pegarlo a `return x` cambiaria lo que hace.
  const antes = "function f(x) {\n  return /*\n  */ x;\n}\n";
  const despues = quitarDeJs(antes);
  assert.match(despues, /return\s*\n\s*x;/);
  assert.strictEqual(new Function(despues + "return f(5);")(), undefined);
});

test("los espacios de dentro de una plantilla no se tocan aunque parezcan relleno", () => {
  const antes = "const t = `linea   \n\n   otra`;\n// fin\n";
  assert.strictEqual(quitarDeJs(antes), "const t = `linea   \n\n   otra`;\n");
});

test("CSS: se quitan los comentarios y se respetan las cadenas", () => {
  const antes = '/* cabecera */\na { content: "/* no */"; color: red; /* rojo */ }\n';
  assert.strictEqual(quitarDeCss(antes), 'a { content: "/* no */"; color: red;   }\n');
});

test("CSS sin cerrar: se para, no adivina", () => {
  assert.throws(() => quitarDeCss("a { color: red; } /* sin cerrar"), /sin cerrar/);
});

test("una carpeta con un archivo que no se puede verificar se queda ENTERA como estaba", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "quitar-comentarios-"));
  try {
    fs.writeFileSync(path.join(dir, "bueno.js"), "// fuera\nconst a = 1;\n");
    fs.writeFileSync(path.join(dir, "roto.js"), "const = ;\n");
    assert.throws(() => quitarDeCarpeta(dir));
    assert.strictEqual(fs.readFileSync(path.join(dir, "bueno.js"), "utf8"), "// fuera\nconst a = 1;\n");
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("TODO src/ pasa por la herramienta sin cambiar el codigo y pesando menos", () => {
  /*
   * La comprobacion fuerte (mismo arbol sintactico) la hace quitarDeJs; aqui
   * se pasa por todo lo que de verdad viaja en el zip, para que un archivo
   * nuevo que la herramienta no sepa leer se vea en npm test y no el dia de
   * empaquetar.
   */
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "quitar-comentarios-src-"));
  try {
    fs.cpSync(path.join(RAIZ, "src"), path.join(dir, "src"), { recursive: true });
    const hechos = quitarDeCarpeta(dir);
    assert.ok(hechos.length > 30, "solo " + hechos.length + " archivos: el recorrido no ve src/");
    const antes = hechos.reduce((n, h) => n + h.antes, 0);
    const despues = hechos.reduce((n, h) => n + h.despues, 0);
    assert.ok(despues < antes * 0.6, `de ${antes} a ${despues} bytes: se esperaba bastante menos`);
    const pip = fs.readFileSync(path.join(dir, "src/pip/pip.js"), "utf8");
    assert.doesNotMatch(pip, /^\s*\/\//m, "queda algun comentario de linea en pip.js");
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
