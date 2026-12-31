---
title: Panel expandible
icon: chevrons-down-up
component:
  layer: layer2
  group: menus-tabs
  order: 100
  vue: HkExpansionPanel
  rust: ExpansionPanel
---

# ExpansionPanel Panel expandible

`HkExpansionPanel` es una sección colapsable: una fila de cabecera a todo el ancho —título, subtítulo opcional, acciones finales opcionales, cheurón— como un único botón con `aria-expanded`, sobre un cuerpo que se abre animado con la técnica `grid-template-rows: 0fr → 1fr`. Esa técnica es la razón por la que el cuerpo puede contener cualquier cosa sin medirse: colapsa suavemente a cualquier altura de contenido, nunca se recorta a mitad de animación, y nunca se queda sin salida como hace una conjetura de `max-height`.

- Úselo para un grupo de ajustes o detalles que el usuario abre a demanda dentro de una columna por lo demás larga. Una sección con título y cuerpo de tarjeta es `HkSectionCard`; una tira de pestañas que intercambia paneles es `HkAdaptiveTabs`.
- El slot de acción es donde vive «editar este grupo»: se renderiza en el área final de la cabecera antes del cheurón y se traga sus propios clics, así que una acción en línea nunca alterna el panel.
- El cuerpo sigue montado cuando el panel está cerrado (la hoja de estilos lo colapsa a una pista de cuadrícula de altura cero y lo oculta del impacto y del foco), así que las instantáneas de abajo muestran el estado cerrado como un panel real, no como una cáscara vacía.

## Importación

```tsx
import { HkExpansionPanel } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // ExpansionPanel
use hikari_components::prelude::*; // ExpansionPanelProps, rsx!, VNode, EventHandler
```

La forma en Rust es una función simple, `ExpansionPanel(ExpansionPanelProps { … })`, y la estructura está en el prelude. Todo campo tiene valor predeterminado, así que dentro de `rsx!` toda prop puede omitirse. La asignación frente a Vue es directa salvo por tres renombrados: `modelValue` es `open`, los slots `#title` / `#subtitle` son `title_slot` / `subtitle_slot` (`Some(rsx! { … })`), el slot `#action` es `action`, y el slot predeterminado es `children`.

El espejo es **solo controlado** —`open` más `on_open_change`— porque el framework de Rust no tiene estado de componente por instancia, así que la semilla no controlada `defaultOpen` de Vue no tiene contrapartida allí. Los dos emits de evento de la forma de Vue (`update:modelValue` y después `toggle`) se pliegan en la única devolución de llamada `on_open_change`, que se dispara con el valor que el panel *tomaría* (`!open`), no con el que tiene. El pliegue en sí es **nativo** (W289): la forma de Rust renderiza `<details class="hk-expansion-panel" [open] [data-open] [data-disabled]>` con la cabecera sobre un `<summary class="hk-expansion-panel-header">`, así que una incrustación estática de `render_to_html()` —las páginas de documentación incluidas— se pliega sin runtime, teclado incluido. El `onclick` propio del summary convive con el alternado nativo y nunca lo detiene: un host con runtime sigue recibiendo `on_open_change(!open)` y re-renderiza su fotograma controlado (lo que también vuelve a sincronizar `open` / `data-open` / `aria-expanded`), mientras que una incrustación estática descarta el manejador y deja que el navegador pliegue.

## La cabecera: título, subtítulo y acción

`title` es una cadena simple y quien llama resuelve la i18n; `subtitle` es la segunda línea opcional bajo él (un recuento, un estado, una unidad: «9 colors»). Ambos tienen anulaciones de slot (`#title` / `#subtitle` en Vue, `title_slot` / `subtitle_slot` en Rust), y un slot gana sobre la prop.

El slot `#action` se sitúa entre el texto y el cheurón. Su envoltorio detiene la propagación del clic, así que un botón colocado ahí pulsa sin plegar el panel: en Vue con `stopPropagation` en el `onClick` propio del envoltorio, en Rust con la misma llamada en el `onclick` del envoltorio. El cheurón es `aria-hidden` y rota 180° mientras el panel está abierto; la rotación es solo visual porque el `aria-expanded` de la cabecera ya transporta el estado.

```hikari tsx
import { HkButton, HkExpansionPanel } from "@celestia-island/hikari";
import { ref, type CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px", width: "320px" };

export default {
  setup() {
    const expanded = ref(false);

    return () => (
      <div style={column}>
        <HkExpansionPanel
          title="Display"
          subtitle="9 colors"
          modelValue={expanded.value}
          onUpdate:modelValue={(open: boolean) => {
            expanded.value = open;
          }}
          v-slots={{
            action: () => (
              <span onClick={(event: Event) => event.stopPropagation()}>
                <HkButton variant="ghost" size="sm">
                  Reset
                </HkButton>
              </span>
            ),
          }}
        >
          <p style={{ margin: "0" }}>Brightness, contrast and the accent color live here.</p>
        </HkExpansionPanel>
      </div>
    );
  },
};
```

```hikari rust
let on_open_change = EventHandler::new(|_next: bool| {});

rsx! {
    div { style: "display:grid;gap:12px;width:320px",
        ExpansionPanel {
            title: "Display".to_string(),
            subtitle: Some("9 colors".to_string()),
            open: false,
            on_open_change: Some(on_open_change.clone()),
            action: Some(rsx! {
                button { "Reset" }
            }),
            p { style: "margin:0", "Brightness, contrast and the accent color live here." }
        }
    }
}
```

La instantánea de Rust se detiene en el estado cerrado: la cabecera se renderiza, el cheurón está en su rotación de reposo, y el cuerpo está en el DOM en una pista de altura cero. La instantánea nunca ejecuta un *manejador*, pero como el pliegue es `<details>` nativo, pulsar el summary en el navegador sí lo abre (el cuerpo recorre la misma pista `0fr → 1fr` mediante la regla `details[open]` de la hoja). El estado abierto se sigue renderizando como su propio ejemplo (la sección siguiente) para que un lector estático vea ambos fotogramas.

## Abierto controlado: los dos estados

En Vue el estado abierto tiene dos fuentes. Pase `modelValue` y el panel lo vigila: cada cambio de valor lo copia a la marca de abierto interna del panel, que es lo que renderiza la cabecera. Omita `modelValue` y el panel pasa a no controlado: `defaultOpen` siembra una vez la marca de abierto interna y la cabecera la alterna después.

Lo que hace una pulsación es lo mismo en ambos modos y tiene un paso que merece conocerse: la cabecera alterna primero la marca de abierto interna y después emite `update:modelValue` y `toggle` con el valor nuevo. Un host que enlaza `v-model` (o las dos props de aquí) pone la marca de nuevo de acuerdo a medida que el enlace escribe `modelValue`; un host que escucha los eventos pero nunca escribe `modelValue` obtiene igualmente un panel que se abre visiblemente, porque nada dentro del componente impide que la marca de abierto interna se mueva. Un host que pasa un `modelValue` *constante* nunca lo devuelve, así que la marca de abierto interna se mueve mientras el valor que él cree tener se queda quieto.

En Rust hay una sola fuente —`open`— y ninguna marca interna. Un host que ignore `on_open_change` obtiene un panel que nunca se mueve, y por eso el espejo es la forma honesta de «el estado vive en el host».

```hikari tsx
import { HkExpansionPanel } from "@celestia-island/hikari";
import { ref, type CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px", width: "320px" };

export default {
  setup() {
    const controlled = ref(true);

    return () => (
      <div style={column}>
        <HkExpansionPanel
          title="Controlled, open"
          modelValue={controlled.value}
          onUpdate:modelValue={(open: boolean) => {
            controlled.value = open;
          }}
        >
          <p style={{ margin: "0" }}>The host owns this flag.</p>
        </HkExpansionPanel>
        <HkExpansionPanel title="Uncontrolled, starts open" defaultOpen>
          <p style={{ margin: "0" }}>The panel owns this flag.</p>
        </HkExpansionPanel>
        <HkExpansionPanel title="Uncontrolled, starts closed">
          <p style={{ margin: "0" }}>Pressing the header folds it open.</p>
        </HkExpansionPanel>
      </div>
    );
  },
};
```

```hikari rust
let on_open_change = EventHandler::new(|_next: bool| {});

rsx! {
    div { style: "display:grid;gap:12px;width:320px",
        ExpansionPanel {
            title: "Controlled, open".to_string(),
            open: true,
            on_open_change: Some(on_open_change.clone()),
            p { style: "margin:0", "The host owns this flag." }
        }
        ExpansionPanel {
            title: "Controlled, open — same shape".to_string(),
            open: true,
            on_open_change: Some(on_open_change.clone()),
            p { style: "margin:0", "The mirror has no uncontrolled seed to demonstrate." }
        }
        ExpansionPanel {
            title: "Controlled, closed".to_string(),
            open: false,
            on_open_change: Some(on_open_change.clone()),
            p { style: "margin:0", "Pressing the header asks the host to open it." }
        }
    }
}
```

El bloque de Vue muestra deliberadamente las tres formas y el de Rust deliberadamente no: `defaultOpen` y «el panel posee la marca» son estados que el espejo no tiene, así que el segundo panel de Rust repite la forma de abierto controlado con un título distinto en lugar de fingir ser un panel no controlado.

## Relleno del cuerpo, y por qué no está en el recorte

El sangrado del cuerpo vive en un envoltorio interior (`hk-expansion-panel-content-inner`), no en el elemento que recorta la pista de cuadrícula. Eso no es cosmético: un elemento de cuadrícula con relleno no puede colapsar a cero, así que su relleno vertical sobreviviría a la pista `0fr` como una banda residual bajo la cabecera de todo panel cerrado: el «relleno raro bajo la tarjeta colapsada» que esta estructura arregla. El relleno en línea coincide con el de la cabecera (12px), así que el texto del cuerpo se alinea con el título, y el recorte mismo se queda sin relleno.

El cuerpo cerrado también cambia a `visibility: hidden` una vez que termina la animación de cierre, y eso es lo que impide que un panel colapsado filtre paradas de foco e impactos de puntero hacia contenido que nadie puede ver. Bajo `prefers-reduced-motion: reduce` el cheurón, el cuerpo y el contenido descartan del todo sus transiciones, así que el panel se abre y se cierra al instante en lugar de animarse.

`disabled` atenúa todo el panel al 55%, escribe `data-disabled`, y pone `aria-disabled` más el `disabled` nativo en la cabecera: el cuerpo conserva el estado que tenga, y la pulsación se ignora antes de que pueda emitir nada.

```hikari tsx
import { HkExpansionPanel } from "@celestia-island/hikari";
import { ref, type CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px", width: "320px" };
const hint: CSSProperties = { margin: "0", color: "#5b6472" };

export default {
  setup() {
    const open = ref(false);

    return () => (
      <div style={column}>
        <HkExpansionPanel title="Prose body" subtitle="padding belongs to the panel" modelValue={open.value} onUpdate:modelValue={(next: boolean) => { open.value = next; }}>
          <p style={hint}>Paragraphs, forms and tables all sit on the panel's own inset, so no consumer has to hand-pad a body.</p>
        </HkExpansionPanel>
        <HkExpansionPanel title="Advanced" modelValue={true} disabled>
          <p style={hint}>Disabled panels keep their state and cannot be folded.</p>
        </HkExpansionPanel>
      </div>
    );
  },
};
```

```hikari rust
let on_open_change = EventHandler::new(|_next: bool| {});

rsx! {
    div { style: "display:grid;gap:12px;width:320px",
        ExpansionPanel {
            title: "Prose body".to_string(),
            subtitle: Some("padding belongs to the panel".to_string()),
            open: true,
            on_open_change: Some(on_open_change.clone()),
            p { style: "margin:0;color:#5b6472", "Paragraphs, forms and tables all sit on the panel's own inset, so no consumer has to hand-pad a body." }
        }
        ExpansionPanel {
            title: "Advanced".to_string(),
            open: true,
            disabled: true,
            p { style: "margin:0;color:#5b6472", "Disabled panels keep their state and cannot be folded." }
        }
    }
}
```

<!-- api:start -->
## API

### Vue

**Propiedades**

| Nombre | Tipo | Predeterminado | Obligatorio |
| --- | --- | --- | --- |
| `modelValue` | `Boolean` | `undefined` | — |
| `defaultOpen` | `Boolean` | `false` | — |
| `title` | `String` | `""` | — |
| `subtitle` | `String` | `undefined` | — |
| `disabled` | `Boolean` | `false` | — |

**Eventos**

| Evento | Argumento |
| --- | --- |
| `update:modelValue` | `boolean` |
| `toggle` | `boolean` |

### Rust

**Propiedades** — `ExpansionPanel`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `open` | `bool` | `false` | Controlled open state (Vue: `modelValue`; the uncontrolled seed is the host's job — see the header delta). |
| `title` | `String` | `""` | Header title (plain string; callers resolve i18n themselves, like Vue). |
| `subtitle` | `Option<String>` | `None` | Optional secondary header line. |
| `disabled` | `bool` | `false` | Disable the toggle (body stays in its current state). |
| `on_open_change` | `Option<EventHandler<bool>>` | `None` | Fired with the NEXT open state on a header press (Vue emits `update:modelValue` then `toggle`; the mirror folds both into one). |
| `title_slot` | `Option<Element>` | `None` | Title slot (wins over the `title` string, like Vue's slot precedence). |
| `subtitle_slot` | `Option<Element>` | `None` | Subtitle slot (wins over the `subtitle` string). |
| `action` | `Option<Element>` | `None` | Trailing action row; its clicks never toggle the panel. |
| `children` | `Element` | `(empty)` | — |

<!-- api:end -->

## Accesibilidad

- Toda la fila de cabecera es un único `<button type="button">`, así que el título, el subtítulo y cualquier slot de acción se pulsan como una unidad: Enter o Espacio en la fila alterna el panel, y el nombre accesible de la fila es su contenido textual: primero el título, después el subtítulo.
- `aria-expanded` está en la cabecera y sigue al estado en ambas formas (`"true"` / `"false"`); el cheurón es `aria-hidden`, así que la rotación es decoración y el estado se anuncia una vez, desde el atributo. En Rust la cabecera es un `<summary>` nativo, así que el navegador *además* anuncia el estado abierto desde la semántica propia del elemento `<details>`; una incrustación estática no vuelve a sincronizar el atributo `aria-expanded` cuando el usuario pliega (el anuncio nativo del disclosure es el autoritario), mientras que un host con runtime re-renderiza y lo vuelve a sincronizar.
- El cuerpo sigue en el DOM al cerrarse y lo oculta solo CSS (`grid-template-rows: 0fr` y `visibility: hidden`, en el recorte y en un envoltorio interior). No es `display: none` y no se elimina, así que el contenido puede quedar entre «omitido» y «anunciado» según cómo recorra el modo de lectura las cajas ocultas pero presentes. Trate un panel cerrado como visualmente oculto, no como ausente: no confíe en el plegado para mantener un cuerpo fuera del árbol de accesibilidad.
- `disabled` escribe tanto `aria-disabled="true"` como el `disabled` nativo en el botón de cabecera, lo que también saca la cabecera del orden de tabulación: un panel deshabilitado es inalcanzable en lugar de un error que el usuario pueda intentar provocar. En Rust no hay atributo `disabled` para `<summary>`: el espejo escribe `aria-disabled="true"`, pone `data-disabled` en el envoltorio, saca la cabecera del orden de tabulación con `tabindex="-1"` (un summary que no puede recibir foco no se puede plegar con Enter / Espacio —`pointer-events: none` por sí solo nunca detuvo el teclado—) y la hoja también bloquea las pulsaciones de puntero.
- El envoltorio del slot de acción detiene la propagación del clic pero no añade rol: un control interactivo de dentro debe ser su propio botón real (como en `HkButton`), o quedará sin nombre para la tecnología de asistencia y fuera del alcance del teclado.
- El espejo de Rust emite los mismos marcadores de pintura —`data-open` / `data-disabled` en el envoltorio, `aria-expanded` y los atributos de deshabilitado en la cabecera— porque ambos renderizan la misma hoja de estilos; la diferencia es que la marca viene del host y que el elemento es un `<details>/<summary>` nativo en lugar de un `<div>/<button>`.

## Componentes relacionados

- [MenuSection](./menu-section.md) — una tirada de filas con leyenda, para agrupar dentro de un menú en lugar de plegar.
- [MenuActionItem](./menu-action-item.md) — las filas de menú que a menudo contiene el cuerpo de un panel.
- [AdaptiveTabs](./adaptive-tabs.md) — la tira de pestañas que intercambia paneles en lugar de apilar colapsables.
- `HkSectionCard` — una sección con título y cuerpo de tarjeta, cuando nada se pliega.
- `HkTabs` — la tira que `HkAdaptiveTabs` colapsa en ventanas estrechas.
