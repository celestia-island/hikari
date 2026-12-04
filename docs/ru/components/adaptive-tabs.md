---
title: AdaptiveTabs Адаптивные вкладки
icon: unfold-vertical
component:
  layer: layer2
  group: menus-tabs
  order: 90
  vue: HkAdaptiveTabs
---

# AdaptiveTabs Адаптивные вкладки

`HkAdaptiveTabs` — это один список вкладок с двумя отрисовками. На широком вьюпорте он *и есть* полоса вкладок: каноническая группа-пилюля со скользящим индикатором, навигация стрелками и слоты значков для каждого key. Ниже 768px тот же список сворачивается в триггер в стиле селекта, показывающий значок активной вкладки, её подпись и каретку, а его поповер перечисляет опции строками — и на телефоне этот поповер поднимается как нижний лист.

- Контракт значения никогда не меняет форму: `modelValue` плюс `update:modelValue` управляют обеими формами, так что глубокая ссылка `?tab=` или значение, привязанное к store, продолжает работать по обе стороны точки перелома.
- Берите его для группы кнопок, которую обвязка страницы привязывает к центральному слоту заголовка или подвала, где сжатая полоса из десяти вкладок на телефоне расходовала бы место плохо. Полоса, которая обязана оставаться полосой, со своим поведением прокрутки и торцевыми действиями, — это сам `HkTabs`; обычное поле-выпадающий список — `HkSelect`.
- Он компонует, а не реализует заново: широкая ветка — это `HkTabs`, узкая ветка — `HkButton` плюс `HkSelectPanel`, а сам этот компонент отвечает только за ветвление и строки опций.

## Импорт

```tsx
import { HkAdaptiveTabs } from "@celestia-island/hikari";
```

Компонент экспортируется как `HkAdaptiveTabs` и как короткий псевдоним `HAdaptiveTabs`. Эта страница только для Vue: Rust-зеркала нет, а вкладковая поверхность crate — это `SegmentedTabs`, которая зеркалит только десктопную полосу `HkTabs` — у неё нет ни точки перелома, ни триггера, ни листа.

`tabs` — массив `TabItem` (`{ key, label, icon?, badge?, disabled? }`, тот же тип, который принимает `HkTabs`). Дублирующиеся ключи отбрасываются (побеждает первый), а не отдаются дублирующими строками, а и отсутствие `ariaLabel`, и бейдж без доступного `label` вызывают предупреждение в консоли только в режиме разработки — строки листа и полоса используют эти правила совместно.

Примеры написаны как блочные default-экспорты (`export default { setup() { return () => … } }`), потому что держат `ref`; пример без состояния написан стрелочной функцией. Обе формы удовлетворяют контракту модуля оболочки документации.

## Один список, две ветки

Ветвление — по `useBreakpoint().isMobile`, то есть по ширине вьюпорта меньше 768px: тот же порог, что использует семейство листов библиотеки, так что узкая форма приходит ровно тогда, когда пришли бы листы. Ни значение, ни значки, ни бейджи между ветками не различаются:

- широкая ветка отдаёт `<HkTabs>` с проброшенными `variant`, `block`, `renderPanels` и `ariaLabel` и всеми переданными ей слотами — включая слоты `icon-<key>` для каждого key;
- узкая ветка отдаёт `HkButton` (ghost, small) со значком активной вкладки, её подписью и кареткой `ChevronDown`, поворачивающейся, когда выборщик открыт; у кнопки `aria-haspopup="dialog"`, а `aria-expanded` следует за состоянием открытия;
- строки узкой ветки — кнопки с `data-checked` на текущей опции и `disabled` на отключённой вкладке; нажатие закрывает выборщик и испускает `update:modelValue`, если вкладка не отключена и не является текущей.

`variant` — режим работы широкой ветки: `pill` (по умолчанию, семантика `tablist` / `tab` / `aria-selected`) или `segmented` (`radiogroup` / `radio` / `aria-checked`). Узкая ветка его игнорирует: свёрнутая полоса в любом случае один выборщик.

```hikari tsx
import { HkAdaptiveTabs, iconByName, type TabItem } from "@celestia-island/hikari";
import { ref, type CSSProperties } from "vue";

const tabs: TabItem[] = [
  { key: "overview", label: "Overview", icon: iconByName("LayoutDashboard") },
  { key: "members", label: "Members", icon: iconByName("User") },
  { key: "billing", label: "Billing", icon: iconByName("CreditCard") },
];

const frame: CSSProperties = { width: "420px" };

export default {
  setup() {
    const tab = ref("members");

    return () => (
      <div style={frame}>
        <HkAdaptiveTabs
          modelValue={tab.value}
          onUpdate:modelValue={(value: string) => {
            tab.value = value;
          }}
          tabs={tabs}
          ariaLabel="Account section"
        />
      </div>
    );
  },
};
```

## Значки и бейджи есть в обеих формах

Глиф вкладки берётся из слота `icon-<key>`, когда вы его предоставляете, и иначе из `TabItem.icon` — одинаковый приоритет в обеих ветках, так что вкладка никогда не теряет значок при свёртывании списка. Именованный слот побеждает vnode записи — именно это позволяет хосту заменить глиф, не пересобирая массив.

`TabItem.badge` в обеих ветках едет на [CornerBadge](./corner-badge.md): рядом с подписью на широкой полосе и рядом с подписью строки в выборщике. Компонент применяет к строкам собственные правила полосы, чтобы две формы не расходились: счётчик, равный нулю, всё равно отдаётся (`showZero`: счётчик на вкладке — информация о наличии, а не шум уведомлений), значение смещения по умолчанию следует за размещением (боковые метки прилегают вплотную, угловые сохраняют отступ 4px), а вкладка без подписи не получает бейдж, потому что бейдж привязан к подписи. Всегда передавайте `badge.label` (доступное имя вроде "3 active"), иначе метка — это декорация `aria-hidden`, и счётчик не анонсируется нигде.

```hikari tsx
import { HkAdaptiveTabs, iconByName, type TabItem } from "@celestia-island/hikari";
import { ref, type CSSProperties } from "vue";

const tabs: TabItem[] = [
  {
    key: "inbox",
    label: "Inbox",
    icon: iconByName("MessageSquare"),
    badge: { count: 12, label: "12 unread" },
  },
  {
    key: "drafts",
    label: "Drafts",
    icon: iconByName("FileCode"),
    badge: { count: 0, label: "No drafts" },
  },
  { key: "sent", label: "Sent", icon: iconByName("Send") },
  { key: "archive", label: "Archive", icon: iconByName("FileArchive"), disabled: true },
];

const frame: CSSProperties = { width: "420px" };

export default {
  setup() {
    const tab = ref("inbox");

    return () => (
      <div style={frame}>
        <HkAdaptiveTabs
          modelValue={tab.value}
          onUpdate:modelValue={(value: string) => {
            tab.value = value;
          }}
          tabs={tabs}
          ariaLabel="Mailbox"
        />
      </div>
    );
  },
};
```

## Выбор варианта и свойства, которых намеренно нет

`block` заставляет широкую полосу заполнить свою строку (макет строки формы), `placement` решает, где открывается узкий поповер относительно триггера, — по умолчанию `bottom-start` (открывается вниз), либо `bottom-center`, `bottom-end`, либо зеркальные `top-*` для триггера, прикреплённого к нижнему краю вьюпорта, например группы в центральном слоте подвала. Поповер автоматически переворачивается, когда выбранная сторона не может его вместить.

`renderPanels` здесь по умолчанию `false`, а не `true`, как у `HkTabs`: этот компонент отдаёт триггеры, и слоты панелей здесь не управляются — передавайте `true` только если хост поставляет слоты панелей для широкой ветки. Поверхностные контролы, присущие только `HkTabs`, не пробрасываются вовсе: `disabled` (вся полоса), `scrollable`, `scrollbar`, `startAction` / `endAction` и `mergeKeys`. Группа в обвязке страницы не отключает себя целиком и не несёт украшений полосы; если они нужны — вам нужен сам `HkTabs`.

```hikari tsx
import { HkAdaptiveTabs, type TabItem } from "@celestia-island/hikari";
import { ref, type CSSProperties } from "vue";

const tabs: TabItem[] = [
  { key: "day", label: "Day" },
  { key: "week", label: "Week" },
  { key: "month", label: "Month" },
];

const column: CSSProperties = { display: "grid", gap: "16px", width: "420px" };
const caption: CSSProperties = { margin: "0", font: "inherit", color: "#5b6472" };
const footer: CSSProperties = {
  position: "relative",
  height: "160px",
  padding: "8px",
  border: "1px dashed #c3cad4",
  borderRadius: "8px",
};

export default {
  setup() {
    const range = ref("week");

    return () => (
      <div style={column}>
        <HkAdaptiveTabs
          modelValue={range.value}
          onUpdate:modelValue={(value: string) => {
            range.value = value;
          }}
          tabs={tabs}
          variant="segmented"
          block
          ariaLabel="Range"
        />
        <p style={caption}>Current range: {range.value}</p>
        <div style={footer}>
          <HkAdaptiveTabs
            modelValue={range.value}
            onUpdate:modelValue={(value: string) => {
              range.value = value;
            }}
            tabs={tabs}
            placement="top-center"
            ariaLabel="Range, from the footer"
          />
        </div>
      </div>
    );
  },
};
```

## Ниже точки перелома

Узкая ветка — суть этого компонента, и статичный скриншот на десктопном вьюпорте её не покажет: ветка читается из `window.innerWidth`, так что форма меняется только когда окно действительно узкое. Уменьшите окно ниже 768px — и полоса сворачивается в триггер; нажмите его — и список опций открывается листом.

Безопасным замену делают две детали. Пересечение точки перелома в любом направлении **сбрасывает флаг открытия**, потому что замена ветки размонтирует панель в том же flush, и собственный вотчер панели «закрыть на мобильном» не может отработать через её же размонтирование, — без этого сброса возврат к узкому вьюпорту снова открыл бы лист без запроса, и это повторное открытие оставило бы ещё и лишнюю запись истории back-guard. Кроме того, подпись триггера откатывается к сырому `modelValue`, когда ни одна вкладка не соответствует этому значению, так что значение из устаревшей глубокой ссылки всё равно что-то показывает вместо пустой кнопки.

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
| `renderPanels` | `Boolean` | `false` | — |
| `ariaLabel` | `String` | `undefined` | — |
| `placement` | `String as PropType<SelectPanelPlacement>` | `"bottom-start"` | — |

**События**

| Событие | Полезная нагрузка |
| --- | --- |
| `update:modelValue` | `string` |

<!-- api:end -->

## Доступность

- `ariaLabel` называет сразу все три поверхности узкой ветки — кнопку-триггер, заголовок шапки листа и (через `HkTabs` широкой ветки) саму полосу. Если его опустить, срабатывает предупреждение в режиме разработки, а триггер и лист остаются безымянными.
- Широкая ветка сохраняет семантику `HkTabs`: `role="tablist"` с `role="tab"` и `aria-selected` в режиме `pill`, `role="radiogroup"` с `role="radio"` и `aria-checked` в режиме `segmented`, навигация стрелками, Home и End с кочующим tabindex и пропуском отключённых вкладок.
- Узкий триггер — кнопка с `aria-haspopup="dialog"` и живым `aria-expanded`, так что состояние открытия анонсируется, хотя поворот каретки только визуальный; сама каретка — `aria-hidden`.
- Строки узкой ветки — кнопки, а не элементы `role="option"`: текущая несёт `data-checked` (хук класса), а не `aria-checked`. Выборщик — диалог из кнопок, а не listbox, поэтому текущая опция анонсируется через своё положение и подпись, а не через состояние выбора, — делайте подписи достаточно различимыми.
- Бейдж без `label` получает `aria-hidden` и вызывает предупреждение в режиме разработки: счётчик существовал бы визуально и нигде в дереве доступности. Передавайте `badge.label` со счётчиком внутри ("12 unread").
- Дубликаты ключей молча отбрасываются в продакшене (предупреждение в режиме разработки называет их); отбрасывание безопаснее отрисовки двух строк с одной идентичностью, но коллизия ключей — всегда баг хоста.

## Связанные компоненты

- [CornerBadge](./corner-badge.md) — метка счётчика, на которой в обеих формах едет `TabItem.badge`.
- [NavSidebar](./nav-sidebar.md) — готовая полоса навигации, когда переключатель выбирает страницу, а не вкладку.
- [NavItem](./nav-item.md) — отдельная строка навигации, когда переключатель — это пункт боковой панели.
- `HkTabs` — полоса, которую этот компонент оборачивает на широких вьюпортах, вместе с опциями прокрутки и оформления, которые он намеренно не пробрасывает.
- `HkSelect` — простое поле-выпадающий список, когда полосы вкладок, которую можно свернуть, нет вовсе.
