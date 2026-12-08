---
title: Lienzo
icon: brush
component:
  layer: layer3
  group: canvas-visualization
  order: 240
  vue: HkCanvas
  rust: Canvas
---

# Canvas

`HkCanvas` en Vue y `Canvas` en Rust son el mismo componente a ambos lados de la frontera del crate: la superficie más delgada del crate — un único elemento canvas con los atributos `width` y `height` y una clase y un estilo opcionales. No dibuja nada, no posee contexto y no ejecuta ningún bucle — es una caja sobre la que un anfitrión puede llamar a `getContext("2d")`. Es un espejo de herencia a paridad: existe para que una página Rust y una página Vue dibujen la misma caja vacía, no para que las superficies nuevas lo elijan.

- Una superficie que necesita una cámara sobre el contenido debe acudir a [NodeCanvas](./node-canvas.md), cuya capa `canvas.hk-node-canvas-canvas` es la misma idea con la cámara, la capa de aristas y el overlay ya cableados.
- El nombre del archivo promete más de lo que entrega: el encabezado de `basic/canvas.rs` dice «Canvas component with requestAnimationFrame integration», y ni los props ni el render mencionan `requestAnimationFrame` en ninguna parte — en ambas mitades. No hay callback de fotograma, ni conmutador de modo, ni observador de redimensionamiento — solo el elemento.
- Lo que el archivo Rust *sí* define y nunca usa es el enumerado `CanvasMode` (`Once` / `Loop`, por defecto `Once`). Ningún prop lo transporta y ninguna ruta de código lo lee: es un tipo exportado sin ningún efecto sobre el árbol renderizado. La mitad Vue no transporta ese enumerado muerto.
- Si el objetivo es un punto de montaje a sangre completa que un renderizador pueda medir y el anfitrión liberar limpiamente, ese es [BlankCanvas](./blank-canvas.md); si es una cámara sobre el contenido, [NodeCanvas](./node-canvas.md).

## Import

```tsx
import { HkCanvas } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Canvas
use hikari_components::prelude::*; // rsx!, VNode
```

Las dos mitades toman los mismos cuatro campos. La forma Rust es peculiar entre los componentes del crate: declara sus parámetros **en línea** en lugar de mediante una estructura de props, así que no hay ningún `CanvasProps` que importar y el marcador `#[props(default)]` es lo que da a `class` y `style` sus cadenas vacías por defecto. La forma Vue escribe los mismos campos como `width`, `height`, `class` y `style`, con `width` y `height` requeridos también allí.

## El elemento y sus dos tamaños requeridos

`width` y `height` se escriben como los **atributos** `width` / `height` del canvas — el tamaño del búfer de dibujo en píxeles de dispositivo, no la caja CSS. No hay prop para el tamaño CSS, así que un canvas renderizado con atributos de 320×180 dentro de un contenedor de 640px se muestra al tamaño de sus atributos (la hoja solo pone `display: block`, un radio pequeño y un fondo transparente). Un anfitrión que quiera los dos tamaños distintos los escribe en `style` y fija los atributos a la resolución del búfer en la que realmente dibujará.

```hikari tsx
import { HkCanvas } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = {
  display: "flex",
  gap: "16px",
  alignItems: "flex-start",
};

export default () => (
  <div style={row}>
    <HkCanvas width={160} height={100} style="background:#101418;border:1px solid #30363d" />
    <HkCanvas width={240} height={140} style="background:#161b22;border:1px solid #30363d" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:16px;align-items:flex-start",
        Canvas {
            width: Some(160),
            height: Some(100),
            style: "background:#101418;border:1px solid #30363d".to_string(),
        }
        Canvas {
            width: Some(240),
            height: Some(140),
            style: "background:#161b22;border:1px solid #30363d".to_string(),
        }
    }
}
```

## `class`, `style` y la regla de fusión de clases

`class` no se añade simplemente: si está vacío, el elemento recibe el literal `hk-canvas`, y si no, ambos se unen con un espacio (`hk-canvas host-canvas`). Eso importa para el orden del CSS — tu clase va siempre **después** de la de la biblioteca, así que tus reglas ganan a especificidad igual sin ningún `!important`. Ambas mitades aplican la misma regla (`props.class ? \`hk-canvas ${props.class}\` : "hk-canvas"` en Vue, el mismo `format!` en Rust).

`style` se escribe en el elemento verbatim cuando no está vacío y se omite cuando está vacío — así añade un anfitrión un fondo, un borde o un tamaño CSS explícito. La regla propia de la hoja — ambas mitades la compilan del mismo espejo vendido `HkCanvas.scss` — aporta solo `display: block`, `border-radius: var(--radius-sm, 4px)` y `background-color: transparent`.

```hikari tsx
import { HkCanvas } from "@celestia-island/hikari";

export default () => (
  <HkCanvas
    width={200}
    height={120}
    class="host-canvas"
    style="width:100%;max-width:320px;background:#0d1117;border-radius:12px"
  />
);
```

```hikari rust
rsx! {
    Canvas {
        width: Some(200),
        height: Some(120),
        class: "host-canvas".to_string(),
        style: "width:100%;max-width:320px;background:#0d1117;border-radius:12px".to_string(),
    }
}
```

## En un contenedor dimensionado, y en impresión

El elemento toma su caja solo de `style`, así que las dos cosas que un anfitrión quiere más a menudo — un canvas que llena una tarjeta, y un canvas como superficie de dibujo fija — son dos estilos distintos. El primero pone `width:100%` y una `height` (el búfer de dibujo no sigue la caja CSS, así que el búfer queda al tamaño de los atributos y el navegador escala); el segundo pone ambos, dejando los atributos como la resolución del búfer.

```hikari tsx
import { HkCanvas } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px", maxWidth: "360px" };

export default () => (
  <div style={column}>
    <HkCanvas
      width={320}
      height={160}
      style="width:100%;background:#0d1117;border:1px solid #30363d;border-radius:8px"
    />
    <HkCanvas width={64} height={64} class="host-swatch" style="background:#1f6feb" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;max-width:360px",
        Canvas {
            width: Some(320),
            height: Some(160),
            style: "width:100%;background:#0d1117;border:1px solid #30363d;border-radius:8px".to_string(),
        }
        Canvas {
            width: Some(64),
            height: Some(64),
            class: "host-swatch".to_string(),
            style: "background:#1f6feb".to_string(),
        }
    }
}
```

El primer canvas se estira al contenedor y su búfer queda en 320×160, así que un anfitrión que dibuje a 320×160 obtiene un agrandamiento ligeramente borroso en vez de un redibujado nítido. El segundo es una simple muestra de 64×64. Ninguno de los dos casos dispara código dentro del componente — en ambas mitades: no hay escuchador de redimensionamiento, así que el redibujado ante un cambio de tamaño pertenece al anfitrión.

## Por qué sigue aquí, y qué usar en su lugar

- **Sin contexto, sin ciclo de vida.** Ninguna mitad llama a `getContext`, gestiona `devicePixelRatio` ni reacciona a un redimensionamiento. Un anfitrión que dibuje en él posee todo eso — incluida la limpieza del búfer cuando el tamaño CSS del elemento cambia, pues el búfer de dibujo no sigue la caja CSS.
- **Sin facilidades de accesibilidad.** Un canvas desnudo se anuncia como una imagen sin nombre y sin contenido de reserva; no hay prop `aria-label` ni hijos donde poner un texto de reserva.
- **`CanvasMode` está muerto.** La distinción `Once` / `Loop` sugiere un bucle de fotogramas que este componente no tiene; no construyas sobre ello.

Para cualquier cosa más allá de «un elemento canvas vacío», prefiere [NodeCanvas](./node-canvas.md) (cámara, aristas, overlay, minimapa y un modelo LOD documentado, con la capa canvas ya posicionada) o [BlankCanvas](./blank-canvas.md) (un montaje medido con una compuerta de preparación, para que un renderizador nunca se inicialice contra una caja de 0 × 0).

<!-- api:start -->
## API

### Vue

**Propiedades**

| Nombre | Tipo | Predeterminado | Obligatorio |
| --- | --- | --- | --- |
| `width` | `Number` | — | ✓ |
| `height` | `Number` | — | ✓ |
| `class` | `String` | `""` | — |
| `style` | `String` | `""` | — |

### Rust

**Propiedades** — `Canvas`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `width` | `u32` | — | — |
| `height` | `u32` | — | — |
| `class` | `String` | `""` | — |
| `style` | `String` | `""` | — |

<!-- api:end -->

## Accesibilidad

- El elemento es un canvas desnudo: sin rol, sin nombre accesible y sin contenido de reserva, así que el usuario de lector de pantalla solo se entera de que hay un canvas y nada más. El componente no ofrece forma de añadir un nombre — el anfitrión debe envolverlo y etiquetar la envoltura.
- Nada dentro es enfocable y no hay camino de teclado, porque no hay modelo de interacción alguno.
- Cualquier gráfico informativo dibujado en el búfer es invisible para la tecnología de asistencia: la alternativa textual es responsabilidad del anfitrión, dentro o junto a la envoltura.
- Un canvas de mapa de bits depende de la resolución: los atributos definen el tamaño intrínseco, así que un contenedor que lo estira produce una imagen borrosa en una pantalla de DPI alto, salvo que el anfitrión renderice él mismo el búfer al tamaño en píxeles del dispositivo.

## Componentes relacionados

- [NodeCanvas](./node-canvas.md) — la superficie cámara-sobre-el-contenido con una capa canvas, para cualquier cosa más allá de un elemento vacío.
- [BlankCanvas](./blank-canvas.md) — un montaje a sangre completa medido con una compuerta de preparación.
