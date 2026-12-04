---
title: SliderField Campo deslizador
icon: move-horizontal
component:
  layer: layer2
  group: fields
  order: 110
  vue: HkSliderField
  rust: SliderField
---

# SliderField Campo deslizador

`HkSliderField` es el deslizador de formulario en caja: un [HkSlider](./slider.md) montado sobre una única fila con borde entre un slot inicial y uno final. Cualquiera de los dos slots toma contenido arbitrario —un editor de valor, un desplegable, una insignia— y el deslizador ocupa todo el sitio que dejan, así que la fila se lee como un solo control en lugar de un carril desnudo.

- Recurra a él cuando un deslizador necesite contexto en la fila: un par `−` / `+` que lo flanquee, una lectura numérica fijada al final, una insignia en vivo a la izquierda.
- Es puramente genérico: no tiene idea de qué significa el valor y nada del comportamiento propio del deslizador cambia. Todo lo del carril —la cuadrícula de ajuste, el arrastre, las teclas de flecha— se documenta en [HkSlider](./slider.md).
- Un valor que necesite una escalera por pasos lo gobierna el host en espacio de índice (`min 0`, `max stops - 1`) con el slot final llevando la etiqueta humana.
- Para un carril simple sin caja use [HkSlider](./slider.md); para un número tecleado o movido con botones use [HkNumberInput](./number-input.md).

## Importación

```tsx
import { HkSliderField } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // SliderField, SliderSize, Callback
use hikari_components::prelude::*; // rsx!, VNode, EventHandler
```

La forma en Rust es una función simple, `SliderField(SliderFieldProps { … })`. Dentro de `rsx!` toda prop puede omitirse. Dos diferencias de nombre frente a Vue: el valor es `value` en el espejo (`modelValue` es obligatorio en Vue, mientras las props de Rust deben ser construibles con `Default`, así que `value` vale `0.0` por defecto), y `update:modelValue` pasa a ser `on_input`, reenviado desde el deslizador interno exactamente como Vue reenvía su emit.

## La fila y sus dos slots

`#leading` y `#trailing` se renderizan como cajas `.hk-slider-field-slot` con `data-side="leading"` / `"trailing"`; cuando un slot falta, su caja también falta (no una vacía), y el deslizador simplemente ocupa más sitio. La caja posee el borde y el relleno; la lista de clases de la raíz del deslizador pasa a `hk-slider hk-slider-field-slider`, para que la hoja pueda dimensionar el carril dentro de la fila sin tocar las reglas propias del deslizador.

`size` es la escala de dos escalones del deslizador —`sm` o `md` (el predeterminado)— y recae como `data-size` en el carril interno. `showTicks` dibuja un punto por parada, `formatValue` pasa a ser el `aria-valuetext` del carril, y `disabled` marca el grupo (`is-disabled`) y el carril (`aria-disabled`, `tabindex="-1"`).

```hikari tsx
import { HkSliderField } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const volume = ref(42);
const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "420px" };

export default () => (
  <div style={column}>
    <HkSliderField
      ariaLabel="Output volume"
      modelValue={volume.value}
      onUpdate:modelValue={(value: number) => { volume.value = value; }}
      v-slots={{ trailing: () => <span>{volume.value}%</span> }}
    />
    <HkSliderField
      ariaLabel="Quality steps"
      modelValue={3}
      min={0}
      max={5}
      step={1}
      showTicks
      size="sm"
      formatValue={(value: number) => `Level ${value}`}
      onUpdate:modelValue={() => {}}
      v-slots={{
        leading: () => <span>Low</span>,
        trailing: () => <span>High</span>,
      }}
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:420px",
        SliderField {
            value: 42.0,
            aria_label: Some("Output volume".to_string()),
            trailing: Some(rsx! { span { "42%" } }),
        }
        SliderField {
            value: 3.0,
            min: 0.0,
            max: 5.0,
            step: 1.0,
            show_ticks: true,
            size: SliderSize::Sm,
            aria_label: Some("Quality steps".to_string()),
            format_value: Some(Callback::new(|value: f64| format!("Level {value}"))),
            leading: Some(rsx! { span { "Low" } }),
            trailing: Some(rsx! { span { "High" } }),
        }
    }
}
```

La tarjeta de Rust es un fotograma fijo: el pulgar está en `42%` y en `3/5`, las marcas están dibujadas, y no corre ningún manejador. En la segunda fila la caja final contiene texto estático: la versión en vivo de arriba mantiene un `ref` y escribe la lectura a partir de él.

## Valores, pasos y el estado deshabilitado

`min` / `max` acotan el rango (0 y 100 por defecto) y `step` es la cuadrícula de ajuste: los valores emitidos son `min + n * step`, un paso no positivo recurre a `1`, y un valor fuera del rango se fija antes de dibujarse. El campo mismo no posee aritmética de valores: reenvía cada prop al deslizador y vuelve a emitir lo que vuelve sin cambios; así que un `modelValue` fuera de la cuadrícula se dibuja en la parada más cercana en lugar de donde se dio.

`disabled` llega tanto al grupo como al carril interno. Un campo deshabilitado se atenúa, el carril sale del orden de tabulación, y los slots siguen visibles (una lectura junto a un valor bloqueado suele ser el propósito): ponga `disabled` en los controles que coloque dentro de los slots usted mismo.

```hikari tsx
import { HkSliderField } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "420px" };

export default () => (
  <div style={column}>
    <HkSliderField
      ariaLabel="Opacity"
      modelValue={80}
      min={0}
      max={100}
      step={10}
      showTicks
      formatValue={(value: number) => `${value} %`}
      onUpdate:modelValue={() => {}}
    />
    <HkSliderField
      ariaLabel="Expiry (days)"
      modelValue={30}
      min={1}
      max={365}
      disabled
      onUpdate:modelValue={() => {}}
      v-slots={{ trailing: () => <span>Locked by policy</span> }}
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:420px",
        SliderField {
            value: 80.0,
            min: 0.0,
            max: 100.0,
            step: 10.0,
            show_ticks: true,
            aria_label: Some("Opacity".to_string()),
            format_value: Some(Callback::new(|value: f64| format!("{value} %"))),
        }
        SliderField {
            value: 30.0,
            min: 1.0,
            max: 365.0,
            disabled: true,
            aria_label: Some("Expiry (days)".to_string()),
            trailing: Some(rsx! { span { "Locked by policy" } }),
        }
    }
}
```

## Interacción

La fila es controlada en Vue: `update:modelValue` viene del deslizador interno sin cambios, así que el host hace toda la escritura. La tarjeta de abajo empareja una lectura final con el valor que está leyendo: pulsar, arrastrar o usar las flechas en el carril mueve ambos.

```hikari tsx
import { HkSliderField } from "@celestia-island/hikari";
import { ref } from "vue";

const zoom = ref(50);

export default () => (
  <div style={{ display: "grid", gap: "12px", maxWidth: "420px" }}>
    <HkSliderField
      ariaLabel="Zoom"
      modelValue={zoom.value}
      min={50}
      max={200}
      step={10}
      showTicks
      formatValue={(value: number) => `${value} %`}
      onUpdate:modelValue={(value: number) => { zoom.value = value; }}
      v-slots={{ leading: () => <span>1×</span>, trailing: () => <span>{zoom.value} %</span> }}
    />
  </div>
);
```

El lado de Rust del mismo bucle es `on_input`: se dispara continuamente mientras se arrastra, exactamente como Vue, y un fotograma fijo nunca lo ejecuta. Un host de Rust guarda `value` en su propio estado y vuelve a escribir el número informado.

## Accesibilidad

- La fila es un `role="group"` y toma su nombre de `ariaLabel`. `[D]` El espejo conserva la doble emisión de Vue: el nombre recae en el grupo y se reenvía al carril, así que el deslizador mismo se anuncia como «Output volume, slider» dentro de un grupo del mismo nombre. Vue hace exactamente lo mismo, así que es un nombre oído dos veces en lugar de uno perdido.
- El carril es el control enfocable (`role="slider"`, `tabindex="0"`) con `aria-valuemin` / `aria-valuemax` / `aria-valuenow` de las props reenviadas: una parada de tabulación, y las flechas / Re Pág / Av Pág / Inicio / Fin funcionan como se documenta en [HkSlider](./slider.md).
- `formatValue` es la forma de dar significado al valor para un lector de pantalla: pasa a ser `aria-valuetext`, así que `"Level 3"` o `"80 %"` reemplazan un número desnudo.
- `disabled` fija `aria-disabled="true"` y saca el carril del orden de tabulación (`tabindex="-1"`); el grupo conserva su nombre para que la fila siga anunciando qué es.
- El contenido que coloque en los slots es su propio marcado: un `<span>42%</span>` desnudo se lee una vez, justo después del deslizador, y un input dentro de un slot necesita su propia etiqueta.

## Componentes relacionados

- [HkSlider](./slider.md) — el carril sin caja que este campo envuelve, con el contrato completo de teclado y de pasos.
- [HkNumberInput](./number-input.md) — un campo numérico con columna de pasos, para un valor tecleado en lugar de arrastrado.
- [HkFormField](./form-field.md) — el envoltorio de leyenda y mensaje alrededor de un único control.
- [HkFilePickerField](./file-picker-field.md) — otro campo que empareja un control con una acción final.
- [HkImagePreview](./image-preview.md) — el otro mosaico con estado de la familia de campos: el contenido del slot puede ser una vista previa.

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
| `ariaLabel` | `String` | `undefined` | — |
| `formatValue` | `Function as PropType<(value: number) => string>` | `undefined` | — |

**Eventos**

| Evento | Argumento |
| --- | --- |
| `update:modelValue` | `number` |

### Rust

**Propiedades** — `SliderField`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `value` | `f64` | `0.0` | Controlled value (Vue: `modelValue`, required there; `0.0` here so the props stay `Default`-constructible). |
| `min` | `f64` | `0.0` | — |
| `max` | `f64` | `100.0` | — |
| `step` | `f64` | `1.0` | Snap step — every emitted value lands on the `min + n * step` grid. |
| `disabled` | `bool` | `false` | — |
| `show_ticks` | `bool` | `false` | Render one tick dot per stop (Vue: `showTicks`). |
| `size` | `SliderSize` | `SliderSize::Md` | Slider size step, passed straight to the inner slider (Vue: <code>"sm" &#124; "md"</code>, default `md`). |
| `aria_label` | `Option<String>` | `None` | `role="group"` / slider accessible name (Vue: `ariaLabel`); the mirror keeps Vue's double emission (group + slider). |
| `format_value` | `Option<Callback<f64, String>>` | `None` | `aria-valuetext` formatter, forwarded to the slider (Vue: `formatValue`). |
| `leading` | `Option<Element>` | `None` | Vue: the `#leading` slot. |
| `trailing` | `Option<Element>` | `None` | Vue: the `#trailing` slot. |
| `on_input` | `Option<EventHandler<f64>>` | `None` | Vue: `update:modelValue`, forwarded from the inner slider. |
| `class` | `String` | `""` | Host class appended last (Vue attribute fallthrough). |
| `style` | `String` | `""` | Host style attribute (Vue attribute fallthrough). |

<!-- api:end -->
- [HkFileField](./file-field.md) — una página hermana de la familia de campos con la misma superficie de dos lados.
- [HkFileBrowserDialog](./file-browser-dialog.md) — una página hermana de la familia de campos con la misma superficie de dos lados.
