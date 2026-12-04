---
title: FilterTrigger Триггер фильтра
icon: funnel
component:
  layer: layer2
  group: tables-lists
  order: 130
  vue: HkFilterTrigger
  rust: FilterTrigger
---

# FilterTrigger Триггер фильтра

`HkFilterTrigger` — это аффорданс фильтра в заголовке: ghost-кнопка со значком на лестнице действий оформления (ghost/32 на широких экранах, ghost/28 на узких), которая привязывает [FilterPanel](./filter-panel.md) в поповере на десктопе и в нижнем листе на мобильном, и носит зелёную точку в правом нижнем углу, пока любое условие несёт значение. Это свёрнутый родственник [FilterBar](./filter-bar.md): та же панель, то же состояние, но страница показывает лишь помеченную кнопку, пока кто-нибудь не попросит.

- Прибегай к нему, когда фильтры не должны занимать полосу страницы — строку действий заголовка, рядом с аффордансом поиска. Прибегай к [FilterBar](./filter-bar.md), когда поля — главное взаимодействие страницы.
- Его двойник — [SearchTrigger](./search-trigger.md): та же ступень оформления, та же точка в углу, то же взаимодействие с одной панелью, отличие в одном глифе. Страница обычно несёт оба, бок о бок в строке действий заголовка, причём фильтр идёт перед поиском.
- Семантика применения намеренная: **на десктопе кнопки подтверждения нет** (правки применяются сразу, а панель закрывается кликом снаружи); **на мобильном есть ровно одна кнопка подтверждения**, которая закрывает лист. Отмены нет, а очистить условие означает снова открыть панель и опустошить его значение.

## Импорт

```tsx
import { HkFilterTrigger } from "@celestia-island/hikari";
import type { HkFilterCondition, HkFilterFieldDef } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // FilterTrigger, FilterFieldDef, FilterFieldKind, FilterCondition, FilterOperator, AddMenuState
use hikari_components::prelude::*; // FilterTriggerProps, rsx!, VNode, EventHandler
```

Форма Rust — `FilterTrigger(FilterTriggerProps { … })`. Он принимает свойства панели (`fields`, `model_value`, `disabled`, `label`) плюс свои (`placement`, `narrow`, `open`) и пробрасывает три пары управляемого состояния панели напрямую (`add_menu_open` / `add_highlight` / `open_row` и их обработчики). Внутри `rsx!` любое свойство можно опустить, кроме двух входов панели, которые по умолчанию пусты.

## Активная точка, лестница оформления и панель

Точка горит ровно тогда, когда хотя бы одно условие несёт непустое значение — включая условие на поле, которое страница больше не объявляет, поэтому устаревшее состояние всё равно читается как «эта страница отфильтрована». Это метка, а не глагол: она живёт в точечной форме углового бейджа (тон `success`, правый нижний угол, смещение 1px), помечена `aria-hidden` и ничего не перехватывает.

Ступень кнопки — общая лестница оформления (`ghost/32` в ширину, `ghost/28` в узость — та же ступень, что у кнопок поиска и настроек), поэтому кластер заголовка читается как одна строка. Именно эту ступень, и ничего больше, меняет свойство `narrow` на своей стороне: зеркало тратит `narrow` на ступень оформления **и** на мобильный подвал подтверждения, который Vue выводит из `useBreakpoint()`.

```hikari tsx
import { HkFilterTrigger } from "@celestia-island/hikari";
import type { HkFilterCondition, HkFilterFieldDef } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "360px" };
const fields: HkFilterFieldDef[] = [
  { key: "name", label: "Name", kind: "text" },
  { key: "amount", label: "Amount", kind: "number" },
];
const state = ref<HkFilterCondition[]>([{ key: "name", op: "approx", value: "atlas" }]);

export default () => (
  <div style={frame}>
    <HkFilterTrigger
      fields={fields}
      label="Filters"
      modelValue={state.value}
      onUpdate:modelValue={(next: HkFilterCondition[]) => { state.value = next; }}
    />
    <p>{`${state.value.filter((c) => c.value !== "").length} filter(s) active`}</p>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:360px",
        FilterTrigger {
            label: Some("Filters".to_string()),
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
            ],
            model_value: vec![FilterCondition {
                key: "name".to_string(),
                op: FilterOperator::Approx,
                value: "atlas".to_string(),
            }],
        }
    }
}
```

Обе карточки показывают закрытый триггер с горящей точкой. Карточка TSX открывает настоящий поповер по клику; карточка Rust рендерит только то, что говорит её свойство `open` — поповер/панель здесь состояние, а не взаимодействие.

## Один управляемый `open`, два обличья

Vue держит `open` в локальном ref и передаёт тот же логический флаг своему поповеру. Форма Rust принимает `open` как свойство и испускает `on_open_change`, поэтому хост связывает один логический флаг и с триггером, и со слоем; собственное управляемое состояние панели едет рядом нетронутым (`on_value_change` — это запись состояния, и она срабатывает сразу, ровно как на десктопе).

Открытая рамка различается по форм-фактору: на узком обличье слой несёт подвал с единственной primary-кнопкой «Apply», и Apply закрывает лист — правки уже применены. На широком обличье подвала нет вовсе.

```hikari tsx
import { HkFilterTrigger } from "@celestia-island/hikari";
import type { HkFilterFieldDef } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "360px" };
const fields: HkFilterFieldDef[] = [
  { key: "name", label: "Name", kind: "text" },
  { key: "amount", label: "Amount", kind: "number" },
];

export default () => (
  <div style={frame}>
    <HkFilterTrigger fields={fields} label="Filters" modelValue={[]} onUpdate:modelValue={() => {}} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:360px",
        div { style: "display:flex;gap:48px;align-items:flex-start",
            FilterTrigger {
                label: Some("Filters".to_string()),
                fields: vec![
                    FilterFieldDef {
                        key: "name".to_string(),
                        label: "Name".to_string(),
                        kind: FilterFieldKind::Text,
                        ..Default::default()
                    },
                ],
                model_value: Vec::new(),
                open: true,
            }
            FilterTrigger {
                label: Some("Filters".to_string()),
                fields: vec![
                    FilterFieldDef {
                        key: "name".to_string(),
                        label: "Name".to_string(),
                        kind: FilterFieldKind::Text,
                        ..Default::default()
                    },
                ],
                model_value: Vec::new(),
                open: true,
                narrow: true,
                placement: PopoverPlacement::TopEnd,
            }
        }
    }
}
```

Два триггера Rust — это одна и та же панель, открытая на каждом обличье: левый широкий (без подвала), правый — `narrow` (кнопка ghost/28 плюс подвал Apply), и он размещён над своей привязкой, чтобы открытая панель оставалась внутри рамки. Карточка TSX стартует закрытой: нажми воронку, чтобы увидеть широкую открытую рамку. Только рантайм Vue знает, когда обличье становится узким, поэтому мобильный подвал появляется там без свойства — это единственная форма, которую карточку TSX нельзя заставить показать в десктопном превью.

`aboveChrome` — свойство только для Vue (хосты `isNative()` его пробрасывают): оно поднимает панель над полосой подписей окна. Слой Rust — это абсолютно позиционированный body, который `filter_popup_layer_style` ставит относительно собственного `position: relative` триггера, поэтому он не знает о полосе подписей и такого свойства не принимает.

## Отключённое состояние, позиционирование и что принадлежит хосту

`disabled` доходит до кнопки-триггера, кнопки Apply в подвале и каждого элемента управления внутри панели (которая сама `disabled`). Триггер сохраняет точку, если состояние всё ещё активно — отключённая кнопка фильтра на отфильтрованной странице всё равно должна говорить, что страница отфильтрована.

`placement` — это связь с привязкой (`bottom-end` по умолчанию с обеих сторон). Слой Rust — встроенная геометрия: без измерения, без автопереворота, без прижатия к вьюпорту и без закрытия по клику снаружи — хост владеет закрытием (клик снаружи, Escape, смена маршрута) и передаёт позиционирование `Top*`, когда триггер стоит в нижней полосе. Vue всё это получает от своего рантайма поповеров.

```hikari tsx
import { HkFilterTrigger } from "@celestia-island/hikari";
import type { HkFilterFieldDef } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "360px" };
const fields: HkFilterFieldDef[] = [{ key: "name", label: "Name", kind: "text" }];

export default () => (
  <div style={frame}>
    <HkFilterTrigger fields={fields} label="Filters" modelValue={[]} disabled onUpdate:modelValue={() => {}} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:360px",
        FilterTrigger {
            label: Some("Filters".to_string()),
            fields: vec![
                FilterFieldDef {
                    key: "name".to_string(),
                    label: "Name".to_string(),
                    kind: FilterFieldKind::Text,
                    ..Default::default()
                },
            ],
            model_value: vec![FilterCondition {
                key: "name".to_string(),
                op: FilterOperator::Approx,
                value: "atlas".to_string(),
            }],
            disabled: true,
        }
    }
}
```

Отключённый триггер: кнопка несёт `disabled`, панель внутри инертна, а активное состояние всё равно зажигает точку — карточка Rust показывает ровно это (отключено, точка горит). Карточка TSX отключена, когда ничего ещё не активно. Нажми на неё в карточке TSX — не откроется ничего; в этом и весь контракт отключённого состояния.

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
| `placement` | `String as PropType<PopupPlacement>` | `"bottom-end"` | — |
| `aboveChrome` | `Boolean` | `false` | — |

**События**

| Событие | Полезная нагрузка |
| --- | --- |
| `update:modelValue` | `HkFilterState` |

### Rust

**Свойства** — `FilterTrigger`

| Свойство | Тип | По умолчанию | Описание |
| --- | --- | --- | --- |
| `fields` | `Vec<FilterFieldDef>` | `[]` | The page's declared fields (Vue: `fields`, required). |
| `model_value` | `FilterState` | `Default::default()` | The condition state — the panel edits it live (Vue: `modelValue`). |
| `disabled` | `bool` | `false` | — |
| `label` | `Option<String>` | `None` | Accessible name / sheet title (Vue default: the localized "Filters"). |
| `placement` | `PopoverPlacement` | `PopoverPlacement::BottomEnd` | Layer placement against the trigger (Vue default `"bottom-end"`). |
| `narrow` | `bool` | `false` | Vue's `useBreakpoint().isMobile` stand-in: the host passes `platform::inner_width() < 768`. |
| `open` | `bool` | `false` | — |
| `add_menu_open` | `bool` | `false` | The panel's add-condition chooser (Vue: the panel's own `addMenuOpen`). |
| `add_highlight` | `i32` | `-1` | The chooser's highlighted row (Vue: the panel's `addHighlight`). |
| `open_row` | `Option<u32>` | `None` | The panel row whose popup control is open (see `FilterPanel`). |
| `on_open_change` | `Option<EventHandler<bool>>` | `None` | Fires with the desired open state (Vue: the local `open` writes). |
| `on_value_change` | `Option<EventHandler<FilterState>>` | `None` | Fires with the next condition state (Vue: `update:modelValue`). |
| `on_add_menu_change` | `Option<EventHandler<AddMenuState>>` | `None` | Fires with the next chooser state (the panel's pass-through). |
| `on_open_row_change` | `Option<EventHandler<Option<u32>>>` | `None` | Fires with the panel row whose popup should open (the pass-through). |

<!-- api:end -->

## Доступность

- Триггер — настоящая кнопка, подписанная `label` ("Filters"), с `aria-haspopup="dialog"` и живым `aria-expanded`. Передавай имя, которое говорит, что именно фильтруется, когда на странице больше одной поверхности фильтрации.
- Активная точка — оформление с `aria-hidden`. Ничто в дереве доступности не говорит «фильтры активны», если твоя страница не скажет этого в другом месте — подсказка о числе активных в подписи триггера или собственной строке списка «showing N of M».
- Строка действий заголовка держит фиксированный порядок — действие создания, затем кнопка фильтра, затем аффорданс поиска — поэтому две точки входа никогда не меняются местами между страницами. Этот порядок принадлежит оформлению страницы, а не этому компоненту.
- На десктопе панель закрывается кликом снаружи и применяет правки сразу; кнопки подтверждения, которую нужно было бы объявлять, нет. На мобильном единственная кнопка Apply — это закрывающий глагол. Не добавляй кнопку отмены — её отсутствие и есть дизайн.
- Сама панель — это [FilterPanel](./filter-panel.md) и несёт контракт доступности той страницы (подписанные группы операторов, нажатые состояния, образец меню в выборщике).
- У слоя Rust нет управления фокусом: хост обязан перевести фокус в панель при открытии и вернуть его триггеру при закрытии, а также закрывать по Escape.

## Связанные компоненты

- [SearchTrigger](./search-trigger.md) — двойник-аффорданс: та же ступень оформления, та же точка, но панель ключевого слова вместо условий.
- [FilterPanel](./filter-panel.md) — строки условий, которые показывает этот триггер.
- [FilterBar](./filter-bar.md) — всегда видимая полоса, когда фильтры заслуживают собственной строки.
- [FilterChip](./filter-chip.md) — чип-триггер одного фасета, для полосы фасетов рядом с действиями заголовка.
