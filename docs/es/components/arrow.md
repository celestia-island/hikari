---
title: Indicador de dirección
icon: arrow-right
component:
  layer: layer1
  group: typography
  order: 80
  rust: Arrow
---

# Arrow Indicador de dirección

`Arrow` es el indicador de dirección exclusivo de Rust: un único glifo —la marca de cheurón de lucide— dentro de un span que gira mediante una clase de dirección, de modo que un caret colapsado, un caret expandido y una marca de «ir» son el mismo componente con cuatro valores de `transform`. No lleva estado ni evento; es el glifo, no el disclosure.

Esta página documenta un **componente nativo del crate de Rust (el original anterior al espejo)**. `Arrow` nació en el crate de Rust antes de que existieran las páginas de componentes, y todavía hoy se compone dentro de componentes vivos: el `Menu` vivo lo dibuja como el caret del título de un submenú, y `TreeNodeArrow` —el caret de expandir/plegar de un nodo de árbol— es una envoltura fina sobre él. El sistema de diseño no tiene una réplica en Vue para él: `packages/vue/src` no incluye ningún `HkArrow`, así que nada en el barrel de Vue exporta uno y el espejo de hoja de estilos compartida que describen las demás páginas no tiene contraparte aquí. El componente está documentado para que esos llamadores y un host de Rust puedan seguir usándolo; trate su forma como congelada, y que las nuevas superficies no la tomen como el patrón de la casa para nuevos indicadores.

- El reemplazo más cercano es un glifo de icono que el propio host gira: `MdiIcon::ArrowRight` (o `MdiIcon::ChevronRight`) a través de `Icon`, con un contenedor cuyo `style` lleve la rotación.
- El glifo es un único cheurón en todas las direcciones: `Direction` nunca cambia la marca que se dibuja, solo la rotación aplicada al contenedor — `Right` es `0deg`, `Down` `90deg`, `Up` `-90deg` y `Left` `180deg`. Por lo tanto, un cheurón y una flecha no son dos aspectos distintos aquí.
- Un cheurón que alterna los hijos de un nodo de árbol es asunto de ese árbol, no de este átomo: el átomo no tiene estado expandido ni manejador de clic.

## Importación

```rust
use hikari_components::*;          // Arrow, ArrowDirection
use hikari_components::prelude::*; // rsx!, VNode, Icon, MdiIcon
```

`Arrow` es una función simple, `Arrow(ArrowProps { … })`; dentro de `rsx!` la forma de elemento es `Arrow { … }` y toda prop puede omitirse. No tiene hijos: nada de lo que se pase como hijo se renderiza.

## Dirección

`direction` es uno de `Right` (el valor predeterminado), `Down`, `Up` y `Left`, y lo transporta una clase de rotación en el span contenedor. Como la marca base apunta a la derecha, `Right` es el caso sin rotación y los otros tres son el mismo glifo girado un cuarto de vuelta, un cuarto negativo y media vuelta.

```hikari rust
rsx! {
    div { style: "display:flex;align-items:center;gap:8px",
        span { "Collapsed" }
        Arrow { direction: ArrowDirection::Right, size: 16 }
        span { "Expanded" }
        Arrow { direction: ArrowDirection::Down, size: 16 }
        Arrow { direction: ArrowDirection::Up, size: 16 }
        Arrow { direction: ArrowDirection::Left, size: 16 }
    }
}
```

## Tamaño

`size` es un `u32` y vale `16` por defecto. Solo `14`, `16` y `20` tienen una clase de tamaño propia; **cualquier otro número sigue dimensionando el glifo** (el icono se dibuja con esa cantidad de píxeles) pero el span contenedor no recibe clase de ancho ni de alto, así que la caja que ocupa deja de coincidir con la marca. Pase uno de los tres escalones en lugar de un número arbitrario, y revise el diseño si no puede.

```hikari rust
rsx! {
    div { style: "display:flex;align-items:center;gap:12px",
        Arrow { direction: ArrowDirection::Right, size: 14 }
        Arrow { direction: ArrowDirection::Right, size: 16 }
        Arrow { direction: ArrowDirection::Right, size: 20 }
    }
}
```

## Decoración y la vía de escape

La marca es decoración, y la hoja tiene una utilidad justo para eso: `hk-hidden` establece `display: none`, que es como un host elimina la flecha sin desmontar el bloque. `class` se añade después de las propias clases de dirección y tamaño del componente, así que una regla del host con la misma especificidad puede anular la rotación.

```hikari rust
rsx! {
    div { style: "display:flex;align-items:center;gap:12px",
        Arrow { direction: ArrowDirection::Right, size: 16 }
        Arrow { direction: ArrowDirection::Right, size: 16, class: "hk-hidden".to_string() }
    }
}
```

<!-- api:start -->
## API

### Rust

**Propiedades** — `Arrow`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `direction` | `ArrowDirection` | `ArrowDirection::Right` | — |
| `size` | `u32` | `16` | — |
| `class` | `String` | `""` | — |

<!-- api:end -->

## Accesibilidad

- La marca es decorativa: el glifo es un icono dentro de un span, y el componente no establece `aria-hidden`, ni `role`, ni etiqueta. Cuando la flecha es lo único que indica al lector lo que ocurrirá (un caret de disclosure, una señal de «siguiente»), ponga el significado en el texto adyacente, o oculte la flecha y etiquete el control.
- El span no es interactivo ni enfocable, así que no añade ninguna parada al orden de tabulación ni ningún objetivo de clic; el control que alterna algo es el botón del host, y la flecha es su decoración.
- La rotación es un `transform` de CSS. La hoja no incluye ninguna transición para ella (la que existía está comentada a propósito, para que un efecto de resplandor alrededor de la marca no la anime), así que un cambio de dirección es instantáneo: nada que respetar bajo `prefers-reduced-motion`.
- El tamaño se pasa directamente al glifo, así que un `size` muy por debajo de `14` encoge la marca por debajo de cualquier objetivo cómodo; si la flecha cumple una función, manténgala en uno de los tres escalones con nombre.

## Componentes relacionados

- [HkQuote](./quote.md) — el bloque de prosa citada; su barra de acento es la otra marca direccional en línea del sistema.
- [HkKbd](./kbd.md) — el átomo de tecla, para un atajo al que se empareja la flecha.
