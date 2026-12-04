---
title: FilterPanel Panel de filtros
icon: sliders-vertical
component:
  layer: layer2
  group: tables-lists
  order: 120
  vue: HkFilterPanel
  rust: FilterPanel
---

# FilterPanel Panel de filtros

`HkFilterPanel` es la lista de filas de condición dentro del recurso de filtro, y el único lugar donde la biblioteca define el **modelo de condición de filtro**. Una condición es `{ key, op, value }` —qué campo, qué operador, qué texto— y un campo es `{ key, label, kind, options?, operators?, placeholder? }`. El panel muestra una fila por condición (`[etiqueta de campo | conmutadores de operador | control de valor | quitar]`) y un verbo de crecimiento, «Add condition», que abre un selector de los campos declarados.

- Es la mitad emparejada del popover de [FilterBar](./filter-bar.md) y del botón de cabecera de [FilterTrigger](./filter-trigger.md): esos componentes poseen la *superficie*, y este posee las *condiciones*. Colocarlo en el hueco de campos de una barra o detrás del disparador es toda la composición.
- Una sola faceta cuyas alternativas se conocen de antemano (una lista de proveedores, un conjunto de estados) no necesita filas en absoluto: eso es [FilterChip](./filter-chip.md). Una palabra clave es [SearchTrigger](./search-trigger.md).
- La semántica también se exporta como funciones puras (`hkFieldMatches`, `hkConditionMatches`, `sanitizeNumberInput`): una página puede filtrar sus propias filas con exactamente la regla que describe el panel, y un servidor puede quedar sujeto a la misma regla en lugar de reinventarla.

## Importación

```tsx
import {
  HkFilterPanel,
  hkConditionMatches,
  hkFieldMatches,
  sanitizeNumberInput,
} from "@celestia-island/hikari";
import type { HkFilterCondition, HkFilterFieldDef, HkFilterOperator, HkFilterState } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // FilterPanel, FilterFieldDef, FilterFieldKind, FilterOperator,
                                   // FilterCondition, FilterState, FilterOption, AddMenuState
use hikari_components::prelude::*; // FilterPanelProps, rsx!, VNode, EventHandler
```

La forma en Rust es `FilterPanel(FilterPanelProps { … })`; el tipo de estado es `FilterState = Vec<FilterCondition>` en ambos lados. Dentro de `rsx!` solo importan `fields` y `model_value`; `disabled`, `label`, las tres props de estado controlado y los tres manejadores valen todos «cerrado / ninguno» por defecto.

## El modelo de condición: operadores por tipo, y cómo se combinan

Cada tipo de campo ofrece un conjunto fijo de operadores: `text` → `approx` / `napprox` (contiene / no contiene), `number` → `lt` / `lte` / `eq` / `gte` / `gt`, `select` → `eq` / `ne`, `date` → `gte` / `lte`. `operators` en el campo anula el conjunto, y una anulación de `[]` se queda vacía (el `??` solo cae con `undefined`), así que un campo puede no ofrecer ninguno.

El mismo campo puede llevar **muchas** condiciones: el estado es un array ordenado, no un mapa. Se combinan en dos clases: la clase *coincidencia* (`approx`, más `eq` para `select`) se combina con O, así que `≈banana` y `≈apple` casan filas que contengan cualquiera de las dos; toda otra condición debe cumplirse individualmente (Y), así que `≥10` y `≤50` forman una banda y `≉draft` excluye. Los valores vacíos se omiten del todo; una lista vacía casa todo.

```hikari tsx
import {
  HkFilterPanel,
  hkFieldMatches,
} from "@celestia-island/hikari";
import type { HkFilterCondition, HkFilterFieldDef } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "420px" };
const fields: HkFilterFieldDef[] = [
  { key: "name", label: "Name", kind: "text" },
  { key: "amount", label: "Amount", kind: "number", placeholder: "0" },
  { key: "provider", label: "Provider", kind: "select", options: [
    { value: "deepseek", label: "DeepSeek" },
    { value: "openai", label: "OpenAI" },
  ] },
];
const state = ref<HkFilterCondition[]>([
  { key: "name", op: "approx", value: "banana" },
  { key: "name", op: "approx", value: "apple" },
  { key: "amount", op: "gte", value: "10" },
  { key: "amount", op: "lte", value: "50" },
]);

const sample = { name: "Apple juice", amount: "24" };
const text = fields[0];
const number = fields[1];

export default () => (
  <div style={frame}>
    <HkFilterPanel
      fields={fields}
      label="Ledger filters"
      modelValue={state.value}
      onUpdate:modelValue={(next: HkFilterCondition[]) => { state.value = next; }}
    />
    <p>{`${sample.name} matches text: ${hkFieldMatches(text.kind, state.value.filter((c) => c.key === "name"), sample.name)}`}</p>
    <p>{`${sample.amount} matches amount: ${hkFieldMatches(number.kind, state.value.filter((c) => c.key === "amount"), sample.amount)}`}</p>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:420px",
        FilterPanel {
            label: Some("Ledger filters".to_string()),
            fields: vec![
                FilterFieldDef {
                    key: "name".to_string(),
                    label: "Name".to_string(),
                    kind: FilterFieldKind::Text,
                    ..Default::default()
                },
                FilterFieldDef {
                    key: "amount".to_string(),
                    label: "Amount".to_string(),
                    kind: FilterFieldKind::Number,
                    placeholder: Some("0".to_string()),
                    ..Default::default()
                },
                FilterFieldDef {
                    key: "provider".to_string(),
                    label: "Provider".to_string(),
                    kind: FilterFieldKind::Select,
                    options: vec![
                        FilterOption { value: "deepseek".to_string(), label: "DeepSeek".to_string() },
                        FilterOption { value: "openai".to_string(), label: "OpenAI".to_string() },
                    ],
                    ..Default::default()
                },
            ],
            model_value: vec![
                FilterCondition {
                    key: "name".to_string(),
                    op: FilterOperator::Approx,
                    value: "banana".to_string(),
                },
                FilterCondition {
                    key: "name".to_string(),
                    op: FilterOperator::Approx,
                    value: "apple".to_string(),
                },
                FilterCondition {
                    key: "amount".to_string(),
                    op: FilterOperator::Gte,
                    value: "10".to_string(),
                },
                FilterCondition {
                    key: "amount".to_string(),
                    op: FilterOperator::Lte,
                    value: "50".to_string(),
                },
            ],
        }
    }
}
```

Ambas tarjetas muestran las mismas cuatro filas; la tarjeta TSX además imprime `field_matches` para una fila de muestra de cada campo («Apple juice» entra en la clase de texto, «24» cae dentro de la banda). Editar un valor en la tarjeta TSX es en vivo —los controles son reales—, mientras las filas de Rust pintan el estado dado.

## Filas fijadas, el selector y claves no declaradas

El panel lleva **dos clases de condición**. Un campo declarado con `pinned` se renderiza como una fila permanente arriba: una fila por campo, siempre visible, nunca removible: la entrada propia «All» de su control de valor es la limpieza. Los campos fijados nunca aparecen en el selector. Todo otro campo se queda bajo demanda tras «Add condition», cuyo menú lista los campos añadibles; volver a elegir un campo que el panel ya tiene con una condición vacía idéntica no añade nada.

Una entrada de estado cuya clave ya no coincide con un campo declarado (una página renombró un campo bajo estado vivo) se sigue renderizando: una fila desnuda que nombra la clave en crudo, removible pero no editable, así que un estado heredado nunca desaparece en silencio.

> **Hueco de Rust.** `FilterFieldDef` no tiene campo `pinned` y el panel de Rust renderiza toda entrada de estado como una fila removible ordinaria. Una banda fijada es una forma solo de Vue; en el lado de Rust, exprese un campo permanente como lo hace su entrada «All»: una condición de select con valor vacío, que no filtra nada hasta que se elige.

```hikari tsx
import { HkFilterPanel } from "@celestia-island/hikari";
import type { HkFilterCondition, HkFilterFieldDef } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "460px" };
const fields: HkFilterFieldDef[] = [
  { key: "scope", label: "Scope", kind: "select", pinned: true, options: [
    { value: "", label: "All scopes" },
    { value: "own", label: "Owned by me" },
    { value: "team", label: "My team" },
  ] },
  { key: "name", label: "Name", kind: "text" },
  { key: "created", label: "Created", kind: "date" },
];
const state = ref<HkFilterCondition[]>([{ key: "name", op: "approx", value: "atlas" }]);

export default () => (
  <div style={frame}>
    <HkFilterPanel
      fields={fields}
      modelValue={state.value}
      onUpdate:modelValue={(next: HkFilterCondition[]) => { state.value = next; }}
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:460px",
        FilterPanel {
            fields: vec![
                FilterFieldDef {
                    key: "scope".to_string(),
                    label: "Scope".to_string(),
                    kind: FilterFieldKind::Select,
                    options: vec![
                        FilterOption { value: "own".to_string(), label: "Owned by me".to_string() },
                        FilterOption { value: "team".to_string(), label: "My team".to_string() },
                    ],
                    ..Default::default()
                },
                FilterFieldDef {
                    key: "name".to_string(),
                    label: "Name".to_string(),
                    kind: FilterFieldKind::Text,
                    ..Default::default()
                },
                FilterFieldDef {
                    key: "created".to_string(),
                    label: "Created".to_string(),
                    kind: FilterFieldKind::Date,
                    ..Default::default()
                },
            ],
            model_value: vec![
                FilterCondition {
                    key: "scope".to_string(),
                    op: FilterOperator::Eq,
                    value: String::new(),
                },
                FilterCondition {
                    key: "name".to_string(),
                    op: FilterOperator::Approx,
                    value: "atlas".to_string(),
                },
            ],
        }
    }
}
```

La tarjeta TSX muestra la banda fijada sobre dos filas bajo demanda; la tarjeta de Rust reproduce las mismas dos filas de condición con el ámbito como fila ordinaria cuyo valor vacío se renderiza como la entrada «All» localizada. La diferencia visible es el verbo de quitar ausente de la fila fijada y su posición fija: una forma solo de Vue.

## Estado controlado: lo que Vue guarda en refs, Rust toma como props

Vue guarda tres transitorios en refs locales: el selector (`addMenuOpen`, `addHighlight`), y el control de popup propio de cada fila (`open`). El espejo de Rust toma los tres como props (`add_menu_open`, `add_highlight: i32` (`-1` = ninguno), `open_row: Option<u32>`) con `on_add_menu_change`, `on_open_row_change` y `on_value_change` de salida. Un cableado del host impulsa todo el panel, y el espejo no almacena nada. La reconciliación `watch(fields)` de Vue pasa a ser la función pura `add_menu_reconciled` (cierra el selector con un menú vacío, fija un resaltado fuera de rango); el modelo de teclado es `add_menu_key` (las flechas mueven el resaltado dando la vuelta, Enter/Espacio confirman, Escape cierra una capa y detiene el burbujeo).

**Una instantánea no puede ejecutar la capa del popover.** El selector de Rust se renderiza como un *hermano* posicionado absolutamente del panel (Vue teletransporta el suyo, y ninguno se ejecuta en una vista previa estática), así que el ejemplo de abajo pasa `add_menu_open: true` y `add_highlight: 1` para pintar el selector abierto de forma estática. En el lado TSX el selector es un popover real: pulse «Add condition» para ver el mismo marco.

```hikari tsx
import { HkFilterPanel } from "@celestia-island/hikari";
import type { HkFilterFieldDef } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "420px" };
const fields: HkFilterFieldDef[] = [
  { key: "name", label: "Name", kind: "text" },
  { key: "amount", label: "Amount", kind: "number" },
  { key: "created", label: "Created", kind: "date" },
];

export default () => (
  <div style={frame}>
    <HkFilterPanel fields={fields} modelValue={[]} onUpdate:modelValue={() => {}} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:420px",
        FilterPanel {
            fields: vec![
                FilterFieldDef {
                    key: "name".to_string(),
                    label: "Name".to_string(),
                    kind: FilterFieldKind::Text,
                    ..Default::default()
                },
                FilterFieldDef {
                    key: "amount".to_string(),
                    label: "Amount".to_string(),
                    kind: FilterFieldKind::Number,
                    ..Default::default()
                },
                FilterFieldDef {
                    key: "created".to_string(),
                    label: "Created".to_string(),
                    kind: FilterFieldKind::Date,
                    ..Default::default()
                },
            ],
            model_value: Vec::new(),
            add_menu_open: true,
            add_highlight: 1,
        }
    }
}
```

La tarjeta de Rust pinta el panel vacío con su selector abierto y el segundo campo resaltado; la tarjeta TSX empieza vacía con el selector cerrado, y lo abre al hacer clic. Un segundo estado solo de Rust es un popup de fila a la vez: `open_row: Some(0)` abre el control de valor de la primera fila, donde Vue deja que cada fila tenga su propio ref.

<!-- api:start -->
## API

### Vue

**Propiedades**

| Nombre | Tipo | Predeterminado | Obligatorio |
| --- | --- | --- | --- |
| `fields` | `Array as PropType<HkFilterFieldDef[]>` | — | ✓ |
| `modelValue` | `Array as PropType<HkFilterState>` | `() => []` | — |
| `disabled` | `Boolean` | `false` | — |
| `label` | `String` | `undefined` | — |

**Eventos**

| Evento | Argumento |
| --- | --- |
| `update:modelValue` | `HkFilterState` |

### Rust

**Propiedades** — `FilterPanel`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `fields` | `Vec<FilterFieldDef>` | `[]` | The page's declared fields (Vue: `fields`, required). |
| `model_value` | `FilterState` | `Default::default()` | The visible row list — the single source of truth (Vue: `modelValue`). |
| `disabled` | `bool` | `false` | — |
| `label` | `Option<String>` | `None` | Panel aria-label (Vue: `label`, defaulting to the localized "Filters"). |
| `add_menu_open` | `bool` | `false` | The add-condition chooser's visibility (Vue: the local `addMenuOpen`). |
| `add_highlight` | `i32` | `-1` | The chooser's highlighted row (Vue: the local `addHighlight`). |
| `open_row` | `Option<u32>` | `None` | The row whose popup control is open (Vue: each row control's local `open`; the mirror carries one index — see the header delta). |
| `on_value_change` | `Option<EventHandler<FilterState>>` | `None` | Fires with the next state (Vue: `update:modelValue`). |
| `on_add_menu_change` | `Option<EventHandler<AddMenuState>>` | `None` | Fires with the next chooser state (Vue: the `addMenuOpen` / `addHighlight` ref writes). |
| `on_open_row_change` | `Option<EventHandler<Option<u32>>>` | `None` | Fires with the row whose popup should open (`None` = close them all). |

<!-- api:end -->

## Accesibilidad

- La raíz del panel se nombra con `label` (`aria-label`) —«Ledger filters»— y lleva marcas `data-active` / `data-empty` que lee la hoja; ninguna se anuncia.
- La columna de operador de cada fila es un `role="group"` llamado «`<etiqueta de campo> — <etiqueta del panel>`», así que los glifos de operador se leen con su campo. Cada operador es un botón real que lleva `aria-pressed` para el elegido, un `aria-label` y un `title` que coincide; la etiqueta es la operación real («contains», «at least»), nunca un nombre de glifo.
- `[D]` En el lado de Rust el par exacto de un campo `select` se dibuja y se nombra como **equals / not equals** (= / ≠), donde Vue cambia por los glifos y palabras del par difuso (≈ «fuzzy match»). La forma de tairitsu es la que concuerda con `condition_matches`; trate la redacción de Vue como la desviación, no como la referencia.
- El verbo de quitar es un botón con `aria-label` / `title` «Remove condition»; añada el nombre del campo al contexto de la fila si renderiza varias condiciones sobre el mismo campo («Remove condition: Name, contains banana»): la etiqueta predeterminada no distingue hermanas.
- El verbo de crecimiento es `aria-haspopup="menu"` con un `aria-expanded` vivo y `data-state`; su selector es un `role="menu"` de botones `role="menuitem"` llamados «Choose a field to add». El foco se queda en el disparador y las flechas mueven un resaltado: un patrón móvil que el host debe espejar si renderiza su propio selector.
- Las filas fijadas no llevan verbo de quitar, así que el usuario no puede soltar ese campo; el control de valor de la fila es el único verbo. Dígalo en la etiqueta o en la pista si el estado no es obvio.
- Las filas de clave no declarada son inertes: sus botones de operador y sus controles están `disabled`, porque no hay nada declarado contra lo que editar. Siguen siendo removibles.

## Componentes relacionados

- [FilterBar](./filter-bar.md) — la tira que aloja este panel en línea o en su popover.
- [FilterTrigger](./filter-trigger.md) — el botón de cabecera que lo aloja como diálogo.
- [FilterChip](./filter-chip.md) — la alternativa de faceta, para un conjunto de opciones conocido.
- [SearchTrigger](./search-trigger.md) — el gemelo de palabra clave que se sienta junto al botón de filtro.
