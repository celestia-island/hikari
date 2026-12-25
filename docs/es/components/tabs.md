---
title: Pestañas
icon: panel-top
component:
  layer: layer2
  group: menus-tabs
  order: 10
  vue: HkTabs
  rust: SegmentedTabs
---

# Tabs Pestañas

`HkTabs` es la única tira de píldoras de la biblioteca, y funciona en dos modos. `variant="pill"` (el predeterminado) es una tira de pestañas: semántica `tablist` / `tab` / `aria-selected`, un panel opcional bajo la tira, un indicador deslizante y navegación completa con teclas de flecha en una tira de elección única. `variant="segmented"` es el mismo cromo usado como selector de opciones mutuamente excluyentes: `radiogroup` / `radio` / `aria-checked`, sin paneles, y el extra `block` que deja que la tira llene su fila.

- Recurra a `pill` cuando las opciones sean pares de una misma área de contenido y haya exactamente un área en pantalla; recurra a `segmented` cuando la elección sea un valor de formulario (un filtro, una unidad, una densidad) y no se revele nada debajo.
- La forma de Rust, `SegmentedTabs`, espeja **solo la variante segmented**: es un subconjunto de renderizado, no una segunda implementación de la tira de píldoras. La diferencia es el tema de la segunda sección de abajo.
- El `Tabs` de Rust obsoleto comparte el nombre de esta página y es un componente enteramente distinto: véase [Tabs (Rust)](./tabs-rust.md). Una tira que se pliega en una fila en pantallas estrechas es [AdaptiveTabs](./adaptive-tabs.md).

## Importación

```tsx
import { HkTabs, type TabItem, type TabsEndAction, type TabsTriggerAction } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // SegmentedTabs, SegmentedTabOption
use hikari_components::prelude::*; // SegmentedTabsProps, rsx!, VNode
```

La forma de Rust es una función simple, `SegmentedTabs(SegmentedTabsProps { … })`; el array `tabs` de Vue es `items` allí (un `Vec<SegmentedTabOption>` de `key` / `label` / `attrs` / `disabled`) y `modelValue` es `active_key`. Dentro de `rsx!` toda prop puede omitirse: `active_key` vale `""` por defecto (que no coincide con ninguna opción) y `aria_label` / `class` la cadena vacía.

## Opciones, selección y los dos modos

Una opción es `{ key, label }` más decoración opcional: `icon` (un vnode antes de la etiqueta), `badge` (una marca de recuento, descrita abajo), `disabled`, `span` (solo tiras block), `actions` (botones revelados al hover adjuntos a la opción) y `contextMenu` (un enlace de clic derecho / pulsación larga).

Las claves deben ser únicas y no pueden ser `$indicator` ni `$merged`. `HkTabs` guarda la primera aparición de una clave duplicada y descarta el resto, lo que mantiene toda función derivada de índices —indicador, recorrido de teclado, tiradas fusionadas— coherente con una sola lista de opciones.

La selección la controla `modelValue`: una pulsación emite `update:modelValue` con la clave pulsada, y el componente nunca cambia la selección él mismo, así que el host devuelve el valor. Volver a pulsar la opción ya activa no emite nada (salvo que esa opción lleve `actions`; véase «Acciones adjuntas»). `variant="pill"` renderiza los paneles; `variant="segmented"` nunca lo hace, diga lo que diga `renderPanels`.

```hikari tsx
import { HkTabs } from "@celestia-island/hikari";
import { Layers, Code2 } from "lucide-vue-next";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "24px", width: "420px" };
const mode = ref("pill");
const picking = ref("comfortable");
const views = [
  { key: "preview", label: "Preview", icon: <Layers size={16} /> },
  { key: "source", label: "Source", icon: <Code2 size={16} /> },
];
const densities = [
  { key: "compact", label: "Compact" },
  { key: "comfortable", label: "Comfortable" },
  { key: "spacious", label: "Spacious" },
];

export default () => {
  return (
    <div style={frame}>
      <HkTabs
        tabs={views}
        modelValue={mode.value}
        onUpdate:modelValue={(value: string) => { mode.value = value; }}
      >
        {{
          preview: () => <p>The preview panel.</p>,
          source: () => <pre>The source panel.</pre>,
        }}
      </HkTabs>
      <HkTabs
        variant="segmented"
        block
        ariaLabel="Row density"
        tabs={densities}
        modelValue={picking.value}
        onUpdate:modelValue={(value: string) => { picking.value = value; }}
      />
    </div>
  );
};
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:24px;width:420px",
        SegmentedTabs {
            items: vec![
                SegmentedTabOption { key: "preview".to_string(), label: "Preview".to_string(), ..Default::default() },
                SegmentedTabOption { key: "source".to_string(), label: "Source".to_string(), ..Default::default() },
            ],
            active_key: "preview".to_string(),
        }
        SegmentedTabs {
            items: vec![
                SegmentedTabOption { key: "compact".to_string(), label: "Compact".to_string(), ..Default::default() },
                SegmentedTabOption { key: "comfortable".to_string(), label: "Comfortable".to_string(), ..Default::default() },
                SegmentedTabOption { key: "spacious".to_string(), label: "Spacious".to_string(), ..Default::default() },
            ],
            active_key: "comfortable".to_string(),
            aria_label: "Row density".to_string(),
        }
    }
}
```

Las dos formas de arriba **no** son dos renderizaciones de lo mismo. El lado de Vue dibuja el área de paneles (`renderPanels` está activo por defecto) y el lado de Rust dibuja solo la tira, así que la vista previa de Rust de la primera tarjeta muestra una tira de segmentos donde la vista previa TSX muestra una tira más su panel.

## El subconjunto de Rust, y lo que deja al host

`SegmentedTabs` emite exactamente el DOM que `HkTabs` renderiza en modo segmented **antes de su pasada de medición**: raíz `.hk-tabs[data-variant="segmented"]` (más el literal `data-tauri-drag-region="false"` que estampa el renderizado de Vue), una pista `.hk-tabs-list[role="radiogroup"]`, su nodo de indicador deslizante (sin `data-ready`, así que la hoja lo mantiene transparente hasta que un tiempo de ejecución lo mida), y disparadores `role="radio"` que llevan `aria-checked`, `data-active`, `data-key` y el tabindex móvil.

Lo que **no** lleva, a propósito:

- **ninguna variante pill.** No hay forma de Rust de la semántica `tablist` / `tabpanel`, de `renderPanels`, de los slots de panel, ni de la celda `mergeKeys` / `#merged`. Una página de Rust que necesite una tira de pestañas con paneles construye la revelación ella misma, o usa el componente de Vue.
- **ningún control de nivel de tira.** `disabled` (la marca de toda la tira), `block` (reparto `data-block` / unidad de slot), `startAction` / `endAction`, `scrollable`, `scrollbar` y los `icon` / `badge` / `span` / `actions` / `contextMenu` por opción no tienen contrapartida. Una opción deshabilitada se expresa por opción (`SegmentedTabOption::disabled`), que el espejo sí respeta.
- **ningún teclado.** La tira de Vue posee las teclas de flecha, Inicio y Fin porque los botones `role="radio"` no tienen comportamiento nativo; el nodo estático no incluye nada de ese comportamiento. El **contrato de tabindex** sí está espejado: la opción activa no lleva `tabindex` (se une a la secuencia de Tab de la página) y todos los demás disparadores son `-1`, así que el grupo es una parada de Tab cuyas teclas de flecha son del host.

**La selección controlada SÍ se transporta.** Cada disparador enlaza `on_change` — el asiento del `update:modelValue` de Vue. Activar una opción navegable (no deshabilitada) publica su `key`, y `active_key` es propiedad del host: escríbela de vuelta para mover la selección. Volver a pulsar la opción activa no publica nada (Vue suprime incondicionalmente el emit de una repulsación; este espejo hace lo mismo: reescribir el mismo valor bajo control es inofensivo pero inútil). Las opciones deshabilitadas no publican nada, y sin manejador enlazado el nodo se renderiza exactamente como antes.

Los atributos de paso son la vía de escape para ese último punto: `SegmentedTabOption::attrs` escribe pares `("name", "value")` en ese disparador tal cual, **después** de los atributos propios del espejo, así que un gancho `data-pane`, `aria-controls` o `hx-*` del host nunca puede quedar sobrescrito en silencio.

**[D]** Un delta de comportamiento dentro del contrato de tabindex: cuando `active_key` no coincide con ninguna opción **navegable** (ninguna coincidencia, o la coincidente está deshabilitada), Vue marca el primer disparador navegable como parada de tabulación, y el espejo también: el radiogroup nunca queda inalcanzable con teclado solo porque la selección esté obsoleta.

```hikari tsx
import { HkTabs } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "12px", width: "320px" };
const base = [
  { key: "day", label: "Day" },
  { key: "week", label: "Week" },
  { key: "month", label: "Month", disabled: true },
];

export default () => (
  <div style={frame}>
    <HkTabs variant="segmented" block tabs={base} modelValue="week" ariaLabel="Range" />
    <HkTabs variant="segmented" block tabs={base} modelValue="stale-key" ariaLabel="Range, stale value" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;width:320px",
        SegmentedTabs {
            items: vec![
                SegmentedTabOption { key: "day".to_string(), label: "Day".to_string(), ..Default::default() },
                SegmentedTabOption { key: "week".to_string(), label: "Week".to_string(), ..Default::default() },
                SegmentedTabOption { key: "month".to_string(), label: "Month".to_string(), disabled: true, ..Default::default() },
            ],
            active_key: "week".to_string(),
            aria_label: "Range".to_string(),
        }
        SegmentedTabs {
            items: vec![
                SegmentedTabOption { key: "day".to_string(), label: "Day".to_string(), ..Default::default() },
                SegmentedTabOption { key: "week".to_string(), label: "Week".to_string(), ..Default::default() },
                SegmentedTabOption { key: "month".to_string(), label: "Month".to_string(), disabled: true, ..Default::default() },
            ],
            active_key: "stale-key".to_string(),
            aria_label: "Range, stale value".to_string(),
        }
    }
}
```

`block` es solo de Vue: la tira TSX llena el marco de 320px, mientras la tira de Rust se dimensiona por contenido dentro del mismo marco. La segunda tira, de valor obsoleto, es idéntica en ambas formas: la parada de tabulación de reserva es la única pieza de *estado* de teclado del espejo, y se escribe en la instantánea como atributo.

## Insignias, acciones adjuntas y acciones finales

`badge` cuelga un `HkCornerBadge` de la etiqueta del disparador: `{ count, max?, placement?, variant?, offset?, label? }`. El cero se queda visible —el recuento de una pestaña es información de presencia, no ruido de notificación— y `placement` vale `right` por defecto (junto a la etiqueta, centrado verticalmente) en lugar de una superposición de esquina, porque una pestaña es miembro de un grupo de botones. Dé a la marca una `label` («3 changes»); sin una, la marca es decoración `aria-hidden` y el recuento no se anuncia en ningún sitio.

`actions` pone botones junto a un disparador: se renderizan como **hermanos** del disparador dentro de un envoltorio `.hk-tabs-cell` (un botón no puede anidar un botón), se revelan al hover o al foco interior, y nunca afectan a la selección. Cada acción necesita una `key` y una `label`; una pulsación llama a su `onSelect`. En táctil no hay hover, así que empárelas con el enlace `contextMenu` de la opción: volver a pulsar la opción activa alterna la apertura de su suplemento, que es la vía de toque. Las acciones se ignoran mientras su opción está fusionada en la celda `#merged`.

`startAction` / `endAction` son botones de icono sobresalientes en uno u otro extremo en línea, fuera de la ventana de desplazamiento, revelados al hover o al toque; una pulsación emite `action` con `"start"` o `"end"`. Su glifo predeterminado es un más, y su etiqueta recurre a «Add tab».

```hikari tsx
import { HkTabs } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "480px" };
const tabs = [
  { key: "inbox", label: "Inbox", badge: { count: 12, max: 9, label: "12 unread" } },
  { key: "starred", label: "Starred", badge: { count: 3, label: "3 starred" } },
  { key: "archive", label: "Archive" },
];

export default () => (
  <div style={frame}>
    <HkTabs
      tabs={tabs}
      modelValue="inbox"
      ariaLabel="Mailbox"
      endAction={{ label: "New mailbox" }}
      onAction={(side: "start" | "end") => { void side; }}
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:480px",
        SegmentedTabs {
            items: vec![
                SegmentedTabOption { key: "inbox".to_string(), label: "Inbox".to_string(), ..Default::default() },
                SegmentedTabOption { key: "starred".to_string(), label: "Starred".to_string(), ..Default::default() },
                SegmentedTabOption { key: "archive".to_string(), label: "Archive".to_string(), ..Default::default() },
            ],
            active_key: "inbox".to_string(),
            aria_label: "Mailbox".to_string(),
        }
    }
}
```

La insignia en los dos disparadores etiquetados y la acción final son estado solo de Vue (`HkCornerBadge`, `HkHoverRevealAction`); el espejo de Rust no tiene ninguna, así que la misma tira se renderiza allí como tres etiquetas desnudas.

## Paneles, desplazamiento y la superficie de interacción

`pill` renderiza el panel de la pestaña activa en un área `.hk-tabs-panels` con clave de la clave activa: el panel saliente se funde dentro de una celda de rejilla mientras la altura del contenedor va con el tamaño natural del panel entrante. El panel de una opción es su **slot con el nombre de la clave** (`slots[tab.key]`), así que `v-slots={{ preview: () => … }}` es la forma que tipa. Una tira `segmented` no renderiza ningún panel, y el área entera desaparece cuando la clave activa está fusionada.

La tira va envuelta en un desplazador horizontal por defecto (`scrollable`): mientras las opciones caben se quedan centradas (o llenando la fila con `block`), y en cuanto el ancho se queda corto la tira lleva el comportamiento de desbordamiento de las barras de la página: los fundidos de borde indican opciones ocultas, un deslizamiento o la rueda llega a ellas, y la opción activa se desplaza a la vista cuando cambia la selección. `scrollbar` activa la barra de desplazamiento de superposición para hosts que quieran un recurso de arrastre.

La navegación por teclado pertenece a la pista: Flecha Derecha / Abajo y Flecha Izquierda / Arriba mueven la selección dando la vuelta, Inicio y Fin saltan a la primera y última opción navegable, las opciones deshabilitadas y fusionadas se saltan, y **la selección sigue al foco**. Las teclas pulsadas dentro del contenido interactivo propio de una celda `#merged` se dejan tranquilas. `ariaLabel` nombra la pista (el `aria-label` del tablist o del radiogroup).

El ejemplo de abajo es el interactivo: guarda la selección en un `ref` y muestra los dos paneles, así que cambiar de pestaña en la vista previa cambia tanto el indicador como el área de paneles. La forma de Rust no tiene instantánea para él: un ejemplo de Rust es declarativo, y esta tira la impulsa la pulsación.

```hikari tsx
import { HkTabs } from "@celestia-island/hikari";
import { Plus } from "lucide-vue-next";
import { ref, shallowRef, type ComponentPublicInstance } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "440px" };
const active = ref("inbox");
const tabRef = shallowRef<ComponentPublicInstance | null>(null);

const tabs = [
  {
    key: "inbox",
    label: "Inbox",
    badge: { count: 4, label: "4 unread" },
    actions: [
      {
        key: "mark",
        icon: <Plus size={14} />,
        label: "Mark as read",
        onSelect: () => { active.value = "archive"; },
      },
    ],
  },
  { key: "archive", label: "Archive" },
];

export default () => (
  <div style={frame}>
    <HkTabs
      ref={tabRef}
      tabs={tabs}
      modelValue={active.value}
      onUpdate:modelValue={(value: string) => { active.value = value; }}
      ariaLabel="Mailbox"
    >
      {{
        inbox: () => <p>Four unread messages.</p>,
        archive: () => <p>Archived this month: 128.</p>,
      }}
    </HkTabs>
  </div>
);
```

<!-- api:start -->
## API

### Vue

**Propiedades**

| Nombre | Tipo | Predeterminado | Obligatorio |
| --- | --- | --- | --- |
| `modelValue` | `String` | — | ✓ |
| `tabs` | `Array as PropType<TabItem[]>` | — | ✓ |
| `variant` | <code>String as PropType&lt;"pill" &#124; "segmented"&gt;</code> | `"pill"` | — |
| `block` | `Boolean` | `false` | — |
| `actionLane` | <code>String as PropType&lt;"collapse" &#124; "reserve"&gt;</code> | `"collapse"` | — |
| `disabled` | `Boolean` | `false` | — |
| `ariaLabel` | `String` | `undefined` | — |
| `renderPanels` | `Boolean` | `true` | — |
| `scrollable` | `Boolean` | `true` | — |
| `scrollbar` | `Boolean` | `false` | — |
| `startAction` | <code>Object as PropType&lt;TabsEndAction &#124; null&gt;</code> | `null` | — |
| `endAction` | <code>Object as PropType&lt;TabsEndAction &#124; null&gt;</code> | `null` | — |
| `mergeKeys` | `Array as PropType<string[]>` | `undefined` | — |

**Eventos**

| Evento | Argumento |
| --- | --- |
| `update:modelValue` | `string` |
| `action` | <code>"start" &#124; "end"</code> |

### Rust

**Propiedades** — `SegmentedTabs`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `items` | `Vec<SegmentedTabOption>` | `[]` | The options, in display order. |
| `active_key` | `String` | `""` | The `key` of the active option. |
| `aria_label` | `String` | `"".to_string()` | Accessible name for the radiogroup (mirrors HkTabs `ariaLabel`). |
| `on_change` | `Option<EventHandler<String>>` | `None` | Fired when the user activates a navigable (non-disabled) option (Vue: `update:modelValue`, payload = the option's `key`). |
| `class` | `String` | `""` | — |

<!-- api:end -->

## Accesibilidad

- Los dos modos anuncian cosas distintas a propósito. `pill` es un `tablist` cuyos disparadores son `tab`s con `aria-selected`, y el panel de abajo es un `tabpanel`; `segmented` es un `radiogroup` cuyos disparadores son `radio`s con `aria-checked`. Ambas pistas toman su nombre accesible de `ariaLabel`: un radiogroup sin nombre dentro de un popover con nombre es exactamente lo que la etiqueta existe para evitar, así que pase una siempre que la tira vaya sola.
- La pista lleva un tabindex móvil: la opción activa es la única parada de Tab del grupo y las demás son `-1`, alcanzables con las teclas de flecha. Cuando la selección no coincide con ninguna opción navegable, la primera navegable toma la parada en su lugar, así que el grupo nunca queda inalcanzable con teclado. Una opción deshabilitada lleva `aria-disabled` y `disabled` (saltada por el orden de Tab y por la navegación de flechas), y un `disabled` de toda la tira pone todos los disparadores en ese estado.
- El indicador deslizante es decoración: la selección ya la declaran `aria-selected` / `aria-checked`, así que nada depende de ver moverse la píldora. El fundido de `data-ready` solo evita un salto al montar.
- Una `badge` sin `label` se renderiza `aria-hidden`, así que el recuento no se anuncia en ningún sitio. Pase `label` («4 unread») para mantener el recuento en el nombre accesible; un slot de disparador (`trigger-<key>`) sustituye del todo al icono y la insignia, así que debe llevar su propio nombre accesible.
- Las `actions` adjuntas son botones reales con `aria-label` y un `title` nativo, pero solo se revelan al hover o al foco interior; en táctil la vía alcanzable es el enlace `contextMenu` de la opción o volver a pulsar la opción activa.
- `SegmentedTabs` incluye los mismos roles, nombres y contrato de tabindex, pero sin comportamiento: el foco se mueve solo con el Tab de la página, y las teclas de flecha que anuncia con semántica `role="radio"` las implementa el host.

## Componentes relacionados

- [Tabs (Rust)](./tabs-rust.md) — el `Tabs` / `TabPane` de Rust, obsoleto: mismo nombre, componente distinto, sin contrapartida en Vue.
- [AdaptiveTabs](./adaptive-tabs.md) — una barra de pestañas que pliega las opciones desbordadas en una fila de menú en lugar de desplazarlas.
- [PillToggleGroup](./pill-toggle-group.md) — el mismo cromo de píldoras para un conmutador de elección múltiple en lugar de una única selección.
- [MenuPanel](./menu-panel.md) — el contenedor de lista de menú, cuando las opciones de la tira abren menús en lugar de paneles.
