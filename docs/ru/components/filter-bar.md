---
title: FilterBar Полоса фильтров
icon: list-filter
component:
  layer: layer2
  group: tables-lists
  order: 110
  vue: HkFilterBar
  rust: FilterBar
---

# FilterBar Полоса фильтров

`HkFilterBar` — это стандартная полоса фильтров для страниц со списками и таблицами, в двух стандартизированных формах: `inline` — это голая строка: одна поверхность, выровненная строка полей в слоте по умолчанию и конечный столбец действий, несущий счётчик активных фильтров и глагол Reset; `popover` — это свёрнутая форма: одна кнопка-триггер (значок + подпись + счётчик), привязывающая те же поля, плюс подвал Apply/Reset. Полоса владеет оформлением, счётчиком и двумя глаголами; **поля — твои.**

- Фильтры, которые *являются* главным взаимодействием страницы (плотный журнал), идут в `inline`; фильтры, которые лишь сужают страницу, идут в `popover` — поза по умолчанию, потому что полоса фильтров не должна постоянно занимать страницу.
- Два соседа занимают противоположную позицию: [FilterTrigger](./filter-trigger.md) прячет ту же панель за кнопкой со значком в заголовке, а [SearchTrigger](./search-trigger.md) делает это для ключевого слова. Используй эту полосу, когда поля всегда видимы или укладываются в одну строку; используй триггер, когда страница должна показывать только помеченную аффорданс.
- Строки условий, которые панель этой полосы держала бы внутри более узкой поверхности, — это [FilterPanel](./filter-panel.md); мультивыбор одного фасета, открывающийся из чипа, — это [FilterChip](./filter-chip.md).

## Импорт

```tsx
import { HkFilterBar } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // FilterBar, FilterBarMode
use hikari_components::prelude::*; // FilterBarProps, rsx!, VNode, EventHandler, MouseEvent
```

Форма Rust — `FilterBar(FilterBarProps { … })`; `mode` — это `FilterBarMode::{Inline, Popover}`, `label` — это `Option<String>`, чей `None` откатывается к локализованному "Filters", а поля — это слот `children`. Внутри `rsx!` всё можно опустить; режим по умолчанию — `Inline`, а подвал по умолчанию включён.

## Inline: одна строка, счётчик и глагол Reset

Форма inline рендерит `role="search"` с `aria-label` из `label`, ячейку `.hk-filter-bar-fields`, держащую твои элементы управления, и столбец `.hk-filter-bar-actions`. Чип счётчика (`sm`, primary-бейдж) рендерится **только пока что-то активно**; кнопка Reset — ghost/small и **отключена при нуле**, а не скрыта — аффорданс остаётся ровно там, где был. Reset испускает `reset` и сам не меняет никакого состояния: твои поля решают, что означает очистка.

```hikari tsx
import { HkFilterBar, HkSelect, HkInput } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "560px" };
const region = ref("eu");
const owner = ref("");

export default () => {
  const active = Number(region.value !== "all") + Number(owner.value !== "");
  return (
    <div style={frame}>
      <HkFilterBar
        label="Ledger filters"
        activeCount={active}
        onReset={() => { region.value = "all"; owner.value = ""; }}
      >
        <HkSelect
          label="Region"
          modelValue={region.value}
          onUpdate:modelValue={(value: string) => { region.value = value; }}
          options={[
            { value: "all", label: "All regions" },
            { value: "eu", label: "EU" },
            { value: "us", label: "US" },
          ]}
        />
        <HkInput
          label="Owner"
          placeholder="Owner"
          modelValue={owner.value}
          onUpdate:modelValue={(value: string) => { owner.value = value; }}
        />
      </HkFilterBar>
    </div>
  );
};
```

```hikari rust
rsx! {
    div { style: "width:560px",
        FilterBar {
            label: Some("Ledger filters".to_string()),
            active_count: 1,
            children: rsx! {
                Input {
                    model_value: "eu".to_string(),
                    label: Some("Region".to_string()),
                    disabled: true,
                }
                Input {
                    model_value: String::new(),
                    placeholder: Some("Owner".to_string()),
                    label: Some("Owner".to_string()),
                    disabled: true,
                }
            }
        }
    }
}
```

Два поля выше — это инертные заместители: эта страница посвящена оформлению полосы, а карточка Rust — статичный снимок. Они рисуют рамку, в которой стартует карточка TSX: выбран один регион (EU), пустой владелец и счётчик активных на 1. Подставь настоящие компоненты полей, чтобы получить живую полосу.

## Popover: свёрнутая форма и её подвал

Свёрнутая форма оборачивает кнопку secondary/small, подписанную `label` (со значком фильтра и чипом счётчика внутри), открывающую `.hk-filter-bar-panel`, которая держит поля и, пока `showFooter` включён, подвал Apply/Reset. Глагол Apply закрывает панель **и затем** испускает `apply` — этот порядок намеренный (`open = false`, затем `emit("apply")`), поэтому хост, который перезапрашивает данные на `apply`, уже прошёл момент закрытия; Reset внутри подвала испускает тот же `reset`, что и форма inline. Держи подвал выключенным только тогда, когда поля применяются сами собой по мере изменения.

Собственным открытым состоянием поповера владеет Vue (он стартует закрытым, и им управляет `update:modelValue` от Vue); форма Rust принимает `open` как управляемое свойство с выходом `on_open_change`. **Снимок не может открыть поповер**, поэтому пример Rust ниже передаёт `open: true`, чтобы статично отрендерить открытую рамку — это состояние, а не взаимодействие.

```hikari tsx
import { HkFilterBar, HkSelect } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "360px" };
const tier = ref("all");

export default () => (
  <div style={frame}>
    <HkFilterBar
      mode="popover"
      label="Filters"
      activeCount={tier.value === "all" ? 0 : 1}
      onApply={() => { void tier.value; }}
      onReset={() => { tier.value = "all"; }}
    >
      <HkSelect
        label="Tier"
        modelValue={tier.value}
        onUpdate:modelValue={(value: string) => { tier.value = value; }}
        options={[
          { value: "all", label: "All tiers" },
          { value: "pro", label: "Pro" },
          { value: "free", label: "Free" },
        ]}
      />
    </HkFilterBar>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:360px;display:grid;gap:16px",
        FilterBar {
            mode: FilterBarMode::Popover,
            label: Some("Filters".to_string()),
            children: rsx! {
                Input {
                    model_value: "All tiers".to_string(),
                    label: Some("Tier".to_string()),
                    disabled: true,
                }
            }
        }
        FilterBar {
            mode: FilterBarMode::Popover,
            label: Some("Filters".to_string()),
            active_count: 1,
            open: true,
            children: rsx! {
                Input {
                    model_value: "Pro".to_string(),
                    label: Some("Tier".to_string()),
                    disabled: true,
                }
            }
        }
    }
}
```

Первая полоса Rust — это свёрнутая рамка (`aria-expanded="false"`, панели нет в DOM); вторая — открытая: панель, поля и подвал. Карточка TSX стартует свёрнутой: нажми триггер, чтобы увидеть ту же открытую рамку, и Apply, чтобы её закрыть. Записать «открыто» свойством TSX нельзя, потому что этим `ref` владеет Vue.

**[D]** Во Vue чип счётчика у триггера и панель делят собственный поповер триггера; в Rust рантайма поповеров вообще нет — панель абсолютно позиционирована относительно собственного корня полосы с `position: relative` через `filter_popup_layer_style`, поэтому `placement` у полосы Rust принимает `PopoverPlacement` и позиционирует слой встроенно, без измерения, переворота и прижатия к вьюпорту. `placement` во Vue попадает в настоящий popper. То же место на экране для панели с bottom-start, другая механика — привязка внутри прокручиваемого предка или предка, обрезающего содержимое, может отличаться.

## Отключённое состояние, контракт счётчика и порядок глаголов

`disabled` доходит до трёх мест: глагол reset (всегда), глагол Apply в подвале и триггер поповера. Он никогда не отключает твои поля — это твои элементы управления, и полоса не может знать, что для них значит «отключено». Счётчик — это **число, которое предоставляешь ты** (`activeCount`); полоса не осматривает поля, поэтому полоса, показывающая `3`, говорит тебе, что живы три условия, и следить за честностью этого числа — твоя работа.

Правило счётчика общее для всего семейства фильтров: [FilterTrigger](./filter-trigger.md) вместо этого превращает ненулевой счётчик в точку в углу, [FilterPanel](./filter-panel.md) считает непустые значения условий, а [FilterChip](./filter-chip.md) считает выделение. Выбери одно правило подсчёта на страницу, чтобы метки согласовывались.

При нуле активных фильтров кнопка Reset в inline отключена (а не исчезла), чип счётчика не рендерится вовсе, а триггер поповера несёт `disabled`; открытая полоса Rust показывает то же состояние триггера с двумя отключёнными глаголами в подвале. `class` у полосы Rust дописывается к корню; сторона Vue принимает обычный класс проброса (`$attrs`).

```hikari tsx
import { HkFilterBar, HkInput } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "520px" };

export default () => (
  <div style={frame}>
    <HkFilterBar label="Filters" activeCount={0} disabled onReset={() => {}} onApply={() => {}}>
      <HkInput label="Owner" placeholder="Owner" modelValue="" onUpdate:modelValue={() => {}} />
    </HkFilterBar>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:520px;display:grid;gap:16px",
        FilterBar {
            label: Some("Filters".to_string()),
            active_count: 0,
            disabled: true,
            children: rsx! {
                input { placeholder: "Owner" }
            }
        }
        FilterBar {
            mode: FilterBarMode::Popover,
            label: Some("Filters".to_string()),
            active_count: 0,
            disabled: true,
            open: true,
            children: rsx! {
                input { placeholder: "Owner" }
            }
        }
    }
}
```

Доступность

<!-- api:start -->
## API

### Vue

**Свойства**

| Имя | Тип | По умолчанию | Обязательный |
| --- | --- | --- | --- |
| `mode` | <code>String as PropType&lt;"inline" &#124; "popover"&gt;</code> | `"inline"` | — |
| `activeCount` | `Number` | `0` | — |
| `label` | `String` | `undefined` | — |
| `showFooter` | `Boolean` | `true` | — |
| `disabled` | `Boolean` | `false` | — |
| `placement` | `String as PropType<PopupPlacement>` | `"bottom-start"` | — |

**События**

| Событие | Полезная нагрузка |
| --- | --- |
| `apply` | — |
| `reset` | — |

### Rust

**Свойства** — `FilterBar`

| Свойство | Тип | По умолчанию | Описание |
| --- | --- | --- | --- |
| `mode` | `FilterBarMode` | `FilterBarMode::Inline` | Which standardized shape renders (Vue default `"inline"`). |
| `active_count` | `u32` | `0` | How many filters are currently active (drives the count badge). |
| `label` | `Option<String>` | `None` | Accessible name / trigger text (Vue default: the localized "Filters"). |
| `show_footer` | `bool` | `true` | popover mode: render the Apply/Reset footer. |
| `disabled` | `bool` | `false` | — |
| `placement` | `PopoverPlacement` | `PopoverPlacement::BottomStart` | Layer placement against the trigger (Vue default `"bottom-start"`). |
| `open` | `bool` | `false` | popover mode: the panel's visibility (Vue: the local `open` ref). |
| `on_open_change` | `Option<EventHandler<bool>>` | `None` | Fires with the desired open state (Vue: the local `open` writes). |
| `on_apply` | `Option<EventHandler<()>>` | `None` | The Apply verb in the footer (Vue: the `apply` emit). |
| `on_reset` | `Option<EventHandler<()>>` | `None` | The reset verb (inline actions column / popover footer; Vue: `reset`). |
| `children` | `Element` | `(empty)` | The consumer's own field controls (Vue: the default slot). |

<!-- api:end -->

## Доступность

- Форма inline — это **ориентир поиска**: `role="search"`, названный `label`. Передавай подпись, которая говорит, что именно фильтруется ("Ledger filters"), а не обобщённое "Filters", чтобы по списку ориентиров можно было навигировать.
- Триггер поповера — настоящая кнопка, подписанная `label`, и она несёт `aria-haspopup="dialog"` и живой `aria-expanded`, поэтому состояние раскрытия всегда озвучено. В форме Rust те же атрибуты едут на кнопке; ни с одной стороны нет `aria-controls` (у панели нет стабильного id) — дай панели озаглавленный заголовок, если он ей нужен.
- Чип счётчика — это текст (`2`) внутри триггера или столбца действий; своего ярлыка у него нет, поэтому в `label` кнопки напиши «2 filters active», если одна цифра неоднозначна.
- Глагол Reset при нуле `disabled`, а не скрыт — элемент управления, который появляется и исчезает, труднее найти, чем тот, что сереет. Сохраняй это поведение, если делаешь столбец действий вручную.
- Подвал Apply/Reset принадлежит только форме поповера; у формы inline подвала нет, поэтому живой inline-полосе, применяющей изменения по мере ввода, лишний глагол не нужен.
- Поля внутри полосы — твои: подписывай их (`ariaLabel` у полей библиотеки) и держи DOM-порядок полей тем порядком чтения, который нужен.

## Связанные компоненты

- [FilterTrigger](./filter-trigger.md) — та же панель за кнопкой со значком в заголовке, с точкой в углу вместо счётчика.
- [FilterPanel](./filter-panel.md) — строки условий, которые inline-полоса может держать в своём слоте полей.
- [FilterChip](./filter-chip.md) — чип-триггер одного фасета, для полосы фасетов рядом с полосой фильтров.
- [SearchTrigger](./search-trigger.md) — ключевой двойник триггера, для страниц, которые ещё и ищут.
- [Table](./table.md) — список, который сужает полоса.
