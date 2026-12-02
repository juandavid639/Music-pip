/*
 * LA VENTANA BAJO DEMANDA (carga perezosa, 1.5.0).
 *
 * La pagina arranca solo con lo del manifiesto: el lanzador pone el boton
 * PiP y un PipView provisional, y la ventana (pip.js y lo que solo pinta
 * dentro de ella) llega cuando se pide. Aqui el service worker es un doble
 * que, al oir CARGAR_VENTANA, evalua esos archivos en la pagina, que es lo
 * que hace executeScript de verdad.
 *
 * Lo que NO se prueba: que la activacion de usuario del clic sobreviva al
 * viaje al service worker. Eso es de Chrome y jsdom no la tiene; se
 * comprueba en el navegador real (la precarga al pasar por el boton es la
 * red para que el viaje casi nunca este en medio).
 */
const test = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");
const { crearEntorno, cargar, leerFixture, plano, pulso, RAIZ } = require("../helpers/entorno.js");

const MANIFIESTO = JSON.parse(fs.readFileSync(path.join(RAIZ, "manifest.json"), "utf8"));

/*
 * La pagina con lo justo del manifiesto para el lanzador. `responder`
 * decide que hace el doble del service worker con CARGAR_VENTANA: por
 * defecto, cargar la ventana; con "nada", contestar sin cargarla.
 */
function pagina({ responder = "cargar" } = {}) {
  const enviados = [];
  let win = null;
  const entorno = crearEntorno(leerFixture("controles-completos.html"), {
    sendMessage(mensaje) {
      enviados.push(mensaje.type);
      if (mensaje.type === "CARGAR_VENTANA" && responder === "cargar") {
        cargar(win, ...win.YTMPip.CONSTANTS.ARCHIVOS_DE_VENTANA);
      }
      return Promise.resolve({ ok: responder === "cargar" });
    }
  });
  win = entorno.win;
  cargar(
    win,
    "src/shared/constants.js",
    "src/shared/textos.js",
    "src/shared/messages.js",
    "src/shared/ecualizador.js",
    "src/shared/settings.js",
    "src/content/adapter-registry.js",
    "src/content/youtube-music-adapter.js",
    "src/content/track-timeline.js",
    "src/content/player-controller.js",
    "src/content/lanzador.js"
  );
  return { win, doc: win.document, YTMPip: win.YTMPip, enviados };
}

test("el manifiesto ya no carga la ventana, y si el lanzador, antes del orquestador", () => {
  const js = MANIFIESTO.content_scripts[0].js;
  assert.ok(!js.includes("src/pip/pip.js"), "pip.js tiene que llegar bajo demanda");
  assert.ok(js.indexOf("src/content/lanzador.js") > -1, "falta el lanzador");
  assert.ok(
    js.indexOf("src/content/lanzador.js") < js.indexOf("src/content/content-script.js"),
    "el orquestador le pasa estados al PipView desde el primer latido: el lanzador va antes"
  );
});

test("sin abrir nada: boton PiP puesto, PipView provisional y ninguna ventana cargada", async () => {
  const p = pagina();
  await pulso(0); // jsdom arranca en "loading": el boton llega con DOMContentLoaded
  assert.ok(p.doc.getElementById("ytmpip-launcher"), "el boton tiene que estar desde el principio");
  assert.strictEqual(p.YTMPip.PipView.completa, false);
  assert.strictEqual(p.YTMPip.PipView.estaAbierta(), false);
  assert.strictEqual(p.YTMPip.Espectro, undefined, "el espectro es de la ventana: no debe estar");
  assert.deepStrictEqual(p.enviados, []);
});

test("abrir pide la ventana, y la de verdad toma el relevo y contesta", async () => {
  const p = pagina();
  // jsdom no tiene Document PiP: la ventana de verdad cae al respaldo, y
  // eso basta para ver que es ella (el provisional no conoce el respaldo).
  const que = await p.YTMPip.PipView.open();
  assert.strictEqual(que, "respaldo");
  assert.strictEqual(p.YTMPip.PipView.completa, true);
  assert.deepStrictEqual(p.enviados, ["CARGAR_VENTANA", "OPEN_FALLBACK_WINDOW"]);
});

test("la ventana de verdad sigue teniendo el boton y la capa del lanzador", async () => {
  const p = pagina();
  await p.YTMPip.Lanzador.cargarVentana();
  const vista = p.YTMPip.PipView;
  assert.strictEqual(vista.ensureLauncher, p.YTMPip.Lanzador.ensureLauncher);
  assert.strictEqual(vista.destacarLanzador(), true);
  assert.strictEqual(vista.esperarClicParaAbrir(), true);
});

test("pasar por encima del boton precarga UNA vez aunque se pase dos", async () => {
  const p = pagina({ responder: "nada" });
  await pulso(0);
  const btn = p.doc.getElementById("ytmpip-launcher");
  btn.dispatchEvent(new p.win.Event("pointerenter"));
  btn.dispatchEvent(new p.win.Event("pointerenter"));
  assert.deepStrictEqual(p.enviados, ["CARGAR_VENTANA"]);
});

test("si el service worker no la carga, abrir lo dice y el siguiente intento vuelve a pedirla", async () => {
  const p = pagina({ responder: "nada" });
  assert.strictEqual(await p.YTMPip.PipView.open(), "sin-ventana");
  assert.strictEqual(await p.YTMPip.PipView.open(), "sin-ventana");
  assert.deepStrictEqual(p.enviados, ["CARGAR_VENTANA", "CARGAR_VENTANA"]);
});

test("el estado y el modo degradado que llegaron antes que la ventana no se pierden", async () => {
  const p = pagina();
  const estado = { connected: true, playing: false, title: "Antes de abrir" };
  p.YTMPip.PipView.onStateUpdate(estado);
  p.YTMPip.PipView.setDegraded(true);
  assert.deepStrictEqual(plano(p.YTMPip.Lanzador.pendiente()), { estado, degradado: true });
});

test("cargar la ventana dos veces no pisa la primera", async () => {
  const p = pagina();
  await p.YTMPip.Lanzador.cargarVentana();
  const primera = p.YTMPip.PipView;
  cargar(p.win, "src/pip/pip.js");
  assert.strictEqual(p.YTMPip.PipView, primera);
});
