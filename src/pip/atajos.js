/*
 * LOS ATAJOS DE TECLADO DE LA VENTANA FLOTANTE: que tecla hace que, y
 * cuando una pulsacion NO es nuestra.
 *
 * Salen de pip.js por lo mismo que calculos.js: la decision es pura (datos
 * de la pulsacion y del foco, nombre de la accion o null) y se prueba
 * entera sin ventana. Lo que se queda en pip.js es el cableado: ACCIONES,
 * que une cada nombre con su mando, y manejarAtajo, que escucha el teclado.
 *
 * Se carga con la ventana (CONSTANTS.ARCHIVOS_DE_VENTANA), antes de pip.js.
 */
(function (root) {
  const YTMPip = root.YTMPip;

  /*
   * Que tecla hace que. Los nombres de la izquierda son los de
   * KeyboardEvent.key; los de la derecha, acciones de ACCIONES.
   *
   * La eleccion no es mia: son las mismas que YouTube lleva usando toda
   * la vida (k para pausar, j y l para saltar diez segundos, m para
   * silenciar). Inventarme otras seria pedirle al usuario que aprenda un
   * teclado nuevo para la misma musica.
   */
  const ATAJOS = {
    " ": "reproduccion",
    k: "reproduccion",
    ArrowRight: "adelantar",
    l: "adelantar",
    ArrowLeft: "retroceder",
    j: "retroceder",
    ArrowUp: "subirVolumen",
    ArrowDown: "bajarVolumen",
    n: "siguiente",
    p: "anterior",
    m: "silenciar"
  };

  /*
   * Que acciones aguantan que se mantenga la tecla pulsada.
   *
   * Dejar el dedo en la flecha para subir el volumen poco a poco es lo
   * que cualquiera espera. Dejarlo en la "n" salta treinta canciones en
   * dos segundos, y de eso no se vuelve: la cola ya no esta donde estaba.
   * Pausar treinta veces seguidas tampoco tiene sentido.
   */
  const ADMITEN_REPETICION = ["adelantar", "retroceder", "subirVolumen", "bajarVolumen"];

  /*
   * Tipos de <input> que NO se escriben con letras. Cualquier otro tipo
   * —incluido el vacio, que para el navegador es "text"— es un campo de
   * texto, y en un campo de texto la "m" es una eme y no un silenciador.
   *
   * Va escrito por lo que NO es a proposito: la lista de tipos que si son
   * de texto (text, search, url, email, tel, password, date, number…)
   * crece con cada version de HTML, y olvidarse de uno significa comerse
   * lo que el usuario escribe. Olvidarse en esta lista, en cambio, solo
   * significa que un atajo no funciona en un control raro.
   */
  const TIPOS_QUE_NO_ESCRIBEN = [
    "button",
    "checkbox",
    "color",
    "file",
    "hidden",
    "image",
    "radio",
    "range",
    "reset",
    "submit"
  ];

  /*
   * Que atajo corresponde a una pulsacion, o null si ninguno.
   *
   * `pulsacion`: { key, ctrl, alt, meta, repetida }.
   * `foco`: { etiqueta, tipo, rol, editable } — lo que hay enfocado, ya
   * leido del DOM por focoDe(). Se pasa como datos y no como elemento
   * para que esta funcion sea pura y se pueda probar entera sin montar
   * una ventana flotante, que es justo lo que jsdom no puede darme.
   *
   * El orden de las reglas es el orden de las prioridades, y todas dicen
   * lo mismo: el navegador ya tenia dueño para esas teclas y esta ventana
   * no es quien para quitarselo.
   *
   * Pura y expuesta para poder probarla.
   */
  function atajoPara(pulsacion, foco) {
    if (!pulsacion || !pulsacion.key) return null;
    const donde = foco || {};

    // 1. Con Ctrl, Alt o Cmd la combinacion es del navegador o del
    //    sistema (Ctrl+W cierra, Alt+Flecha navega). Ni tocarlas.
    if (pulsacion.ctrl || pulsacion.alt || pulsacion.meta) return null;

    // 2. Donde se escribe, se escribe. Ninguna tecla es un atajo dentro
    //    de un campo de texto ni de algo editable.
    if (donde.editable) return null;
    if (donde.etiqueta === "textarea") return null;
    if (donde.etiqueta === "input" && TIPOS_QUE_NO_ESCRIBEN.indexOf(donde.tipo) === -1) return null;

    /*
     * Se normaliza DESPUES de descartar los campos de texto: en un campo
     * de texto da igual si la tecla era "M" o "m", no se toca ninguna de
     * las dos. Solo las teclas de una letra se pasan a minuscula; hacerlo
     * con todas convertiria "ArrowUp" en "arrowup" y el mapa dejaria de
     * encontrarla.
     */
    const tecla = pulsacion.key.length === 1 ? pulsacion.key.toLowerCase() : pulsacion.key;

    /*
     * 3. Un deslizador enfocado se mueve con las flechas, y eso es suyo.
     *    Robarselo para el volumen dejaria la barra de tiempo imposible
     *    de usar con teclado. Solo se comprueban las flechas y no Inicio,
     *    Fin o AvPag —que el deslizador tambien atiende— porque esta
     *    funcion no las reclama: una guardia contra una tecla que nadie
     *    pide es codigo que no hace nada y que nadie descubre roto.
     */
    const esFlecha = tecla === "ArrowUp" || tecla === "ArrowDown" || tecla === "ArrowLeft" || tecla === "ArrowRight";
    const deslizador = donde.etiqueta === "input" && donde.tipo === "range";
    if (deslizador && esFlecha) return null;
    if (donde.etiqueta === "select" && esFlecha) return null;

    /*
     * 4. Un boton enfocado se pulsa con la barra espaciadora. Sin esto,
     *    tabular hasta "siguiente" y pulsar espacio pausaria la musica en
     *    vez de cambiar de cancion, que es lo contrario de lo que el foco
     *    esta prometiendo.
     *
     *    Se mira el ROL y no solo la etiqueta porque las lineas de la
     *    letra son <div role="button" tabindex="0">: son botones para
     *    todo el mundo menos para un `tagName === "button"`.
     *
     *    Enter no aparece aqui por lo mismo que Inicio y Fin: no esta en
     *    ATAJOS, asi que no hay nada que devolverle a nadie.
     */
    const esBoton = donde.etiqueta === "button" || donde.rol === "button";
    if (esBoton && tecla === " ") return null;

    if (!Object.prototype.hasOwnProperty.call(ATAJOS, tecla)) return null;
    const accion = ATAJOS[tecla];

    // 5. Y lo ultimo, mantener la tecla pulsada.
    if (pulsacion.repetida && ADMITEN_REPETICION.indexOf(accion) === -1) return null;

    return accion;
  }

  /*
   * Traduce el elemento enfocado a los cuatro datos que atajoPara mira.
   * Es la unica parte que toca el DOM, y es deliberadamente tonta: todo
   * lo que decida algo vive en la funcion pura de arriba.
   */
  function focoDe(el) {
    if (!el) return { etiqueta: "", tipo: "", rol: "", editable: false };
    return {
      etiqueta: String(el.tagName || "").toLowerCase(),
      tipo: String(el.type || "").toLowerCase(),
      rol: el.getAttribute ? String(el.getAttribute("role") || "").toLowerCase() : "",
      editable: Boolean(el.isContentEditable)
    };
  }

  YTMPip.PipAtajos = {
    atajoPara: atajoPara,
    focoDe: focoDe
  };
})(typeof self !== "undefined" ? self : globalThis);
