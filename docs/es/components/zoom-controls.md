---
title: Controles de zoom
icon: maximize-2
component:
  layer: layer3
  group: media-viewer
  order: 190
  vue: HkZoomControls
  rust: ZoomControls
---

# ZoomControls

`HkZoomControls` en Vue y `ZoomControls` en Rust son el mismo componente a ambos lados de la frontera del crate: el racimo de zoom antiguo — un botón de alejar, una lectura de porcentaje opcional, un botón de acercar y un botón de restablecer, dispuestos en una sola fila en línea. A diferencia del [ZoomToolbar](./zoom-toolbar.md) actual, sostiene el nivel de zoom **él mismo**, sembrado una vez desde el prop `zoom`. Es un espejo de herencia a paridad: existe para que una página Rust y una página Vue dibujen el mismo racimo, no para que las superficies nuevas lo elijan.

- Los dos **no** son el mismo componente con otra piel. `ZoomToolbar` no tiene estado: cada intención es un evento y la cámara pertenece al anfitrión. `ZoomControls` tiene estado: muta su propia señal, acota el resultado por sí mismo y reporta el nuevo nivel vía `on_zoom_change` / `onZoomChange`. Montar `ZoomControls` y un visor que también posea una cámara te da dos fuentes de verdad en competencia.
- Las familias de tokens también difieren. La hoja de este racimo está escrita en `--hi-*` (`--hi-color-bg-elevated`, `--hi-text-secondary`, `--hi-surface`), mientras la barra refleja la familia `--color-*` / `--space-*` de la hoja Vue. Un anfitrión que temarice solo una familia recibe la otra sin estilos.
- Una superficie de paneo-zoom que trae su propia cámara es [ImagePreview](./image-preview.md) o [NodeCanvas](./node-canvas.md).

## Import

```tsx
import { HkZoomControls } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // ZoomControls
use hikari_components::prelude::*; // ZoomControlsProps, rsx!, VNode
```

Las dos mitades toman la misma superficie de ocho campos; la forma Vue la escribe `zoom`, `minZoom`, `maxZoom`, `step`, `showPercentage`, `showSlider`, `class` y `onZoomChange`, y cada prop tiene su valor por defecto, así que un anfitrión puede omitirlos todos.

## El nivel, el paso y las bandas

`zoom` es un **porcentaje entero** (`100` es el nivel de reposo, y el valor por defecto). `step` (`25`) se suma al acercar y se resta al alejar, y el resultado se acota: acercar toma el techo de `max_zoom`, alejar asienta el suelo de `min_zoom`, así que ambas direcciones quedan dentro de la banda. `min_zoom` vale `25` y `max_zoom` vale `400` por defecto.

El estado disabled de los botones se deriva del **valor actual de la señal**, no del prop: acercar está activo mientras el nivel esté por debajo de `max_zoom`, alejar mientras esté por encima de `min_zoom` — así que un racimo sembrado fuera de sus propias bandas sigue renderizando las mitades deshabilitadas correctas. El botón de restablecer nunca está disabled — siempre se renderiza, y pulsarlo escribe `100` sin importar las bandas, de modo que un anfitrión que ponga `min_zoom` por encima de `100` recibe un restablecimiento que aterriza bajo su propio suelo.

```hikari tsx
import { HkZoomControls } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px", justifyItems: "start" };

export default () => (
  <div style={column}>
    <HkZoomControls />
    <HkZoomControls zoom={400} maxZoom={400} />
    <HkZoomControls zoom={25} minZoom={25} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;justify-items:start",
        ZoomControls {}
        ZoomControls { zoom: 400, max_zoom: 400 }
        ZoomControls { zoom: 25, min_zoom: 25 }
    }
}
```

El primer racimo está al 100% con ambos botones de paso vivos. El segundo está clavado al techo de `max_zoom`, así que su botón de acercar se renderiza disabled. El tercero está en el suelo y deshabilita alejar. El estado disabled es tanto el atributo `disabled` como la clase `hk-zoom-controls-button-disabled`.

## La lectura y la bandera del deslizador

`show_percentage` (`true`) renderiza `div.hk-zoom-controls-percentage` con el valor actual: un entero desnudo y un `%`. Es de numerales tabulares, centrado y con una anchura mínima de 50px para que el racimo no tiemble cuando cambian los dígitos.

`show_slider` está **declarado pero no renderizado** en ambas mitades. La hoja lleva una regla `.hk-zoom-controls-slider` y la superficie de props expone la bandera, pero la función de render no emite elemento de deslizador alguno, así que ponerla a `true` no cambia nada en el DOM. Trátala como peso muerto: un anfitrión que quiera un deslizador dibuja uno junto al racimo.

```hikari tsx
import { HkZoomControls } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px", justifyItems: "start" };

export default () => (
  <div style={column}>
    <HkZoomControls zoom={150} showPercentage={false} />
    <HkZoomControls zoom={150} />
    <HkZoomControls zoom={175} step={25} minZoom={50} maxZoom={200} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;justify-items:start",
        ZoomControls { zoom: 150, show_percentage: false }
        ZoomControls { zoom: 150 }
        ZoomControls { zoom: 175, step: 25, min_zoom: 50, max_zoom: 200 }
    }
}
```

## Reportar un cambio, y `class`

`on_zoom_change` es `Option<EventHandler<u32>>` en Rust y `onZoomChange` en Vue, y se dispara **después** de escribir el valor interno, con el nuevo nivel acotado. Se llama desde los tres manejadores, y eso es lo que permite a un anfitrión reflejar el nivel en su propio modelo. El componente aun así guarda su propia copia — el prop es una semilla, no un valor controlado — así que un anfitrión que escriba de vuelta en `zoom` debe esperar que la señal interna gane hasta que el componente se remonte.

Una escisión de localización: el tooltip del botón de restablecer lee la clave de catálogo `hikari::zoomControls.reset` en Vue y sigue la lengua de la página; Rust escribe el literal `title="Reset to 100%"`. `class` se añade a la lista de clases del contenedor tras `hk-zoom-controls` (la mitad Vue descarta una cadena vacía en vez de añadirla, la mitad Rust la añade con su espacio final, y ninguna de las dos diferencias se ve). No hay prop `style`.

```hikari tsx
import { HkZoomControls } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px", justifyItems: "start" };

export default () => (
  <div style={column}>
    <HkZoomControls
      zoom={100}
      class="host-zoom-cluster"
      step={10}
      minZoom={50}
      maxZoom={150}
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;justify-items:start",
        ZoomControls {
            zoom: 100,
            class: "host-zoom-cluster".to_string(),
            step: 10,
            min_zoom: 50,
            max_zoom: 150,
        }
    }
}
```

## Notas del fuente: lo que una migración no debe heredar

- **Un prop-semilla sin vía de reescritura.** `zoom` siembra la señal interna una vez; nada resincroniza cuando el prop cambia. Un anfitrión que posea una cámara no puede hacer que este componente la siga — esa es la razón estructural por la que el reemplazo se escribió sin estado.
- **El restablecimiento ignora las bandas.** El manejador de restablecimiento escribe `100` sin condición, incluso cuando `min_zoom > 100` o `max_zoom < 100`, así que el restablecimiento puede aterrizar fuera del rango que los dos botones de paso ejecutan.
- **`show_slider` no hace nada**, como se describió arriba.

Nada de esto es un bug que sortear en código nuevo; son las razones de preferir [ZoomToolbar](./zoom-toolbar.md).

<!-- api:start -->
## API

### Vue

**Propiedades**

| Nombre | Tipo | Predeterminado | Obligatorio |
| --- | --- | --- | --- |
| `zoom` | `Number` | `100` | — |
| `minZoom` | `Number` | `25` | — |
| `maxZoom` | `Number` | `400` | — |
| `step` | `Number` | `25` | — |
| `showPercentage` | `Boolean` | `true` | — |
| `showSlider` | `Boolean` | `false` | — |
| `class` | `String` | `""` | — |
| `onZoomChange` | `Function as PropType<(zoom: number) => void>` | `undefined` | — |

### Rust

**Propiedades** — `ZoomControls`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `zoom` | `u32` | `100` | — |
| `min_zoom` | `u32` | `25` | — |
| `max_zoom` | `u32` | `400` | — |
| `step` | `u32` | `25` | — |
| `show_percentage` | `bool` | `true` | — |
| `show_slider` | `bool` | `false` | — |
| `class` | `String` | `""` | — |
| `on_zoom_change` | `Option<EventHandler<u32>>` | `None` | — |

<!-- api:end -->

## Accesibilidad

- Los tres botones son elementos button nativos. Los botones de alejar y acercar **no tienen nombre accesible** — contienen solo un icono, y el único texto del botón de restablecer es su `title="Reset to 100%"` (la clave de catálogo en Vue, el literal en Rust), que el navegador usa como nombre de reserva. Un usuario de lector de pantalla oye «botón, botón, Reset to 100%»; pon por tanto un `aria-label` en la envoltura del racimo, o envuelve cada botón con tu propio control etiquetado.
- Los iconos son signos de 18px — un menos, un acercar con más y una lupa; Rust porta el juego MDI del crate, Vue lucide. No están marcados `aria-hidden`, así que un lector de pantalla puede detenerse en el SVG en línea; el juego de iconos no añade texto de título propio.
- La lectura cambia en silencio. No hay `role="status"` ni región live: un usuario de teclado que pulse acercar dos veces no oye nada — el nuevo nivel solo es visible.
- `disabled` es nativo, así que un límite saca el botón del orden de tabulación en vez de engrirlo en su sitio.

## Componentes relacionados

- [ZoomToolbar](./zoom-toolbar.md) — el reflejo sin estado del racimo canónico Vue; el reemplazo de este componente en superficies nuevas.
