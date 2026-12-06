---
title: Руководство по шагам
icon: book-open
component:
  layer: layer3
  group: onboarding-system
  order: 340
  vue: HStepGuide
  rust: StepGuide
---

# StepGuide Руководство по шагам

`HStepGuide` — иллюстрированный список шагов с крупной графикой, поверхность «что мне физически делать сейчас?» для потоков, связанных с железом. Каждый шаг — скруглённая карточка: собственная графика крупно на лице карточки, короткий заголовок в повелительном наклонении и однострочное описание под ним, с порядковым номером, прижатым к внешнему углу карточки. Передайте id шага в `doneIds`, и его порядковый номер заменится галочкой, а карточка получит край успеха, — так руководство служит и чек-листом, пока поток продвигается.

- Обращайтесь к нему, когда шагу нужна *картинка*: вставить кабель, удержать кнопку, показать на порт. Для потока без графики меньшие поверхности — `HkSteps` и `HkStepper`.
- Ориентация следует **доступной ширине**, а не вьюпорту: руководство — собственный корень контейнерных запросов, поэтому широкий хост выкладывает карточки рядом с шевроном между соседними шагами и складывает их в столбец, только когда ширина кончается. `layout="grid"` вместо этого укладывает их в auto-fill сетку.
- Задокументированные шаги — данные, а не мастер: ничто не продвигается само и ничто не ловит фокус.

## Импорт

```tsx
import { HStepGuide, type StepGuideItem } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // StepGuide, StepGuideItem, StepGuideLayout
use hikari_components::prelude::*; // StepGuideProps, rsx!, VNode
```
Rust-форма — обычная функция, `StepGuide(StepGuideProps { … })`. Заметьте написание на стороне Vue: barrel экспортирует этот компонент как **`HStepGuide`**, а не `HkStepGuide` — `import { HkStepGuide }` сегодня даёт `TS2724`, тогда как файл за ним — `HStepGuide.tsx`. Обе стороны рендерят **ничего вовсе** для пустого списка `items` — Vue возвращает `null`, зеркало возвращает пустой vnode, — поэтому неготовое руководство не оставляет пробела на странице. Внутри `rsx!` любое свойство можно опустить, и оно примет значение по умолчанию так же, как у Vue.

## Шаги, графика и порядковый номер

Шаг — это `{ id, title, description?, icon?, image?, alt? }`. `id` — стабильный ключ; `title` — повелительная строка; `description` необязателен, и **пустая строка не рендерит строки вовсе** с обеих сторон (истинность JS, зеркалированная намеренно). `icon` побеждает `image`, когда даны оба.

Дорожка графики намеренно снисходительна: `icon` — компонент (глиф lucide или ваш собственный SVG-компонент), `image` — URL битмапа или скриншота, а без обоих блок графики `aria-hidden`. Руководство из шагов с простым текстом законно — оно просто читается как нумерованный список карточек.

```hikari tsx
import { HStepGuide, type StepGuideItem } from "@celestia-island/hikari";

const items: StepGuideItem[] = [
  { id: "cable", title: "Unplug the board", description: "Leave the SD card in place." },
  { id: "button", title: "Hold the button", description: "Keep it pressed while you reconnect the cable." },
  { id: "write", title: "Write the image", description: "Release once the progress bar starts." },
];

export default () => (
  <div style={{ width: "760px" }}>
    <HStepGuide items={items} title="Flashing a board" />
  </div>
);
```

```hikari rust
let items = vec![
    StepGuideItem {
        id: "cable".to_string(),
        title: "Unplug the board".to_string(),
        description: Some("Leave the SD card in place.".to_string()),
        ..Default::default()
    },
    StepGuideItem {
        id: "button".to_string(),
        title: "Hold the button".to_string(),
        description: Some("Keep it pressed while you reconnect the cable.".to_string()),
        ..Default::default()
    },
    StepGuideItem {
        id: "write".to_string(),
        title: "Write the image".to_string(),
        description: Some("Release once the progress bar starts.".to_string()),
        ..Default::default()
    },
];
rsx! {
    div { style: "width:760px",
        StepGuide { items, title: Some("Flashing a board".to_string()) }
    }
}
```
**[D]** `title` в Rust — `Option<String>`, и зеркало тоже отказывается от пустого заголовка, поэтому `title: Some("")` и `None` рисуют одно и то же — верная защита `props.title &&` из Vue. `alt` следует тому же правилу: `None` откатывается к заголовку шага, а `Some("")` остаётся пустым alt.

## Завершение и чтение как чек-лист

`doneIds` — список id, а не флаг на шаг: шаг сделан, когда его id в нём, а глиф-галочка — побайтово идентичный `<svg>` с обеих сторон. Завершённая карточка сохраняет `description` и графику — меняется только порядковый номер, а таблица стилей добавляет край успеха, — поэтому законченный поток всё равно читается как запись того, что было сделано.

Счётчика прогресса и состояния «текущий шаг» нет: руководство — презентация списка плюс набор завершённых id. Поток, которому нужна стилизация «вы здесь», делает это в хосте, давая описанию текущего шага другой текст или пуская в дело `title` руководства.

```hikari tsx
import { HStepGuide, type StepGuideItem } from "@celestia-island/hikari";
import { ref } from "vue";

const items: StepGuideItem[] = [
  { id: "pick", title: "Pick a board", description: "Choose the device you want to flash." },
  { id: "write", title: "Write the image", description: "Hold the button while plugging the cable in." },
  { id: "verify", title: "Verify" },
];

const done = ref<string[]>(["pick"]);

export default () => (
  <div style={{ display: "grid", gap: "12px", width: "560px" }}>
    <HStepGuide items={items} doneIds={done.value} title="Install" />
    <button
      type="button"
      onClick={() => {
        const pending = items.filter((item) => !(done.value ?? []).includes(item.id));
        const next = pending[0];
        done.value = next ? [...(done.value ?? []), next.id] : [];
      }}
    >
      Mark next step done
    </button>
  </div>
);
```

```hikari rust
let items = vec![
    StepGuideItem {
        id: "pick".to_string(),
        title: "Pick a board".to_string(),
        description: Some("Choose the device you want to flash.".to_string()),
        ..Default::default()
    },
    StepGuideItem {
        id: "write".to_string(),
        title: "Write the image".to_string(),
        description: Some("Hold the button while plugging the cable in.".to_string()),
        ..Default::default()
    },
    StepGuideItem {
        id: "verify".to_string(),
        title: "Verify".to_string(),
        description: None,
        ..Default::default()
    },
];
rsx! {
    div { style: "width:560px",
        StepGuide {
            items,
            done_ids: vec!["pick".to_string()],
            title: Some("Install".to_string()),
        }
    }
}
```
## Вёрстка и что зеркало оставляет хосту

`layout` — `list` (по умолчанию: карточки, реагирующие на ширину, с шевроном между соседними шагами) или `grid` (auto-fill сетка, для справочного листа, а не последовательности). Выбор записывается как `data-layout`, и всё визуальное о нём — CSS, поэтому обе формы несут тот же атрибут, а остальное делают таблицы стилей.

Единственное структурное различие — слот графики. Vue вызывает `h(item.icon, { class: "hk-step-guide-art-svg" })`, поэтому любой компонент, переданный как `icon`, получает класс размеров таблицы стилей в 68% даром. Rust принимает **предсобранный vnode** в `item.icon: Option<Element>`, а vnode нельзя дать внедрённый класс — Rust-хост, которому нужен этот размер, строит свой глиф с классом сам (`Icon` или хост inner-html — задуманные формы). Крючок `.hk-step-guide-art-svg` остаётся чистым CSS; зеркало не добавляет обёртки, которой нет во Vue.

```hikari tsx
import { HStepGuide, type StepGuideItem } from "@celestia-island/hikari";
import { Cable, HardDriveDownload, ShieldCheck } from "lucide-vue-next";

const items: StepGuideItem[] = [
  { id: "connect", title: "Connect", description: "USB-C into the debug port.", icon: Cable },
  { id: "flash", title: "Flash", description: "Pick the image and press write.", icon: HardDriveDownload },
  { id: "check", title: "Check", description: "Boot once before you close the case.", icon: ShieldCheck },
];

export default () => (
  <div style={{ display: "grid", gap: "24px", width: "720px" }}>
    <HStepGuide items={items} layout="list" title="List layout" />
    <HStepGuide items={items} layout="grid" title="Grid layout" />
  </div>
);
```

```hikari rust
let items = vec![
    StepGuideItem {
        id: "connect".to_string(),
        title: "Connect".to_string(),
        description: Some("USB-C into the debug port.".to_string()),
        ..Default::default()
    },
    StepGuideItem {
        id: "flash".to_string(),
        title: "Flash".to_string(),
        description: Some("Pick the image and press write.".to_string()),
        ..Default::default()
    },
    StepGuideItem {
        id: "check".to_string(),
        title: "Check".to_string(),
        description: Some("Boot once before you close the case.".to_string()),
        ..Default::default()
    },
];
rsx! {
    div { style: "display:grid;gap:24px;width:720px",
        StepGuide { items: items.clone(), layout: StepGuideLayout::List, title: Some("List layout".to_string()) }
        StepGuide { items, layout: StepGuideLayout::Grid, title: Some("Grid layout".to_string()) }
    }
}
```
Карточка Rust намеренно не поставляет глифов: в наборе `MdiIcon` нет записи загрузки или кабеля, а выдуманная была бы другой картинкой, чем трио lucide выше. Различие `data-layout` полностью видно и без графики — список переносится с шевронами, сетка заполняет ряды.

<!-- api:start -->
## API

### Vue

**Свойства**

| Имя | Тип | По умолчанию | Обязательный |
| --- | --- | --- | --- |
| `items` | `Array as PropType<StepGuideItem[]>` | — | ✓ |
| `doneIds` | `Array as PropType<string[]>` | `() => []` | — |
| `layout` | <code>String as PropType&lt;"list" &#124; "grid"&gt;</code> | `"list"` | — |
| `title` | `String` | `undefined` | — |

### Rust

**Свойства** — `StepGuide`

| Свойство | Тип | По умолчанию | Описание |
| --- | --- | --- | --- |
| `items` | `Vec<StepGuideItem>` | `[]` | The steps in render order (Vue: `items`, required there; the Rust default renders NOTHING, exactly like Vue's empty-array `null`). |
| `done_ids` | `Vec<String>` | `[]` | Steps whose ids appear here render as completed (check, success edge) so the guide doubles as a checklist. |
| `layout` | `StepGuideLayout` | `StepGuideLayout::List` | Width-responsive flow cards (default) or an auto-fill card grid. |
| `title` | `Option<String>` | `None` | Section heading above the steps. |

<!-- api:end -->
## Доступность

- Шаги — настоящий `<ol>`, поэтому скринридер объявляет «3 items» и позицию каждой карточки. Порядковый номер визуален в том смысле, что повторяет позицию списка; галочка `data-done` заменяет его `aria-hidden`-глифом, поэтому завершённый шаг **не** объявляется завершённым одной разметкой.
- Глиф-галочка `aria-hidden="true"` с обеих сторон. Если «готово» должно передаваться, скажите это в собственном тексте шага или соседним словом состояния.
- Блок графики — `aria-hidden="true"` только когда у шага нет графики вовсе; `<img>` несёт `alt` (`alt ?? title` по умолчанию), а компонент-значок рендерится как есть, поэтому он должен быть декоративным или называть себя сам.
- Заголовок `title` — `h4`, что предполагает, что руководство сидит внутри страницы, у которой уже есть `h1`–`h3` выше. Руководству в начале страницы нужен собственный заголовок перед ним.
- Ничто в руководстве не интерактивно и ничто не берёт фокус, поэтому аффорданс «отметить сделанным» — кнопка хоста (см. второй раздел), а не карточки.

## Связанные компоненты

- [UserGuide (legacy)](./user-guide.md) — более старый оверлей управляемого тура в крейте Rust; другой компонент с другой задачей, сохранённый для миграции страниц.
