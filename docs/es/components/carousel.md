---
title: Carrusel
icon: gallery-horizontal
component:
  layer: layer3
  group: canvas-visualization
  order: 250
  vue: HkCarousel
  rust: Carousel
---

# Carousel

`HkCarousel` en Vue y `Carousel` en Rust son el mismo componente a ambos lados de la frontera del crate: un deslizador de imágenes/contenido — una pista desplazada horizontalmente que lleva los hijos que pases, un par de botones redondos con flechas, indicador de puntos o de línea, y un temporizador de reproducción automática con interruptor de pausa. Es el único componente de pase de diapositivas del crate, y es un espejo de herencia a paridad: existe para que una página Rust y una página Vue dibujen la misma banda, no para que las superficies nuevas lo elijan.

- El modelo de diapositiva es «los hijos de la pista, un hijo por diapositiva»: el número de diapositivas es el número de hijos pasados, y el componente no asigna ninguna anchura a una diapositiva — un hijo que no llene la pista rompe la matemática del `translateX`. Eso lo convierte en la base equivocada para una galería dirigida por datos — un anfitrión con un array de imágenes hará mejor en dibujar la banda por sí mismo.
- Una imagen fija que deba sobrevivir a una carga lenta o rota es [ImagePreview](./image-preview.md); una imagen fija abierta a pantalla completa sobre la página es [ImageLightbox](./image-lightbox.md). Una banda de tarjetas repartidas en carriles es [Kanban](./kanban.md).
- Las mitades de audio y vídeo de la misma familia de medios heredada son [AudioPlayer (legacy)](./audio-player.md) y [VideoPlayer (legacy)](./video-player.md).

## Import

```tsx
import { HkCarousel } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Carousel, CarouselIndicatorPosition, CarouselIndicatorType
use hikari_components::prelude::*; // CarouselProps, rsx!, VNode
```

Las dos mitades toman la misma superficie de ocho campos. La forma Rust es `Carousel(CarouselProps { … })` — dentro de `rsx!` la forma elemento es `Carousel { … }` — y sus hijos son las diapositivas: el slot por defecto, así que el número de hijos que pases *es* el número de diapositivas. La forma Vue escribe los mismos campos como `autoplay`, `showArrows`, `indicatorPosition`, `indicatorType`, `showPause`, `infinite` y `initialPaused`, con las diapositivas en el slot por defecto.

**[D]** Una desviación deliberada del espejo: la mitad Rust cuenta los hijos de un `VNode::Fragment`, así que un único hijo sin fragmento (un elemento desnudo o un nodo de texto) cuenta como cero diapositivas; la mitad Vue cuenta los hijos del slot por defecto — cada hijo es una diapositiva, sea cual sea el tipo de nodo. Alimenta a ambas mitades una lista de elementos y coincidirán.

## Las diapositivas y la pista

La raíz es `div.hk-carousel` (relative, `overflow: hidden`, un radio pequeño, un fondo de contenedor); dentro de ella `div.hk-carousel-track` es una fila flex cuyo estilo en línea es un `translateX` de `-100% × currentIndex`. Cada hijo de la pista es por tanto una diapositiva de ancho **si el hijo mismo llena la pista** — el componente no asigna anchura alguna a una diapositiva, y ahí está la trampa que convierte una lista ingenua de `<div>` en una pila de bloques de anchura completa en vez de una fila de tarjetas. Da a cada hijo una anchura explícita o `flex: 0 0 100%`.

```hikari tsx
import { HkCarousel } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { maxWidth: "360px" };
const slide: CSSProperties = {
  flex: "0 0 100%",
  height: "140px",
  display: "grid",
  placeItems: "center",
  color: "#c9d1d9",
};

export default () => (
  <div style={frame}>
    <HkCarousel autoplay={0} showPause={false}>
      <div style={{ ...slide, background: "#1d232c" }}>Slide one</div>
      <div style={{ ...slide, background: "#161b22" }}>Slide two</div>
      <div style={{ ...slide, background: "#0d1117" }}>Slide three</div>
    </HkCarousel>
  </div>
);
```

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

## Las flechas, el indicador y el interruptor de pausa

`show_arrows` (por defecto `true`) renderiza dos botones redondos absolutamente posicionados, `‹` y `›`, de 40px de ancho, a 16px de cada lado y centrados verticalmente. Ambos están `disabled` cuando hay como máximo una diapositiva. `indicator_type` elige `Dots` (una fila centrada de botones de 8px a 16px por encima del borde inferior), `Line` (una barra de 4px a todo el ancho — que *todavía* lleva dentro la fila de puntos, porque el contenedor de la banda se construye una vez y los puntos se extienden dentro de él en ambas mitades) o `Hidden`; `indicator_position` designa `Bottom` / `Top` / `Left` / `Right`, pero solo bottom y top alcanzan realmente la hoja — left y right pliegan la banda en `hk-carousel-indicators-hidden`, porque las clases del indicador son la fila de puntos o la línea inferior y el conmutador de posición no tiene CSS para los casos verticales.

Los puntos son elementos button reales que llevan `aria-label="Slide {n}"`, `disabled` cuando hay como máximo una diapositiva, y el activo recibe `hk-carousel-dot-active`. La pulsación de cada punto escribe el índice directamente. Una escisión de localización: la mitad Vue lee los textos de la banda del catálogo (`hikari::carousel.slideLabel`, `hikari::carousel.play`, `hikari::carousel.pause`), así que los nombres siguen la lengua de la página; la mitad Rust escribe los literales ingleses. Los glifos de las flechas son texto desnudo `‹` / `›` sin nombre accesible en ambas mitades.

```hikari tsx
import { HkCarousel } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "24px", maxWidth: "360px" };
const slide: CSSProperties = {
  flex: "0 0 100%",
  height: "120px",
  display: "grid",
  placeItems: "center",
  color: "#c9d1d9",
};

export default () => (
  <div style={column}>
    <HkCarousel autoplay={0} showPause={false}>
      <div style={{ ...slide, background: "#1d232c" }}>Dots</div>
      <div style={{ ...slide, background: "#161b22" }}>Second</div>
    </HkCarousel>
    <HkCarousel autoplay={0} showPause={false} showArrows={false} indicatorType="line">
      <div style={{ ...slide, background: "#1d232c" }}>Line, no arrows</div>
      <div style={{ ...slide, background: "#161b22" }}>Second</div>
    </HkCarousel>
  </div>
);
```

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

## Reproducción automática, `infinite` y `initial_paused`

`autoplay` es un **intervalo en milisegundos** (`5000` por defecto; `0` desactiva el temporizador y, con él, el botón de pausa). El temporizador es de **disparo único** en ambas mitades: cada armado dispara `autoplay` milisegundos más tarde, avanza **una** diapositiva y nunca se rearma por sí mismo — un ciclo de pausa/reanudación lo rearma una vez. En Rust el efecto que lo arma solo auto-rastrea la bandera de pausa (el intervalo y el número de diapositivas son copias capturadas allí); el espejo Vue observa los tres, así que un intervalo o un número cambiados también rearman su temporizador — una divergencia documentada entre las mitades. Pausar **no** cancela un disparo armado: el efecto de Rust no tiene limpieza (el manejador del temporizador se descarta), así que un disparo armado antes de la pausa sigue aterrizando después y avanza una diapositiva más antes de que el carrusel se quede quieto. El espejo Vue conserva ese comportamiento a propósito; sus demás puntos de rearmado (un intervalo nuevo, un número nuevo, reanudar) sí sueltan antes cualquier temporizador sobrante, de modo que nunca hay más de un disparo en vuelo.

`infinite` decide lo que hace un disparo al final: con `infinite` el índice siguiente da la vuelta, sin él el movimiento se detiene en la última diapositiva — pero el disparo armado ocurre igualmente, así que rearmar repetidamente solo acumula disparos en balde. Para una galería sin bucle, pon `autoplay: 0`. Los botones de flecha dan la vuelta en ambos extremos en ambas mitades, con `infinite` o sin él.

`initial_paused` siembra la bandera de pausa; el botón de pausa (que aparece solo con `show_pause && autoplay > 0 && total > 1`) la conmuta e intercambia el glifo de reproducción por el de pausa con el `aria-label` "Play" / "Pause" (las claves de catálogo de arriba en Vue, los literales en Rust).

```hikari tsx
import { HkCarousel } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { maxWidth: "360px" };
const slide: CSSProperties = {
  flex: "0 0 100%",
  height: "130px",
  display: "grid",
  placeItems: "center",
  color: "#c9d1d9",
};

export default () => (
  <div style={frame}>
    <HkCarousel autoplay={4000} infinite initialPaused indicatorType="line">
      <div style={{ ...slide, background: "#1d232c" }}>Paused at start</div>
      <div style={{ ...slide, background: "#161b22" }}>Second</div>
    </HkCarousel>
  </div>
);
```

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

La instantánea muestra el estado en pausa: el botón de pausa lleva el glifo de reproducción y la etiqueta "Play". Una instantánea nunca hace funcionar el temporizador, así que la diapositiva en la que está aparcado es la primera, diga lo que diga el intervalo.

## Notas del fuente: lo que una migración no debe heredar

- **Una diapositiva no tiene anchura.** La pista es una fila flex de tus hijos, y el componente no asigna a ninguno de ellos una anchura de diapositiva; un hijo que no llene la pista se sale de la alineación con la matemática del `translateX`. Esta es la mayor razón para construir una galería en vez de envolver una.
- **`indicator_position` es en parte inerte.** `Top` y `Bottom` ambos se mapen a la misma lista de clases de la fila de puntos, y `Left` / `Right` pliegan la banda en `hk-carousel-indicators-hidden` porque la hoja no tiene regla de indicador vertical.
- **Un disparo por armado.** El temporizador de reproducción automática avanza exactamente una diapositiva por armado y solo se rearma mediante el interruptor de pausa — no es un bucle de intervalo — y pausar no cancela un disparo armado: un disparo armado antes de la pausa aterriza igual, una diapositiva tarde. Una página que quiera reproducción automática continua posee un temporizador real y conduce el índice (las flechas y los puntos de este espejo son la vía de escritura).
- **El carrusel no tiene props `class` ni `style`**: un anfitrión no puede dimensionar ni temerizar la raíz sin un selector de ancestro.

<!-- api:start -->
## API

### Vue

**Propiedades**

| Nombre | Tipo | Predeterminado | Obligatorio |
| --- | --- | --- | --- |
| `autoplay` | `Number` | `5000` | — |
| `showArrows` | `Boolean` | `true` | — |
| `indicatorPosition` | `String as PropType<HkCarouselIndicatorPosition>` | `"bottom"` | — |
| `indicatorType` | `String as PropType<HkCarouselIndicatorType>` | `"dots"` | — |
| `showPause` | `Boolean` | `true` | — |
| `infinite` | `Boolean` | `false` | — |
| `initialPaused` | `Boolean` | `false` | — |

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

- Las flechas llevan solo un glifo (`‹` / `›`) sin `aria-label` en ambas mitades, así que un lector de pantalla las anuncia como «botón» dos veces. Los puntos sí tienen nombres («Slide 1», «Slide 2» — localizados en Vue, literales ingleses en Rust), y eso es lo que hace a la fila de puntos el control más utilizable.
- No hay `role="region"`, ni `aria-roledescription="carousel"`, ni región live: cambiar de diapositiva no anuncia nada, y un usuario que no estaba mirando la banda no sabrá que se movió.
- La reproducción automática es una fuente de movimiento y cambio de contenido sin respeto por la preferencia reduced-motion y sin pausa automática en hover o focus. Pasar `initial_paused: true` (o `autoplay: 0`) es la única marca por defecto segura hasta que un anfitrión cablee una pausa propia — y el temporizador de un disparo por armado significa que el movimiento continuo exige de todos modos un bucle conducido por el anfitrión.
- Cada diapositiva es lo que renderizaste: si es una imagen, dale un texto alt real; el carrusel no añade ninguno.
- El contenido de las diapositivas está en el DOM esté o no en pantalla (la pista se desplaza, no filtra), así que un lector de pantalla lee cada diapositiva y un orden de tabulación recorre todas.

## Componentes relacionados

- [ImagePreview](./image-preview.md) — la tesela de imagen única con estados de carga, error y reintento, para una imagen en vez de una banda.
- [ImageLightbox](./image-lightbox.md) — el visor a pantalla completa para una imagen abierta sobre la página.
