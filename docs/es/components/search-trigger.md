---
title: SearchTrigger Disparador de búsqueda
icon: search-check
component:
  layer: layer2
  group: tables-lists
  order: 140
  vue: HkSearchTrigger
  rust: SearchTrigger
---

# SearchTrigger Disparador de búsqueda

`HkSearchTrigger` es el recurso de **búsqueda** de la cabecera: el gemelo exacto en cromo de [FilterTrigger](./filter-trigger.md): un botón de icono fantasma en la escalera de acciones de cromo (fantasma/32 de ancho, fantasma/28 estrecho) con un glifo de búsqueda, que ancla un panel de palabra clave de un solo campo, y lleva el mismo punto verde inferior-derecho mientras hay una palabra clave activa. «Esta página está filtrada» y «esta página está buscada» se leen por lo tanto igual de un vistazo, y los dos botones se sientan en la misma fila de cabecera.

- Recurra a él cuando una página busque en un espacio de nombres de texto (una plantilla, un catálogo) con una sola palabra clave. Para un campo de búsqueda siempre visible, use [SearchInput](./search-input.md) directamente; para condiciones estructuradas, [FilterTrigger](./filter-trigger.md) o [FilterPanel](./filter-panel.md).
- Qué coincide con la palabra clave es **asunto del host**: cada página lo mapea sobre sus propias columnas. Este componente posee un disparador, un panel y una palabra clave.
- La palabra clave tiene borrado de primera clase: un borrador vacío compromete `""` de inmediato, y borrar nunca necesita un verbo aparte.

## Importación

```tsx
import { HkSearchTrigger } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // SearchTrigger
use hikari_components::prelude::*; // SearchTriggerProps, rsx!, VNode, EventHandler
```

La forma en Rust es `SearchTrigger(SearchTriggerProps { … })`. Toma la palabra clave (`model_value`) más `placeholder`, `label`, `debounce`, `min_length`, `placement`, `narrow`, y tres props controladas propias (`open`, `draft`) con sus escritores. Dentro de `rsx!` todo puede omitirse: sin palabra clave, sin marcador de posición, `debounce` 300, `min_length` 1, `bottom-end`.

## El modelo de confirmación: borrador, debounce, longitud mínima

El panel guarda un **borrador local** que se compromete con `modelValue` en tres bordes: con debounce mientras se escribe (300 ms por defecto; el temporizador vive dentro de `HkSearchInput`), de inmediato con Enter, y de inmediato cuando el borrador queda vacío. El último importa: un borrado con debounce dejaría el punto activo colgado después de que el campo pareciera vacío. Un borrador no vacío más corto que `minLength` (con suelo en 1) no se compromete, así que las ediciones del panel siguen siendo gratis hasta que son comprometibles; el borrador vacío siempre pasa, porque borrar es un verbo, no una consulta. Un borrador igual a la palabra clave activa es un no-op.

Cerrar el panel vacía el borrador (`commit(draft)`), así que una pulsación dentro de la ventana de debounce sigue llegando al host: el popover se desmonta, y ese desmontaje mata el temporizador del input.

```hikari tsx
import { HkSearchTrigger } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "360px" };
const keyword = ref("atlas");

export default () => (
  <div style={frame}>
    <HkSearchTrigger
      modelValue={keyword.value}
      label="Search"
      placeholder="Search records…"
      onUpdate:modelValue={(next: string) => { keyword.value = next; }}
    />
    <p>{keyword.value === "" ? "No keyword" : `Keyword: ${keyword.value}`}</p>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:360px",
        SearchTrigger {
            model_value: "atlas".to_string(),
            label: Some("Search".to_string()),
            placeholder: Some("Search records…".to_string()),
        }
    }
}
```

Ambas tarjetas empiezan con una palabra clave activa («atlas») y un punto encendido. Abra el disparador TSX y escriba: la palabra clave se actualiza con debounce, Enter la compromete al instante, y vaciar el campo apaga el punto de inmediato. La tarjeta de Rust es una instantánea del disparador cerrado: el panel y la escritura nunca se ejecutan ahí.

## Un estado, dos formas: lo que Vue guarda en refs y Rust toma como props

Vue guarda tres cosas dentro del componente: `open`, el `draft` y (mediante el popover) el foco. La forma de Rust toma `open` y `draft` como props e informa mediante `on_open_change`, `on_draft_change` y `on_value_change`; la **semilla del borde de apertura** (`draft := model_value` cuando se abre el panel) y la **toma de foco** del input son trabajo del host, porque el espejo no tiene watcher ni handles de elemento. La puerta de confirmación se exporta como la función pura `search_trigger_commit_value(value, min_length, model_value, disabled)`, y todos los escritores —el evento de búsqueda del input, el borrado inmediato, el vaciado de Apply— pasan por ella.

**El debounce también es del host** en Rust: el `SearchInput` espejado documenta que ningún temporizador con alcance de renderizado sobrevive a un re-renderizado en este tiempo de ejecución, así que `debounce` se acepta y queda inerte allí y `onsearch` se dispara solo con Enter. Un host de Rust que quiera la ventana de 300 ms la programa él mismo y llama a la puerta de confirmación cuando pasa.

El marco `narrow` añade el único botón de confirmación («Apply»), que **vacía el borrador y después cierra**: el mismo orden que usa el manejador de cierre de Vue.

```hikari tsx
import { HkSearchTrigger } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "360px" };

export default () => (
  <div style={frame}>
    <HkSearchTrigger modelValue="" label="Search" onUpdate:modelValue={() => {}} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:360px",
        div { style: "display:flex;gap:48px;align-items:flex-start",
            SearchTrigger {
                label: Some("Search".to_string()),
                open: true,
                draft: "atlas".to_string(),
                placement: PopoverPlacement::TopEnd,
            }
            SearchTrigger {
                label: Some("Search".to_string()),
                open: true,
                draft: "atlas".to_string(),
                narrow: true,
                placement: PopoverPlacement::TopEnd,
            }
        }
    }
}
```

Los dos disparadores de Rust son el panel abierto en cada huella (ancha con el input desnudo, estrecha con el pie de Apply), y ambos se sitúan sobre sus anclas para que el panel se quede dentro del marco. La forma de Rust abre un panel solo con `open: true`; una instantánea no puede hacer clic.

## Los dos estados de lectura

El disparador tiene exactamente dos caras que un lector necesita distinguir: sin palabra clave, y con una palabra clave comprometida. Nada del *contenido* de la palabra clave se muestra en el cromo: el punto es la única señal, así que son los estados los que importan, y la instantánea puede pintar ambos.

```hikari tsx
import { HkSearchTrigger } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "360px" };

export default () => (
  <div style={frame}>
    <HkSearchTrigger modelValue="" label="Search" onUpdate:modelValue={() => {}} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:360px",
        div { style: "display:grid;gap:16px",
            SearchTrigger {
                label: Some("Search".to_string()),
            }
            SearchTrigger {
                model_value: "atlas".to_string(),
                label: Some("Search".to_string()),
            }
        }
    }
}
```

Una tarjeta no puede mostrar una palabra clave comprometida sin que alguien la escriba, así que la columna de Rust lleva ambos estados lado a lado: el disparador desnudo, y el disparador con «atlas» comprometida y su punto encendido. La tarjeta TSX muestra el desnudo; ábrala, escriba y pulse Enter para llegar al mismo segundo fotograma.

## Deshabilitado, colocación y el otro recurso de la página

`disabled` deshabilita el disparador y el input, y deshabilita la vía de confirmación (la puerta de Rust devuelve `None` para un componente deshabilitado, así que ni un borrado puede dispararse). `placement` vale `bottom-end` por defecto en ambos lados. La capa de Rust es geometría en línea contra el `position: relative` del disparador: sin medición, sin volteo automático, sin fijado a la ventana, y **sin cierre por clic exterior**: la cierra el host, y cuando lo hace debe correr antes `search_trigger_commit_value(draft, …)` para obtener el mismo vaciado de última pulsación que ejecuta el desmontaje de Vue. En la huella estrecha el host también debe decidir qué pasa con la presentación de hoja inferior móvil, que Vue obtiene de su tiempo de ejecución de popover.

```hikari tsx
import { HkSearchTrigger } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "360px" };

export default () => (
  <div style={frame}>
    <HkSearchTrigger modelValue="" label="Search" disabled onUpdate:modelValue={() => {}} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:360px",
        SearchTrigger {
            model_value: "atlas".to_string(),
            label: Some("Search".to_string()),
            disabled: true,
        }
    }
}
```

La tarjeta de Rust es el disparador deshabilitado con una palabra clave activa: el punto sigue encendido, porque la página sigue buscada; pulsarlo ya no puede abrir ni comprometer. La tarjeta TSX está deshabilitada sin palabra clave.

<!-- api:start -->
## API

### Vue

**Propiedades**

| Nombre | Tipo | Predeterminado | Obligatorio |
| --- | --- | --- | --- |
| `modelValue` | `String` | `""` | — |
| `placeholder` | `String` | `undefined` | — |
| `disabled` | `Boolean` | `false` | — |
| `label` | `String` | `undefined` | — |
| `debounce` | `Number` | `300` | — |
| `minLength` | `Number` | `1` | — |
| `placement` | `String as PropType<PopupPlacement>` | `"bottom-end"` | — |

**Eventos**

| Evento | Argumento |
| --- | --- |
| `update:modelValue` | `string` |

### Rust

**Propiedades** — `SearchTrigger`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `model_value` | `String` | `""` | The ACTIVE keyword ("" = none). |
| `placeholder` | `Option<String>` | `None` | Input placeholder; `None` falls back to the search input's own localized "Search…" (Vue: `placeholder`). |
| `disabled` | `bool` | `false` | — |
| `label` | `Option<String>` | `None` | Accessible name / panel title; defaults to the localized "Search" — the same word the icon says (Vue: `label`). |
| `debounce` | `f64` | `300.0` | Commit debounce while typing, in ms (Vue default 300; ACCEPTED AND INERT — the host owns the window, see the header deltas). |
| `min_length` | `u32` | `1` | Drafts shorter than this do not commit (Vue default 1). |
| `placement` | `PopoverPlacement` | `PopoverPlacement::BottomEnd` | Layer placement against the trigger (Vue default `"bottom-end"`). |
| `narrow` | `bool` | `false` | Vue's `useBreakpoint().isMobile` stand-in: the host passes `platform::inner_width() < 768`. |
| `open` | `bool` | `false` | Panel visibility. |
| `draft` | `String` | `""` | The LOCAL draft inside the panel (seeded from `model_value` on the opening edge — the host's write). |
| `on_open_change` | `Option<EventHandler<bool>>` | `None` | Fires with the desired open state (Vue: the local `open` writes). |
| `on_value_change` | `Option<EventHandler<String>>` | `None` | Fires with the next ACTIVE keyword (Vue: `update:modelValue`). |
| `on_draft_change` | `Option<EventHandler<String>>` | `None` | Fires with the panel draft's new text (the Rust-side writer for Vue's local `draft` ref). |

<!-- api:end -->

## Accesibilidad

- El disparador es un botón real nombrado por `label` («Search»), con `aria-haspopup="dialog"` y un `aria-expanded` vivo. El nombre predeterminado es la misma palabra que significa el icono, que es el punto: el icono y el nombre accesible concuerdan.
- El punto activo es decoración `aria-hidden`. Si la presencia de la palabra clave importa a un usuario de lector de pantalla, dígalo en otro sitio: la línea de recuento de resultados, o un control etiquetado de «clear search» en la página.
- El input de dentro del panel se nombra por el contrato propio de `SearchInput`: un marcador de posición localizado «Search…», y un botón de limpiar con su propio `aria-label` («Clear search» por defecto; `clearAriaLabel` / `clear_aria_label` lo anulan). Un marcador de posición no es un nombre, así que cuando el panel es el único campo de búsqueda de la página, nómbrelo: una leyenda visible, o un `aria-label` en el campo mediante el envoltorio propio del host.
- La confirmación con Enter no se anuncia en ningún sitio por este componente: una lista de resultados de búsqueda debería llevar una región viva cortés («12 resultados para atlas») para que el usuario de teclado sepa qué ha pasado sin abandonar el campo.
- El borrado es inmediato por diseño; un usuario que borra el último carácter recupera la página sin filtrar sin un paso de confirmación. Dígalo en el estado vacío de la página en lugar de añadir un diálogo de confirmación.
- La capa de Rust no tiene gestión de foco: el host enfoca el input cuando `open` pasa a verdadero y devuelve el foco al disparador cuando se cierra.

## Componentes relacionados

- [FilterTrigger](./filter-trigger.md) — el recurso gemelo: el mismo paso de cromo, el mismo punto, filas de condiciones en lugar de una palabra clave.
- [FilterBar](./filter-bar.md) — la tira de filtros estándar, cuando una página lleva las dos superficies.
- [FilterChip](./filter-chip.md) — un chip de faceta, para filtrar un conjunto de opciones conocido.
- [SearchInput](./search-input.md) — el campo desnudo, cuando la caja de búsqueda debe estar siempre visible.
