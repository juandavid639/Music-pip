/*
 * LAS CUENTAS DE LA VENTANA FLOTANTE: funciones puras, sin DOM ni estado.
 *
 * Vivian dentro de pip.js (que pasaba de las 5000 lineas). Salen aqui
 * porque no dependen de nada de la ventana: reciben numeros y devuelven
 * decisiones (que densidad, que maquetacion, que enseña la barra, que
 * linea de la letra suena). Son lo que las pruebas mas ejercitan, y aqui
 * se pueden leer sin las otras 4000 lineas alrededor.
 *
 * Se carga con la ventana (CONSTANTS.ARCHIVOS_DE_VENTANA), antes de
 * pip.js, que las recoge de YTMPip.PipCalculos con sus mismos nombres:
 * ningun sitio que las llamaba ha cambiado.
 */
(function (root) {
  const YTMPip = root.YTMPip;
  const { PIP_DIMENSIONS, PIP_BREAKPOINTS, PLAYBACK_RATES, SLEEP_TIMER_MINUTES, PIP_LIMITS } = YTMPip.CONSTANTS;

  // Misma red que en pip.js: sin catalogo, la clave pelada delata el hueco.
  const t = (clave, subs) => (YTMPip.Textos ? YTMPip.Textos.t(clave, subs) : clave);

  function formatTime(seconds) {
    if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
    const m = Math.floor(seconds / 60);
    const s = Math.floor(seconds % 60)
      .toString()
      .padStart(2, "0");
    return `${m}:${s}`;
  }

  function acotarAltoLetra(fraccion) {
    return Math.min(PIP_LIMITS.LYRICS_SHARE_MAX, Math.max(PIP_LIMITS.LYRICS_SHARE_MIN, fraccion));
  }

  /**
   * Decide el nivel de detalle a partir de las medidas. Es una funcion
   * pura a proposito: es la unica parte del PiP que se puede probar sin
   * una ventana flotante de verdad.
   */
  function densityFor(width, height) {
    const mini = height < PIP_BREAKPOINTS.HEIGHT_MINI;
    return {
      mini,
      // "tight" y "mini" son excluyentes: mini ya implica todo lo de tight.
      tight: !mini && height < PIP_BREAKPOINTS.HEIGHT_TIGHT,
      narrow: width < PIP_BREAKPOINTS.WIDTH_NARROW
    };
  }

  /**
   * Decide la maquetacion completa: nivel de detalle (por tamaño) mas la
   * forma de colocar las piezas (que ademas depende de si hay video).
   *
   * Pura y expuesta para poder probarla, igual que densityFor: las tres
   * formas son excluyentes entre si y eso conviene tenerlo clavado por una
   * prueba, porque si dos coincidieran las reglas CSS se solaparian.
   */
  function layoutFor(width, height, hasVideo, letraEnGrande, cine) {
    const { mini, tight, narrow } = densityFor(width, height);

    /*
     * Superpuesto: el contenido ocupa la ventana entera y los mandos flotan
     * encima translucidos, como en cualquier reproductor a pantalla
     * completa. Tres situaciones distintas acaban pidiendo lo mismo.
     *
     * 1. Ventana pequeña Y con video. En un videoclip el titulo es
     *    informacion que la propia imagen ya esta dando; repartir el poco
     *    alto que queda entre texto y video deja las dos cosas ilegibles.
     *
     * 2. La letra en grande, A CUALQUIER TAMAÑO. Y el tamaño no pinta nada
     *    aqui porque el problema no era la falta de sitio: era que la fila
     *    de mandos se colocaba encima de las lineas ("la barra cubre la
     *    letra"). Ponerle un umbral de alto lo arreglaria en las ventanas
     *    pequeñas y lo dejaria igual de tapado en las grandes, que son
     *    justo en las que uno se pone a leer la letra.
     *
     * 3. El modo cine (tanda BA), A CUALQUIER TAMAÑO y solo con video. Lo
     *    pidio el autor: al agrandar la ventana para ver el video, la
     *    informacion y los mandos se comian medio alto. Es el mismo
     *    superpuesto del punto 1, pedido a mano en vez de por falta de
     *    sitio; sin video no hay nada que ver en grande.
     */
    const overlay = Boolean(letraEnGrande) || (hasVideo && (mini || Boolean(cine)));

    return {
      mini,
      tight,
      narrow,
      /*
       * Fila (miniatura pequeña + texto al lado) o columna (imagen grande
       * arriba). Con video nunca se pasa a fila: quien abre un videoclip
       * quiere ver el video, no una miniatura de 56 px.
       *
       * `!overlay` no es una precaucion: sin el, la letra en grande en una
       * ventana baja daria compacto Y superpuesto a la vez, y las dos
       * familias de reglas CSS se pisarian. Hay una prueba que recorre
       * todos los tamaños para que nunca vuelvan a coincidir dos.
       */
      compact: mini && !hasVideo && !overlay,
      expanded: !mini && !hasVideo && !overlay,
      overlay
    };
  }

  /*
   * Con que tamaño se abre la ventana.
   *
   * Son dos preguntas, no una, y por eso devuelve dos cosas: con que
   * medidas nace la ventana, y si cuenta como "ampliada" a efectos del
   * boton ⤢. La segunda no se deduce de la primera con un `===`: un
   * tamaño recordado a mano casi nunca coincide al pixel con
   * PIP_DIMENSIONS.EXPANDED, y si `expandida` saliera de comparar
   * igualdad, el primer clic en ⤢ de una ventana recordada grande la
   * ENCOGERIA a 380x560. El boton dice "ampliar"; encoger es lo contrario
   * de lo que promete.
   *
   * Por eso se mira solo el ALTO: lo que el boton ⤢ enseña de mas —la
   * caratula grande, el panel de letras— crece hacia abajo, y es tambien
   * el alto lo que miran los umbrales de layoutFor. Una ventana recordada
   * tan alta como la ampliada ya esta enseñando lo mismo, asi que el
   * siguiente clic debe compactar.
   *
   * `ultimo` puede ser null (nunca se ha anotado ninguno): entonces manda
   * el compacto de siempre, no un numero inventado aqui.
   *
   * Pura y expuesta para poder probarla sin abrir ninguna ventana.
   */
  function dimensionesIniciales(pipSize, ultimo) {
    if (pipSize === "expanded") {
      return {
        width: PIP_DIMENSIONS.EXPANDED.width,
        height: PIP_DIMENSIONS.EXPANDED.height,
        expandida: true
      };
    }
    if (pipSize === "last" && ultimo) {
      return {
        width: ultimo.width,
        height: ultimo.height,
        expandida: ultimo.height >= PIP_DIMENSIONS.EXPANDED.height
      };
    }
    return {
      width: PIP_DIMENSIONS.COMPACT.width,
      height: PIP_DIMENSIONS.COMPACT.height,
      expandida: false
    };
  }

  /**
   * La opacidad que le toca a la ventana. Pura y expuesta para probarla.
   *
   * Pausada vuelve entera SIEMPRE, y no es un capricho: la ventana medio
   * borrada es la señal de que la musica sigue: si tambien se atenuara en
   * pausa, el estado dejaria de distinguirse.
   *
   * No se acota el porcentaje aqui. El techo vive en PIP_LIMITS y lo
   * aplica la normalizacion; volver a ponerlo en esta linea seria tener el
   * mismo limite en dos sitios, que es como este proyecto se ha metido en
   * casi todos sus fallos.
   *
   * La cuenta se escribe (100 - t) / 100 y no 1 - t / 100 por un motivo
   * tonto pero visible: la segunda forma da 0.19999999999999996 para un 80,
   * y ese numero acabaria tal cual dentro de la variable CSS.
   */
  function opacidadDelPip(transparencia, sonando) {
    if (!sonando || !(transparencia > 0)) return 1;
    return (100 - transparencia) / 100;
  }

  /**
   * Si la ventana va en claro. «Automatico» sigue al sistema; «De la
   * caratula» parte siempre del oscuro (sus cuentas de contraste se hicieron
   * contra el fondo oscuro, ver THEME_* en constants.js). Pura.
   */
  function temaClaro(tema, sistemaClaro) {
    if (tema === "light") return true;
    if (tema === "auto") return Boolean(sistemaClaro);
    return false;
  }

  /**
   * Cómo se escribe una velocidad para que la lea una persona.
   *
   * El signo de multiplicar de verdad (×, U+00D7), no una equis: "1.5x" es
   * como lo escribe un programador, "1,5×" es como se lee. El separador
   * decimal ya no está escrito aquí: es del idioma —coma en español, punto
   * en inglés— así que sale del catálogo como cualquier otro texto. Pura
   * mientras el catálogo no cambie, que es lo que la caché garantiza.
   */
  function textoVelocidad(rate) {
    return String(rate).replace(".", t("separador_decimal")) + "×";
  }

  /**
   * La siguiente posición del ciclo.
   *
   * BUSCA LA ACTUAL EN LA LISTA en vez de llevar un índice guardado, y esa
   * es toda la gracia. La velocidad de verdad la manda el <video>, no esta
   * ventana: si YouTube Music recarga la pista y la devuelve a 1×, un índice
   * propio seguiría creyendo que vamos por 1,5× y el siguiente clic saltaría
   * a 0,75× sin pasar por donde el usuario esperaba. Preguntándoselo al
   * estado, el ciclo siempre avanza desde lo que de verdad está sonando.
   *
   * Si la actual NO está en la lista —porque la puso otro, o porque quedó a
   * medias— `indexOf` da -1 y se aterriza en el primer valor, que es 1×.
   * Ver el comentario de PLAYBACK_RATES: ese orden está elegido para que
   * este caso caiga en la velocidad normal y no en la lenta.
   *
   * Pura.
   */
  function siguienteVelocidad(actual) {
    const i = PLAYBACK_RATES.indexOf(actual);
    return PLAYBACK_RATES[(i + 1) % PLAYBACK_RATES.length];
  }

  /**
   * La siguiente posición del ciclo: apagado → 15 → 30 → 60 → apagado.
   *
   * Devuelve MINUTOS para el comando, con 0 significando "apágalo". Cicla
   * sobre lo que se PIDIÓ (`sleepTimer.minutes`), no sobre lo que queda:
   * el restante baja cada segundo y no está nunca en la lista. Es el mismo
   * criterio que la velocidad —preguntarle al estado, no al botón— y la
   * misma red: un valor que no esté en la lista (lo puso un comando raro)
   * aterriza en la primera opción, que es la corta.
   *
   * Pura.
   */
  function siguienteTemporizador(actualMin) {
    const i = SLEEP_TIMER_MINUTES.indexOf(actualMin);
    if (i === -1) return SLEEP_TIMER_MINUTES[0];
    // Después de la última opción toca apagar, no volver a empezar: un
    // ciclo sin salida sería un temporizador que no se puede quitar.
    if (i === SLEEP_TIMER_MINUTES.length - 1) return 0;
    return SLEEP_TIMER_MINUTES[i + 1];
  }

  /**
   * Que linea esta sonando en el segundo `currentTime`: la de mayor tiempo
   * de inicio que ya haya empezado. -1 si ninguna ha empezado o si la
   * letra no trae tiempos.
   *
   * Pura y expuesta para poder probarla, como timelineFor. Dos detalles
   * con intencion:
   *  - No se asume que las lineas vengan ordenadas: se busca el maximo,
   *    no el ultimo del recorrido.
   *  - Las lineas con time null se SALTAN. Compararlas directamente seria
   *    una trampa silenciosa: null <= 30 es true en JavaScript (null se
   *    convierte en 0) y todas las lineas de una letra sin tiempos
   *    pasarian el filtro como si empezaran en el segundo 0.
   */
  function activeLyricAt(lines, currentTime) {
    if (!Array.isArray(lines) || !Number.isFinite(currentTime)) return -1;
    let mejor = -1;
    let mejorTiempo = -Infinity;
    for (let i = 0; i < lines.length; i++) {
      const linea = lines[i];
      if (!linea || !Number.isFinite(linea.time)) continue;
      if (linea.time <= currentTime && linea.time >= mejorTiempo) {
        mejor = i;
        mejorTiempo = linea.time;
      }
    }
    return mejor;
  }

  /**
   * Cuanto de la linea va cantado en el segundo `t`, de 0 a 1 (tanda BC).
   * Pura y expuesta, como activeLyricAt.
   *
   * Con palabras con tiempo (Better Lyrics), por LETRAS: lo que ocupan las
   * palabras ya cantadas mas la parte de la que suena. Es lo que hace que
   * el recorrido se pare en una palabra larga y corra en las cortas, como
   * en la pagina. Sin palabras, la linea se reparte entera por su
   * duracion, y sin duracion hasta donde empieza la siguiente.
   */
  function avanceDeLinea(linea, t, siguienteTime) {
    if (!linea || !Number.isFinite(linea.time) || !Number.isFinite(t)) return 0;
    if (t <= linea.time) return 0;
    const palabras = linea.palabras;
    if (Array.isArray(palabras) && palabras.length) {
      let total = 0;
      for (const p of palabras) total += p[0];
      let cantadas = 0;
      for (const [letras, inicio, duracion] of palabras) {
        if (t >= inicio + duracion) cantadas += letras;
        else if (t > inicio) cantadas += letras * ((t - inicio) / duracion);
        else break;
      }
      return total > 0 ? Math.min(1, cantadas / total) : 0;
    }
    const fin = Number.isFinite(linea.duration)
      ? linea.time + linea.duration
      : Number.isFinite(siguienteTime) && siguienteTime > linea.time
        ? siguienteTime
        : null;
    if (fin === null) return 1;
    return Math.min(1, (t - linea.time) / (fin - linea.time));
  }

  /**
   * Cuanto hay que desplazar el panel para dejar la linea centrada. Pura y
   * a partir de rectangulos, no de offsetTop: offsetTop se mide contra el
   * antepasado posicionado, que no tiene por que ser el panel.
   */
  function centrarEnElPanel(cajaLinea, cajaPanel, scrollActual) {
    const relativa = cajaLinea.top - cajaPanel.top;
    return scrollActual + relativa - (cajaPanel.height - cajaLinea.height) / 2;
  }

  /*
   * Que enseñar en la barra y en el contador, a partir de lo que dice el
   * <video>. Funcion pura para poder probarla: la maquetacion ya me enseño
   * que lo que no se puede probar se rompe en silencio.
   *
   * EL FALLO QUE ORIGINO ESTO: la barra se acotaba con Math.min(t, dur)
   * pero el contador de texto pintaba `state.currentTime` a pelo. En cuanto
   * el reproductor daba un tiempo mayor que la duracion -- al encadenar la
   * siguiente cancion, cuando el elemento aun no ha publicado la duracion
   * nueva -- las dos mitades de la misma informacion se contradecian: los
   * digitos seguian subiendo mientras la barra estaba clavada en el tope.
   *
   * La invariante, y esta si se puede sostener: EL CONTADOR Y LA BARRA
   * NUNCA SE CONTRADICEN. Salen los dos del mismo numero.
   *
   * Si la duracion no se conoce (0, NaN o Infinity, que es lo que devuelve
   * un MediaSource al que aun no le han fijado la duracion) no se arrastra
   * el tiempo de la pista anterior: se muestra 0:00 y la barra se
   * deshabilita. Preferimos decir "todavia no lo se" a mentir con
   * seguridad, y dura lo que tarde el siguiente `timeupdate`.
   */
  function timelineFor(currentTime, duration) {
    const dur = Number.isFinite(duration) && duration > 0 ? duration : 0;
    const raw = Number.isFinite(currentTime) && currentTime > 0 ? currentTime : 0;
    return {
      duration: dur,
      elapsed: dur ? Math.min(raw, dur) : 0,
      seekable: dur > 0
    };
  }

  YTMPip.PipCalculos = {
    formatTime: formatTime,
    acotarAltoLetra: acotarAltoLetra,
    densityFor: densityFor,
    layoutFor: layoutFor,
    dimensionesIniciales: dimensionesIniciales,
    opacidadDelPip: opacidadDelPip,
    temaClaro: temaClaro,
    textoVelocidad: textoVelocidad,
    siguienteVelocidad: siguienteVelocidad,
    siguienteTemporizador: siguienteTemporizador,
    activeLyricAt: activeLyricAt,
    avanceDeLinea: avanceDeLinea,
    centrarEnElPanel: centrarEnElPanel,
    timelineFor: timelineFor
  };
})(typeof self !== "undefined" ? self : globalThis);
