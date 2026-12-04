---
title: FilterBar Barra de filtros
icon: list-filter
component:
  layer: layer2
  group: tables-lists
  order: 110
  vue: HkFilterBar
  rust: FilterBar
---

# FilterBar Barra de filtros

`HkFilterBar` es la tira de filtros estándar para páginas de lista y de tabla, en sus dos formas estandarizadas: `inline` es la fila desnuda —una superficie, una fila de campos alineada en el slot predeterminado, y una columna de acciones final que lleva el recuento de filtros activos y el verbo Reset—; `popover` es la forma colapsada: un botón disparador (icono + etiqueta + recuento) que ancla los mismos campos más un pie Apply/Reset. La barra posee el cromo, el recuento y los dos verbos; **los campos son suyos.**

- Los filtros que *son* la interacción principal de la página (un libro mayor denso) van en `inline`; los filtros que meramente acotan una página van en `popover`, la postura predeterminada: una banda de filtros no debería ocupar la página de forma permanente.
- Dos vecinos toman la postura contraria: [FilterTrigger](./filter-trigger.md) pone el mismo panel detrás de un botón de icono de cabecera, y [SearchTrigger](./search-trigger.md) lo hace para una palabra clave. Use esta barra cuando los campos estén siempre visibles o a una fila de profundidad; use el disparador cuando la página deba mostrar solo un recurso marcado.
- Las filas de condición que el panel de esta barra contendría dentro de una superficie más estrecha son [FilterPanel](./filter-panel.md); la multiselección de una sola faceta que se abre desde un chip es [FilterChip](./filter-chip.md).

## Importación

```tsx
import { HkFilterBar } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // FilterBar, FilterBarMode
use hikari_components::prelude::*; // FilterBarProps, rsx!, VNode, EventHandler, MouseEvent
```

La forma de Rust es `FilterBar(FilterBarProps { … })`; `mode` es `FilterBarMode::{Inline, Popover}`, `label` es un `Option<String>` cuyo `None` recurre a «Filters» localizado, y los campos son el slot `children`. Dentro de `rsx!` todo puede omitirse; el modo predeterminado es `Inline` y el pie viene activado por defecto.

## Inline: una fila, un recuento y un verbo Reset

La forma inline renderiza `role="search"` con `aria-label` de `label`, una celda `.hk-filter-bar-fields` con sus controles, y una columna `.hk-filter-bar-actions`. El chip de recuento (una insignia `sm` y primaria) se renderiza **solo mientras hay algo activo**; el botón Reset es fantasma/pequeño y queda **deshabilitado a cero** en lugar de oculto: el recurso se queda exactamente donde estaba. Reset emite `reset` y no cambia ningún estado por sí mismo: sus campos deciden qué significa limpiar.

```hikari tsx
import { HkFilterBar, HkSelect, HkInput } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "560px" };
const region = ref("eu");
const owner = ref("");

export default () => {
  const active = Number(region.value !== "all") + Number(owner.value !== "");
  return (
    <div style={frame}>
      <HkFilterBar
        label="Ledger filters"
        activeCount={active}
        onReset={() => { region.value = "all"; owner.value = ""; }}
      >
        <HkSelect
          label="Region"
          modelValue={region.value}
          onUpdate:modelValue={(value: string) => { region.value = value; }}
          options={[
            { value: "all", label: "All regions" },
            { value: "eu", label: "EU" },
            { value: "us", label: "US" },
          ]}
        />
        <HkInput
          label="Owner"
          placeholder="Owner"
          modelValue={owner.value}
          onUpdate:modelValue={(value: string) => { owner.value = value; }}
        />
      </HkFilterBar>
    </div>
  );
};
```

```hikari rust
rsx! {
    div { style: "width:560px",
        FilterBar {
            label: Some("Ledger filters".to_string()),
            active_count: 1,
            children: rsx! {
                Input {
                    model_value: "eu".to_string(),
                    label: Some("Region".to_string()),
                    disabled: true,
                }
                Input {
                    model_value: String::new(),
                    placeholder: Some("Owner".to_string()),
                    label: Some("Owner".to_string()),
                    disabled: true,
                }
            }
        }
    }
}
```

Los dos campos de arriba son sustitutos inertes: esta página trata del cromo de la barra, y la tarjeta de Rust es una instantánea estática. Pintan el marco en el que arranca la tarjeta TSX: una región elegida (EU), un propietario vacío y el contador activo en 1. Cambie los componentes de campo reales para una barra en vivo.

## Popover: la forma colapsada y su pie

La forma colapsada envuelve un botón secundario/pequeño etiquetado con `label` (con el glifo de filtro y el chip de recuento dentro), que abre un `.hk-filter-bar-panel` que contiene los campos y, mientras `showFooter` siga activo, un pie Apply/Reset. El verbo Apply cierra el panel **y después** emite `apply`: ese orden es deliberado (`open = false`, después `emit("apply")`), así que un host que vuelve a obtener datos en `apply` ya está más allá del cierre; Reset dentro del pie emite el mismo `reset` que la forma inline. Mantenga el pie desactivado solo cuando los campos confirmen en vivo por su cuenta.

El estado abierto del popover es de Vue (empieza cerrado y el `update:modelValue` de Vue lo gobierna); la forma de Rust toma `open` como prop controlada con `on_open_change` de salida. **Una instantánea no puede abrir un popover**, así que el ejemplo de Rust de abajo pasa `open: true` para renderizar el marco abierto de forma estática: eso es el estado, no una interacción.

```hikari tsx
import { HkFilterBar, HkSelect } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "360px" };
const tier = ref("all");

export default () => (
  <div style={frame}>
    <HkFilterBar
      mode="popover"
      label="Filters"
      activeCount={tier.value === "all" ? 0 : 1}
      onApply={() => { void tier.value; }}
      onReset={() => { tier.value = "all"; }}
    >
      <HkSelect
        label="Tier"
        modelValue={tier.value}
        onUpdate:modelValue={(value: string) => { tier.value = value; }}
        options={[
          { value: "all", label: "All tiers" },
          { value: "pro", label: "Pro" },
          { value: "free", label: "Free" },
        ]}
      />
    </HkFilterBar>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:360px;display:grid;gap:16px",
        FilterBar {
            mode: FilterBarMode::Popover,
            label: Some("Filters".to_string()),
            children: rsx! {
                Input {
                    model_value: "All tiers".to_string(),
                    label: Some("Tier".to_string()),
                    disabled: true,
                }
            }
        }
        FilterBar {
            mode: FilterBarMode::Popover,
            label: Some("Filters".to_string()),
            active_count: 1,
            open: true,
            children: rsx! {
                Input {
                    model_value: "Pro".to_string(),
                    label: Some("Tier".to_string()),
                    disabled: true,
                }
            }
        }
    }
}
```

La primera barra de Rust es el marco colapsado (`aria-expanded="false"`, sin panel en el DOM); la segunda es la abierta: panel, campos y pie. La tarjeta TSX arranca colapsada: pulse el disparador para ver el mismo marco abierto, y Apply para cerrarlo. No hay forma de escribir «open» como prop TSX, porque Vue posee ese ref.

**[D]** En Vue, el chip de recuento del disparador y el panel comparten el popover propio del disparador; en Rust no hay ningún tiempo de ejecución de popover: el panel se posiciona en absoluto contra la raíz `position: relative` propia de la barra mediante `filter_popup_layer_style`, así que un `placement` en la barra de Rust toma un `PopoverPlacement` y posiciona la capa en línea, sin medición, sin volteo y sin ceñido a la ventana. El `placement` de Vue llega al popper real. El mismo sitio en pantalla para un panel bottom-start, maquinaria distinta: el anclaje dentro de un ancestro con desplazamiento o recorte puede diferir.

## Deshabilitado, el contrato del recuento y el orden de los verbos

`disabled` llega a tres sitios: el verbo de reset (siempre), el verbo Apply del pie, y el disparador del popover. Nunca deshabilita sus campos: esos son sus controles, y la barra no puede saber qué significa «deshabilitado» para ellos. El recuento es un **número que usted aporta** (`activeCount`); la barra no inspecciona los campos, así que una barra que muestra `3` le está diciendo que tres condiciones están vivas, y es tarea suya mantenerlo honesto.

La regla de recuento se comparte en toda la familia de filtros: [FilterTrigger](./filter-trigger.md) convierte un recuento no nulo en un punto de esquina, [FilterPanel](./filter-panel.md) cuenta los valores de condición no vacíos, y [FilterChip](./filter-chip.md) cuenta una selección. Elija una regla de recuento por página para que las marcas coincidan.

```hikari tsx
import { HkFilterBar, HkInput } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "520px" };

export default () => (
  <div style={frame}>
    <HkFilterBar label="Filters" activeCount={0} disabled onReset={() => {}} onApply={() => {}}>
      <HkInput label="Owner" placeholder="Owner" modelValue="" onUpdate:modelValue={() => {}} />
    </HkFilterBar>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:520px;display:grid;gap:16px",
        FilterBar {
            label: Some("Filters".to_string()),
            active_count: 0,
            disabled: true,
            children: rsx! {
                input { placeholder: "Owner" }
            }
        }
        FilterBar {
            mode: FilterBarMode::Popover,
            label: Some("Filters".to_string()),
            active_count: 0,
            disabled: true,
            open: true,
            children: rsx! {
                input { placeholder: "Owner" }
            }
        }
    }
}
```

A cero filtros activos el Reset inline está deshabilitado (no desaparecido), el chip de recuento no se renderiza en absoluto, y el disparador del popover lleva `disabled`; la barra de Rust abierta muestra el mismo estado del disparador con los dos verbos del pie deshabilitados. `class` en la barra de Rust se añade a la raíz; el lado de Vue toma una clase de fallthrough simple.

<!-- api:start -->
## API

### Vue

**Propiedades**

| Nombre | Tipo | Predeterminado | Obligatorio |
| --- | --- | --- | --- |
| `mode` | <code>String as PropType&lt;"inline" &#124; "popover"&gt;</code> | `"inline"` | — |
| `activeCount` | `Number` | `0` | — |
| `label` | `String` | `undefined` | — |
| `showFooter` | `Boolean` | `true` | — |
| `disabled` | `Boolean` | `false` | — |
| `placement` | `String as PropType<PopupPlacement>` | `"bottom-start"` | — |

**Eventos**

| Evento | Argumento |
| --- | --- |
| `apply` | — |
| `reset` | — |

### Rust

**Propiedades** — `FilterBar`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `mode` | `FilterBarMode` | `FilterBarMode::Inline` | Which standardized shape renders (Vue default `"inline"`). |
| `active_count` | `u32` | `0` | How many filters are currently active (drives the count badge). |
| `label` | `Option<String>` | `None` | Accessible name / trigger text (Vue default: the localized "Filters"). |
| `show_footer` | `bool` | `true` | popover mode: render the Apply/Reset footer. |
| `disabled` | `bool` | `false` | — |
| `placement` | `PopoverPlacement` | `PopoverPlacement::BottomStart` | Layer placement against the trigger (Vue default `"bottom-start"`). |
| `open` | `bool` | `false` | popover mode: the panel's visibility (Vue: the local `open` ref). |
| `on_open_change` | `Option<EventHandler<bool>>` | `None` | Fires with the desired open state (Vue: the local `open` writes). |
| `on_apply` | `Option<EventHandler<()>>` | `None` | The Apply verb in the footer (Vue: the `apply` emit). |
| `on_reset` | `Option<EventHandler<()>>` | `None` | The reset verb (inline actions column / popover footer; Vue: `reset`). |
| `children` | `Element` | `(empty)` | The consumer's own field controls (Vue: the default slot). |

<!-- api:end -->

## Accesibilidad

- La forma inline es un **referente de búsqueda**: `role="search"` nombrado por `label`. Pase una etiqueta que diga qué se está filtrando («Ledger filters»), no un «Filters» genérico, para que la lista de referentes sea navegable.
- El disparador del popover es un botón real etiquetado con `label`, y lleva `aria-haspopup="dialog"` y un `aria-expanded` vivo, así que el estado de despliegue siempre se declara. En la forma de Rust los mismos atributos viajan en el botón; en ninguno de los dos lados hay `aria-controls` (el panel no tiene un id estable): dé al panel un título etiquetado si lo necesita.
- El chip de recuento es texto (`2`) dentro del disparador o de la columna de acciones; no tiene etiqueta propia, así que diga «2 filters active» en la `label` del botón si el dígito solo es ambiguo.
- El verbo Reset está `disabled` a cero en lugar de oculto: un control que aparece y desaparece es más difícil de encontrar que uno que se atenúa. Mantenga ese comportamiento si hace a mano la columna de acciones.
- El pie Apply/Reset pertenece solo a la forma popover; la forma inline no tiene pie, así que una barra inline que confirme en vivo no necesita ningún verbo extra.
- Los campos de dentro de la barra son suyos: etiquételos (`ariaLabel` en los inputs de la biblioteca), y mantenga el orden del DOM de los campos en el orden de lectura que quiera.

## Componentes relacionados

- [FilterTrigger](./filter-trigger.md) — el mismo panel detrás de un botón de icono de cabecera, con un punto de esquina en lugar de un recuento.
- [FilterPanel](./filter-panel.md) — las filas de condición que una barra inline puede contener en su slot de campos.
- [FilterChip](./filter-chip.md) — el disparador de chip de una sola faceta, para una tira de facetas junto a la barra.
- [SearchTrigger](./search-trigger.md) — el gemelo de palabra clave del disparador, para páginas que también buscan.
- [Table](./table.md) — la plantilla que la barra acota.
