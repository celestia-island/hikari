---
title: Slider Field Поле ползунка
icon: move-horizontal
component:
  layer: layer2
  group: fields
  order: 110
  vue: HkSliderField
  rust: SliderField
---

# Slider Field Поле ползунка

`HkSliderField` — ползунок формы в блоке: [HkSlider](./slider.md), едущий по одной строке в рамке между ведущим и замыкающим слотами. Любой слот принимает произвольное содержимое — редактор значения, выпадающий список, бейдж, — а ползунок занимает всё оставшееся им место, поэтому строка читается как один элемент управления, а не как голый рельс.

- Обращайтесь к нему, когда ползунку нужен контекст в строке: пара `−` / `+` по бокам, числовое показание, прижатое к концу, живой бейдж слева.
- Он чисто универсален: он не знает, что означает значение, и ни одно поведение самого ползунка не меняется. Всё о рельсе — сетка привязки, перетаскивание, стрелки — документировано в [HkSlider](./slider.md).
- Значение, которому нужна шаговая лестница, ведётся хостом в пространстве индексов (`min 0`, `max stops - 1`), а замыкающий слот несёт человеческую подпись.
- Для простого рельса без блока используйте [HkSlider](./slider.md); для числа, вводимого или подталкиваемого кнопками, — [HkNumberInput](./number-input.md).

## Импорт

```tsx
import { HkSliderField } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // SliderField, SliderSize, Callback
use hikari_components::prelude::*; // rsx!, VNode, EventHandler
```
Rust-форма — обычная функция, `SliderField(SliderFieldProps { … })`. Внутри `rsx!` любое свойство можно опустить. Два различия в именовании от Vue: значение в зеркале — `value` (`modelValue` обязателен во Vue, а свойства Rust должны быть конструируемы через `Default`, поэтому `value` по умолчанию `0.0`), а `update:modelValue` становится `on_input`, пересылаемым из внутреннего ползунка точно так, как Vue пересылает своё событие.

## Строка и её два слота

`#leading` и `#trailing` рендерятся как блоки `.hk-slider-field-slot` с `data-side="leading"` / `"trailing"`; когда слота нет, нет и его блока (а не пустого), и ползунок просто занимает больше места. Блоком владеют рамка и отступ; список классов корня ползунка становится `hk-slider hk-slider-field-slider`, поэтому таблица стилей может задать размер рельса внутри строки, не трогая собственные правила ползунка.

`size` — двухступенчатая шкала ползунка — `sm` или `md` (по умолчанию) — и ложится как `data-size` на внутренний рельс. `showTicks` рисует точку на каждую остановку, `formatValue` становится `aria-valuetext` рельса, а `disabled` метит группу (`is-disabled`) и рельс (`aria-disabled`, `tabindex="-1"`).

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
Карточка Rust — застывший кадр: бегунок сидит на `42%` и на `3/5`, отметки нарисованы, и ни один обработчик не запускается. Во второй строке замыкающий блок держит статический текст, — живая версия выше держит `ref` и пишет показание из него.

## Значения, шаги и состояние отключения

`min` / `max` ограничивают диапазон (по умолчанию 0 и 100), а `step` — сетка привязки: выдаваемые значения — `min + n * step`, неположительный шаг откатывается к `1`, а значение вне диапазона зажимается до отрисовки. Само поле не владеет арифметикой значений — оно пересылает каждое свойство ползунку и заново порождает то, что вернулось неизменным, — поэтому `modelValue` вне сетки рисуется на ближайшей остановке, а не там, где его дали.

`disabled` доходит и до группы, и до внутреннего рельса. Отключённое поле приглушено, рельс покидает порядок Tab, а слоты остаются видимыми (показание рядом с запертым значением обычно и есть суть) — ставьте `disabled` на элементы управления, которые вы кладёте в слоты, сами.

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
## Взаимодействие

Строка контролируема во Vue: `update:modelValue` приходит из внутреннего ползунка неизменным, поэтому всё письмо делает хост. Карточка ниже соединяет замыкающее показание со значением, которое оно читает, — нажатие, перетаскивание или шаг стрелками на рельсе двигает оба.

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
Сторона Rust того же цикла — `on_input`: он срабатывает непрерывно во время перетаскивания, точно как во Vue, и застывший кадр его никогда не выполняет. Rust-хост держит `value` в собственном состоянии и записывает сообщённое число обратно.

## Доступность

- Строка — `role="group"` и берёт имя из `ariaLabel`. `[D]` Зеркало сохраняет двойное порождение имени из Vue: имя ложится на группу и пересылается рельсу, поэтому сам ползунок объявляется как «Output volume, slider» внутри группы с тем же именем. Vue делает точно то же, поэтому это одно имя, услышанное дважды, а не потерянное.
- Рельс — фокусируемый элемент управления (`role="slider"`, `tabindex="0"`) с `aria-valuemin` / `aria-valuemax` / `aria-valuenow` из пересланных свойств — одна остановка Tab, а стрелки / Page Up / Page Down / Home / End работают как документировано в [HkSlider](./slider.md).
- `formatValue` — способ дать значению смысл для скринридера: он становится `aria-valuetext`, поэтому `"Level 3"` или `"80 %"` заменяют голое число.
- `disabled` ставит `aria-disabled="true"` и выводит рельс из порядка Tab (`tabindex="-1"`); группа сохраняет имя, поэтому строка всё равно объявляет, что она такое.
- Содержимое, которое вы кладёте в слоты, — ваша разметка: голый `<span>42%</span>` читается один раз, сразу после ползунка, а ввод внутри слота нуждается в собственной подписи.

## Связанные компоненты

- [HkSlider](./slider.md) — рельс без блока, который оборачивает это поле, с полным контрактом клавиатуры и шага.
- [HkNumberInput](./number-input.md) — числовое поле с колонкой шагов, для значения, набираемого, а не перетаскиваемого.
- [HkFormField](./form-field.md) — обёртка подписи и сообщения вокруг одного элемента управления.
- [HkFilePickerField](./file-picker-field.md) — другое поле, сочетающее элемент управления с замыкающим действием.
- [HkImagePreview](./image-preview.md) — другая состояние-несущая плитка семейства полей: содержимым слота может быть превью.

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
| `ariaLabel` | `String` | `undefined` | — |
| `formatValue` | `Function as PropType<(value: number) => string>` | `undefined` | — |

**События**

| Событие | Полезная нагрузка |
| --- | --- |
| `update:modelValue` | `number` |

### Rust

**Свойства** — `SliderField`

| Свойство | Тип | По умолчанию | Описание |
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

- [HkFileField](./file-field.md) — родственная страница в семействе полей с такой же двусторонней поверхностью.
- [HkFileBrowserDialog](./file-browser-dialog.md) — родственная страница в семействе полей с такой же двусторонней поверхностью.
