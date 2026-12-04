---
title: ColorPicker Selector de color
icon: pipette
component:
  layer: layer1
  group: choice-controls
  order: 60
  vue: HkColorPicker
  rust: ColorPicker
---

# ColorPicker Selector de color

`HkColorPicker` es una muestra de color para un valor que ya es un color: el disparador muestra el color y su nombre, y pulsarlo abre un pequeño panel con un deslizador por canal RGB, un campo hexadecimal y, cuando la superficie declara bandas seguras, el arco de tonos que el host aceptará. Informa de un color; no posee ninguno, así que el panel es una vista sobre `r` / `g` / `b` que su estado conserva.

- Un color que llega como uno de una paleta fija es mejor como una fila de [HkRadio](./radio.md)s o una cuadrícula de muestras propia: el selector es para color libre, no para elecciones con nombre.
- Para un valor en una pista continua (opacidad, un nivel de zoom), use [HkSlider](./slider.md).
- Un campo de formulario con leyenda y línea de validación, que envuelve este disparador, es un [HkFormField](./form-field.md).

## Importación

```tsx
import { HkColorPicker } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // ColorPicker, ColorPickerLayout, ColorHueClamp, ColorRgb
use hikari_components::prelude::*; // rsx!, VNode, Icon, MdiIcon, EventHandler
```

La forma en Rust es una función simple, `ColorPicker(ColorPickerProps { … })`. Dentro de `rsx!` toda prop puede omitirse, y una prop omitida toma su valor predeterminado. La forma de Vue toma los tres canales como props obligatorias (`r`, `g`, `b`) y emite `change`; la forma de Rust es una foto fija, así que sus ejemplos pasan el color que contiene el campo.

## Color y disposición del disparador

Un color son tres canales, cada uno `0..=255`, más la `label` bajo (o junto a) la muestra. `layout` decide cómo se lee el disparador: `stack` (el predeterminado) pone la muestra sobre un nombre centrado, que encaja en un diálogo con un puñado de colores; `row` pone una muestra de 18px a la izquierda y el nombre en una sola línea a su derecha, recortado con puntos suspensivos: la forma que necesita una cuadrícula densa cuando los nombres completos deben seguir siendo legibles.

El panel es un despliegue: lo único que muestra una instantánea es el disparador. La sección siguiente muestra el panel abierto.

```hikari tsx
import { HkColorPicker } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "200px" };
const row: CSSProperties = { display: "grid", gap: "8px", maxWidth: "200px" };

export default () => (
  <div style={column}>
    <HkColorPicker r={18} g={52} b={86} label="Ink" />
    <HkColorPicker r={209} g={56} b={56} label="Signal" />
    <div style={row}>
      <HkColorPicker r={46} g={160} b={67} label="Surface accent" layout="row" />
      <HkColorPicker r={255} g={255} b={255} label="Paper" layout="row" />
    </div>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:200px",
        ColorPicker { r: 18, g: 52, b: 86, label: "Ink".to_string() }
        ColorPicker { r: 209, g: 56, b: 56, label: "Signal".to_string() }
        ColorPicker { r: 46, g: 160, b: 67, label: "Surface accent".to_string(), layout: ColorPickerLayout::Row }
        ColorPicker { r: 255, g: 255, b: 255, label: "Paper".to_string(), layout: ColorPickerLayout::Row }
    }
}
```

## El panel

El panel abierto es un cuerpo de cuatro partes. Las tres filas de canal llevan cada una la letra (`R` / `G` / `B`), una pista cuyo degradado previsualiza ese canal en sus dos extremos, y el byte actual; arrastrar la pista fija el canal y todo valor emitido se fija a `0..=255`. La fila hexadecimal es el [Input](./input.md) compartido con un afijo `#`: escriba seis dígitos hexadecimales y el panel emite el color, y cualquier cosa más corta espera a que llegue el sexto dígito. Las bandas —un arco de tono y una leyenda como `S 20–80% · L 30–90%`— aparecen cuando el host pasa `hueClamp` / `sRange` / `lRange`.

En Vue el panel es un popover anclado bajo el disparador (una hoja inferior en teléfonos); se cierra con Escape, con una pulsación fuera y con el `closeAll()` propio de la superposición. En Rust el panel es un bloque en línea con `open` como prop, así que un host que lo quiera abierto en una foto fija pasa `open: true`: así lo muestra el ejemplo de abajo.

```hikari tsx
import { defineComponent, ref, type VNode } from "vue";
import { HkColorPicker } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "260px" };

export default defineComponent({
  setup() {
    const ink = ref({ r: 18, g: 52, b: 86 });

    // The trigger is the only disclosure control the component exposes, so a
    // still takes its opened state by pressing that button after mount.
    const openOnMount = (vnode: VNode) => {
      const root = vnode.el as HTMLElement | null;
      const trigger = root?.querySelector(".hk-color-picker-swatch-btn");
      (trigger as HTMLButtonElement | null)?.click();
    };

    return () => (
      <div style={column}>
        <HkColorPicker
          r={ink.value.r}
          g={ink.value.g}
          b={ink.value.b}
          label="Line colour"
          onChange={(next: { r: number; g: number; b: number }) => {
            ink.value = next;
          }}
          onVnodeMounted={openOnMount}
        />
      </div>
    );
  },
});
```

```hikari rust
// `open` is a prop here, so the panel shows without a press.
let ink = use_signal(|| ColorRgb { r: 18, g: 52, b: 86 });
let ink_open = use_signal(|| true);
let ink_sink = ink.clone();
let ink_open_sink = ink_open.clone();
rsx! {
    ColorPicker {
        r: ink.read().r,
        g: ink.read().g,
        b: ink.read().b,
        label: "Line colour".to_string(),
        open: ink_open.read(),
        on_open_change: Some(event_handler(move |open: bool| ink_open_sink.set(open))),
        // Every value the panel produces, already band-clamped: the host
        // stores it and hands it back through r / g / b.
        on_change: Some(event_handler(move |next: ColorRgb| ink_sink.set(next))),
    }
}
```

## Bandas seguras

Un host que solo imprime un tramo de la rueda puede decirlo: `hueClamp` bloquea el tono a `center ± range` grados (circular), y `sRange` / `lRange` son bandas seguras de saturación y luminosidad en `0..1`. El panel nunca rechaza una entrada: fija cada color emitido en esas bandas antes de que lo vea el host, así que un deslizamiento por los deslizadores no puede entregar un color que la vía de guardado tuviera que corregir. `hueClamp` también dibuja el arco permitido, con un pulgar en el lugar del tono actual dentro de él, que es lo que hace visible la restricción en lugar de sorprendente. Solo se dibuja la leyenda cuando se dan las bandas de saturación y luminosidad sin un arco de tono.

```hikari tsx
import { HkColorPicker } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "200px" };

export default () => (
  <div style={column}>
    <HkColorPicker r={46} g={160} b={67} label="Foliage" />
    <HkColorPicker
      r={46}
      g={160}
      b={67}
      label="Foliage, safe band"
      hueClamp={{ center: 120, range: 40 }}
      sRange={[0.2, 0.8]}
      lRange={[0.3, 0.9]}
      onChange={(next: { r: number; g: number; b: number }) => {
        console.log("safe colour", next);
      }}
    />
  </div>
);
```

```hikari rust
// The same colour with the same bands; only the emitted colour is clamped,
// the trigger keeps painting what the host passes, so the two stages below
// look alike by design.
rsx! {
    div { style: "display:grid;gap:16px;max-width:200px",
        ColorPicker { r: 46, g: 160, b: 67, label: "Foliage".to_string() }
        ColorPicker {
            r: 46,
            g: 160,
            b: 67,
            label: "Foliage, safe band".to_string(),
            hue_clamp: Some(ColorHueClamp {
                center: 120.0,
                range: 40.0,
            }),
            s_range: Some((0.2, 0.8)),
            l_range: Some((0.3, 0.9)),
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
| `r` | `Number` | — | ✓ |
| `g` | `Number` | — | ✓ |
| `b` | `Number` | — | ✓ |
| `label` | `String` | `""` | — |
| `layout` | <code>String as PropType&lt;"stack" &#124; "row"&gt;</code> | `"stack"` | — |
| `hueClamp` | `Object as PropType<HueClamp>` | `undefined` | — |
| `sRange` | `asPropType<[number, number]>(Array)` | `undefined` | — |
| `lRange` | `asPropType<[number, number]>(Array)` | `undefined` | — |

**Eventos**

| Evento | Argumento |
| --- | --- |
| `change` | `{ r: number; g: number; b: number }` |

### Rust

**Propiedades** — `ColorPicker`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `r` | `u8` | `0` | Red channel (Vue marks it required; a Rust prop needs a `Default`). |
| `g` | `u8` | `0` | Green channel. |
| `b` | `u8` | `0` | Blue channel. |
| `label` | `String` | `""` | Trigger label (Vue: `label`, default `""`). |
| `layout` | `ColorPickerLayout` | `ColorPickerLayout::Stack` | — |
| `hue_clamp` | `Option<ColorHueClamp>` | `None` | Optional physical-color clamp: hue locked to `center ± range` degrees. |
| `s_range` | `Option<(f64, f64)>` | `None` | Optional saturation safe band, `0..=1`. |
| `l_range` | `Option<(f64, f64)>` | `None` | Optional lightness safe band, `0..=1`. |
| `open` | `bool` | `false` | The panel's disclosure state (Vue owns this internally; the mirror is controlled — see the header delta). |
| `on_open_change` | `Option<EventHandler<bool>>` | `None` | Fired with the requested disclosure state when the trigger is pressed. |
| `on_change` | `Option<EventHandler<ColorRgb>>` | `None` | Vue's `change`: every value the panel produces, already band-clamped. |
| `class` | `String` | `""` | Host classes, appended to the root. |
| `style` | `String` | `""` | Host style, applied to the root. |

<!-- api:end -->

## Accesibilidad

- El disparador es un `<button type="button">` real y es enfocable por sí mismo; la hoja de estilos restablece un indicador de teclado con el anillo de foco de la casa, ya que el botón quita el contorno.
- En Vue la semántica de despliegue vive en el popover: el panel se anuncia como un diálogo con la `label` del disparador como nombre (o el «Pick a color» localizado cuando la etiqueta está vacía). Dé a cada selector una `label`, o dos selectores en una superficie son indistinguibles.
- En la forma de Rust el disparador mismo lleva `aria-haspopup="dialog"`, `aria-expanded` y un `aria-label` construido a partir de `label` más el hexadecimal, así que el color actual se anuncia incluso con el panel cerrado.
- Los deslizadores de canal son superficies de puntero con una lectura numérica visible, no widgets `role="slider"`: un usuario de teclado no puede arrastrarlos. El campo hexadecimal es la vía accesible a un color exacto, y necesita los seis dígitos completos antes de emitir.
- Las bandas seguras se muestran como arco y leyenda (`S 20–80% · L 30–90%`); la leyenda es texto plano, así que se lee con el panel.

## Componentes relacionados

- [HkRadio](./radio.md) — un color con nombre de un conjunto fijo.
- [HkCheckbox](./checkbox.md) — varios conmutadores independientes en una superficie.
- [HkSlider](./slider.md) — un valor continuo con una pista visible.
- [HkInput](./input.md) — el campo con el que se construye la fila hexadecimal.
- [HkFormField](./form-field.md) — leyenda, control y línea de mensaje alrededor de un selector.
- [HkSelect](./select.md) — un valor elegido de una lista en lugar de compuesto.
