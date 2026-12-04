---
title: ImageLightbox Lightbox de imagen
icon: expand
component:
  layer: layer2
  group: dialogs
  order: 70
  vue: HkImageLightbox
  rust: ImageLightbox
---

# ImageLightbox Lightbox de imagen

`HkImageLightbox` es el visor inmersivo a pantalla completa para una sola imagen: la superficie que hay detrás de un clic para ampliar de una miniatura. Es un «modal especial» construido enteramente con piezas estándar: el marco de [Modal](./modal.md), abierto con `closable: false`, que aloja un visor de imagen más un chip flotante de cerrar sobre un escenario que llena la ventana.

- Recurra a él cuando el usuario haya pedido ver la imagen misma: ampliar más allá de la disposición, desplazarse por una captura. Para una imagen genérica de toda la aplicación en lugar de un elemento, [Modal](./modal.md) es el host más explícito: dice por qué está ahí la imagen.
- El visor de dentro posee la cámara; esta página solo cubre el marco, su cromo y su contrato de descarte.
- El `ImageLightbox` de Rust es el mismo marco en forma de componente, renderizando **en su sitio**: una instantánea pinta el estado abierto de forma estática, y la cámara es una estructura de props `viewer` controlada en lugar de estado interno.

## Importación

```tsx
import { HkImageLightbox } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // ImageLightbox
use hikari_components::prelude::*; // ImageLightboxProps, ImageViewerProps, rsx!, VNode, EventHandler
```

La forma en Rust es una función simple, `ImageLightbox(ImageLightboxProps { … })`. Dentro de `rsx!` toda prop puede omitirse; `open` vale `false` por defecto y un lightbox cerrado no renderiza nada en absoluto.

## Estado abierto y las dos vías de descarte

`modelValue` es el único estado en Vue (`open` en Rust). El chip ✕ emite `update:modelValue` con `false`; nada más lo hace. A diferencia de [Modal](./modal.md) el marco se abre con `closable={false}`, así que la máscara y el propio manejador de Escape del marco quedan inertes: un toque perdido en la zona oscura alrededor de la imagen no descartará el visor.

Vue lo empareja con un escucha `keydown` a nivel de `window` instalado mientras `modelValue` es verdadero y retirado al cerrar y al desmontar. Comprueba `event.defaultPrevented` antes de actuar, así que un control anidado que ya consumió Escape lo conserva: la misma regla de precedencia que documenta [Modal](./modal.md).

**[D]** La forma de Rust no tiene ningún escucha global de página: la capa de plataforma solo expone escuchas con alcance de elemento, y no hay gancho de desmontaje para retirar uno a nivel de ventana. `on_close` transporta por lo tanto solo la ✕, y un host de Rust cierra con Escape desde su propia superficie.

```hikari tsx
import { HkImageLightbox } from "@celestia-island/hikari";

export default () => (
  <HkImageLightbox
    modelValue
    src="/media/screenshot-wide.svg"
    alt="Settings panel with the theme picker open"
    onUpdate:modelValue={() => {}}
  />
);
```

```hikari rust
rsx! {
    ImageLightbox {
        open: true,
        src: "/media/screenshot-wide.svg".to_string(),
        alt: "Settings panel with the theme picker open".to_string(),
    }
}
```

Ambas tarjetas pintan el marco abierto de forma estática: una instantánea nunca ejecuta la vía de cierre, así que el chip ✕ solo se pinta ahí. En la tarjeta TSX nada responde a la pulsación mientras se renderiza la instantánea; cablee `onUpdate:modelValue` a un `ref` (véase el ejemplo de interacción) y el chip y Escape lo cierran ambos.

## El marco: ancho, disposición inmersiva y el chip de cerrar

El marco es [Modal](./modal.md) con `contentClass="hk-image-lightbox"` (Rust: `content_class`), `width="min(96vw, 80rem)"`, sin fila de título y con `surfaceTitle` fijado en el «Image viewer» localizado: una superficie sin cabecera sigue necesitando un nombre accesible. La hoja aplana la cadena de cuerpo del modal a flex puro para que el escenario llene la ventana, y la clase de escenario `hk-image-lightbox-stage` aloja el visor y el chip de cerrar.

El chip lleva dos conjuntos de clases a la vez: el cromo compartido `.hk-window-close` y la clase propia de colocación y tinta del lightbox, `hk-image-lightbox-close`. Su tinta viene de [IconButton](./icon-button.md) (32px, fantasma); el glifo es `close` a 16px. No hay ninguna ✕ en una cabecera (ausente), porque el modal no es cerrable.

**[D]** La forma de Rust no toma ninguna costura `class`: la clase de cromo inmersivo tiene que viajar en el marco del modal y Vue hace lo mismo codificado, así que re-estilizar pasa por las variables propias de la hoja o por las props del `viewer` anidado, nunca por una clase del host.

```hikari tsx
import { HkImageLightbox } from "@celestia-island/hikari";

export default () => (
  <HkImageLightbox
    modelValue
    src="/media/chart-quarterly.svg"
    alt="Quarterly revenue by region"
    onUpdate:modelValue={() => {}}
  />
);
```

```hikari rust
rsx! {
    ImageLightbox {
        open: true,
        src: "/media/chart-quarterly.svg".to_string(),
        alt: "Quarterly revenue by region".to_string(),
    }
}
```

El marco es idéntico en las dos tarjetas: un escenario oscuro a pantalla completa con la imagen ajustada y el chip de cerrar flotando cerca de la esquina superior del borde en línea final. Lo que hace la cámara dentro es la sección siguiente.

## El visor bajo el marco, y quién posee la cámara

Vue codifica `<HImageViewer src alt />` y deja que el visor posea su cámara: el zoom, el desplazamiento y el estado de carga viven dentro de él. El espejo de Rust no puede hacer eso —un componente de esta versión no tiene estado por instancia— así que `ImageViewerProps` viaja como **prop controlada**. `ImageLightboxProps.viewer` transporta la cámara (`scale`, desplazamientos, marca de arrastre), las marcas de carga y los pasos de gesto; el lightbox monta el visor con su propio `src` / `alt` inyectados encima, así que el lightbox sigue siendo la única imagen que monta.

Eso también significa que el espejo no puede recargar la imagen por sí mismo: `viewer.loading` vale `true` por defecto (el estado previo a la carga de Vue), y un host que quiera que el indicador desaparezca escribe `viewer: ImageViewerProps { loading: false, ..Default::default() }`. Una instantánea muestra el estado que describan las props: la primera tarjeta de arriba es previa a la carga, la de abajo es una imagen cargada y ampliada.

```hikari tsx
import { HkImageLightbox } from "@celestia-island/hikari";
import { ref } from "vue";

const open = ref(true);

export default () => (
  <div>
    <button type="button" onClick={() => { open.value = true; }}>Open viewer</button>
    <HkImageLightbox
      modelValue={open.value}
      src="/media/floor-plan.svg"
      alt="Floor plan of the second storey"
      onUpdate:modelValue={(value: boolean) => { open.value = value; }}
    />
  </div>
);
```

```hikari rust
rsx! {
    ImageLightbox {
        open: true,
        src: "/media/floor-plan.svg".to_string(),
        alt: "Floor plan of the second storey".to_string(),
        viewer: ImageViewerProps {
            loading: false,
            ..Default::default()
        },
    }
}
```

La tarjeta TSX abre un visor real (pulse «Open viewer», y después la ✕ o Escape lo cierra); su visor carga la imagen él mismo y posee el zoom. La tarjeta de Rust declara el mismo marco en su estado cargado y deja la cámara en el ajuste de reposo: la superficie de props propia del visor (cámara, desplazamientos, marcas de carga) se documenta en `packages/components/src/display/image_viewer.rs`.

## Interacción

El ejemplo interactivo guarda la marca de abierto en un `ref`; `update:modelValue` es el único canal de salida del componente, así que el host decide siempre si la imagen está en pantalla. El lado de Rust de esta tarjeta es la forma declarativa de arriba: una instantánea no ejecuta ningún manejador.

```hikari tsx
import { HkImageLightbox } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const open = ref(false);
const row: CSSProperties = { display: "flex", gap: "12px", alignItems: "center" };

export default () => (
  <div style={row}>
    <button type="button" onClick={() => { open.value = true; }}>Enlarge</button>
    <span>Click the ✕ or press Escape to return.</span>
    <HkImageLightbox
      modelValue={open.value}
      src="/media/poster.svg"
      alt="Launch poster"
      onUpdate:modelValue={(value: boolean) => { open.value = value; }}
    />
  </div>
);
```

<!-- api:start -->
## API

### Vue

**Propiedades**

| Nombre | Tipo | Predeterminado | Obligatorio |
| --- | --- | --- | --- |
| `src` | `String` | — | ✓ |
| `alt` | `String` | `""` | — |
| `modelValue` | `Boolean` | — | ✓ |

**Eventos**

| Evento | Argumento |
| --- | --- |
| `update:modelValue` | `boolean` |

### Rust

**Propiedades** — `ImageLightbox`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `src` | `String` | `""` | Image URL (Vue: `src`, required there; empty string = unset). |
| `alt` | `String` | `""` | Alternate text (Vue default `""`). |
| `open` | `bool` | `false` | Controlled open state (Vue: `modelValue`). |
| `viewer` | `ImageViewerProps` | `Default::default()` | The bundled viewer's props (camera, load flags, gesture pass-throughs). |
| `on_close` | `Option<EventHandler<()>>` | `None` | The user asked to close (✕). |

<!-- api:end -->

## Accesibilidad

- El marco es `role="dialog"` con `aria-modal="true"` y su `aria-label` es el «Image viewer» localizado (`surfaceTitle` en Vue, la misma cadena en Rust): un lightbox no tiene título visible, así que esa etiqueta es el único nombre.
- El chip de cerrar es un botón real con `aria-label` «Close» (localizado). Es el único verbo alcanzable con teclado dentro del marco; [IconButton](./icon-button.md) le da el anillo de foco.
- La máscara es inerte por construcción: con `closable={false}` no es una vía de descarte, así que un toque de puntero alrededor de la imagen es un no-op tanto para usuarios de teclado como de puntero.
- El foco de Tab se mueve al marco al abrir y vuelve al abridor al cerrar: eso es la trampa de foco de [Modal](./modal.md), no código propio de este componente. En Rust no hay trampa ni gestión de foco: el host coloca el foco y lo restaura.
- `alt` es obligatorio en Vue y vale `""` por defecto en Rust. Pase la frase que un lector vidente tomaría de la imagen; un `alt` vacío solo es correcto para una imagen puramente decorativa, y un lightbox abierto directamente desde una miniatura normalmente tiene el propio alt de la miniatura que reutilizar.

## Componentes relacionados

- [Modal](./modal.md) — el marco sobre el que se construye esta superficie, con la trampa de foco y la banda de z.
- [Image](./image.md) — la imagen en línea, y el punto de entrada para las props propias del visor.
- [IconButton](./icon-button.md) — el cromo y la tinta del chip de cerrar.
- [Drawer](./drawer.md) — la alternativa acoplada al borde cuando el visor no debe cubrir la página.
