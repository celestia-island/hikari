---
title: ColorPicker Выбор цвета
icon: pipette
component:
  layer: layer1
  group: choice-controls
  order: 60
  vue: HkColorPicker
  rust: ColorPicker
---

# ColorPicker Выбор цвета

`HkColorPicker` — это цветовой образец для значения, которое уже является цветом: триггер показывает цвет и его название, а нажатие на него открывает небольшую панель со слайдером на каждый канал RGB, полем hex и — когда поверхность объявляет безопасные полосы — дугой оттенков, которые хост примет. Он сообщает цвет; он не владеет им, поэтому панель — это представление над `r` / `g` / `b`, которые хранит твоё состояние.

- Цвет, приходящий как один из фиксированной палитры, лучше представить рядом [HkRadio](./radio.md) или собственной сеткой образцов — выбор цвета нужен для свободного цвета, а не для именованных вариантов.
- Для значения на одной непрерывной дорожке (непрозрачность, уровень масштабирования) используй [HkSlider](./slider.md).
- Поле формы с подписью и строкой проверки, оборачивающее этот триггер, — это [HkFormField](./form-field.md).

## Импорт

```tsx
import { HkColorPicker } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // ColorPicker, ColorPickerLayout, ColorHueClamp, ColorRgb
use hikari_components::prelude::*; // rsx!, VNode, Icon, MdiIcon, EventHandler
```

Rust-форма — это обычная функция, `ColorPicker(ColorPickerProps { … })`. Внутри `rsx!` любой prop можно опустить, и опущенный prop принимает значение по умолчанию. Vue-форма принимает три канала как обязательные props (`r`, `g`, `b`) и отправляет `change`; Rust-форма статична, поэтому её примеры передают цвет, который хранит поле.

## Цвет и макет триггера

Цвет — это три канала, каждый в диапазоне `0..=255`, плюс `label` под образцом (или рядом с ним). `layout` решает, как читается триггер: `stack` (по умолчанию) ставит образец над центрированным названием, что подходит для диалога с небольшим числом цветов; `row` ставит образец размером 18px слева, а название в одну строку справа от него, обрезая её многоточием — та форма, которая нужна плотной сетке, когда полные названия всё ещё должны читаться.

Панель — это раскрывающийся элемент: снимок показывает только триггер. Следующий раздел показывает открытую панель.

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

## Панель

Открытая панель — это тело из четырёх частей. Каждая из трёх строк канала несёт букву (`R` / `G` / `B`), дорожку, градиент которой показывает этот канал в двух крайних точках, и текущий байт; перетаскивание дорожки задаёт канал, и каждое отправленное значение прижимается к диапазону `0..=255`. Строка hex — это общий [Input](./input.md) с аффиксом `#`: набери шесть шестнадцатеричных цифр, и панель отправит цвет; всё более короткое ждёт, пока не появится шестая цифра. Полосы — дуга оттенков и подпись наподобие `S 20–80% · L 30–90%` — появляются, когда хост передаёт `hueClamp` / `sRange` / `lRange`.

В Vue панель — это поповер, привязанный под триггером (на телефонах — нижний лист); он закрывается по Escape, при нажатии снаружи и при вызове собственного `closeAll()` оверлея. В Rust панель — это инлайновый блок с `open` в качестве prop, поэтому хост, желающий видеть её открытой в статичном снимке, передаёт `open: true` — именно так её показывает пример ниже.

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

## Безопасные полосы

Хост, который печатает только отрезок цветового круга, может это объявить: `hueClamp` фиксирует оттенок в пределах `center ± range` градусов (по кругу), а `sRange` / `lRange` — безопасные полосы насыщенности и светлоты в `0..1`. Панель никогда не отклоняет ввод — она прижимает каждый отправляемый цвет к этим полосам до того, как его увидит хост, поэтому проведение по слайдерам не может выдать цвет, который пришлось бы исправлять пути сохранения. `hueClamp` также рисует разрешённую дугу с ползунком на месте текущего оттенка в ней — именно это делает ограничение видимым, а не неожиданным. При заданных полосах насыщенности и светлоты без дуги оттенков рисуется только подпись.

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

**Свойства**

| Имя | Тип | По умолчанию | Обязательный |
| --- | --- | --- | --- |
| `r` | `Number` | — | ✓ |
| `g` | `Number` | — | ✓ |
| `b` | `Number` | — | ✓ |
| `label` | `String` | `""` | — |
| `layout` | <code>String as PropType&lt;"stack" &#124; "row"&gt;</code> | `"stack"` | — |
| `hueClamp` | `Object as PropType<HueClamp>` | `undefined` | — |
| `sRange` | `asPropType<[number, number]>(Array)` | `undefined` | — |
| `lRange` | `asPropType<[number, number]>(Array)` | `undefined` | — |

**События**

| Событие | Полезная нагрузка |
| --- | --- |
| `change` | `{ r: number; g: number; b: number }` |

### Rust

**Свойства** — `ColorPicker`

| Свойство | Тип | По умолчанию | Описание |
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

## Доступность

- Триггер — настоящий `<button type="button">`, и он фокусируем сам по себе; таблица стилей восстанавливает индикатор клавиатуры с помощью штатного кольца фокуса, поскольку кнопка убирает outline.
- В Vue семантика раскрытия живёт в поповере — панель объявляется как диалог с `label` триггера в качестве имени (или с локализованным «Pick a color», когда label пуст). Давай каждому выбору цвета `label`, иначе два выбора цвета на одной поверхности неразличимы.
- В Rust-форме сам триггер несёт `aria-haspopup="dialog"`, `aria-expanded` и `aria-label`, собранный из `label` плюс hex, поэтому текущий цвет объявляется, даже когда панель закрыта.
- Слайдеры каналов — это поверхности для указателя с видимым числовым отсчётом, а не виджеты `role="slider"` — пользователь клавиатуры не может их перетаскивать. Поле hex — это доступный путь к точному цвету, и ему нужны все шесть цифр, прежде чем оно отправит значение.
- Безопасные полосы показываются дугой и подписью (`S 20–80% · L 30–90%`); подпись — это простой текст, поэтому она зачитывается вместе с панелью.

## Связанные компоненты

- [HkRadio](./radio.md) — именованный цвет из фиксированного набора.
- [HkCheckbox](./checkbox.md) — несколько независимых переключателей на одной поверхности.
- [HkSlider](./slider.md) — одно непрерывное значение с видимой дорожкой.
- [HkInput](./input.md) — поле, из которого построена строка hex.
- [HkFormField](./form-field.md) — подпись, элемент управления и строка сообщения вокруг выбора цвета.
- [HkSelect](./select.md) — значение, выбранное из списка, а не составленное.
