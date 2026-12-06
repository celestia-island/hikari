---
title: Lienzo (heredado)
icon: brush
component:
  layer: layer3
  group: canvas-visualization
  order: 240
  rust: Canvas
---

# Canvas (legacy) Lienzo (heredado)

`Canvas` es el envoltorio más delgado del crate de Rust: un único elemento canvas con atributos `width` y `height` y una clase y un estilo opcionales. No dibuja nada, no posee ningún contexto y no ejecuta ningún bucle: es una caja sobre la que un host puede llamar a `getContext("2d")`.

Esta página documenta una **superficie de migración heredada**. `Canvas` se asentó en el crate de Rust antes de que existieran las páginas de componentes y **no tiene réplica en Vue**: `packages/vue/src` no incluye ningún `HkCanvas`, así que nada en el barrel de Vue exporta uno. Está documentado para que un host de Rust pueda seguir usándolo; una superficie nueva que necesite una cámara sobre contenido debería recurrir a [NodeCanvas](./node-canvas.md), cuya capa `canvas.hk-node-canvas-canvas` es la misma idea con la cámara, la capa de aristas y la superposición ya cableadas.

- El nombre del archivo promete más de lo que entrega: `basic/canvas.rs` se titula «Canvas component with requestAnimationFrame integration», y ni las props ni el renderizado mencionan `requestAnimationFrame` en ninguna parte. No hay devolución de llamada por fotograma, ni conmutador de modo, ni observador de redimensionado: solo el elemento.
- Lo que el archivo *sí* define y nunca usa es un enum `CanvasMode` (`Once` / `Loop`, con `Once` por defecto). Ninguna prop lo transporta, y ninguna ruta de código lo lee, así que es un tipo exportado sin efecto sobre el árbol renderizado.
- Si el objetivo es un montaje a sangre que un renderizador pueda medir y el host pueda desechar limpiamente, eso es [BlankCanvas](./blank-canvas.md); si es una cámara sobre contenido, eso es [NodeCanvas](./node-canvas.md).

## Importación

```rust
use hikari_components::*;          // Canvas
use hikari_components::prelude::*; // rsx!, VNode
```

`Canvas` es insólito entre los componentes del crate: declara sus parámetros **en línea** en lugar de mediante una estructura de props, así que no hay ningún `CanvasProps` que importar y el marcador `#[props(default)]` es lo que da a `class` y `style` sus valores predeterminados de cadena vacía. Dentro de `rsx!` se llama como cualquier otro elemento —`Canvas { width: 320, height: 180 }`— con `width` y `height` obligatorios y `class` / `style` opcionales.

## El elemento y sus dos tamaños obligatorios

`width` y `height` son `u32` y se escriben como los **atributos** `width` / `height` del canvas: el tamaño del búfer de dibujo en píxeles de dispositivo, no la caja CSS. No hay prop para el tamaño CSS, así que un canvas renderizado con atributos 320×180 dentro de un contenedor de 640px de ancho se muestra a su tamaño de atributo (la hoja solo fija `display: block`, un radio de borde pequeño y un fondo transparente). Un host que quiera que los dos tamaños difieran los escribe en `style` y fija los atributos a la resolución del búfer a la que dibujará realmente.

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

`class` no se añade simplemente: si está vacía el elemento recibe el literal `hk-canvas`, y si no lo está, las dos se unen con un espacio (`hk-canvas host-canvas`). Eso importa para el orden de CSS: su clase siempre va **después** de la de la biblioteca, así que sus reglas ganan a igual especificidad sin ningún `!important`.

`style` se escribe en el elemento tal cual cuando no está vacío y se omite cuando está vacío, que es como un host añade un fondo, un borde o un tamaño CSS explícito. La propia regla de la hoja solo aporta `display: block`, `border-radius: var(--radius-sm, 4px)` y `background-color: transparent`.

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

El elemento toma su caja solo de `style`, así que las dos cosas que un host quiere más a menudo —un canvas que llena una tarjeta y un canvas que es una superficie de dibujo fija— son dos estilos distintos. El primero fija `width:100%` y una `height` (el búfer de dibujo no sigue a la caja CSS, así que el búfer se queda en el tamaño de atributo y el navegador lo escala); el segundo fija ambos, dejando los atributos como resolución del búfer.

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

El primer canvas se estira al contenedor y su búfer se queda en 320×160, así que un host que dibuje a 320×160 obtiene un escalado ligeramente suave en lugar de un redibujado nítido. El segundo es una muestra simple de 64×64. Ninguno de los dos casos dispara código dentro del componente: no hay escucha de redimensionado, así que el host posee el redibujado al cambiar el tamaño.

## Por qué sigue aquí, y qué usar en su lugar

- **Sin contexto, sin ciclo de vida.** El componente nunca llama a `getContext`, nunca maneja `devicePixelRatio` y nunca reacciona a un redimensionado. Un host que dibuja en él posee todo eso, incluido limpiar el búfer cuando cambia el tamaño CSS del elemento, ya que el búfer de dibujo no sigue a la caja CSS.
- **Sin recurso de accesibilidad.** Un canvas desnudo se anuncia como una imagen sin nombre y sin contenido de reserva; no hay prop `aria-label` ni hijos donde poner texto de reserva.
- **`CanvasMode` está muerto.** La distinción `Once` / `Loop` sugiere un bucle de fotogramas que este componente no tiene; no construya sobre ella.

Para cualquier cosa más allá de «un elemento canvas vacío», prefiera [NodeCanvas](./node-canvas.md) (cámara, aristas, superposición, minimapa y un modelo de LOD documentado, con la capa de canvas ya posicionada) o [BlankCanvas](./blank-canvas.md) (un montaje medido con una barrera de preparado, para que un renderizador nunca se inicialice contra una caja de 0 × 0).

<!-- api:start -->
## API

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

- El elemento es un canvas desnudo: no tiene rol, ni nombre accesible, ni contenido de reserva, así que a un usuario de lector de pantalla se le dice que hay un canvas y nada más. El componente no ofrece ninguna forma de añadir un nombre: el host debe envolverlo y etiquetar el envoltorio.
- Nada de dentro es enfocable y no hay ruta de teclado, porque no hay ningún modelo de interacción.
- Cualquier gráfico informativo dibujado en el búfer es invisible a la tecnología de asistencia: el host es responsable de una alternativa textual, dentro o al lado del envoltorio.
- Un canvas de mapa de bits depende de la resolución: los atributos definen el tamaño intrínseco, así que un contenedor que lo estira produce una imagen borrosa en una pantalla de alta densidad salvo que el host renderice el búfer al tamaño de píxel de dispositivo por sí mismo.

## Componentes relacionados

- [NodeCanvas](./node-canvas.md) — la superficie de cámara sobre contenido con una capa de canvas, para cualquier cosa más allá de un elemento vacío.
