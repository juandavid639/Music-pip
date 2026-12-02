/*
 * La fila de mandos pequeños, partida en grupos (1.5.0): el orden de la
 * cola, el tiempo y el sonido, con una raya fina entre medias. Lo que se
 * fija: que cada mando esta en su grupo y que un grupo sin nada visible se
 * esconde entero (raya incluida), que es lo que pasa en Spotify.
 *
 * jsdom no maqueta ni sabe :has(), asi que la regla de esconder se mira en
 * la hoja y la maquetacion en tools/vista-previa.html.
 */
const test = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");
const { JSDOM } = require("jsdom");
const { RAIZ } = require("../helpers/entorno.js");

const HTML = fs.readFileSync(path.join(RAIZ, "src/pip/pip.html"), "utf8");
const CSS = fs.readFileSync(path.join(RAIZ, "src/pip/pip.css"), "utf8");
const doc = new JSDOM(HTML).window.document;

test("cada mando de la fila esta en el grupo que le toca", () => {
  const grupos = Array.from(doc.querySelectorAll(".ytmpip-extras > .ytmpip-grupo"), (g) =>
    Array.from(g.querySelectorAll("[id]"), (e) => e.id)
  );
  assert.deepStrictEqual(grupos, [
    ["ytmpip-shuffle", "ytmpip-repeat"],
    ["ytmpip-speed", "ytmpip-sleep"],
    ["ytmpip-eq", "ytmpip-eq-bandas", "ytmpip-eq-pin"]
  ]);
});

test("me gusta y el volumen quedan fuera de los grupos, al principio", () => {
  const hijos = Array.from(doc.querySelector(".ytmpip-extras").children);
  assert.strictEqual(hijos[0].id, "ytmpip-like");
  assert.ok(hijos[1].classList.contains("ytmpip-volume"));
});

test("un grupo sin nada visible se esconde entero, raya incluida", () => {
  assert.match(CSS, /\.ytmpip-grupo:not\(:has\(> :not\(\[hidden\]\)\)\) \{\s*display: none;/);
  assert.match(CSS, /\.ytmpip-grupo \{[^}]*border-left: 1px solid var\(--ytmpip-border\)/);
});
