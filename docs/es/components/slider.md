---
title: Slider Deslizador
icon: sliders-horizontal
component:
  layer: layer1
  group: choice-controls
  order: 40
  vue: HkSlider
  rust: Slider
---

# Slider Deslizador

`HkSlider` es el control de rango para ajustes y formularios: un carril, un pulgar persistente, un relleno hasta el pulgar y puntos de marca opcionales, con el valor ajustado a una cuadrícula `step` anclada en `min`. Hacer clic en el carril mueve el pulgar a ese punto y se puede arrastrar tanto con el puntero como con el teclado.

- Para un número tecleado o movido con botones, use [HkNumberInput](./number-input.md).
- Para un número con su propia línea de leyenda y mensaje de validación, envuelva este control en [HkFormField](./form-field.md).
- Para un ajuste de dos estados, use [HkSwitch](./switch.md).

## Importación

```tsx
import { HkSlider } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Slider, SliderSize, Callback
use hikari_components::prelude::*; // rsx!, VNode
```

La forma en Rust es una función simple, `Slider(SliderProps { … })`. Dos diferencias de nombres: Vue llama al valor `modelValue` (una prop obligatoria) y el espejo lo llama `value: f64`, con `0.0` por defecto para que la estructura de props siga siendo construible con `Default`; y el emit vivo `update:modelValue` pasa a ser `on_input`, que se dispara continuamente mientras se arrastra, exactamente como en Vue.

## Valor, límites y paso

`min` y `max` acotan el rango (0 y 100 por defecto), y `step` es la cuadrícula de ajuste: los valores emitidos son siempre `min + n * step`. Un `step` no positivo recurre a `1`. Tanto el valor que se pasa como el que se informa se fijan a `[min, max]` y se ajustan, así que un `modelValue` fuera de la cuadrícula se dibuja en la parada más cercana en lugar de donde se dio. El ejemplo de Vue está en vivo: arrastre los pulgares y la lectura los sigue.

```hikari tsx
import { HkSlider } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "20px", maxWidth: "320px" };
const volume = ref(60);
const opacity = ref(0.5);

export default () => (
  <div style={column}>
    <HkSlider
      modelValue={volume.value}
      onUpdate:modelValue={(value) => (volume.value = value)}
      min={0}
      max={100}
      step={5}
      ariaLabel="Volume"
    />
    <HkSlider
      modelValue={opacity.value}
      onUpdate:modelValue={(value) => (opacity.value = value)}
      min={0}
      max={1}
      step={0.1}
      ariaLabel="Opacity"
    />
    <span>{Math.round(volume.value)} % · opacity {opacity.value.toFixed(1)}</span>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:20px;max-width:320px",
        Slider {
            value: 60.0,
            min: 0.0,
            max: 100.0,
            step: 5.0,
            aria_label: Some("Volume".to_string()),
        }
        Slider {
            value: 0.5,
            min: 0.0,
            max: 1.0,
            step: 0.1,
            aria_label: Some("Opacity".to_string()),
        }
    }
}
```

## Marcas, tamaños y el texto del valor

`showTicks` dibuja un punto por parada, con las paradas ya superadas marcadas como activas. Los puntos solo se dibujan para un recuento de paradas legible: menos de dos paradas, o más de treinta y dos, renderiza el carril desnudo, así que un rango 0–100 con paso 1 se mantiene limpio. `size` es `sm` o `md` (el predeterminado); no hay escalón `lg`. `formatValue` aporta la forma hablada del valor (el `aria-valuetext`), que es como se anuncia un porcentaje o una unidad en lugar de un número desnudo.

El espejo de Rust toma el mismo formateador como `format_value`, un `Callback<f64, String>`: `Callback::new` envuelve una función de un número a su texto hablado.

```hikari tsx
import { HkSlider } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "20px", maxWidth: "320px" };
const percent = (value: number) => `${Math.round(value)}%`;

export default () => (
  <div style={column}>
    <HkSlider modelValue={30} step={10} showTicks ariaLabel="Small rail with ticks" size="sm" formatValue={percent} />
    <HkSlider modelValue={30} step={10} showTicks ariaLabel="Medium rail with ticks" formatValue={percent} />
    <HkSlider modelValue={30} ariaLabel="Too many stops, so no ticks" showTicks formatValue={percent} />
  </div>
);
```

```hikari rust
fn percent_text(value: f64) -> String {
    format!("{}%", value.round())
}

rsx! {
    div { style: "display:grid;gap:20px;max-width:320px",
        Slider {
            value: 30.0,
            step: 10.0,
            show_ticks: true,
            size: SliderSize::Sm,
            aria_label: Some("Small rail with ticks".to_string()),
            format_value: Some(Callback::new(percent_text)),
        }
        Slider {
            value: 30.0,
            step: 10.0,
            show_ticks: true,
            aria_label: Some("Medium rail with ticks".to_string()),
            format_value: Some(Callback::new(percent_text)),
        }
        Slider {
            value: 30.0,
            aria_label: Some("Too many stops, so no ticks".to_string()),
            show_ticks: true,
            format_value: Some(Callback::new(percent_text)),
        }
    }
}
```

## Vertical, deshabilitado y seguimiento del arrastre

`vertical` pone el carril en vertical: los valores suben de abajo arriba, el pulgar y las marcas van en `top` en lugar de `left`, la extensión del relleno pasa a ser `height`, y la raíz anuncia `aria-orientation="vertical"`. El host dimensiona la altura (el control no tiene una intrínseca), así que el ejemplo le da un escenario. `disabled` atenúa el carril, lo saca del orden de tabulación y silencia tanto el puntero como el teclado.

El espejo de Rust sigue un arrastre mediante los propios eventos de ratón del elemento raíz: un arrastre que sale de la pista deja de emitir hasta que el puntero vuelve, y una suelta fuera se recupera del estado del botón, así que un hover posterior nunca escribe un valor. Vue adjunta sus escuchas de movimiento y suelta a la ventana en su lugar, y por eso allí un arrastre sigue siguiéndose más allá del elemento.

```hikari tsx
import { HkSlider } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "24px", alignItems: "flex-end" };
const stage: CSSProperties = {
  height: "160px",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  width: "80px",
  border: "1px dashed #a1a1aa",
  borderRadius: "8px",
};

export default () => (
  <div style={row}>
    <div style={stage}>
      <HkSlider modelValue={40} vertical ariaLabel="Vertical level" showTicks step={25} />
    </div>
    <HkSlider modelValue={70} disabled ariaLabel="Locked by the plan" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:24px;align-items:flex-end",
        div { style: "height:160px;display:flex;align-items:center;justify-content:center;width:80px;border:1px dashed #a1a1aa;border-radius:8px",
            Slider {
                value: 40.0,
                vertical: true,
                show_ticks: true,
                step: 25.0,
                aria_label: Some("Vertical level".to_string()),
            }
        }
        Slider {
            value: 70.0,
            disabled: true,
            aria_label: Some("Locked by the plan".to_string()),
        }
    }
}
```

<!-- api:start -->
## API

### Vue

**Propiedades**

| Nombre | Tipo | Predeterminado | Obligatorio |
| --- | --- | --- | --- |
| `modelValue` | `Number` | — | ✓ |
| `min` | `Number` | `0` | — |
| `max` | `Number` | `100` | — |
| `step` | `Number` | `1` | — |
| `disabled` | `Boolean` | `false` | — |
| `showTicks` | `Boolean` | `false` | — |
| `size` | <code>String as () =&gt; "sm" &#124; "md"</code> | `"md"` | — |
| `vertical` | `Boolean` | `false` | — |
| `ariaLabel` | `String` | `undefined` | — |
| `formatValue` | `Function as PropType<(value: number) => string>` | `undefined` | — |

**Eventos**

| Evento | Argumento |
| --- | --- |
| `update:modelValue` | `number` |

### Rust

**Propiedades** — `Slider`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `value` | `f64` | `0.0` | Controlled value (Vue: `modelValue`, required there; `0.0` here because Rust props need a `Default`). |
| `min` | `f64` | `0.0` | — |
| `max` | `f64` | `100.0` | — |
| `step` | `f64` | `1.0` | Snap step; non-positive values fall back to `1` (Vue's `safeStep`). |
| `disabled` | `bool` | `false` | — |
| `show_ticks` | `bool` | `false` | Render one tick dot per stop (Vue: `showTicks`). |
| `size` | `SliderSize` | `SliderSize::Md` | — |
| `vertical` | `bool` | `false` | Stand the rail upright (Vue: `vertical`, default `false`): values climb bottom→top, the thumb and ticks ride `top`, the fill's extent is `height`, the root announces `aria-orientation="vertical"` and the pointer maps off the track's bottom edge. |
| `aria_label` | `Option<String>` | `None` | `aria-label` (Vue: `ariaLabel`); omitted when `None`. |
| `format_value` | `Option<Callback<f64, String>>` | `None` | `aria-valuetext` formatter (Vue: `formatValue`). |
| `on_input` | `Option<EventHandler<f64>>` | `None` | Emitted with the snapped value while interacting (Vue: `update:modelValue`, emitted continuously like Vue's drag/keyboard path). |
| `class` | `String` | `""` | Vue attribute fallthrough onto the root `<div>`. |
| `style` | `String` | `""` | — |

<!-- api:end -->

## Accesibilidad

- La raíz es un `<div role="slider">` con `aria-valuemin`, `aria-valuemax`, `aria-valuenow` y `aria-valuetext`, así que el valor actual se lee al enfocar y en cada cambio.
- `aria-valuetext` es el renderizado propio del número salvo que se dé `formatValue`; pase uno siempre que el número en crudo no sea lo que el usuario oye (un porcentaje, una unidad, una palabra).
- Pase `ariaLabel`: el control no tiene leyenda visible propia y de otro modo solo se anunciaría por su rol y su valor.
- La raíz es enfocable (`tabindex="0"`, y `-1` mientras está deshabilitado), y las flechas, Re Pág / Av Pág e Inicio / Fin lo mueven; `aria-orientation="vertical"` solo se fija en modo vertical, y el teclado no cambia allí: Arriba y Derecha aumentan ambas.
- `formatValue` se llama solo para el valor hablado; nunca cambia el número que se emite.

## Componentes relacionados

- [HkFormField](./form-field.md) — la cáscara de leyenda y mensaje para un control que necesita una línea de etiqueta.
- [HkNumberInput](./number-input.md) — el mismo escalar tecleado o por pasos en lugar de arrastrado.
- [HkSwitch](./switch.md) — el ajuste de dos estados.
- [HkCheckbox](./checkbox.md) — la elección independiente de activado/desactivado.
