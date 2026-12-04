---
title: SearchTrigger Триггер поиска
icon: search-check
component:
  layer: layer2
  group: tables-lists
  order: 140
  vue: HkSearchTrigger
  rust: SearchTrigger
---

# SearchTrigger Триггер поиска

`HkSearchTrigger` — это **поисковое** средство в заголовке, точный близнец оформления [FilterTrigger](./filter-trigger.md): призрачная кнопка со значком на лестнице действий оформления (ghost/32 в ширину, ghost/28 в узком виде) с глифом Search, к которой привязана панель ключевого слова с одним полем, и она носит ту же зелёную точку в правом нижнем углу, пока активно ключевое слово. Поэтому «эта страница отфильтрована» и «эта страница просматривается поиском» читаются одинаково с первого взгляда, а две кнопки стоят в одной строке заголовка.

- Прибегай к нему, когда страница ищет по текстовому пространству имён (список состава, каталог) по одному ключевому слову. Для поля поиска, которое видно всегда, используй [SearchInput](./search-input.md) напрямую; для структурированных условий — [FilterTrigger](./filter-trigger.md) или [FilterPanel](./filter-panel.md).
- Что совпадает с ключевым словом — **дело хоста**: каждая страница отображает его на свои собственные столбцы. Этот компонент владеет одним триггером, одной панелью и одним ключевым словом.
- У ключевого слова очистка первого класса: пустой черновик фиксирует `""` немедленно, и очистка никогда не требует отдельного глагола.

## Импорт

```tsx
import { HkSearchTrigger } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // SearchTrigger
use hikari_components::prelude::*; // SearchTriggerProps, rsx!, VNode, EventHandler
```

Форма Rust — это `SearchTrigger(SearchTriggerProps { … })`. Она принимает ключевое слово (`model_value`) плюс `placeholder`, `label`, `debounce`, `min_length`, `placement`, `narrow` и три собственных управляемых свойства (`open`, `draft`) с их писателями. Внутри `rsx!` можно опустить всё: нет ключевого слова, нет заглушки, `debounce` 300, `min_length` 1, `bottom-end`.

## Модель фиксации: черновик, дребезг (debounce), минимальная длина

Панель держит **локальный черновик**, который фиксируется в `modelValue` на трёх границах: с дребезгом (debounce) во время набора (по умолчанию 300 мс; таймер живёт внутри `HkSearchInput`), немедленно по Enter и немедленно, когда черновик становится пустым. Последнее важно — очистка с дребезгом оставила бы активную точку висеть после того, как поле выглядит пустым. Непустой черновик короче `minLength` (с нижней границей 1) не фиксируется, поэтому правки в панели остаются свободными, пока они не станут фиксируемыми; пустой черновик проходит всегда, потому что очистка — глагол, а не запрос. Черновик, равный активному ключевому слову, — no-op.

Закрытие панели сбрасывает черновик (`commit(draft)`), поэтому нажатие клавиши внутри окна дребезга всё равно доходит до хоста — поповер разбирается, а этот разбор убивает таймер поля ввода.

```hikari tsx
import { HkSearchTrigger } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "360px" };
const keyword = ref("atlas");

export default () => (
  <div style={frame}>
    <HkSearchTrigger
      modelValue={keyword.value}
      label="Search"
      placeholder="Search records…"
      onUpdate:modelValue={(next: string) => { keyword.value = next; }}
    />
    <p>{keyword.value === "" ? "No keyword" : `Keyword: ${keyword.value}`}</p>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:360px",
        SearchTrigger {
            model_value: "atlas".to_string(),
            label: Some("Search".to_string()),
            placeholder: Some("Search records…".to_string()),
        }
    }
}
```

Обе карточки начинаются с активного ключевого слова ("atlas") и зажжённой точки. Открой триггер TSX и набирай: ключевое слово обновляется с дребезгом (debounce), Enter фиксирует сразу, а опустошение поля немедленно очищает точку. Карточка Rust — снимок закрытого триггера — панель и набор там никогда не выполняются.

## Одно состояние, две формы: что Vue держит в ref, а Rust принимает как свойства

Vue держит внутри компонента три вещи: `open`, `draft` и (через поповер) фокус. Форма Rust принимает `open` и `draft` как свойства и сообщает через `on_open_change`, `on_draft_change` и `on_value_change`; **взвод на границе открытия** (`draft := model_value`, когда панель открывается) и **захват фокуса** полем ввода — работа хоста, потому что у зеркала нет ни наблюдателя, ни дескрипторов элементов. Шлюз фиксации экспортирован как чистый `search_trigger_commit_value(value, min_length, model_value, disabled)`, и каждый писатель — событие поиска поля ввода, немедленная очистка, сброс Apply — идёт через него.

**Дребезг (debounce) в Rust тоже принадлежит хосту**: зеркальный `SearchInput` документирует, что на этом рантайме никакой таймер, привязанный к рендеру, не переживает перерисовку, поэтому `debounce` там принимается и инертен, а `onsearch` срабатывает только по Enter. Хост Rust, которому нужно окно в 300 мс, планирует его сам и вызывает шлюз фиксации, когда оно истекает.

Рамка `narrow` добавляет единственную кнопку подтверждения ("Apply"), которая **сбрасывает черновик, а затем закрывается** — тот же порядок, что использует обработчик закрытия Vue.

```hikari tsx
import { HkSearchTrigger } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "360px" };

export default () => (
  <div style={frame}>
    <HkSearchTrigger modelValue="" label="Search" onUpdate:modelValue={() => {}} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:360px",
        div { style: "display:flex;gap:48px;align-items:flex-start",
            SearchTrigger {
                label: Some("Search".to_string()),
                open: true,
                draft: "atlas".to_string(),
                placement: PopoverPlacement::TopEnd,
            }
            SearchTrigger {
                label: Some("Search".to_string()),
                open: true,
                draft: "atlas".to_string(),
                narrow: true,
                placement: PopoverPlacement::TopEnd,
            }
        }
    }
}
```

Два триггера Rust — это панель, открытая на каждом габарите: широкий с голым полем ввода, узкий с подвалом Apply, — и оба стоят над своими привязками, чтобы панель оставалась внутри рамки. Форма Rust открывает панель только через `open: true`; снимок не может щёлкнуть.

## Два состояния чтения

У триггера ровно два лица, которые читателю нужно различать: нет ключевого слова и ключевое слово зафиксировано. Ничто о *содержимом* ключевого слова не показывается в оформлении — точка — единственный сигнал, поэтому важны именно состояния, и снимок может нарисовать оба.

```hikari tsx
import { HkSearchTrigger } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "360px" };

export default () => (
  <div style={frame}>
    <HkSearchTrigger modelValue="" label="Search" onUpdate:modelValue={() => {}} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:360px",
        div { style: "display:grid;gap:16px",
            SearchTrigger {
                label: Some("Search".to_string()),
            }
            SearchTrigger {
                model_value: "atlas".to_string(),
                label: Some("Search".to_string()),
            }
        }
    }
}
```

Одна карточка не может показать фиксацию ключевого слова без того, чтобы кто-то его набрал, поэтому колонка Rust несёт оба состояния рядом: голый триггер и триггер с зафиксированным "atlas" и зажжённой точкой. Карточка TSX показывает голый; открой её, набирай и нажми Enter, чтобы дойти до того же второго кадра.

## Отключённое состояние, размещение и другое средство страницы

`disabled` отключает триггер и поле ввода и отключает путь фиксации (шлюз Rust возвращает `None` для отключённого компонента, поэтому даже очистка не может сработать). `placement` по умолчанию `bottom-end` на обеих сторонах. Слой Rust — встроенная геометрия относительно `position: relative` триггера: без измерений, без авто-переворота, без ограничения вьюпорта и **без закрытия по щелчку снаружи** — его закрывает хост, и когда он это делает, он должен сначала выполнить `search_trigger_commit_value(draft, …)`, чтобы получить тот же сброс последнего нажатия клавиши, который выполняет разбор в Vue. На узком габарите хост также должен решить, что происходит с представлением мобильного нижнего листа, которое Vue получает из своего рантайма поповеров.

```hikari tsx
import { HkSearchTrigger } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "360px" };

export default () => (
  <div style={frame}>
    <HkSearchTrigger modelValue="" label="Search" disabled onUpdate:modelValue={() => {}} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:360px",
        SearchTrigger {
            model_value: "atlas".to_string(),
            label: Some("Search".to_string()),
            disabled: true,
        }
    }
}
```

Карточка Rust — отключённый триггер с активным ключевым словом — точка всё равно горит, потому что страница всё ещё просматривается поиском; нажатие на него больше не может ни открыть, ни зафиксировать. Карточка TSX отключена без ключевого слова.

<!-- api:start -->
## API

### Vue

**Свойства**

| Имя | Тип | По умолчанию | Обязательный |
| --- | --- | --- | --- |
| `modelValue` | `String` | `""` | — |
| `placeholder` | `String` | `undefined` | — |
| `disabled` | `Boolean` | `false` | — |
| `label` | `String` | `undefined` | — |
| `debounce` | `Number` | `300` | — |
| `minLength` | `Number` | `1` | — |
| `placement` | `String as PropType<PopupPlacement>` | `"bottom-end"` | — |

**События**

| Событие | Полезная нагрузка |
| --- | --- |
| `update:modelValue` | `string` |

### Rust

**Свойства** — `SearchTrigger`

| Свойство | Тип | По умолчанию | Описание |
| --- | --- | --- | --- |
| `model_value` | `String` | `""` | The ACTIVE keyword ("" = none). |
| `placeholder` | `Option<String>` | `None` | Input placeholder; `None` falls back to the search input's own localized "Search…" (Vue: `placeholder`). |
| `disabled` | `bool` | `false` | — |
| `label` | `Option<String>` | `None` | Accessible name / panel title; defaults to the localized "Search" — the same word the icon says (Vue: `label`). |
| `debounce` | `f64` | `300.0` | Commit debounce while typing, in ms (Vue default 300; ACCEPTED AND INERT — the host owns the window, see the header deltas). |
| `min_length` | `u32` | `1` | Drafts shorter than this do not commit (Vue default 1). |
| `placement` | `PopoverPlacement` | `PopoverPlacement::BottomEnd` | Layer placement against the trigger (Vue default `"bottom-end"`). |
| `narrow` | `bool` | `false` | Vue's `useBreakpoint().isMobile` stand-in: the host passes `platform::inner_width() < 768`. |
| `open` | `bool` | `false` | Panel visibility. |
| `draft` | `String` | `""` | The LOCAL draft inside the panel (seeded from `model_value` on the opening edge — the host's write). |
| `on_open_change` | `Option<EventHandler<bool>>` | `None` | Fires with the desired open state (Vue: the local `open` writes). |
| `on_value_change` | `Option<EventHandler<String>>` | `None` | Fires with the next ACTIVE keyword (Vue: `update:modelValue`). |
| `on_draft_change` | `Option<EventHandler<String>>` | `None` | Fires with the panel draft's new text (the Rust-side writer for Vue's local `draft` ref). |

<!-- api:end -->

## Доступность

- Триггер — настоящая кнопка, названная `label` ("Search"), с `aria-haspopup="dialog"` и живым `aria-expanded`. Имя по умолчанию — то же слово, которое означает значок, в этом и суть: значок и доступное имя согласуются.
- Активная точка — декоративный элемент с `aria-hidden`. Если присутствие ключевого слова важно для пользователя скринридера, скажи это в другом месте — в строке количества результатов или в подписанном элементе «очистить поиск» на странице.
- Поле ввода внутри панели названо собственным контрактом `SearchInput`: локализованная заглушка "Search…" и кнопка очистки со своим `aria-label` ("Clear search" по умолчанию; `clearAriaLabel` / `clear_aria_label` переопределяет его). Заглушка — не имя, поэтому когда панель — единственное поле поиска на странице, назови его — видимой подписью или `aria-label` на поле через собственную обёртку хоста.
- О фиксации по Enter этот компонент нигде не объявляет — список результатов поиска должен нести вежливый live-регион ("12 results for atlas"), чтобы пользователь клавиатуры узнавал, что произошло, не покидая поле.
- Очистка по замыслу немедленна; пользователь, который удалил последний символ, получает неотфильтрованную страницу назад без шага подтверждения. Скажи это в пустом состоянии страницы, а не добавляй диалог подтверждения.
- У слоя Rust нет управления фокусом: хост фокусирует поле ввода, когда `open` становится true, и возвращает фокус триггеру, когда оно закрывается.

## Связанные компоненты

- [FilterTrigger](./filter-trigger.md) — близнец средства: тот же шаг оформления, та же точка, строки условий вместо ключевого слова.
- [FilterBar](./filter-bar.md) — стандартная полоса фильтров, когда страница несёт обе поверхности.
- [FilterChip](./filter-chip.md) — чип фасета, для фильтрации по одному известному набору опций.
- [SearchInput](./search-input.md) — голое поле, когда поле поиска должно быть видно всегда.
