---
title: Etiqueta (Rust)
icon: tag
component:
  layer: layer1
  group: data-display
  order: 50
  rust: Tag
---

# Tag (Rust) Etiqueta (Rust)

`Tag` es un componente nativo del crate de Rust (el original anterior al espejo): el chip original del crate de Rust, un `<span>` que toma sus clases de las utilidades `TagClass` de la paleta y renderiza un `<button>` desnudo con un glifo de cerrar de 12px cuando `closable` está activo. Mantiene compilando las páginas de Rust existentes; el código nuevo debería preferir el chip de Vue, [HkTag](./tag.md).

- Los dos **no** son espejos uno del otro, a pesar del nombre compartido. `HkTag` es un componente solo de Vue con su propia hoja de estilos y un botón de icono estándar de 16px para su ×; `Tag` es este componente de Rust con clases derivadas de `hi-*` y un botón de cerrar hecho a medida. El mismo nombre en los dos lenguajes significa dos componentes distintos.
- Recurra a él mientras migra una página de Rust que ya renderiza esta forma, y cambie a la gramática del chip de Vue cuando esa página gane una cara de Vue.
- Una etiqueta estática que nunca se descarta es un [Badge](./badge.md): la misma familia de tonos, sin recurso de cerrar.

## Importación

```rust
use hikari_components::*;          // Tag, TagVariant
use hikari_components::prelude::*; // rsx!, VNode, EventHandler, MouseEvent, Icon, MdiIcon
```

La forma en Rust es una función simple, `Tag(TagProps { … })`. Dentro de `rsx!` el tono, la marca de cerrar, la clase y el estilo tienen todos valor predeterminado, y los ejemplos de abajo fijan el tono explícitamente en cada chip: el valor predeterminado propio del componente es `TagVariant::Default`.

## Variantes

Seis tonos: `Default`, `Primary`, `Success`, `Warning`, `Danger` e `Info`, asignados a las variantes de `TagClass` de la paleta. La lista de clases trae también las utilidades de disposición —inline-flex, centrado, un hueco pequeño—, así que el chip es una composición de un solo elemento y el host no tiene que añadir clases.

```hikari rust
rsx! {
    div { style: "display:flex;gap:8px;align-items:center;flex-wrap:wrap",
        Tag { variant: TagVariant::Default, "Default" }
        Tag { variant: TagVariant::Primary, "Primary" }
        Tag { variant: TagVariant::Success, "Success" }
        Tag { variant: TagVariant::Warning, "Warning" }
        Tag { variant: TagVariant::Danger, "Danger" }
        Tag { variant: TagVariant::Info, "Info" }
    }
}
```

## Un glifo inicial y clases del host

El contenido del chip es el slot predeterminado, así que un glifo es un hijo más: el propio `Icon` del crate a 12px se sitúa antes del texto. `class` se añade después de las clases propias del componente, y `style` recae en el mismo `<span>`; ambos son las vías de escape para un host que necesite un tinte o un espaciado puntual sin un componente nuevo.

```hikari rust
rsx! {
    div { style: "display:flex;gap:8px;align-items:center;flex-wrap:wrap",
        Tag { variant: TagVariant::Primary,
            Icon { icon: MdiIcon::Star, size: 12, class: String::new(), color: String::new() }
            "Starred"
        }
        Tag {
            variant: TagVariant::Info,
            class: "host-tag".to_string(),
            style: "border-radius:9999px".to_string(),
            "Pill"
        }
    }
}
```

## Cerrable

`closable` añade un `<button class="hk-tag-close hk-icon-button-16">` que contiene el glifo `MdiIcon::Close` del crate. El glifo no lleva tamaño propio: el control es el escalón estándar de 16px del botón de icono, así que la caja y el glifo vienen los dos de la escalera de esa familia (`--hi-icon-button-icon-size: var(--hi-icon-size-xs)`, hoy 12px) y se mueven con el tema que la reajuste. El botón no tiene texto ni nombre accesible, y `Tag` no ofrece ninguna prop para dárselo: el cerrar que renderiza es un botón de glifo desnudo. Una pulsación llama a `on_close`; el chip no se quita a sí mismo, así que el host posee la lista.

El manejador se clona antes de moverse al cierre, porque el cierre es `Fn` y el campo se toma prestado dentro de él: una instantánea no puede pulsar el botón, así que el ejemplo solo muestra el cableado.

```hikari rust
let on_close_sink = use_signal(|| 0_u32);
let on_close_handler = on_close_sink.clone();
rsx! {
    div { style: "display:flex;gap:8px;align-items:center;flex-wrap:wrap",
        Tag {
            variant: TagVariant::Danger,
            closable: true,
            on_close: Some(event_handler(move |_event: MouseEvent| on_close_sink.set(on_close_handler.read() + 1))),
            "project-atlas"
        }
        Tag { variant: TagVariant::Default, closable: true, "static" }
    }
}
```

<!-- api:start -->
## API

### Rust

**Propiedades** — `Tag`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `variant` | `TagVariant` | `TagVariant::Default` | — |
| `closable` | `bool` | `false` | — |
| `on_close` | `Option<EventHandler<MouseEvent>>` | `None` | — |
| `class` | `String` | `""` | — |
| `style` | `String` | `""` | — |
| `children` | `Element` | `(empty)` | — |

<!-- api:end -->

## Notas

- El glifo de cerrar lo dibuja el `Icon` del crate y no está marcado como `aria-hidden`; el botón en el que se sitúa tampoco lleva nombre. Trate la × como solo para puntero en la práctica, y dé a la fila circundante una ruta de teclado a la misma acción.
- Las clases del chip vienen del constructor de utilidades de la paleta y no de una hoja de estilos de componente, así que un tema que sobrescriba reglas `.hk-tag*` puede que no lo alcance como alcanza al chip de Vue.
- `style` se escribe en el `<span>` tal cual y gana sobre las reglas derivadas de clases solo donde los estilos en línea ganan naturalmente: un host que necesite retiñir el chip escribe las propiedades de color, no una regla completa.
- El chip de Vue [HkTag](./tag.md) es la grafía preferida para superficies nuevas: incluye la × del botón de icono estándar, un `closeLabel` y el escalón `hk-tag-<size>` que este componente no tiene.

## Accesibilidad

- El chip es un `<span>` y no es enfocable; solo es alcanzable el botón de cerrar, y es un `<button>` real, así que Enter y Espacio lo activan.
- El botón de cerrar no tiene nombre accesible. Se anuncia como un botón sin nombre, así que un usuario de lector de pantalla no puede saber a qué chip pertenece; si la eliminación importa, expóngala fuera del chip.
- El tono es solo visual: el texto transporta el significado.

## Componentes relacionados

- [HkTag](./tag.md) — el chip de Vue con el mismo nombre; la grafía preferida, y no un espejo de este componente.
- [Badge](./badge.md) — la etiqueta estática codificada por tono.
- [HkCornerBadge](./corner-badge.md) — una marca anclada a la esquina de otro elemento.
