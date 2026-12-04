---
title: Slider Ползунок
icon: sliders-horizontal
component:
  layer: layer1
  group: choice-controls
  order: 40
  vue: HkSlider
  rust: Slider
---

# Slider Ползунок

`HkSlider` — элемент управления диапазоном для настроек и форм: рельс, постоянный бегунок, заливка до бегунка и необязательные точки отметок, причём значение притягивается к сетке `step` с якорем в `min`. Щелчок по рельсу прыгает бегунком туда, а перетаскивание двигает его непрерывно; стрелки шагают, Page Up / Page Down шагают вчетверо, а Home / End прыгают к концам. Он только контролируемый — передайте `modelValue` и подключите `update:modelValue`.

- Для числа, вводимого или подталкиваемого кнопками, используйте [HkNumberInput](./number-input.md).
- Для числа с собственной строкой подписи и сообщением валидации оберните этот элемент управления в [HkFormField](./form-field.md).
- Для двухсостоятельной настройки используйте [HkSwitch](./switch.md).

## Импорт

```tsx
import { HkSlider } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Slider, SliderSize, Callback
use hikari_components::prelude::*; // rsx!, VNode
```
Rust-форма — обычная функция, `Slider(SliderProps { … })`. Два различия в именовании: Vue называет значение `modelValue` (обязательное свойство), а зеркало называет его `value: f64`, по умолчанию `0.0`, чтобы структура свойств оставалась конструируемой через `Default`; а живое событие `update:modelValue` становится `on_input`, которое срабатывает непрерывно во время перетаскивания, точно как во Vue.

## Значение, границы и шаг

`min` и `max` ограничивают диапазон (по умолчанию 0 и 100), а `step` — сетка привязки: выдаваемые значения всегда `min + n * step`. Неположительный `step` откатывается к `1`. И переданное, и сообщённое обратно значение зажимаются в `[min, max]` и притягиваются к сетке, поэтому `modelValue` вне сетки рисуется на ближайшей остановке, а не там, где его дали. Пример Vue живой: перетащите бегунки, и показание последует.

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
## Отметки, размеры и текст значения

`showTicks` рисует точку на каждую остановку, с уже пройденными остановками, отмеченными активными. Точки рисуются только для читаемого числа остановок — меньше двух или больше тридцати двух оставляет рельс голым, поэтому диапазон 0–100 с шагом 1 остаётся чистым. `size` — `sm` или `md` (по умолчанию); ступени `lg` нет. `formatValue` поставляет произносимую форму значения (`aria-valuetext`), и именно так объявляется процент или единица вместо голого числа.

Зеркало Rust берёт тот же форматтер как `format_value`, `Callback<f64, String>`: `Callback::new` оборачивает одну функцию из числа в его произносимый текст.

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
## Вертикальный, отключённый и слежение за перетаскиванием

`vertical` ставит рельс вертикально: значения растут снизу вверх, бегунок и отметки едут на `top` вместо `left`, размер заливки становится `height`, и корень объявляет `aria-orientation="vertical"`. Высоту задаёт хост — собственной высоты у элемента управления нет, — поэтому пример даёт ему сцену. `disabled` приглушает рельс, выводит его из порядка Tab и заглушает и указатель, и клавиатуру.

Зеркало Rust отслеживает перетаскивание через собственные мышиные события корневого элемента: перетаскивание, покинувшее дорожку, перестаёт порождать события, пока указатель не вернётся, а отпускание снаружи восстанавливается из состояния кнопки, поэтому более позднее наведение никогда не записывает значение. Vue вместо этого привязывает свои слушатели движения и отпускания к window, поэтому там перетаскивание продолжает отслеживаться и за пределами элемента.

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

**Свойства**

| Имя | Тип | По умолчанию | Обязательный |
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

**События**

| Событие | Полезная нагрузка |
| --- | --- |
| `update:modelValue` | `number` |

### Rust

**Свойства** — `Slider`

| Свойство | Тип | По умолчанию | Описание |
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
## Доступность

- Корень — `<div role="slider">` с `aria-valuemin`, `aria-valuemax`, `aria-valuenow` и `aria-valuetext`, поэтому текущее значение зачитывается при фокусе и при каждом изменении.
- `aria-valuetext` — это собственное представление числа, если только не задан `formatValue`; передавайте его всякий раз, когда сырое число — не то, что слышит пользователь (процент, единица, слово).
- Передавайте `ariaLabel`: у элемента управления нет собственной видимой подписи, и иначе его объявляли бы только роль и значение.
- Корень фокусируется (`tabindex="0"`, и `-1`, пока отключён), и стрелки, Page Up / Page Down и Home / End все его двигают; `aria-orientation="vertical"` ставится только в вертикальном режиме, и клавиатура там не меняется — вверх и вправо оба увеличивают.
- `formatValue` вызывается только для произносимого значения; он никогда не меняет число, которое порождается.

## Связанные компоненты

- [HkFormField](./form-field.md) — оболочка подписи и сообщения для элемента управления, которому нужна строка подписи.
- [HkNumberInput](./number-input.md) — тот же скаляр, но набранный или прошаганный вместо перетаскивания.
- [HkSwitch](./switch.md) — двухсостоятельная настройка.
- [HkCheckbox](./checkbox.md) — независимый выбор вкл/выкл.
