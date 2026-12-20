---
title: Tabla de datos
icon: table
component:
  layer: layer2
  group: tables-lists
  order: 35
  vue: HkDataTable
---

# Tabla de datos

`HkDataTable` es la rejilla de campos tipados — la forma Feishu/Airtable — **compuesta sobre** [HkTable](./table.md) en vez de bifurcarla. Las columnas provienen de un modelo de campos (`HkDataField`: texto, número, selección, selección múltiple, fecha, booleano, estado, fórmula, relación), las filas son registros con un id estable y las celdas se direccionan por clave de campo. La rejilla (ritmo de encabezado, bandas de sección, registro de desplazamiento, accesibilidad) permanece en HkTable; este componente añade el encabezado de campo (slot `header-<key>`), el render tipado de celdas (slot `cell-<key>`), el orden, la edición y las costuras de fórmula/relación.

Es **solo Vue** — no hay gemelo en Rust, así que esta página no lleva fences `hikari rust`. La capa de datos es un conjunto de funciones puras en `HkDataTable.ops.ts`. El componente conecta los helpers de orden, filtro, búsqueda, coerción y proyección de fórmula; los helpers de CSV, agrupación, paginación, resumen y virtualización están para un anfitrión que los necesite y no son alcanzables desde la propia UI del componente.

## Campos tipados

- `text` / `date` / `select` / `status` / `multi-select` se muestran como texto; el editor es una entrada de texto (la selección múltiple se parte por comas, select/status se recortan).
- `number` muestra el número y se edita con una entrada numérica; una entrada ilegible conserva la cadena cruda en vez de volverse silenciosamente 0.
- `boolean` muestra una marca cuando es verdadero y se edita con un valor verdadero/falso coercionado.
- `formula` muestra el valor calculado y nunca es editable.
- `relation` se muestra mediante el hook del anfitrión o los ids objetivo crudos ; bajo `editable` se edita como texto plano (ids objetivo separados por comas) — un anfitrión que quiera un selector aporta su propio slot `cell-<key>`.

## Orden, búsqueda y filtros

Cada celda de encabezado lleva un control de orden que cicla ascendente → descendente → apagado y emite `sort-change`. `search` es una coincidencia de subcadena entre celdas; `filters` asigna claves de campo a valores esperados (exacto para select / status / boolean, subcadena sin distinguir mayúsculas en el resto). Ambos son props — el componente no posee una barra de herramientas.

## Fórmulas

Un campo `formula` lleva el texto de la expresión evaluada por el motor hikari-wasm-formula mediante `useFormula`. Los registros se procesan por lotes con `evalFormulaBatch`, proyectados al dominio de valores del motor por `toFormulaCells` (los arreglos se unen con comas, los objetos se leen como vacío). Un error del motor pinta la celda de color de advertencia y pone `code` / `detail` en su title.

## Relaciones

Una celda de relación solo almacena el/los id(s) del registro objetivo. El componente nunca resuelve otra tabla: pasa `relationDisplay(field, value)` y el anfitrión hace su propia búsqueda; sin él, los ids crudos se unen con comas.

## Edición

Totalmente **controlado**: doble clic en una celda (o enfóquela y pulse Intro / F2), Intro o blur confirma, Escape cancela. El editor toma el foco en cuanto se abre. Intro y Escape los consume el editor, así que un formulario anfitrión alrededor de la tabla no se envía y un diálogo envolvente no se cierra. El componente emite `update:records` (un arreglo nuevo) y `cell-change` y nunca muta el arreglo del anfitrión — un anfitrión que ignore `update:records` conserva el valor anterior. Las copias son superficiales: el registro modificado y sus `cells` son objetos nuevos, los demás conservan su referencia y los arreglos anidados se comparten.

## Slots y carga útil

Un slot `header-<key>` del consumidor sustituye el control de orden por defecto y recibe `{ col, field, sortKey, sortDirection, toggleSort }` — el estado de orden **vivo de ESTA tabla** (el orden propio de HkTable nunca se activa aquí). Un slot `cell-<key>` recibe el `{ row, value, index }` de HkTable, donde `row` son las celdas del registro más una clave interna `__id` (la identidad de la fila); un campo llamado literalmente `__id` queda reservado y se sobrescribe. Los ids de registro deben ser únicos y no vacíos — son las claves de fila.

## Accesibilidad

El nombre del control de orden está localizado y refleja su estado (orden ascendente / descendente). Una celda booleana verdadera es un icono con texto oculto; una celda editable es enfocable y abre el editor desde el teclado; el editor tiene nombre. Un error de fórmula se muestra como glifo de advertencia con `code: detail` en el título de la celda (solo al pasar el puntero).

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

**Eventos**

| Evento | Argumento |
| --- | --- |
| `update:records` | `HkDataRecord[]` |
| `cell-change` | `{ record: HkDataRecord; field: HkDataField; value: unknown }` |
| `sort-change` | <code>{ field: string &#124; null; direction: "asc" &#124; "desc" }</code> |

<!-- api:end -->
