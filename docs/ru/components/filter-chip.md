---
title: Чип фильтра
icon: funnel-plus
component:
  layer: layer2
  group: tables-lists
  order: 150
  vue: HkFilterChip
  rust: FilterChip
---

# FilterChip Чип фильтра

`HkFilterChip` — это член семейства фильтров, отвечающий за фасет: чип-триггер, открывающий поповер (на мобильном — нижний лист), который держит группу переключателей-пилюль для мультивыбора — альтернативы одной категории, все в одном месте. Текст самого чипа повторяет выделение, поэтому страница может прочитать своё состояние фильтра, ничего не открывая.

- Прибегай к нему, когда страница фильтрует по нескольким **перечислимым** фасетам бок о бок — провайдер, уровень, регион — где каждый — это набор известных значений, а выборы внутри одного набора объединяются как ИЛИ. Для свободных условий используй [FilterTrigger](./filter-trigger.md) и [FilterPanel](./filter-panel.md); для всегда видимой строки — [FilterBar](./filter-bar.md).
- Чип — не `toggle`: `toggle(value)` сообщает о переключении **одного** варианта, а `all()` сообщает о пилюле «все»; **хост** решает, означает ли «все» очистку или выбор всего. Выбранные значения здесь никогда не меняются — `selected` — единственный источник истины.
- Сама группа пилюль — это [PillToggleGroup](./pill-toggle-group.md); этот компонент добавляет триггер, зеркало подписи и поповер.

## Импорт

```tsx
import { HkFilterChip } from "@celestia-island/hikari";
import type { HkPillToggleGroupOption } from "@celestia-island/hikari/components/HkPillToggleGroup";
```

```rust
use hikari_components::*;          // FilterChip, FilterChipOption
use hikari_components::prelude::*; // FilterChipProps, rsx!, VNode, EventHandler
```

`HkPillToggleGroupOption` **не** экспортируется из корневого бареля — именованный импорт из корня пакета падает (`TS2305: Module '"@celestia-island/hikari"' has no exported member 'HkPillToggleGroupOption'`), и импорт по подпути выше — это запись, которая разрешается. Форма Rust — `FilterChip(FilterChipProps { … })`; её тип опции — `FilterChipOption` (`value`, `label`, `icon`, `trailing`). Внутри `rsx!` `options`, `selected`, `hint`, три стыка для глифов и обработчики можно опустить; `label` и `all_label` обязательны.

## Зеркало подписи и пилюля «все»

Текст чипа — это `allLabel`, когда ничего не выбрано, иначе — выбранные подписи **в каноническом порядке опций** (а не в порядке кликов), соединённые запятыми и обрезанные до трёх с хвостом ` +N` — фасет с двенадцатью выборами не должен расширять полосу. `chipText` полностью переопределяет зеркало для хостов, чей чип говорит что-то другое (коридор диапазона читается как "VI – ★"); доступное имя следует тому же правилу: `label` в одиночку без выборов, `label: chipText`, как только включается выделение или переопределение, поэтому видимое состояние никогда не маскируется голым именем категории. `icon` превращает триггер в кнопку-**якорь иконки**: свёрнутый чип рисует этот глиф — заранее собранный vnode (`h('svg', …)`) — вместо своего текста, на призрачной кнопке панели инструментов (иконочный шаг семейства 28px), а выбранное состояние едет на собственной грани `--on` этого варианта. `label` остаётся доступным именем, так что кнопка никогда не читается как безымянный глиф, и зеркало выбора всё равно доходит до этого имени, даже если глаз его больше не видит.

Ведущая пилюля «все» носит активный оттенок ровно тогда, когда ничего не выбрано — «все» это состояние, а не действие. Нажатие на неё испускает `all()` и само по себе ничего не меняет.

```hikari tsx
import { HkFilterChip } from "@celestia-island/hikari";
import type { HkPillToggleGroupOption } from "@celestia-island/hikari/components/HkPillToggleGroup";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "420px" };
const options: HkPillToggleGroupOption[] = [
  { value: "deepseek", label: "DeepSeek" },
  { value: "openai", label: "OpenAI" },
  { value: "anthropic", label: "Anthropic" },
  { value: "google", label: "Google" },
];
const open = ref(false);
const selected = ref(new Set(["deepseek", "openai", "anthropic", "google"]));

function toggle(value: string) {
  const next = new Set(selected.value);
  if (next.has(value)) next.delete(value);
  else next.add(value);
  selected.value = next;
}

export default () => (
  <div style={frame}>
    <HkFilterChip
      label="Provider"
      allLabel="All providers"
      options={options}
      selected={selected.value}
      open={open.value}
      onUpdate:open={(value: boolean) => { open.value = value; }}
      onToggle={(value: string) => { toggle(value); }}
      onAll={() => { selected.value = new Set(); }}
    />
    <p>{`Selected: ${selected.value.size}`}</p>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:420px",
        FilterChip {
            label: "Provider".to_string(),
            all_label: "All providers".to_string(),
            options: vec![
                FilterChipOption {
                    value: "deepseek".to_string(),
                    label: "DeepSeek".to_string(),
                    ..Default::default()
                },
                FilterChipOption {
                    value: "openai".to_string(),
                    label: "OpenAI".to_string(),
                    ..Default::default()
                },
                FilterChipOption {
                    value: "anthropic".to_string(),
                    label: "Anthropic".to_string(),
                    ..Default::default()
                },
                FilterChipOption {
                    value: "google".to_string(),
                    label: "Google".to_string(),
                    ..Default::default()
                },
            ],
            selected: vec![
                "deepseek".to_string(),
                "openai".to_string(),
                "anthropic".to_string(),
                "google".to_string(),
            ],
        }
    }
}
```

Выбраны все четыре, поэтому обе карточки читаются как **DeepSeek, OpenAI, Anthropic +1**, и чип носит активное лицо. Нажми чип в карточке TSX, чтобы открыть группу пилюль; карточка Rust — закрытый снимок, там поповер не открывается.

## Поповер, подсказки и стыки хоста

Внутри поповера каждая пилюля — кнопка без `role` с `aria-pressed` (группа — `role="group"`, названная `label`), и каждая пилюля может нести ведущий глиф (`icon`) и конечный глиф (`trailing` для опции, `allTrailing` для пилюли «все»). `hint` добавляет одну строку под группой — семантика фасета ("multi-select", "clears the others") — это история, которую рассказывает хост, а не компонент. `chipText` переопределяет зеркало, как описано.

Стыки хоста существуют для забот уровня полосы, которые не являются работой этого компонента: стрелки сортировки/направления (`renderChipTrailing` у триггера, `renderPillTrailing(value)` у каждой пилюли), внутренний отступ поповера (`padding`, по умолчанию `lg`, потому что поповер держит содержимое, а не голоса меню) и закрытие по клику снаружи (`closeOnBackdrop`) для полос, которые владеют собственным закрытием.

```hikari tsx
import { HkFilterChip } from "@celestia-island/hikari";
import type { HkPillToggleGroupOption } from "@celestia-island/hikari/components/HkPillToggleGroup";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "360px" };
const options: HkPillToggleGroupOption[] = [
  { value: "week", label: "This week" },
  { value: "month", label: "This month" },
  { value: "quarter", label: "This quarter" },
];
const open = ref(true);
const selected = ref(new Set(["month"]));

export default () => (
  <div style={frame}>
    <HkFilterChip
      label="Range"
      allLabel="All time"
      options={options}
      selected={selected.value}
      open={open.value}
      hint="Out-of-range requests stay visible."
      chipText="This month"
      onUpdate:open={(value: boolean) => { open.value = value; }}
      onToggle={(value: string) => { selected.value = new Set(value === "" ? [] : [value]); }}
      onAll={() => { selected.value = new Set(); }}
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:360px",
        FilterChip {
            label: "Range".to_string(),
            all_label: "All time".to_string(),
            options: vec![
                FilterChipOption {
                    value: "week".to_string(),
                    label: "This week".to_string(),
                    ..Default::default()
                },
                FilterChipOption {
                    value: "month".to_string(),
                    label: "This month".to_string(),
                    ..Default::default()
                },
                FilterChipOption {
                    value: "quarter".to_string(),
                    label: "This quarter".to_string(),
                    ..Default::default()
                },
            ],
            selected: vec!["month".to_string()],
            chip_text: Some("This month".to_string()),
            hint: Some("Out-of-range requests stay visible.".to_string()),
            open: true,
        }
    }
}
```

Здесь текст чипа — это явное переопределение `This month`, а строка подсказки стоит под пилюлями. Обе карточки показывают эту **открытую** рамку — карточка TSX потому, что её `ref` `open` стартует с `true`, а карточка Rust потому, что `open: true` — единственный способ, которым снимок может её открыть. Закрой чип в TSX, чтобы увидеть свёрнутый триггер с тем же текстом переопределения.

## Односелектные фасеты, пробелы Rust и тон

Фасет, который должен вести себя как **одиночный** выбор, — это правило хоста, а не компонента: прочитай `onToggle`, затем пересобери `selected` только с этим одним значением (как делает пример выше). Группа пилюль по построению мультиселектная.

> **Пробелы в Rust.** У зеркала их четыре — это свойства и стыки, которые есть только во Vue, а не упущения этой стороны: `selected` — это `Vec<String>`, а не `Set` (для контракта достаточно проверки членства, а `Vec` держит свойство сравнимым); `icon` — это слот `Element`, а не компонент или имя, которое разрешает группа; **режима якоря иконки** тоже нет — триггер всегда рисует текст, а `icon` здесь называет ведущий глиф пилюли (`FilterChipOption::icon`); и **канала тона нет** — у `options[].tone` / `data-tone` во Vue (оттенок на каждый ряд) нет соответствия, поэтому зеркало выдаёт только `data-active`. Правила тона в поставляемой таблице стилей в форме Rust инертны, а не ошибочны.

Мобильной ветки с нижним листом в Rust тоже нет: `sheetOnMobile` — это презентация, которую Vue получает от своего рантайма поповеров, а зеркало держит привязанный слой, пока хост решает форм-фактор.

Ничего не выбрано: чип читается как "All tiers" в своём нейтральном лице, и оттенённой внутри была бы пилюля «все». Карточка Rust не несёт `padding` — внутренний отступ это забота поповера Vue; тело зеркала — собственный блок таблицы стилей.

```hikari tsx
import { HkFilterChip } from "@celestia-island/hikari";
import type { HkPillToggleGroupOption } from "@celestia-island/hikari/components/HkPillToggleGroup";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "360px" };
const options: HkPillToggleGroupOption[] = [
  { value: "free", label: "Free" },
  { value: "pro", label: "Pro" },
];
const open = ref(false);
const selected = ref(new Set<string>());

export default () => (
  <div style={frame}>
    <HkFilterChip
      label="Tier"
      allLabel="All tiers"
      options={options}
      selected={selected.value}
      open={open.value}
      padding="sm"
      onUpdate:open={(value: boolean) => { open.value = value; }}
      onToggle={(value: string) => { selected.value = new Set([value]); }}
      onAll={() => { selected.value = new Set(); }}
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:360px",
        FilterChip {
            label: "Tier".to_string(),
            all_label: "All tiers".to_string(),
            options: vec![
                FilterChipOption {
                    value: "free".to_string(),
                    label: "Free".to_string(),
                    ..Default::default()
                },
                FilterChipOption {
                    value: "pro".to_string(),
                    label: "Pro".to_string(),
                    ..Default::default()
                },
            ],
            selected: Vec::new(),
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
| `label` | `String` | — | ✓ |
| `allLabel` | `String` | — | ✓ |
| `options` | `Array as PropType<HkPillToggleGroupOption[]>` | `() => []` | — |
| `selected` | `Object as PropType<Set<string>>` | `() => new Set<string>()` | — |
| `open` | `Boolean` | `false` | — |
| `placement` | `String as PropType<PopupPlacement>` | `"bottom-start"` | — |
| `hint` | `String` | `undefined` | — |
| `chipText` | `String` | `undefined` | — |
| `padding` | `String as PropType<HkPad>` | `"lg"` | — |
| `closeOnBackdrop` | `Boolean` | `true` | — |
| `renderChipTrailing` | <code>Function as PropType&lt;() =&gt; VNode &#124; undefined&gt;</code> | `undefined` | — |
| `renderPillTrailing` | <code>Function as PropType&lt;(value: string &#124; null) =&gt; VNode &#124; undefined&gt;</code> | `undefined` | — |
| `icon` | <code>[Object, Function] as PropType&lt;VNode &#124; object&gt;</code> | `undefined` | — |

**События**

| Событие | Полезная нагрузка |
| --- | --- |
| `update:open` | `boolean` |
| `toggle` | `string` |
| `all` | — |

### Rust

**Свойства** — `FilterChip`

| Свойство | Тип | По умолчанию | Описание |
| --- | --- | --- | --- |
| `label` | `String` | `""` | Popup title + the trigger's accessible name (the category). |
| `all_label` | `String` | `""` | Chip text with nothing picked, and the all-pill's label. |
| `options` | `Vec<FilterChipOption>` | `[]` | Facet values in canonical display order (also the chip-label order). |
| `selected` | `Vec<String>` | `[]` | The picked values — single source of truth, never mutated here. |
| `open` | `bool` | `false` | Popup visibility (Vue: the `open` prop + `update:open` emit). |
| `placement` | `PopoverPlacement` | `PopoverPlacement::BottomStart` | Layer placement against the anchor (Vue default `"bottom-start"`). |
| `hint` | `Option<String>` | `None` | Bottom hint line below the pill group. |
| `chip_text` | `Option<String>` | `None` | Chip-label override (Vue: `chipText`) — for hosts whose chip text is not the picked-label list (a range corridor). |
| `trailing` | `Option<Element>` | `None` | Trigger-suffix glyph (Vue: `renderChipTrailing()`) — the seat for the host's direction arrow; rendered UNWRAPPED after the text span, carrying its own classes. |
| `all_trailing` | `Option<Element>` | `None` | All-pill suffix glyph (Vue: `renderPillTrailing(null)`). |
| `on_open_change` | `Option<EventHandler<bool>>` | `None` | Fires with the desired open state (Vue: `update:open`). |
| `on_toggle` | `Option<EventHandler<String>>` | `None` | Fires with the toggled option value (Vue: `toggle`). |
| `on_all` | `Option<EventHandler<()>>` | `None` | Fires when the all-pill is activated (Vue: `all`). |

<!-- api:end -->

## Доступность

- Триггер — настоящая кнопка с `aria-haspopup="dialog"` и живым `aria-expanded`; его доступное имя (`label` в одиночку или `label: chipText`) всегда содержит текст, который видит глаз, как только включается выделение, поэтому состояние не маскируется именем категории. `title` несёт голую категорию — это подсказка, нужная длинному чипу.
- Триггер рендерит **без каретки**: раскрытие объявляется через `aria-expanded`, и поэтому этот атрибут — не необязательное оформление. Не стилизуй чип так, чтобы состояние раскрытия было только визуальным.
- Группа пилюль — это `role="group"`, названная `label`. Каждая пилюля — кнопка-переключатель с `aria-pressed`; пилюля «все» — часть той же группы, поэтому её нажатое состояние ("everything is shown") озвучено тем же словарём, что и выборы.
- Строка подсказки — простой текст под группой, без роли. Если семантика фасета (мультивыбор, очистка остальных) несёт нагрузку, скажи о ней в `hint` или в контексте группы, чтобы пользователь скринридера её услышал.
- У слоя Rust нет управления фокусом и закрытия по клику снаружи: хост открывает его (записывая `open`), ставит фокус на первую пилюлю, закрывает по Escape или клику снаружи и возвращает фокус чипу.

## Связанные компоненты

- [PillToggleGroup](./pill-toggle-group.md) — мультивыбор, который оборачивает этот поповер.
- [FilterBar](./filter-bar.md) — полоса, в которой стоят эти чипы.
- [FilterTrigger](./filter-trigger.md) — альтернатива для структурированных условий, для фильтров, не являющихся набором известных опций.
- [FilterPanel](./filter-panel.md) — строки условий за триггером, когда одного фасета недостаточно.
- [SearchTrigger](./search-trigger.md) — аффорданс для ключевого слова, который делит заголовок с этими чипами.
