---
title: Tabla de datos
icon: table
component:
  layer: layer2
  group: tables-lists
  order: 35
  vue: HkDataTable
  rust: DataTable
---

# Tabla de datos

`HkDataTable` es la rejilla de campos tipados — la forma Feishu/Airtable — **compuesta sobre** [HkTable](./table.md) en vez de bifurcarla. Las columnas provienen de un modelo de campos (`HkDataField`: texto, número, selección, selección múltiple, fecha, booleano, estado, fórmula, relación), las filas son registros con un id estable y las celdas se direccionan por clave de campo. La rejilla (ritmo de encabezado, bandas de sección, registro de desplazamiento, accesibilidad) permanece en HkTable; este componente añade el encabezado de campo (slot `header-<key>`), el render tipado de celdas (slot `cell-<key>`), el orden, la edición y las costuras de fórmula/relación.

El lado Rust es un **espejo de solo lectura** compuesto sobre el `Table` de Rust: renderiza los registros tipados con los mismos encabezados de glifo de tipo, en el orden en que el anfitrión los entrega. Nunca evalúa fórmulas (una celda de fórmula muestra el valor que el anfitrión ya calculó) y no lleva edición, orden, búsqueda ni filtros — eso vive en el componente Vue. La capa de datos es un conjunto de funciones puras en `HkDataTable.ops.ts`. El componente Vue conecta los helpers de orden, filtro, búsqueda, coerción y proyección de fórmula, y además la agrupación (`groupBy`), la paginación (`pageSize` / `page`), los resúmenes por columna (`summaries`) y una ventana virtual de altura de fila fija (`virtual`). Solo los helpers de CSV quedan en el anfitrión: no hay barra de herramientas de importar/exportar.

## Primeros pasos
Una tabla necesita un modelo de campos y una lista de registros. La edición es controlada: el anfitrión posee `records` y aplica `update:records` (si lo ignora, la celda conserva su valor anterior).

```hikari tsx
import { HkDataTable, type HkDataField, type HkDataRecord } from "@celestia-island/hikari";
import { ref } from "vue";

const fields: HkDataField[] = [
  { key: "name", label: "Name", type: "text" },
  { key: "size", label: "Size", type: "number" },
  { key: "ok", label: "OK", type: "boolean" },
  { key: "total", label: "Total", type: "formula", formula: "{{size}} * 2" },
];

const records = ref<HkDataRecord[]>([
  { id: "r1", cells: { name: "Ada", size: 2, ok: true } },
  { id: "r2", cells: { name: "Grace", size: 5, ok: false } },
]);

export default {
  setup() {
    return () => (
      <HkDataTable
        fields={fields}
        records={records.value}
        editable
        onUpdate:records={(next: HkDataRecord[]) => (records.value = next)}
      />
    );
  },
};
```

## Campos tipados

Las tres secciones siguientes describen el componente **Vue**. El espejo Rust renderiza las mismas celdas pero no lleva comportamiento de edición, orden, búsqueda ni filtro — ver [El espejo Rust](#el-espejo-rust) para su límite.

- `text` / `date` / `select` / `status` / `multi-select` se muestran como texto; el editor es una entrada de texto (la selección múltiple se parte por comas, select/status se recortan).
- `number` muestra el número y se edita con una entrada numérica; una entrada ilegible conserva la cadena cruda en vez de volverse silenciosamente 0.
- `boolean` muestra una marca cuando es verdadero y se edita con un valor verdadero/falso coercionado.
- `formula` muestra el valor calculado y nunca es editable.
- `relation` se muestra mediante el hook del anfitrión o los ids objetivo crudos ; bajo `editable` se edita como texto plano (ids objetivo separados por comas) — un anfitrión que quiera un selector aporta su propio slot `cell-<key>`.

Un campo también puede llevar `width` (cualquier longitud CSS) y `align` (`"left" | "center" | "right"`). Ambos pasan directamente al modelo de columnas de la tabla, así que una columna numérica puede ser estrecha y alinearse a la derecha sin hoja de estilos del consumidor; un `width` omitido deja que la columna se ajuste a su contenido.

## Orden, búsqueda y filtros

Cada celda de encabezado lleva un control de orden que cicla ascendente → descendente → apagado y emite `sort-change` (que informa la columna primaria de la pila). Sin ninguna de las dos props de orden, la tabla sigue siendo de una columna: una columna nueva SUSTITUYE a la activa.

`defaultSort` siembra una pila de prioridad no controlada de `{ field, direction }` (`index 0` = primaria) y cambia la tabla a orden por varias columnas; `multiSort` es la forma controlada (`v-model:multiSort`), así que el anfitrión posee el arreglo y recibe `update:multiSort`. Toda la pila ordena lexicográficamente: cada encabezado mantiene su propio ascendente → descendente → apagado sin borrar las demás columnas, y `sorts-change` informa la pila completa tras cada cambio. `search` es una coincidencia de subcadena entre celdas; `filters` asigna claves de campo a valores esperados (exacto para select / status / boolean, subcadena sin distinguir mayúsculas en el resto). Todos son props — el componente no posee una barra de herramientas.

## Agrupación, páginas y tablas grandes

`groupBy` coloca las filas bajo bandas nombradas por ese campo (agrupadas por el valor MOSTRADO: el resultado de una fórmula, el texto de una relación, el mismo valor que leen la búsqueda, los filtros y el orden; la etiqueta de la banda es ese valor, en orden de primera aparición). `pageSize` con `page` (`v-model:page`) renderiza un paginador bajo la rejilla; el anfitrión posee la página y recibe `update:page`. `virtual` toma `{ height, rowHeight, overscan }`: una altura positiva convierte la tabla en su propia zona de desplazamiento de altura fija, y solo se renderiza la porción visible entre espaciadores. `groupBy` apaga solo esa VENTANA, no la zona de desplazamiento: una tabla agrupada conserva la misma ventana de altura fija y renderiza todas las filas agrupadas, porque una banda de sección debe permanecer unida a sus filas. `scrollDock` monta [HkScrollProgressDock](./scroll-progress-dock.md) sobre esa ventana (su píldora cuenta las filas cargadas — o solo las filas visibles mientras una sección contraída oculta filas) y le deja tomar el subárbol de la tabla incluso bajo un acople del armazón de documento. `summaries` asigna un modo a los campos numéricos y renderiza una fila de pie sobre todas las filas que dejan pasar la búsqueda y los filtros (todas las páginas); un slot `footer-<key>` sustituye una celda. `collapsibleSections`, `collapsedSections` (`v-model:collapsedSections`), `defaultCollapsedSections` y `sectionCells` se transmiten a HkTable, igual que los slots `section` / `band-label` / `section-<key>`; `update:collapsedSections` y `section-toggle` se reemiten.

```hikari tsx
import { HkDataTable, type HkDataField, type HkDataRecord } from "@celestia-island/hikari";
import { ref } from "vue";

const fields: HkDataField[] = [
  { key: "team", label: "Team", type: "text" },
  { key: "name", label: "Name", type: "text" },
  { key: "size", label: "Size", type: "number" },
];

const records = ref<HkDataRecord[]>([
  { id: "r1", cells: { team: "A", name: "Ada", size: 2 } },
  { id: "r2", cells: { team: "B", name: "Grace", size: 5 } },
  { id: "r3", cells: { team: "A", name: "Linus", size: 3 } },
]);
const page = ref(1);

export default {
  setup() {
    return () => (
      <HkDataTable
        fields={fields}
        records={records.value}
        pageSize={20}
        page={page.value}
        onUpdate:page={(next: number) => (page.value = next)}
        virtual={{ height: 320, rowHeight: 36 }}
        summaries={{ size: "sum" }}
      />
    );
  },
};
```

`visible-range` (`{ r1, r2 }`, filas globales) se emite cuando una ventana virtual muestra una NUEVA banda de filas; un desplazamiento que se queda en la misma banda no emite nada, ni tampoco una ventana vacía. Es independiente de `rangeSelect`: sirve a un anfitrión que carga una hoja grande bajo demanda y precarga la banda nombrada.

## Fórmulas

Un campo `formula` lleva el texto de la expresión evaluada por el motor hikari-wasm-formula mediante `useFormula`. Los registros se procesan por lotes con `evalFormulaBatch`, proyectados al dominio de valores del motor por `toFormulaCells` (los arreglos se unen con comas, los objetos se leen como vacío). Un error del motor pinta la celda de color de advertencia y pone `code` / `detail` en su title.

## El espejo Rust

Un `DataTable` Rust de solo lectura compone el `Table` Rust: registros tipados, los mismos encabezados de glifo de tipo, en el orden dado. Una celda de fórmula muestra el valor que el anfitrión ya calculó; una celda de relación une sus ids (o una raya cuando no tiene miembros); un booleano dice la palabra localizada. No hay edición, orden, búsqueda ni filtro en este lado — ordena los registros antes de entregarlos.

```hikari rust
let fields = vec![
    DataTableField::new("name", DataTableFieldType::Text).label("Name"),
    DataTableField::new("size", DataTableFieldType::Number).label("Size"),
    DataTableField::new("rel", DataTableFieldType::Relation).label("Rel"),
];
let records = vec![
    DataTableRecord::new("r1")
        .cell("name", DataCellValue::Text("Ada".into()))
        .cell("size", DataCellValue::Number(36.0)),
    DataTableRecord::new("r2")
        .cell("name", DataCellValue::Text("Grace".into()))
        .cell("rel", DataCellValue::List(vec!["t1".into(), "t2".into()])),
];
rsx! {
    DataTable {
        fields: fields,
        records: records,
        caption: None,
        size: TableSize::Medium,
        bordered: false,
        striped: false,
        hover: false,
        sticky_header: false,
        empty_text: String::new(),
        copy_cells: false,
        class: String::new(),
    }
}
```

## Relaciones

Una celda de relación solo almacena el/los id(s) del registro objetivo. El componente nunca resuelve otra tabla: pasa `relationDisplay(field, value)` y el anfitrión hace su propia búsqueda; sin él, los ids crudos se unen con comas.

## Edición

Totalmente **controlado**: doble clic en una celda (o enfóquela y pulse Intro / F2), Intro o blur confirma, Escape cancela. El editor toma el foco en cuanto se abre. Intro y Escape los consume el editor, así que un formulario anfitrión alrededor de la tabla no se envía y un diálogo envolvente no se cierra. El componente emite `update:records` (un arreglo nuevo) y `cell-change` y nunca muta el arreglo del anfitrión — un anfitrión que ignore `update:records` conserva el valor anterior. Las copias son superficiales: el registro modificado y sus `cells` son objetos nuevos, los demás conservan su referencia y los arreglos anidados se comparten.

## Selección por rango

`rangeSelect` convierte la rejilla en un selector de rango para que un anfitrión devuelva la selección a sus propias coordenadas (una nota de tabla sobre `Sheet1!B2:D5`, por ejemplo). Pase `{ mode }` donde `mode` es `cells`, `rows`, `cols` o `any`; la selección se informa mediante `v-model:range` como un `HkDataRange` — `{ r1, c1, r2, c2, kind }`, inclusivo y normalizado, en el **espacio de índices mostrado**: filas de todas las páginas en el orden ordenado y filtrado, columnas en el orden de `fields`. Una pulsación en una celda ancla un rectángulo que un arrastre extiende — un arrastre que sale de la tabla se reanuda cuando el puntero vuelve, y soltar en cualquier parte termina el gesto; Mayús+pulsación en una cabecera elige columnas enteras (una pulsación simple ordena, una elección de columna nunca ordena); una pulsación en la franja de cabecera de fila — presente cuando se pueden elegir filas — elige filas enteras. Mayús+pulsación en una celda extiende desde el ancla. La celda ancla recibe el foco: las flechas la mueven, Mayús+flechas extienden el rectángulo, Escape limpia; filas y columnas se eligen con el puntero. El doble clic de una celda editable conserva su sentido. Un anfitrión que ordena o filtra por sí mismo limpia la selección. En una tabla paginada o con ventana, un desplazamiento por teclado más allá de las filas renderizadas cambia de página (`update:page` — el anfitrión lo aplica) o desplaza la ventana antes de que el ancla reciba el foco; un anfitrión que ignora `update:page` mantiene la selección pero deja el ancla sin renderizar.

## Slots y carga útil

Un slot `header-<key>` del consumidor sustituye el control de orden por defecto y recibe `{ col, colIndex, canSort, field, sortKey, sortDirection, sortIndex, sorts, toggleSort }` — el estado de orden **vivo de ESTA tabla** (el orden propio de HkTable nunca se activa aquí): `sortKey`/`sortDirection` hablan de esa columna, mientras que `sorts` es la pila de prioridad completa y `sortIndex` su posición desde 0 (-1 cuando la columna está inactiva). Un slot `cell-<key>` recibe el `{ row, value, index }` de HkTable, donde `row` son las celdas del registro más una clave interna `__id` (la identidad de la fila); un campo llamado literalmente `__id` queda reservado y se sobrescribe. Los ids de registro deben ser únicos y no vacíos — son las claves de fila. `colIndex` es el índice dentro de `fields`. Un slot `footer-<key>` del consumidor sustituye una celda de resumen (carga útil `{ col, colIndex }`) y — igual que en HkTable — se renderiza una fila de pie en cuanto existe CUALQUIER slot de pie, con o sin `summaries`.

## Accesibilidad

El nombre del control de orden está localizado y refleja su estado (orden ascendente / descendente); cuando ordenan varias columnas, cada encabezado activo nombra su propia dirección y el glifo de rango de prioridad es decorativo. Una celda booleana verdadera es un icono con texto oculto; una celda editable es enfocable y abre el editor desde el teclado; el editor tiene nombre. Un error de fórmula se muestra como glifo de advertencia con `code: detail` en el título de la celda (solo al pasar el puntero).

<!-- api:start -->
## API

### Vue

**Propiedades**

| Nombre | Tipo | Predeterminado | Obligatorio |
| --- | --- | --- | --- |
| `fields` | `Array as PropType<HkDataField[]>` | — | ✓ |
| `records` | `Array as PropType<readonly HkDataRecord[]>` | `() => []` | — |
| `size` | <code>String as PropType&lt;"sm" &#124; "md" &#124; "lg"&gt;</code> | `"md"` | — |
| `bordered` | `Boolean` | `false` | — |
| `striped` | `Boolean` | `false` | — |
| `hover` | `Boolean` | `false` | — |
| `stickyHeader` | `Boolean` | `false` | — |
| `editable` | `Boolean` | `false` | — |
| `search` | `String` | `""` | — |
| `filters` | `Object as PropType<HkDataFilter>` | `() => ({})` | — |
| `emptyText` | `String` | `undefined` | — |
| `relationDisplay` | `Function as PropType<(field: HkDataField, value: unknown) => string>` | `undefined` | — |
| `caption` | `String` | `undefined` | — |
| `copyCells` | `Boolean` | `false` | — |
| `groupBy` | <code>String as PropType&lt;string &#124; null&gt;</code> | `null` | — |
| `collapsibleSections` | `Boolean` | `false` | — |
| `collapsedSections` | `Array as PropType<readonly string[]>` | `undefined` | — |
| `defaultCollapsedSections` | `Array as PropType<readonly string[]>` | `undefined` | — |
| `sectionCells` | `Boolean` | `false` | — |
| `pageSize` | `Number` | `0` | — |
| `page` | `Number` | `1` | — |
| `virtual` | `Object as PropType<{ height: number; rowHeight: number; overscan?: number }>` | `undefined` | — |
| `summaries` | `Object as PropType<Record<string, HkDataSummaryMode>>` | `undefined` | — |
| `multiSort` | `Array as PropType<HkDataSort[]>` | `undefined` | — |
| `defaultSort` | `Array as PropType<HkDataSort[]>` | `undefined` | — |
| `scrollDock` | `Boolean` | `false` | — |
| `rangeSelect` | <code>Object as PropType&lt;{ mode: "cells" &#124; "rows" &#124; "cols" &#124; "any" }&gt;</code> | `undefined` | — |
| `range` | <code>Object as PropType&lt;HkDataRange &#124; null&gt;</code> | `undefined` | — |

**Eventos**

| Evento | Argumento |
| --- | --- |
| `update:records` | `HkDataRecord[]` |
| `cell-change` | `{ record: HkDataRecord; field: HkDataField; value: unknown }` |
| `sort-change` | <code>{ field: string &#124; null; direction: "asc" &#124; "desc" }</code> |
| `update:multiSort` | `HkDataSort[]` |
| `sorts-change` | `HkDataSort[]` |
| `update:page` | `number` |
| `update:collapsedSections` | `string[]` |
| `section-toggle` | `{ key: string; collapsed: boolean }` |
| `update:range` | <code>HkDataRange &#124; null</code> |
| `visible-range` | `{ r1: number; r2: number }` |

### Rust

**Propiedades** — `DataTable`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `fields` | `Vec<DataTableField>` | `[]` | The typed field model; order is column order (Vue: required `fields`). |
| `records` | `Vec<DataTableRecord>` | `[]` | The records, rendered in the order given (Vue: `records`; a Vue host searches / filters / sorts BEFORE handing them over, and so must a Rust one — this mirror has no sort of its own). |
| `caption` | `Option<String>` | `None` | Accessible caption (Vue: `caption`). |
| `size` | `TableSize` | `TableSize::Medium` | Size step (`hk-table-{size}`). |
| `bordered` | `bool` | `false` | Draw cell borders (Vue: `bordered`). |
| `striped` | `bool` | `false` | Alternate row backgrounds (Vue: `striped`). |
| `hover` | `bool` | `false` | Highlight the row under the pointer (Vue: `hover`). |
| `sticky_header` | `bool` | `false` | Pin the header row to the top of the scrolling container the HOST supplies (Vue: `stickyHeader`; see `TableProps::sticky_header`). |
| `copy_cells` | `bool` | `false` | Vue's copy layer switch (Vue: `copyCells`, default `false` here and in Vue). |
| `empty_text` | `String` | `""` | Empty-state text; `""` falls back to the table's own "No data" (Vue: `emptyText`). |
| `class` | `String` | `""` | Appended to the table host (Vue merges a consumer class onto the root). |

<!-- api:end -->

## Límites conocidos
- Los helpers de CSV viven en la capa de datos, no en una barra de herramientas: el anfitrión conecta su propio import/export. El registro totalmente vacío de una tabla de una sola columna no puede ir y volver (es indistinguible de una línea vacía en el texto).
