---
title: Tabla
icon: table
component:
  layer: layer2
  group: tables-lists
  order: 10
  vue: HkTable
  rust: Table
---

# Table Tabla

`HkTable` es la única rejilla de datos de la biblioteca, y es la base sobre la que se apoya el resto de este grupo. Describe la tabla con una **lista de columnas** y le entrega un array de **filas**; renderiza un shell `div.hk-table-host` → `div.hk-table-wrapper` → `table.hk-table` cuya cabecera de columnas se dibuja exactamente una vez arriba, y cuyo cuerpo es o bien un `<tbody>` plano o un `<tbody>` por grupo (el modo `sections`). Todo lo demás —una columna de casillas, una columna de agarradera de arrastre, una columna final de ⋯, clic para ordenar, celdas en línea, un estado vacío— es una capa opcional sobre ese par.

- Una rejilla cuyas celdas sean **editables** es [HkEditableTable](./editable-table.md): es este componente más editores, una columna de quitar y validación por fila, a través de los slots de celda documentados abajo.
- Una lista vertical de registros que se lee mejor como filas que como columnas es [HkCardList](./card-list.md); la píldora desplazable que cuenta una lista larga es [HkScrollProgressDock](./scroll-progress-dock.md).
- Los chips de filtro sobre una plantilla son [HkFilterBar](./filter-bar.md): este componente no tiene ni fila de filtros ni paginador en su marcado.

## Importación

```tsx
import { HkTable, type HkTableRow, type HkTableSection, type HkRowManageGate } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Table, TableColumn, TableRow, TableSize, TableManageMode, SortDirection, SortConfig
use hikari_components::prelude::*; // TableProps, EventHandler, rsx!, VNode
```

La forma de Rust es una función simple, `Table(TableProps { … })`, y es el **mismo componente** en su forma controlada: las tres piezas de estado que Vue guarda en refs de cierre (`sortKey` / `sortDirection` / `selectedRowKeys`) son props allí (`sort_column` / `sort_direction` / `selected_keys`), y cada transición sale por una devolución de llamada. Dentro de `rsx!` toda prop puede omitirse salvo `columns`.

## Columnas y filas

Una columna de Vue es `{ key, title }` más siete campos opcionales (la tabla de abajo), y el lado de la fila es la forma más simple de la biblioteca: `rows` es cualquier array de objetos (`HkTableRow = object`, así que una interfaz vale; indexarlo sigue siendo cosa del componente; solo las cargas de salida (`update:selectedRows`, `manage`) entregan `Record<string, unknown>`). Una celda se lee como `row[column.key]`, y **el valor se renderiza tal cual**: una cadena o un número se imprimen, cualquier otra cosa sigue las reglas normales de hijos de Vue (una celda `false` / `null` / `undefined` no imprime nada). Para renderizar algo estructurado —una insignia, un chip, botones— tome el control de esa columna con un slot `cell-<key>`; su carga es `{ row, value, index }` donde `index` es el índice de **visualización** dentro del cuerpo actual (local a la sección en modo agrupado).

| Campo | Qué hace |
| --- | --- |
| `key` | el campo de fila que lee la celda; también el nombre del slot (`cell-<key>`) y la clave de ordenación |
| `title` | la etiqueta visible de la cabecera |
| `headerLabel` | un `aria-label` en la celda de cabecera, junto al `title` visible que tenga (o ninguno): su cometido documentado es nombrar la columna de glifos / estilo ⋯ mientras la cabecera visible queda vacía; nunca renderiza texto y nunca participa en la ordenación |
| `width` | escrito tal cual en el `style="width: …"` de la celda de cabecera |
| `sortable` | arma el clic para ordenar en esta columna aunque el `sortable` de nivel de tabla esté desactivado |
| `align` | `left` / `center` / `right`; emite el ayudante `hk-text-*` de la hoja tanto en la cabecera como en las celdas |
| `copyable` | `false` saca esta columna de la capa de clic para copiar (columnas solo de controles, vistas previas editables) |
| `singleLine` | las columnas de identidad/nombre ocupan UNA línea: lo que excede `width` se recorta con puntos suspensivos en vez de partirse — el title al pasar el ratón lleva siempre el valor completo (inofensivo cuando nada se recorta); combínala con `width`, que acota el recorte. El espejo de Rust también acepta una `width` de columna escrita como declaración completa (`"width:12rem"` — la grafía legacy del passthrough) y la normaliza al valor desnudo. |
| `minWidth` | suelo de una columna `singleLine` (`min-width` en su cabecera y sus celdas) para que los valores cortos mantengan la columna legible |
| `sticky` | `"start"` / `"end"` fija esta columna a un borde **lógico** del puerto de desplazamiento horizontal (un anfitrión RTL lo refleja). Los anclajes consecutivos de un mismo borde acumulan su `width` (solo en `px`); da a `width` al menos la anchura del contenido más ancho de la columna. Necesita un contenedor del anfitrión que se desplace en **ambos** ejes (ver la sección de anclajes) |

Las filas del espejo son **celdas de cadena posicionales**, no objetos: `TableRow::new(vec!["Ada", "36"])` se empareja por índice con la lista de columnas, y una fila corta simplemente deja vacías sus celdas finales. Hay dos constructores para los campos que Vue lleva en la fila: `.key("…")` es el valor de `rowKey` de Vue y `.manage(TableManageMode::Disabled)` es el veredicto por fila al que cambia la sección posterior de acciones de fila.

```hikari tsx
import { HkTable, HkBadge } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "520px" };

const columns = [
  { key: "name", title: "Service", width: "40%" },
  { key: "owner", title: "Owner" },
  { key: "latency", title: "p95 (ms)", align: "right" as const, width: "96px" },
  { key: "state", title: "State", headerLabel: "Deployment state", width: "120px" },
];

const rows = [
  { name: "edge-proxy", owner: "ada", latency: 42, state: "healthy" },
  { name: "billing", owner: "grace", latency: 128, state: "degraded" },
  { name: "search", owner: "linus", latency: 87, state: "healthy" },
];

export default () => (
  <div style={frame}>
    <HkTable columns={columns} rows={rows} bordered hover>
      {{
        "cell-state": ({ value }: { value: unknown }) => (
          <HkBadge variant={value === "healthy" ? "default" : "success"}>{String(value)}</HkBadge>
        ),
      }}
    </HkTable>
  </div>
);
```

```hikari rust
let columns = vec![
    TableColumn { width: Some("40%".to_string()), ..TableColumn::new("name", "Service") },
    TableColumn::new("owner", "Owner"),
    TableColumn::new("latency", "p95 (ms)").align(ColumnAlign::Right).width("96px"),
    TableColumn::new("state", "Deployment state").width("120px"),
];
let rows = vec![
    TableRow::new(vec!["edge-proxy", "ada", "42", "healthy"]),
    TableRow::new(vec!["billing", "grace", "128", "degraded"]),
    TableRow::new(vec!["search", "linus", "87", "healthy"]),
];

rsx! {
    div { style: "width:520px",
        Table { columns, rows, bordered: true, hover: true }
    }
}
```

La columna `state` es una celda de texto en ambos lados: la cara de Rust no tiene slot por celda en esta ola, así que el espejo imprime `healthy` / `degraded` donde la tarjeta TSX pinta una insignia. Esa es la mayor diferencia única entre las dos formas, y es estructural en lugar de un hueco de estilización: el único contenido estructurado que renderiza el espejo son los glifos que dibuja él mismo (la marca de la casilla, el cheurón de ordenación, la agarradera de arrastre y el disparador ⋯).

## Selección

`selectable` añade una columna inicial de casillas de 40px. La casilla de **cabecera** selecciona o limpia todas las filas mostradas a la vez; una casilla de fila alterna una clave. Vue guarda ese estado en un `Set` local e informa de él con `update:selectedRows` (las filas, no las claves), así que un host que quiera gobernarlo mantiene su propio array y devuelve el resultado. La identidad de fila es el valor del campo `rowKey` cuando ese campo no es nulo, y el índice de visualización en caso contrario: una tabla sin claves *re-identifica* por lo tanto sus filas siempre que cambia el orden, lo que importa en el momento en que hay una ordenación activa.

`v-model:selectedRows` es el enlace que usar: `HkTable` emite `update:selectedRows` y no declara ninguna prop `selectedRows` propia, así que la forma `v-model` es la que tipa: pasar un par desnudo `selectedRows` / `onUpdate:selectedRows` al componente da un `TS2322`.

```hikari tsx
import { HkTable } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "480px" };
const selected = ref<Record<string, unknown>[]>([]);

const columns = [
  { key: "name", title: "Bucket" },
  { key: "region", title: "Region" },
];

const rows: Record<string, unknown>[] = [
  { id: "b-1", name: "assets", region: "eu-west-1" },
  { id: "b-2", name: "backups", region: "eu-central-1" },
  { id: "b-3", name: "logs", region: "us-east-1" },
];

export default () => (
  <div style={frame}>
    <HkTable
      columns={columns}
      rows={rows}
      rowKey="id"
      selectable
      bordered
      v-model:selectedRows={selected.value}
    />
    <p>{selected.value.length} of {rows.length} selected</p>
  </div>
);
```

```hikari rust
let columns = vec![
    TableColumn::new("name", "Bucket"),
    TableColumn::new("region", "Region"),
];

// Keys are the CONTROLLED selection; here they start with two rows ticked.
let rows = vec![
    TableRow::new(vec!["assets", "eu-west-1"]).key("b-1"),
    TableRow::new(vec!["backups", "eu-central-1"]).key("b-2"),
    TableRow::new(vec!["logs", "us-east-1"]).key("b-3"),
];
let selected_keys = vec!["b-1".to_string(), "b-2".to_string()];

rsx! {
    div { style: "width:480px",
        Table { columns, rows, selectable: true, bordered: true, selected_keys }
    }
}
```

El espejo entrega **claves**, no filas (`on_selected_change: Option<EventHandler<Vec<String>>>`), y renderiza un estado que Vue nunca pinta: cuando solo *algunas* filas mostradas están marcadas, el input de cabecera lleva `aria-checked="mixed"`, donde Vue pinta una casilla binaria. Una clave obsoleta guardada en `selected_keys` tampoco puede invertir la alternancia de la cabecera: el espejo pregunta el estado de tres vías, no «¿es el conjunto del mismo tamaño que el recuento de filas?».

## Ordenación

El clic para ordenar es de **tres estados**, y el tercer clic es su razón de ser: ascendente → descendente → sin ordenar, lo que restaura el orden que entregó el host. Una columna nueva empieza siempre ascendente, y solo una columna ordena a la vez. Una columna acepta clics cuando el `sortable` de nivel de tabla está activo **o** el `sortable` propio de esa columna es verdadero; la cabecera ordenada lleva el glifo `ChevronUp`, girado media vuelta en el estado descendente.

La ordenación se *deriva*: Vue nunca reordena su array. El comparador lee los valores de celda en crudo: los números comparan numéricamente, las cadenas lexicográficamente, y los valores distintos se comparan mediante la propia coerción `<` / `>` de JavaScript, así que una columna numérica que contiene números ordena como números y la misma columna con **cadenas** numéricas ordena como texto. Una celda ausente (`null` / `undefined`) se hunde al **fondo en ambas direcciones**, porque las ramas de nulo corren antes del multiplicador de dirección.

```hikari tsx
import { HkTable } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "440px" };

const columns = [
  { key: "name", title: "Package", sortable: true },
  { key: "downloads", title: "Downloads", sortable: true, align: "right" as const },
  { key: "updated", title: "Updated" },
];

const rows = [
  { name: "tairitsu-vdom", downloads: 1204, updated: "2026-11-30" },
  { name: "hikari-components", downloads: 96, updated: "2026-12-01" },
  { name: "hikari-palette", downloads: 311, updated: "2026-11-14" },
];

export default () => (
  <div style={frame}>
    <HkTable columns={columns} rows={rows} striped />
    <HkTable columns={columns} rows={rows} striped sortable />
  </div>
);
```

```hikari rust
let columns = vec![
    TableColumn::new("name", "Package").sortable(true),
    TableColumn::new("downloads", "Downloads").sortable(true).align(ColumnAlign::Right),
    TableColumn::new("updated", "Updated"),
];
let rows = vec![
    TableRow::new(vec!["tairitsu-vdom", "1204", "2026-11-30"]),
    TableRow::new(vec!["hikari-components", "96", "2026-12-01"]),
    TableRow::new(vec!["hikari-palette", "311", "2026-11-14"]),
];

rsx! {
    div { style: "width:440px",
        // No sort active: the host's own order.
        Table { columns: columns.clone(), rows: rows.clone(), striped: true }
        // Same table, descending on "downloads" handed in as CONTROLLED state.
        Table {
            columns,
            rows,
            striped: true,
            sort_column: "downloads".to_string(),
            sort_direction: SortDirection::Descending,
        }
    }
}
```

`sort_column` + `sort_direction` del espejo son **controlados**, y el manejador de clic llama a `on_sort_change` con el siguiente `SortConfig` —el valor que el ciclo de tres estados *produciría* (`table_next_sort`)—, no un estado que el componente guarde. Debajo hay una divergencia documentada: las filas de Rust son cadenas, así que el comparador del espejo analiza ambas celdas como números primero y solo recurre al orden de texto. En el ejemplo de arriba eso hace que el orden descendente sea `1204, 311, 96` en el espejo, mientras la forma de Vue, cuyas celdas son números reales, ordena las mismas tres filas igual; las dos formas se separan solo cuando una columna contiene **cadenas** de aspecto numérico, donde Vue las compara como texto y el espejo como números.

## Cuerpos agrupados (secciones)

`sections` sustituye `rows` por una lista de grupos `{ key, label, rows }`, y el cuerpo pasa a ser **un `<tbody>` por sección**, cada uno encabezado por una fila de banda (`<th scope="rowgroup">`, `colspan` a través de todas las columnas). La cabecera de columnas se sigue dibujando una vez arriba. La ordenación corre *dentro* de cada sección y nunca reordena las secciones mismas; la selección abarca toda la tabla (la casilla de cabecera alcanza todas las secciones); el arrastre para reordenar está fijado a la propia sección de la fila pulsada. Una sección vacía conserva su banda (ese es el punto del modo), y cuando todas las secciones están vacías la fila final de «no data» sigue renderizándose bajo las bandas.

Las `key`s de sección deben ser únicas: son las claves de Vue de los cuerpos de sección y cómo el motor de arrastre resuelve una tira fijada.

`collapsibleSections` convierte cada banda en un control de despliegue (un `<button>` real con `aria-expanded` y un chevrón decorativo): una sección listada en `collapsedSections` (`v-model:collapsedSections`) o sembrada por `defaultCollapsedSections` conserva su banda pero oculta sus filas, mientras que el espacio de índices planos que usan la selección y `reorder` (incluidos los desplazamientos de sección) queda igual. `update:collapsedSections` lleva la lista completa siguiente de claves contraídas y `section-toggle` lleva `{ key, collapsed }`. `sectionCells` dibuja la banda como una celda por columna alineada bajo las cabeceras de columna en lugar de una sola celda de cabecera `colspan`: la primera columna de datos lleva el control de despliegue + la etiqueta, salvo que su propio slot `section-<key>` tome la celda; cada slot `section-<key>` recibe `{ section, index, col, collapsed, toggle }` — el asiento de un agregado por columna. El contenido de la etiqueta de banda lo reemplaza el slot `band-label` (carga `{ section, index, collapsed }`) dentro del control de despliegue; el slot `section` toma toda la banda en modo banda (carga `{ section, index, collapsed, toggle }`) o la primera celda de banda en modo `sectionCells` (su carga también lleva `col`; un slot `section-<key>` en esa columna gana cuando se dan ambos). Mientras una sección contraída oculte filas, el denominador de la píldora de progreso es el número de filas visibles. Mantén el contenido de `band-label` a nivel de frase — viaja dentro del botón de despliegue cuando la sección es plegable.

```hikari tsx
import { HkTable, type HkTableSection } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "480px" };

const columns = [
  { key: "name", title: "Target", sortable: true },
  { key: "latency", title: "Latency", align: "right" as const, width: "96px" },
];

const sections: HkTableSection[] = [
  {
    key: "healthy",
    label: "Reachable",
    rows: [
      { name: "edge-proxy", latency: 42 },
      { name: "search", latency: 87 },
    ],
  },
  {
    key: "unreachable",
    label: "Unreachable",
    rows: [],
  },
];

export default () => (
  <div style={frame}>
    <HkTable columns={columns} sections={sections} sortable bordered />
  </div>
);
```

```hikari rust
let columns = vec![
    TableColumn::new("name", "Target").sortable(true),
    TableColumn::new("latency", "Latency").align(ColumnAlign::Right).width("96px"),
];
// The mirror renders ONE body: the groups are the host's bands, expressed as
// plain rows inside the flat list (or as several tables).
let rows = vec![
    TableRow::new(vec!["edge-proxy", "42"]),
    TableRow::new(vec!["search", "87"]),
];

rsx! {
    div { style: "width:480px",
        Table { columns, rows, sortable: true, bordered: true }
    }
}
```

`sections` es solo de Vue. El espejo lo deja fuera, y la razón está registrada en la cabecera del código fuente: la renderización de bandas no se incluye en esta ola, y solo la tira *de puntero* fijada por sección habría necesitado estado de DOM por sección; la mitad de teclado ya emite índices planos. Una página de Rust que necesite bandas renderiza varias `Table`s (o marcado del host) en su lugar; el ejemplo plano de arriba es el espejo honesto de las filas, sin las dos bandas.

## Acciones de fila, agarraderas de arrastre y celdas copiables

`manageable` añade una columna final de 36px con un disparador ⋯ por fila (un `HkRowActions` en su modo disparador), y una pulsación emite `manage(row, opener)`: el elemento abridor está ahí para que el menú de un host pueda restaurar el foco al cerrar. La prop también toma una **puerta**: como función devuelve `true` (el disparador se renderiza), `false` (celda vacía: la convención de la plantilla: una fila sin acciones no obtiene ⋯, no un botón muerto) o `"disabled"` (el recurso sigue visible pero rechaza la pulsación, para filas de solo lectura).

`draggable` añade una columna inicial de agarradera cuyo asa es un `span[role="button"]`, deliberadamente no un `<button>`, porque una pulsación en un botón es una activación y el motor de reordenación tiene que leerla como un arrastre. La vía de teclado es de primera clase: el asa enfocada toma Flecha Arriba / Flecha Abajo y emite `reorder(from, to)` con **índices dentro de su `rows`** (la semántica `moveTo` de tag-input: la entrada toma el sitio del destino y todo lo intermedio se desplaza un puesto). La reordenación es **inerte mientras hay una ordenación de columna activa**: las asas se renderizan atenuadas, rechazan pulsaciones y sueltan su gemelo de teclado, porque dos índices no pueden describir un movimiento dentro de una disposición derivada; el tercer clic en la cabecera ordenada (de vuelta a sin ordenar) es como un host recupera el arrastre.

`copyCells` (activo por defecto) es el contrato del 2026-10-18 de «las celdas no son prosa»: un clic en el texto plano de una celda lo copia por la vía de portapapeles con toast de la biblioteca, y la selección masiva arrastrando sobre la tabla está muerta (`data-copy-cells` delimita el estilo de no selección). Solo copia **hojas de texto** —un clic sobre un envoltorio de disposición alrededor de chips no hace nada en lugar de barrer el texto de cada descendiente— y los descendientes interactivos (botones, enlaces, inputs, `[data-no-copy]`) conservan sus propios clics.

El espejo lleva las marcas de columna (`copyable`, `align`, `width`, `sortable`, `singleLine`, `minWidth`) y los marcadores `data-copy-cell` / `title` fielmente, pero su interruptor `copy_cells` vale **`false` por defecto** porque no hay ningún tiempo de ejecución de portapapeles cableado en el lado de Rust en esta ola: `True` da al host el recurso de Vue (las celdas sin selección y la pista `title`), y el comportamiento real de copia es entonces del host. Los slots `cell-<key>` tampoco tienen contrapartida; solo se espejó el slot `empty`.

El disparador ⋯ del espejo es el `IconButton` espejado (fantasma, tamaño 28, `DotsHorizontal`) —el mismo botón que renderiza `HkRowActions`— y `on_manage` entrega al host la **clave** resuelta de la fila en lugar del objeto de fila más el abridor. El motor de arrastre de **puntero** (el clon fantasma elevado, el desplazamiento FLIP de los vecinos, la medición viva de la tira) no está espejado: se apoya en refs por instancia y medición de disposición que el framework no puede expresar aquí, así que la columna de agarradera de Rust es solo la mitad de teclado. La puerta de Vue —una *función* por fila— tampoco puede ser un campo de props, de ahí que el veredicto se mueva a la fila.

## Vacío y pie de tabla

El estado vacío es una fila que abarca todas las columnas (`colspan` = columnas + las columnas opcionales de selección / arrastre / acciones) y es la única fila que renderiza el cuerpo cuando no hay filas que mostrar: una tabla ordenada a nada o filtrada a nada sigue mostrando su cabecera. El slot `empty` anula el texto; `emptyText` vale `""` por defecto, y una cadena vacía recae en la cadena localizada «No data», así que el valor predeterminado nunca es una celda en blanco.

`caption` renderiza un `<caption>` solo para lectores de pantalla: el sitio correcto para el nombre de la tabla en un host que no tenga un encabezado cerca; no es un título visible.

```hikari tsx
import { HkTable } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "16px", width: "460px" };

const columns = [
  { key: "name", title: "Bucket" },
  { key: "region", title: "Region" },
];

export default () => (
  <div style={frame}>
    <HkTable columns={columns} rows={[]} bordered caption="Buckets in the tenant" />
    <HkTable columns={columns} rows={[]} bordered copyCells={false}>
      {{ empty: () => <p>No bucket yet — create one to start uploading.</p> }}
    </HkTable>
  </div>
);
```

```hikari rust
let columns = vec![
    TableColumn::new("name", "Bucket"),
    TableColumn::new("region", "Region"),
];

rsx! {
    div { style: "display:grid;gap:16px;width:460px",
        Table {
            columns: columns.clone(),
            bordered: true,
            caption: Some("Buckets in the tenant".to_string()),
        }
        Table {
            columns,
            bordered: true,
            empty: Some(rsx! { p { "No bucket yet — create one to start uploading." } }),
        }
    }
}
```

## Tamaños, densidad y el desplazamiento del host

`size` elige el paso de densidad (`sm` / `md` / `lg`, `md` por defecto) y es la única perilla métrica: escribe `hk-table-{size}` en la raíz `table.hk-table`, y la hoja posee la altura de fila, el relleno de celda y el paso de fuente de cada una. `bordered` dibuja las líneas de rejilla y la caja exterior, `striped` tiñe las filas alternas, y `hover` añade el lavado de fila: los tres son booleanos independientes, y el `HkTable.scss` incluido es la hoja que compilan ambas caras, así que una tabla de Vue y una de Rust con las mismas marcas se ven igual.

El desplazador horizontal pertenece al componente, no al host: la raíz es `div.hk-table-host` y el único elemento con `overflow-x: auto` es `div.hk-table-wrapper` dentro, y por eso una tabla ancha se desplaza en su propio borde en lugar de estirar la página. La paginación es un componente aparte. Ambos anclajes viven en el componente: `stickyHeader` mantiene la fila de encabezado arriba del ancestro desplazable, y el `sticky: "start" | "end"` de una columna la fija a un borde lógico (ver la sección de anclajes más abajo).

### Encabezado fijo y columnas ancladas (decisión del usuario 2026-12-19)

Los dos anclajes viven en el **componente** en lugar de que cada hoja de estilos del anfitrión los copie: `stickyHeader` mantiene la fila de encabezado en la parte superior del ancestro desplazable, y el `sticky: "start" | "end"` de una columna la fija a un borde **lógico** (`inset-inline-start` / `inset-inline-end`, así que un anfitrión RTL se refleja sin cambios en el llamador). Los anclajes consecutivos de un mismo borde **acumulan** su `width` (solo en `px`), de modo que un bloque de identidad de varias columnas se fija como un bloque; el borde `end` se dispone en orden inverso (la primera columna fijada queda en el borde derecho). La celda fijada es opaca y `border-box` — el coste asumido es que no muestra el tinte hover / cebra de su fila.

Ambos anclajes necesitan un contenedor de desplazamiento que aporte el ANFITRIÓN y que se desplace en **ambos** ejes (un `HkScrollContainer axis="both"`, un panel con `overflow: auto`): el wrapper propio del componente solo se desplaza en horizontal y su altura es la de la tabla, así que un `top: 0` nunca viaja ahí. Por eso una tabla con encabezado fijo cede el papel de desplazamiento del wrapper a ese ancestro (`overflow-x: visible` cuando `:has(> .hk-table-sticky-header)`), que pasa a ocuparse de ambos ejes; sin ese ancestro la opción es inerte y la tabla pierde también su propio desplazamiento horizontal. Da también a `sticky` un `width` en `px` al menos tan ancho como el contenido más ancho de la columna.

```hikari tsx
import { HkTable } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "16px", width: "420px" };
const columns = [
  { key: "name", title: "Column" },
  { key: "state", title: "State" },
];
const rows = [
  { name: "A value that is wider than the frame the host gave the table", state: "ok" },
  { name: "Short", state: "ok" },
];

export default () => (
  <div style={frame}>
    <HkTable columns={columns} rows={rows} size="sm" bordered />
    <HkTable columns={columns} rows={rows} size="md" striped hover total={2} />
  </div>
);
```

```hikari rust
let columns = vec![
    TableColumn::new("name", "Column"),
    TableColumn::new("state", "State"),
];
let rows = vec![
    TableRow::new(vec!["A value that is wider than the frame the host gave the table", "ok"]),
    TableRow::new(vec!["Short", "ok"]),
];

rsx! {
    div { style: "display:grid;gap:16px;width:420px",
        Table { columns: columns.clone(), rows: rows.clone(), size: TableSize::Small, bordered: true }
        Table { columns, rows, size: TableSize::Medium, striped: true, hover: true }
    }
}
```

Las dos tarjetas difieren solo en las marcas de densidad, y la primera celda larga es lo que hace visible el desplazamiento propio del envoltorio en ambas: el marco de 420px nunca se ensancha. El `total` de la segunda tabla es una integración solo de Vue: solo significa algo bajo un acople de progreso de desplazamiento envolvente (véase abajo).

### Filas expandidas (2026-12-19, decisión del usuario)

Algunas filas no pertenecen al modelo de columnas: la fila «no aplicable» de una tabla comparativa o una fila de resumen aeronáutico pliega todo un grupo de columnas en una sola etiqueta. Marque el objeto de fila con la constante exportada `HkTableRowSpanField` (valor `true`) para convertirla en **fila expandida**: renderiza **todas las columnas `sticky: "start"`** (el bloque de identidad congelado sigue alineado y fijado, celdas vacías incluidas) y pliega el resto en UNA celda `colspan` alimentada por el slot `span-row` (carga útil `{ row, index }`).

Una fila expandida es **inerte**: no participa en selección, reordenamiento por arrastre ni capa de copia; con `selectable` / `draggable` / `manageable` activados sigue renderizando esas celdas iniciales **VACÍAS** para mantener la alineación de columnas sin prometer ninguna acción. El espejo Rust aún no incluye filas expandidas (delta solo-Vue junto a `sections`).

### Encabezados de columna personalizados (2026-12-20, decisión del usuario)

A veces un consumidor que compone necesita una celda de encabezado que la tabla no sabe dibujar: un icono de tipo de campo, un menú por columna, una marca de obligatorio. El slot `header-<key>` toma solo la **etiqueta**: todo lo demás (el `<th>`, sus clases, el recuadro fijo, la capacidad de orden) sigue siendo de la tabla, así que la columna se mantiene fijada y ordenable mientras el consumidor dibuja lo que necesita.

Su carga útil es `{ col, colIndex, canSort, sortKey, sortDirection, toggleSort }`; `toggleSort()` ejecuta el orden de la tabla y es inerte cuando `canSort` es falso. `sortKey` / `sortDirection` son el estado de orden **de la tabla**, así que un indicador por columna compara `sortKey` con `col.key` y solo entonces lee `sortDirection`. `colIndex` cuenta **columnas**, no celdas del DOM: las columnas utilitarias (selección, arrastre, acciones de fila) pueden preceder a las de datos.

Pulsar un control **dentro** del slot pertenece a ese control: no asciende también como orden (la misma regla que la capa de copia aplica al contenido de las celdas). El contenido que no es control y quiere su propio clic se marca `data-no-copy` y tampoco lo absorbe el orden.

El slot sustituye la envoltura en línea de la etiqueta: una raíz de nivel bloque puede empujar el chevrón de orden de la tabla a una segunda línea, y el texto del slot hereda el uppercase / nowrap / `user-select: none` del encabezado. Un encabezado solo de icono debe definir `Column.headerLabel`: el slot quita el único nombre textual del `<th>`, y `aria-label` pasa a llevar el nombre accesible (también gana sobre el texto visible del slot cuando están ambos).

<!-- api:start -->
## API

### Vue

**Propiedades**

| Nombre | Tipo | Predeterminado | Obligatorio |
| --- | --- | --- | --- |
| `columns` | `Array as PropType<Column[]>` | — | ✓ |
| `rows` | `Array as PropType<readonly HkTableRow[]>` | `() => []` | — |
| `sections` | `Array as PropType<HkTableSection[]>` | `undefined` | — |
| `collapsibleSections` | `Boolean` | `false` | — |
| `collapsedSections` | `Array as PropType<readonly string[]>` | `undefined` | — |
| `defaultCollapsedSections` | `Array as PropType<readonly string[]>` | `undefined` | — |
| `sectionCells` | `Boolean` | `false` | — |
| `headerless` | `Boolean` | `false` | — |
| `rowKey` | `String` | `undefined` | — |
| `caption` | `String` | `undefined` | — |
| `size` | <code>String as PropType&lt;"sm" &#124; "md" &#124; "lg"&gt;</code> | `"md"` | — |
| `bordered` | `Boolean` | `false` | — |
| `striped` | `Boolean` | `false` | — |
| `hover` | `Boolean` | `false` | — |
| `sortable` | `Boolean` | `false` | — |
| `selectable` | `Boolean` | `false` | — |
| `draggable` | `Boolean` | `false` | — |
| `copyCells` | `Boolean` | `true` | — |
| `cellState` | <code>Function as PropType&lt;(rowIndex: number, colIndex: number) =&gt; { class?: string[]; data?: Record&lt;string, string&gt;; col?: number } &#124; null&gt;</code> | `undefined` | — |
| `manageable` | `[Boolean, Function] as PropType<HkRowManageGate>` | `false` | — |
| `emptyText` | `String` | `""` | — |
| `total` | `Number` | `undefined` | — |
| `stickyHeader` | `Boolean` | `false` | — |

**Eventos**

| Evento | Argumento |
| --- | --- |
| `update:selectedRows` | `Record<string, unknown>[]` |
| `reorder` | `number, number` |
| `manage` | `Record<string, unknown>, HTMLElement` |
| `update:collapsedSections` | `string[]` |
| `section-toggle` | `{ key: string; collapsed: boolean }` |

### Rust

**Propiedades** — `Table`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `columns` | `Vec<TableColumn>` | `[]` | Column definitions (Vue: required `columns`). |
| `rows` | `Vec<TableRow>` | `[]` | Row data (Vue: `rows` defaults to `[]` and is unused when `sections` is set; this mirror has no sections — see the header delta). |
| `caption` | `Option<String>` | `None` | Accessible caption, rendered as `caption.hk-table-sr-only`. |
| `size` | `TableSize` | `TableSize::Medium` | Size step (`hk-table-{size}`). |
| `bordered` | `bool` | `false` | — |
| `striped` | `bool` | `false` | — |
| `hover` | `bool` | `false` | Vue's `hover` (the legacy prop was named `hoverable`). |
| `sortable` | `bool` | `false` | Every column is click-to-sort (a column's own `sortable` also arms it). |
| `selectable` | `bool` | `false` | Render the leading checkbox column. |
| `draggable` | `bool` | `false` | Render the leading drag grip column (keyboard reorder only — see the header delta). |
| `copy_cells` | `bool` | `false` | Vue's copy layer switch; FALSE here because no clipboard runtime is wired (see the header delta). |
| `sticky_header` | `bool` | `false` | Pin the header row to the top of the scrolling container the HOST supplies (Vue: `stickyHeader`; 2026-12-19 user ruling — sticky belongs UPSTREAM). |
| `headerless` | `bool` | `false` | Suppress the column-header row entirely (Vue: `headerless`; 2026-12-24 chest key:value meta tables): the table renders as a plain label/value list. |
| `manageable` | `bool` | `false` | Render the trailing row-actions column (the per-row verdict rides `TableRow::manage`). |
| `empty_text` | `String` | `""` | Empty-state text; `""` falls back to `hikari::table.noData` ("No data"), exactly Vue's <code>emptyText &#124;&#124; t(…)</code>. |
| `empty` | `Option<Element>` | `None` | The empty SLOT: wins over `empty_text` (Vue: `slots.empty`). |
| `sort_column` | `String` | `""` | Controlled sort key (Vue: local `sortKey`); `""` is "unsorted". |
| `sort_direction` | `SortDirection` | `SortDirection::None` | Controlled sort direction (Vue: local `sortDirection`). |
| `selected_keys` | `Vec<String>` | `[]` | Controlled selected row keys (Vue: local `selectedRowKeys`). |
| `on_sort_change` | `Option<EventHandler<SortConfig>>` | `None` | Fires with the next sort state; the host owns `sort_column` / `sort_direction`. |
| `on_selected_change` | `Option<EventHandler<Vec<String>>>` | `None` | Fires with the next selected key set (Vue: `update:selectedRows`). |
| `on_reorder` | `Option<EventHandler<TableReorder>>` | `None` | Fires with Vue's `reorder(from, to)` payload. |
| `on_manage` | `Option<EventHandler<String>>` | `None` | Fires with the resolved row key when a ⋯ trigger is pressed (Vue: `manage(row, opener)`). |
| `class` | `String` | `""` | Appended to `div.hk-table-host` (Vue merges a consumer class onto the component root). |

<!-- api:end -->

Tres cosas que las tablas generadas de arriba no pueden mostrar, porque no son declaraciones de props:

- **Slots.** `cell-<key>`, `header-<key>` (carga útil `{ col, colIndex, canSort, sortKey, sortDirection, toggleSort }`), `span-row` (carga `{ row, index }`), `section` (carga `{ section, index, collapsed, toggle }`) y `empty` son los slots de Vue de este componente: pásalos como el objeto de hijos (`{{ "cell-state": … , empty: () => … }}`), nunca como props; ninguno aparece en la tabla de props. Un slot `footer-<key>` renderiza la celda de pie de esa columna (carga útil `{ col, colIndex }`): con cualquier slot de pie presente, la tabla renderiza una fila `<tfoot>` (las demás celdas vacías). Un slot `band-label` (carga `{ section, index, collapsed }`) nombra la etiqueta del despliegue; un slot `section-<key>` (carga `{ section, index, col, collapsed, toggle }`, `<key>` = la clave de COLUMNA) rellena una celda de banda en modo `sectionCells`.
- **Campos de columna.** La interfaz `Column` (`key`, `title`, `headerLabel`, `width`, `sortable`, `align`, `copyable`, `singleLine`, `minWidth`) es el tipo de elemento de `columns`; la tabla lista la prop, no la forma de su elemento: esa forma es la sección «Columnas y filas» de arriba.
- **Ninguna prop `selectedRows`.** El componente solo declara `update:selectedRows` en `emits`, así que el enlace soportado es `v-model:selectedRows`; un par literal `selectedRows` / `onUpdate:selectedRows` falla la comprobación de tipos con `TS2322` (probado contra el ejemplo propio de esta página).

## Accesibilidad

- La tabla es un `<table>` real con `<thead>` / `<tbody>`, así que las cabeceras de columna se anuncian por columna. `caption` pasa a ser un `<caption>` (estilo solo para lectores de pantalla) y es el nombre previsto para una tabla cuya página de host no tiene encabezado propio.
- Una cabecera ordenable es un `<th>` pulsable sin `aria-sort` en ninguna de las dos formas: la dirección actual la lleva el glifo (`ChevronUp`, girado al descender) y la clase `hk-table-header-sorted`. Nada del cambio se anuncia —la cabecera no es un botón y no tiene estado pulsado—, así que una tabla ordenada en el servidor debería informar de su orden en texto (una línea de pie, una fila de estado) en lugar de fiarse del cheurón.
- Las casillas de selección son inputs nativos dentro de `<label>`s, así que la casilla de cabecera y las de fila se alcanzan y alternan como cualquier otra casilla. El espejo añade `aria-checked="mixed"` para el estado parcial; la casilla de cabecera de Vue es binaria, así que una selección parcial se lee allí como sin marcar.
- Una columna solo de glifos toma su nombre accesible de `headerLabel` (solo Vue: el `TableColumn` del espejo no tiene tal campo, así que un título en blanco es allí una cabecera genuinamente sin nombre). La cabecera de la columna ⋯ es un span `sr-only` «Row actions» en ambos lados, y la cabecera de la columna de arrastre es `aria-hidden`.
- La agarradera de arrastre es enfocable (`tabindex="0"`, `role="button"`), se llama «Reorder …» a partir de la primera celda de la fila, y anuncia `aria-keyshortcuts="ArrowUp ArrowDown"`. Mientras hay una ordenación activa está `aria-disabled` y rechaza tanto el puntero como las teclas, así que el estado inerte se anuncia en lugar de quedarse en silencio.
- El clic para copiar es una mejora en ambas caras, y necesita la marca que lo activa: Vue activa `copyCells` por defecto y marca una celda copiable con un cursor `pointer` más una pista `title` localizada; el `copy_cells` del espejo vale **off** por defecto (no hay tiempo de ejecución de portapapeles cableado), así que una tabla de Rust no copia nada hasta que el host lo defina, y entonces `data-copy-cells`, el marcador de celda y la pista `title` aparecen todos con el mismo predicado que usa Vue. Los descendientes interactivos conservan su propia activación en ambas caras, así que un botón dentro de una celda copiable sigue siendo un botón.
- El envoltorio es una caja `overflow-x: auto`: no es una región de desplazamiento enfocable propia, así que el desplazamiento por teclado llega a ella a través de una celda enfocada en lugar de como una parada de Tab. La barra de superposición de la forma de Vue es cromo de arrastre de puntero encima de eso.

## Componentes relacionados

- [HkEditableTable](./editable-table.md) — este componente más editores, una columna de quitar y líneas de validación.
- [HkCardList](./card-list.md) — los mismos registros como filas de lista en lugar de columnas, con chips de icono y un carril final.
- [HkScrollProgressDock](./scroll-progress-dock.md) — la píldora de ventana con la que esta tabla se registra, y su denominador `total`.
- [HkFilterBar](./filter-bar.md) — la fila de chips que estrecha una plantilla antes de que llegue a la tabla.
- [HkRowActions](./row-actions.md) — el disparador ⋯ que renderiza la columna de acciones, en sus modos de disparador y menú.
