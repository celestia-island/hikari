---
title: Franja de adjuntos
icon: paperclip
component:
  layer: layer2
  group: fields
  order: 140
  vue: HkAttachmentStrip
  rust: AttachmentStrip
---

# Franja de adjuntos

`HkAttachmentStrip` es la fila de adjuntos del compositor como pieza de presentación: mosaicos multimedia para imágenes y vídeos, chips compactos para todo lo demás, una superposición de progreso de subida y una fila de acciones centrada sobre velo oscuro (ojo de vista previa + X de eliminación) que aparece al pasar el ratón, al enfocar con el teclado o al fijar con un clic.

El anfitrión posee cada elemento y la subida. La franja dibuja la lista que recibe y solo pide dos cosas mediante eventos: `preview` informa de la pulsación del ojo (solo cuando el elemento está listo) y `remove` informa de la pulsación de la X (siempre). No sube nada, no modifica nada y no borra nada.

- Úsala donde el compositor acepte archivos y el estado de subida viva en el anfitrión —chat, correo, un formulario de informe— para que la fila de mosaicos, el progreso y las acciones sigan siendo una sola pieza estándar en vez de una fila dibujada a mano por producto.
- Para una imagen única y duradera con estados de carga y error, usa [HkImagePreview](./image-preview.md); para el visor a ventana completa que abre una vista previa, usa [HkImageViewer](./image-viewer.md).
- Para los controles en sí, esta pieza monta [HkIconButton](./icon-button.md) para el par de acciones y [HkProgressRing](./progress-ring.md) para el progreso de subida.

## Importar

```tsx
import { HkAttachmentStrip, type HkAttachmentStripItem } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // AttachmentStrip, AttachmentStripItem
use hikari_components::prelude::*; // rsx!, VNode, EventHandler
```

La forma Rust es una función simple, `AttachmentStrip(AttachmentStripProps { ... })`. Cualquier prop puede omitirse dentro de `rsx!`; `items` vale por defecto la franja vacía, así que un anfitrión puede renderizarla sin configurar nada.

## Primeros pasos

Pasa la lista desde el estado del anfitrión. El ojo solo informa; el anfitrión decide qué significa «previsualizar». La X informa del id, y un anfitrión que quiera borrar filtra su propia lista.

```hikari tsx
import { HkAttachmentStrip, type HkAttachmentStripItem } from "@celestia-island/hikari";
import { ref } from "vue";

const previewed = ref("");

export default {
  setup() {
    const items = ref<HkAttachmentStripItem[]>([
      { id: "photo", name: "photo.png", mediaType: "image/png", size: 1536, preview: "/photo.png" },
      { id: "clip", name: "clip.mp4", mediaType: "video/mp4", size: 2621440, preview: "/clip.mp4" },
      { id: "draft", name: "draft.png", mediaType: "image/png", size: 4096, preview: "/draft.png", progress: 40 },
      { id: "report", name: "report.pdf", mediaType: "application/pdf", size: 3221225472 },
    ]);

    return () => (
      <div style={{ display: "grid", gap: "12px", maxWidth: "560px" }}>
        <HkAttachmentStrip
          items={items.value}
          onPreview={(item: HkAttachmentStripItem) => { previewed.value = item.name; }}
          onRemove={(id: string) => { items.value = items.value.filter((entry) => entry.id !== id); }}
        />
        <p style={{ margin: 0, fontSize: "12px" }}>
          {previewed.value ? "Previewing " + previewed.value : "Click a tile to pin its actions, then press the eye."}
        </p>
      </div>
    );
  },
};
```

Sea cual sea el orden de la lista, la fila de acciones dibuja primero todos los mosaicos multimedia y después los chips de archivo. La banda de imágenes se mantiene estable y los archivos se rellenan detrás.

## Mosaicos multimedia y chips de archivo

Un elemento ocupa un mosaico multimedia cuando su `mediaType` empieza por `image/` o `video/` Y lleva una URL `preview`. Todo lo demás —incluido un tipo MIME multimedia sin vista previa— ocupa el chip de archivo compacto.

- El mosaico multimedia es un marco de 72 por 48 píxeles, borde redondeado y desbordamiento recortado. Las imágenes se dibujan como `<img>`; los vídeos como `<video muted playsinline preload="metadata">` bajo un velo negro centrado del 25 % con un glifo de reproducción de 16px.
- El chip de archivo es una fila en línea: el nombre (recortado a 140px) y el tamaño formateado en mono. Su altura mínima de 24px es justo lo que el escalón de icono de 16px necesita para su anillo de foco.
- Los tamaños vienen del auxiliar compartido `formatBytes`, así que un chip se lee `1.5 KiB`, `2.5 MiB`, `3.0 GiB` igual que el resto del kit de chat.

## Progreso y estado listo

`progress` va de 0 a 100; ausente o 100 significa listo. Mientras un elemento se está subiendo:

- el mosaico multimedia cubre el arte con un velo negro del 30 % y un anillo de progreso centrado de 20px (trazo 2);
- el chip de archivo muestra el anillo en línea de 14px antes del nombre;
- el ojo queda deshabilitado y nunca emite `preview`;
- la X de eliminación sigue activa y sigue emitiendo `remove`.

El estado listo es un umbral simple, no una máquina de estados: `(item.progress ?? 100) >= 100`. Un anfitrión que quiera un estado de error debe pintar su propia indicación y dejar la fila fuera de esa lógica.

## La fila de acciones

Cada mosaico lleva una fila de acciones: una superposición de mosaico completo (`position: absolute` más `inset: 0`) pintada con un velo negro del 55 %, con los dos botones centrados en ambos ejes y medio rem de separación. El par es siempre el mismo:

1. el ojo de vista previa (botón de icono fantasma), luego
2. la X de eliminación (botón de icono fantasma).

El escalón viene de la escalera de hikari, nunca del asiento: 24 en el mosaico multimedia de 48px y 16 en el chip de archivo. La hoja del asiento solo sobrescribe TINTA y LAVADO (`--hi-icon-button-icon-color`, `--hi-icon-button-icon-color-active`, `--hi-icon-button-bg-hover`, `--hi-icon-button-bg-active`), porque la fila es un velo oscuro. La caja, el glifo y el anillo de foco siguen siendo del botón de icono estándar, que nunca cambia de tamaño dentro de un mosaico.

## Revelado y fijado

En reposo la fila está en `opacity: 0` con `pointer-events: none`. Se vuelve visible e interactiva con cualquiera de estos disparadores:

- pasar el ratón por el mosaico (dispositivos con puntero);
- `:focus-within` (el foco del teclado alcanza el botón de eliminación aunque la fila esté transparente);
- el clic fijado de `.is-revealed` (los dispositivos táctiles no tienen hover).

Un clic en un mosaico lo fija; un segundo clic lo libera; al hacer clic en otro mosaico el fijado se mueve. Un clic en cualquier lugar fuera del componente lo borra, y que el elemento fijado salga de la lista también. Un clic que cae sobre la propia fila de acciones no debe rebotar hacia el fijado: un botón deshabilitado está en `pointer-events: none`, así que su pulsación apunta a la fila, y el gestor del mosaico ignora todo lo que hay dentro de `.hk-attachment-strip-actions`.

## El espejo Rust

`AttachmentStrip` es el espejo estático: los mismos mosaicos, el mismo orden de medios primero, el mismo par de acciones y las mismas superposiciones de progreso, sin subida ni estado. Renderiza la instantánea en reposo por defecto; pasa `force_revealed` para dibujar cada mosaico con `.is-revealed` (la instantánea revelada) para documentación, capturas y superficies solo táctiles.

```hikari rust
let items = vec![
    AttachmentStripItem::new("photo", "photo.png", "image/png", 1536).preview("/photo.png"),
    AttachmentStripItem::new("clip", "clip.mp4", "video/mp4", 2621440).preview("/clip.mp4"),
    AttachmentStripItem::new("draft", "draft.png", "image/png", 4096)
        .preview("/draft.png")
        .progress(40.0),
    AttachmentStripItem::new("report", "report.pdf", "application/pdf", 3221225472),
];
rsx! {
    div { style: "display:grid;gap:12px;max-width:560px",
        AttachmentStrip {
            items: items.clone(),
            force_revealed: false,
            class: String::new(),
        }
        AttachmentStrip {
            items: items,
            force_revealed: true,
            class: String::new(),
        }
    }
}
```

Diferencias con Vue (documentadas, no accidentales):

- `[D]` SIN MÁQUINA DE FIJADO NI DE HOVER. Vue posee `revealedId`, el escuchador de clic del documento y la coreografía de clic/clic exterior, y deja que el CSS revele la fila al pasar el ratón y al enfocar. El espejo no tiene estado por instancia: renderiza en reposo o con `force_revealed`; un anfitrión que quiera la fila interactiva dirige su propio estado.
- `[D]` EL GLIFO DEL OJO ES MARCADO INTERNO. hikari-icons no tiene miembro Eye; el espejo monta el mismo marcado lucide de ojo mediante `dangerous_inner_html` dentro del slot del botón de icono (el precedente de HkPasswordSurface).
- `[D]` LOS TAMAÑOS DE ARCHIVO siguen las cadenas `formatBytes` de Vue; el formateo de Rust redondea los empates decimales al par, mientras que `toFixed` de JavaScript redondea lejos de cero (mismo texto en toda entrada no dudosa).
- `[D]` SIN CONTROL DE ELEMENTOS DE MEDIOS. El espejo escribe el marcado `<img>` y `<video>` y nunca se suscribe a eventos de carga o metadatos: el anfitrión posee las fuentes y la subida.

## Accesibilidad

- Ambos botones llevan nombres localizados: `hikari::attachmentStrip.preview` («Vista previa») y `hikari::attachmentStrip.remove` («Eliminar»). El ojo es un botón `disabled` real durante la subida, así que la tecnología de asistencia lo anuncia no disponible; el botón de eliminación sigue activo.
- Quien navega con teclado llega al par mediante `:focus-within`, que revela la fila sin hover. Los botones conservan el anillo de foco del botón de icono estándar.
- El texto alternativo de la imagen es el nombre del elemento. El marco del vídeo es adorno de vista previa decorativo: el par de acciones lleva los nombres y el anfitrión aporta cualquier texto visible de duración o estado.
- Los anillos de progreso son `role="progressbar"` con un `aria-valuenow` de `HkProgressRing`, así que un elemento que se está subiendo anuncia su porcentaje en vez de ser un velo mudo.

## Componentes relacionados

- [HkImagePreview](./image-preview.md) — el mosaico de imagen único y duradero con estados de carga y error.
- [HkImageViewer](./image-viewer.md) — la superficie a ventana completa en la que puede abrirse una vista previa.
- [HkIconButton](./icon-button.md) — el botón de icono estándar que monta el par de acciones.
- [HkProgressRing](./progress-ring.md) — el anillo detrás de la superposición de progreso de subida.

<!-- api:start -->
## API

### Vue

**Propiedades**

| Nombre | Tipo | Predeterminado | Obligatorio |
| --- | --- | --- | --- |
| `items` | `Array as PropType<HkAttachmentStripItem[]>` | `() => []` | — |

**Eventos**

| Evento | Argumento |
| --- | --- |
| `preview` | `HkAttachmentStripItem` |
| `remove` | `string` |

### Rust

**Propiedades** — `AttachmentStrip`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `items` | `Vec<AttachmentStripItem>` | `[]` | Attachment rows — parent-owned upload state (Vue: `items`). |
| `force_revealed` | `bool` | `false` | Pin every tile action row open (Vue: hover / focus / the click pin; the mirror has no state, so this is the revealed snapshot). |
| `class` | `String` | `""` | Host class appended after `.hk-attachment-strip`. |
| `on_preview` | `Option<EventHandler<AttachmentStripItem>>` | `None` | The eye was pressed on a READY item (Vue: `preview` emit). |
| `on_remove` | `Option<EventHandler<String>>` | `None` | The X was pressed (Vue: `remove` emit; fires regardless of readiness). |

<!-- api:end -->
