---
title: Página de tabla de administración
icon: table-2
component:
  layer: layer3
  group: page-scaffold
  order: 390
  vue: HkAdminTablePage
  rust: AdminTablePage
---

# AdminTablePage Página de tabla de administración

`HkAdminTablePage` es el andamio de página de tabla CRUD sobre el que cuelgan los planteles de administración: [PageHeader](./page-header.md) más cromo de filtro opcional, un indicador de carga, una alerta de error, un estado vacío y una [Table](./table.md), con los tres estados del cuerpo intercambiados por un crossfade y todo el conjunto envuelto en el acople de progreso de desplazamiento de la página. **No incluye hoja de estilos**: es composición pura, y el vestido viene de las primitivas que ordena.

- Recurra a él cuando una página sea «una lista que se puede crear, editar y paginar». Todo lo que el andamio no cubre (widgets de filtro, diálogos de crear y editar, renderizadores por celda) llega como slots.
- El modelo de error es la parte que merece aprenderse: `error` es el fallo **duro** y sustituye a la tabla; `staleError` es un **aviso sobre las filas que siguen en pantalla** tras una recarga fallida, así que una recarga fallida nunca oculta datos que el usuario ya tenía. Los dos son mutuamente excluyentes por construcción.
- Una rejilla editable en lugar de una página es [EditableTable](./editable-table.md); un plantel que se lea mejor como filas que como columnas es [MasterDetail](./master-detail.md).

## Importación

```tsx
import { HkAdminTablePage, type HTableColumn } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // AdminTablePage, TableColumn, TableRow, TableReorder
use hikari_components::prelude::*; // AdminTablePageProps, rsx!, VNode
```

`HTableColumn` es una interfaz que vive en `HkAdminTablePage.tsx` y forma parte del barrel; el lado de Rust toma el `TableColumn` / `TableRow` propios de la tabla espejada. Dentro de `rsx!` toda prop puede omitirse (ninguna es obligatoria): un par `rows` / `columns` vacío renderiza el estado vacío, que es la forma documentada de «aún no hay datos».

## La banda de cabecera, el filtro y la lectura de recuento

`title` renderiza un [PageHeader](./page-header.md) con `subtitle`, `icon` y `dense` reenviados a él. Cuando `title` está vacío pero el slot `actions` está relleno, la cabecera degrada a una fila de acciones desnuda alineada a la derecha, así que un andamio sin cabecera sigue teniendo sitio para su botón de crear, y un andamio sin ninguna de las dos cosas no renderiza ninguna banda.

`countReadout` (verdadero por defecto) pone una lectura «N in total» en el extremo **más a la derecha** de la fila de acciones de la cabecera, tras las acciones propias de la página. Prefiere `total` (el recuento del servidor tras una lista paginada) y recurre al recuento de filas entregadas, y se **oculta en cero** para que una lista nueva no destelle «0 in total» junto a su propio estado vacío. Las páginas que renderizan su propio recuento en otro sitio lo ponen a `false`.

El slot `filter` se sienta entre la cabecera y el cuerpo, dentro de `div.hk-admin-table-page-filter`: una clase con alcance de host, no una clase de componente, así que el host estiliza su propio espaciado.

```hikari tsx
import { HkAdminTablePage, HkSearchInput, type HTableColumn } from "@celestia-island/hikari";

const columns: HTableColumn[] = [
  { key: "name", title: "Model" },
  { key: "provider", title: "Provider" },
  { key: "quota", title: "Quota", align: "right" },
];

const rows = [
  { id: "opus", name: "opus", provider: "island", quota: "1.2M" },
  { id: "sonnet", name: "sonnet", provider: "island", quota: "3.4M" },
  { id: "haiku", name: "haiku", provider: "island", quota: "900k" },
];

export default () => (
  <HkAdminTablePage
    title="Models"
    subtitle="Registered and serving"
    columns={columns}
    rows={rows}
    total={128}
    v-slots={{
      actions: () => <button type="button">Create model</button>,
      filter: () => (
        <div style={{ display: "flex", gap: "8px", marginBottom: "12px" }}>
          <HkSearchInput placeholder="Filter by provider" />
        </div>
      ),
    }}
  />
);
```

```hikari rust
let columns = vec![
    TableColumn::new("name", "Model"),
    TableColumn::new("provider", "Provider"),
    TableColumn::new("quota", "Quota").align(ColumnAlign::Right),
];
let rows = vec![
    TableRow::new(vec!["opus", "island", "1.2M"]).key("opus"),
    TableRow::new(vec!["sonnet", "island", "3.4M"]).key("sonnet"),
    TableRow::new(vec!["haiku", "island", "900k"]).key("haiku"),
];
rsx! {
    AdminTablePage {
        title: "Models".to_string(),
        subtitle: Some("Registered and serving".to_string()),
        icon: None,
        dense: false,
        loading: false,
        error: None,
        stale_error: None,
        columns: columns,
        rows: rows,
        empty_title: String::new(),
        empty_description: None,
        draggable: false,
        manageable: false,
        actions: Some(rsx! { Button { variant: ButtonVariant::Primary, "Create model" } }),
        filter: Some(rsx! {
            div { style: "display:flex;gap:8px;margin-bottom:12px",
                SearchInput { placeholder: Some("Filter by provider".to_string()) }
            }
        }),
        body: None,
        empty_action: None,
        create_modal: None,
        edit_modal: None,
        on_reorder: None,
        on_manage: None,
    }
}
```

La forma de Rust **no tiene `total`** ni lectura de recuento: su banda de cabecera es el `PageHeader` espejado más las acciones, y nada más. Un recuento lo renderiza el host cuando se usa el espejo.

## Las tres generaciones del cuerpo y el aviso de datos obsoletos

El cuerpo elige una de cinco ramas, y la clave del crossfade las pliega en tres generaciones (`error` / `placeholder` / `content`) porque indicador → vacío es una llegada de datos, no un cambio de identidad de slot que merezca animación:

| Condición | Renderizado | Clave del crossfade |
| --- | --- | --- |
| `error` definido | una `Alert` con el mensaje | `error` |
| `loading` y **sin** filas | un `Spinner` centrado | `placeholder` |
| sin filas | el estado vacío (`emptyTitle` / `emptyDescription` / slot `empty-action`) | `placeholder` |
| slot `body` | el compuesto propio del host dentro de `div.hk-admin-table-page-body` | `content` |
| en caso contrario | `Card` (sin relleno) envolviendo `Table` | `content` |

`loading` solo toma el control mientras **no hay filas**: una recarga con datos en pantalla conserva la tabla y muestra `staleError` sobre ella. Esa única regla es la diferencia entre una consola que se queda en blanco en cada sondeo y una que sigue legible.

```hikari tsx
import { HkAdminTablePage, type HTableColumn } from "@celestia-island/hikari";

const columns: HTableColumn[] = [
  { key: "name", title: "Model" },
  { key: "provider", title: "Provider" },
];

const rows = [
  { id: "opus", name: "opus", provider: "island" },
  { id: "sonnet", name: "sonnet", provider: "island" },
];

export default () => (
  <div style={{ display: "grid", gap: "32px" }}>
    <HkAdminTablePage title="Loading, no rows yet" columns={columns} rows={[]} loading />
    <HkAdminTablePage
      title="Refresh failed, data still on screen"
      columns={columns}
      rows={rows}
      staleError="The last refresh failed; showing the previous result."
    />
    <HkAdminTablePage
      title="Hard failure"
      columns={columns}
      rows={rows}
      error="The roster could not be loaded."
    />
  </div>
);
```

```hikari rust
let columns = vec![
    TableColumn::new("name", "Model"),
    TableColumn::new("provider", "Provider"),
];
let rows = vec![
    TableRow::new(vec!["opus", "island"]).key("opus"),
    TableRow::new(vec!["sonnet", "island"]).key("sonnet"),
];
rsx! {
    div { style: "display:grid;gap:32px",
        AdminTablePage {
            title: "Loading, no rows yet".to_string(),
            subtitle: None,
            icon: None,
            dense: false,
            loading: true,
            error: None,
            stale_error: None,
            columns: columns.clone(),
            rows: Vec::new(),
            empty_title: String::new(),
            empty_description: None,
            draggable: false,
            manageable: false,
            actions: None,
            filter: None,
            body: None,
            empty_action: None,
            create_modal: None,
            edit_modal: None,
            on_reorder: None,
            on_manage: None,
        }
        AdminTablePage {
            title: "Refresh failed, data still on screen".to_string(),
            subtitle: None,
            icon: None,
            dense: false,
            loading: false,
            error: None,
            stale_error: Some("The last refresh failed; showing the previous result.".to_string()),
            columns: columns.clone(),
            rows: rows.clone(),
            empty_title: String::new(),
            empty_description: None,
            draggable: false,
            manageable: false,
            actions: None,
            filter: None,
            body: None,
            empty_action: None,
            create_modal: None,
            edit_modal: None,
            on_reorder: None,
            on_manage: None,
        }
        // `error` wins the whole body: the stale banner never renders
        // beside it, because its precondition (rows on screen) is exactly
        // what this branch removes.
        AdminTablePage {
            title: "Hard failure".to_string(),
            subtitle: None,
            icon: None,
            dense: false,
            loading: false,
            error: Some("The roster could not be loaded.".to_string()),
            stale_error: None,
            columns: columns,
            rows: rows,
            empty_title: String::new(),
            empty_description: None,
            draggable: false,
            manageable: false,
            actions: None,
            filter: None,
            body: None,
            empty_action: None,
            create_modal: None,
            edit_modal: None,
            on_reorder: None,
            on_manage: None,
        }
    }
}
```

## Filas, claves, reordenación y la columna de acciones de fila

`rowKey` (`"id"` por defecto) nombra el campo que la tabla usa como identidad de fila; la tabla espejada no tiene tal prop, porque una fila de Rust lleva su clave ella misma (`TableRow::key`). Bajo esa diferencia los dos lados reenvían por lo demás los mismos tres comportamientos a la tabla:

- `draggable` añade la columna de agarradera izquierda y emite `reorder(from, to)` —índices planos en `rows`—, que el andamio reemite tal cual.
- `manageable` añade la columna final ⋯. Vue acepta un booleano **o** una función de puerta por fila (`HkRowManageGate`); Rust toma un booleano y el veredicto por fila viaja en `TableRow::manage`, porque una prop función no puede ser un campo de props `PartialEq`. El evento también difiere: Vue entrega `(row, opener)`, Rust entrega la clave de fila resuelta.
- Los slots `cell-<key>` van a la tabla solo en Vue. La tabla espejada renderiza **celdas de texto**, así que la página de Rust no tiene slots por celda: el slot `body` es la vía de escape para un compuesto a medida.

### El acople de progreso

`progressDock` (verdadero por defecto) monta el `HkScrollProgressDock` propio de la página alrededor del crossfade del cuerpo para que la tabla se registre sola contra él y la píldora flote sobre la ventana desplazable. Se resuelve **una vez** en el setup como toda puerta de acople: defínalo de forma estática, y voltéelo solo con un remontaje. El espejo de Rust no tiene acople alguno.

```hikari tsx
import { HkAdminTablePage, type HTableColumn } from "@celestia-island/hikari";
import { ref } from "vue";

const columns: HTableColumn[] = [
  { key: "name", title: "Queue" },
  { key: "lag", title: "Lag (s)", align: "right" },
];

const order = ref([
  { id: "ingest", name: "ingest", lag: 2 },
  { id: "render", name: "render", lag: 11 },
  { id: "export", name: "export", lag: 0 },
]);

export default () => (
  <HkAdminTablePage
    title="Queues"
    columns={columns}
    rows={order.value}
    draggable
    onReorder={(from: number, to: number) => {
      const next = [...(order.value ?? [])];
      const [moved] = next.splice(from, 1);
      if (moved) next.splice(to, 0, moved);
      order.value = next;
    }}
    v-slots={{
      "cell-lag": ({ value }: { value: unknown }) => (
        <span style={{ fontVariantNumeric: "tabular-nums" }}>{String(value)}</span>
      ),
    }}
  />
);
```

```hikari rust
let columns = vec![
    TableColumn::new("name", "Queue"),
    TableColumn::new("lag", "Lag (s)").align(ColumnAlign::Right),
];
let rows = vec![
    TableRow::new(vec!["ingest", "2"]).key("ingest"),
    TableRow::new(vec!["render", "11"]).key("render"),
    TableRow::new(vec!["export", "0"]).key("export"),
];
rsx! {
    AdminTablePage {
        title: "Queues".to_string(),
        subtitle: None,
        icon: None,
        dense: false,
        loading: false,
        error: None,
        stale_error: None,
        columns: columns,
        rows: rows,
        empty_title: String::new(),
        empty_description: None,
        draggable: true,
        manageable: true,
        actions: None,
        filter: None,
        body: None,
        empty_action: None,
        create_modal: None,
        edit_modal: None,
        on_reorder: None,
        on_manage: None,
    }
}
```

<!-- api:start -->
## API

### Vue

**Propiedades**

| Nombre | Tipo | Predeterminado | Obligatorio |
| --- | --- | --- | --- |
| `title` | `String` | `""` | — |
| `subtitle` | `String` | `undefined` | — |
| `icon` | `[Object, Function] as PropType<Component>` | `undefined` | — |
| `dense` | `Boolean` | `false` | — |
| `loading` | `Boolean` | `false` | — |
| `error` | <code>String as PropType&lt;string &#124; undefined&gt;</code> | `undefined` | — |
| `staleError` | <code>String as PropType&lt;string &#124; undefined&gt;</code> | `undefined` | — |
| `rows` | `Array as PropType<readonly HkTableRow[]>` | — | ✓ |
| `columns` | `Array as PropType<HTableColumn[]>` | — | ✓ |
| `rowKey` | `String` | `"id"` | — |
| `emptyTitle` | `String` | `""` | — |
| `emptyDescription` | <code>String as PropType&lt;string &#124; undefined&gt;</code> | `undefined` | — |
| `draggable` | `Boolean` | `false` | — |
| `manageable` | `[Boolean, Function] as PropType<HkRowManageGate>` | `false` | — |
| `total` | `Number` | `undefined` | — |
| `countReadout` | `Boolean` | `true` | — |
| `progressDock` | `Boolean` | `true` | — |

**Eventos**

| Evento | Argumento |
| --- | --- |
| `reorder` | `number, number` |
| `manage` | `Record<string, unknown>, HTMLElement` |

### Rust

**Propiedades** — `AdminTablePage`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `title` | `String` | `""` | The page title; empty hides the page header (see `AdminTablePageProps::actions`). |
| `subtitle` | `Option<String>` | `None` | Secondary line under the title (forwarded to `PageHeader`). |
| `icon` | `Option<Element>` | `None` | Leading glyph node inside `span.hk-page-header-icon` (Vue: the `icon` Component prop). |
| `dense` | `bool` | `false` | Compact page header (`hk-page-header-dense`). |
| `loading` | `bool` | `false` | A fetch is in flight. |
| `error` | `Option<String>` | `None` | The hard failure: replaces the table entirely. |
| `stale_error` | `Option<String>` | `None` | A refresh failed while rows are still on screen: a banner ABOVE them. |
| `rows` | `Vec<TableRow>` | `[]` | The rows (see the header delta: the mirrored table's positional shape). |
| `columns` | `Vec<TableColumn>` | `[]` | The columns. |
| `empty_title` | `String` | `""` | The empty state's heading; `""` falls back to the i18n default. |
| `empty_description` | `Option<String>` | `None` | The empty state's supporting copy. |
| `draggable` | `bool` | `false` | Left grip column with drag-to-reorder (forwarded to the table). |
| `manageable` | `bool` | `false` | Trailing row-actions column (the per-row verdict rides `TableRow::manage`). |
| `actions` | `Option<Element>` | `None` | Page header actions (e.g. a "Create" button). |
| `filter` | `Option<Element>` | `None` | Filter chrome (HkFilterBar) between the header and the table. |
| `body` | `Option<Element>` | `None` | Replaces the default table card wholesale (card-list rosters, multi-table compounds); the loading / error / empty generations still come from the scaffold. |
| `empty_action` | `Option<Element>` | `None` | Action inside the empty state (Retry, …). |
| `create_modal` | `Option<Element>` | `None` | Create dialog, rendered after the table. |
| `edit_modal` | `Option<Element>` | `None` | Edit dialog, rendered after the table. |
| `on_reorder` | `Option<EventHandler<TableReorder>>` | `None` | Fires with Vue's `reorder(from, to)` payload. |
| `on_manage` | `Option<EventHandler<String>>` | `None` | Fires with the resolved row key when a ⋯ trigger is pressed (Vue: `manage(row, opener)`). |

<!-- api:end -->

## Accesibilidad

- La cabecera de página es un `h1` mediante el [PageHeader](./page-header.md) espejado/instanciado, así que el andamio da a la página exactamente un encabezado de nivel superior, y por eso un andamio sin título existe solo para la fila de acciones y no como forma predeterminada.
- Las tres generaciones del cuerpo se intercambian por el crossfade, y ninguna de ellas es una región viva: una carga que termina con el foco en otro sitio **no se anuncia**. Un host que necesite que se anuncie la llegada pone contenido `role="status"` propio a su lado.
- Las alertas de error y de datos obsoletos se renderizan por `HkAlert` / `Alert`; llevan texto visible, que es el canal que las hace alcanzables: no hay movimiento de foco al aviso.
- El estado vacío (`HkEmptyState`, `boxed`) lleva el `emptyTitle` resuelto (recurriendo al «No data» localizado) más `emptyDescription`; la acción del slot `empty-action` es la única salida, así que dele un botón real (Retry, Create).
- La tabla misma es [Table](./table.md): la semántica de cabecera de columna, los conmutadores de clic para ordenar y el disparador de acciones de fila son todo contrato de ese componente, y el andamio ni añade ni anula nada.

## Componentes relacionados

- [Table](./table.md) — la rejilla que envuelve el cuerpo predeterminado, y el sitio donde buscar el comportamiento de columnas, selección y ordenación.
