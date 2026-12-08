---
title: Carga de archivos
icon: upload
component:
  layer: layer2
  group: fields
  order: 100
  vue: HkFileUpload
  rust: FileUpload
---

# File Upload

`HkFileUpload` en Vue y `FileUpload` en Rust son el mismo componente: una caja discontinua alrededor de un `<input type="file">` nativo transparente, con un glifo de subida, una línea de texto y una lista opcional de los nombres elegidos. La caja es el área de impacto, el input de debajo es el control, y el único comportamiento que tiene cualquiera de las dos mitades es la ruta de cambio: una pulsación abre el selector del navegador y los nombres informados vuelven como el valor crudo del input, dividido por comas. Ambas mitades toman los mismos nueve campos, y ambas deliberadamente **no** manejan una soltada (véase «Estado, y la soltada que se retiró»).

- Cuando la caja necesita comportarse como un campo —una leyenda, una línea de mensaje, un botón de limpiar, nombres de hoja recuperados de la ruta falsa del selector—, recurra a [HkFileField](./file-field.md); cubre el mismo input con cromo de campo real en ambas mitades.
- Cuando el valor es una cadena de ruta en lugar de un archivo, use [HkFilePickerField](./file-picker-field.md).
- Cuando el archivo vive en un sistema de archivos remoto, use [HkFileBrowserDialog](./file-browser-dialog.md).

## Importación

```tsx
import { HkFileUpload } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // FileUpload, FileUploadStatus
use hikari_components::prelude::*; // FileUploadProps, rsx!, VNode, EventHandler
```

La forma en Rust es una función simple, `FileUpload(FileUploadProps { … })`, y todo campo puede omitirse dentro de `rsx!`. No toma `id`, ni `label`, ni línea de mensaje: el texto dentro de la caja es `uploadText` / `upload_text`, y los únicos canales de reporte son `onFiles` / `on_files` y el `onError` / `on_error` declarado pero sin uso. La ortografía de Vue es la forma camel de los campos de Rust: `maxSize`, `showPreview`, `uploadText`, `onFiles`, `onError`.

## La caja, el envoltorio y el texto

La caja es `.hk-file-upload` (un borde discontinuo de 2px, 2rem de relleno, contenido centrado) dentro de un `.hk-file-upload-wrapper` que ocupa todo el ancho. `class` y `style` aterrizan en ese **envoltorio**, no en la caja discontinua, así que un skin de host alcanza la caja mediante un selector de descendiente. Dentro están el glifo de subida, la línea `uploadText` y —mientras `showPreview` está activo y se han registrado nombres— una fila `.hk-file-upload-file` por nombre.

`accept` es una cadena simple que se pasa directamente al input nativo (vacía por defecto, lo que significa sin filtro: no hay validación en ninguna de las dos mitades), y `multiple` se reenvía al input. `maxSize` (10 MB por defecto) se declara en ambas mitades y **nunca se compara**: nada en ninguno de los dos componentes mide un archivo, así que un host que necesite un límite lo comprueba en su propio manejador `onFiles`.

El texto predeterminado es el literal inglés del propio crate en ambos lados (`"Click or drag file to upload"`), no una clave de catálogo, así que es tarea de quien llama pasar un `uploadText` traducido, y juicio suyo si la frase debería prometer siquiera un arrastre.

```hikari tsx
import { HkFileUpload } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "12px", maxWidth: "420px" };

export default () => (
  <div style={frame}>
    <HkFileUpload accept=".csv,.json" multiple uploadText="Click or drag a CSV export" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;max-width:420px",
        FileUpload {
            accept: ".csv,.json".to_string(),
            multiple: true,
            upload_text: "Click or drag a CSV export".to_string(),
        }
    }
}
```

La tarjeta es un fotograma fijo, así que la lista de vista previa no aparece: los nombres los registra el manejador de cambio, y una instantánea nunca ejecuta uno.

## La ruta de cambio y la lista de vista previa

El input transparente cubre la caja —posicionado en absoluto, `opacity: 0`, `cursor: pointer`— y el área visible de debajo es `pointer-events: none`, así que una pulsación en cualquier punto de la caja cae en el input y abre el selector. Cuando llega el valor, ambas mitades hacen lo mismo: dividir por comas, recortar cada parte, descartar las vacías, guardar la lista, informar de ella mediante `onFiles` / `on_files` y fijar el estado en `Success`. Un valor vacío retorna pronto: nada registrado, nada informado.

Las cadenas informadas son exactamente lo que contenía el `value` del input: la ruta falsa del navegador (`C:\fakepath\\…` en algunas plataformas, un nombre con prefijo de directorio en otras), no nombres de hoja. Un host que necesite solo los nombres debería analizarlas, que es lo que [HkFileField](./file-field.md) hace por usted.

```hikari tsx
import { HkFileUpload } from "@celestia-island/hikari";
import { ref, type CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "8px", maxWidth: "420px" };
const readout: CSSProperties = { margin: 0, fontSize: "12px", opacity: 0.7 };

export default {
  setup() {
    const reported = ref<string[]>([]);

    return () => (
      <div style={frame}>
        <HkFileUpload
          multiple
          onFiles={(files: string[]) => {
            reported.value = files;
          }}
        />
        <p style={readout}>Reported: {reported.value.length}</p>
      </div>
    );
  },
};
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:8px;max-width:420px",
        FileUpload {
            multiple: true,
            on_files: Some(EventHandler::new(|files: Vec<String>| {
                let _ = files;
            })),
        }
        p { style: "margin:0;font-size:12px;opacity:0.7", "Reported: 0" }
    }
}
```

La mitad de Rust es una instantánea, así que el manejador se declara y nunca se llama; la mitad de Vue está en vivo y el recuento mostrado se actualiza cuando se elige un archivo.

## Estado, y la soltada que se retiró

`FileUploadStatus` tiene cinco variantes —`Idle` (la predeterminada), `Dragging`, `Uploading`, `Success` y `Error`— y cada una se asigna a una clase modificadora en la caja (`.hk-file-upload-dragging`, `-uploading`, `-success`, `-error`). Solo una la escribe alguna de las dos mitades: un change no vacío fija `Success`. `Dragging`, `Uploading`, `Error` y `onError` / `on_error` son superficie declarada que **ninguna ruta de código escribe** — y ningún prop expone el estado: la bandera es privada en las dos mitades, así que un host no puede manejar estos estados por la superficie declarada en absoluto. Las variantes y las clases modificadoras siguen ahí para conservar su forma estable. Trátelas como inalcanzables hasta que algo más las fije.

La soltada está deliberadamente ausente en ambas mitades, y el razonamiento merece conocerse porque el texto todavía la promete. La caja solía vincular `dragover` / `dragleave` / `drop`, pero el pegamento del navegador encamina todos los eventos `drag*` por un canal genérico cuya carga lleva solo la cadena de tipo: los manejadores tipados nunca se ejecutaban, y `DataTransfer.files` —la única fuente de nombres soltados— no está en ese canal en absoluto. Restaurar solo el resalte fue rechazado, porque una zona que invita a una soltada que no puede cumplir anuncia un recurso que el componente no puede satisfacer, y aceptar la soltada significaría tragarse el comportamiento predeterminado del navegador (navegar al archivo soltado) para descartar en silencio el archivo del usuario. Elegir archivos sigue funcionando: el evento `change` del input es un canal tipado.

```hikari tsx
import { HkFileUpload } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "12px", maxWidth: "420px" };

export default () => (
  <div style={frame}>
    <HkFileUpload showPreview={false} uploadText="Choose the signed pages" />
    <HkFileUpload uploadText="Attach the manifest" showPreview />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;max-width:420px",
        FileUpload {
            upload_text: "Choose the signed pages".to_string(),
            show_preview: false,
        }
        FileUpload {
            upload_text: "Attach the manifest".to_string(),
            show_preview: true,
        }
    }
}
```

Con `showPreview: false` la caja conserva solo el glifo y la línea, que es la forma que hay que usar cuando la lista vive fuera del componente.

## Accesibilidad

- El `<input type="file">` nativo es el elemento interactivo: cubre la caja con `opacity: 0`, así que es alcanzable por Tab, Enter y Espacio con las propias semánticas de selector de archivos del navegador.
- No hay elemento `label`, ni leyenda, ni `aria-label` en el marcado de ninguna de las dos mitades. El texto visible es un `<p>` fuera del input, así que la tecnología de asistencia no obtiene **ningún nombre** para el control: empareje la caja con su propio `<label for>` visible o con un `aria-label`.
- El área cubierta es `pointer-events: none`, lo que mantiene la pulsación en el input; el glifo y el texto no son por lo tanto objetivos separados.
- El glifo es decorativo: la mitad de Vue lo marca `aria-hidden="true"`, la mitad de Rust pasa la misma clase y tamaño a `Icon` sin etiqueta. Las filas de vista previa son `div`s simples sin semántica de lista.
- El texto predeterminado promete una soltada que el componente no maneja. Eso es un problema de redacción tanto como de comportamiento: pase su propio `uploadText` si la promesa importa.
- No hay anuncio de error, de pista ni de ocupado: `onError` y las variantes `Uploading` y `Error` son inalcanzables, y nada escribe `aria-live`.

<!-- api:start -->
## API

### Vue

**Propiedades**

| Nombre | Tipo | Predeterminado | Obligatorio |
| --- | --- | --- | --- |
| `multiple` | `Boolean` | `false` | — |
| `accept` | `String` | `""` | — |
| `maxSize` | `Number` | `10485760` | — |
| `showPreview` | `Boolean` | `true` | — |
| `uploadText` | `String` | `"Click or drag file to upload"` | — |
| `class` | `String` | `""` | — |
| `style` | `String` | `""` | — |
| `onFiles` | `Function as PropType<(files: string[]) => void>` | `undefined` | — |
| `onError` | `Function as PropType<(message: string) => void>` | `undefined` | — |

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

## Componentes relacionados

- [HkFileField](./file-field.md) — el mismo input con una leyenda, una línea de mensaje y un botón de limpiar.
- [HkFilePickerField](./file-picker-field.md) — cuando el valor es una ruta en lugar de un archivo.
- [HkFileBrowserDialog](./file-browser-dialog.md) — cuando el archivo vive en un sistema de archivos remoto.
- [HkInput](./input.md) — el campo de texto simple, cuando no se está subiendo nada.
