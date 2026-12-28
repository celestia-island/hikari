---
title: Административная оболочка
icon: layout-panel-left
component:
  layer: layer3
  group: page-scaffold
  order: 700
  vue: HkAdminShell
  rust: AdminShell
---

# AdminShell Административная оболочка

`HkAdminShell` — это административная сторона обобщённой оболочки библиотеки: рама на всю высоту с полосой заголовка, необязательной боковой панелью для десктопа (или выдвижной панелью на мобильных), прокручиваемым регионом контента со своим внутренним отступом и закреплённой полосой нижней части для строки состояния. Это тонкая обёртка над `HkFaceShell` в режиме **document** — вся структура живёт во внутренней оболочке, а этот компонент добавляет ровно одну вещь: канал панели действий, который читает слот заголовка.

- Используй его, когда консольной странице нужна вся описанная рама: оформление сверху, навигация сбоку, одна прокручиваемая область контента, полоса состояния внизу.
- Сторона, которая владеет своей панелью действий, или канвас / 3D-сцена, которая сама управляет жизненным циклом контента, вместо этого используют `FaceShell` напрямую — именно поэтому режим сцены здесь не является prop.
- Полосы внутри рамы — обычные компоненты: слот `header` обычно содержит `AdminHeader`, слот `footer` обычно содержит `StatusBar`, а боковая панель содержит любую навигацию, которую использует консоль.

## Импорт

```tsx
import { HkAdminShell, HkAdminHeader, HkStatusBar } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // AdminShell, AdminShellProps, FaceShellRailStyle, ContentMode enum
use hikari_components::prelude::*; // rsx!, VNode, VElement, event_handler
```

`HkAdminShell` и `HkFaceShell` оба лежат в барреле Vue вместе с типами полезной нагрузки слотов (`HkFaceShellSlots`, `HkFaceShellHeaderSlot`, …), относительно которых обёртка хоста может типизировать себя. На стороне Rust `AdminShell` — компонент **корня крейта**, а его props предзагружены в prelude, поэтому работает запись в блоке `rsx!`. Его модуль также реэкспортирует внутреннюю оболочку (`FaceShell`, `FaceShellProps`, `FaceShellContentMode`, `FaceShellRailStyle`) и вспомогательные функции сканирования внутренних отступов, повторяя то, что модуль Vue экспортирует из того же места.

## Рамы, слоты и единственное, что добавляет обёртка

Рама принадлежит внутренней оболочке: полоса заголовка, тело-строка, вмещающее боковую панель и прокручиваемый основной регион, и закреплённая полоса нижней части, которую заполняет хост. Её слоты — `header`, `sidebar`, `user_panel` (нижняя часть выдвижной панели), `content`, `footer` и `overlays`. В Vue каждый слот — это функция со своей областью видимости: `header` получает `isDesktop`, `showHamburger`, `compact`, `onHamburger`, `onOpenDrawer` и (через эту обёртку) `actions`; `sidebar` получает `collapsed` / `onNavigate` и на копии в выдвижной панели — `inDrawer`. В зеркале слот — это `Element`, поэтому хост читает плотность из своих собственных props и закрывает выдвижную панель через `on_mobile_open_change(false)`, а не через внедрённый `onNavigate`.

Что добавляет обёртка Vue — это панель действий: она вызывает `provideActionBar()` и передаёт зарегистрированные действия слоту заголовка в виде плоского списка vnode в порядке слотов. **[D]** Этот канал невозможно зеркалировать — хранилище provide/inject в этом релизе tairitsu является хуком со своей областью рендеринга — поэтому зеркальный слот `header` не получает параметра `actions`, и хост на Rust передаёт свой кластер действий прямо в собственный элемент заголовка. Центральная зона — та же история с другой стороны: оболочка Vue читает панель, предоставленную выше, и ретранслирует `center`, тогда как зеркало просто принимает `center` в `AdminHeader`.

```hikari tsx
import { HkAdminShell, HkAdminHeader, HkStatusBar } from "@celestia-island/hikari";

export default () => (
  <HkAdminShell
    sidebarWidth="224px"
    contentPadding="1.5rem"
    contentKey="overview"
    v-slots={{
      header: () => <HkAdminHeader title="Overview" username="ada" userEmail="ada@example.com" />,
      sidebar: ({ collapsed }: { collapsed: boolean; onNavigate: () => void }) => (
        <nav>{collapsed ? <ul><li><a href="#overview">O</a></li></ul> : <ul><li><a href="#overview">Overview</a></li></ul>}</nav>
      ),
      content: () => <p>Nine providers, two degraded.</p>,
      footer: () => <HkStatusBar version="0.12.3" connectionStatus="connected" />,
    }}
  />
);
```

```hikari rust
fn console_shell() -> VNode {
    let header = tairitsu_vdom::VElement::new("h1").child(VNode::Text(VText::new("Overview")));
    let content = tairitsu_vdom::VElement::new("p").child(VNode::Text(VText::new("Nine providers, two degraded.")));
    let shell = AdminShell(AdminShellProps {
        header: Some(VNode::Element(Box::new(header))),
        content: VNode::Element(Box::new(content)),
        content_key: Some("overview".to_string()),
        sidebar_width: "224px".to_string(),
        ..Default::default()
    });
    tairitsu_vdom::VNode::Fragment(vec![shell])
}
rsx! { div { {console_shell()} } }
```

Обе карточки описывают одну и ту же раму. Карточка Vue отдаёт заголовок компоненту `HkAdminHeader`, а нижнюю часть — `HkStatusBar`, потому что эти компоненты и предназначены для соответствующих полос; карточка Rust сохраняет те же границы слотов с помощью обычной разметки, поскольку каждый слот в зеркале — просто элемент.

## Контракт управляемого состояния

Оболочка Vue держит флаг мобильной выдвижной панели и механику рельса (задержку подглядывания, льготный период, закрепление) внутри компонента. Зеркало не может — сигналы с привязкой к экземпляру перераспределяются при каждом рендере в этом релизе tairitsu — поэтому всё, что внутренняя оболочка раньше хранила, здесь является **управляемым prop**: `mobile_open` с `on_mobile_open_change`, `sidebar_rail_style` с `on_sidebar_rail_style_change`, `peeking`, `pinning`, а также `viewport_width`, подаваемый хостом. Указательные и клавиатурные границы рельса выходят наружу как `on_rail_pointer_enter` / `_leave` / `_move` и `on_rail_keydown`, поэтому хост, которому нужно поведение подглядывания при наведении, реализует конечный автомат, а не форкает раму.

Два размерных prop важны для каждого хоста: `viewport_width` (по умолчанию `0.0`, что означает «ещё не измерено» и читается как десктоп, чтобы первый рендер никогда не мигал выдвижной панелью) и `mobile_breakpoint` (по умолчанию `1024`). Внутренняя оболочка решает, десктоп или выдвижная панель, по этой паре, а сторона Vue вместо этого измеряет живое окно и запирает первый рендер на десктопе, чтобы SSR и hydration совпадали.

```hikari tsx
import { HkAdminShell } from "@celestia-island/hikari";
import { ref } from "vue";

const drawerOpen = ref(false);
const rail = ref<"expanded" | "rail">("expanded");

export default () => (
  <HkAdminShell
    sidebarCollapsible
    sidebarCollapsedWidth="56px"
    sidebarRailStyle={rail.value}
    mobileBreakpoint={768}
    v-slots={{
      header: ({ showHamburger, onHamburger }: { showHamburger: boolean; onHamburger: () => void }) =>
        showHamburger ? <button type="button" onClick={onHamburger}>Menu</button> : <h1>Members</h1>,
      sidebar: ({ collapsed }: { collapsed: boolean }) => <nav>{collapsed ? "rail" : "Members"}</nav>,
      userPanel: () => <p>ada</p>,
      content: () => <p>1,204 members.</p>,
    }}
  />
);
```

```hikari rust
fn collapsible_shell() -> VNode {
    let content = tairitsu_vdom::VElement::new("p").child(VNode::Text(VText::new("1,204 members.")));
    let shell = AdminShell(AdminShellProps {
        sidebar_collapsible: true,
        sidebar_collapsed_width: "56px".to_string(),
        sidebar_rail_style: FaceShellRailStyle::Expanded,
        mobile_breakpoint: 768.0,
        viewport_width: 1280.0,
        content: VNode::Element(Box::new(content)),
        ..Default::default()
    });
    tairitsu_vdom::VNode::Fragment(vec![shell])
}
rsx! { div { {collapsible_shell()} } }
```

Стиль рельса и флаг выдвижной панели — это то, что записывает обратно хост; ничего в раме их не сохраняет, поэтому консоль, которая помнит состояние сворачивания между перезагрузками, хранит значение сама. Карточка Vue привязывает `sidebarRailStyle` как односторонний prop. Канал объявляется и испускается внутренней оболочкой, а не этой обёрткой, поэтому слушатель, написанный на `HkAdminShell`, не проходит проверку типов (vue-tsc отвергает `onUpdate:sidebarRailStyle` там с сообщением «does not exist on type …»). Хост, которому нужно, чтобы переключение было услышано, обращается к внутренней оболочке и её каналу либо оставляет обёртку и трактует prop как состояние, которое устанавливает сам; зеркало записывает то же разделение как prop плюс `on_sidebar_rail_style_change`.

## Режим контента, внутренние отступы и отличия стороны

Обёртка объявляет prop `contentMode`, хотя административная сторона по определению работает в режиме document: объявление существует, чтобы случайный атрибут `content-mode="stage"` не мог провалиться во внутреннюю оболочку (где он *является* prop) и молча перевернуть раму. В зеркале такого prop нет вообще — проекция закрепляет `content_mode` как document — это та же гарантия, но более надёжным путём.

`contentPadding` применяется к внутренней обёртке, а не к контейнеру прокрутки, поэтому тени карточек никогда не обрезаются по краям вьюпорта. `contentBleedOnMobile` — это включаемый на уровне страницы вариант для страниц-канвасов: ниже точки перелома горизонтальная половина внутреннего отступа отбрасывается, а вертикальный зазор сохраняется, и строка с внутренним отступом, которую сканер не может безопасно переписать (отдельное CSS-ключевое слово, комментарий, экранирование обратной косой чертой, `!important`, несбалансированные функции или кавычки), откатывается к значению дословно, а не рискует объявлением, которое браузер отбросил бы целиком. `contentKey` прогоняет контент через семейный кроссфейд, чтобы смена страницы растворялась, а не обрывалась жёстким переключением.

**[D]** Описанные отличия, кратко: `sidebarPeekDelay` и `sidebarPeekGrace` выведены из употребления вместе с автоматом подглядывания (переданное значение в миллисекундах ничего бы не настроило, потому что таймеры ожидания живут в `useSidebarRail`, который не зеркалирован); канал панели действий исчез, как описано выше; `onSidebarRailStyleChange` сохраняет свой смысл через обёртку; а `contentMode` не является prop, потому что эта сторона *и есть* режим document. Рама также несёт собственные `data-*`-хуки оболочки — `data-shell-booting` существует в Vue для шлюза точки перелома до монтирования и не имеет смысла в зеркале, где ширина является prop с первого рендера.

```hikari rust
fn document_shell() -> VNode {
    let body = tairitsu_vdom::VElement::new("p").child(VNode::Text(VText::new("Members list.")));
    let shell = AdminShell(AdminShellProps {
        content_padding: Some("2rem".to_string()),
        content_bleed_on_mobile: true,
        footer_height: Some("var(--s-footer-height)".to_string()),
        content: VNode::Element(Box::new(body)),
        ..Default::default()
    });
    tairitsu_vdom::VNode::Fragment(vec![shell])
}
rsx! { div { {document_shell()} } }
```

Карточка подключает страницу, близкую к канвасу, к мобильному выносу и явно резервирует высоту полосы нижней части — это и есть случай «хост закрепляет свою собственную закреплённую полосу вне рамы», для которого существует prop. Без слота footer и без prop ничего не резервируется.

НЕ переданный `contentPadding` отдаёт геометрию адаптивному отступу содержимого внутренней оболочки — боковые поля, следующие за окном, и рейка перетаскивания на каждом крае; см. [FaceShell](./face-shell.md). Явный `contentPadding` остаётся дословным вердиктом хоста и не рисует никакого chrome; абзацы выше описывают явную форму.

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
| `contentPadding` | `String` | `undefined` | — |
| `contentPaddingAdjustable` | `Boolean` | `true` | — |
| `contentKey` | <code>[String, Number] as PropType&lt;string &#124; number &#124; null&gt;</code> | `null` | — |
| `contentBleedOnMobile` | `Boolean` | `false` | — |
| `contentMode` | <code>String as PropType&lt;"document" &#124; "stage"&gt;</code> | `"document"` | — |

### Rust

**Свойства** — `AdminShell`

| Свойство | Тип | По умолчанию | Описание |
| --- | --- | --- | --- |
| `sidebar_collapsed` | `bool` | `false` | Hide the desktop sidebar entirely (forwarded). |
| `sidebar_width` | `String` | `"224px".to_string()` | Full sidebar width (Vue default `"224px"`). |
| `sidebar_collapsible` | `bool` | `false` | Opt into the desktop icon-rail capability (forwarded). |
| `sidebar_collapsed_width` | `String` | `"56px".to_string()` | Layout width of the icon rail (Vue default `"56px"`). |
| `sidebar_rail_style` | `FaceShellRailStyle` | `FaceShellRailStyle::Expanded` | CONTROLLED rail state channel (Vue: `v-model:sidebar-rail-style`). |
| `on_sidebar_rail_style_change` | `Option<EventHandler<FaceShellRailStyle>>` | `None` | Fires with the style the rail toggle asks for (Vue: `update:sidebarRailStyle`, forwarded straight through this wrapper). |
| `peeking` | `bool` | `false` | CONTROLLED peek state (forwarded). |
| `pinning` | `bool` | `false` | CONTROLLED pin window (forwarded). |
| `mobile_breakpoint` | `f64` | `1024.0` | Viewport width at which the desktop layout takes over (Vue default 1024). |
| `viewport_width` | `f64` | `0.0` | Live viewport width, fed by the host (`0.0` = not measured yet). |
| `footer_height` | `Option<String>` | `None` | Height reserved under the scroll body for a fixed status-bar band (injection-driven, see `FaceShellProps::footer_height`). |
| `nav_title` | `Option<String>` | `None` | Accessible name for the mobile nav drawer (NOT a visible title — the drawer renders headerless; this feeds `aria-label` and the back-stack breadcrumb, mirroring HkFaceShell's `nav_title`). |
| `drawer_panel_class` | `Option<String>` | `None` | Extra class for the mobile nav drawer's panel. |
| `content_padding` | `Option<String>` | `None` | Content-area padding inside the scroll viewport. |
| `content_padding_adjustable` | `bool` | `true` | The responsive gutter's drag rails (Vue-runtime chrome; declared for prop parity — see `FaceShellProps::content_padding_adjustable`). |
| `content_key` | `Option<String>` | `None` | Identity of the content page on stage (`Some` runs the crossfade). |
| `content_bleed_on_mobile` | `bool` | `false` | Canvas page opt-in: drop the phone side gutters (see FaceShell). |
| `scroll_scope` | `bool` | `true` | Render the composed view's scroll-scope markers (forwarded; see `FaceShellProps::scroll_scope`). |
| `mobile_open` | `bool` | `false` | CONTROLLED mobile drawer state. |
| `header` | `Option<Element>` | `None` | Header region (Vue: the `header` slot — no `actions` param, see the file header). |
| `sidebar` | `Option<Element>` | `None` | Nav content: desktop sidebar + mobile drawer body. |
| `user_panel` | `Option<Element>` | `None` | Drawer footer content (Vue: `userPanel`). |
| `content` | `Element` | `(empty)` | The content slot. |
| `footer` | `Option<Element>` | `None` | Fixed status-bar band. |
| `overlays` | `Option<Element>` | `None` | Floating layers rendered last. |
| `on_mobile_open_change` | `Option<EventHandler<bool>>` | `None` | Fires with the desired mobile drawer state (Vue: the drawer's `update:modelValue` and the slots' `onNavigate` / `onOpenDrawer`). |
| `on_rail_pointer_enter` | `Option<EventHandler<PointerEvent>>` | `None` | Pointer entered the rail host (Vue: the peek machine's enter edge). |
| `on_rail_pointer_leave` | `Option<EventHandler<PointerEvent>>` | `None` | Pointer left the rail host. |
| `on_rail_pointer_move` | `Option<EventHandler<PointerEvent>>` | `None` | Pointer moved over the rail host. |
| `on_rail_keydown` | `Option<EventHandler<KeyboardEvent>>` | `None` | Key pressed on the rail host (Vue: Escape closes the peek). |

<!-- api:end -->

## Доступность

- Рама рендерит настоящие элементы `header`, `main` и `footer` вокруг регионов, которые она составляет, поэтому полосы становятся ориентирами `banner` / `main` / `contentinfo`, когда оболочка является макетом верхнего уровня страницы; вложение её внутрь статьи ограничивает их областью.
- Боковая панель — это `<aside>` (или обёртка-хост рельса вокруг неё) — ориентир `complementary` только когда он имеет имя, поэтому навигация внутри него должна начинаться с заголовка, а сам nav должен нести метку.
- Мобильная выдвижная панель — настоящий `Drawer` со своим собственным поведением фокуса и закрытия; рама лишь решает, когда его монтировать. `mobile_open` управляется хостом, поэтому хост, забывший записать флаг обратно, оставляет выдвижную панель открытой за затемнением.
- Гамбургер, который рендерит слот заголовка, приходит из собственного элемента управления слота (`showHamburger`) — рама его не рисует, поэтому доступное имя переключателя — ответственность заголовка (`AdminHeader` предоставляет его для своей кнопки).
- Полоса нижней части имеет `position: fixed` с z-index панели инструментов, поэтому контент, прокрученный под неё, визуально перекрыт; резервирование высоты полосы (заполненный слот `footer` или явный `footer_height`) — вот что сохраняет доступность последних строк.

## Связанные компоненты

- [AdminHeader](./admin-header.md) — верхняя панель из трёх зон, которая кладётся в слот `header` этой оболочки, с мобильным гамбургером и выпадающим списком пользователя.
