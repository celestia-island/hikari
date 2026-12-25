---
title: Вкладки
icon: panel-top
component:
  layer: layer2
  group: menus-tabs
  order: 10
  vue: HkTabs
  rust: SegmentedTabs
---

# Tabs Вкладки

`HkTabs` — единственная пилюльная полоса библиотеки, и она работает в двух режимах. `variant="pill"` (по умолчанию) — полоса вкладок: семантика `tablist` / `tab` / `aria-selected`, необязательная панель под полосой, скользящий индикатор и полноценная навигация стрелками в полосе одиночного выбора. `variant="segmented"` — та же обвязка, использованная как выборщик взаимоисключающих вариантов — `radiogroup` / `radio` / `aria-checked`, без панелей и с дополнением `block`, позволяющим полосе заполнить свою строку.

- Прибегай к `pill`, когда варианты — равноправные части одной области содержимого и на экране ровно одна область; прибегай к `segmented`, когда выбор — значение формы (фильтр, единица, плотность) и ниже него ничего не раскрывается.
- Форма Rust, `SegmentedTabs`, зеркалирует **только сегментированный вариант** — это подмножество рендеринга, а не вторая реализация пилюльной полосы. Отличие — тема второго раздела ниже.
- Устаревший Rust `Tabs` делит имя с этой страницей и является совсем другим компонентом: см. [Tabs (Rust)](./tabs-rust.md). Полоса, складывающаяся в одну строку на узких экранах, — [AdaptiveTabs](./adaptive-tabs.md).

## Импорт

```tsx
import { HkTabs, type TabItem, type TabsEndAction, type TabsTriggerAction } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // SegmentedTabs, SegmentedTabOption
use hikari_components::prelude::*; // SegmentedTabsProps, rsx!, VNode
```

Форма Rust — обычная функция, `SegmentedTabs(SegmentedTabsProps { … })`; массив `tabs` из Vue там — `items` (это `Vec<SegmentedTabOption>` из `key` / `label` / `attrs` / `disabled`), а `modelValue` — `active_key`. Внутри `rsx!` любое свойство можно опустить: `active_key` по умолчанию `""` (что не совпадает ни с одним вариантом), а `aria_label` / `class` — пустая строка.

## Варианты, выбор и два режима

Вариант — это `{ key, label }` плюс необязательная декорация: `icon` (vnode перед подписью), `badge` (счётчик, описанный ниже), `disabled`, `span` (только для блочных полос), `actions` (кнопки, раскрываемые по наведению и прикреплённые к варианту) и `contextMenu` (привязка на правый клик / долгое нажатие).

Ключи должны быть уникальны и не должны быть `$indicator` или `$merged`. `HkTabs` сохраняет первое вхождение дублирующегося ключа и отбрасывает остальные, что держит каждую особенность, выведенную из индекса, — индикатор, клавиатурный обход, слитые серии — согласованной с одним списком вариантов.

Выбор управляется `modelValue`: нажатие испускает `update:modelValue` с нажатым ключом, и компонент никогда не меняет выбор сам, поэтому хост записывает значение назад. Повторное нажатие на уже активный вариант ничего не испускает (если только этот вариант не несёт `actions` — см. «Прикреплённые действия»). `variant="pill"` рендерит панели, `variant="segmented"` — никогда, что бы ни говорило `renderPanels`.

```hikari tsx
import { HkTabs } from "@celestia-island/hikari";
import { Layers, Code2 } from "lucide-vue-next";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "24px", width: "420px" };
const mode = ref("pill");
const picking = ref("comfortable");
const views = [
  { key: "preview", label: "Preview", icon: <Layers size={16} /> },
  { key: "source", label: "Source", icon: <Code2 size={16} /> },
];
const densities = [
  { key: "compact", label: "Compact" },
  { key: "comfortable", label: "Comfortable" },
  { key: "spacious", label: "Spacious" },
];

export default () => {
  return (
    <div style={frame}>
      <HkTabs
        tabs={views}
        modelValue={mode.value}
        onUpdate:modelValue={(value: string) => { mode.value = value; }}
      >
        {{
          preview: () => <p>The preview panel.</p>,
          source: () => <pre>The source panel.</pre>,
        }}
      </HkTabs>
      <HkTabs
        variant="segmented"
        block
        ariaLabel="Row density"
        tabs={densities}
        modelValue={picking.value}
        onUpdate:modelValue={(value: string) => { picking.value = value; }}
      />
    </div>
  );
};
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:24px;width:420px",
        SegmentedTabs {
            items: vec![
                SegmentedTabOption { key: "preview".to_string(), label: "Preview".to_string(), ..Default::default() },
                SegmentedTabOption { key: "source".to_string(), label: "Source".to_string(), ..Default::default() },
            ],
            active_key: "preview".to_string(),
        }
        SegmentedTabs {
            items: vec![
                SegmentedTabOption { key: "compact".to_string(), label: "Compact".to_string(), ..Default::default() },
                SegmentedTabOption { key: "comfortable".to_string(), label: "Comfortable".to_string(), ..Default::default() },
                SegmentedTabOption { key: "spacious".to_string(), label: "Spacious".to_string(), ..Default::default() },
            ],
            active_key: "comfortable".to_string(),
            aria_label: "Row density".to_string(),
        }
    }
}
```

Две формы выше **не** являются двумя рендерингами одного и того же. Сторона Vue рисует область панелей (`renderPanels` включён по умолчанию), а сторона Rust рисует только полосу, поэтому Rust-предпросмотр первой карточки показывает полосу сегментов там, где предпросмотр TSX показывает полосу плюс её панель.

## Подмножество Rust и что оно оставляет хосту

`SegmentedTabs` испускает ровно тот DOM, который `HkTabs` рендерит в сегментированном режиме **до своего прохода измерения**: корень `.hk-tabs[data-variant="segmented"]` (плюс литеральный `data-tauri-drag-region="false"`, который ставит рендер Vue), дорожку `.hk-tabs-list[role="radiogroup"]`, её узел скользящего индикатора (без `data-ready`, поэтому таблица стилей держит его прозрачным, пока рантайм его не измерит) и триггеры `role="radio"`, несущие `aria-checked`, `data-active`, `data-key` и кочующий tabindex.

Чего оно **не** несёт, намеренно:

- **Никакого пилюльного варианта.** Нет формы Rust для семантики `tablist` / `tabpanel`, для `renderPanels`, для слотов панелей или для ячейки `mergeKeys` / `#merged`. Rust-страница, которой нужна полоса вкладок с панелями, строит раскрытие сама или использует компонент Vue.
- **Никаких элементов управления уровня полосы.** `disabled` (флаг всей полосы), `block` (распределение `data-block` / единиц слота), `startAction` / `endAction`, `scrollable`, `scrollbar` и по-вариантные `icon` / `badge` / `span` / `actions` / `contextMenu` не имеют аналога. Отключённый вариант выражается по варианту (`SegmentedTabOption::disabled`), и зеркало это соблюдает.
- **Никакой клавиатуры.** Полоса Vue владеет стрелками, Home и End, потому что кнопки `role="radio"` не имеют нативного поведения; статичный узел не поставляет ничего из этого поведения. **Контракт tabindex** при этом зеркалируется: активный вариант не несёт `tabindex` (он входит в последовательность Tab страницы), а каждый другой триггер равен `-1`, поэтому группа — одна точка Tab, чьи стрелки должен реализовать хост.

**Управляемый выбор ПЕРЕНОСИТСЯ.** Каждый триггер связывает `on_change` — место `update:modelValue` из Vue. Активация навигируемого (не отключённого) варианта публикует его `key`, а `active_key` принадлежит хосту: запишите его обратно, чтобы сдвинуть выбор. Повторное нажатие на активный вариант ничего не публикует (Vue безусловно подавляет emit при повторном нажатии; это зеркало поступает так же — управляемая запись того же значения безвредна, но бессмысленна). Отключённые варианты ничего не публикуют, и без привязанного обработчика узел рендерится ровно как раньше.

Сквозные атрибуты — лазейка для последнего пункта: `SegmentedTabOption::attrs` пишет пары `("name", "value")` на этот триггер дословно, **после** собственных атрибутов зеркала, поэтому `data-pane`, `aria-controls` или хук `hx-*` хоста никогда не может быть молча перезаписан.

**[D]** Одно поведенческое отличие внутри контракта tabindex: когда `active_key` не совпадает ни с одним **навигируемым** вариантом (совпадения нет вообще или совпавший отключён), Vue помечает первый навигируемый триггер как точку табуляции, и зеркало тоже — радиогруппа никогда не становится недостижимой с клавиатуры только из-за устаревшего выбора.

```hikari tsx
import { HkTabs } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "12px", width: "320px" };
const base = [
  { key: "day", label: "Day" },
  { key: "week", label: "Week" },
  { key: "month", label: "Month", disabled: true },
];

export default () => (
  <div style={frame}>
    <HkTabs variant="segmented" block tabs={base} modelValue="week" ariaLabel="Range" />
    <HkTabs variant="segmented" block tabs={base} modelValue="stale-key" ariaLabel="Range, stale value" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;width:320px",
        SegmentedTabs {
            items: vec![
                SegmentedTabOption { key: "day".to_string(), label: "Day".to_string(), ..Default::default() },
                SegmentedTabOption { key: "week".to_string(), label: "Week".to_string(), ..Default::default() },
                SegmentedTabOption { key: "month".to_string(), label: "Month".to_string(), disabled: true, ..Default::default() },
            ],
            active_key: "week".to_string(),
            aria_label: "Range".to_string(),
        }
        SegmentedTabs {
            items: vec![
                SegmentedTabOption { key: "day".to_string(), label: "Day".to_string(), ..Default::default() },
                SegmentedTabOption { key: "week".to_string(), label: "Week".to_string(), ..Default::default() },
                SegmentedTabOption { key: "month".to_string(), label: "Month".to_string(), disabled: true, ..Default::default() },
            ],
            active_key: "stale-key".to_string(),
            aria_label: "Range, stale value".to_string(),
        }
    }
}
```

`block` есть только во Vue: полоса TSX заполняет рамку 320px, тогда как полоса Rust внутри той же рамки размером по содержимому. Вторая полоса с устаревшим значением одинакова в обеих формах — резервная точка табуляции — единственный кусочек клавиатурного *состояния* зеркала, и он записывается в снимок как атрибут.

## Бейджи, прикреплённые действия и завершающие действия

`badge` вешает `HkCornerBadge` на подпись триггера: `{ count, max?, placement?, variant?, offset?, label? }`. Ноль остаётся видимым — число вкладки это информация о наличии, а не шум уведомлений — а `placement` по умолчанию `right` (рядом с подписью, по вертикали по центру), а не угловой оверлей, потому что вкладка — член группы кнопок. Дай метке `label` («3 changes»); без него метка — декорация `aria-hidden`, и счётчик не объявляется нигде.

`actions` ставит кнопки рядом с триггером: они рендерятся как **соседи** триггера внутри обёртки `.hk-tabs-cell` (кнопка не может вложить кнопку), раскрываются по наведению или focus-within и никогда не влияют на выбор. Каждому действию нужны `key` и `label`; нажатие вызывает его `onSelect`. На сенсорном экране наведения нет, поэтому сочетайте их с привязкой `contextMenu` варианта — повторное нажатие на активный вариант переключает его дополнение туда-обратно, и это путь касания. Действия игнорируются, пока их вариант слит в ячейку `#merged`.

`startAction` / `endAction` — выступающие кнопки со значками на любом из inline-концов, вне вьюпорта прокрутки, раскрываемые по наведению или касанию; нажатие испускает `action` с `"start"` или `"end"`. Их глиф по умолчанию — плюс, их подпись откатывается к «Add tab».

```hikari tsx
import { HkTabs } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "480px" };
const tabs = [
  { key: "inbox", label: "Inbox", badge: { count: 12, max: 9, label: "12 unread" } },
  { key: "starred", label: "Starred", badge: { count: 3, label: "3 starred" } },
  { key: "archive", label: "Archive" },
];

export default () => (
  <div style={frame}>
    <HkTabs
      tabs={tabs}
      modelValue="inbox"
      ariaLabel="Mailbox"
      endAction={{ label: "New mailbox" }}
      onAction={(side: "start" | "end") => { void side; }}
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:480px",
        SegmentedTabs {
            items: vec![
                SegmentedTabOption { key: "inbox".to_string(), label: "Inbox".to_string(), ..Default::default() },
                SegmentedTabOption { key: "starred".to_string(), label: "Starred".to_string(), ..Default::default() },
                SegmentedTabOption { key: "archive".to_string(), label: "Archive".to_string(), ..Default::default() },
            ],
            active_key: "inbox".to_string(),
            aria_label: "Mailbox".to_string(),
        }
    }
}
```

Бейдж на обоих подписанных триггерах и завершающее действие — состояние только Vue (`HkCornerBadge`, `HkHoverRevealAction`); у Rust-зеркала нет ни того, ни другого, поэтому та же полоса там рендерится как три голые подписи.

## Панели, прокрутка и поверхность взаимодействия

`pill` рендерит панель активной вкладки в области `.hk-tabs-panels`, ключованной по активному ключу: уходящая панель плавно растворяется внутри одной ячейки сетки, а высота контейнера едет по естественному размеру входящей панели. Панель варианта — его **слот с именем ключа** (`slots[tab.key]`), поэтому `v-slots={{ preview: () => … }}` — форма, которая типизируется. `segmented` полоса не рендерит панель вовсе, а вся область панелей выпадает, когда активный ключ слит.

Полоса по умолчанию обёрнута в горизонтальный скроллер (`scrollable`): пока варианты помещаются, они остаются по центру (или заполняют строку при `block`), а когда ширины начинает не хватать, полоса несёт поведение переполнения полос страницы — краевые затухания намекают на скрытые варианты, смахивание или колесо до них дотягивается, а активный вариант прокручивается в вид при смене выбора. `scrollbar` включает оверлейную полосу прокрутки для хостов, которым нужен жест перетаскивания.

Навигация с клавиатуры принадлежит дорожке: Arrow Right / Arrow Down и Arrow Left / Arrow Up двигают выбор по кругу, Home и End прыгают к первому и последнему навигируемому варианту, отключённые и слитые варианты пропускаются, и **выбор следует за фокусом**. Клавиши, нажатые внутри собственного интерактивного содержимого ячейки `#merged`, не трогаются. `ariaLabel` называет дорожку (это `aria-label` у tablist или radiogroup).

Пример ниже — интерактивный: он держит выбор в `ref` и показывает обе панели, поэтому переключение вкладок в предпросмотре меняет и индикатор, и область панели. У формы Rust для него нет снимка — Rust-пример декларативен, а эта полоса ведома нажатием.

```hikari tsx
import { HkTabs } from "@celestia-island/hikari";
import { Plus } from "lucide-vue-next";
import { ref, shallowRef, type ComponentPublicInstance } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "440px" };
const active = ref("inbox");
const tabRef = shallowRef<ComponentPublicInstance | null>(null);

const tabs = [
  {
    key: "inbox",
    label: "Inbox",
    badge: { count: 4, label: "4 unread" },
    actions: [
      {
        key: "mark",
        icon: <Plus size={14} />,
        label: "Mark as read",
        onSelect: () => { active.value = "archive"; },
      },
    ],
  },
  { key: "archive", label: "Archive" },
];

export default () => (
  <div style={frame}>
    <HkTabs
      ref={tabRef}
      tabs={tabs}
      modelValue={active.value}
      onUpdate:modelValue={(value: string) => { active.value = value; }}
      ariaLabel="Mailbox"
    >
      {{
        inbox: () => <p>Four unread messages.</p>,
        archive: () => <p>Archived this month: 128.</p>,
      }}
    </HkTabs>
  </div>
);
```

<!-- api:start -->
## API

### Vue

**Свойства**

| Имя | Тип | По умолчанию | Обязательный |
| --- | --- | --- | --- |
| `modelValue` | `String` | — | ✓ |
| `tabs` | `Array as PropType<TabItem[]>` | — | ✓ |
| `variant` | <code>String as PropType&lt;"pill" &#124; "segmented"&gt;</code> | `"pill"` | — |
| `block` | `Boolean` | `false` | — |
| `actionLane` | <code>String as PropType&lt;"collapse" &#124; "reserve"&gt;</code> | `"collapse"` | — |
| `disabled` | `Boolean` | `false` | — |
| `ariaLabel` | `String` | `undefined` | — |
| `renderPanels` | `Boolean` | `true` | — |
| `scrollable` | `Boolean` | `true` | — |
| `scrollbar` | `Boolean` | `false` | — |
| `startAction` | <code>Object as PropType&lt;TabsEndAction &#124; null&gt;</code> | `null` | — |
| `endAction` | <code>Object as PropType&lt;TabsEndAction &#124; null&gt;</code> | `null` | — |
| `mergeKeys` | `Array as PropType<string[]>` | `undefined` | — |

**События**

| Событие | Полезная нагрузка |
| --- | --- |
| `update:modelValue` | `string` |
| `action` | <code>"start" &#124; "end"</code> |

### Rust

**Свойства** — `SegmentedTabs`

| Свойство | Тип | По умолчанию | Описание |
| --- | --- | --- | --- |
| `items` | `Vec<SegmentedTabOption>` | `[]` | The options, in display order. |
| `active_key` | `String` | `""` | The `key` of the active option. |
| `aria_label` | `String` | `"".to_string()` | Accessible name for the radiogroup (mirrors HkTabs `ariaLabel`). |
| `on_change` | `Option<EventHandler<String>>` | `None` | Fired when the user activates a navigable (non-disabled) option (Vue: `update:modelValue`, payload = the option's `key`). |
| `class` | `String` | `""` | — |

<!-- api:end -->

## Доступность

- Два режима намеренно объявляют разное. `pill` — это `tablist`, чьи триггеры — `tab` с `aria-selected`, а панель ниже — `tabpanel`; `segmented` — это `radiogroup`, чьи триггеры — `radio` с `aria-checked`. Обе дорожки берут доступное имя из `ariaLabel` — безымянная radiogroup внутри именованного поповера — ровно то, что подпись должна предотвращать, поэтому передавай её всегда, когда полоса стоит отдельно.
- Дорожка несёт кочующий tabindex: активный вариант — единственная точка Tab группы, остальные равны `-1` и достижимы стрелками. Когда выбор не совпадает ни с одним навигируемым вариантом, точку вместо него берёт первый навигируемый, поэтому группа никогда не становится недостижимой с клавиатуры. Отключённый вариант — `aria-disabled` и `disabled` (пропускается порядком Tab и навигацией стрелками), а `disabled` на всю полосу переводит в это состояние каждый триггер.
- Скользящий индикатор — декорация: выбор уже заявлен через `aria-selected` / `aria-checked`, поэтому ничто не зависит от того, видно ли движение пилюли. Затухание `data-ready` только предотвращает всплытие при монтировании.
- `badge` без `label` рендерится `aria-hidden`, поэтому счётчик не объявляется нигде. Передай `label` («4 unread»), чтобы сохранить счётчик в доступном имени; слот триггера (`trigger-<key>`) заменяет значок и бейдж целиком, поэтому он должен нести собственное доступное имя.
- Прикреплённые `actions` — настоящие кнопки с `aria-label` и нативным `title`, но раскрываются они только по наведению или focus-within; на сенсорном экране достижимый путь — привязка `contextMenu` варианта или повторное нажатие на активный вариант.
- `SegmentedTabs` поставляет те же роли, имена и контракт tabindex, но без поведения: фокус двигается только клавишей Tab страницы, а стрелки, которые он обещает семантикой `role="radio"`, должен реализовать хост.

## Связанные компоненты

- [Tabs (Rust)](./tabs-rust.md) — устаревшие Rust `Tabs` / `TabPane`: то же имя, другой компонент, без аналога во Vue.
- [AdaptiveTabs](./adaptive-tabs.md) — панель вкладок, которая складывает переполняющиеся варианты в одну строку меню вместо прокрутки.
- [PillToggleGroup](./pill-toggle-group.md) — та же пилюльная обвязка для переключателя множественного выбора, а не одного.
- [MenuPanel](./menu-panel.md) — контейнер списка меню, когда варианты полосы открывают меню, а не панели.
