# Music PiP

Extensión de Chrome (Manifest V3) que abre una **ventana flotante** (Document
Picture-in-Picture) para controlar la música que suena en una pestaña: carátula o
vídeo, título, artista, progreso, controles, letra sincronizada, ecualizador y
espectro. Siempre encima, mientras trabajas en otra cosa.

No es oficial ni está afiliada a Google, YouTube, Spotify ni a ningún otro sitio:
maneja los controles que la propia página ya tiene y no toca la reproducción.

**Estado:** publicada en la Chrome Web Store desde la 1.0.0 (2026-09-25). Lo que
cambia en cada versión está en [`CHANGELOG.md`](CHANGELOG.md).

## Dónde funciona

| Sitio | Permiso |
| --- | --- |
| YouTube Music, YouTube, Spotify | Fijo (`host_permissions`) |
| SoundCloud, Deezer, Apple Music | Opcional: se activa desde Preferencias |

Los sitios opcionales piden su permiso solo a quien los activa; así, añadir uno no
desactiva la extensión a todos los usuarios al actualizar.

## Qué hace

- **Ventana flotante** con carátula o vídeo real, título, artista, barra de progreso
  arrastrable y controles: reproducir, anterior/siguiente, saltos, volumen, «me
  gusta», repetir, aleatorio, velocidad y temporizador de apagado.
- **Letra sincronizada** (karaoke) cuando la página la ofrece —la del sitio o la de
  Better Lyrics—, con la línea que suena llenándose palabra a palabra, adelanto de
  las siguientes y modo escenario con la letra en grande.
- **Ecualizador de cinco bandas** con ajustes hechos, ajustes propios y memoria por
  canción. Viene apagado: encenderlo es una decisión del usuario.
- **Espectro** en tres formas (onda, barras, anillo), en el color del tema, uno
  propio, arcoíris, una paleta o el color de lo que suena.
- **Aspecto:** cuatro temas (oscuro, claro, automático y teñido con la carátula),
  color de acento, halo en el borde (fijo o latiendo con la música), carátula en
  disco de vinilo, fundido entre carátulas y modo cine.
- **Atajos de teclado** dentro de la ventana y del navegador, estado en el icono de
  la barra y un menú con ajustes rápidos.
- **Historial de escucha** opcional y guardado solo en el navegador.
- Si el sitio cambia y falta un control, **la ventana lo dice** en vez de fallar en
  silencio.

Lo que **no** hace: no recoge datos (las preferencias se guardan en el navegador) y
no toca nada fuera de los sitios de la tabla. Ver
[`tienda/politica-de-privacidad.html`](tienda/politica-de-privacidad.html).

La lista completa, con la historia de cada función, está en
[`docs/funciones.md`](docs/funciones.md).

## Probarla sin publicar

1. Abrir `chrome://extensions` y activar el **modo de desarrollador**.
2. **Cargar descomprimida** y elegir esta carpeta.
3. Abrir un sitio de la tabla, reproducir algo y pulsar el botón **PiP** de la página
   (o el icono de la extensión).

No hay paso de compilación: la extensión se carga tal cual desde la raíz.

## Desarrollo

Requiere Node 21 o superior (solo para pruebas y herramientas).

```bash
npm ci
```

```bash
npm test
```

```bash
npm run lint
```

```bash
npm run humo
```

```bash
npm run empaquetar
```

- `npm test` corre la suite entera (jsdom, unos 3–4 minutos); también en CI con cada
  push y cada pull request (`.github/workflows/pruebas.yml`).
- `npm run lint` es ESLint con dos reglas: nombres que no existen y variables que nadie
  usa.
- `npm run humo` carga la extensión en un navegador de verdad y la pasea por YouTube
  real. Necesita el Chromium de Playwright (`npx playwright install chromium`). Solo en
  local, antes de publicar.
- `npm run empaquetar` genera `dist/music-pip-<versión>.zip` con lista blanca y sin
  comentarios. Ojo: **pisa** el zip de esa versión si ya existe; sube antes la versión
  del manifiesto.

Más detalle en [`docs/desarrollo.md`](docs/desarrollo.md) y
[`docs/pruebas.md`](docs/pruebas.md).

## Cómo está hecha

- **JavaScript plano, sin módulos ni build.** Cada archivo es un script clásico que se
  cuelga del espacio común `YTMPip`; el orden de carga es el del manifiesto.
- **Un adaptador por sitio** (`src/content/*-adapter.js`) firma el contrato de
  `adapter-registry.js`, que elige el del sitio por `hostname`. Lo específico de cada
  sitio vive solo ahí.
- **La ventana se construye desde la pestaña.** `requestWindow()` exige un clic en la
  propia página, y un script cargado dentro de la ventana no tendría acceso a
  `chrome.runtime`; por eso `pip.js` corre en el mundo aislado de la pestaña y monta el
  documento de la ventana por DOM.
- **La ventana se carga al abrirla.** En cada pestaña solo está lo que funciona con la
  ventana cerrada (lectura del estado, mandos, ecualizador, temporizador) y el
  lanzador; `pip.js` y lo que solo pinta dentro de ella los inyecta el service worker
  cuando hace falta.
- **El service worker** recuerda qué pestaña suena, reenvía los comandos del menú y de
  los atajos, pinta el icono y registra los sitios opcionales.

El porqué de cada una de estas decisiones está en [`docs/diseno/`](docs/diseno/README.md).

## Estructura

| Carpeta | Qué hay |
| --- | --- |
| `src/background/` | Service worker |
| `src/content/` | Adaptadores por sitio, lectura del estado, mandos, ecualizador, temporizador, lanzador |
| `src/pip/` | La ventana flotante: `pip.js`, `calculos.js`, `atajos.js`, `pip.html`, `pip.css` |
| `src/popup/` | Menú del icono (y ventana de respaldo sin Document PiP) |
| `src/options/` | Preferencias, con vista previa en vivo |
| `src/shared/` | Constantes, mensajes, ajustes, textos, iconos, paletas |
| `src/bienvenida/`, `src/historial/` | Página de bienvenida e historial de escucha |
| `_locales/` | Textos en inglés (por defecto) y español |
| `tests/` | Pruebas unitarias, de selectores y de integración, con sus fixtures |
| `tools/` | Empaquetado, prueba de humo, diagnósticos y scripts de mutación |
| `tienda/` | Ficha, capturas y política de privacidad de la Chrome Web Store (no viaja en el zip) |
| `docs/` | La documentación larga |

## Documentación

- [`docs/funciones.md`](docs/funciones.md): todo lo que hace, función a función.
- [`docs/diseno/`](docs/diseno/README.md): cómo funciona cada parte y por qué.
- [`docs/pruebas.md`](docs/pruebas.md): qué vigila cada batería y la verificación por
  mutación.
- [`docs/desarrollo.md`](docs/desarrollo.md): modo desarrollador, vista previa,
  empaquetado y publicación.
- [`docs/decisiones/`](docs/decisiones/README.md): el registro de decisiones, tanda a
  tanda y versión a versión.
- [`docs/pendiente.md`](docs/pendiente.md): lo que queda abierto.

## Licencia

MIT. Ver [`LICENSE`](LICENSE).
