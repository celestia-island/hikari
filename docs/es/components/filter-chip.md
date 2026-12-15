---
title: Chip de filtro
icon: funnel-plus
component:
  layer: layer2
  group: tables-lists
  order: 150
  vue: HkFilterChip
  rust: FilterChip
---

# FilterChip Chip de filtro

`HkFilterChip` es el miembro de faceta de la familia de filtros: un disparador de chip que abre un popover (una hoja inferior en móvil) con un grupo de píldoras multiselección: las alternativas de una categoría, todas en un sitio. El texto propio del chip refleja la selección, así que la página puede leer su estado de filtro sin abrir nada.

- Recurra a él cuando una página filtre por un puñado de facetas **enumeradas** lado a lado —proveedor, tier, región— donde cada una es un conjunto de valores conocidos y las elecciones dentro de un conjunto se combinan como OR. Para condiciones de forma libre use [FilterTrigger](./filter-trigger.md) y [FilterPanel](./filter-panel.md); para una fila siempre visible use [FilterBar](./filter-bar.md).
- El chip no es un `toggle`: `toggle(value)` informa de **una** opción alternada y `all()` informa de la píldora de «todas»; el **host** decide si «todas» significa limpiar o seleccionarlo todo. Los valores seleccionados nunca cambian aquí: `selected` es la única fuente de verdad.
- El grupo de píldoras mismo es [PillToggleGroup](./pill-toggle-group.md); este componente añade el disparador, el espejo de etiqueta y el popup.

## Importación

```tsx
import { HkFilterChip } from "@celestia-island/hikari";
import type { HkPillToggleGroupOption } from "@celestia-island/hikari/components/HkPillToggleGroup";
```

```rust
use hikari_components::*;          // FilterChip, FilterChipOption
use hikari_components::prelude::*; // FilterChipProps, rsx!, VNode, EventHandler
```

`HkPillToggleGroupOption` **no** es una exportación de la raíz del barrel: la importación con nombre desde la raíz del paquete falla (`TS2305: Module '"@celestia-island/hikari"' has no exported member 'HkPillToggleGroupOption'`), y la importación por subruta de arriba es la grafía que resuelve. La forma en Rust es `FilterChip(FilterChipProps { … })`; su tipo de opción es `FilterChipOption` (`value`, `label`, `icon`, `trailing`). Dentro de `rsx!` `options`, `selected`, `hint`, las tres costuras de glifo y los manejadores pueden omitirse; `label` y `all_label` son obligatorias.

## El espejo de etiqueta y la píldora de «todas»

El texto del chip es el `allLabel` cuando no hay nada elegido, y si no las etiquetas elegidas **en orden de opción canónico** (no en el orden en que se pulsaron), unidas por comas y limitadas a tres con una cola ` +N`: una faceta con doce elecciones no debe ensanchar la tira. `chipText` anula el espejo por completo para hosts cuyo chip diga otra cosa (un corredor de rango se lee «VI – ★»); el nombre accesible sigue la misma regla: `label` solo sin elecciones, `label: chipText` en cuanto se activa una selección o una anulación, así que el estado visible nunca queda enmascarado por un nombre de categoría desnudo. `icon` convierte el disparador en un botón de **ancla de icono**: el chip plegado dibuja ese glifo —un vnode ya construido (`h('svg', …)`)— en lugar de su texto, sobre un botón fantasma de barra de herramientas (el escalón de 28px de icono de la familia), y el estado elegido cabalga sobre la propia cara `--on` de la variante. `label` sigue siendo el nombre accesible, así que el botón nunca se lee como un glifo sin nombre, y el espejo de selección sigue llegando a ese nombre aunque el ojo ya no lo vea.

La píldora inicial «todas» lleva el tinte activo exactamente cuando no hay nada elegido: «todas» es un estado, no una acción. Pulsarla emite `all()` y no cambia nada por sí misma.

```hikari tsx
import { HkFilterChip } from "@celestia-island/hikari";
import type { HkPillToggleGroupOption } from "@celestia-island/hikari/components/HkPillToggleGroup";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "420px" };
const options: HkPillToggleGroupOption[] = [
  { value: "deepseek", label: "DeepSeek" },
  { value: "openai", label: "OpenAI" },
  { value: "anthropic", label: "Anthropic" },
  { value: "google", label: "Google" },
];
const open = ref(false);
const selected = ref(new Set(["deepseek", "openai", "anthropic", "google"]));

function toggle(value: string) {
  const next = new Set(selected.value);
  if (next.has(value)) next.delete(value);
  else next.add(value);
  selected.value = next;
}

export default () => (
  <div style={frame}>
    <HkFilterChip
      label="Provider"
      allLabel="All providers"
      options={options}
      selected={selected.value}
      open={open.value}
      onUpdate:open={(value: boolean) => { open.value = value; }}
      onToggle={(value: string) => { toggle(value); }}
      onAll={() => { selected.value = new Set(); }}
    />
    <p>{`Selected: ${selected.value.size}`}</p>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:420px",
        FilterChip {
            label: "Provider".to_string(),
            all_label: "All providers".to_string(),
            options: vec![
                FilterChipOption {
                    value: "deepseek".to_string(),
                    label: "DeepSeek".to_string(),
                    ..Default::default()
                },
                FilterChipOption {
                    value: "openai".to_string(),
                    label: "OpenAI".to_string(),
                    ..Default::default()
                },
                FilterChipOption {
                    value: "anthropic".to_string(),
                    label: "Anthropic".to_string(),
                    ..Default::default()
                },
                FilterChipOption {
                    value: "google".to_string(),
                    label: "Google".to_string(),
                    ..Default::default()
                },
            ],
            selected: vec![
                "deepseek".to_string(),
                "openai".to_string(),
                "anthropic".to_string(),
                "google".to_string(),
            ],
        }
    }
}
```

Las cuatro están elegidas, así que ambas tarjetas leen **DeepSeek, OpenAI, Anthropic +1** y el chip lleva su cara activa. Pulse el chip en la tarjeta TSX para abrir el grupo de píldoras; la tarjeta de Rust es una instantánea cerrada: allí no se abre ningún popover.

## El popup, las pistas y las costuras del host

Dentro del popup, cada píldora es un botón sin rol con `aria-pressed` (el grupo es un `role="group"` nombrado por `label`), y cada píldora puede llevar un glifo inicial (`icon`) y un glifo final (`trailing` por opción, `allTrailing` para la píldora de todas). `hint` añade una línea bajo el grupo: la semántica de la faceta («multiselección», «limpia las demás») es historia del host que contar, no del componente. `chipText` anula el espejo como se describe.

Las costuras del host existen para las preocupaciones a nivel de tira que no son tarea de este componente: las flechas de orden y dirección (`renderChipTrailing` en el disparador, `renderPillTrailing(value)` en cada píldora), el sangrado del contenido del popup (`padding`, predeterminado `lg` porque el popup contiene contenido, no voces de menú), y el cierre exterior (`closeOnBackdrop`) para barras que poseen su propio descarte.

```hikari tsx
import { HkFilterChip } from "@celestia-island/hikari";
import type { HkPillToggleGroupOption } from "@celestia-island/hikari/components/HkPillToggleGroup";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "360px" };
const options: HkPillToggleGroupOption[] = [
  { value: "week", label: "This week" },
  { value: "month", label: "This month" },
  { value: "quarter", label: "This quarter" },
];
const open = ref(true);
const selected = ref(new Set(["month"]));

export default () => (
  <div style={frame}>
    <HkFilterChip
      label="Range"
      allLabel="All time"
      options={options}
      selected={selected.value}
      open={open.value}
      hint="Out-of-range requests stay visible."
      chipText="This month"
      onUpdate:open={(value: boolean) => { open.value = value; }}
      onToggle={(value: string) => { selected.value = new Set(value === "" ? [] : [value]); }}
      onAll={() => { selected.value = new Set(); }}
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:360px",
        FilterChip {
            label: "Range".to_string(),
            all_label: "All time".to_string(),
            options: vec![
                FilterChipOption {
                    value: "week".to_string(),
                    label: "This week".to_string(),
                    ..Default::default()
                },
                FilterChipOption {
                    value: "month".to_string(),
                    label: "This month".to_string(),
                    ..Default::default()
                },
                FilterChipOption {
                    value: "quarter".to_string(),
                    label: "This quarter".to_string(),
                    ..Default::default()
                },
            ],
            selected: vec!["month".to_string()],
            chip_text: Some("This month".to_string()),
            hint: Some("Out-of-range requests stay visible.".to_string()),
            open: true,
        }
    }
}
```

Aquí el texto del chip es la anulación explícita `This month`, y la línea de pista está bajo las píldoras. Ambas tarjetas muestran este marco **abierto**: la TSX porque su ref `open` empieza en verdadero, la de Rust porque `open: true` es la única forma en que una instantánea puede abrirlo. Cierre el chip TSX para ver el disparador colapsado con el mismo texto de anulación.

## Facetas de selección única, los huecos de Rust y el tono

Una faceta que deba comportarse como selección **única** es regla del host, no del componente: lea `onToggle`, y reconstruya `selected` con solo ese valor (como hace el ejemplo de arriba). El grupo de píldoras es multiselección por construcción.

> **Huecos de Rust.** El espejo tiene cuatro — props y costuras que solo tiene Vue, no omisiones de este lado: `selected` es un `Vec<String>` en lugar de un `Set` (la pertenencia es todo lo que el contrato necesita, y un Vec mantiene la prop comparable); `icon` es un slot `Element` en lugar de un componente o nombre que resuelva el grupo; tampoco hay **modo de ancla de icono** — el disparador siempre dibuja texto, y aquí `icon` nombra el glifo inicial de una píldora (`FilterChipOption::icon`); y **no hay canal de tono**: el `options[].tone` / `data-tone` de Vue (el tinte de tono por carril) no tiene contrapartida, así que el espejo emite solo `data-active`. Las reglas de tono de la hoja incluida quedan inertes en la forma de Rust en lugar de equivocadas.

Tampoco hay rama de hoja inferior móvil en Rust: `sheetOnMobile` es una presentación que Vue obtiene de su tiempo de ejecución de popovers, y el espejo conserva la capa anclada mientras el host decide el factor de forma.

```hikari tsx
import { HkFilterChip } from "@celestia-island/hikari";
import type { HkPillToggleGroupOption } from "@celestia-island/hikari/components/HkPillToggleGroup";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "360px" };
const options: HkPillToggleGroupOption[] = [
  { value: "free", label: "Free" },
  { value: "pro", label: "Pro" },
];
const open = ref(false);
const selected = ref(new Set<string>());

export default () => (
  <div style={frame}>
    <HkFilterChip
      label="Tier"
      allLabel="All tiers"
      options={options}
      selected={selected.value}
      open={open.value}
      padding="sm"
      onUpdate:open={(value: boolean) => { open.value = value; }}
      onToggle={(value: string) => { selected.value = new Set([value]); }}
      onAll={() => { selected.value = new Set(); }}
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:360px",
        FilterChip {
            label: "Tier".to_string(),
            all_label: "All tiers".to_string(),
            options: vec![
                FilterChipOption {
                    value: "free".to_string(),
                    label: "Free".to_string(),
                    ..Default::default()
                },
                FilterChipOption {
                    value: "pro".to_string(),
                    label: "Pro".to_string(),
                    ..Default::default()
                },
            ],
            selected: Vec::new(),
        }
    }
}
```

No hay nada elegido: el chip lee «All tiers» en su cara en reposo y la píldora de todas sería la tintada de dentro. La tarjeta de Rust no lleva `padding`: el sangrado es una preocupación del popover de Vue; el cuerpo del espejo es la caja propia de la hoja.

<!-- api:start -->
## API

### Vue

**Propiedades**

| Nombre | Tipo | Predeterminado | Obligatorio |
| --- | --- | --- | --- |
| `label` | `String` | — | ✓ |
| `allLabel` | `String` | — | ✓ |
| `options` | `Array as PropType<HkPillToggleGroupOption[]>` | `() => []` | — |
| `selected` | `Object as PropType<Set<string>>` | `() => new Set<string>()` | — |
| `open` | `Boolean` | `false` | — |
| `placement` | `String as PropType<PopupPlacement>` | `"bottom-start"` | — |
| `hint` | `String` | `undefined` | — |
| `chipText` | `String` | `undefined` | — |
| `padding` | `String as PropType<HkPad>` | `"lg"` | — |
| `closeOnBackdrop` | `Boolean` | `true` | — |
| `renderChipTrailing` | <code>Function as PropType&lt;() =&gt; VNode &#124; undefined&gt;</code> | `undefined` | — |
| `renderPillTrailing` | <code>Function as PropType&lt;(value: string &#124; null) =&gt; VNode &#124; undefined&gt;</code> | `undefined` | — |
| `icon` | <code>[Object, Function] as PropType&lt;VNode &#124; object&gt;</code> | `undefined` | — |

**Eventos**

| Evento | Argumento |
| --- | --- |
| `update:open` | `boolean` |
| `toggle` | `string` |
| `all` | — |

### Rust

**Propiedades** — `FilterChip`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `label` | `String` | `""` | Popup title + the trigger's accessible name (the category). |
| `all_label` | `String` | `""` | Chip text with nothing picked, and the all-pill's label. |
| `options` | `Vec<FilterChipOption>` | `[]` | Facet values in canonical display order (also the chip-label order). |
| `selected` | `Vec<String>` | `[]` | The picked values — single source of truth, never mutated here. |
| `open` | `bool` | `false` | Popup visibility (Vue: the `open` prop + `update:open` emit). |
| `placement` | `PopoverPlacement` | `PopoverPlacement::BottomStart` | Layer placement against the anchor (Vue default `"bottom-start"`). |
| `hint` | `Option<String>` | `None` | Bottom hint line below the pill group. |
| `chip_text` | `Option<String>` | `None` | Chip-label override (Vue: `chipText`) — for hosts whose chip text is not the picked-label list (a range corridor). |
| `trailing` | `Option<Element>` | `None` | Trigger-suffix glyph (Vue: `renderChipTrailing()`) — the seat for the host's direction arrow; rendered UNWRAPPED after the text span, carrying its own classes. |
| `all_trailing` | `Option<Element>` | `None` | All-pill suffix glyph (Vue: `renderPillTrailing(null)`). |
| `on_open_change` | `Option<EventHandler<bool>>` | `None` | Fires with the desired open state (Vue: `update:open`). |
| `on_toggle` | `Option<EventHandler<String>>` | `None` | Fires with the toggled option value (Vue: `toggle`). |
| `on_all` | `Option<EventHandler<()>>` | `None` | Fires when the all-pill is activated (Vue: `all`). |

<!-- api:end -->

## Accesibilidad

- El disparador es un botón real con `aria-haspopup="dialog"` y un `aria-expanded` vivo; su nombre accesible (`label` solo, o `label: chipText`) contiene siempre el texto que ve el ojo en cuanto se activa una selección, así que el estado no queda enmascarado por el nombre de la categoría. `title` lleva la categoría desnuda, que es la información sobre herramientas que necesita un chip largo.
- El disparador **no renderiza ningún caret**: el despliegue lo anuncia `aria-expanded`, y por eso ese atributo no es decoración opcional. No estilice el chip de modo que el estado de despliegue sea solo visual.
- El grupo de píldoras es un `role="group"` nombrado por `label`. Cada píldora es un botón de alternancia con `aria-pressed`; la píldora de todas forma parte del mismo grupo, así que su estado pulsado («todo está mostrado») se declara en el mismo vocabulario que las elecciones.
- La línea de pista es texto plano bajo el grupo: sin rol. Si la semántica de la faceta (multiselección, limpia las demás) es determinante, dígala en un `hint` o en el contexto del grupo para que un usuario de lector de pantalla la oiga.
- La capa de Rust no tiene gestión de foco ni cierre por clic exterior: el host la abre (escribiendo `open`), enfoca la primera píldora, la cierra con Escape o con un clic fuera, y devuelve el foco al chip.

## Componentes relacionados

- [PillToggleGroup](./pill-toggle-group.md) — la multiselección que este popup envuelve.
- [FilterBar](./filter-bar.md) — la tira en la que se sitúan estos chips.
- [FilterTrigger](./filter-trigger.md) — la alternativa de condición estructurada, para filtros que no son un conjunto conocido de opciones.
- [FilterPanel](./filter-panel.md) — las filas de condición tras el disparador, cuando una faceta no basta.
- [SearchTrigger](./search-trigger.md) — el recurso de palabra clave que comparte la cabecera con estos chips.
