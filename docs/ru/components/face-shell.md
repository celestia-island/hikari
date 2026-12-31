---
title: Оболочка интерфейса
icon: panels-top-left
component:
  layer: layer3
  group: page-scaffold
  order: 701
  parent: admin-shell
  vue: HkFaceShell
  rust: FaceShell
---

# FaceShell Оболочка интерфейса

`HkFaceShell` — это единственная рамка, на которую каждый интерфейс приложения навешивает свой хром: полоса заголовка, ряд тела с необязательной боковой панелью (или мобильной выдвижной панелью), контентный регион, который либо прокручивается внутри вьюпорта с отступами (режим **document**), либо получает всю область в собственное управление (режим **stage**), фиксированная полоса подвала и слот overlays, рендерящийся последним. `HkAdminShell` — это та же оболочка, закреплённая в режиме document; консоль, у которой есть собственная панель действий, или холст, владеющий собственным жизненным циклом контента, потребляет этот компонент напрямую.

- Потребляй его напрямую, когда интерфейс — это сцена (2D-доска, 3D-сцена) или когда интерфейс приносит собственную панель действий и не должен наследовать канал админской обёртки.
- Потребляй [AdminShell](./admin-shell.md), когда страница — обычная документированная консоль: та же рамка плюс подключение панели действий и намеренное отсутствие режима stage.
- Рамка **не поставляет собственной таблицы стилей** ни на одном из двух языков: она рендерит административные утилитарные классы хоста и несколько лэйаут-хуков `hk-`, поэтому хост, который не поставляет эту таблицу стилей хрома, получает структуру и никакого внешнего оформления.

## Импорт

```tsx
import { HkFaceShell, type HkFaceShellSlots, type HkFaceShellHeaderSlot } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // FaceShell, FaceShellProps, FaceShellContentMode, FaceShellRailStyle
use hikari_components::prelude::*; // rsx!, VNode, VElement, PointerEvent, KeyboardEvent
```

`HkFaceShell` и типы полезной нагрузки его слотов (`HkFaceShellSlots`, `HkFaceShellHeaderSlot`, `HkFaceShellSidebarSlot`, `HkFaceShellUserPanelSlot`, `HkFaceShellFooterSlot`) находятся в barrel-файле Vue, поэтому обёртка хоста может типизировать свой объект `slots` по ним и получить проверку параметров для каждого слота. На стороне Rust `FaceShell` — это компонент **в корне crate**, а его свойства подключены в прелюде; перечисление режима — `FaceShellContentMode`, перечисление стиля рельса — `FaceShellRailStyle`, оба тоже в корне crate.

## Режим document и режим stage

`content_mode` выбирает хост *вокруг* контента, а не сам контент: в режиме document контентная сцена обёрнута в прокручиваемый вьюпорт (`overflow: auto`) внутри обёртки с отступами, поэтому интерфейс прокручивает страницу за тебя; в режиме stage сцена рендерится как есть, а прокруткой, холстами и плавающими слоями владеет интерфейс. Сама сцена в обоих режимах одинакова — с `content_key` она проходит через кроссфейд семейства, так что смена страницы растворяется, а без него слот рендерится напрямую.

`content_padding` действует только в режиме document и применяется внутри вьюпорта, поэтому тени карточек никогда не обрезаются по краю. `content_bleed_on_mobile` — это опциональное включение для холста на уровне страницы: ниже точки перелома горизонтальная половина отступа убирается, а вертикальный зазор сохраняется; значение отступа, которое сканер не может безопасно переписать, откатывается к исходному значению.

```hikari tsx
import { HkFaceShell } from "@celestia-island/hikari";

export default () => (
  <HkFaceShell
    contentMode="document"
    contentPadding="1.5rem"
    contentKey="overview"
    v-slots={{
      header: () => <h1>Overview</h1>,
      sidebar: ({ collapsed }: { collapsed: boolean }) => <nav>{collapsed ? "rail" : "Nine providers"}</nav>,
      content: () => <p>Two providers are degraded.</p>,
      footer: () => <p>Build 0.12.3</p>,
    }}
  />
);
```

```hikari rust
fn document_face() -> VNode {
    let body = tairitsu_vdom::VElement::new("p").child(VNode::Text(VText::new("Two providers are degraded.")));
    let frame = FaceShell(FaceShellProps {
        content_mode: FaceShellContentMode::Document,
        content_padding: Some("1.5rem".to_string()),
        content_key: Some("overview".to_string()),
        content: VNode::Element(Box::new(body)),
        ..Default::default()
    });
    tairitsu_vdom::VNode::Fragment(vec![frame])
}
rsx! { div { {document_face()} } }
```

Карточка document — обычная страница консоли: с отступами, прокручиваемая и с ключом, чтобы смена маршрута шла с кроссфейдом. Слот в Vue — это функция, получающая полезную нагрузку плотности; в зеркале слот — это элемент, поэтому хост читает плотность из собственных свойств.

## Слот overlays и зачем нужен режим stage

Режим stage — то самое отличие, ради которого этот компонент существует. Доска, холст или 3D-сцена должны заполнять регион под хромом без обёртки с отступами и без собственного прокручиваемого вьюпорта рамки — сцена управляет обоими, потому что колесо над поверхностью рисования должно масштабировать, а не прокручивать страницу. Передача `contentMode: FaceShellContentMode::Stage` (Vue: `contentMode="stage"`) отбрасывает обе обёртки и рендерит контентную сцену напрямую внутри элемента main.

`overlays` рендерится после полосы подвала, внутри корня оболочки, поэтому плавающие оверлеи, которыми владеет интерфейс — палитра инструментов, мини-карта, стопка тостов — лежат над собственными полосами рамки и никуда не телепортируются.

```hikari tsx
import { HkFaceShell } from "@celestia-island/hikari";

export default () => (
  <HkFaceShell
    contentMode="stage"
    v-slots={{
      header: () => <h1>Board</h1>,
      content: () => <p>The canvas owns zoom and pan.</p>,
      overlays: () => <p>Floating palette</p>,
    }}
  />
);
```

```hikari rust
fn stage_face() -> VNode {
    let canvas = tairitsu_vdom::VElement::new("p").child(VNode::Text(VText::new("The canvas owns zoom and pan.")));
    let palette = tairitsu_vdom::VElement::new("p").child(VNode::Text(VText::new("Floating palette")));
    let frame = FaceShell(FaceShellProps {
        content_mode: FaceShellContentMode::Stage,
        content: VNode::Element(Box::new(canvas)),
        overlays: Some(VNode::Element(Box::new(palette))),
        ..Default::default()
    });
    tairitsu_vdom::VNode::Fragment(vec![frame])
}
rsx! { div { {stage_face()} } }
```

Два имени, за которыми стоит следить в этом фрагменте: `content_mode` — это написание зеркала для Vue-свойства `contentMode`, а вариант перечисления — `FaceShellContentMode::Stage`. Слот overlays имеет тип `Option<Element>`, поэтому ему нужен `Some(…)`.

## Боковая панель, выдвижная панель и рельс

Боковая панель необязательна и живёт двумя жизнями. На десктопе она рендерится как `<aside>` шириной `sidebar_width` (по умолчанию `224px`) и полностью скрывается, когда задан `sidebar_collapsed`; на мобильных (ниже `mobile_breakpoint`, по умолчанию `1024`) она переезжает в `Drawer`, который хост открывает через `mobile_open` и получает обратно через `on_mobile_open_change`. `nav_title` подписывает выдвижную панель, `drawer_panel_class` добавляет ограничивающий хук к её панели, а `user_panel` — это подвал выдвижной панели.

`sidebar_collapsible` включает возможность рельса со значками: `aside.hk-sidebar-rail-host`, который несёт панель рельса, поколения кроссфейда и переключатель, а `sidebar_collapsed_width` (по умолчанию `56px`) задаёт ширину рельса. Vue управляет этой геометрией через `useSidebarRail` (задержка при наведении, льготный период, Escape, закрепление); зеркало повторяет геометрию и выносит входы этого автомата в виде свойств и колбэков — `rail_style`, `peeking`, `pinning` и события указателя и клавиш.

```hikari tsx
import { HkFaceShell } from "@celestia-island/hikari";
import { ref } from "vue";

const width = ref(1280);

export default () => (
  <HkFaceShell
    sidebarCollapsible
    sidebarWidth="224px"
    sidebarCollapsedWidth="56px"
    mobileBreakpoint={1024}
    footerHeight="var(--s-footer-height)"
    v-slots={{
      header: ({ showHamburger, onHamburger }: { showHamburger: boolean; onHamburger: () => void }) =>
        showHamburger ? <button type="button" onClick={onHamburger}>Menu</button> : <h1>{width.value}px</h1>,
      sidebar: ({ collapsed, peeking }: { collapsed: boolean; onNavigate: () => void; peeking?: boolean }) =>
        <nav>{peeking ? "peek" : collapsed ? "rail" : "Providers"}</nav>,
      userPanel: () => <p>ada</p>,
      content: () => <p>Nine providers.</p>,
      footer: () => <p>Build 0.12.3</p>,
    }}
  />
);
```

```hikari rust
fn rail_face() -> VNode {
    let content = tairitsu_vdom::VElement::new("p").child(VNode::Text(VText::new("Nine providers.")));
    let frame = FaceShell(FaceShellProps {
        sidebar_collapsible: true,
        rail_style: FaceShellRailStyle::Rail,
        sidebar_width: "224px".to_string(),
        sidebar_collapsed_width: "56px".to_string(),
        mobile_breakpoint: 1024.0,
        viewport_width: 1280.0,
        footer_height: Some("var(--s-footer-height)".to_string()),
        content: VNode::Element(Box::new(content)),
        ..Default::default()
    });
    tairitsu_vdom::VNode::Fragment(vec![frame])
}
rsx! { div { {rail_face()} } }
```

Карточка на Vue читает плотность из полезных нагрузок слотов (`collapsed`, `peeking`, `inDrawer`); у карточки на Rust те же значения есть на её собственной стороне (`rail_style`, `peeking` и ширина, которую она передала внутрь), потому что слоты зеркала — элементы и не могут нести параметры.

## Состояние, вьюпорт и документированные отличия

`viewport_width` — это ответ зеркала на живое измерение в Vue: `0.0` означает "ещё не измерено" и читается как десктоп, поэтому при первой отрисовке никогда не мелькает мобильная выдвижная панель, а измеренную ширину хост передаёт позже. Vue вместо этого измеряет живое окно, привязывает первую отрисовку к десктопу, чтобы SSR и клиент совпадали, и помечает окно до монтирования атрибутом `data-shell-booting`, чтобы CSS мог убрать сжатое боковое меню с экрана телефона.

**[D]** Остальные отличия, как их описывает собственный заголовок файла зеркала: автомат рельса принадлежит хосту (задержка, льготный период, Escape и закрепление — это управляемые свойства плюс колбэки); смена и переключение рельса собираются из соседних зеркал, а смена принимает поколение как обычный `Element`, поэтому параметр `{ rail }` из ограниченной области исчез; слоты с ограниченной областью становятся управляемым состоянием (`sidebar` / `user_panel` — элементы, плотность приходит из свойств); `contentKey` в Vue принимает число, а здесь — `String` (хост форматирует его, значение служит лишь идентичностью); для мобильной выдвижной панели нет телепорта (панель имеет `position: fixed` в своей таблице стилей); и хук `transitions` `onTransitionend` не имеет переносимого аналога, поэтому хост, закрепляющий панель, сам завершает окно закрепления.

```hikari rust
fn mobile_face() -> VNode {
    let content = tairitsu_vdom::VElement::new("p").child(VNode::Text(VText::new("Members.")));
    let frame = FaceShell(FaceShellProps {
        viewport_width: 390.0,
        mobile_open: true,
        nav_title: Some("Navigation".to_string()),
        content: VNode::Element(Box::new(content)),
        ..Default::default()
    });
    tairitsu_vdom::VNode::Fragment(vec![frame])
}
rsx! { div { {mobile_face()} } }
```

Вьюпорт в 390px с заданным `mobile_open` — это телефонная форма: десктопная боковая панель исчезает, а выдвижная панель (с заголовком "Navigation") несёт навигацию. Флаг управляемый, поэтому нажатие внутри выдвижной панели, которое хочет её закрыть, возвращается как `on_mobile_open_change(false)`.

## Адаптивный отступ содержимого

Оболочка, которой не передан `contentPadding`, рисует собственную адаптивную геометрию: `1.5rem` вертикального зазора и отступ содержимого с каждой стороны, следующий за окном — `clamp(16px, 4vw, 128px)`, от пола в 16px на телефоне до 128px на экране-стене. На каждом крае содержимого появляется рейка перетаскивания: перетаскивание любой рейки задаёт ОДНУ общую ручную ширину для ЭТОГО устройства — оба отступа движутся вместе и остаются равными —, живьём ограниченную диапазоном `[16px, min(128px, 10vw)]` (значение, сохранённое на широком экране, сжимается вместе с окном), сохраняемую как это единственное значение в хранилище темы и возвращаемую к формуле двойным щелчком по любой рейке, или — сфокусировав рейку — клавишами Delete или Backspace. Рейка — настоящий separator: стрелки двигают её (Shift шагает шире), а общая текущая ширина и есть значение separator. Рейки именованы по сторонам для ассистивных технологий, значение separator несёт единицу px, а Delete/Backspace на сфокусированной рейке сбрасывает общий отступ.

Наведение, клавиатурный фокус (focus-visible) или перетаскивание ЛЮБОЙ из реек зажигает зеркальную пару одновременно: ручки обеих реек и оба общих художника [EdgeGlow](./edge-glow.md) светлеют вместе слабым внутренним свечением вдоль обоих краёв содержимого (одна сторона никогда не светится в одиночку), а перетаскивание двигает оба края содержимого синхронно. Рейки и свечение существуют только в настольной документной раскладке: телефон хранит формульный пол в 16px без всякого chrome, сцена (stage) владеет своей геометрией целиком, а оболочка с явным `contentPadding` принимает его дословно и никогда не рисует рейки — явный padding есть вердикт хоста. `contentPaddingAdjustable` (включён по умолчанию) — отказ для хостов, которым нужен адаптивный padding без перетаскиваемого chrome. Delta [D]: зеркало Rust рисует ту же адаптивную формулу padding, но рейки, ручная ширина и свечение — рантаймный chrome Vue, который оно не воспроизводит.

<!-- api:start -->
## API

### Vue

**Свойства**

| Имя | Тип | По умолчанию | Обязательный |
| --- | --- | --- | --- |
| `sidebarCollapsed` | `Boolean` | `false` | — |
| `sidebarWidth` | `String` | `"224px"` | — |
| `sidebarCollapsible` | `Boolean` | `false` | — |
| `sidebarCollapsedWidth` | `String` | `"56px"` | — |
| `sidebarRailStyle` | <code>String as PropType&lt;"expanded" &#124; "rail"&gt;</code> | `"expanded"` | — |
| `sidebarPeekDelay` | `Number` | `400` | — |
| `sidebarPeekGrace` | `Number` | `150` | — |
| `mobileBreakpoint` | `Number` | `1024` | — |
| `footerHeight` | `String` | `undefined` | — |
| `navTitle` | `String` | `undefined` | — |
| `drawerPanelClass` | `String` | `undefined` | — |
| `contentMode` | <code>String as PropType&lt;"document" &#124; "stage"&gt;</code> | `"document"` | — |
| `scrollProgress` | `Boolean` | `true` | — |
| `contentPadding` | `String` | `undefined` | — |
| `contentPaddingAdjustable` | `Boolean` | `true` | — |
| `contentKey` | <code>[String, Number] as PropType&lt;string &#124; number &#124; null&gt;</code> | `null` | — |
| `contentBleedOnMobile` | `Boolean` | `false` | — |

**События**

| Событие | Полезная нагрузка |
| --- | --- |
| `update:sidebarRailStyle` | `string` |

### Rust

**Свойства** — `FaceShell`

| Свойство | Тип | По умолчанию | Описание |
| --- | --- | --- | --- |
| `sidebar_collapsed` | `bool` | `false` | Hide the desktop sidebar entirely (Vue: `sidebarCollapsed`). |
| `sidebar_width` | `String` | `"224px".to_string()` | Full sidebar width (Vue default `"224px"`). |
| `sidebar_collapsible` | `bool` | `false` | Opt into the desktop icon-rail capability. |
| `sidebar_collapsed_width` | `String` | `"56px".to_string()` | Layout width of the icon rail (Vue default `"56px"`). |
| `rail_style` | `FaceShellRailStyle` | `FaceShellRailStyle::Expanded` | CONTROLLED rail state (Vue: semi-controlled `v-model:sidebar-rail-style`; delta 1 in the header — the machine that flips it is the host's). |
| `on_rail_style_change` | `Option<EventHandler<FaceShellRailStyle>>` | `None` | Fires with the style the rail toggle asks for (Vue: `update:sidebarRailStyle`, emitted by `rail.toggle`). |
| `peeking` | `bool` | `false` | CONTROLLED peek state (`data-peeking`): the slide-out drawer is open over the content while the LAYOUT keeps the rail width. |
| `pinning` | `bool` | `false` | CONTROLLED pin window (`data-pinning`): a rail → expanded flip snaps the panel to its final width while only the host width animates. |
| `mobile_breakpoint` | `f64` | `1024.0` | Viewport width at which the desktop layout takes over (Vue default 1024, the shared `lg` breakpoint). |
| `viewport_width` | `f64` | `0.0` | Live viewport width, fed by the host (`0.0` = not measured yet → the desktop frame; see `face_shell_is_desktop`). |
| `footer_height` | `Option<String>` | `None` | Height reserved under the scroll body for a fixed status-bar band. |
| `nav_title` | `Option<String>` | `None` | Accessible name for the mobile nav drawer — NOT a visible title; `None` falls back to the i18n default label. |
| `drawer_panel_class` | `Option<String>` | `None` | Extra class for the mobile nav drawer's panel. |
| `content_mode` | `FaceShellContentMode` | `FaceShellContentMode::Document` | Content host mode (document &#124;&#124; stage). |
| `content_padding` | `Option<String>` | `None` | Content-area padding, applied INSIDE the scroll viewport. |
| `content_padding_adjustable` | `bool` | `true` | The responsive gutter is drag-adjustable in the Vue runtime (the drag rails, the manual shared width and the inner glow are runtime chrome the mirror does not render — delta &#91;D&#93; in the component doc). |
| `content_key` | `Option<String>` | `None` | Identity of the content page on stage: `Some(key)` swaps pages through the family crossfade, `None` renders the slot bare. |
| `content_bleed_on_mobile` | `bool` | `false` | Whether the content on screen is a CANVAS that must span the full phone width (opt-in, per page — never a shell-wide rule). |
| `scroll_scope` | `bool` | `true` | Whether to render the composed view's scroll-scope MARKERS: `data-hk-scroll-scope="true"` on the shell root (`div.s-admin-shell`) and `data-hk-scroll-role="primary"` on the content viewport (`div.s-admin-shell-scroll`). |
| `mobile_open` | `bool` | `false` | CONTROLLED mobile drawer state (Vue: `sidebarOpen`). |
| `header` | `Option<Element>` | `None` | Header region (Vue: the scoped `header` slot — see the header delta for the params it loses). |
| `sidebar` | `Option<Element>` | `None` | Nav content: the desktop sidebar and the mobile drawer body. |
| `user_panel` | `Option<Element>` | `None` | Drawer footer content (Vue: `userPanel`, identity + account actions). |
| `content` | `Element` | `(empty)` | The content slot. |
| `footer` | `Option<Element>` | `None` | Fixed status-bar band (Vue: `footer`, the shell's own `.s-status-bar`). |
| `overlays` | `Option<Element>` | `None` | Floating layers rendered last, inside the shell root. |
| `on_mobile_open_change` | `Option<EventHandler<bool>>` | `None` | Fires with the desired mobile drawer state (Vue: the drawer's `update:modelValue`, plus the `onNavigate` / `onOpenDrawer` channels the scoped slots used to carry). |
| `on_rail_pointer_enter` | `Option<EventHandler<PointerEvent>>` | `None` | Pointer entered the rail host (Vue: `onPointerenter` → `useSidebarRail`). |
| `on_rail_pointer_leave` | `Option<EventHandler<PointerEvent>>` | `None` | Pointer left the rail host (Vue: `onPointerleave` → grace timer). |
| `on_rail_pointer_move` | `Option<EventHandler<PointerEvent>>` | `None` | Pointer moved over the rail host (Vue: toggle-containment test). |
| `on_rail_keydown` | `Option<EventHandler<KeyboardEvent>>` | `None` | Key pressed on the rail host (Vue: Escape closes the peek). |

<!-- api:end -->

## Доступность

- Рамка рендерит настоящие элементы `header`, `main` и `footer`, поэтому полосы становятся ориентирами `banner` / `main` / `contentinfo`, когда рамка — макет верхнего уровня страницы; вложение её в article или section ограничивает их область.
- Боковая панель — это `<aside>`, ориентир `complementary` только когда у него есть имя, поэтому навигация внутри должна нести заголовок или nav должен быть подписан. Хост рельса сохраняет тот же элемент `aside`.
- Мобильная выдвижная панель — это зеркальный `Drawer`: он владеет модальным поведением панели, а эта рамка владеет только моментом её монтирования. Поскольку `mobile_open` управляемый, забытая обратная запись флага оставляет выдвижную панель открытой поверх контента.
- Гамбургер рисует не рамка; слот `header` получает `showHamburger` / `onHamburger`, и элемент управления, который хост там рендерит, владеет своим доступным именем (Vue: у переключателя `Header` есть собственная подпись).
- Полоса подвала зафиксирована на z-index панели инструментов. Резервирование её высоты — заполненный слот `footer` или явный `footer_height` — это то, что оставляет последние строки контента достижимыми над ней.
- Рамка не ведёт собственного управления фокусом: порядок фокуса следует за DOM (заголовок, боковая панель или выдвижная панель, контент, подвал), а ловушка фокуса выдвижной панели — единственное присутствующее модальное поведение.

## Связанные компоненты

- [AdminShell](./admin-shell.md) — эта рамка, закреплённая в режиме document, с админским каналом панели действий и без режима stage.
