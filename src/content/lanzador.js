/*
 * EL LANZADOR: lo unico de la ventana flotante que esta en la pagina desde
 * el principio (carga perezosa, 1.5.0).
 *
 * pip.js y los modulos que solo pintan DENTRO de la ventana (paleta, color
 * de la fuente, formas del espectro, iconos y el propio espectro) son casi
 * la mitad de lo que se inyectaba, y se inyectaba en CADA pestaña de
 * YouTube o Spotify aunque la ventana no se abriera nunca. Ahora aqui queda
 * solo lo que tiene que estar antes del primer clic: el boton PiP, la capa
 * de «clic para abrir» y un PipView provisional que contesta a
 * content-script.js y al service worker. El resto lo inyecta el service
 * worker (CARGAR_VENTANA, lista en CONSTANTS.ARCHIVOS_DE_VENTANA) la primera
 * vez que hace falta, y al cargarse pip.js publica el PipView de verdad
 * encima de este.
 *
 * LA ACTIVACION DE USUARIO. requestWindow() exige un gesto reciente en esta
 * pagina, y entre el clic y requestWindow() ahora puede haber un viaje al
 * service worker. La activacion transitoria no se gasta por esperar: caduca
 * a los pocos segundos o se gasta al usarla, y el viaje se mide en
 * milisegundos. Aun asi se adelanta siempre que se puede: pasar por encima
 * del boton precarga, y el service worker carga la ventana antes de tender
 * la capa (intentarAbrir).
 *
 * Lo que NO se mueve: el ecualizador, el temporizador y la memoria por
 * cancion suenan con la ventana cerrada, asi que siguen cargandose siempre
 * (ver el comentario de sincronizarEcualizador en content-script.js).
 */
(function (root) {
  const YTMPip = root.YTMPip;
  const { MESSAGE_TYPES, createMessage, sendMessageSafe } = YTMPip;

  // Misma red que en pip.js: sin catalogo, la clave pelada delata el hueco.
  const t = (clave, subs) => (YTMPip.Textos ? YTMPip.Textos.t(clave, subs) : clave);

  /*
   * Lo que la ventana tiene que saber al cargarse y que llego antes que
   * ella: el ultimo estado del latido (con la musica en pausa puede no
   * llegar otro en mucho rato) y si la extension se recargo. pip.js lo
   * recoge al evaluarse (YTMPip.Lanzador.pendiente).
   */
  let ultimoEstado = null;
  let degradado = false;

  function ventanaCargada() {
    return Boolean(YTMPip.PipView && YTMPip.PipView.completa);
  }

  /*
   * UNA carga en curso como mucho: el paso por encima del boton y el clic
   * que lo sigue piden lo mismo, y dos inyecciones serian dos pip.js en el
   * mismo mundo. Si falla se olvida, para que el siguiente intento vuelva a
   * pedirla. pip.js ademas se niega a cargarse dos veces.
   *
   * La respuesta del service worker llega DESPUES de que pip.js se haya
   * evaluado (executeScript espera a que termine), asi que basta con mirar
   * si ya hay PipView completo; lo que conteste el mensaje da igual.
   */
  let carga = null;

  function cargarVentana() {
    if (ventanaCargada()) return Promise.resolve(true);
    if (carga) return carga;
    carga = sendMessageSafe(createMessage(MESSAGE_TYPES.CARGAR_VENTANA)).then(() => {
      const lista = ventanaCargada();
      if (!lista) carga = null;
      return lista;
    });
    return carga;
  }

  function precargar() {
    cargarVentana();
  }

  /*
   * El open() del PipView provisional. Dice que paso con las mismas
   * palabras que el de verdad ("sin-extension"...), mas una suya:
   * "sin-ventana" si el service worker no pudo cargarla.
   */
  async function abrirCuandoCargue() {
    if (!YTMPip.isContextValid()) {
      console.info("[YTMPip] La extension se recargo; recarga la pestaña (F5) antes de abrir el PiP.");
      return "sin-extension";
    }
    if (!(await cargarVentana())) return "sin-ventana";
    return YTMPip.PipView.open();
  }

  // Quien este publicado en ese momento: el provisional o el de verdad.
  function pedirApertura() {
    return YTMPip.PipView.open();
  }

  /*
   * Boton inyectado en la propia pagina de YouTube Music.
   *
   * Es el disparador PRINCIPAL y el unico 100% confiable:
   * documentPictureInPicture.requestWindow() exige activacion de usuario
   * transitoria en el MISMO documento que la invoca. Un clic en el icono
   * de la extension ocurre en el contexto del navegador/popup, no en la
   * pestaña, y esa activacion no se transfiere (falla con NotAllowedError).
   * Un clic sobre este boton si es un gesto real en este documento.
   */
  const LAUNCHER_ID = "ytmpip-launcher";

  /*
   * El boton que puso ESTE mundo, para distinguirlo de uno con el mismo id
   * que puso otro (tanda T).
   *
   * Desde que el service worker reinyecta los content scripts al actualizar,
   * una pestaña que no se recargo tiene DOS mundos aislados: el huerfano de
   * la version anterior y el vivo. El DOM es el mismo para los dos, y el
   * huerfano ya dejo su boton puesto. Con la comprobacion de siempre (¿hay
   * algo con este id?) el vivo no ponia el suyo, y el que se veia era el
   * del huerfano, cuyo `openPip` se niega sin extension: un boton que no
   * abre nada, justo despues de actualizar.
   *
   * Por eso el vivo ADOPTA: si el boton con ese id no es el suyo, lo
   * sustituye por el suyo en el mismo sitio. Y el huerfano no hace nada:
   * sin extension viva ni pone boton ni roba el ajeno. Sin esa segunda
   * mitad, un huerfano con este mismo codigo (de la 1.0.2 en adelante)
   * robaria el boton de vuelta en cada mutacion y los dos observers se
   * pasarian la vida quitandoselo. El huerfano de la 1.0.1 no necesita
   * la guarda: su comprobacion solo mira el id, lo encuentra y se calla.
   */
  let lanzadorPropio = null;

  function ensureLauncherButton() {
    if (!document.body || !YTMPip.isContextValid()) return;
    const existente = document.getElementById(LAUNCHER_ID);
    if (existente && existente === lanzadorPropio) return;

    const btn = document.createElement("button");
    btn.id = LAUNCHER_ID;
    btn.type = "button";
    btn.textContent = "PiP";
    btn.title = t("abrir_ventana_music_pip_title");
    btn.setAttribute("aria-label", t("abrir_ventana_music_pip"));
    btn.style.cssText = [
      "position:fixed",
      "right:16px",
      "bottom:88px",
      "z-index:9999",
      "min-width:48px",
      "min-height:40px",
      "padding:0 12px",
      "border:none",
      "border-radius:20px",
      "background:#ff0000",
      "color:#fff",
      "font:600 13px/1 'Segoe UI',Roboto,Arial,sans-serif",
      "cursor:pointer",
      "box-shadow:0 2px 8px rgba(0,0,0,.5)"
    ].join(";");

    // Pasar por encima del boton ya es casi un clic: se adelanta la carga
    // de la ventana para que el clic no tenga que esperarla.
    btn.addEventListener("pointerenter", precargar);
    btn.addEventListener("focus", precargar);

    btn.addEventListener("click", (event) => {
      event.preventDefault();
      event.stopPropagation();
      pedirApertura().catch((err) => console.error("[YTMPip] No se pudo abrir el PiP", err));
    });

    lanzadorPropio = btn;
    if (existente) existente.replaceWith(btn);
    else document.body.appendChild(btn);
  }

  /*
   * Llamar la atencion sobre el boton cuando el icono de la extension no ha
   * podido abrir la ventana.
   *
   * Se anima con la API de animaciones y no con CSS a proposito: meter unos
   * @keyframes en music.youtube.com seria dejar rastro en una pagina que no
   * es nuestra, y este parpadeo dura tres segundos.
   *
   * Devuelve si se ha podido destacar. La guarda de `animate` no es
   * decorativa: jsdom no la implementa, y sin ella la prueba de que el boton
   * se crea reventaria por el adorno en vez de por lo que mide.
   */
  function destacarLanzador() {
    ensureLauncherButton();
    const btn = document.getElementById(LAUNCHER_ID);
    if (!btn) return false;
    if (typeof btn.animate !== "function") return true;
    btn.animate(
      [
        { transform: "scale(1)", boxShadow: "0 2px 8px rgba(0,0,0,.5)" },
        { transform: "scale(1.18)", boxShadow: "0 0 0 12px rgba(241,90,90,.35)" },
        { transform: "scale(1)", boxShadow: "0 2px 8px rgba(0,0,0,.5)" }
      ],
      { duration: 600, iterations: 3 }
    );
    return true;
  }

  /*
   * LA PAGINA ENTERA COMO BOTON, unos segundos (tanda AZ).
   *
   * El menu del icono no puede abrir la ventana: su clic no ocurre en esta
   * pagina y requestWindow() exige que si. El service worker trae la
   * pestaña al frente y llama aqui: se tiende una capa sobre toda la pagina
   * y el siguiente clic, caiga donde caiga, ES el gesto que hace falta. La
   * capa se lo traga (no le llega a la pagina: nada de pausar un video o
   * abrir un enlace sin querer), se quita y abre la ventana.
   *
   * Con el teclado tambien: la capa recibe el foco y Intro o Espacio abren
   * (una tecla es activacion de usuario igual que un clic). Esc la quita. Y
   * se va sola a los 15 segundos: una capa que se queda tapando la pagina
   * seria peor que el problema que arregla.
   *
   * Estilos en linea y sin @keyframes por lo mismo que el lanzador: la
   * pagina no es nuestra.
   *
   * Devuelve si se pudo poner.
   */
  const CAPA_ID = "ytmpip-clic-para-abrir";
  const PLAZO_CAPA_MS = 15000;

  function esperarClicParaAbrir() {
    if (!document.body || !YTMPip.isContextValid()) return false;
    const previa = document.getElementById(CAPA_ID);
    if (previa) previa.remove();

    const capa = document.createElement("div");
    capa.id = CAPA_ID;
    capa.tabIndex = 0;
    capa.setAttribute("role", "button");
    capa.setAttribute("aria-label", t("clic_para_abrir"));
    capa.style.cssText = [
      "position:fixed",
      "inset:0",
      "z-index:2147483646",
      "display:flex",
      "align-items:center",
      "justify-content:center",
      "background:rgba(0,0,0,.45)",
      "cursor:pointer",
      "outline:none"
    ].join(";");

    const tarjeta = document.createElement("div");
    tarjeta.style.cssText = [
      "padding:18px 26px",
      "border-radius:14px",
      "background:#ff0000",
      "color:#fff",
      "text-align:center",
      "font:600 18px/1.3 'Segoe UI',Roboto,Arial,sans-serif",
      "box-shadow:0 6px 24px rgba(0,0,0,.5)"
    ].join(";");
    const frase = document.createElement("div");
    frase.textContent = t("clic_para_abrir");
    const pista = document.createElement("div");
    pista.textContent = t("esc_para_cancelar");
    pista.style.cssText = "margin-top:6px;font-weight:400;font-size:13px;opacity:.85";
    tarjeta.append(frase, pista);
    capa.appendChild(tarjeta);

    let plazo = null;
    function quitar() {
      if (plazo) clearTimeout(plazo);
      document.removeEventListener("keydown", alTeclado, true);
      capa.remove();
    }
    function abrir(event) {
      event.preventDefault();
      event.stopPropagation();
      quitar();
      pedirApertura().catch((err) => console.error("[YTMPip] No se pudo abrir el PiP", err));
    }
    function alTeclado(event) {
      if (event.key === "Escape") {
        event.stopPropagation();
        quitar();
      } else if ((event.key === "Enter" || event.key === " ") && document.activeElement === capa) {
        abrir(event);
      }
    }

    capa.addEventListener("click", abrir);
    document.addEventListener("keydown", alTeclado, true);
    plazo = setTimeout(quitar, PLAZO_CAPA_MS);
    document.body.appendChild(capa);
    try {
      capa.focus({ preventScroll: true });
    } catch (err) {
      // Sin foco la capa funciona igual con el raton.
    }
    return true;
  }

  /*
   * Aqui habia un oyente de un evento "ytmpip:open-pip" en window, el
   * «disparador secundario» del service worker. Se quito en la tanda AI:
   * el service worker solo lo disparaba cuando PipView no existia, que es
   * justo cuando este oyente tampoco (los dos los pone este archivo), y los
   * eventos de window cruzan los mundos aislados, asi que cualquier script
   * de la PAGINA podia pedir abrir la ventana. El service worker llama a
   * PipView.open() directamente, y sin script contesta "sin-script".
   */
  YTMPip.Lanzador = {
    ensureLauncher: ensureLauncherButton,
    destacarLanzador: destacarLanzador,
    esperarClicParaAbrir: esperarClicParaAbrir,
    cargarVentana: cargarVentana,
    pendiente: () => ({ estado: ultimoEstado, degradado: degradado })
  };

  /*
   * El PipView provisional, con la misma forma que el de verdad en lo que
   * otros le piden: content-script.js le pasa cada estado y el modo
   * degradado, y el service worker le pide abrir, destacar el boton o
   * tender la capa. Si pip.js ya estaba (una reinyeccion), no se pisa.
   */
  if (!ventanaCargada()) {
    YTMPip.PipView = {
      completa: false,
      open: abrirCuandoCargue,
      close() {},
      onStateUpdate(state) {
        ultimoEstado = state;
      },
      ensureLauncher: ensureLauncherButton,
      destacarLanzador: destacarLanzador,
      esperarClicParaAbrir: esperarClicParaAbrir,
      setDegraded(value) {
        degradado = Boolean(value);
      },
      estaAbierta: () => false
    };
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", ensureLauncherButton);
  } else {
    ensureLauncherButton();
  }
})(typeof self !== "undefined" ? self : globalThis);
