---
title: File Upload (legacy) Carga de archivos (heredado)
icon: upload
component:
  layer: layer2
  group: fields
  order: 100
  rust: FileUpload
---

# File Upload (legacy) Carga de archivos (heredado)

`FileUpload` es una superficie heredada de Rust: una caja de soltada discontinua alrededor de un `<input type="file">` nativo transparente, con un glifo grande de subida, una línea de texto y una lista opcional de los nombres elegidos. Se conserva para que las páginas de Rust existentes sigan compilando; el código nuevo debería recurrir a [HkFileField](./file-field.md), que tiene contrapartida en Vue y todo el cromo de campo.

- Recurra a él solo mientras migra una página de Rust que ya dibuja esta forma. En una superficie nueva use [HkFileField](./file-field.md): una leyenda, una línea de mensaje, un botón de limpiar y el mismo input nativo oculto, con comportamiento documentado en ambos lados.
- **No tiene contrapartida en Vue**: no existe ningún `HkFileUpload` en el barrel de Vue, así que no hay ejemplo TSX en vivo en esta página ni mitad de Vue con la que comparar el componente de Rust.
- El recurso dice «Click or drag file to upload», pero hoy solo es real la mitad del clic: véase la nota sobre la soltada abajo.
- Para una cadena de ruta en lugar de un archivo, use [HkFilePickerField](./file-picker-field.md).

## Importación

```rust
use hikari_components::*;          // FileUpload, FileUploadStatus
use hikari_components::prelude::*; // rsx!, VNode, EventHandler
```

El componente es una función simple, `FileUpload(FileUploadProps { … })`, y todo campo puede omitirse dentro de `rsx!`. No toma `id`, ni `label`, ni línea de mensaje: el texto dentro de la caja es `upload_text`, y los únicos canales de reporte son `on_files` y `on_error`.

## La caja, el texto y la lista de vista previa

La caja es `.hk-file-upload` (un borde discontinuo de 2px, 2rem de relleno, contenido centrado) dentro de un `.hk-file-upload-wrapper` que ocupa todo el ancho; `class` y `style` se añaden a ese envoltorio, no a la caja. El contenido es un `Icon { MdiIcon::Upload }` a 32, la línea `upload_text` y, mientras `show_preview` está activo y se han registrado archivos, una fila `.hk-file-upload-file` por nombre.

`accept` es una cadena simple en el input nativo (vacía por defecto, así que sin filtro), `multiple` se reenvía al input, y `max_size` (10 MB por defecto) se declara en las props pero nunca se lee: nada en el componente compara un tamaño. Los nombres de la vista previa son exactamente lo que contenía el valor `change` del input, dividido por comas.

```hikari rust
rsx! {
    div { style: "max-width:420px",
        FileUpload {
            accept: ".csv,.json".to_string(),
            multiple: true,
            show_preview: true,
            upload_text: "Click or drag a CSV export".to_string(),
        }
    }
}
```

La tarjeta es un fotograma fijo, así que la lista de vista previa no aparece: los nombres los registra el manejador de cambio, y una instantánea nunca ejecuta uno. Lo que sí muestra la tarjeta es el eslogan que produce el texto.

## El enum de estado y el canal de reporte

`FileUploadStatus` tiene cinco variantes —`Idle` (el valor predeterminado), `Dragging`, `Uploading`, `Success`, `Error`— y cada una se asigna a una clase modificadora en la caja (`.hk-file-upload-dragging`, `-uploading`, `-success`, `-error`). Solo una de ellas la alcanza el componente mismo: un change no vacío fija `Success`. `Uploading`, `Error` y el `on_error` del recurso son superficie declarada que ninguna ruta de código escribe, así que trátelas como inalcanzables hasta que algo las fije.

`[D]` **La mitad de soltada se ha retirado deliberadamente en este host.** La zona solía vincular `dragover` / `dragleave` / `drop`, pero el pegamento del navegador encamina todos los eventos `drag*` por el canal genérico, cuya carga lleva solo la cadena de tipo: los manejadores tipados nunca se ejecutaban, y `DataTransfer.files`, la única fuente de nombres soltados, no está en ese canal. Retirarlo fue la decisión: un resalte que invita a una soltada que no puede cumplir anuncia un recurso que el componente no puede satisfacer, y el comportamiento predeterminado del navegador (navegar al archivo soltado) al menos es honesto. Por eso `FileUploadStatus::Dragging` y la regla `.hk-file-upload-dragging` son inalcanzables, y por eso el texto predeterminado sigue diciendo «Click or drag file to upload».

El canal de reporte es un único `ChangeEvent`: el valor se divide por comas, se recorta y se filtra, y después se entrega a `on_files` como `Vec<String>` al mismo tiempo que se guarda la lista de vista previa. Un change con valor vacío retorna pronto: no se registra nada y no se informa de nada.

```hikari rust
rsx! {
    div { style: "max-width:420px",
        FileUpload {
            upload_text: "Attach the signed pages".to_string(),
            multiple: true,
            show_preview: false,
        }
    }
}
```

Con `show_preview: false` la caja conserva solo el glifo y la línea, que es la forma que hay que usar cuando su propia lista vive fuera del componente.

## Interacción y el reemplazo

No hay nada interactivo que demostrar en esta página: el componente **no** tiene mitad de Vue, y una instantánea de Rust no ejecuta nada, así que un fence TSX aquí no tendría contra qué compilar. El comportamiento que hay que conocer es la ruta `change`: el operador pulsa la caja (el input transparente la llena), el navegador abre su selector, el valor de cambio llega como una ruta falsa, y el componente informa de esas cadenas crudas, no de nombres de hoja. `[D]` [HkFileField](./file-field.md) cubre el mismo terreno mejor: recupera los nombres de hoja de la ruta falsa (`picked_files_from_change_value`), dibuja una leyenda y una línea de mensaje, ofrece un botón de limpiar y un resumen de la selección, y está espejado en Vue.

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:420px",
        FileUpload {
            upload_text: "Legacy zone".to_string(),
        }
        FileField {
            id: Some("replacement".to_string()),
            label: Some("Replacement".to_string()),
            hint: Some("The mirrored field: caption, message line, clear button.".to_string()),
            accept: Some(".csv,.json".to_string()),
        }
    }
}
```

La segunda caja de la tarjeta es el reemplazo lado a lado: el mismo input nativo oculto bajo un campo documentado.

## Accesibilidad

- El `<input type="file">` nativo es el elemento interactivo: está posicionado en absoluto para cubrir la caja con `opacity: 0`, así que es alcanzable por Tab, Enter y Espacio con las propias semánticas de selector de archivos del navegador. No hay elemento `label`, ni leyenda, ni `aria-label` en el marcado: el texto visible es un `<p>` fuera del input, y la tecnología de asistencia no obtiene nombre de él.
- El área que cubre es `pointer-events: none`, lo que mantiene el clic en el input; el glifo y el texto no son por lo tanto objetivos separados.
- El glifo de subida es un `Icon` sin alternativa textual, y las filas de vista previa son `div`s simples sin semántica de lista.
- El texto promete una soltada que el componente no maneja, lo cual es tanto un problema de redacción como de comportamiento: pase su propio `upload_text` si la promesa importa.
- No hay anuncio de error, de pista ni de ocupado: `on_error`, `Uploading` y `Error` son inalcanzables, y nada escribe `aria-live`.

## Componentes relacionados

- [HkFileField](./file-field.md) — el reemplazo: espejado, con leyenda, con una línea de mensaje y un botón de limpiar.
- [HkFilePickerField](./file-picker-field.md) — cuando el valor es una ruta en lugar de un archivo.
- [HkFileBrowserDialog](./file-browser-dialog.md) — cuando el archivo vive en un sistema de archivos remoto.
- [HkInput](./input.md) — el campo de texto simple, cuando no se está subiendo nada.

<!-- api:start -->
## API

### Rust

**Propiedades** — `FileUpload`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `multiple` | `bool` | `false` | — |
| `accept` | `String` | `""` | — |
| `max_size` | `usize` | `10485760` | — |
| `show_preview` | `bool` | `true` | — |
| `upload_text` | `String` | `"Click or drag file to upload".to_string()` | — |
| `class` | `String` | `""` | — |
| `style` | `String` | `""` | — |
| `on_files` | `Option<EventHandler<Vec<String>>>` | `None` | — |
| `on_error` | `Option<EventHandler<String>>` | `None` | — |

<!-- api:end -->
