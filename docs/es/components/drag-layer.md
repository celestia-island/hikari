---
title: Capa de arrastre
icon: move
component:
  layer: layer2
  group: tables-lists
  order: 210
  vue: HkDragLayer
  rust: DragLayer
---

# DragLayer

`HkDragLayer` en Vue y `DragLayer` en Rust son el mismo componente a ambos lados de la frontera del crate: una superposición fija a toda la ventana que solo pinta mientras hay un arrastre en curso —una tarjeta de vista previa flotante centrada en el puntero, más una pista centrada opcional de «Drop here». La superficie de props es la misma en ambas mitades, cinco campos (`dragItem` / `drag_item`, `position`, `isDragging` / `is_dragging`, `showDropZones` / `show_drop_zones`, `class`), y ninguna de las dos mitades posee el gesto: el host calcula las coordenadas y la marca y las pasa; la capa las pinta.

- Una lista reordenable que dibuja su propia respuesta al arrastre en su sitio es un [HkDraggableList](./draggable-list.md): posee la pulsación, el umbral, el fantasma y el marcador de inserción, así que nada necesita una tarjeta flotante.
- Una cuadrícula cuya soltada cae en un slot de celda real o en una fila de añadir es un [HkDraggableGrid](./draggable-grid.md); su contrato de marcadores sustituye a las coordenadas que pide esta capa.
- Cuando lo que se necesita es colocación y no un visual de arrastre, un [HkFloatingLayer](./floating-layer.md) es la banda fija a la ventana y transparente al puntero: la misma idea de capas sin tarjeta de vista previa ni marca de arrastre.

## Importación

```tsx
import { HkDragLayer } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // DragLayer, DragItem
use hikari_components::prelude::*; // DragLayerProps, rsx!, VNode
```

La forma en Rust es una función simple, `DragLayer(DragLayerProps { … })`, y todo campo tiene valor predeterminado, así que dentro de `rsx!` toda prop puede omitirse. La forma en Vue toma los mismos campos con la ortografía de Vue: `dragItem`, `isDragging` y `showDropZones` son la forma camel de `drag_item`, `is_dragging` y `show_drop_zones`, y los campos propios del elemento son `id`, `label` e `itemType` frente a los `id`, `label` e `item_type` de Rust.

## La tarjeta de vista previa y la posición

Con la marca activa y un elemento suministrado, el elemento se convierte en una sola tarjeta: `label` en la primera línea e `itemType` debajo, ambos texto plano a 14px y 12px. La tarjeta se coloca con el par `position`, escrito en el nodo como `left: {x}px; top: {y}px` con un `translate(-50%, -50%)` propio, así que el par es el punto del puntero del que cuelga la tarjeta, no su esquina superior izquierda. Ambas mitades escriben las coordenadas tal cual: la capa nunca lee el puntero, nunca mide una fila y nunca convierte nada, así que un host que calcula píxeles de ventana pasa píxeles de ventana.

`id` es el campo de contabilidad del host; viaja en el elemento y nunca se pinta. La tarjeta sí lleva una animación de entrada de desvanecido y escala (150ms), que la instantánea de abajo no puede mostrar y que un gesto en vivo paga una vez por cada inicio de arrastre.

```hikari tsx
import { HkDragLayer } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const spot: [number, number] = [420, 180];
const frame: CSSProperties = { display: "grid", gap: "8px", maxWidth: "360px" };

export default () => (
  <div style={frame}>
    <HkDragLayer
      dragItem={{ id: "task-42", label: "Refactor the billing adapter", itemType: "Task" }}
      position={spot}
      isDragging
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:8px;max-width:360px",
        DragLayer {
            drag_item: Some(DragItem {
                id: "task-42".to_string(),
                label: "Refactor the billing adapter".to_string(),
                item_type: "Task".to_string(),
            }),
            position: (420, 180),
            is_dragging: true,
        }
    }
}
```

La tarjeta es un fotograma fijo: la instantánea monta la capa con la marca ya activa, así que las coordenadas están fijas y nada sigue a un puntero.

## La pista de soltada

`showDropZones` añade un segundo bloque dentro de la misma superposición: un contenedor de zona a todo el recuadro que contiene una caja discontinua «Drop here», centrada por su propio estilo en línea, con el borde discontinuo del color primario, un tinte claro y una regla de hover. Esa caja es una **pista de presencia, no un objetivo de soltada**: la raíz de la superposición es `pointer-events: none`, así que la caja es inerte al puntero y la propia regla `:hover` de la hoja nunca puede dispararse. Un host que necesite objetivos de soltada reales los implementa y los cablea fuera de esta capa.

El texto de la pista es la única cadena que no es una prop, y las dos mitades lo rellenan de forma distinta: Vue lee la clave de catálogo `hikari::dragLayer.dropHere`, así que la pista sigue la configuración regional de la página; Rust escribe el literal `"Drop here"`. Pase una frase traducida mediante su propia copia si el lado de Rust debe coincidir, o mantenga la pista desactivada y anuncie usted mismo el objetivo válido.

```hikari tsx
import { HkDragLayer } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const spot: [number, number] = [800, 240];
const frame: CSSProperties = { display: "grid", gap: "8px", maxWidth: "360px" };

export default () => (
  <div style={frame}>
    <HkDragLayer
      dragItem={{ id: "asset-7", label: "hero-banner.webp", itemType: "Asset" }}
      position={spot}
      isDragging
      showDropZones
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:8px;max-width:360px",
        DragLayer {
            drag_item: Some(DragItem {
                id: "asset-7".to_string(),
                label: "hero-banner.webp".to_string(),
                item_type: "Asset".to_string(),
            }),
            position: (800, 240),
            is_dragging: true,
            show_drop_zones: true,
        }
    }
}
```

## El interruptor y el gancho de clase

Todo el componente es un condicional, por partida doble: `isDragging` abre o cierra la superposición, y `dragItem` / `showDropZones` abren o cierran los dos bloques de dentro. Una página puede por lo tanto montar la capa incondicionalmente y no pagar nada mientras no hay un arrastre en curso: Vue devuelve `null`, Rust devuelve `VNode::empty()`, y ninguno emite un envoltorio. `class` se añade a la lista de clases de la raíz fija (`hk-drag-layer`) y es el gancho del host: la mitad de Vue descarta una cadena vacía en lugar de añadirla, la mitad de Rust añade también el espacio final, y ninguna de las dos diferencias se ve.

```hikari tsx
import { HkDragLayer } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const spot: [number, number] = [420, 560];
const column: CSSProperties = { display: "grid", gap: "12px", maxWidth: "360px" };
const note: CSSProperties = { fontSize: "12px", opacity: 0.7 };

export default () => (
  <div style={column}>
    <p style={note}>Idle: this instance paints nothing at all.</p>
    <HkDragLayer position={spot} />
    <p style={note}>Live: the same instance with the flag on.</p>
    <HkDragLayer
      class="host-drag-layer"
      dragItem={{ id: "row-9", label: "Quarterly report", itemType: "Document" }}
      position={spot}
      isDragging
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;max-width:360px",
        p { style: "font-size:12px;opacity:0.7", "Idle: this instance paints nothing at all." }
        DragLayer { position: (420, 560) }
        p { style: "font-size:12px;opacity:0.7", "Live: the same instance with the flag on." }
        DragLayer {
            class: "host-drag-layer".to_string(),
            drag_item: Some(DragItem {
                id: "row-9".to_string(),
                label: "Quarterly report".to_string(),
                item_type: "Document".to_string(),
            }),
            position: (420, 560),
            is_dragging: true,
        }
    }
}
```

## Vista previa desprendida frente a respuesta en la superficie

La pareja que sustituyó a la mayoría de los puntos de llamada de este componente dibuja su respuesta **dentro** de la superficie de origen: una fila atenuada, un borde de inserción, una fila fantasma, guiados por los atributos `data-dragging` y `data-placeholder` de las propias filas. Esos componentes miden puntos medios en lugar de píxeles, así que un host les entrega un índice y no un par de coordenadas.

Lo que la pareja más nueva no da a una página es una vista previa desprendida de la lista. Si una página de verdad necesita una, esta es la forma entregada para ello —y la tarjeta es deliberadamente delgada: dos líneas de texto y ninguna interactividad, porque todo lo interesante del gesto se queda con el host. Una superposición construida por el host que opte por la clase fantasma espejada (`hk-draggable-list-ghost` o `hk-draggable-grid-ghost`) pinta con las mismas reglas de hoja que el tiempo de ejecución de Vue y es la otra respuesta soportada.

```hikari tsx
import { HkDragLayer } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const spot: [number, number] = [820, 560];
const column: CSSProperties = { display: "grid", gap: "6px", maxWidth: "360px" };
const row: CSSProperties = {
  padding: "8px 12px",
  border: "1px solid #d4d4d8",
  borderRadius: "6px",
};
const lifted: CSSProperties = { ...row, opacity: 0.4 };

export default () => (
  <div style={column}>
    <div style={lifted}>Billing adapter</div>
    <div style={row}>Session store</div>
    <div style={row}>Retry policy</div>
    <HkDragLayer
      dragItem={{ id: "row-billing", label: "Billing adapter", itemType: "Row" }}
      position={spot}
      isDragging
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:6px;max-width:360px",
        div { style: "padding:8px 12px;border:1px solid #d4d4d8;border-radius:6px;opacity:0.4", "Billing adapter" }
        div { style: "padding:8px 12px;border:1px solid #d4d4d8;border-radius:6px", "Session store" }
        div { style: "padding:8px 12px;border:1px solid #d4d4d8;border-radius:6px", "Retry policy" }
        DragLayer {
            drag_item: Some(DragItem {
                id: "row-billing".to_string(),
                label: "Billing adapter".to_string(),
                item_type: "Row".to_string(),
            }),
            position: (820, 560),
            is_dragging: true,
        }
    }
}
```

## Accesibilidad

- La superposición no anuncia nada. Es una capa fija de `div`s simples y texto, sin roles, sin región viva y sin foco, así que un usuario de lector de pantalla no aprende nada cuando el arrastre empieza ni cuando termina.
- La pista es texto decorativo dentro de una capa `pointer-events: none`: no es un botón, no es enfocable y no se anuncia como objetivo. Nunca confíe en ella para comunicar que una soltada es válida.
- Ninguna de las dos mitades es alcanzable por teclado, y las dos líneas de la tarjeta solo se leen si un usuario navega hacia dentro de la capa, cosa que normalmente no puede hacer.
- Como el host posee el gesto, el host posee también la vía accesible: anuncie el inicio del arrastre y el resultado de la soltada en su propia región viva, y ofrezca una alternativa de teclado (botones de movimiento, un menú de reordenación) allí donde el orden importe.
- La misma limitación se aplica a la pareja en superficie —sus agarres son decoración y su reordenación es solo con puntero—, así que pasarse a ellos estrecha la superficie pero no da por sí solo una ruta de teclado.

<!-- api:start -->
## API

### Vue

**Propiedades**

| Nombre | Tipo | Predeterminado | Obligatorio |
| --- | --- | --- | --- |
| `dragItem` | <code>Object as PropType&lt;HkDragItem &#124; null&gt;</code> | `null` | — |
| `position` | `Array as unknown as PropType<[number, number]>` | `() => [0, 0]` | — |
| `isDragging` | `Boolean` | `false` | — |
| `showDropZones` | `Boolean` | `false` | — |
| `class` | `String` | `""` | — |

### Rust

**Propiedades** — `DragLayer`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `drag_item` | `Option<DragItem>` | `None` | — |
| `position` | `(i32, i32)` | `(0, 0)` | — |
| `is_dragging` | `bool` | `false` | — |
| `show_drop_zones` | `bool` | `false` | — |
| `class` | `String` | `""` | — |

<!-- api:end -->

## Componentes relacionados

- [HkDraggableList](./draggable-list.md) — la lista reordenable actual, con respuesta al arrastre dentro de la superficie.
- [HkDraggableGrid](./draggable-grid.md) — la cuadrícula reordenable actual, con un slot de añadir y una fila fantasma.
- [HkFloatingLayer](./floating-layer.md) — cromo fijo a la ventana y transparente al puntero, sin tarjeta de vista previa.
- [HkDragDropTree](./drag-drop-tree.md) — la superficie de reordenación de árbol de Rust, que lleva objetivos de soltada reales.
