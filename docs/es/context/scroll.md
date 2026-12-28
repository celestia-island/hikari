# Desplazamiento: un ámbito, un árbitro

Una vista compuesta se desplaza como una sola superficie, no como un montón de cajas de
desplazamiento independientes: el contenedor bajo el puntero va primero, y un gesto que corre
más allá de su final aterriza en el viewport principal en el mismo evento. hikari posee ese
arbitraje en un solo contexto —`provideScrollScope` y su árbitro— y cada región de
desplazamiento de una vista compuesta se une a él en lugar de pelear con la página con su
propio `overflow-y: auto`. La decisión primary-first sustituida (#1791) está muerta: desde el
2026-12-28 el panel bajo el puntero toma el gesto mientras tiene rango.

## El contexto

`provideScrollScope({ id?, root? })` se llama una vez en el setup de la vista que posee la
superficie de desplazamiento (`HkFaceShell` lo llama para la raíz de su shell en modo document;
el modo stage no provee nada, porque sus caras poseen su propio desplazamiento). Provee un
`ScrollScope`: un registro de solo lectura de `HTMLElement -> role`, un ref `primary`
(rellenado automáticamente por el último registro primary vivo), `register(el, role)`
(desregistrado automáticamente cuando muere el ámbito de efecto que llama) y un `debugState()`
serializable. La opción `root` es un getter que lee un ref: el listener de wheel en fase de
captura y no pasivo se instala en ese elemento y se mueve con él, así que un ref de plantilla
puede resolverse después del setup. `useScrollScope()` devuelve el ámbito más cercano o `null`;
nunca avisa fuera de una instancia de componente.

Existen tres roles: `primary` es el viewport del contenido principal de la vista y el objetivo
del relevo, `panel` es una región lateral que el puntero arbitra, y `overlay` es todo lo demás
(popovers, selects, modales, tablas) —registrado automáticamente por el motor de barras de
desplazamiento de superposición y nunca arbitrado. `installScrollScopeArbitration(root, scope)`
es la fina cobertura DOM; `arbitrateWheel(registry, primary, event)` es la decisión pura sobre
la instantánea del registro y los números del evento, así que la tabla de decisión es testeable
en unidad sin eventos DOM. `wheelDeltaPixels(event, pagePx)` normaliza los deltas de wheel (el
modo línea multiplica por `SCROLL_WHEEL_LINE_PX`) y solo alimenta la distancia desplazada,
nunca una decisión.

## La tabla de decisión del árbitro

El primer acierto gana, y cada veredicto nativo deja el navegador intacto:

- ctrl o meta pulsado → nativo (acorde de zoom del navegador).
- `deltaY` es 0 o `|deltaX|` domina a `|deltaY|` → nativo (intención horizontal; solo se
  arbitra un gesto de dominante vertical).
- ningún elemento registrado en `composedPath()` → nativo.
- el rol del acierto más profundo no es `panel` → nativo (`primary` y `overlay` ya son la mejor
  intención del puntero).
- el panel está agotado hacia el gesto (como máximo 0,5 px de recorrido) → TODA la distancia
  convertida va al primary cuando tiene rango; sin un primary usable el panel conserva el evento
  de forma nativa.
- el panel tiene hueco → el panel va PRIMERO, impulsado por la distancia del gesto limitada a su
  rango restante, y el residuo se releva al primary en el MISMO evento.

## El motor de superposición, las ventanas de desplazamiento y los registrars

`HkScrollContainer` es la forma estándar de construir un contenedor desplazable, y su prop
`scopeRole` reenvía el rol al acople del motor de superposición: `HkFaceShell` pasa `primary`
para su viewport de contenido en modo document, `HkSidebar` pasa `panel`, y un `scopeRole`
omitido vale `overlay` por defecto. Una vista que ignora el ámbito es segura:
`attachOverlayScrollbars` registra cada viewport al que se acopla como `overlay`, así que
cualquier región de desplazamiento cuelga en principio del contexto aunque nunca se arbitre.

La ventana de desplazamiento es el contexto de virtualización de `HkScrollContainer mode="windowed"`:
llama a `provideScrollWindow(viewportRef, overscanScreens)` para su subárbol, y `HkWindowedItem`
lo inyecta a través de `useScrollWindow()` (que devuelve `null` fuera de un contenedor en
ventana). Ambas funciones viven en `@celestia-island/hikari/runtime`, no en el barrel raíz. El
registrar de progreso de desplazamiento es el tercer contexto de desplazamiento:
`HK_SCROLL_PROGRESS_REGISTRAR` lo provee `HkScrollProgressDock` y lo inyectan `HkTable` y
`HkCardList`; el dock también inyecta las claves de viewport y host del contenedor, y
`HkFaceShell` condiciona la característica con la clave `ALLOWED` (su prop `scrollProgress`).

## Un ejemplo en marcha: un ámbito, dos contenedores

Esta tarjeta provee su propio ámbito sobre un elemento envoltorio y pone un panel y un primary
dentro. Ponga el puntero sobre el panel izquierdo y desplace: el panel consume el gesto mientras
tiene rango, y el mismo gesto continúa en el primary en cuanto el panel alcanza su final — no se
pierde ningún paso extra en la frontera.

```hikari tsx
import { defineComponent, ref, type CSSProperties } from "vue";
import { HkScrollContainer, provideScrollScope } from "@celestia-island/hikari";

const rows = Array.from({ length: 24 }, (_, index) => `Row ${index + 1}`);
const pane: CSSProperties = { height: "200px", width: "100%" };

export default defineComponent({
  name: "ScrollScopeDemo",
  setup() {
    const root = ref<HTMLElement | null>(null);
    provideScrollScope({ id: "docs-scroll-demo", root: () => root.value });
    return () => (
      <div ref={root} style={{ display: "flex", gap: "12px", height: "220px" }}>
        <div style={{ width: "40%", height: "100%" }}>
          <HkScrollContainer scopeRole="panel" style={pane}>
            <div style={{ display: "grid", gap: "8px" }}>
              {rows.map((row) => (
                <p key={row}>{`Panel ${row}`}</p>
              ))}
            </div>
          </HkScrollContainer>
        </div>
        <div style={{ width: "60%", height: "100%" }}>
          <HkScrollContainer scopeRole="primary" style={pane}>
            <div style={{ display: "grid", gap: "8px" }}>
              {rows.map((row) => (
                <p key={`p-${row}`}>{`Primary ${row}`}</p>
              ))}
            </div>
          </HkScrollContainer>
        </div>
      </div>
    );
  },
});
```

Cada panel conserva su propia barra de desplazamiento superpuesta y su propio desplazamiento de
teclado; el árbitro solo cambia dónde aterriza un evento de wheel. El ámbito lee `primary` del
último registro primary vivo, así que los dos roles nunca quedan atados a un orden DOM.

## Un ejemplo en marcha: filas en ventana

El mismo contenedor en modo `windowed` provee el contexto de ventana de desplazamiento; cada
`HkWindowedItem` dibuja contenido real solo dentro del viewport más el búfer de overscan, y un
marcador de posición medido en el resto. Doscientas filas siguen siendo baratas porque las filas
lejanas son marcadores de posición, no contenido ausente.

```hikari tsx
import { type CSSProperties } from "vue";
import { HkScrollContainer, HkWindowedItem } from "@celestia-island/hikari";

const items = Array.from({ length: 200 }, (_, index) => `Windowed row ${index + 1}`);
const pane: CSSProperties = { height: "200px", width: "100%" };

export default () => (
  <HkScrollContainer mode="windowed" overscanScreens={1} style={pane}>
    <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
      {items.map((item) => (
        <HkWindowedItem key={item} overscanScreens={1} estimatedHeight={64}>
          <p>{item}</p>
        </HkWindowedItem>
      ))}
    </div>
  </HkScrollContainer>
);
```

Las filas fuera de la ventana dibujan un marcador de posición con la altura estimada hasta que
se hayan medido una vez; el contenedor aprende sus alturas reales a través de `onceFrame`
después de la medición, no de un temporizador.

## Quién lo consume

- **Shells** — `HkFaceShell` provee el ámbito en modo document e instala el árbitro en la raíz
  del shell; `HkAdminShell` lo compone y hereda el mismo contexto.
- **Componentes que se desplazan** — `HkScrollContainer`, `HkSidebar`, `HkModal`, `HkDrawer`,
  `HkPopover`, `HkSelectPanel`, `HkTable`, `HkMasterDetail`, `HkNotificationBell`,
  `HkSearchTrigger`, `HkMarkdownEditor`, `HkMarkdownRenderer`, `HkTemplateField` y
  `HkErrorLanding` leen `useScrollScope`.
- **La familia en ventana** — `HkWindowedItem` inyecta la ventana de desplazamiento; la ventana
  misma la provee `HkScrollContainer` en modo `windowed`.
- **El dock de progreso de desplazamiento** — `HkScrollProgressDock` provee el registrar;
  `HkTable` y `HkCardList` lo inyectan y reportan la geometría de sus filas.
- **Hosts aguas abajo** — lagrange y chest heredan el ámbito a través de `HkFaceShell` sin
  llamar directamente a `useScrollScope`.

## Qué no pertenece aquí

Un host que añade su propio listener de wheel a nivel de documento para decidir qué panel se
desplaza es una bifurcación del árbitro: re-aprende la decisión pointer-first, la prueba de rango
con epsilon y el relevo en el mismo evento, y dos árbitros en una página se pelean. Un panel que
no debe ser arbitrado simplemente se queda `overlay` —la barra de desplazamiento superpuesta ya
lo registra. Todavía no hay espejo de Rust de este contexto: el `face_shell.rs` de Rust declara
explícitamente que el ámbito de desplazamiento es solo de Vue, y un espejo necesita el trabajo
del registro de tairitsu y del gancho wheel; no prometa un fence de Rust antes de que eso
aterrice.

## Páginas relacionadas

- [ScrollContainer](../components/scroll-container.md) — la superficie del componente del ámbito,
  con `scopeRole`, `mode` y el cromo de superposición.
- [WindowedItem](../components/windowed-item.md) — una fila del contexto en ventana.
- [ScrollProgressDock](../components/scroll-progress-dock.md) — el proveedor del registrar y su
  superficie de salto.
- [Sidebar](../components/sidebar.md) — el registro `panel`.
- [FaceShell](../components/face-shell.md) — el propietario del documento que provee el ámbito e
  instala el árbitro.
- [Cromo de página: la gramática de la barra de acciones](../design/page-chrome.md) — la
  gramática de shell en la que vive el contexto de desplazamiento.
