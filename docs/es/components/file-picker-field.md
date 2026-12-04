---
title: File Picker Field Campo selector de archivos
icon: folder-open
component:
  layer: layer2
  group: fields
  order: 80
  vue: HkFilePickerField
  rust: FilePickerField
---

# File Picker Field Campo selector de archivos

`HkFilePickerField` es el hermano con valor de ruta de [HkFileField](./file-field.md): una insignia de carpeta, un input de texto editable y un botón Browse fijado al borde derecho dentro de una misma caja con borde, con una leyenda arriba y una línea de mensaje abajo. Donde el campo de archivo devuelve entradas, este contiene una **cadena de ruta** que el operador también puede escribir a mano.

- Úselo cuando el valor es una ubicación, no una carga: una raíz de espacio de trabajo, un directorio de exportación, la ruta de un archivo de configuración.
- En el lado de Vue el campo nunca abre un selector por sí mismo: se lo pide a su backend. Se pueden dirigir tres backends mediante `backend`: `hook` (el host resuelve una ruta), `remote` (el [HkFileBrowserDialog](./file-browser-dialog.md) incluido sobre un adaptador) y `native` (los selectores de FS Access del navegador). `auto`, el predeterminado, resuelve hook → remote → native a partir de las props presentes.
- Para una selección de archivos real con objetos de archivo, use [HkFileField](./file-field.md); para el diálogo por separado, use [HkFileBrowserDialog](./file-browser-dialog.md).

## Importación

```tsx
import { HkFilePickerField } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // FilePickerField
use hikari_components::prelude::*; // rsx!, VNode, EventHandler
```

La forma en Rust es una función simple, `FilePickerField(FilePickerFieldProps { … })`. Dentro de `rsx!` toda prop puede omitirse. `[D]` El espejo colapsa los tres backends en un único canal de petición: `backend` no se espeja en absoluto, porque cada backend necesita algo que este host no puede hacer (esperar una promesa del host, montar un adaptador asíncrono, llamar a la API de FS Access). Lo que queda es el mismo DOM —una pulsación que pide al host abrir el selector que tenga— y `directory` sobrevive porque sigue eligiendo el texto del marcador de posición y dice al host qué tipo de objetivo quiere.

## Objetivos de directorio y la ruta escrita

`directory` vale `true` por defecto y decide dos cosas: el texto del marcador de posición («Choose a folder…» frente a «Choose a file…») y, en el backend remoto de Vue, el `pickDirectory` del diálogo. El input mismo es texto libre con `spellcheck="false"`; cada pulsación de tecla emite el valor completo. `mono` vale `true` por defecto y solo publica un marcador en la caja (`.hk-file-picker-box[data-mono]`), que la hoja compartida usa para la tipografía monoespaciada: las rutas son código, así que está activo salvo que se desactive.

```hikari tsx
import { HkFilePickerField } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const root = ref("/srv/data/atlas");
const cover = ref("cover.webp");
const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "420px" };

export default () => (
  <div style={column}>
    <HkFilePickerField
      label="Data root"
      modelValue={root.value}
      hint="Projects are created under this folder."
      onUpdate:modelValue={(value: string) => { root.value = value; }}
    />
    <HkFilePickerField
      label="Cover image"
      modelValue={cover.value}
      directory={false}
      placeholder="Pick the tile art"
      onUpdate:modelValue={(value: string) => { cover.value = value; }}
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:420px",
        FilePickerField {
            model_value: "/srv/data/atlas".to_string(),
            id: Some("root-path".to_string()),
            label: Some("Data root".to_string()),
            hint: Some("Projects are created under this folder.".to_string()),
        }
        FilePickerField {
            model_value: "cover.webp".to_string(),
            directory: false,
            id: Some("cover-file".to_string()),
            label: Some("Cover image".to_string()),
            placeholder: Some("Pick the tile art".to_string()),
        }
    }
}
```

La tarjeta de Rust es un fotograma fijo: ambos inputs muestran su `model_value`, el texto de carpeta está en el primero, y el marcador de posición propio del segundo gana sobre el texto. Note los botones Browse: el espejo deshabilita uno siempre que no haya ningún manejador `on_browse` cableado, y ninguno de los campos de este fence tiene uno, así que ambos se renderizan deshabilitados allí. Esa es la puerta documentada: el botón se arma una vez que el host tiene algo que abrir.

## Backends, la puerta de Browse y el diálogo

En Vue la pulsación de examinar ejecuta el backend resuelto: `hook` espera su `pick()` y vuelve a escribir la cadena resuelta si es verdadera; `remote` abre [HkFileBrowserDialog](./file-browser-dialog.md) y escribe el `path` de la entrada confirmada; `native` llama a `showDirectoryPicker` / `showOpenFilePicker` y solo puede leer el nombre de hoja del handle, correcto para un objetivo relativo, inútil para uno absoluto, y por eso los instaladores usan el hook. Un selector nativo descartado se traga en silencio.

El botón Browse está deshabilitado mientras el campo está deshabilitado **o** el backend resuelto no puede correr (`canBrowse`): el hook sin `pick`, el backend remoto sin `adapter`. El espejo conserva exactamente esa puerta con `on_browse` haciendo de «tiene un backend».

```hikari tsx
import { HkFilePickerField } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "420px" };

export default () => (
  <div style={column}>
    <HkFilePickerField
      label="Export folder"
      modelValue="/srv/exports/2026-12"
      directory
      onUpdate:modelValue={() => {}}
    />
    <HkFilePickerField
      label="Manifest"
      modelValue="auto"
      directory={false}
      error="Point at a real file before saving."
      onUpdate:modelValue={() => {}}
    />
    <HkFilePickerField label="Locked by policy" modelValue="/var/lib/atlas" disabled mono={false} onUpdate:modelValue={() => {}} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:420px",
        FilePickerField {
            model_value: "/srv/exports/2026-12".to_string(),
            id: Some("export-folder".to_string()),
            label: Some("Export folder".to_string()),
            on_browse: Some(EventHandler::new(|_: ()| {})),
        }
        FilePickerField {
            model_value: "auto".to_string(),
            directory: false,
            id: Some("manifest".to_string()),
            label: Some("Manifest".to_string()),
            error: Some("Point at a real file before saving.".to_string()),
        }
        FilePickerField {
            model_value: "/var/lib/atlas".to_string(),
            disabled: true,
            mono: false,
            id: Some("locked".to_string()),
            label: Some("Locked by policy".to_string()),
        }
    }
}
```

El primer campo de Rust es el único cuyo botón Browse se renderiza armado: es el único con `on_browse`. Los otros dos están deshabilitados por las dos razones distintas que tiene la puerta: un canal ausente y un campo deshabilitado.

## Interacción

Escribir y examinar acaban en la misma prop. La tarjeta de Vue guarda la ruta en un `ref`; el hook `pick` de abajo hace de diálogo real del host, así que pulsar Browse escribe una ruta directamente en el campo sin ningún diálogo propio del componente.

```hikari tsx
import { HkFilePickerField } from "@celestia-island/hikari";
import { ref } from "vue";

const path = ref("/srv/data/atlas");

const pick = (): Promise<string | null> =>
  Promise.resolve("/srv/data/atlas/_incoming");

export default () => (
  <div style={{ display: "grid", gap: "12px", maxWidth: "420px" }}>
    <HkFilePickerField
      label="Destination"
      modelValue={path.value}
      backend="hook"
      pick={pick}
      onUpdate:modelValue={(value: string) => { path.value = value; }}
    />
    <p style={{ margin: 0, fontSize: "12px" }}>Value: {path.value || "empty"}</p>
  </div>
);
```

El canal de Rust son las mismas dos escrituras: `oninput` transporta todo el texto del campo, `on_browse` informa de la pulsación, y el host abre su selector y vuelve a escribir la respuesta mediante `model_value`. Nada dentro del espejo guarda una ruta.

## Accesibilidad

- La leyenda es un `<label>` real que apunta al input: Vue genera el id con `useId()` cuando se omite `id`. `[D]` El espejo escribe `for` solo cuando se pasa `id`, así que pase uno siempre que la leyenda deba vincularse programáticamente.
- La insignia de carpeta es decoración `aria-hidden="true"`: repite lo que ya dicen la leyenda y el marcador de posición, y el nombre del campo sigue viniendo de la etiqueta.
- El botón Browse es el botón estándar del crate (fantasma, pequeño) que renderiza el texto de i18n `hikari::filePicker.browse` («Browse…»), así que es un control alcanzable con teclado en el orden de tabulación justo después del input; su estado deshabilitado dice a un usuario de lector de pantalla que no hay ningún selector disponible.
- `error` y `hint` comparten una clase de párrafo; la variante de error es la que lleva `data-error`. Ninguna es una región viva: cablee su propio `aria-describedby` si el mensaje debe anunciarse al cambiar.
- El input conserva `spellcheck="false"`, lo que impide que los navegadores subrayen en rojo rutas que no son palabras.

## Componentes relacionados

- [HkFileField](./file-field.md) — el hermano con valor de entrada: objetos de archivo en lugar de una cadena de ruta.
- [HkFileBrowserDialog](./file-browser-dialog.md) — la superficie de navegación remota que monta el backend `remote`.
- [File Upload (legacy)](./file-upload.md) — la zona de soltada discontinua heredada de Rust alrededor de un input de archivo nativo.
- [HkInput](./input.md) — el campo de texto simple cuando no se necesita insignia ni botón Browse.
- [HkSliderField](./slider-field.md) — la fila en caja con un control vivo dentro, para un valor que es un número en lugar de una ruta.

<!-- api:start -->
## API

### Vue

**Propiedades**

| Nombre | Tipo | Predeterminado | Obligatorio |
| --- | --- | --- | --- |
| `modelValue` | `String` | `""` | — |
| `backend` | `String as () => FilePickerBackend` | `"auto"` | — |
| `directory` | `Boolean` | `true` | — |
| `pick` | `Function as PropType<FilePickerHook>` | `undefined` | — |
| `adapter` | `Object as () => RemoteFsAdapter` | `undefined` | — |
| `quickLinks` | `Array as () => FileQuickLink[]` | `() => []` | — |
| `initialPath` | `String` | `"/"` | — |
| `dialogTitle` | `String` | `undefined` | — |
| `label` | `String` | `undefined` | — |
| `placeholder` | `String` | `undefined` | — |
| `hint` | `String` | `undefined` | — |
| `error` | `String` | `undefined` | — |
| `disabled` | `Boolean` | `false` | — |
| `mono` | `Boolean` | `true` | — |
| `id` | `String` | `undefined` | — |

**Eventos**

| Evento | Argumento |
| --- | --- |
| `update:modelValue` | `string` |

### Rust

**Propiedades** — `FilePickerField`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `model_value` | `String` | `""` | The current path (Vue: `modelValue`, default `""`). |
| `directory` | `bool` | `true` | Directory target (Vue default `true`): picks the placeholder copy and is the host's `pick_directory` hint for its own dialog. |
| `label` | `Option<String>` | `None` | Caption above the box (Vue: `label`). |
| `placeholder` | `Option<String>` | `None` | Input placeholder; falls back to the localized default. |
| `hint` | `Option<String>` | `None` | Secondary message line, shown only without an error. |
| `error` | `Option<String>` | `None` | Error ink + message line; wins over `hint`. |
| `disabled` | `bool` | `false` | — |
| `mono` | `bool` | `true` | Render the path in the mono face (Vue: `mono`, default `true`). |
| `id` | `Option<String>` | `None` | Input id and the caption's `for` target (Vue generates one). |
| `oninput` | `Option<EventHandler<String>>` | `None` | Fires with the new path text as the operator types (Vue: `update:modelValue`, which reads `target.value` — the convention the crate's other field mirrors use). |
| `on_browse` | `Option<EventHandler<()>>` | `None` | Fires on a Browse press: the host opens its picker / mounts the browser dialog (see the header delta). |

<!-- api:end -->
- [HkSliderField](./slider-field.md) — una página hermana de la familia de campos con la misma superficie de dos lados.
