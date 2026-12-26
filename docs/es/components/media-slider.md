---
title: Deslizador de medios
icon: audio-lines
component:
  layer: layer3
  group: media-viewer
  order: 622
  vue: HkMediaSlider
  rust: MediaSlider
  parent: media-player
---

# MediaSlider Deslizador de medios

- Recurra a él directamente cuando un valor sea una posición en el tiempo o un nivel, y la gramática visual deba coincidir con la del reproductor: un depurador sobre un cursor de flujo del lado del servidor, una vista previa a una ratio fija, un relleno de solo lectura.
- Para un deslizador numérico de propósito general con etiqueta de formulario y flechas de teclado, la biblioteca tiene su propio deslizador; esta pista está afinada para medios: sin fila de etiqueta, sin marcas de paso, y una geometría de carril pensada en torno a un pulgar de 12px.
- La barra que lo compone es [MediaControlBar](./media-control-bar.md); el visualizador que se sitúa sobre el reproductor de audio es [MediaVisualizer](./media-visualizer.md).

## Importación

```tsx
import { HkMediaSlider } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // MediaSlider, MediaSliderSize
use hikari_components::prelude::*; // MediaSliderProps, rsx!, VNode
```

Vue requiere `ratio`; `ratioEnd`, `buffered`, `disabled`, `ariaLabel` y `size` son opcionales. La forma en Rust es una función simple, `MediaSlider(MediaSliderProps { … })`, donde `size` es `MediaSliderSize::{Md, Sm}` (md es el predeterminado) y `ratio` vale `0.0` por defecto porque toda prop de Rust debe ser construible sin argumentos.

## El carril y los dos rellenos

El carril dibujable está sangrado por el radio del pulgar —6px, porque el pulgar mide 12px en todos los tamaños— en cada extremo, mediante la variable en línea `--hk-media-slider-rail-inset`. Eso es lo que hace que un pulgar aparcado en 0 o en 1 descanse **sobre** el tope del carril en lugar de colgar de él; los dos rellenos también son píldoras con topes redondeados en ambos extremos, a juego con los del carril.

El relleno y el carril de búfer se dibujan como `calc(F% - Npx)` y el pulgar como `calc(F% ± Npx)`: una expansión lineal de `inset + (100% - 2·inset)·f` que mantiene la geometría exacta sin lecturas de disposición.

```hikari tsx
import { HkMediaSlider } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "24px", width: "420px" };

export default () => (
  <div style={column}>
    <HkMediaSlider ratio={0.42} buffered={0.6} ariaLabel="Seek" />
    <HkMediaSlider ratio={0.42} ariaLabel="Seek" />
    <HkMediaSlider ratio={1} ariaLabel="Seek" />
    <HkMediaSlider ratio={0} ariaLabel="Seek" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:24px;width:420px",
        MediaSlider { ratio: 0.42, buffered: 0.6, aria_label: Some("Seek".to_string()) }
        MediaSlider { ratio: 0.42, aria_label: Some("Seek".to_string()) }
        MediaSlider { ratio: 1.0, aria_label: Some("Seek".to_string()) }
        MediaSlider { ratio: 0.0, aria_label: Some("Seek".to_string()) }
    }
}
```

Las cuatro pistas de arriba son los extremos y un punto interior: con búfer y reproducido, solo reproducido, aparcado al final, aparcado al principio. Nada se fija en el renderizado —Vue pinta `ratio * 100`% tal cual y deja el fijado a la vía del puntero y al reproductor propietario—, así que una ratio fuera de `0..1` la debe corregir quien llama, no este componente.

## Tamaño, deshabilitado y el valor accesible

`size` es `"md"` (la altura de la barra de búsqueda) o `"sm"` (la de la escalera de volumen); recae como `data-size` en la raíz y la hoja hace el resto. `disabled` añade `is-disabled` y deja inertes todos los manejadores de puntero. `ariaLabel` nombra la pista: la barra pasa «Seek» o «Volume»; y el valor siempre se expone como porcentaje: `aria-valuenow` es `Math.round(ratio * 100)` entre `aria-valuemin="0"` y `aria-valuemax="100"`.

```hikari tsx
import { HkMediaSlider } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "24px", width: "420px" };

export default () => (
  <div style={column}>
    <HkMediaSlider ratio={0.35} size="md" ariaLabel="Seek" />
    <HkMediaSlider ratio={0.35} size="sm" ariaLabel="Volume" />
    <HkMediaSlider ratio={0.35} disabled ariaLabel="Seek" />
    <HkMediaSlider ratio={0.5} ariaLabel="Stream position" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:24px;width:420px",
        MediaSlider { ratio: 0.35, size: MediaSliderSize::Md, aria_label: Some("Seek".to_string()) }
        MediaSlider { ratio: 0.35, size: MediaSliderSize::Sm, aria_label: Some("Volume".to_string()) }
        MediaSlider { ratio: 0.35, disabled: true, aria_label: Some("Seek".to_string()) }
        MediaSlider { ratio: 0.5, instance_key: "stream-position".to_string(), aria_label: Some("Stream position".to_string()) }
    }
}
```

`[D]` La pista de Rust añade una prop que Vue no tiene: `instance_key` registra el arrastre en un conjunto a nivel de módulo, así que dos deslizadores en una página nunca comparten un arrastre: un arrastre de búsqueda que se desliza sobre la barra de volumen no debe emitir ratios de volumen. Vue no lo necesita porque cada instancia guarda su propio indicador en un cierre.

## Arrastrar, y adónde puede ir el puntero

Vue captura el puntero al pulsar y sigue `pointermove` / `pointerup` / `pointercancel` en `window`, así que un arrastre que sale de la pista sigue emitiendo hasta soltar. El espejo vincula la familia **mouse** en la raíz (`mousedown` / `mousemove` / `mouseup`), porque un componente allí no puede poseer escuchas de ventana; las consecuencias se dice, no se ocultan: un arrastre que sale de la pista deja de emitir hasta que el puntero vuelve, una suelta fuera de la pista se recupera del estado del botón (`buttons == 0` termina el arrastre), y una pantalla táctil no produce ninguna secuencia de `mousemove`, así que **el arrastre táctil no está disponible**: un toque sigue buscando.

La ratio resultante se calcula a partir del carril medido, no de la ratio del ancho del elemento: `ratioFrom(clientX)` en Vue, `media_slider_ratio_from_pointer` en Rust, ambos fijando a `0..1` y ambos sin responder nada ante un carril demasiado fino para medirse en lugar de inventar una posición.

```hikari tsx
import { HkMediaSlider } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";
import { ref } from "vue";

const wrap: CSSProperties = { display: "grid", gap: "12px", width: "420px" };
const position = ref(0.25);

export default () => (
  <div style={wrap}>
    <HkMediaSlider
      ratio={position.value}
      buffered={0.8}
      ariaLabel="Stream position"
      onUpdate:ratio={(ratio: number) => { position.value = ratio; }}
    />
    <p style={{ margin: 0, fontSize: "13px" }}>{Math.round(position.value * 100)}%</p>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;width:420px",
        MediaSlider {
            instance_key: "stream-position".to_string(),
            ratio: 0.25,
            buffered: 0.8,
            aria_label: Some("Stream position".to_string()),
            on_update_ratio: Some(event_handler(move |ratio: f64| { let _ = ratio; })),
        }
        p { style: "margin:0;font-size:13px", "25%" }
    }
}
```

`update:ratio` se dispara en la propia pulsación y después de forma continua mientras se arrastra, así que el host puede depurar en vivo. `ratio` es controlada en ambas formas: el deslizador nunca mueve su propio relleno, informa la ratio y el host la vuelve a escribir, que es también por lo que el `on_update_ratio` del par de Rust de arriba es todo el contrato de interacción.

**Límite de la instantánea.** Un fence de Rust dibuja el fotograma fijo de la ratio que se le da y no ejecuta nada; el cierre `on_update_ratio` del par de arriba nunca se invoca, y una instantánea no puede mostrar un arrastre en curso.

## Forma de intervalo: dos tiradores sobre un tramo

Pase `ratioEnd` y la pista se convierte en un intervalo: una banda de selección más clara sustituye al relleno, y aparecen dos tiradores enfocables — «inicio» y «fin» — en `ratio` y `ratioEnd`. Arrastrar un tirador nunca cruza el otro: el inicio se detiene en el fin, el fin en el inicio. Una pulsación en la pista toma el extremo más cercano. Las flechas mueven el extremo enfocado un 5 % (1 % con Mayús). Sin `ratioEnd`, el contrato de tirador único de arriba queda intacto.

```hikari tsx
import { HkMediaSlider } from "@celestia-island/hikari";
import { ref } from "vue";

export default () => {
  const from = ref(0.2);
  const to = ref(0.8);
  return (
    <div style={{ width: 320 }}>
      <HkMediaSlider
        ratio={from.value}
        ratioEnd={to.value}
        ariaLabel="Segment"
        onUpdate:ratio={(v) => (from.value = v)}
        onUpdate:ratioEnd={(v) => (to.value = v)}
      />
    </div>
  );
};
```

Es la forma sobre la que va un segmento de medios (un tramo `from–to` con una nota); el reproductor expone el reloj contra el que se leen ambos extremos — véase [MediaPlayer](./media-player.md).

<!-- api:start -->
## API

### Vue

**Propiedades**

| Nombre | Tipo | Predeterminado | Obligatorio |
| --- | --- | --- | --- |
| `ratio` | `Number` | — | ✓ |
| `ratioEnd` | `Number` | `undefined` | — |
| `buffered` | `Number` | `0` | — |
| `disabled` | `Boolean` | `false` | — |
| `ariaLabel` | `String` | `undefined` | — |
| `size` | <code>String as () =&gt; "md" &#124; "sm"</code> | `"md"` | — |

**Eventos**

| Evento | Argumento |
| --- | --- |
| `update:ratio` | `number` |
| `update:ratioEnd` | `number` |

### Rust

**Propiedades** — `MediaSlider`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `instance_key` | `String` | `""` | Registry slot for the drag flag — one entry per slider instance (see the module header's state contract). |
| `ratio` | `f64` | `0.0` | Controlled position across the track, `0..1` (required upstream; `0.0` here because Rust props need a `Default`). |
| `buffered` | `f64` | `0.0` | Secondary (buffered) fill behind the played fill, `0..1`; the bar is only rendered above zero, exactly like Vue. |
| `ratio_end` | `Option<f64>` | `None` | The end of a selected range; `Some` turns the track into the range form (two thumbs and a selection band instead of the fill), exactly like Vue's `ratioEnd`. |
| `disabled` | `bool` | `false` | — |
| `aria_label` | `Option<String>` | `None` | `aria-label` (Vue: `ariaLabel`); omitted when `None`. |
| `size` | `MediaSliderSize` | `MediaSliderSize::Md` | — |
| `class` | `String` | `""` | Vue attribute fallthrough onto the root `<div>`: the control bar's `.hk-media-controls-seek` / `.hk-media-controls-vol` hooks ride here. |
| `on_update_ratio` | `Option<EventHandler<f64>>` | `None` | Emitted continuously while dragging (Vue: `update:ratio`). |
| `on_update_ratio_end` | `Option<EventHandler<f64>>` | `None` | Emitted while the END thumb of a range moves (Vue: `update:ratioEnd`). |

<!-- api:end -->

## Accesibilidad

- La raíz de la pista simple es `role="slider"` con `aria-valuemin="0"`, `aria-valuemax="100"` y un `aria-valuenow` derivado de la ratio, nombrada por `ariaLabel` cuando se pasa y sin nombre en caso contrario: pase siempre una etiqueta. En la forma de intervalo la raíz es `role="group"` y los valores viven en los dos tiradores.
- `tabindex` es `-1` en la pista simple: la pista es una superficie de puntero, **no** una parada de tabulación, y no tiene pasos con teclas de flecha. En la forma de intervalo los dos tiradores SÍ son paradas de tabulación (`tabindex="0"`, `role="slider"`) y toman las flechas — salvo en `disabled`, que retira ambas. Un usuario de teclado alcanza de otro modo la misma intención mediante los botones de la barra propietaria, o los controles del anfitrión.
- `disabled` se expresa con la clase `is-disabled` más manejadores inertes; un `div` no tiene estado deshabilitado nativo y el componente no fija ningún `aria-disabled`, así que un lector de pantalla oye la pista como habilitada: un host que deshabilite una pista debería explicar también por qué a su lado.
- El carril de búfer es decorativo: no lleva texto, ni rol, ni nombre accesible, así que un lector de pantalla oye solo la posición reproducida, que es la posición que el usuario controla.
- En la pista simple el pulgar es decoración dibujada por la hoja — sin rol, sin nombre, sin valor (los lleva la pista); el valor que el usuario oye es el porcentaje de `aria-valuenow`, no la geometría en píxeles. En la forma de intervalo los dos tiradores son controles `role="slider"` reales con sus propios nombres y valores.

## Componentes relacionados

- [MediaControlBar](./media-control-bar.md) — el transporte que monta esta pista dos veces, como barra de búsqueda y como escalera de volumen.
