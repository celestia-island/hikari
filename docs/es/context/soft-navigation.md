# Navegación suave: un único contexto de router para la familia

Un salto dentro del sitio o intercambia la página en el sitio, o es una navegación completa — y
cada fallo debe caer en la navegación completa, nunca en una página muerta. La familia tiene UN
solo contexto de navegación suave: el `runtime/softNavigation.ts` de hikari. Cada host MPA que
quiera saltos sin destello blanco — la shell de documentación de lagrange hoy, cualquier futuro
runtime de host — lo instala, cablea dos callbacks, y nunca vuelve a montar su propia secuencia
de fetch/swap/fallback.

## La escalera de repliegue

La navegación suave es una optimización, nunca una dependencia de corrección. Cada fallo cae en
una navegación completa del navegador (el camino MPA plano):

- **Pre-instalación** — un `navigateTo` programático antes de que el host arranque toma
  `location.assign`.
- **La puerta** — una URL que no es un documento del mismo origen (cross-origin, no-`.html`)
  toma la navegación plana en su propia puerta.
- **Fallo de fetch/parse** — la página vieja sigue viva; `location.assign` vuelve a navegar.
- **Un swap fallido tras el desmontaje** (punto de montaje de la shell desaparecido, callback
  de actualización que lanza y cuyo reintento también falla) — `location.assign` es la salida
  honesta: la propia recuperación de arranque de la página destino corre entonces contra un
  documento fresco.
- **Un fallo de montaje tras el swap** — también `location.assign`. El comportamiento antiguo
  (registrar y seguir) dejaba «URL avanzada, página muerta»: el contrato de arranque ya había
  corrido sobre un documento que ya no podía satisfacerlo, y nada lo recuperaría jamás. Una
  carga fresca vuelve a ejecutar el contrato entero.

## El orden de commit es crítico

Bajo una View Transition el callback de actualización — y por tanto el swap del DOM — queda
APLAZADO. Empujar el historial y relanzar el montaje del host antes de que
`updateCallbackDone` se estabilice hidrata el markup VIEJO: el lector ve el contenido nuevo sin
nada cableado, estrictamente peor que el destello blanco que este router elimina. El pipeline
espera `updateCallbackDone` ANTES de `pushState` + `rerun` (medido en Chromium real; el defecto
sobrevivió seis rondas de revisión todas verdes en lagrange #224 porque happy-dom no tiene View
Transition).

Un `updateCallbackDone` RESUELTO dice «el callback corrió», no «el swap aterrizó» — una shell
desaparecida hace que el swap devuelva false dentro de una transición perfectamente resuelta. El
veredicto del callback cruza el await, y un commit fallido vuelve a la escalera de repliegue.

## El único contexto

`installSoftNavigation(host, options)` instala el pipeline una vez por página (una segunda
instalación es un no-op ruidoso: avisa y conserva el PRIMER host registrado):

- `applyPayload(payload)` / `applyMarkup(markup)` — los dos escritores del swap (los hosts
  reales guardan el payload y el markup en nodos distintos). Devolver false informa de un nodo
  desaparecido; el router se repliega en vez de absorber el fallo en el sitio.
- `unmountPage()` — desmonta la app viva de la página saliente ANTES de cualquier escritura de
  markup.
- `rerun()` — hace vivir el documento intercambiado. Un rechazo cabalga la escalera de
  repliegue.
- `select(doc)` — opcional; extrae las piezas del documento obtenido. El predeterminado lee
  `#lagrange-page-data` (payload) y `#app` (markup) — las formas del shell de documentación.
- `applyMeta(doc)` — opcional; el predeterminado escribe `document.title`, `<html lang>` y la
  meta descripción desde el documento obtenido. Una navegación suave que deja atrás el título de
  pestaña y el idioma de la página vieja es un defecto (el residuo de lagrange #224 que este
  predeterminado cierra).
- `onPush()` — opcional; el predeterminado lleva el viewport al principio en una navegación
  fresca (las entradas atrás/adelante restauran su propio desplazamiento con el
  `scrollRestoration` del navegador).
- `options.documentSuffix` — el sufijo de ruta navegable en suave, `".html"` por defecto.

`navigateTo(href)` es la entrada programática (enlaces de la barra lateral, selectores de
idioma): antes de la instalación toma `location.assign`; después de la instalación ejecuta el
mismo pipeline que un clic. La interceptación excluye clics modificados, botones no primarios,
`target` != `_self`, enlaces `download`, **cualquier destino de fragmento** — un commit de
pushState no puede entregar el desplazamiento al fragmento (el salto de hash del navegador solo
corre en una navegación real), así que los enlaces de fragmento toman la navegación completa,
que maneja el desplazamiento de forma nativa — y hrefs cross-origin / no-documento.

El pipeline se reporta al registro del runtime (`readHkRuntime("softNavigation")`) al instalarse
y pulsa en cada navegación suave y en cada repliegue a navegación completa, para que las
ocurrencias de campo sean contables.

## Un ejemplo en marcha

Las formas predeterminadas se exportan para que un host pueda reutilizarlas en lugar de
reescribir los selectores del shell de documentación. La tarjeta analiza un pequeño documento de
muestra al montar y muestra qué extrae `defaultSelect`: el JSON de payload de
`#lagrange-page-data` y el markup dentro de `#app`.

```hikari tsx
import { onMounted, ref } from "vue";
import { defaultSelect } from "@celestia-island/hikari/runtime";

const sampleHtml = `<!doctype html>
<html lang="en">
  <head><title>Components — Button</title></head>
  <body>
    <script id="lagrange-page-data" type="application/json">{"page":"button"}</script>
    <div id="app"><main>Button page body</main></div>
  </body>
</html>`;

export default {
  setup() {
    const payload = ref<string | null>(null);
    const markup = ref<string | null>(null);

    onMounted(() => {
      const doc = new DOMParser().parseFromString(sampleHtml, "text/html");
      const selected = defaultSelect(doc);
      payload.value = selected ? selected.payload : null;
      markup.value = selected ? selected.markup : null;
    });

    return () => (
      <div style={{ display: "grid", gap: "8px" }}>
        <p>{`payload: ${payload.value ?? "not read yet"}`}</p>
        <p>{`markup: ${markup.value ?? "not read yet"}`}</p>
      </div>
    );
  },
};
```

Un documento sin ninguno de los dos nodos hace que `defaultSelect` devuelva `null`, y el pipeline
trata eso como un host incapaz de renderizar la página y entrega la navegación al repliegue de
navegación completa. El argumento `doc` es el documento destino ya analizado que el pipeline ya
trajo — el callback nunca hace fetch.

El shell documentado instala el pipeline al arrancar; una tarjeta viva no debe llamar a
`installSoftNavigation` otra vez (una segunda instalación avisa y conserva el primer host).
`navigateTo` es la entrada programática que expone el shell instalado, y el botón de abajo usa la
propia instalación del shell de documentación para saltar a otra página en el sitio.

```hikari tsx
import { navigateTo } from "@celestia-island/hikari/runtime";

export default () => (
  <div style={{ display: "grid", gap: "8px" }}>
    <button
      type="button"
      onClick={() => { void navigateTo("../components/button.html"); }}
    >
      Open the Button page through soft navigation
    </button>
    <p>Clicking leaves this page without a white flash; the docs shell swaps it in place.</p>
  </div>
);
```

Pulsar deja esta página: el shell de documentación ya instaló el contexto, así que `navigateTo`
cabalga su fetch, su swap y su orden de commit en lugar de asignar `location`. En un host que aún
no ha instalado el router, la misma llamada recae en `location.assign`, que es el primer peldaño
de la escalera de arriba.

## Quién lo consume

- **El shell de documentación de lagrange** — cablea `applyPayload`/`applyMarkup` a su etiqueta
  script `#lagrange-page-data` y a su punto de montaje `#app`, `rerun` a su setup de página, e
  importa `navigateTo` para la barra lateral y el selector de idioma. No guarda ningún código de
  fetch/swap propio.
- **Cualquier futuro host MPA** — importa el mismo pipeline a nivel de módulo y guarda la misma
  escalera de repliegue, el mismo orden de commit y la misma puerta de interceptación.

## Qué no pertenece aquí

Un host que importa `fetch` + swap de `innerHTML` + `history.pushState` para los saltos dentro
del sitio es una bifurcación del router: re-aprende el orden VT, los descartes de navegación
obsoleta y la escalera de repliegue que el runtime ya maneja, y rearma el defecto de página
muerta con cada nuevo llamador. La excepción es una frontera de host que no puede alcanzar el
bundle de ningún modo — y también esa copia el contrato, a gritos.

## Páginas relacionadas

- [Descripción general](./overview.md) — el mapa de la sección y la lista de comprobación del
  orden de arranque.
- [El portapapeles: un solo contexto para la familia](./clipboard.md) — el contexto MPA hermano
  migrado en el mismo paso.
- [FaceShell](../components/face-shell.md) — el shell cuyo punto de montaje intercambia un select
  del host.
- [Cromo de página: la gramática de la barra de acciones](../design/page-chrome.md) — el cromo
  de página que una navegación suave debe mantener coherente.
