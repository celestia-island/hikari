# Navegación suave: un único contexto de router para la familia

Un salto dentro del sitio o intercambia la página en el sitio, o es una
navegación completa — y cada fallo debe caer en la navegación completa,
nunca en una página muerta. La familia tiene UN solo contexto de
navegación suave: el `runtime/softNavigation.ts` de hikari. Cada host MPA
que quiera saltos sin destello blanco — la shell de documentación de
lagrange hoy, cualquier futuro runtime de host — lo instala, cablea dos
callbacks, y nunca vuelve a montar su propia secuencia de
fetch/swap/fallback.

## La escalera de repliegue

La navegación suave es una optimización, nunca una dependencia de
corrección. Cada fallo cae en una navegación completa del navegador (el
camino MPA plano):

- **Pre-instalación** — un `navigateTo` programático antes de que el host
  arranque toma `location.assign`.
- **La puerta** — una URL que no es un documento del mismo origen
  (cross-origin, no-`.html`) toma la navegación plana en su propia puerta.
- **Fallo de fetch/parse** — la página vieja sigue viva; `location.assign`
  vuelve a navegar.
- **Un swap fallido tras el desmontaje** (punto de montaje de la shell
  desaparecido, callback de actualización que lanza y cuyo reintento
  también falla) — `location.assign` es la salida honesta: la propia
  recuperación de arranque de la página destino corre entonces contra un
  documento fresco.
- **Un fallo de montaje tras el swap** — también `location.assign`. El
  comportamiento antiguo (registrar y seguir) dejaba «URL avanzada, página
  muerta»: el contrato de arranque ya había corrido sobre un documento que
  ya no podía satisfacerlo, y nada lo recuperaría jamás. Una carga fresca
  vuelve a ejecutar el contrato entero.

## El orden de commit es crítico

Bajo una View Transition el callback de actualización — y por tanto el
swap del DOM — queda APLAZADO. Empujar el historial y relanzar el montaje
del host antes de que `updateCallbackDone` se estabilice hidrata el markup
VIEJO: el lector ve el contenido nuevo sin nada cableado, estrictamente
peor que el destello blanco que este router elimina. El pipeline espera
`updateCallbackDone` ANTES de `pushState` + `rerun` (medido en Chromium
real; el defecto sobrevivió seis rondas de revisión todas verdes en
lagrange #224 porque happy-dom no tiene View Transition).

Un `updateCallbackDone` RESUELTO dice «el callback corrió», no «el swap
aterrizó» — una shell desaparecida hace que el swap devuelva false dentro
de una transición perfectamente resuelta. El veredicto del callback cruza
el await, y un commit fallido vuelve a la escalera de repliegue.

## El único contexto

`installSoftNavigation(host, options)` instala el pipeline una vez por
página (una segunda instalación es un no-op ruidoso: avisa y conserva el
primer host registrado):

- `applyPayload(payload)` / `applyMarkup(markup)` — los dos escritores del
  swap (los hosts reales guardan el payload y el markup en nodos
  distintos). Devolver false informa de un nodo desaparecido; el router
  se repliega en vez de absorber el fallo en el sitio.
- `unmountPage()` — desmonta la app viva de la página saliente ANTES de
  cualquier escritura de markup.
- `rerun()` — pone en vivo el documento intercambiado. Un rechazo toma la
  escalera de repliegue.
- `select(doc)` — opcional; extrae las piezas del documento traído. El
  por defecto lee `#lagrange-page-data` (payload) y `#app` (markup) — las
  formas de la shell de documentación.
- `applyMeta(doc)` — opcional; el por defecto escribe `document.title`,
  `<html lang>` y la meta description desde el documento traído. Una
  navegación suave que deja atrás el título de pestaña y el idioma de la
  página vieja es un defecto (el residual de lagrange #224 que este
  por defecto cierra).
- `onPush()` — opcional; el por defecto desplaza el viewport al inicio en
  una navegación fresca (las entradas atrás/adelante restauran su propio
  scroll mediante el `scrollRestoration` del navegador).
- `options.documentSuffix` — el sufijo de pathname navegable, por defecto
  `".html"`.

`navigateTo(href)` es la entrada programática (enlaces de la barra
lateral, selectores de idioma): antes de la instalación toma
`location.assign`; tras la instalación corre el mismo pipeline que un
clic. La intercepción excluye los clics con modificadores, los botones no
primarios, `target` != `_self`, los enlaces `download`, **cualquier
destino con fragmento** — un commit por pushState no puede producir el
desplazamiento al fragmento (el salto de hash del navegador solo se
ejecuta sobre una navegación real), así que los enlaces con fragmento
toman la navegación completa, que gestiona el desplazamiento de forma
nativa — y los href cross-origin / no-documento.

El pipeline se declara en el registro del runtime
(`readHkRuntime("softNavigation")`) en la instalación y late en cada
navegación suave y en cada repliegue a navegación completa, de modo que
las ocurrencias en campo son contables.

## Quién lo consume

- **La shell de documentación de lagrange** — cablea
  `applyPayload`/`applyMarkup` a su etiqueta script `#lagrange-page-data`
  y a su punto de montaje `#app`, `rerun` a su setup de página, e importa
  `navigateTo` para la barra lateral y el selector de idioma. No conserva
  código propio de fetch/swap.
- **Cualquier futuro host MPA** — importa el mismo pipeline de ámbito de
  módulo y hereda la misma escalera de repliegue, el mismo orden de
  commit y la misma puerta de intercepción.

## Lo que no pertenece

Un host que importa `fetch` + swap por `innerHTML` + `history.pushState`
para saltos internos es un fork del router: reaprende el orden de la VT,
los descartes por navegación obsoleta y la escalera de repliegue que el
runtime ya maneja, y re-arma el defecto de página muerta con cada nuevo
llamador. La excepción es un frontera de host que no puede alcanzar el
bundle en absoluto — y esa copia el contrato, en voz alta.
