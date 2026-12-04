---
title: Select Селект
icon: square-chevron-down
component:
  layer: layer1
  group: choice-controls
  order: 50
  vue: HkSelect
  rust: Select
---

# Select Селект

`HkSelect` — поле выпадающего выбора: подпись, кнопка-триггер, показывающая подпись выбранной опции (или плейсхолдер, пока ничего не выбрано) и шеврон, и — после открытия — список опций. На десктопе список — привязанный всплывающий блок; ниже 768px он вместо этого становится нижней шторкой. Обращайтесь к нему, когда одно значение выбирается из фиксированного упорядоченного списка, а весь набор слишком длинен, чтобы показать его сразу.

- Несколько опций, которые все помещаются на странице, лучше сделать отдельными элементами управления: [HkRadio](./radio.md) для одного выбора, [HkCheckbox](./checkbox.md) для многих.
- Решение вкл/выкл — это [HkSwitch](./switch.md), а значение на непрерывной дорожке — [HkSlider](./slider.md); оба заявляют своё состояние, не открывая поверхности.
- Поле фильтра, сужающее список по мере набора, — [HkSearchInput](./search-input.md).

## Импорт

```tsx
import { HkSelect } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Select, SelectOption, SelectPanelPlacement
use hikari_components::prelude::*; // rsx!, VNode, Icon, MdiIcon, EventHandler
```
Rust-форма — обычная функция, `Select(SelectProps { … })`. Внутри `rsx!` любое свойство можно опустить, и опущенное свойство принимает значение по умолчанию. Форма Vue контролируема (`modelValue` + `update:modelValue`); форма Rust — застывший кадр, поэтому её примеры передают значение, которое держит поле. Обе формы держат состояние раскрытия — а в Rust и подсвеченную строку — вне компонента; см. [Открытие и подсветка](#opening-and-highlighting).

## Опции и состояния

`options` — список: каждая запись несёт `value` (что порождается), `label` (что читают строка и триггер) и необязательный `disabled`. Триггер показывает подпись опции, совпадающей с `modelValue`; когда не совпадает ничего, показывается сырое значение, а пока `modelValue` пуст, подставляется `placeholder`. `label` рисует подпись, `required` добавляет маркер `*`, `error` делает триггер красным и печатает строку под ним, а `disabled` сереет всё поле и выводит его из порядка Tab.

Панели в снимке нет: снимок экрана этой страницы показывает каждый этап ниже только с его триггером, закрытым. Первый этап следующего раздела показывает вместо этого открытый всплывающий блок — застывший кадр не может нажать кнопку, поэтому этот пример нажимает триггер сам, когда поле смонтировано.

```hikari tsx
import { HkSelect } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "320px" };
const options = [
  { value: "ts", label: "TypeScript" },
  { value: "rust", label: "Rust" },
  { value: "go", label: "Go", disabled: true },
];

export default () => (
  <div style={column}>
    <HkSelect label="Language" required options={options} modelValue="rust" />
    <HkSelect label="Language" options={options} placeholder="Pick a language" />
    <HkSelect
      label="Language"
      options={options}
      modelValue="go"
      error="This language is not enabled for the project."
    />
    <HkSelect label="Language" options={options} modelValue="rust" disabled />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:320px",
        Select {
            label: Some("Language".to_string()),
            required: true,
            model_value: "rust".to_string(),
            options: vec![
                SelectOption {
                    value: "ts".to_string(),
                    label: "TypeScript".to_string(),
                    ..Default::default()
                },
                SelectOption {
                    value: "rust".to_string(),
                    label: "Rust".to_string(),
                    ..Default::default()
                },
                SelectOption {
                    value: "go".to_string(),
                    label: "Go".to_string(),
                    disabled: true,
                },
            ],
        }
        Select {
            label: Some("Language".to_string()),
            placeholder: "Pick a language".to_string(),
            options: vec![SelectOption {
                value: "ts".to_string(),
                label: "TypeScript".to_string(),
                ..Default::default()
            }],
        }
        Select {
            label: Some("Language".to_string()),
            model_value: "go".to_string(),
            error: Some("This language is not enabled for the project.".to_string()),
            options: vec![SelectOption {
                value: "go".to_string(),
                label: "Go".to_string(),
                disabled: true,
            }],
        }
        Select {
            label: Some("Language".to_string()),
            model_value: "rust".to_string(),
            disabled: true,
            options: vec![SelectOption {
                value: "rust".to_string(),
                label: "Rust".to_string(),
                ..Default::default()
            }],
        }
    }
}
```
## Открытая поверхность

Нажатие на триггер переключает поверхность. На десктопе это привязанный к триггеру всплывающий блок, где `placement` решает сторону и выравнивание — `bottom-start` (по умолчанию), `bottom-center`, `bottom-end`, `top-start`, `top-center`, `top-end`, — и он растёт вверх для значений `top-*`, что и нужно полю, прижатому к низу вьюпорта. Ниже 768px тот же список причаливает как нижняя шторка с ручкой, заголовком и ✕, что бы ни говорил `placement`. `panelTitle` называет открытую поверхность, не рисуя подписи на самом поле, чтобы поле, подписанное озаглавленной строкой вокруг него, всё равно зарегистрировало поверхность с именем.

Пример Vue нажимает собственный триггер после монтирования, что и есть единственный способ показать застывшим кадром открытую панель: всплывающий блок привязан к полю, перечисляет те же опции с отмеченной текущей, а каждая строка — простой `div` — нажатие триггера на живой странице переключает поверхность.

```hikari tsx
import { defineComponent, type VNode } from "vue";
import { HkSelect } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "320px" };
const options = [
  { value: "active", label: "Active" },
  { value: "paused", label: "Paused" },
  { value: "archived", label: "Archived" },
];

export default defineComponent({
  setup() {
    // HkSelect keeps its disclosure state in a local ref and takes no `open`
    // prop, so a snapshot of the opened panel is taken by pressing the
    // trigger once, after the field mounts.
    const openOnMount = (vnode: VNode) => {
      const root = vnode.el as HTMLElement | null;
      const trigger = root?.querySelector(".hk-select-trigger");
      (trigger as HTMLButtonElement | null)?.click();
    };

    return () => (
      <div style={column}>
        <HkSelect
          label="Status"
          options={options}
          modelValue="paused"
          placement="bottom-start"
          onVnodeMounted={openOnMount}
        />
        <HkSelect
          label="Sort by"
          options={options}
          placeholder="Not sorted"
          panelTitle="Sort the result by"
          placement="top-start"
        />
      </div>
    );
  },
});
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:320px",
        Select {
            label: Some("Status".to_string()),
            model_value: "paused".to_string(),
            open: true,
            highlighted_index: 1,
            placement: SelectPanelPlacement::BottomStart,
            anchor: Some(PopoverAnchorRect {
                x: 16.0,
                y: 40.0,
                width: 288.0,
                height: 40.0,
            }),
            options: vec![
                SelectOption {
                    value: "active".to_string(),
                    label: "Active".to_string(),
                    ..Default::default()
                },
                SelectOption {
                    value: "paused".to_string(),
                    label: "Paused".to_string(),
                    ..Default::default()
                },
                SelectOption {
                    value: "archived".to_string(),
                    label: "Archived".to_string(),
                    ..Default::default()
                },
            ],
        }
        Select {
            label: Some("Sort by".to_string()),
            placeholder: "Not sorted".to_string(),
            panel_title: Some("Sort the result by".to_string()),
            placement: SelectPanelPlacement::TopStart,
            options: vec![SelectOption {
                value: "active".to_string(),
                label: "Active".to_string(),
                ..Default::default()
            }],
        }
    }
}
```
## Открытие и подсветка

Раскрытие внутренне для Vue: компонент владеет `isOpen`, и нажатие на триггер его переворачивает. У зеркала Rust нет состояния на экземпляр, поэтому там тот же флаг — пара свойств `open` + `on_open_change`, которая сообщает запрошенное состояние для нажатия триггера, фиксации строки, Escape или клика вне поля, а хост записывает его обратно. Вызывающий во Vue читает выбранное значение из `update:modelValue`; `open` ему связывать не нужно.

Подсветка — вторая пара, и это единственное настоящее различие двух форм. Vue держит `highlightedIndex` в локальном ref, засевает его текущим выбором при открытии панели и двигает стрелками и указателем. У зеркала Rust нет состояния на экземпляр, поэтому индекс — это `highlighted_index` + `on_highlight_change`: хост хранит его и передаёт обратно, а строки рисуют свой `data-highlighted` из того, что хост записал последним. На десктопном всплывающем блоке строки ещё и сообщают о наведении указателя через тот же канал.

```hikari tsx
import { defineComponent, ref, watch, type VNode } from "vue";
import { HkSelect } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "320px" };
const options = [
  { value: "draft", label: "Draft" },
  { value: "review", label: "In review" },
  { value: "live", label: "Live" },
];

export default defineComponent({
  setup() {
    const stage = ref("live");
    const picked = ref<string[]>([]);
    watch(stage, (value) => picked.value.push(value));

    // The same one-press mount hook: the panel has to be open for the
    // controlled `update:modelValue` to be observable in a still.
    const openOnce = (vnode: VNode) => {
      const root = vnode.el as HTMLElement | null;
      const trigger = root?.querySelector(".hk-select-trigger");
      (trigger as HTMLButtonElement | null)?.click();
    };

    return () => (
      <div style={column}>
        <HkSelect
          label="Stage"
          options={options}
          modelValue={stage.value}
          onUpdate:modelValue={(value: string) => {
            stage.value = value;
          }}
          onVnodeMounted={openOnce}
        />
        <p>Picked so far: {picked.value.length === 0 ? "none" : picked.value.join(" → ")}</p>
      </div>
    );
  },
});
```

```hikari rust
// The three controlled values the field reports back: the open flag, the
// highlighted row and the chosen value. Each callback owns its own handle,
// so every one is cloned before it moves into the closure.
let stage_open = use_signal(|| false);
let stage_highlight = use_signal(|| 1_i32);
let stage_value = use_signal(|| "live".to_string());
let open_sink = stage_open.clone();
let open_close_sink = stage_open.clone();
let highlight_sink = stage_highlight.clone();
let value_sink = stage_value.clone();
rsx! {
    Select {
        label: Some("Stage".to_string()),
        model_value: stage_value.read(),
        open: stage_open.read(),
        highlighted_index: stage_highlight.read(),
        on_open_change: Some(event_handler(move |open: bool| open_sink.set(open))),
        on_highlight_change: Some(event_handler(move |index: i32| highlight_sink.set(index))),
        on_value_change: Some(event_handler(move |value: String| {
            value_sink.set(value);
            open_close_sink.set(false);
        })),
        options: vec![
            SelectOption {
                value: "draft".to_string(),
                label: "Draft".to_string(),
                ..Default::default()
            },
            SelectOption {
                value: "review".to_string(),
                label: "In review".to_string(),
                ..Default::default()
            },
            SelectOption {
                value: "live".to_string(),
                label: "Live".to_string(),
                ..Default::default()
            },
        ],
    }
}
```

<!-- api:start -->
## API

### Vue

**Свойства**

| Имя | Тип | По умолчанию | Обязательный |
| --- | --- | --- | --- |
| `modelValue` | `String` | `""` | — |
| `label` | `String` | `undefined` | — |
| `panelTitle` | `String` | `undefined` | — |
| `placeholder` | `String` | `""` | — |
| `error` | `String` | `undefined` | — |
| `disabled` | `Boolean` | `false` | — |
| `required` | `Boolean` | `false` | — |
| `options` | `Array as PropType<HkSelectOption[]>` | `() => [] as HkSelectOption[]` | — |
| `placement` | `String as PropType<SelectPanelPlacement>` | `"bottom-start"` | — |
| `aboveChrome` | `Boolean` | `false` | — |

**События**

| Событие | Полезная нагрузка |
| --- | --- |
| `update:modelValue` | `string` |

### Rust

**Свойства** — `Select`

| Свойство | Тип | По умолчанию | Описание |
| --- | --- | --- | --- |
| `model_value` | `String` | `""` | Vue: `modelValue`, default `""`. |
| `label` | `Option<String>` | `None` | Visible caption above the trigger (Vue: `label`). |
| `panel_title` | `Option<String>` | `None` | Title for the OPENED surface only (mobile sheet heading, popout a11y name). |
| `placeholder` | `String` | `""` | Shown while the model is empty (Vue default `""`). |
| `error` | `Option<String>` | `None` | Error ink + message line (`data-error` on the trigger). |
| `disabled` | `bool` | `false` | — |
| `required` | `bool` | `false` | Appends the `*` marker to the caption (Vue: `required`). |
| `options` | `Vec<SelectOption>` | `[]` | The option model. |
| `placement` | `SelectPanelPlacement` | `SelectPanelPlacement::BottomStart` | Desktop-popout placement (Vue default `"bottom-start"`). |
| `open` | `bool` | `false` | Panel visibility (Vue: the local `isOpen`). |
| `highlighted_index` | `i32` | `-1` | Keyboard/pointer highlight index; `-1` means "none" (Vue: the local `highlightedIndex`). |
| `sheet_on_mobile` | `bool` | `true` | Dock as a bottom sheet below 768px (Vue panel default: `true`). |
| `offset` | `f64` | `4.0` | Gap between the trigger and the popout, in px (Vue panel default 4). |
| `match_anchor_width` | `bool` | `true` | Tie the popout's minimum width to the trigger (Vue panel default true). |
| `anchor` | `Option<SelectAnchorRect>` | `None` | The trigger rect to anchor against. |
| `max_height` | `Option<String>` | `None` | Cap for the DESKTOP POPOUT, as any CSS length (Vue panel `maxHeight`, published through `--hk-select-panel-max-height` on the popout only). |
| `class` | `String` | `""` | — |
| `on_open_change` | `Option<EventHandler<bool>>` | `None` | Fires with the desired open state (Vue: `update:open`). |
| `on_value_change` | `Option<EventHandler<String>>` | `None` | Fires with the chosen option value (Vue: `update:modelValue`). |
| `on_highlight_change` | `Option<EventHandler<i32>>` | `None` | Fires with the desired highlight index (the Rust-side stand-in for Vue's local `highlightedIndex` writes). |
| `native` | `bool` | `false` | Render a native `<select>` instead of the mirrored trigger and popout: the platform's own menu, keyboard and mobile picker, one `<option>` per option, and none of the sheet's classes — `class` and `attrs` land on the element. |
| `attrs` | `Vec<(String, String)>` | `[]` | Attributes set on the native `<select>` by name — `name`, `title`, `data-*`, `aria-*`, test hooks. |

<!-- api:end -->
## Доступность

- Триггер — настоящая `<button type="button">`: Enter и Space открывают поле, стрелки двигают подсветку, а Enter фиксирует подсвеченную строку — отключённая строка молча отказывает в фиксации.
- Escape закрывает открытую панель и останавливает всплытие, поэтому одно нажатие никогда не закрывает и выпадающий список, и диалог, в котором он сидит. Закрытое поле пропускает Escape своему хосту.
- `required` рисуется маркером `*` на подписи, а не атрибутом `aria-required`; продублируйте требование в окружающем тексте, если вспомогательные технологии должны его услышать.
- Подпись — простой `<label>` без `for` в обеих формах, а триггер не несёт `aria-labelledby`. Держите имя поля коротким и повторите его в заголовке поверхности (`panelTitle`), когда собственная подпись поля живёт в заголовке строки.
- Открытая поверхность несёт `aria-label` из `panelTitle` (или `label`); мобильная шторка — `role="dialog"` с `aria-modal`, поэтому скринридер объявляет список, а не состояние триггера.
- Строка не является нативным элементом управления: озвучивайте её состояние переданными вами подписями, а не визуальными аффордансами выбора.

## Связанные компоненты

- [HkRadio](./radio.md) — один выбор из короткого списка, все опции видны.
- [HkCheckbox](./checkbox.md) — несколько выборов, не нуждающихся в поверхности.
- [HkSwitch](./switch.md) — состояние вкл/выкл, не занимающее места.
- [HkSlider](./slider.md) — значение вдоль непрерывной дорожки.
- [HkSearchInput](./search-input.md) — поле, фильтрующее список по мере набора.
- [HkFormField](./form-field.md) — общая обёртка для подписи, элемента управления и его строки сообщения.
