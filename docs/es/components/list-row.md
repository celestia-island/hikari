---
title: Fila de lista
icon: list-ordered
component:
  layer: layer2
  group: tables-lists
  order: 40
  vue: HkListRow
  rust: ListRow
---

# ListRow Fila de lista

`HkListRow` es una entrada de una lista de tarjetas: un chip de icono tintado por tono opcional, una columna principal (título, subtítulo y un slot predeterminado de forma libre), y una columna final fijada al borde en línea para insignias, conmutadores o botones. La fila es un `role="listitem"` por defecto y solo pasa a ser un control cuando se le pide: `clickable` añade el perforado de toda la fila (cursor, lavado de hover, anillo de foco, parada de tabulación, Enter y Espacio). La anatomía —superficie con borde, filas a un mismo sangrado separadas por una línea fina, nunca un `ul` / `ol` en crudo— es el estándar de «filas de tarjeta» de la familia de consolas, y se había copiado y pegado en diez vistas antes de convertirse en componente.

- La banda que apila estas filas y posee la superficie de la lista, los separadores de línea fina y el estado vacío es [CardList](./card-list.md). Esta página cubre solo la fila.
- Recurra a una fila cuando cada entrada sea un registro que se lee de arriba abajo: un servidor, un tema, una consulta guardada. Cuando los datos sean tabulares —varias columnas comparables por registro— la lista es una tabla en su lugar.
- Las filas se envían con dos tipos de controles a nivel de fila: el slot `trailing` (siempre visible, parte del contenido propio del registro) y el carril `actions` (botones de icono con nombre que se quedan ocultos hasta que se activan). El slot `trailing` es donde la fila guarda sus controles en reposo; `actions` es donde vive el menú de opciones de la fila.
- Un array `actions` de uno es la misma idea de «acciones de fila» que [RowActions](./row-actions.md), que es el componente autónomo de disparador más popup que usa el resto de la biblioteca. Los dos son componentes distintos con marcado distinto; cuál usar es el tema de la última sección.

## Importación

```tsx
import { HkListRow, type HkListRowAction, type HkListRowActionsMode } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // ListRow, card_list_icon_tone, StatTone
use hikari_components::prelude::*; // ListRowProps, rsx!, VNode, MdiIcon, EventHandler, MouseEvent
```

La forma de Rust es una función simple, `ListRow(ListRowProps { … })`; dentro de `rsx!` la forma de elemento es `ListRow { … }` y toda prop puede omitirse. El componente no tiene hoja de estilos propia: sus reglas viven en la hoja de la lista de tarjetas, que el registro de Rust ya incluye bajo `card-list`.

## Anatomía: icono, columna principal y final

La fila es una línea flex de hasta cinco celdas. `icon` (Vue: cualquier componente de icono) se renderiza dentro del `HkIconChip` estándar, y `iconTone` elige su tinte de la paleta de la tarjeta de estadísticas: `primary` por defecto, más `success`, `warning`, `error`, `info` y `muted`. La columna principal sigue: `title` y `subtitle` reciben cada uno su línea y ambos se recortan con puntos suspensivos en lugar de ensanchar la fila, y el slot predeterminado se renderiza bajo ellos como el cuerpo de forma libre de la fila. La celda final es el slot `trailing`, empujado al borde en línea y renderizado solo cuando el slot contiene algo.

Omitir `icon` descarta del todo la celda del chip, así que la columna principal empieza en el sangrado propio de la fila. Vue tipa `icon` como componente y lo monta al tamaño de glifo propio del chip; el espejo de Rust toma un `MdiIcon` tipado y renderiza el mismo chip, así que las dos formas producen cajas idénticas con cableado de glifo distinto.

```hikari tsx
import { HkCardList, HkListRow } from "@celestia-island/hikari";
import { Server } from "lucide-vue-next";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "460px" };

export default () => (
  <div style={frame}>
    <HkCardList>
      <HkListRow
        icon={Server}
        iconTone="primary"
        title="api-prod-01"
        subtitle="198.51.100.11 · Running"
      />
      <HkListRow
        icon={Server}
        iconTone="error"
        title="api-prod-02"
        subtitle="198.51.100.12 · Unreachable"
      />
      <HkListRow title="No chip on this row" subtitle="The main column starts at the row's inset." />
    </HkCardList>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:460px",
        CardList {
            has_rows: true,
            ListRow {
                icon: Some(MdiIcon::CubeOutline),
                icon_tone: StatTone::Primary,
                title: Some("api-prod-01".to_string()),
                subtitle: Some("198.51.100.11 · Running".to_string()),
            }
            ListRow {
                icon: Some(MdiIcon::CubeOutline),
                icon_tone: StatTone::Error,
                title: Some("api-prod-02".to_string()),
                subtitle: Some("198.51.100.12 · Unreachable".to_string()),
            }
            ListRow {
                title: Some("No chip on this row".to_string()),
                subtitle: Some("The main column starts at the row's inset.".to_string()),
            }
        }
    }
}
```

El cuerpo de forma libre de una fila es el slot predeterminado (Vue `slots.default`, Rust `children`), renderizado tras el subtítulo dentro de la columna principal. Es el sitio para una barra de progreso, una fila de etiquetas, un párrafo: cualquier cosa que siga siendo parte de la identidad del registro en lugar de sus controles finales, y por eso el slot está dentro de la columna principal y no a su lado.

## Perforado y el clic que se detiene en el borde

`clickable` convierte toda la fila en un objetivo de pulsación. Fija el cursor de puntero y el lavado de hover, da a la fila `tabindex="0"`, y hace que Enter y Espacio emitan `click` con el evento de origen: el mismo evento que emite una pulsación de puntero. Sin `clickable` la fila es inerte: sin parada de tabulación, sin manejador, sin cambio de cursor.

Eso viene con dos guardas. Las pulsaciones dentro de la columna `trailing` y dentro del carril `actions` se detienen en su envoltorio, así que un conmutador activado en la celda final o un botón de borrar en el carril de acciones nunca seleccionan además la fila: el informe de campo del 2026-11-13 fue un borrado por fila que abría también la fila. El teclado sintetiza un `click` ordinario que burbujea sobre el botón enfocado, así que la guarda vive en los contenedores y cubre ambas vías.

**[D]** La guarda es también por lo que el recorrido de teclado difiere entre las dos formas. Vue comprueba `e.target !== e.currentTarget` en el manejador keydown de la fila y deja en paz las teclas que burbujean desde hijos enfocables; el espejo de Rust no tiene objetivo de evento, así que su manejador keydown lee la tecla y actúa: la guarda de burbujeo se escribe mediante la comprobación extra de Vue en lugar de mediante el espejo.

```hikari tsx
import { HkBadge, HkCardList, HkListRow, HkSwitch } from "@celestia-island/hikari";
import { Server } from "lucide-vue-next";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "460px" };
const archived = ref(false);
const opened = ref("nothing yet");

export default () => (
  <div style={frame}>
    <HkCardList>
      <HkListRow
        clickable
        icon={Server}
        title="api-prod-01"
        subtitle="Press the row to drill through."
        v-slots={{ trailing: () => <HkBadge variant="success">Running</HkBadge> }}
        onClick={() => { opened.value = "api-prod-01"; }}
      />
      <HkListRow
        clickable
        icon={Server}
        title="api-prod-02"
        subtitle="The switch here owns its press."
        v-slots={{
          trailing: () => <HkSwitch modelValue={archived.value} onUpdate:modelValue={(v: boolean) => { archived.value = v; }} />,
        }}
        onClick={() => { opened.value = "api-prod-02"; }}
      />
    </HkCardList>
    <p>Last opened: {opened.value} · archived: {String(archived.value)}</p>
  </div>
);
```

```hikari rust
let switches = EventHandler::new(|_value: bool| {});

rsx! {
    div { style: "width:460px",
        CardList {
            has_rows: true,
            ListRow {
                clickable: true,
                icon: Some(MdiIcon::CubeOutline),
                icon_tone: StatTone::Primary,
                title: Some("api-prod-01".to_string()),
                subtitle: Some("Press the row to drill through.".to_string()),
                trailing: Some(rsx! {
                    Badge { variant: BadgeVariant::Success, "Running" }
                }),
            }
            ListRow {
                clickable: true,
                icon: Some(MdiIcon::CubeOutline),
                title: Some("api-prod-02".to_string()),
                subtitle: Some("The switch here owns its press.".to_string()),
                trailing: Some(rsx! {
                    Switch { checked: false, on_change: Some(switches.clone()) }
                }),
            }
        }
    }
}
```

El `ListRow` de Rust toma el emit `click` como `onclick`; el espejo lo clona dos veces, una en el manejador de puntero y otra en el de keydown, así que los dos sitios de llamada comparten un único valor de manejador y ninguna rama puede sobrevivirlo. La forma de Vue de abajo es la interactiva: la primera fila actualiza el recuento al pulsarse y el conmutador de la segunda se alterna sin tocarlo, que es el contrato de detención de propagación visto en vivo.

## El carril de acciones: superposición, persistente y el menú táctil

`actions` es el array de controles de opción de la fila: `{ name, icon?, danger?, disabled?, onSelect }`. `name` es obligatorio, porque es la única identidad del botón: el texto de la información sobre herramientas en dispositivos de puntero y la etiqueta de la fila de menú en táctil, donde una información sobre herramientas nunca se dispara.

`actionsMode` elige la disposición. `overlay` (el predeterminado) aparca el array fuera del flujo: no cuesta ancho a la fila, se queda oculto y cubre temporalmente el contenido final mientras está activo: hover o foco de teclado en dispositivos de puntero, un toque en táctil. `persistent` da al array la última columna y lo mantiene visible. `role="toolbar"` y `actionsLabel` nombran el carril para la disposición anterior.

El carril tiene además una segunda cara, elegida por el dispositivo y no por una prop. En una ventana táctil primero la fila renderiza un único disparador `⋯` en lugar de los botones por acción; ese disparador lleva `aria-haspopup="menu"` y `aria-expanded`, abre un menú popup cuyas filas son los nombres de las acciones, y solo se ejecuta el `onSelect` de la acción elegida. `actionsMenuLabel` nombra ese disparador y el título del menú, recurriendo a `actionsLabel`.

El carril es solo de Vue. El `ListRow` de Rust no tiene `actions`, ni `actionsMode`, ni disparador táctil: los controles de una fila de Rust son los que el host ponga en `trailing`.

```hikari tsx
import { HkCardList, HkListRow, type HkListRowAction } from "@celestia-island/hikari";
import { KeyRound, Server, Trash2 } from "lucide-vue-next";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "520px" };
const log = ref<string[]>([]);

const record = (name: string): HkListRowAction[] => [
  { name: "Rotate key", icon: KeyRound, onSelect: () => { log.value = [`${name}: rotate`, ...log.value]; } },
  { name: "Delete", icon: Trash2, danger: true, onSelect: () => { log.value = [`${name}: delete`, ...log.value]; } },
];

export default () => (
  <div style={frame}>
    <HkCardList>
      <HkListRow
        clickable
        icon={Server}
        title="api-prod-01"
        subtitle="Overlay lane — hover or focus the row."
        actions={record("api-prod-01")}
        actionsLabel="Record actions"
        actionsMenuLabel="Record actions"
      />
      <HkListRow
        icon={Server}
        title="api-prod-02"
        subtitle="Persistent lane — the array owns the last column."
        actions={record("api-prod-02")}
        actionsMode="persistent"
        actionsLabel="Record actions"
      />
    </HkCardList>
    <p>Log: {log.value.length ? log.value.join(" · ") : "nothing selected yet"}</p>
  </div>
);
```

Ningún evento transporta una pulsación de carril, así que la fila sigue teniendo exactamente un emit —`click`— y el carril nunca lo produce: el `onSelect` propio de cada acción es el informe, exactamente como las devoluciones de llamada por acción de las `actions` adjuntas de [Tabs](./tabs.md).

## Acciones de fila dentro de una fila, y RowActions a su lado

Dos componentes ofrecen ahora «un `⋯` en una fila», y no son intercambiables:

- **El carril** (el `actions` de este componente) es una propiedad de una fila de lista. Es una barra de herramientas de botones de icono con nombre en dispositivos de puntero y un único disparador de menú en táctil, vive dentro de la última columna propia de la fila, y lo alimenta el array `HkListRowAction`.
- **`HkRowActions`** es un botón de icono fantasma autónomo con un popup `HkMenu` opcional, emits `open` / `select`, un escalón `size` y una etiqueta predeterminada localizada. Es el recurso general de control de fila para tablas y cualquier otro contenedor que no sea una lista de tarjetas. Véase [RowActions](./row-actions.md).

Una lista de tarjetas que quiera el recurso simple de `⋯` más menú puede poner un `HkRowActions` en `trailing` en lugar de usar el carril; una fila de tabla usa `HkRowActions` y no tiene ningún carril.
<!-- api:start -->
## API

### Vue

**Propiedades**

| Nombre | Tipo | Predeterminado | Obligatorio |
| --- | --- | --- | --- |
| `icon` | `[Object, Function] as PropType<Component>` | `undefined` | — |
| `iconTone` | `String as PropType<StatTone>` | `"primary"` | — |
| `title` | `String` | `undefined` | — |
| `subtitle` | `String` | `undefined` | — |
| `value` | `String` | `undefined` | — |
| `chevron` | `Boolean` | `false` | — |
| `disabled` | `Boolean` | `false` | — |
| `clickable` | `Boolean` | `false` | — |
| `actions` | `Array as PropType<HkListRowAction[]>` | `undefined` | — |
| `actionsMode` | `String as PropType<HkListRowActionsMode>` | `"overlay"` | — |
| `actionsLabel` | `String` | `undefined` | — |
| `actionsMenuLabel` | `String` | `undefined` | — |

**Eventos**

| Evento | Argumento |
| --- | --- |
| `click` | <code>MouseEvent &#124; KeyboardEvent</code> |

### Rust

**Propiedades** — `ListRow`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `icon` | `Option<MdiIcon>` | `None` | The leading glyph (Vue: an icon component through `HkIconChip`). |
| `icon_tone` | `StatTone` | `StatTone::Muted` | — |
| `title` | `Option<String>` | `None` | — |
| `subtitle` | `Option<String>` | `None` | — |
| `value` | `Option<String>` | `None` | Right-aligned state text before the trailing slot ("On", "Auto"). |
| `chevron` | `bool` | `false` | Decorative navigation chevron after the trailing slot (aria-hidden). |
| `disabled` | `bool` | `false` | Whole-row disabled: aria-disabled, no tab stop, no click. |
| `clickable` | `bool` | `false` | Whole-row click (drill-through). |
| `onclick` | `Option<EventHandler<MouseEvent>>` | `None` | — |
| `trailing` | `Option<Element>` | `None` | The trailing slot: badges, switches, actions. |
| `children` | `Element` | `(empty)` | — |

<!-- api:end -->

## Filas con valor, chevron y deshabilitadas

`value` añade una columna de estado alineada a la derecha entre la columna principal y el slot final — «On», «Auto», un recuento — con estilo de elipsis para que un valor largo nunca empuje el control final fuera de la fila. `chevron` añade un `ChevronRight` decorativo tras el slot final (aria-hidden): marca una fila de perforación sin añadir etiqueta.

`disabled` marca toda la fila como inerte: renderiza `aria-disabled="true"`, quita la parada de tabulación y el contrato de hover clicable, y una fila clicable deja de emitir `click` al pulsar con puntero y con Enter o Space. El contenido final conserva su guarda stopPropagation, así un switch o botón que el host deje activo sigue siendo dueño de sus pulsaciones.

El espejo de Rust lleva los mismos tres campos (`value: Option<String>`, `chevron: bool`, `disabled: bool`) y renderiza el mismo marcado `hk-list-row-value`, `hk-list-row-chevron` y `hk-list-row-disabled`, con la fila deshabilitada soltando su tabindex, su clic y sus manejadores keydown.

## Accesibilidad

- La fila es `role="listitem"`; `CardList` aporta el `role="list"` a su alrededor, y los dos van juntos: un elemento de lista fuera de una lista se anuncia como nada en particular.
- `clickable` es lo que hace alcanzable la fila: añade `tabindex="0"` y un manejador de Enter / Espacio, así que la fila es una parada de tabulación y se comporta como un botón sin reclamar el rol. Una fila `clickable` dentro de un contenedor que ya navega (un mosaico envuelto en un enlace) pondría dos activaciones en una sola parada.
- El chip de icono es `aria-hidden`, así que una fila solo de icono no tiene ningún texto accesible. Dé a una fila así un título o un subtítulo, o haga que su slot predeterminado lleve el texto del que el chip hace de sustituto.
- **[D]** El tinte predeterminado del chip difiere: el `iconTone` de Vue vale `primary` por defecto, mientras el campo `icon_tone` de Rust no lleva `#[default]` propio y por lo tanto recurre al valor predeterminado de `StatTone`, `muted`. Una fila de Rust que deba encabezarse con un chip primario tiene que pasar `icon_tone: StatTone::Primary` explícitamente; omitirlo renderiza un chip gris donde la fila de Vue muestra uno tintado.
- `name` en cada acción es el nombre accesible del botón (`aria-label`) y no decoración: una acción sin `name` renderiza un botón sin nombre. `actionsLabel` nombra la barra de herramientas, así que el carril llega como «Record actions, toolbar» en lugar de como una tirada de botones sueltos.
- En táctil el carril colapsa a un único disparador que lleva `aria-haspopup="menu"` y `aria-expanded`, así que el estado abierto se anuncia; las filas propias del menú llevan los mismos nombres que el carril de puntero muestra como informaciones sobre herramientas.
- La guarda de clic es semántica, no cosmética: sin ella un borrado a nivel de fila también perforaría, y un usuario de teclado obtendría ambas acciones con un solo Enter.

## Componentes relacionados

- [CardList](./card-list.md) — la superficie que apila filas, dibuja las líneas finas y renderiza el estado vacío.
- [RowActions](./row-actions.md) — el disparador `⋯` autónomo y su menú, para filas que no son de lista de tarjetas.
- [Badge](./badge.md) — el contenido habitual de una celda final.
- [Switch](./switch.md) — el control final que demuestra la guarda de clic: se alterna sin abrir la fila.
- [IconChip](./icon-chip.md) — el chip a través del que se renderiza el icono inicial, con su paleta de tonos.
