---
title: DragLayer (legacy) Capa de arrastre (heredado)
icon: move
component:
  layer: layer2
  group: tables-lists
  order: 210
  rust: DragLayer
---

# DragLayer (legacy) Capa de arrastre (heredado)

`DragLayer` es la visualización de arrastre más antigua del crate de Rust: una superposición fija a toda la ventana que renderiza una **tarjeta de vista previa flotante** en una posición `(x, y)` más una zona centrada opcional de «Drop here», mientras `is_dragging` es verdadero. `DragItem` es la forma que rellena la vista previa. Esta página documenta una **superficie de migración heredada**: mantiene compilando las páginas de Rust existentes; las nuevas superficies deberían usar [DraggableList](./draggable-list.md) o [DraggableGrid](./draggable-grid.md), cuyo estado de arrastre y contrato de marcadores son la pareja actual.

- **Sin contrapartida en Vue, y sin espejo.** No existe ningún `HkDragLayer`: es un componente exclusivo de Rust que sobró del crate anterior al espejo, y no comparte su nombre con nada del barrel de Vue.
- **No posee ningún gesto**, ni la pulsación, ni la prueba de impacto, ni la soltada. Un host calcula `position` e `is_dragging` por sí mismo y los pasa; la capa los pinta.
- La pareja actual dibuja su propia respuesta al arrastre *dentro* de la superficie de origen (una fila atenuada, un borde de inserción, una fila fantasma). Use esas salvo que una página dependa aún de una tarjeta de vista previa flotante libre.

## Importación

```rust
use hikari_components::*;          // DragLayer, DragItem
use hikari_components::prelude::*; // DragLayerProps, rsx!, VNode
```

`DragLayer` es una función simple, `DragLayer(DragLayerProps { … })`. Dentro de `rsx!` toda prop puede omitirse: `drag_item` es `None`, `position` es `(0, 0)`, ambos booleanos son `false` y `class` es la cadena vacía.

## La tarjeta de vista previa y la posición

La superposición no renderiza absolutamente nada salvo que `is_dragging` sea verdadero: todo el componente es un condicional, así que una página puede montarlo incondicionalmente y no pagar nada mientras no haya un arrastre en curso. Con la marca activa, el `drag_item` (un id, una `label` y un `item_type`) se convierte en una sola tarjeta: la etiqueta en la primera línea y el tipo debajo, ambos texto plano. La tarjeta se posiciona desde el par `position`, escrito en el nodo como `left: {x}px; top: {y}px`: el host convierte sus coordenadas de puntero, este componente nunca lee el puntero.

`class` se añade a la lista de clases de la raíz desde la propia cadena de la página, junto a la clase de capa de arrastre de la paleta: el único gancho de host del que dependen las páginas que todavía usan este componente.

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px",
        DragLayer {
            drag_item: Some(DragItem {
                id: "task-42".to_string(),
                label: "Refactor the billing adapter".to_string(),
                item_type: "Task".to_string(),
            }),
            position: (24, 24),
            is_dragging: true,
        }
    }
}
```

Un fotograma fijo de la vista previa heredada: la tarjeta en (24, 24). La superposición misma está fija a la ventana y pinta sobre todo, así que una vista previa solo de página la muestra naturalmente sobre la superficie del ejemplo.

## La superposición de zona de soltada

`show_drop_zones` añade un segundo bloque dentro de la misma superposición: un contenedor de zona a todo el recuadro que contiene una caja «Drop here» discontinua, centrada por su propio estilo en línea, con el borde discontinuo del color primario y un tinte claro. Es una **pista de presencia, no un objetivo de soltada**: la raíz de la superposición es `pointer-events: none`, así que la caja es inerte al puntero diga lo que diga la propia regla `:hover` de la hoja, y un host que necesite objetivos de soltada reales los implementa y los cablea por sí mismo. Como la tarjeta, solo se renderiza mientras `is_dragging` está activo.

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px",
        DragLayer {
            drag_item: Some(DragItem {
                id: "asset-7".to_string(),
                label: "hero-banner.webp".to_string(),
                item_type: "Asset".to_string(),
            }),
            position: (160, 40),
            is_dragging: true,
            show_drop_zones: true,
        }
    }
}
```

## Migrar fuera de él

La pareja actual sustituye las dos mitades de este componente en orden inverso: la **respuesta al arrastre** la renderiza ahora la propia superficie de origen —`data-dragging` en la fila o la celda, bordes `data-placeholder` / `data-placeholder-row`, la fila fantasma en la cuadrícula y la clase ghost montada por el host— y la **posición** ya no es una prop sino una medición que posee el host (`draggable_list_placeholder_for`, `draggable_grid_row_for` / `draggable_grid_col_for` toman puntos medios, no píxeles).

Lo que la pareja más nueva no da a una página que migra es una vista previa flotante libre y desprendida de la lista. Si una página de verdad necesita una, una superposición del host que opte por la clase ghost espejada (`hk-draggable-list-ghost` o `hk-draggable-grid-ghost`) pinta con las mismas reglas de hoja que el tiempo de ejecución de Vue: esa es la forma soportada; mantenga `DragLayer` solo mientras la migración esté en curso.

<!-- api:start -->
## API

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

## Accesibilidad

- La superposición es invisible a la tecnología de asistencia en el sentido que importa: es una capa fija de `div`s simples y texto, sin roles, sin región viva y sin foco. Los usuarios de lector de pantalla no aprenden nada de ella: el arrastre no se anuncia cuando empieza ni cuando termina.
- La caja «Drop here» es texto decorativo dentro de una capa `pointer-events: none`. No es un botón, no es enfocable y no es enseñable; no confíe en ella para comunicar un objetivo válido.
- La etiqueta y el texto de tipo de la tarjeta se leen en orden de DOM si un usuario navega hacia dentro de la capa, cosa que normalmente no hará: la capa no es enfocable.
- Como el host posee el gesto, el host posee también la vía accesible: anuncie el inicio del arrastre y el resultado de la soltada en su propia región viva, y ofrezca una alternativa de teclado (botones de movimiento, un menú de reordenación) si el orden importa.
- La pareja actual ([DraggableList](./draggable-list.md), [DraggableGrid](./draggable-grid.md)) tiene la misma limitación —sus agarres son decoración y la reordenación es solo con puntero—, así que migrar estrecha la superficie pero no resuelve por sí solo la ruta de teclado.

## Componentes relacionados

- [DraggableList](./draggable-list.md) — la lista reordenable actual, con respuesta al arrastre dentro de la superficie.
- [DraggableGrid](./draggable-grid.md) — la cuadrícula reordenable actual, con un slot de añadir y una fila fantasma.
- La pareja actual no tiene ninguna vista previa flotante: ambas dibujan su respuesta en su sitio, y un ghost montado por el host es el reemplazo más cercano para la tarjeta de esta capa.
