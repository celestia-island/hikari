---
title: Carrusel (heredado)
icon: gallery-horizontal
component:
  layer: layer3
  group: canvas-visualization
  order: 250
  rust: Carousel
---

# Carousel (legacy) Carrusel (heredado)

`Carousel` es el deslizador de imágenes y contenido del crate de Rust: una pista que se desplaza horizontalmente con los hijos que le pase, un par de botones de flecha, puntos o línea indicadores, y un temporizador de reproducción automática opcional con un conmutador de pausa. Es el único componente de presentación de diapositivas del crate.

Esta página documenta una **superficie de migración heredada**. `Carousel` se asentó en el crate de Rust antes de que existieran las páginas de componentes y **no tiene réplica en Vue**: `packages/vue/src` no incluye ningún `HkCarousel`, así que nada en el barrel de Vue exporta uno. El componente está documentado para que un host de Rust pueda seguir usándolo y para que un reemplazo tenga un contrato explícito del que migrar; trate su forma como congelada en lugar de como el patrón de la casa para nuevas presentaciones de diapositivas.

- El modelo de diapositivas es «hijos de la pista, uno por diapositiva»: `total` es el número de hijos del fragmento, y un hijo que no es un elemento (un nodo de texto, un fragmento anidado) rompe el recuento. Eso lo convierte en una mala base para una galería dirigida por datos: un host con un array de imágenes hace mejor renderizando la tira él mismo.
- Una sola imagen fija que deba sobrevivir a una carga lenta o fallida es [ImagePreview](./image-preview.md); una sola imagen fija abierta a pantalla completa sobre la página es [ImageLightbox](./image-lightbox.md). Una tira de tarjetas dispuestas en carriles es [Kanban](./kanban.md).
- Las mitades de audio y vídeo de la misma familia heredada de medios son [AudioPlayer (legacy)](./audio-player.md) y [VideoPlayer (legacy)](./video-player.md).

## Importación

```rust
use hikari_components::*;          // Carousel, CarouselIndicatorPosition, CarouselIndicatorType
use hikari_components::prelude::*; // CarouselProps, rsx!, VNode
```

`Carousel` es una función simple, `Carousel(CarouselProps { … })`; dentro de `rsx!` la forma de elemento es `Carousel { … }`. Sus hijos son las diapositivas —el slot predeterminado—, así que el número de hijos que pase *es* el recuento de diapositivas.

## Diapositivas y la pista

La raíz es `div.hk-carousel` (relativo, `overflow: hidden`, un radio pequeño, un fondo de contenedor); dentro, `div.hk-carousel-track` es una fila flex cuyo estilo en línea es un `translateX` de `-100% × currentIndex`. Cada hijo de la pista mide por lo tanto el ancho de una diapositiva **si el propio hijo llena la pista**; el componente no fija ningún ancho a una diapositiva, que es la trampa que convierte una lista ingenua de `<div>` en una pila de bloques a todo el ancho en lugar de una fila de tarjetas. Dé a cada hijo un ancho explícito o `flex: 0 0 100%`.

```hikari rust
rsx! {
    div { style: "max-width:360px",
        Carousel {
            autoplay: 0,
            show_pause: false,
            div { style: "height:140px;background:#1d232c;color:#c9d1d9;display:grid;place-items:center", "Slide one" }
            div { style: "height:140px;background:#161b22;color:#c9d1d9;display:grid;place-items:center", "Slide two" }
            div { style: "height:140px;background:#0d1117;color:#c9d1d9;display:grid;place-items:center", "Slide three" }
        }
    }
}
```

Con `autoplay: 0` el temporizador nunca se arma, así que el botón de pausa tampoco se renderiza (`show_pause && autoplay > 0 && total > 1`).

## Flechas, indicadores y el conmutador de pausa

`show_arrows` (predeterminado `true`) renderiza dos botones redondos posicionados en absoluto, `‹` y `›`, de 40px de diámetro, situados a 16px de cada lado y centrados verticalmente. Ambos quedan `disabled` cuando hay como mucho una diapositiva. `indicator_type` elige `Dots` (una fila centrada de puntos de 8px a 16px del borde inferior), `Line` (una barra de 4px a todo el ancho) o `Hidden`; `indicator_position` nomina `Bottom` / `Top` / `Left` / `Right`, pero solo el inferior y el superior llegan realmente a la hoja: izquierda y derecha colapsan el indicador a oculto, porque las clases del indicador son la fila de puntos o la línea inferior y el conmutador de posición no tiene CSS para los casos verticales.

Los puntos son elementos button reales que llevan `aria-label="Slide {n}"`, `disabled` cuando hay como mucho una diapositiva, y el activo recibe `hk-carousel-dot-active`. La pulsación de cada punto escribe el índice directamente.

```hikari rust
rsx! {
    div { style: "display:grid;gap:24px;max-width:360px",
        Carousel {
            autoplay: 0,
            show_pause: false,
            indicator_type: CarouselIndicatorType::Dots,
            div { style: "height:120px;background:#1d232c;color:#c9d1d9;display:grid;place-items:center", "Dots" }
            div { style: "height:120px;background:#161b22;color:#c9d1d9;display:grid;place-items:center", "Second" }
        }
        Carousel {
            autoplay: 0,
            show_pause: false,
            show_arrows: false,
            indicator_type: CarouselIndicatorType::Line,
            div { style: "height:120px;background:#1d232c;color:#c9d1d9;display:grid;place-items:center", "Line, no arrows" }
            div { style: "height:120px;background:#161b22;color:#c9d1d9;display:grid;place-items:center", "Second" }
        }
    }
}
```

## Reproducción automática, `infinite` e `initial_paused`

`autoplay` es un **intervalo en milisegundos** (`5000` por defecto; `0` lo desactiva). El temporizador es un `set_timeout` de un solo disparo que se rearma mediante un `use_effect`: cada tic se dispara `autoplay` milisegundos después y el efecto solo se vuelve a ejecutar cuando cambian el intervalo, la marca de pausa o el recuento de diapositivas; **no** se vuelve a ejecutar cuando cambia el índice, así que el temporizador se arma una vez y la diapositiva que avanza es la que sea que tenga el índice en ese momento.

`infinite` decide qué ocurre al final: con `infinite` el índice siguiente da la vuelta, y sin él el movimiento se detiene en la última diapositiva, pero el temporizador sigue rearmándose, así que un carrusel con reproducción automática y no infinito ocupa el reloj para siempre después de llegar al final. Ponga `autoplay: 0` para una galería sin bucle.

`initial_paused` siembra la marca de pausa; el botón de pausa (mostrado solo con `show_pause && autoplay > 0 && total > 1`) la alterna y cambia entre un glifo de reproducir y uno de pausar con `aria-label` «Play» / «Pause».

```hikari rust
rsx! {
    div { style: "max-width:360px",
        Carousel {
            autoplay: 4000,
            infinite: true,
            initial_paused: true,
            indicator_type: CarouselIndicatorType::Line,
            div { style: "height:130px;background:#1d232c;color:#c9d1d9;display:grid;place-items:center", "Paused at start" }
            div { style: "height:130px;background:#161b22;color:#c9d1d9;display:grid;place-items:center", "Second" }
        }
    }
}
```

La instantánea muestra el estado en pausa: el botón de pausa lleva el glifo de reproducir y la etiqueta «Play». Una instantánea nunca ejecuta el temporizador, así que la diapositiva en la que se aparca es la primera diga lo que diga el intervalo.

## Notas del código fuente: lo que una migración no debe heredar

- **Una diapositiva no tiene ancho.** La pista es una fila flex de sus hijos, y el componente no asigna a ninguno un ancho de diapositiva; un hijo que no llena la pista se desalinea de la aritmética del `translateX`. Es la razón principal para construir una galería en lugar de envolver una.
- **`indicator_position` es parcialmente inerte.** `Top` y `Bottom` se asignan a la misma lista de clases de fila de puntos, y `Left` / `Right` colapsan el indicador a `hk-carousel-indicators-hidden` porque la hoja no tiene regla de indicador vertical.
- **Aquí no existen extras del tipo `show_slider`**, pero el hueco equivalente sí: no hay props `class` ni `style` en el carrusel, así que un host no puede dimensionar ni tematizar la raíz sin un selector ancestro.
- **El temporizador se rearma con independencia del final.** Sin `infinite`, el índice deja de avanzar en la última diapositiva mientras el timeout sigue programándose.

<!-- api:start -->
## API

### Rust

**Propiedades** — `Carousel`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `children` | `Element` | `(empty)` | — |
| `autoplay` | `u64` | `5000` | — |
| `show_arrows` | `bool` | `true` | — |
| `indicator_position` | `CarouselIndicatorPosition` | `CarouselIndicatorPosition::Bottom` | — |
| `indicator_type` | `CarouselIndicatorType` | `CarouselIndicatorType::Dots` | — |
| `show_pause` | `bool` | `true` | — |
| `infinite` | `bool` | `false` | — |
| `initial_paused` | `bool` | `false` | — |

<!-- api:end -->

## Accesibilidad

- Las flechas solo llevan un glifo (`‹` / `›`) y ningún `aria-label`, así que un lector de pantalla las anuncia como «button» dos veces. Los puntos sí tienen nombre («Slide 1», «Slide 2»), que es lo que hace de la fila de puntos el control más usable.
- No hay `role="region"`, ni `aria-roledescription="carousel"`, ni región viva: cambiar de diapositiva no anuncia nada, y un usuario que no estaba mirando la tira no sabrá que se ha movido.
- La reproducción automática es una fuente de movimiento y de cambio de contenido que no respeta la preferencia de movimiento reducido ni tiene pausa automática al pasar por encima o al enfocar. Pasar `initial_paused: true` (o `autoplay: 0`) es el único valor predeterminado seguro hasta que un host cablee su propia pausa.
- Cada diapositiva es lo que usted haya renderizado: si es una imagen, dele un texto alternativo real; el carrusel no añade ninguno.
- El contenido de las diapositivas está en el DOM esté o no en pantalla (la pista se traslada, no se filtra), así que un lector de pantalla lee todas las diapositivas y un orden de tabulación pasa por todas ellas.

## Componentes relacionados

- [ImagePreview](./image-preview.md) — el mosaico de imagen única con estados de carga, error y reintento, para una sola imagen en lugar de una tira.
