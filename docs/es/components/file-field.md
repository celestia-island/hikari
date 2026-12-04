---
title: File Field Campo de archivo
icon: file
component:
  layer: layer2
  group: fields
  order: 70
  vue: HkFileField
  rust: FileField
---

# File Field Campo de archivo

`HkFileField` es el campo de entrada de archivo visible: una leyenda, una caja con borde, un disparador que dice qué hace pulsarlo (un glifo de archivo más el marcador de posición o la selección actual), un botón de limpiar en cuanto hay algo elegido, la línea de mensaje bajo la caja y, en modo local, su propio `<input type="file">` nativo oculto. Los hosts nunca vuelven a renderizar un input de archivo desnudo.

- `modelValue` es una lista de archivos elegidos, así que el campo es el mismo tanto si se permite una entrada como muchas (`multiple`). Cada entrada lleva un `name` y, en modo remoto, un `path` remoto; la entrada de Vue lleva además el `File` del navegador cuando se eligió uno localmente.
- El campo nombra la selección, no la transporta: Vue le entrega objetos `File`, FileUpload (heredado, véase [File Upload (legacy)](./file-upload.md)) dibuja una zona discontinua de clic y soltada, y una cadena de ruta que el operador también pueda teclear pertenece a [HkFilePickerField](./file-picker-field.md).
- Para un árbol de carpetas en el sistema de archivos remoto, el modo remoto del campo monta él mismo el [HkFileBrowserDialog](./file-browser-dialog.md).

## Importación

```tsx
import { HkFileField, type PickedFile } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // FileField, FileFieldMode, PickedFile
use hikari_components::prelude::*; // rsx!, VNode, EventHandler
```

La forma en Rust es una función simple, `FileField(FileFieldProps { … })`. Dentro de `rsx!` toda prop puede omitirse, y los valores predeterminados omitidos coinciden con los de Vue: sin selección, `mode: FileFieldMode::Local`, `multiple: false`. La selección es controlada en ambos lados —Vue emite `update:modelValue`, el espejo llama a `on_files`— y la pulsación del disparador es un canal aparte, `on_pick` en Rust. `[D]` La cabecera del delta lo dice sin rodeos: Vue abre su propio selector (el `click()` del input nativo, o un diálogo montado internamente), el espejo no puede, así que un disparador de Rust solo informa de la pulsación y el host abre el selector que tenga.

## Modo local: el selector nativo y el resumen de la selección

En modo `local` una pulsación llama a `click()` sobre el `<input type="file">` propio del campo, que el componente mantiene dentro de la caja. El input es `tabindex="-1"` y `aria-hidden="true"`, así que la tecnología de asistencia y el orden de tabulación nunca aterrizan en él; el disparador visible es el recurso. Cuando llega el cambio, Vue asigna `input.files` a entradas (`name`, `size`, `file`), conserva la primera salvo `multiple`, y reinicia el valor del input para que elegir el mismo archivo dos veces vuelva a disparar.

El texto del disparador es el marcador de posición mientras no hay nada elegido y un resumen compacto después: un nombre tal cual, varios como `first +N`. `accept` va directamente al input nativo: el filtro es del propio navegador, el componente no filtra nada.

```hikari tsx
import { HkFileField, type PickedFile } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const picked = ref<PickedFile[]>([]);
const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "360px" };

export default () => (
  <div style={column}>
    <HkFileField
      label="Contract"
      accept=".pdf,.docx"
      hint="PDF or Word, one file."
      modelValue={picked.value}
      onUpdate:modelValue={(value: PickedFile[]) => { picked.value = value; }}
    />
    <HkFileField
      label="Attachments"
      multiple
      placeholder="Choose one or more files…"
      modelValue={[
        { name: "invoice.csv" },
        { name: "contract.pdf" },
        { name: "notes.md" },
      ]}
      onUpdate:modelValue={() => {}}
    />
  </div>
);
```

```hikari rust
let picked = vec![
    PickedFile { name: "invoice.csv".to_string(), size: Some(4_096), ..Default::default() },
    PickedFile { name: "contract.pdf".to_string(), size: Some(820_000), ..Default::default() },
    PickedFile { name: "notes.md".to_string(), ..Default::default() },
];
rsx! {
    div { style: "display:grid;gap:16px;max-width:360px",
        FileField {
            id: Some("contract".to_string()),
            label: Some("Contract".to_string()),
            accept: Some(".pdf,.docx".to_string()),
            hint: Some("PDF or Word, one file.".to_string()),
        }
        FileField {
            model_value: picked,
            multiple: true,
            id: Some("attachments".to_string()),
            label: Some("Attachments".to_string()),
        }
    }
}
```

La tarjeta de Rust es un fotograma fijo: nada en ella corre, y el texto del disparador es el texto plano de las props actuales más el estilo de la hoja.

El campo vacío de la izquierda no es un defecto: un fotograma fijo no tiene evento de cambio que informar. `[D]` En el espejo el `change` del input nativo informa de la cadena de ruta falsa del navegador, no de una lista de `File`: `picked_files_from_change_value` recupera los nombres de hoja (`C:\fakepath\a.csv` → `a.csv`, las entradas unidas por comas se dividen) y descarta el tamaño y la ruta que no puede ver. Vue lee `input.files` y conserva ambos.

## Rutas remotas, estados y la línea de mensaje

`mode="remote"` cambia tres cosas en Vue: el disparador gana `aria-haspopup="dialog"`, el marcador de posición pasa al texto remoto, y una pulsación abre [HkFileBrowserDialog](./file-browser-dialog.md) sobre su `adapter` sembrado con `quickLinks`, `initialPath` y `dialogTitle`. El `confirm` del diálogo pasa a ser la nueva selección del campo como `{ name, path, size }`, y un limpiado externo (un reinicio de formulario que escribe `[]`) cierra también el diálogo. Un campo remoto sin `adapter` es deliberadamente inerte: la pulsación no hace nada en lugar de abrir un diálogo que no puede listar.

`disabled` atenúa la caja, deshabilita el disparador y el input nativo, y se lleva el botón de limpiar. `error` pone la caja en rojo y sustituye `hint` en la línea de mensaje; una cadena vacía en cualquiera de los dos no renderiza ninguna línea. `required` añade `*` a la leyenda y expone `required` en el control.

```hikari tsx
import { HkFileField } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "360px" };

export default () => (
  <div style={column}>
    <HkFileField
      label="Evidence"
      modelValue={[{ name: "/srv/data/receipt.pdf", path: "/srv/data/receipt.pdf", size: 204_800 }]}
      mode="remote"
      hint="Opens the remote browser."
      onUpdate:modelValue={() => {}}
    />
    <HkFileField label="Signed contract" required modelValue={[]} error="Attach the signed PDF before submitting." onUpdate:modelValue={() => {}} />
    <HkFileField label="Template" disabled placeholder="Set by the workspace" modelValue={[]} onUpdate:modelValue={() => {}} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:360px",
        FileField {
            model_value: vec![PickedFile {
                name: "/srv/data/receipt.pdf".to_string(),
                path: Some("/srv/data/receipt.pdf".to_string()),
                size: Some(204_800),
            }],
            mode: FileFieldMode::Remote,
            id: Some("evidence".to_string()),
            label: Some("Evidence".to_string()),
            hint: Some("Opens the remote browser.".to_string()),
        }
        FileField {
            id: Some("signed".to_string()),
            label: Some("Signed contract".to_string()),
            required: true,
            error: Some("Attach the signed PDF before submitting.".to_string()),
        }
        FileField {
            id: Some("template".to_string()),
            label: Some("Template".to_string()),
            disabled: true,
            placeholder: Some("Set by the workspace".to_string()),
        }
    }
}
```

## Interacción

La tarjeta de Vue guarda la selección en un `ref` y responde a ambos canales: una elección vuelve a escribir las entradas, y el botón de limpiar emite la lista vacía. El párrafo bajo el campo es una lectura simple del mismo ref, así que la tarjeta muestra que la prop controlada es de verdad el único estado: el componente no guarda ninguno propio.

```hikari tsx
import { HkFileField, type PickedFile } from "@celestia-island/hikari";
import { ref } from "vue";

const picked = ref<PickedFile[]>([{ name: "old-invoice.csv" }]);

export default () => (
  <div style={{ display: "grid", gap: "12px", maxWidth: "360px" }}>
    <HkFileField
      label="Receipt"
      modelValue={picked.value}
      hint="Press the field to pick, the ✕ to clear."
      onUpdate:modelValue={(value: PickedFile[]) => { picked.value = value; }}
    />
    <p style={{ margin: 0, fontSize: "12px" }}>
      Selected: {picked.value.length === 0 ? "nothing" : picked.value.map((file) => file.name).join(", ")}
    </p>
  </div>
);
```

El canal de Rust tiene la misma forma: `on_files` recibe la siguiente selección (un cambio nativo, o la lista vacía del botón de limpiar) y `on_pick` recibe la pulsación. Un fotograma fijo nunca ejecuta ninguno, así que un host de Rust lee `model_value` como la verdad y vuelve a escribir las devoluciones de llamada en su propio estado. Solo uno de los dos puede escribir: el espejo no guarda nada, así que un host que ignore la devolución de llamada muestra la selección obsoleta para siempre.

Defecto del código fuente que conviene conocer antes de cablear el disparador: el botón de limpiar del espejo es el `IconButton` compartido, que renderiza su propio `<button>`, y la clase `hk-file-clear` se entrega a ese elemento interno. El recurso de limpiar llega por lo tanto envuelto (`span.hk-icon-button-icon > .hk-file-clear`) en lugar de ser el botón hermano de la caja que renderiza Vue, así que una regla propia `.hk-file-box > .hk-file-clear` no casará con él.

Un segundo, más pequeño: las marcas de estado presente se escriben como **valores** de atributo en lugar de booleanos desnudos: el renderizador escribe la clave en el hueco del valor, así que el marcado dice `data-filled="data-filled"` donde Vue escribe un `data-filled` sin valor. Los selectores de presencia (`[data-filled]`) casan en ambos casos; una regla escrita contra un valor concreto no.

## Accesibilidad

- La leyenda es un `<label>` real vinculado al disparador: Vue genera el id con `useId()` cuando se omite `id`, así que `label` más `for` funcionan de serie. `[D]` El espejo escribe `for` solo cuando se pasa `id`: suministre uno siempre que una leyenda y su disparador deban vincularse programáticamente.
- El disparador es un `<button type="button">` nombrado por su propio texto (el marcador de posición o el resumen de la selección), así que el texto visible es el nombre accesible. `aria-haspopup="dialog"` solo se emite en modo remoto, donde pulsar abre de verdad un diálogo.
- El input nativo no es un segundo objetivo: `tabindex="-1"` y `aria-hidden="true"` lo mantienen fuera del orden de tabulación y del árbol de accesibilidad. Los usuarios de teclado llegan al disparador y al botón de limpiar, ambos botones corrientes.
- El botón de limpiar es un `HkIconButton` nombrado por la clave de i18n `hikari::filePicker.fieldClear` («Clear selection»); solo está presente mientras hay algo elegido y el campo está habilitado.
- `error` es texto visible bajo la caja, no una región viva: emparejelo con su propio `aria-describedby` si el anuncio debe sobrevivir a un re-renderizado, y mantenga `required` en el campo para que el requisito se anuncie.

## Componentes relacionados

- [HkFilePickerField](./file-picker-field.md) — el hermano de cadena de ruta: el mismo cromo alrededor de una ruta tecleada.
- [HkFileBrowserDialog](./file-browser-dialog.md) — el navegador remoto que este campo monta en modo remoto.
- [File Upload (legacy)](./file-upload.md) — la zona de soltada discontinua heredada de Rust; prefiera este campo en código nuevo.
- [HkImagePreview](./image-preview.md) — cuando el archivo elegido es una imagen que debería previsualizarse en su sitio.
- [HkInput](./input.md) — el campo de texto simple con la misma leyenda y línea de mensaje.
- [HkSliderField](./slider-field.md) — la otra fila en caja de la familia de campos: un deslizador vivo en lugar de un disparador de archivo.

<!-- api:start -->
## API

### Vue

**Propiedades**

| Nombre | Tipo | Predeterminado | Obligatorio |
| --- | --- | --- | --- |
| `modelValue` | `Array as () => PickedFile[]` | `() => []` | — |
| `mode` | <code>String as () =&gt; "local" &#124; "remote"</code> | `"local"` | — |
| `multiple` | `Boolean` | `false` | — |
| `accept` | `String` | `undefined` | — |
| `label` | `String` | `undefined` | — |
| `placeholder` | `String` | `undefined` | — |
| `hint` | `String` | `undefined` | — |
| `error` | `String` | `undefined` | — |
| `disabled` | `Boolean` | `false` | — |
| `required` | `Boolean` | `false` | — |
| `name` | `String` | `undefined` | — |
| `id` | `String` | `undefined` | — |
| `adapter` | `Object as () => RemoteFsAdapter` | `undefined` | — |
| `quickLinks` | `Array as () => FileQuickLink[]` | `() => []` | — |
| `initialPath` | `String` | `"/"` | — |
| `dialogTitle` | `String` | `undefined` | — |

**Eventos**

| Evento | Argumento |
| --- | --- |
| `update:modelValue` | `PickedFile[]` |

### Rust

**Propiedades** — `FileField`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `model_value` | `Vec<PickedFile>` | `[]` | The current selection (Vue: `modelValue`, default `[]`). |
| `mode` | `FileFieldMode` | `FileFieldMode::Local` | Which picker the trigger requests (see the header delta). |
| `multiple` | `bool` | `false` | Multi-selection toggle (also the native input's `multiple`). |
| `accept` | `Option<String>` | `None` | Native accept string (`.csv,.json`); omitted when unset. |
| `label` | `Option<String>` | `None` | Caption above the box (Vue: `label`). |
| `placeholder` | `Option<String>` | `None` | Trigger copy while empty; falls back to the localized default. |
| `hint` | `Option<String>` | `None` | Secondary message line, shown only without an error. |
| `error` | `Option<String>` | `None` | Error ink + message line; wins over `hint`. |
| `disabled` | `bool` | `false` | — |
| `required` | `bool` | `false` | Appends the `*` marker to the caption. |
| `name` | `Option<String>` | `None` | `name` for the internal native input (local mode). |
| `id` | `Option<String>` | `None` | Trigger id and the caption's `for` target (Vue generates one). |
| `on_files` | `Option<EventHandler<Vec<PickedFile>>>` | `None` | Fires with the new selection — a pick, a drop, a native change, or an empty vec for the clear button (Vue: `update:modelValue`). |
| `on_pick` | `Option<EventHandler<()>>` | `None` | Fires on a trigger press: the host opens its picker / mounts the browser dialog (see the header delta; Vue opens one internally). |

<!-- api:end -->
