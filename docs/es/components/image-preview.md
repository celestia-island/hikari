---
title: Image Preview Previsualización de imagen
icon: images
component:
  layer: layer2
  group: fields
  order: 130
  vue: HkImagePreview
  rust: ImagePreview
---

# Image Preview Previsualización de imagen

`HkImagePreview` es el mosaico de miniatura con sus tres estados incorporados: un marcador de posición con brillo e indicador mientras la imagen carga, la imagen misma una vez cargada, y un panel de imagen rota con un botón Retry cuando falla. Con `zoomable` (activo por defecto) el mosaico es un botón que abre la vista a tamaño completo, y todo el mosaico lleva el recurso de ampliar solo cuando los píxeles están realmente arriba.

- Recurra a él allí donde una miniatura pueda fallar —URLs remotas, subidas de usuario, fondos de tema— para que una imagen rota se degrade a un panel honesto en lugar de una caja vacía.
- Para una imagen que simplemente forma parte de la disposición (un avatar, un logotipo) use [HkImage](./image.md); para un visor a ventana completa sobre una galería, use [HkImageLightbox](./image-lightbox.md).
- Vue incluye su propio lightbox dentro del mosaico; el espejo de Rust informa de la petición en su lugar: véanse las notas `[D]` de abajo.

## Importación

```tsx
import { HkImagePreview, type ImagePreviewObjectFit } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // ImagePreview, ImagePreviewStatus, ImagePreviewObjectFit
use hikari_components::prelude::*; // rsx!, VNode, EventHandler
```

La forma en Rust es una función simple, `ImagePreview(ImagePreviewProps { … })`. Dentro de `rsx!` toda prop puede omitirse; `src` y `alt` valen aquí cadenas vacías por defecto, porque las props de Rust deben ser construibles sin argumentos (Vue declara `src` como obligatoria).

`[D]` Los estados son controlados en Rust. Vue guarda `status` y el `attempt` de reintento en refs; tairitsu 0.5.22 no tiene estado de componente por instancia, así que el espejo toma `status: ImagePreviewStatus` como prop, informa de los propios eventos `load` / `error` de la imagen mediante `on_load` / `on_error`, y deja que el host lo cambie.

## Carga, cargado y error

El estado inicial es `loading`: el `<img>` está montado pero marcado `.is-pending` (atenuado), y la superposición muestra el pequeño indicador sobre el esqueleto que dibuja la hoja. En `load` el mosaico pasa a `loaded`: cae la clase pendiente y, con `zoomable` activo, el mosaico pasa a `role="button"` con `tabindex="0"`. En `error` el `<img>` se quita del árbol por completo, así que un reintento no puede ser una repetición del elemento roto: el glifo de imagen rota, el texto localizado «Couldn't load image» y un botón Retry fantasma lo sustituyen, y el emit `error` se dispara una vez por fallo.

`ratio` es un valor `aspect-ratio` de CSS que da forma al mosaico (`16 / 9` por defecto) y `objectFit` es `cover` (el predeterminado) o `contain`. Un cambio de `src` reinicia el estado a `loading`; un mosaico con `zoomable` falso nunca pasa a botón y nunca abre nada.

```hikari tsx
import { HkImagePreview } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "12px", maxWidth: "560px" };

export default () => (
  <div style={row}>
    <HkImagePreview
      src="https://picsum.photos/seed/atlas/640/360"
      alt="Atlas cover"
      ratio="16 / 9"
      onError={() => {}}
      onOpen={() => {}}
    />
    <HkImagePreview
      src="https://picsum.photos/seed/atlas/640/360"
      alt="Contained, not zoomable"
      ratio="1 / 1"
      objectFit="contain"
      zoomable={false}
    />
    <HkImagePreview src="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7" alt="One transparent pixel" ratio="4 / 3" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;grid-template-columns:repeat(3,1fr);gap:12px;max-width:560px",
        ImagePreview {
            src: "https://picsum.photos/seed/atlas/640/360".to_string(),
            alt: "Atlas cover".to_string(),
            status: ImagePreviewStatus::Loaded,
        }
        ImagePreview {
            src: "https://picsum.photos/seed/atlas/640/360".to_string(),
            alt: "Contained, not zoomable".to_string(),
            ratio: "1 / 1".to_string(),
            object_fit: ImagePreviewObjectFit::Contain,
            zoomable: false,
            status: ImagePreviewStatus::Loaded,
        }
        ImagePreview {
            src: String::new(),
            alt: "Broken source".to_string(),
            ratio: "4 / 3".to_string(),
            status: ImagePreviewStatus::Error,
        }
    }
}
```

La tarjeta de Rust se pinta a partir de las props que se le pasan: las dos primeras son `Loaded` (la primera es también un botón, la segunda no), la tercera es `Error` y muestra el panel de reintento sin ningún `<img>` en absoluto. Nada se descarga mientras se renderiza y ningún manejador corre, que es exactamente lo que hace determinista la instantánea.

## Reintentar, y el canal de recarga

En Vue, Retry reinicia el estado a `loading` y sube un contador `attempt` interno; el `<img>` lleva como clave `src` más ese contador, así que se destruye y se vuelve a crear, lo que hace que el navegador vuelva a pedir la URL en lugar de repetir el fallo cacheado. Ese detalle importa: reintentar tras un fallo de red transitorio solo funciona porque el elemento es nuevo.

`[D]` tairitsu no tiene diff de hijos con clave para forzar esa recreación, así que el espejo toma `attempt` como prop y añade un parámetro de consulta `hk-retry` a la URL: la misma intención de «pedirla de verdad otra vez», visible en el DOM. Las URLs opacas (`data:`, `blob:`, un fragmento `#` suelto) no pueden llevar consulta y se dejan intactas, así que una URL `data:` no puede reintentarse por este canal. `on_retry` informa de la pulsación; el host sube `attempt` y vuelve a poner `status` en `loading`.

```hikari rust
rsx! {
    div { style: "display:grid;grid-template-columns:repeat(2,1fr);gap:12px;max-width:420px",
        ImagePreview {
            src: "https://picsum.photos/seed/atlas/640/360".to_string(),
            alt: "First attempt".to_string(),
            status: ImagePreviewStatus::Loaded,
            attempt: 0,
        }
        ImagePreview {
            src: "https://picsum.photos/seed/atlas/640/360".to_string(),
            alt: "Retried".to_string(),
            status: ImagePreviewStatus::Error,
            attempt: 2,
        }
    }
}
```

El segundo mosaico muestra el panel de error, y la URL que *pediría* es el `src` más `&hk-retry=2`: el estado de error oculta el `<img>`, así que el parámetro solo se ve cuando el host vuelve a cambiar `status`. `ratio` se pasa como valor CSS en crudo, y uno vacío omite del todo el atributo style (Vue no renderiza ninguna declaración para `aspect-ratio: ""`).

## Interacción

Hacer clic en un mosaico cargado y con zoom abre el lightbox incluido en Vue y emite `open`; Enter y Espacio hacen lo mismo desde el teclado, y ambos llaman primero a `preventDefault`. La tarjeta de abajo guarda el estado de zoom en el padre para que el emit sea visible: el mosaico mismo solo pide.

```hikari tsx
import { HkImagePreview } from "@celestia-island/hikari";
import { ref } from "vue";

const opened = ref(0);

export default () => (
  <div style={{ display: "grid", gap: "12px", maxWidth: "420px" }}>
    <HkImagePreview
      src="https://picsum.photos/seed/atlas/640/360"
      alt="Atlas cover"
      ratio="16 / 9"
      onOpen={() => { opened.value += 1; }}
      onError={() => {}}
    />
    <p style={{ margin: 0, fontSize: "12px" }}>Opened {opened.value} time(s) — click the tile, or focus it and press Enter.</p>
  </div>
);
```

`[D]` El mosaico de Rust no monta un lightbox: un espejo no puede poseer el estado `lightboxOpen` que Vue guarda junto al mosaico. Ambas vías protegidas (clic y Enter/Espacio, cada una condicionada a `zoomable && status == Loaded`) informan mediante `on_open`, y su host monta [HkImageLightbox](./image-lightbox.md) con su propio `open`. El cromo propio del mosaico —cursor, `role`, `tabindex`, `aria-label`, anillo de foco— no cambia.

## Accesibilidad

- El mosaico solo pasa a botón cuando de verdad puede ampliarse: `role="button"`, `tabindex="0"` y el nombre accesible de la clave de i18n `hikari::imagePreview.enlarge` («View larger») están presentes en el estado `loaded` con `zoomable` activo, y ausentes en caso contrario. El espejo de Rust los emite con la misma guarda, así que un mosaico `zoomable: false` no deja ni rol, ni parada de tabulación, ni nombre.
- Enter y Espacio se manejan explícitamente en el mosaico y ambos hacen `preventDefault` antes de abrir, para que el navegador no desplace además la página con Espacio.
- `alt` es la alternativa textual de la imagen y debe ser significativa: el nombre del mosaico es la etiqueta «View larger», pero el `<img>` de dentro sigue llevando `alt` para la tecnología de asistencia. Un `alt` vacío hace la imagen decorativa y deja solo el nombre del botón.
- Los cambios de estado son visibles, no hablados: el indicador y el panel de error no llevan `aria-live`, así que un fallo de carga solo se anuncia si el usuario ya está explorando el mosaico. Anuncie los fallos usted mismo (un toast o una línea de estado) cuando importen.
- Retry es un botón real dentro del mosaico: alcanzable con Tab cuando el mosaico muestra el estado de error, momento en que el mosaico ya no es un botón.

## Componentes relacionados

- [HkImage](./image.md) — el elemento de imagen simple, cuando no hay cromo de carga ni de error que poseer.
- [HkImageLightbox](./image-lightbox.md) — el visor a tamaño completo al que el mosaico de Rust entrega su `on_open`.
- [HkFileField](./file-field.md) — el campo que elige el archivo que luego muestra una previsualización de imagen.
- [HkSkeleton](./skeleton.md) — la primitiva de marcador de posición tras el estado de carga.
- [HkSpinner](./spinner.md) — el pequeño indicador que dibuja la superposición de carga.
- [HkSliderField](./slider-field.md) — la fila viva de la familia de campos, cuando la previsualización está junto a un editor.

<!-- api:start -->
## API

### Vue

**Propiedades**

| Nombre | Tipo | Predeterminado | Obligatorio |
| --- | --- | --- | --- |
| `src` | `String` | — | ✓ |
| `alt` | `String` | `""` | — |
| `ratio` | `String` | `"16 / 9"` | — |
| `zoomable` | `Boolean` | `true` | — |
| `objectFit` | `String as PropType<ImagePreviewObjectFit>` | `"cover"` | — |

**Eventos**

| Evento | Argumento |
| --- | --- |
| `open` | — |
| `error` | — |

### Rust

**Propiedades** — `ImagePreview`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `src` | `String` | `""` | Image URL (Vue: `src`, required there; empty string = unset). |
| `alt` | `String` | `""` | Alternate text (Vue default `""`). |
| `ratio` | `String` | `IMAGE_PREVIEW_DEFAULT_RATIO.to_string()` | CSS aspect-ratio value shaping the tile (Vue default `"16 / 9"`). |
| `zoomable` | `bool` | `true` | Click / Enter / Space open the enlarge affordance (Vue default true). |
| `object_fit` | `ImagePreviewObjectFit` | `ImagePreviewObjectFit::Cover` | `object-fit` for the thumbnail (Vue default `cover`). |
| `status` | `ImagePreviewStatus` | `ImagePreviewStatus::Loading` | Load state (Vue's internal `status` ref; controlled here). |
| `attempt` | `u32` | `0` | Retry counter (&#91;D&#93; reload channel): 0 requests `src` verbatim, later values append a `hk-retry` query parameter. |
| `class` | `String` | `""` | Host class appended after the `.hk-image-preview*` family. |
| `on_load` | `Option<EventHandler<()>>` | `None` | The image finished loading (the host flips `status` to loaded). |
| `on_error` | `Option<EventHandler<()>>` | `None` | The image failed (the host flips `status` to error). |
| `on_retry` | `Option<EventHandler<()>>` | `None` | Retry pressed (the host resets `status` and bumps `attempt`). |
| `on_open` | `Option<EventHandler<()>>` | `None` | The tile asked to enlarge (Vue's `open` emit; the host mounts the lightbox — see the header's &#91;D&#93;). |

<!-- api:end -->
- [HkFilePickerField](./file-picker-field.md) — una página hermana de la familia de campos con la misma superficie de dos lados.
- [HkFileBrowserDialog](./file-browser-dialog.md) — una página hermana de la familia de campos con la misma superficie de dos lados.
