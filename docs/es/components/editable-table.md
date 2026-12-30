---
title: Tabla editable
icon: table-properties
component:
  layer: layer2
  group: tables-lists
  order: 20
  vue: HkEditableTable
---

# Editable Table Tabla editable

`HkEditableTable` es el shell de edición en línea **compuesto sobre** [HkTable](./table.md): la rejilla, el ritmo de cabecera, el hover de fila, las bandas de sección, el registro de desplazamiento y toda decisión estructural / de accesibilidad se quedan en ese único componente, y este shell añade encima la capa editable: qué slot renderiza una celda, dónde va el recurso de quitar, una línea de validación por fila inválida, y la banda de añadir fila bajo la rejilla. Un cambio en las entrañas de `HkTable` llega por lo tanto gratis a las rejillas editables en lugar de bifurcarlas.

Es **solo de Vue**: no hay gemelo en Rust, así que esta página no tiene fences `hikari rust`; la familia de espejos no lleva una segunda implementación de la rejilla, y un host de Rust editable compone editores en sus propias celdas o usa [Table](./table.md) en solo lectura.

Está plenamente **controlado**: el shell nunca muta `rows` ni muta un objeto de fila. Emite intención (`add`, `remove(row, index)`) y el host la aplica a su propio array reactivo; la validación es una función pura que el shell llama en cada renderizado. Eso es lo que mantiene posibles las pilas de deshacer, los borradores de servidor y las guardas de cambios sin guardar, y es por lo que editar una celda es *tu* editor emitiendo a *tus* datos, con el shell aportando solo el sitio y el cableado de accesibilidad.

- Cuando las filas son de solo lectura y el trabajo es navegar o seleccionar en masa, use [HkTable](./table.md) directamente: también lleva las funciones que este shell deliberadamente no reexpone (ordenación, arrastre, selección).
- Cuando cada registro se lea mejor como fila de título / subtítulo / controles finales que como rejilla de columnas, use [HkCardList](./card-list.md).
- Los recursos de añadir / quitar de aquí son botones de icono desnudos; una acción de «crear» de nivel de página pertenece a un [HkButton](./button.md) en el cromo de la página.

## Importación

```tsx
import {
  HkEditableTable,
  type HkEditableColumn,
  type HkEditableCellSlotProps,
  type HkEditableRowErrorSlotProps,
} from "@celestia-island/hikari";
```

## Columnas, filas y el contrato de slots

La forma de columna es una copia recortada de la de `HkTable`: `key`, `title`, y opcionalmente `width`, `align` y `headerLabel` (el nombre solo para lectores de pantalla de una columna de glifos). Las marcas de ordenación, arrastre y selección no se reexponen: el shell no los reenvía.

Las celdas de la rejilla vienen de **pares de slots**, un par por clave de columna:

- `cell-<key>`: la **visualización** de esa columna. Omitido, el shell deja que `HkTable` renderice `row[key]` como texto.
- `edit-<key>`: el **editor**: cualquier elemento que posea el host (su propio input, su propio select, un `contenteditable` simple). Un editor gana sobre el slot de visualización **mientras la tabla está habilitada**; con `disabled` definido el shell recurre al slot de visualización, así que una sola marca `disabled` convierte toda la rejilla en una rejilla legible de solo lectura sin que el host reasigne ningún slot.
- `row-error`: una línea de mensaje para una fila inválida.

Ambos slots de celda reciben la misma carga, `{ row, value, index, error, errorId, disabled }`. `index` es la posición de **visualización** base 0 (el mismo índice que usa el shell para su propia búsqueda de fila), `error` es el mensaje de esa fila o `null`, y `errorId` es el id de la línea de error renderizada: `null` cuando la fila está limpia, así que un editor lo enlaza a `aria-describedby` solo cuando hay algo que leer.

`rowKey` es obligatorio: es la identidad de fila para las claves de la rejilla y para las líneas de error. Una fila cuyo campo `rowKey` falte recurre a su índice de visualización, exactamente como en `HkTable`.

Las celdas se dan como slots, y una función de slot recibe la columna como clave de su objeto, así que el nombre se escribe como clave entrecomillada: `v-slots={{ "edit-name": … }}`. Sin ningún `cell-<key>` ni `edit-<key>` para una columna, esa columna sigue siendo la celda de texto propia de `HkTable`.

```hikari tsx
import {
  HkEditableTable,
  HkInput,
  type HkEditableCellSlotProps,
  type HkEditableColumn,
} from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

interface Tier {
  id: string;
  name: string;
  price: string;
}

const frame: CSSProperties = { width: "560px" };

const columns: HkEditableColumn[] = [
  { key: "name", title: "Plan" },
  { key: "price", title: "Unit price", align: "right", width: "180px" },
];

const rows = ref<Tier[]>([
  { id: "t-1", name: "Standard", price: "49" },
  { id: "t-2", name: "", price: "12" },
]);

function update(id: string, key: "name" | "price", next: string) {
  rows.value = rows.value.map((row) => (row.id === id ? { ...row, [key]: next } : row));
}

const editor = (key: "name" | "price") =>
  ({ row, value, errorId, disabled }: HkEditableCellSlotProps) => (
    <HkInput
      modelValue={String(value ?? "")}
      disabled={disabled}
      aria-describedby={errorId ?? undefined}
      onUpdate:modelValue={(next: string) => update(String(row.id), key, next)}
    />
  );

const validate = (row: Record<string, unknown>) => {
  const name = String(row.name ?? "").trim();
  const price = String(row.price ?? "").trim();
  if (!name) return "A plan needs a name.";
  if (!price) return "The unit price is required.";
  return null;
};

export default () => (
  <div style={frame}>
    <HkEditableTable
      columns={columns}
      rows={rows.value}
      rowKey="id"
      validate={validate}
      canAdd
      canRemove={() => rows.value.length > 1}
      onAdd={() => {
        rows.value = [...rows.value, { id: `t-${rows.value.length + 1}`, name: "", price: "" }];
      }}
      onRemove={(row: Record<string, unknown>) => {
        rows.value = rows.value.filter((entry) => entry.id !== row.id);
      }}
      v-slots={{ "edit-name": editor("name"), "edit-price": editor("price") }}
    />
  </div>
);
```

Dos detalles que merece la pena leer de esa tarjeta: la segunda fila empieza con un nombre vacío, así que su línea de mensaje está bajo la rejilla **antes** de que nadie la toque: un campo obligatorio en una fila preexistente está inválido desde el primer pintado, y por eso la línea predeterminada nombra la fila («Row 2: …»). Y `canRemove` devuelve `false` cuando queda una sola fila, así que el botón de papelera de la última fila se renderiza deshabilitado en lugar de desaparecer.

## Líneas de validación y el interruptor de solo lectura

`validate(row, rows)` se llama **por fila en cada renderizado**, nunca se cachea entre cambios: un host que mute en su sitio un campo anidado (un `v-model` sobre `row.email`) sigue obteniendo mensajes nuevos, porque la identidad del array es la verdad. Un `null`, una cadena vacía o una devolución que no sea cadena cuenta como limpia; cualquier otra cosa es inválida.

El shell posee *dónde* van los mensajes y *qué ids llevan*, no su redacción. Cada fila inválida obtiene un `<li>` en una región viva cortés bajo la rejilla, con clave de la identidad de la fila y etiquetado con el id que se entrega a las celdas como `errorId`; el texto predeterminado es el localizado «Row N: message» (base 1, así que la primera fila es «Row 1»), y el slot `row-error` lo sustituye por el texto propio del host. El envoltorio del botón de quitar lleva también `data-row-invalid` para esa fila, así que una hoja de estilos puede teñir la celda final: la rejilla misma no pinta ninguna fila inválida.

`disabled` es un solo interruptor para toda la rejilla: cada slot de editor recurre a su slot de visualización, los botones de quitar y la banda de añadir quedan inertes, y la raíz lleva `data-disabled`. No hay nada que reasignar.

```hikari tsx
import {
  HkEditableTable,
  HkInput,
  type HkEditableCellSlotProps,
  type HkEditableColumn,
} from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "16px", width: "560px" };

const columns: HkEditableColumn[] = [
  { key: "key", title: "Environment variable" },
  { key: "value", title: "Value" },
];

const rows = [
  { id: "v-1", key: "DATABASE_URL", value: "" },
  { id: "v-2", key: "LOG_LEVEL", value: "debug" },
];

const validate = (row: Record<string, unknown>) =>
  String(row.value ?? "").trim() ? null : `${String(row.key)} has no value.`;

const readOnlyEditor = ({ value, errorId }: HkEditableCellSlotProps) => (
  <HkInput modelValue={String(value ?? "")} disabled aria-describedby={errorId ?? undefined} />
);

export default () => (
  <div style={frame}>
    <HkEditableTable
      columns={columns}
      rows={rows}
      rowKey="id"
      validate={validate}
      disabled
      canRemove={() => true}
      canAdd
      v-slots={{
        "edit-key": readOnlyEditor,
        "edit-value": readOnlyEditor,
        "row-error": ({ index, error }: { index: number; error: string }) => (
          <span>{`Line ${index + 1}: ${error}`}</span>
        ),
      }}
    />
  </div>
);
```

Esa rejilla está deshabilitada de punta a punta, y sigue mostrando todo lo que un lector necesita: los editores se renderizan en su estado deshabilitado, `DATABASE_URL` anuncia su propia línea de validación (reescrita por el slot `row-error`), y la banda de añadir y los botones de quitar están presentes pero inertes. Note la forma de las filas de aquí: `value` es la celda que un host editaría normalmente, así que mantenga un slot de visualización junto al editor: una rejilla sin `cell-value` recurre a `row[key]` como texto plano de HkTable en *cualquier* momento, y esa reserva pierde el formato que añadiera el slot de visualización.

## Añadir, quitar y la columna final

`canAdd` renderiza el verbo de añadido estándar bajo la rejilla — un botón icono más fantasma de 24 px (nombre accesible de addLabel); una pulsación emite `add` sin carga y el host añade su propio borrador de fila. `canRemove` es una **puerta por fila**: al aportarla siquiera se renderiza una columna final sintética (48px de ancho, alineada a la derecha, encabezada por una etiqueta «Row actions» solo para lectores de pantalla), y cada fila obtiene un botón de papelera fantasma salvo que la puerta devuelva `false` para ella. El botón de quitar está deshabilitado mientras toda la tabla está deshabilitada, detiene la propagación para que la capa de copia y los manejadores de fila de `HkTable` nunca vean la pulsación, y emite `remove(row, index)` con la fila para la que se renderizó: un host puede filtrar por identidad en lugar de fiarse del índice.

`addLabel`, `emptyText`, `caption` y las cadenas predeterminadas se localizan por la tabla de i18n de la biblioteca (`hikari::editableTable.*`); pasar `emptyText` es como una rejilla dice algo más específico que «No rows yet».

La tercera muestra muestra también el ciclo de vida propio del shell: una rejilla vacía conserva su cabecera, así que el estado vacío es una celda en lugar de una superficie en blanco.

```hikari tsx
import {
  HkEditableTable,
  HkInput,
  type HkEditableCellSlotProps,
  type HkEditableColumn,
} from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

interface CustomField {
  id: string;
  label: string;
  hint: string;
}

const frame: CSSProperties = { width: "520px" };

const columns: HkEditableColumn[] = [
  { key: "label", title: "Field" },
  { key: "hint", title: "Hint" },
];

const rows = ref<CustomField[]>([]);

function update(id: string, key: "label" | "hint", next: string) {
  rows.value = rows.value.map((row) => (row.id === id ? { ...row, [key]: next } : row));
}

const editor = (key: "label" | "hint") =>
  ({ row, value, errorId, disabled }: HkEditableCellSlotProps) => (
    <HkInput
      modelValue={String(value ?? "")}
      disabled={disabled}
      aria-describedby={errorId ?? undefined}
      onUpdate:modelValue={(next: string) => update(String(row.id), key, next)}
    />
  );

const validate = (row: Record<string, unknown>) =>
  String(row.label ?? "").trim() ? null : "Give the field a label.";

export default () => (
  <div style={frame}>
    <HkEditableTable
      columns={columns}
      rows={rows.value}
      rowKey="id"
      caption="Custom form fields"
      emptyText="No custom field yet"
      canAdd
      validate={validate}
      onAdd={() => {
        rows.value = [...rows.value, { id: `f-${rows.value.length + 1}`, label: "", hint: "" }];
      }}
      onRemove={(row: Record<string, unknown>) => {
        rows.value = rows.value.filter((entry) => entry.id !== row.id);
      }}
      v-slots={{ "edit-label": editor("label"), "edit-hint": editor("hint") }}
    />
  </div>
);
```

La tarjeta vacía sigue teniendo su cabecera y su leyenda; pulsar la banda de añadir deja un borrador de fila cuya etiqueta vacía levanta de inmediato la línea de validación, y sin puerta `canRemove` la rejilla no tiene ninguna columna final: el recurso de quitar es opcional, no predeterminado.

<!-- api:start -->
## API

### Vue

**Propiedades**

| Nombre | Tipo | Predeterminado | Obligatorio |
| --- | --- | --- | --- |
| `columns` | `Array as PropType<HkEditableColumn[]>` | — | ✓ |
| `rows` | `Array as PropType<Record<string, unknown>[]>` | `() => [] as Record<string, unknown>[]` | — |
| `rowKey` | `String` | — | ✓ |
| `validate` | <code>Function as PropType&lt; (row: Record&lt;string, unknown&gt;, rows: Record&lt;string, unknown&gt;[]) =&gt; string &#124; null &gt;</code> | `undefined` | — |
| `canAdd` | `Boolean` | `false` | — |
| `canRemove` | `Function as PropType<(row: Record<string, unknown>) => boolean>` | `undefined` | — |
| `addLabel` | `String` | `undefined` | — |
| `emptyText` | `String` | `undefined` | — |
| `caption` | `String` | `undefined` | — |
| `disabled` | `Boolean` | `false` | — |

**Eventos**

| Evento | Argumento |
| --- | --- |
| `add` | — |
| `remove` | `Record<string, unknown>, number` |

<!-- api:end -->

## Accesibilidad

- La rejilla es `HkTable`, así que su semántica es la de la tabla: un `<table>` real con un `<thead>`, cabeceras de columna por columna, y el `caption` solo para lectores de pantalla como nombre de la tabla. Una rejilla vacía sigue renderizando su fila de cabecera más la celda de «no rows», que el shell rellena con `emptyText` en lugar del valor predeterminado propio de HkTable.
- El mensaje de cada fila inválida es un `<li>` dentro de una región `aria-live="polite"` bajo la rejilla, y cada uno lleva el id generado que se entrega a los slots de celda como `errorId`. Enlace ese id al `aria-describedby` del editor y un usuario de lector de pantalla oye el mensaje con el campo en lugar de solo al salir de él. El id es `null` para una fila limpia, así que enlácelo de forma condicional.
- El botón de quitar final tiene el nombre accesible «`Remove row` + número de fila base 1», y la celda de cabecera de la columna final lleva «Row actions» como `aria-label` (sin texto visible): el recurso de quitar tiene nombre en ambas direcciones.
- El verbo de añadido es el botón icono más fantasma estándar de 24 px etiquetado por `addLabel` («Add row» localizado por defecto), así que es alcanzable en el orden de Tab natural tras la rejilla y anuncia lo que añade.
- `disabled` no es un estado solo visual: los editores desaparecen (los slots de visualización toman el relevo), los botones de quitar llevan el atributo nativo `disabled` y salen del orden de Tab, y el botón de añadir también. No deshabilite una rejilla para expresar «aún no editable» de una sola fila: use el estado de editor propio de esa fila.

## Componentes relacionados

- [HkTable](./table.md) — la rejilla que este shell compone; la ordenación, el arrastre, la selección y las acciones de fila viven allí.
- [HkInput](./input.md) — el editor que usa la mayoría de las celdas, con su propio cableado de etiqueta / pista / error.
- [HkButton](./button.md) — la acción de crear de nivel de página que la banda de añadir no es.
- [HkCardList](./card-list.md) — la alternativa con forma de fila para registros que se leen mejor como líneas que como columnas.
