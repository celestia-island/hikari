---
title: Diálogo de exploración de ficheros
icon: folder-search
component:
  layer: layer2
  group: fields
  order: 90
  vue: HkFilePicker
  rust: FileBrowserDialog
---

# File Browser Dialog Diálogo de exploración de ficheros

`HkFileBrowserDialog` es la mitad remota de la familia de selectores de fichero: un diálogo ancho que explora un sistema de ficheros tras un `RemoteFsAdapter` —una barra de ruta con migajas y un botón de copiar ruta, chips de enlace rápido, una barra de herramientas con operaciones de gestión de ficheros, un conmutador de disposición lista/rejilla, un filtro de tipo por extensión, y un pie Cancelar / Confirmar—. El adaptador es la única fuente de datos; nada se finge dentro.

- Recurra a él cuando el valor sea una ruta **remota** (un árbol de directorios del servidor, un listado de almacén de objetos, un recurso compartido de otra máquina) y el operador deba navegar hasta ella en lugar de escribirla.
- Normalmente no se monta a mano: [HkFileField](./file-field.md) lo monta en modo remoto, y [HkFilePickerField](./file-picker-field.md) lo monta como su backend `remote`. Móntelo directamente cuando el disparador viva en otro sitio o cuando quiera la carga `confirm` del diálogo sin un campo alrededor.
- Para un selector local del navegador con objetos `File` reales, use [HkFileField](./file-field.md); la forma de Rust del diálogo se documenta abajo y es una superficie solo de leer y elegir.

## Importación

```tsx
import { HkFileBrowserDialog, type RemoteFsAdapter, type RemoteFileEntry } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // FileBrowserDialog, FileBrowserLayout, FileBrowserGridSize, FileQuickLink,
                                   // RemoteFileEntry, RemoteEntryKind, PickedFile
use hikari_components::prelude::*; // rsx!, VNode, EventHandler
```

La forma de Rust es una función simple, `FileBrowserDialog(FileBrowserDialogProps { … })`. Toda prop puede omitirse dentro de `rsx!`; el valor predeterminado cerrado no renderiza nada en absoluto. `[D]` El delta más grande de la familia está aquí: **el adaptador desaparece** y el host aporta el listado. Vue toma un `RemoteFsAdapter` y espera `adapter.list(path)` en su propio estado; tairitsu no puede esperar una promesa del host, así que el listado llega como `entries` junto con el estado de búsqueda (`loading`, `load_error`), y cada pieza del estado interno de Vue (`currentPath`, `selected`, `viewMode`, `filterExt`) pasa a ser una prop controlada informada de vuelta por `on_navigate`, `on_selection_change`, `on_view_mode_change` y `on_filter_change`. El reinicio de sesión al abrir que hace el vigía de Vue pasa por lo tanto también a ser trabajo del host: el espejo nunca reinicia una prop.

## Exploración: barra de ruta, enlaces rápidos, disposición y la elección misma

El contrato del adaptador es un método obligatorio, `list(path)`, que devuelve la `path` normalizada y sus `entries`; `mkdir` / `rename` / `copy` / `move` son opcionales, y cada operación de la barra de herramientas sigue deshabilitada hasta que exista el manejador correspondiente, así que un host de solo lectura obtiene un explorador de solo lectura. Las entradas ordenan primero los directorios y después por nombre; una fila de directorio navega a él, una fila de fichero lo selecciona (`multiple` alterna, un segundo clic en selección única limpia). Un doble clic en un fichero lo confirma solo y cierra, incluso en modo múltiple.

`pickDirectory` convierte todo el diálogo en un selector de carpeta: las filas solo navegan y Confirmar devuelve el directorio listado ahora mismo, con su nombre hoja como nombre de visualización (`/` se queda `/`). `accept` siembra el filtro de tipo: sus extensiones pasan a ser las opciones del filtro y un fichero debe acabar en la elegida, mientras los directorios pasan siempre. `quickLinks` son chips de marcador para saltos de un clic, y el botón de copiar de la barra de ruta escribe la ruta actual en el portapapeles con un toast.

```hikari tsx
import { HkFileBrowserDialog, type RemoteFsAdapter } from "@celestia-island/hikari";
import { ref } from "vue";

const files = [
  { name: "reports", kind: "dir" as const },
  { name: "contract.pdf", kind: "file" as const, size: 820_000 },
];

const adapter: RemoteFsAdapter = {
  list: async (path: string) => ({ path, entries: files }),
};

const open = ref(true);

export default () => (
  <HkFileBrowserDialog
    modelValue={open.value}
    adapter={adapter}
    title="Attach a document"
    accept=".pdf,.csv"
    multiple
    onUpdate:modelValue={(value: boolean) => { open.value = value; }}
    onConfirm={() => {}}
  />
);
```

```hikari rust
let entries = vec![
    RemoteFileEntry { name: "reports".to_string(), kind: RemoteEntryKind::Dir, ..Default::default() },
    RemoteFileEntry { name: "contract.pdf".to_string(), kind: RemoteEntryKind::File, size: Some(820_000), ..Default::default() },
];
rsx! {
    FileBrowserDialog {
        open: true,
        title: Some("Attach a document".to_string()),
        current_path: "/srv/data".to_string(),
        entries: entries,
        multiple: true,
        accept: Some(".csv,.pdf".to_string()),
        selected: vec!["contract.pdf".to_string()],
    }
}
```

Ambas tarjetas son fotogramas fijos. La de Vue sí lista de verdad por su adaptador cuando se renderiza; la de Rust pinta el listado que le entregó, con `contract.pdf` ya seleccionado, y no ejecuta nada: una instantánea nunca corre los manejadores de fila. El filtro de tipo de la instantánea de Rust es un `<select>` nativo que lleva `All`, `.csv` y `.pdf`.

## El subconjunto de Rust: leer y elegir, impulsado por el host

El espejo conserva la superficie de exploración —migajas, chips, barra de herramientas, filas o mosaicos, el indicador, la banda de error con Reintentar, la pista vacía, el pie— y descarta las operaciones de gestión de ficheros: cortar, copiar, pegar y renombrar necesitan cada una una mutación asíncrona del adaptador más estado de preparación (la entrada del portapapeles, el aviso de renombrar en línea y su validación), y el área de entradas se queda de solo lectura con solo la operación Refrescar siempre disponible. El filtro de tipo degrada al `<select>` nativo dentro de la misma caja de filtro, porque el `Select` espejado necesitaría dos props controladas más. Copiar ruta ya no escribe el portapapeles: informa de la ruta por `on_copy_path` y su host (y su toast) deciden.

`formatModified` tampoco puede localizar: Vue renderiza los milisegundos de época por `formatDateTime`, el espejo pasa su cadena tal cual, así que dele cadenas de visualización. El descarte de cromo sin toast cabalga el [HkModal](./modal.md) espejado: la ✕, la superposición y Escape terminan todas en `on_close`, y el marco no es cerrable en absoluto cuando no hay ningún `on_close` cableado.

```hikari rust
let entries = vec![
    RemoteFileEntry { name: "reports".to_string(), kind: RemoteEntryKind::Dir, ..Default::default() },
    RemoteFileEntry { name: "contract.pdf".to_string(), kind: RemoteEntryKind::File, size: Some(820_000), ..Default::default() },
];
rsx! {
    FileBrowserDialog {
        open: true,
        pick_directory: true,
        title: Some("Choose the export folder".to_string()),
        current_path: "/srv/exports/2026-12".to_string(),
        entries: entries,
        quick_links: vec![FileQuickLink { label: "Exports".to_string(), path: "/srv/exports".to_string() }],
    }
}
```

Aquí el texto del pie cambia a la redacción de carpeta («Choose this folder») y el botón Confirmar está armado sin ninguna selección, porque la carpeta listada es la respuesta. El Confirmar de la primera tarjeta lo arma en cambio la prop `selected`.

## Interacción

El diálogo está plenamente controlado en Vue también: `modelValue` es el único estado abierto, y la ✕, la superposición, Escape y Cancelar emiten todos `false` por un único canal `update:modelValue`. Confirmar emite `confirm` con entradas `{ name, path, size }` y se cierra él mismo; una elección de carpeta emite una sola entrada.

```hikari tsx
import { HkFileBrowserDialog, type RemoteFsAdapter } from "@celestia-island/hikari";
import { ref } from "vue";

const tree: Record<string, { name: string; kind: "file" | "dir"; size?: number }[]> = {
  "/": [{ name: "srv", kind: "dir" }],
  "/srv": [{ name: "exports", kind: "dir" }, { name: "contract.pdf", kind: "file", size: 820_000 }],
  "/srv/exports": [{ name: "2026-12", kind: "dir" }],
  "/srv/exports/2026-12": [{ name: "atlas.zip", kind: "file", size: 12_000_000 }],
};

const adapter: RemoteFsAdapter = {
  list: async (path: string) => ({ path, entries: tree[path] ?? [] }),
};

const open = ref(true);
const picked = ref("nothing yet");

export default () => (
  <div style={{ display: "grid", gap: "12px" }}>
    <button type="button" onClick={() => { open.value = true; }}>Open browser</button>
    <p style={{ margin: 0, fontSize: "12px" }}>Picked: {picked.value}</p>
    <HkFileBrowserDialog
      modelValue={open.value}
      adapter={adapter}
      title="Attach a document"
      initialPath="/srv"
      accept=".pdf,.zip"
      onUpdate:modelValue={(value: boolean) => { open.value = value; }}
      onConfirm={(files) => { picked.value = files.map((file) => file.path).join(", "); }}
    />
  </div>
);
```

El lado de Rust de ese bucle son las props que recibió: `current_path`, `entries`, `selected`, `loading` y `load_error` son estado del host, devuelto por `on_navigate` / `on_selection_change` / `on_confirm`. Un fotograma fijo no ejecuta ninguna, así que la tarjeta muestra el estado que usted pasó.

## Accesibilidad

- El diálogo es el marco `Modal` espejado: `role="dialog"`, `aria-modal="true"`, y el nombre accesible recurre de `title` al «Browse files» / «Browse folders» localizado. Vue además atrapa el Tab, mueve el foco al abrir y lo restaura al cerrar; `[D]` el marco de Rust no incluye gestión de foco, así que un host debe colocar y restaurar el foco él mismo.
- La barra de ruta es un `<nav aria-label="Current path">` cuyos ancestros son botones y cuyo segmento actual es un `<span data-current>`; el botón de copiar ruta se llama «Copy path».
- Cada fila de fichero es un botón real con `aria-pressed`, así que un lector de pantalla anuncia el estado de selección; la cabecera de columna es `aria-hidden="true"`, y los valores viajan con cada fila.
- En Vue las operaciones de la barra y el conmutador de disposición van sobre tiras de grupo de iconos estándar — cada elemento lleva `aria-label`, el elemento de disposición activo añade `aria-checked`, y el texto al hover lo poseen los tooltips, no `title`. `[D]` La barra de Rust solo lleva Refrescar, y su filtro de tipo es un `<select>` nativo etiquetado «All»: un control de formulario simple en lugar de `HkSelect`.
- El aviso de renombrar se traga Enter y Escape para que nunca lleguen al cierre por Escape del modal; solo Vue tiene ese aviso, ya que el diálogo de Rust no espeja las operaciones de gestión de ficheros.
- Un fallo de carga es una banda `role="alert"` con un botón Reintentar: el único sitio donde el diálogo se anuncia sin un cambio de foco.

## Componentes relacionados

- [HkFileField](./file-field.md) — el campo con valor de entrada que monta este diálogo en modo remoto.
- [HkFilePickerField](./file-picker-field.md) — el campo de ruta cuyo backend `remote` monta este diálogo.
- [File Upload](./file-upload.md) — la caja de selección discontinua y desnuda en ambas mitades, cuando el destino es un fichero local.
- [HkModal](./modal.md) — el marco de ventana dentro del que ambas implementaciones ponen esta superficie.
- [HkInput](./input.md) — el campo de texto plano para una ruta que no necesita exploración.
- [HkSliderField](./slider-field.md) — la fila encajonada de la familia de campos, cuando la entrada del diálogo es un ajuste numérico.

<!-- api:start -->
## API

### Vue

**Propiedades**

| Nombre | Tipo | Predeterminado | Obligatorio |
| --- | --- | --- | --- |
| `modelValue` | `Boolean` | — | ✓ |
| `title` | `String` | `undefined` | — |
| `adapter` | `Object as PropType<RemoteFsAdapter>` | — | ✓ |
| `multiple` | `Boolean` | `false` | — |
| `accept` | `String` | `undefined` | — |
| `initialPath` | `String` | `"/"` | — |
| `quickLinks` | `Array as PropType<FileQuickLink[]>` | `() => []` | — |
| `pickDirectory` | `Boolean` | `false` | — |
| `confirmLabel` | `String` | `undefined` | — |
| `cancelLabel` | `String` | `undefined` | — |
| `viewMode` | `String as PropType<FilePickerViewMode>` | `undefined` | — |
| `defaultViewMode` | `String as PropType<FilePickerViewMode>` | `"list"` | — |
| `gridSize` | `String as PropType<FilePickerGridSize>` | `undefined` | — |
| `defaultGridSize` | `String as PropType<FilePickerGridSize>` | `FILE_PICKER_DEFAULT_GRID_SIZE` | — |

**Eventos**

| Evento | Argumento |
| --- | --- |
| `update:modelValue` | `boolean` |
| `confirm` | `ConfirmedFile[]` |
| `update:viewMode` | `FilePickerViewMode` |
| `update:gridSize` | `FilePickerGridSize` |

### Rust

**Propiedades** — `FileBrowserDialog`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `open` | `bool` | `false` | Controlled open state (Vue: `modelValue`, required). |
| `title` | `Option<String>` | `None` | Header title; falls back to the localized default. |
| `current_path` | `String` | `"/".to_string()` | The directory currently listed (Vue: internal `currentPath`, seeded by `initialPath`). |
| `entries` | `Vec<RemoteFileEntry>` | `[]` | The listing, fetched by the host (see the header delta on the adapter). |
| `loading` | `bool` | `false` | Busy flag while the host fetches (Vue: `loading`). |
| `load_error` | `Option<String>` | `None` | Last lister failure message; `None`/empty = healthy (Vue: `loadError`). |
| `selected` | `Vec<String>` | `[]` | Selected entry NAMES (Vue: internal `Set`); directories never select. |
| `multiple` | `bool` | `false` | Allow multi-selection (a file click toggles instead of replacing). |
| `accept` | `Option<String>` | `None` | Native accept string driving the type filter (`.csv,.json`). |
| `filter_ext` | `String` | `""` | Active type filter: `""` = All, otherwise an extension (`.csv`). |
| `view_mode` | `FileBrowserLayout` | `FileBrowserLayout::List` | Entries layout (Vue: `viewMode` — the controlled list/grid switch). |
| `default_view_mode` | `FileBrowserLayout` | `FileBrowserLayout::List` | &#91;carrier&#93; Vue's uncontrolled starting layout (Vue: `defaultViewMode`, default `list`). |
| `grid_size` | `Option<FileBrowserGridSize>` | `None` | &#91;carrier&#93; Vue's controlled grid-size ladder stop (Vue: `gridSize`, default `undefined`). |
| `default_grid_size` | `FileBrowserGridSize` | `FileBrowserGridSize::Medium` | &#91;carrier&#93; Vue's uncontrolled starting grid-size stop (Vue: `defaultGridSize`, default `medium`). |
| `quick_links` | `Vec<FileQuickLink>` | `[]` | Bookmark chips above the toolbar. |
| `pick_directory` | `bool` | `false` | Directory-picking mode: confirm chooses the folder currently listed (entries only navigate) instead of selecting files. |
| `confirm_label` | `Option<String>` | `None` | — |
| `cancel_label` | `Option<String>` | `None` | — |
| `footer_form` | `Option<Element>` | `None` | Extra form fields rendered ABOVE the footer action buttons (Vue: the `#footerForm` slot). |
| `on_close` | `Option<EventHandler<MouseEvent>>` | `None` | Fired when the user asks to close (✕ / overlay / Esc / Cancel, and after a confirm). |
| `on_navigate` | `Option<EventHandler<String>>` | `None` | Fired with the requested directory (breadcrumb, chip, or a directory row click). |
| `on_selection_change` | `Option<EventHandler<Vec<String>>>` | `None` | Fired with the whole next selection (a file click). |
| `on_filter_change` | `Option<EventHandler<String>>` | `None` | Fired with the chosen extension filter (or `""` for All). |
| `on_view_mode_change` | `Option<EventHandler<FileBrowserLayout>>` | `None` | Fired with the requested layout. |
| `on_refresh` | `Option<EventHandler<()>>` | `None` | Fired on a Refresh press: the host re-lists the current path. |
| `on_copy_path` | `Option<EventHandler<String>>` | `None` | Fired with the path to copy (the mirror writes no clipboard). |
| `on_confirm` | `Option<EventHandler<Vec<PickedFile>>>` | `None` | Fired with the confirmed files (Vue: the `confirm` emit). |

<!-- api:end -->
- [HkSliderField](./slider-field.md) — una página hermana en la familia de campos con la misma superficie de dos caras.
