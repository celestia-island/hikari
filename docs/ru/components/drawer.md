---
title: Drawer Панель (выдвижная)
icon: panel-right
component:
  layer: layer2
  group: dialogs
  order: 40
  vue: HkDrawer
  rust: Drawer
---

# Drawer Панель (выдвижная)

`HkDrawer` — это пристыкованное окно: панель, которая выезжает с одной из четырёх сторон поверх затемнённого размытого фона. Он несёт ту же оконную грамматику, что и [HkModal](./modal.md): заголовочную полосу с ✕, прокручиваемую основную часть, необязательную полосу подвала, захват фокуса, закрытие по Escape и по оверлею, запись в истории для жеста «назад», — но его геометрия определяется стороной пристыковки, а не центрированной рамкой.

- Используй его, когда поверхность — это **боковая рейка** (навигация, фильтры, панель подробностей рядом со списком) или намеренный **лист**, который не должен ощущаться модальным окном: панель настроек, ветка комментариев, набор фильтров.
- Используй [Modal](./modal.md), когда задача должна ощущаться как прерывание, а [AdaptiveDialog](./adaptive-dialog.md) — когда нижний лист является *телефонным* ответом на центрированный диалог, а не задуманной формой при любой ширине.
- `side="bottom"` — это форма листа семейства для телефона: он пристыковывается на общем зазоре листа, ограничивается формулой вьюпорта семейства и складывает безопасную зону home bar в свой подвал. Боковые пристыковки (`left` / `right`) сохраняют свою настольную геометрию на телефонах.

## Импорт

```tsx
import { HkDrawer } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Drawer, DrawerSide, drawer_panel_style, drawer_panel_classes
use hikari_components::prelude::*; // DrawerProps, rsx!, VNode, Element, EventHandler, KeyboardEvent, MouseEvent
use hikari_components::utils::HkPad; // the named padding step the `padding` prop takes
```

Rust-форма — обычная функция `Drawer(DrawerProps { … })`. Внутри `rsx!` любое свойство можно опустить, а закрытая панель ничего не рендерит. `HkPad` — единственный тип свойства за пределами glob крейта: он живёт в `hikari_components::utils`, а не в prelude.

## Стороны, размеры и оверлей

`side` принимает `left` / `right` (по умолчанию) / `top` / `bottom`. `size` — это длина панели **по оси пристыковки**: на вертикальных сторонах она становится `width` с `max-width: 85vw`, на горизонтальных — `height` с `max-height: 70vh`. Так что `size="480px"` означает рейку шириной 480px на `right` и полосу высотой 480px на `top`, ограниченную потолком 70vh. Контракт — это строки CSS-длины: именованные пресеты `small` / `medium` / `large` выведенной из употребления устаревшей панели больше не существуют.

`overlay` рисует затемнённый фон и заодно задаёт `aria-modal`; если его отключить, панель останется на странице одна — правильная форма для постоянной рейки и неправильная для всего модального. Нажатие на оверлей закрывает панель, когда включены **и** `closable`, **и** `overlay`. В Vue для этого условия нет отдельного флага; Rust-форма добавляет сверху `mask_closable` (по умолчанию `true`, так что поведение по умолчанию совпадает с Vue), и нажатию нужны `closable && overlay && mask_closable`.

`padding` перенастраивает основную часть через общий токен `--hk-pad` (`none` / `xs` / `sm` / `md` / `lg`); если не задано, сохраняется внутренний отступ основной части 1rem из таблицы стилей. Rust-хост пишет `Some(HkPad::Sm)` и импортирует тип из `hikari_components::utils`; в примере ниже свойство опущено, чтобы остаться в пределах prelude. `panelClass` — лазейка для телепортированной панели: атрибуты пробрасываются к корню компонента, а не к панели внутри корня оверлея, — и он добавляется после модификатора стороны, так хосты задают область переопределений отступов основной части и подвала.

```hikari tsx
import { HkDrawer } from "@celestia-island/hikari";

export default () => (
  <HkDrawer
    modelValue
    side="left"
    size="288px"
    title="Workspace"
    panelClass="host-workspace-rail"
    onUpdate:modelValue={() => {}}
  >
    <ul>
      <li>Overview</li>
      <li>Deployments</li>
      <li>Members</li>
    </ul>
  </HkDrawer>
);
```

```hikari rust
rsx! {
    Drawer {
        open: true,
        side: DrawerSide::Left,
        size: "288px".to_string(),
        title: Some("Workspace".to_string()),
        panel_class: "host-workspace-rail".to_string(),
        ul {
            li { "Overview" }
            li { "Deployments" }
            li { "Members" }
        }
    }
}
```

Обе карточки — это одна и та же открытая панель, отрисованная статически: `hk-drawer-panel hk-drawer-left`, шириной 288px, с потолком 85vw. `drawer_panel_style(side, size)` и `drawer_panel_classes(side, panel_class)` на стороне Rust — чистые двойники Vue-овских `panelStyle` и списка классов, если хост хочет вычислять геометрию без рендеринга.

## Заголовок, основная часть и полоса подвала

Заголовок рендерится, когда есть `title` **или** слот `header`. Слот **заменяет** span заголовка, а не присоединяется к нему — именно поэтому [AdaptiveDialog](./adaptive-dialog.md) собирает собственный блок `title + slot` для телефонной оболочки. ✕ стоит в конце строки этой полосы каждый раз, когда `closable` истинно; при `closable: false` в полосе нет средства закрытия, и Escape с оверлеем тоже больше не закрывают панель.

Основная часть — это скроллер (`.hk-drawer-body-wrap` его позиционирует, `.hk-drawer-body` — область прокрутки), а полоса подвала существует только когда передан слот `footer` — свойства `footerActions` здесь нет, поэтому вызывающая сторона, которой нужен ряд действий, пишет его в слот.

**[D]** Видимые отличия в Rust-форме:

- **Нет анимации; класс перехода остаётся включённым.** Конечный автомат поверхностей Vue применяет пару `-from`, затем `-to` на один переход и оставляет открытую панель **без** дополнительного класса. У зеркала нет драйвера переходов, поэтому открытая панель весь свой жизненный цикл несёт класс `-enter-active`, а оверлей — свой собственный. Ничего не появляется анимацией (без кадра `-from` нет начального состояния для интерполяции) и ничего не исчезает анимацией (закрытие сразу убирает панель — класс ухода не выдаётся вообще). Один видимый побочный эффект: правило `-enter-active` (только transform) **заменяет** переход `width` / `height`, объявленный на `.hk-drawer-panel`, поэтому хост, который анимирует изменение `size`, теряет эту морф-анимацию, пока панель открыта. Это потеря точности соответствия, а не возможность — само зеркало никогда не морфит размеры.
- **Нет z-полосы.** Vue записывает `z-index` оверлея и панели из popup manager (панель = оверлей + 1). Зеркало не записывает ничего: всё определяют порядок в DOM — сначала оверлей, затем панель — плюс контекст наложения хоста. Хост, которому нужна полоса, ограничивает её через `panel_class` или свои токены.
- **Нет `<Teleport>`.** Как и зеркало `Modal`, панель рендерится на месте; таблица стилей уже задаёт обоим слоям `position: fixed`.

```hikari tsx
import { HkDrawer } from "@celestia-island/hikari";

export default () => (
  <HkDrawer
    modelValue
    side="right"
    size="360px"
    title="Filters"
    onUpdate:modelValue={() => {}}
    v-slots={{
      default: () => <p>Severity, owner and date range.</p>,
      footer: () => <button type="button">Apply</button>,
    }}
  />
);
```

```hikari rust
rsx! {
    Drawer {
        open: true,
        side: DrawerSide::Right,
        size: "360px".to_string(),
        title: Some("Filters".to_string()),
        footer: Some(rsx! { Button { "Apply" } }),
        "Severity, owner and date range."
    }
}
```

## Четыре пристыковки и их назначение

`bottom` — единственная пристыковка, у которой **телефонная** геометрия отличается от настольной: при 767px и меньше он перестаёт быть обычной фиксированной полосой и присоединяется к семейству листов — пристыковывается на общем хуке `--hk-sheet-bottom-gap`, ограничивается формулой семейства (`100vh`/`100dvh` минус верхний отступ) с `!important`, чтобы строчный `max-height` из `size` проигрывал, берёт 12px-скругление семейства и складывает безопасную зону home bar в отступ своего подвала. Боковые пристыковки сохраняют собственную геометрию при любой ширине, включая свой контракт подвала.

`top` — выпадающая полоса (панель инструментов, полоса уведомлений); он делит правила горизонтальной геометрии с `bottom`, но без телефонной обработки семейства листов. `left` / `right` — это рейки: панель скруглена только с внутреннего края, с рамкой на внутреннем крае и с тем же потолком 85vw.

```hikari tsx
import { HkDrawer } from "@celestia-island/hikari";

export default () => (
  <HkDrawer
    modelValue
    side="bottom"
    size="20rem"
    title="Quick actions"
    onUpdate:modelValue={() => {}}
  >
    <p>Docks to the bottom edge; on a phone it becomes the family sheet.</p>
  </HkDrawer>
);
```

```hikari rust
rsx! {
    Drawer {
        open: true,
        side: DrawerSide::Bottom,
        size: "20rem".to_string(),
        title: Some("Quick actions".to_string()),
        "Docks to the bottom edge; on a phone it becomes the family sheet."
    }
}
```

## Взаимодействие

Интерактивная карточка хранит `modelValue` в `ref`: ✕, нажатие на оверлей и Escape все испускают `false`, а хост записывает его обратно. Vue также при открытии помещает в историю запись `backGuard` (по умолчанию включено, ограничено `closable`), чтобы системный жест «назад» закрывал панель, а не выполнял переход по странице, и после ухода возвращает фокус элементу, который её открыл. В Rust-форме нет ни того, ни другого — её `on_close` является единственным каналом закрытия, и снимок никогда его не вызывает. На сенсорном устройстве боковой ящик (left/right) также следует за горизонтальным перетаскиванием: смещение больше 35 % ширины панели — или быстрый свайп — закрывает его, а более короткое перетаскивание возвращается обратно.

```hikari tsx
import { HkDrawer } from "@celestia-island/hikari";
import { ref } from "vue";

const open = ref(true);

export default () => (
  <div>
    <button type="button" onClick={() => { open.value = true; }}>Open drawer</button>
    <HkDrawer
      modelValue={open.value}
      side="right"
      size="320px"
      title="Inspect"
      onUpdate:modelValue={(value: boolean) => { open.value = value; }}
    >
      <p>The overlay press, the ✕ and Escape all close this panel.</p>
    </HkDrawer>
  </div>
);
```

<!-- api:start -->
## API

### Vue

**Свойства**

| Имя | Тип | По умолчанию | Обязательный |
| --- | --- | --- | --- |
| `modelValue` | `Boolean` | — | ✓ |
| `side` | `String as PropType<DrawerSide>` | `"right"` | — |
| `title` | `String` | `undefined` | — |
| `closable` | `Boolean` | `true` | — |
| `overlay` | `Boolean` | `true` | — |
| `size` | `String` | `"320px"` | — |
| `headerless` | `Boolean` | `false` | — |
| `padding` | `String as PropType<HkPad>` | `undefined` | — |
| `panelClass` | `String` | `undefined` | — |
| `backGuard` | `Boolean` | `true` | — |

**События**

| Событие | Полезная нагрузка |
| --- | --- |
| `update:modelValue` | `boolean` |
| `afterLeave` | — |

### Rust

**Свойства** — `Drawer`

| Свойство | Тип | По умолчанию | Описание |
| --- | --- | --- | --- |
| `open` | `bool` | `false` | Controlled open state (Vue: `modelValue`). |
| `side` | `DrawerSide` | `DrawerSide::Right` | The edge the panel docks to (Vue: `side`). |
| `title` | `Option<String>` | `None` | Header title (`span.hk-drawer-title`); the `header` slot wins when set. |
| `closable` | `bool` | `true` | Render the ✕ and allow Escape to close (Vue default true). |
| `overlay` | `bool` | `true` | Render the dim overlay (Vue default true). |
| `mask_closable` | `bool` | `true` | Let an overlay click dismiss the drawer (needs `closable` too; see the header note — Vue derives this from `closable`, the default keeps Vue's behaviour). |
| `size` | `String` | `"320px".to_string()` | Docked-axis length: `width` on the vertical sides, `height` on the horizontal ones (Vue's `size`, default `"320px"`). |
| `headerless` | `bool` | `false` | Suppress the visible header ROW — no title span, no ✕ — even when `title` is set (Vue's `headerless`). |
| `padding` | `Option<HkPad>` | `None` | Body container-padding override (`--hk-pad`; see `utils::pad`). |
| `panel_class` | `String` | `""` | Extra classes for the panel (Vue: `panelClass`). |
| `header` | `Option<Element>` | `None` | Header slot content; replaces the title span when provided. |
| `footer` | `Option<Element>` | `None` | Footer slot content (rendered inside `.hk-drawer-footer`). |
| `children` | `Element` | `(empty)` | Body content (Vue: the default slot). |
| `on_close` | `Option<EventHandler<MouseEvent>>` | `None` | Fired when the user asks to close (✕ / overlay click / Escape). |

<!-- api:end -->

## Доступность

- Панель и есть диалог: `role="dialog"`, `aria-modal`, привязанный к `overlay` (так что панель с выключенным фоном объявляется как немодальная), `aria-label` из `title` и `tabindex="-1"`, чтобы она могла принимать фокус. Vue полностью отбрасывает атрибут `aria-label`, когда заголовка нет, поэтому панель без заголовка остаётся без имени — а панель, чей заголовок приходит из слота `header`, должна назвать себя другим способом (`aria-labelledby` на своём содержимом или заголовок).
- Vue запирает Tab внутри панели, при попадании в фазу открытия фокусирует первый фокусируемый элемент и после ухода возвращает фокус элементу, который открыл панель; ✕ — настоящая кнопка, имя которой задаёт i18n-ключ `hikari::drawer.close` ("Close"). Escape закрывает только при `closable` и уступает вложенному элементу управления, который уже обработал эту клавишу.
- Оверлей — поверхность закрытия по указателю без роли и без точки табуляции; клавиатурный путь к тому же результату — Escape. Нажатие на оверлей обусловлено `closable` (и `overlay`), поэтому неразрешающую закрытие рейку нельзя закрыть случайным касанием.
- На телефоне нижняя пристыковка — это лист, а не полноэкранная страница: она остаётся ограниченной под верхним отступом, чтобы хром стека окон над ней оставался виден, а её подвал сохраняет безопасную зону home bar свободной.
- **[D]** Rust-панель записывает `aria-label` *безусловно* — `aria-label=""`, когда у панели нет заголовка, — потому что атрибуты rsx нельзя опустить условно. До этого атрибута из хоста не добраться, чтобы его добавить; панель, у которой есть только слот заголовка, называй изнутри её содержимого. Вспомогательные технологии игнорируют пустую подпись, поэтому на практике получается диалог без имени, а не диалог с неверной подписью.
- Rust-панель не поставляет ни захвата Tab, ни возврата фокуса, а Escape доходит до неё только когда фокус внутри панели — страница, написанная только на Rust, должна после открытия перевести фокус в панель (панель фокусируема через `tabindex="-1"`).
- На сенсорном устройстве боковая панель (left/right) также является поверхностью закрытия перетаскиванием (35 % ширины или быстрый свайп). Как и оверлей, она реагирует только на указатель: клавиатурный путь закрытия остаётся Escape, а жест подчиняется `closable`.

## Связанные компоненты

- [Modal](./modal.md) — центрированная рамка с той же оконной грамматикой.
- [AdaptiveDialog](./adaptive-dialog.md) — диалог, который использует нижнюю пристыковку этой панели как телефонную оболочку.
- [ConfirmDialog](./confirm-dialog.md) — компактное подтверждение, когда решение — выбор из двух кнопок.
- [ProgressDialog](./progress-dialog.md) — окно прогресса, которое нельзя закрыть.
- [MenuPanel](./menu-panel.md) — контейнер строк, который обычно заполняет основную часть рейки.
