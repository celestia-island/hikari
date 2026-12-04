---
title: FilterPanel Панель фильтров
icon: sliders-vertical
component:
  layer: layer2
  group: tables-lists
  order: 120
  vue: HkFilterPanel
  rust: FilterPanel
---

# FilterPanel Панель фильтров

`HkFilterPanel` — это список строк условий внутри аффорданса фильтрации и единственное место, где библиотека определяет **модель условий фильтра**. Условие — это `{ key, op, value }`: какое поле, какой оператор, какой текст; а поле — `{ key, label, kind, options?, operators?, placeholder? }`. Панель показывает по одной строке на условие (`[подпись поля | переключатели оператора | элемент управления значением | удаление]`) и один глагол роста — «Add condition», открывающий выборщик объявленных полей.

- Это парная половина поповера [FilterBar](./filter-bar.md) и кнопки в заголовке [FilterTrigger](./filter-trigger.md): те компоненты владеют *поверхностью*, а этот владеет *условиями*. Поставить его в слот полей полосы или за триггер — это и есть вся композиция.
- Одиночному фасету, чьи альтернативы известны заранее (список провайдеров, набор статусов), строки вообще не нужны — это [FilterChip](./filter-chip.md). Ключевое слово — это [SearchTrigger](./search-trigger.md).
- Семантика также экспортируется как чистые функции (`hkFieldMatches`, `hkConditionMatches`, `sanitizeNumberInput`): страница может фильтровать свои строки ровно по тому правилу, которое описывает панель, а сервер можно обязать к тому же правилу, вместо того чтобы изобретать его заново.

## Импорт

```tsx
import {
  HkFilterPanel,
  hkConditionMatches,
  hkFieldMatches,
  sanitizeNumberInput,
} from "@celestia-island/hikari";
import type { HkFilterCondition, HkFilterFieldDef, HkFilterOperator, HkFilterState } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // FilterPanel, FilterFieldDef, FilterFieldKind, FilterOperator,
                                   // FilterCondition, FilterState, FilterOption, AddMenuState
use hikari_components::prelude::*; // FilterPanelProps, rsx!, VNode, EventHandler
```

Форма Rust — `FilterPanel(FilterPanelProps { … })`; тип состояния — `FilterState = Vec<FilterCondition>` с обеих сторон. Внутри `rsx!` важны только `fields` и `model_value` — `disabled`, `label`, три свойства управляемого состояния и три обработчика по умолчанию означают «закрыто / ничего».

## Модель условий: операторы по видам и способ объединения

Каждый вид поля предлагает фиксированный набор операторов: `text` → `approx` / `napprox` (содержит / не содержит), `number` → `lt` / `lte` / `eq` / `gte` / `gt`, `select` → `eq` / `ne`, `date` → `gte` / `lte`. `operators` у поля переопределяет набор — и переопределение `[]` остаётся пустым (`??` подставляет значение только для `undefined`), поэтому поле может не предлагать ни одного.

Одно и то же поле может нести **много** условий: состояние — это упорядоченный массив, а не словарь. Они объединяются в два класса — класс *совпадения* (`approx`; плюс `eq` для `select`) объединяется по ИЛИ, поэтому `≈banana` и `≈apple` находят строки, содержащие любое из них; каждое другое условие должно выполняться само по себе (И), поэтому `≥10` и `≤50` образуют диапазон, а `≉draft` исключает. Пустые значения пропускаются полностью; пустой список совпадает со всем.

```hikari tsx
import {
  HkFilterPanel,
  hkFieldMatches,
} from "@celestia-island/hikari";
import type { HkFilterCondition, HkFilterFieldDef } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "420px" };
const fields: HkFilterFieldDef[] = [
  { key: "name", label: "Name", kind: "text" },
  { key: "amount", label: "Amount", kind: "number", placeholder: "0" },
  { key: "provider", label: "Provider", kind: "select", options: [
    { value: "deepseek", label: "DeepSeek" },
    { value: "openai", label: "OpenAI" },
  ] },
];
const state = ref<HkFilterCondition[]>([
  { key: "name", op: "approx", value: "banana" },
  { key: "name", op: "approx", value: "apple" },
  { key: "amount", op: "gte", value: "10" },
  { key: "amount", op: "lte", value: "50" },
]);

const sample = { name: "Apple juice", amount: "24" };
const text = fields[0];
const number = fields[1];

export default () => (
  <div style={frame}>
    <HkFilterPanel
      fields={fields}
      label="Ledger filters"
      modelValue={state.value}
      onUpdate:modelValue={(next: HkFilterCondition[]) => { state.value = next; }}
    />
    <p>{`${sample.name} matches text: ${hkFieldMatches(text.kind, state.value.filter((c) => c.key === "name"), sample.name)}`}</p>
    <p>{`${sample.amount} matches amount: ${hkFieldMatches(number.kind, state.value.filter((c) => c.key === "amount"), sample.amount)}`}</p>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:420px",
        FilterPanel {
            label: Some("Ledger filters".to_string()),
            fields: vec![
                FilterFieldDef {
                    key: "name".to_string(),
                    label: "Name".to_string(),
                    kind: FilterFieldKind::Text,
                    ..Default::default()
                },
                FilterFieldDef {
                    key: "amount".to_string(),
                    label: "Amount".to_string(),
                    kind: FilterFieldKind::Number,
                    placeholder: Some("0".to_string()),
                    ..Default::default()
                },
                FilterFieldDef {
                    key: "provider".to_string(),
                    label: "Provider".to_string(),
                    kind: FilterFieldKind::Select,
                    options: vec![
                        FilterOption { value: "deepseek".to_string(), label: "DeepSeek".to_string() },
                        FilterOption { value: "openai".to_string(), label: "OpenAI".to_string() },
                    ],
                    ..Default::default()
                },
            ],
            model_value: vec![
                FilterCondition {
                    key: "name".to_string(),
                    op: FilterOperator::Approx,
                    value: "banana".to_string(),
                },
                FilterCondition {
                    key: "name".to_string(),
                    op: FilterOperator::Approx,
                    value: "apple".to_string(),
                },
                FilterCondition {
                    key: "amount".to_string(),
                    op: FilterOperator::Gte,
                    value: "10".to_string(),
                },
                FilterCondition {
                    key: "amount".to_string(),
                    op: FilterOperator::Lte,
                    value: "50".to_string(),
                },
            ],
        }
    }
}
```

Обе карточки показывают одни и те же четыре строки; карточка TSX дополнительно печатает `field_matches` для одной примерной строки каждого поля ("Apple juice" попадает в текстовый класс, "24" лежит внутри диапазона). Правка значения в карточке TSX живая — элементы управления настоящие — а строки Rust отрисовывают заданное состояние.

## Закреплённые строки, выборщик и необъявленные ключи

Панель несёт **два класса условий**. Поле, объявленное с `pinned`, рендерится постоянной строкой сверху: одна строка на поле, всегда видна, никогда не удаляется — очисткой служит собственная запись «All» элемента управления значением. Закреплённые поля никогда не появляются в выборщике. Остальные поля остаются по требованию за «Add condition», чьё меню перечисляет добавляемые поля; повторный выбор поля, которое панель уже держит с идентичным пустым условием, ничего не добавляет.

Запись состояния, чей ключ больше не совпадает с объявленным полем (страница переименовала поле при живом состоянии), всё равно рендерится — голая строка с сырым ключом, удаляемая, но не редактируемая — поэтому устаревшее состояние никогда не исчезает молча.

> **Пробел в Rust.** У `FilterFieldDef` нет поля `pinned`, и панель Rust рендерит каждую запись состояния как обычную удаляемую строку. Закреплённая полоса — форма только для Vue; на стороне Rust выражай постоянное поле так же, как это делает его запись «All», — условие select с пустым значением, которое ничего не фильтрует, пока его не выберут.

```hikari tsx
import { HkFilterPanel } from "@celestia-island/hikari";
import type { HkFilterCondition, HkFilterFieldDef } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "460px" };
const fields: HkFilterFieldDef[] = [
  { key: "scope", label: "Scope", kind: "select", pinned: true, options: [
    { value: "", label: "All scopes" },
    { value: "own", label: "Owned by me" },
    { value: "team", label: "My team" },
  ] },
  { key: "name", label: "Name", kind: "text" },
  { key: "created", label: "Created", kind: "date" },
];
const state = ref<HkFilterCondition[]>([{ key: "name", op: "approx", value: "atlas" }]);

export default () => (
  <div style={frame}>
    <HkFilterPanel
      fields={fields}
      modelValue={state.value}
      onUpdate:modelValue={(next: HkFilterCondition[]) => { state.value = next; }}
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:460px",
        FilterPanel {
            fields: vec![
                FilterFieldDef {
                    key: "scope".to_string(),
                    label: "Scope".to_string(),
                    kind: FilterFieldKind::Select,
                    options: vec![
                        FilterOption { value: "own".to_string(), label: "Owned by me".to_string() },
                        FilterOption { value: "team".to_string(), label: "My team".to_string() },
                    ],
                    ..Default::default()
                },
                FilterFieldDef {
                    key: "name".to_string(),
                    label: "Name".to_string(),
                    kind: FilterFieldKind::Text,
                    ..Default::default()
                },
                FilterFieldDef {
                    key: "created".to_string(),
                    label: "Created".to_string(),
                    kind: FilterFieldKind::Date,
                    ..Default::default()
                },
            ],
            model_value: vec![
                FilterCondition {
                    key: "scope".to_string(),
                    op: FilterOperator::Eq,
                    value: String::new(),
                },
                FilterCondition {
                    key: "name".to_string(),
                    op: FilterOperator::Approx,
                    value: "atlas".to_string(),
                },
            ],
        }
    }
}
```

Карточка TSX показывает закреплённую полосу над двумя строками по требованию; карточка Rust воспроизводит те же две строки условий, где область видимости — обычная строка, чьё пустое значение рендерится локализованной записью «All». Видимое отличие — отсутствующий глагол удаления у закреплённой строки и её фиксированная позиция: форма только для Vue.

## Управляемое состояние: что Vue держит в ref, а Rust принимает как свойства

Vue держит три временных состояния в локальных ref: выборщик (`addMenuOpen`, `addHighlight`) и собственный поповер-контрол каждой строки (`open`). Rust-зеркало принимает все три как свойства — `add_menu_open`, `add_highlight: i32` (`-1` = нет), `open_row: Option<u32>` — с выходом `on_add_menu_change`, `on_open_row_change` и `on_value_change`. Одна проводка хоста управляет всей панелью, и зеркало ничего не хранит. Согласование `watch(fields)` во Vue становится чистой функцией `add_menu_reconciled` (закрывает выборщик на пустом меню, ограничивает подсветку вне диапазона); клавиатурная модель — `add_menu_key` (стрелки двигают подсветку с переходом через край, Enter/Space подтверждает, Escape закрывает один слой и останавливает всплытие).

**Снимок не может запустить слой поповера.** Выборщик Rust рендерится как абсолютно позиционированный *сосед* панели — Vue телепортирует свой, и ни один не исполняется в статичном превью — поэтому пример ниже передаёт `add_menu_open: true` и `add_highlight: 1`, чтобы статично нарисовать открытый выборщик. На стороне TSX выборщик — настоящий поповер: нажми «Add condition», чтобы увидеть ту же рамку.

```hikari tsx
import { HkFilterPanel } from "@celestia-island/hikari";
import type { HkFilterFieldDef } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "420px" };
const fields: HkFilterFieldDef[] = [
  { key: "name", label: "Name", kind: "text" },
  { key: "amount", label: "Amount", kind: "number" },
  { key: "created", label: "Created", kind: "date" },
];

export default () => (
  <div style={frame}>
    <HkFilterPanel fields={fields} modelValue={[]} onUpdate:modelValue={() => {}} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:420px",
        FilterPanel {
            fields: vec![
                FilterFieldDef {
                    key: "name".to_string(),
                    label: "Name".to_string(),
                    kind: FilterFieldKind::Text,
                    ..Default::default()
                },
                FilterFieldDef {
                    key: "amount".to_string(),
                    label: "Amount".to_string(),
                    kind: FilterFieldKind::Number,
                    ..Default::default()
                },
                FilterFieldDef {
                    key: "created".to_string(),
                    label: "Created".to_string(),
                    kind: FilterFieldKind::Date,
                    ..Default::default()
                },
            ],
            model_value: Vec::new(),
            add_menu_open: true,
            add_highlight: 1,
        }
    }
}
```

Карточка Rust рисует пустую панель с открытым выборщиком и подсвеченным вторым полем; карточка TSX стартует пустой при закрытом выборщике и открывает его по клику. Второе состояние только для Rust — один поповер строки за раз: `open_row: Some(0)` открывает элемент управления значением первой строки, тогда как Vue позволяет каждой строке держать собственный ref.

<!-- api:start -->
## API

### Vue

**Свойства**

| Имя | Тип | По умолчанию | Обязательный |
| --- | --- | --- | --- |
| `fields` | `Array as PropType<HkFilterFieldDef[]>` | — | ✓ |
| `modelValue` | `Array as PropType<HkFilterState>` | `() => []` | — |
| `disabled` | `Boolean` | `false` | — |
| `label` | `String` | `undefined` | — |

**События**

| Событие | Полезная нагрузка |
| --- | --- |
| `update:modelValue` | `HkFilterState` |

### Rust

**Свойства** — `FilterPanel`

| Свойство | Тип | По умолчанию | Описание |
| --- | --- | --- | --- |
| `fields` | `Vec<FilterFieldDef>` | `[]` | The page's declared fields (Vue: `fields`, required). |
| `model_value` | `FilterState` | `Default::default()` | The visible row list — the single source of truth (Vue: `modelValue`). |
| `disabled` | `bool` | `false` | — |
| `label` | `Option<String>` | `None` | Panel aria-label (Vue: `label`, defaulting to the localized "Filters"). |
| `add_menu_open` | `bool` | `false` | The add-condition chooser's visibility (Vue: the local `addMenuOpen`). |
| `add_highlight` | `i32` | `-1` | The chooser's highlighted row (Vue: the local `addHighlight`). |
| `open_row` | `Option<u32>` | `None` | The row whose popup control is open (Vue: each row control's local `open`; the mirror carries one index — see the header delta). |
| `on_value_change` | `Option<EventHandler<FilterState>>` | `None` | Fires with the next state (Vue: `update:modelValue`). |
| `on_add_menu_change` | `Option<EventHandler<AddMenuState>>` | `None` | Fires with the next chooser state (Vue: the `addMenuOpen` / `addHighlight` ref writes). |
| `on_open_row_change` | `Option<EventHandler<Option<u32>>>` | `None` | Fires with the row whose popup should open (`None` = close them all). |

<!-- api:end -->

## Доступность

- Корень панели назван `label` (`aria-label`) — "Ledger filters" — и несёт маркеры `data-active` / `data-empty`, которые читает таблица стилей; ни один из них не объявляется.
- Столбец оператора каждой строки — это `role="group"` с именем "`<подпись поля> — <подпись панели>`", поэтому глифы операторов читаются вместе со своим полем. Каждый оператор — настоящая кнопка с `aria-pressed` у выбранного, `aria-label` и совпадающим `title`; подпись — это настоящая операция ("contains", "at least"), а не имя глифа.
- `[D]` На стороне Rust точная пара поля `select` рисуется и называется как **equals / not equals** (= / ≠), тогда как Vue подставляет глифы и слова нечёткой пары (≈ "fuzzy match"). Именно форма tairitsu согласуется с `condition_matches`; считай формулировку Vue отклонением, а не эталоном.
- Глагол удаления — кнопка с `aria-label` / `title` "Remove condition"; добавь имя поля в контекст строки, если рендеришь несколько условий на одном поле ("Remove condition: Name, contains banana") — подпись по умолчанию не различает соседей.
- Глагол роста — это `aria-haspopup="menu"` с живым `aria-expanded` и `data-state`; его выборщик — `role="menu"` из кнопок `role="menuitem"` с именем "Choose a field to add". Фокус остаётся на триггере, а стрелки двигают подсветку — это образец перемещающегося фокуса, который хост обязан повторить, если рендерит собственный выборщик.
- У закреплённых строк нет глагола удаления, поэтому пользователь не может убрать это поле; единственный глагол — элемент управления значением строки. Скажи об этом в подписи или подсказке, если состояние неочевидно.
- Строки с необъявленным ключом инертны: их кнопки-операторы и элементы управления `disabled`, потому что против нечего объявленного редактировать. Удаляемыми они остаются.

## Связанные компоненты

- [FilterBar](./filter-bar.md) — полоса, которая держит эту панель в inline-виде или в своём поповере.
- [FilterTrigger](./filter-trigger.md) — кнопка в заголовке, которая держит её как диалог.
- [FilterChip](./filter-chip.md) — альтернатива для фасета, для одного известного набора опций.
- [SearchTrigger](./search-trigger.md) — ключевой двойник, который стоит рядом с кнопкой фильтра.
