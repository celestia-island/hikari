---
title: Переключатель темы
icon: palette
component:
  layer: layer3
  group: window-desktop
  order: 650
  vue: HkThemeToggle
  rust: ThemeToggle
---

# ThemeToggle Переключатель темы

`HkThemeToggle` — элемент управления темой в шапке: одна палитро-кнопка, открывающая меню темы. Тело меню — общий [ThemePanelContent](./theme-panel-content.md), тот же компонент, который хост рендерит встроенно в собственной поверхности настроек, — а эта страница владеет только триггером и хромом поповера вокруг него.

Переключатель — **композит**. У каждого из его пяти детей есть своя страница:

- [ThemePanelContent](./theme-panel-content.md) — тело меню: полоса цветового режима, строки тем и запись настройки.
- [ColorSchemeDialog](./color-scheme-dialog.md) — модальное окно «новая собственная схема», которое открывает панель.
- [ColorSchemeEditor](./color-scheme-editor.md) — форма токенов внутри этого модального окна.
- [SolarLocationSetting](./solar-location-setting.md) — карточка местоположения дневного света для режима auto.
- [SolarLocationEditor](./solar-location-editor.md) — модальное окно стратегии, которое открывают карточка и автоопция панели.

### Когда его использовать

- Обращайтесь к нему, когда странице нужна одна кнопка, достигающая каждого решения о теме: режим light/dark/auto, пресеты и собственные темы и создание новой схемы.
- Хост, у которого уже есть страница настроек, берёт [ThemePanelContent](./theme-panel-content.md) напрямую и пропускает этот хром; панель — один и тот же компонент в обоих местах, поэтому поповер и встроенный монтаж никогда не расходятся.
- Простое переключение light/dark без списка тем — не этот компонент: за ним стоит целый движок темы.

## Импорт

```tsx
import { HkThemeToggle } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;                       // ThemeToggle
use hikari_components::prelude::*;              // ThemeToggleProps, rsx!, VNode
use hikari_components::theme::ThemeToggle;      // needed inside `rsx!` — see below
```
Компонент Rust — обычная функция, `ThemeToggle(ThemeToggleProps { … })`, и его тип свойств `ThemeToggleProps` **есть** в prelude. Недостижим сам компонент: `ThemeToggle` объявлен в `hikari_components::theme`, а корень крейта реэкспортирует только имена *провайдера* темы (`ThemeProvider`, `use_theme`, …), не компоненты темы. Ни глоб крейта, ни prelude не вносят его в область видимости. Два написания там не работают, и оба — ошибки, а не предупреждения:

```text
error[E0425]: cannot find function, tuple struct or tuple variant `ThemeToggle` in this scope
```
для простого `ThemeToggle { … }` при собственных импортах движка, и

```text
error: unexpected token
```
для `hikari_components::theme::ThemeToggle { … }` и для `theme::ThemeToggle { … }` — макрос `rsx!` принимает голый идентификатор как тег компонента, никогда путь. Единственное написание, которое собирается, — **блочный `use` внутри блока**, и его несёт каждый пример Rust ниже.

## Один триггер и что он открывает

Триггер — стандартная ghost-кнопка-значок (`HkIconButton`, размер из лестницы хрома) с глифом палитры; его единственная работа — открывать меню — переключение режима живёт внутри меню. Он несёт `aria-haspopup="menu"`, `aria-expanded`, отражающий состояние меню, доступное имя из ключа i18n `hikari::theme.themes` («Themes») и ту же строку как нативный `title`. Класс `s-theme-toggle-btn` — стабильный крючок потребителя и тестов и собственного CSS не несёт.

Меню — `HPopover`, привязанный к триггеру: `popoverPlacement` по умолчанию `bottom-end`, а `sheetOnMobile` превращает его в нижнюю шторку ниже мобильной точки перелома с тем же заголовком. Внутри сидит `HkThemePanelContent`, с пересланными `externalCustomize` и `itemActions` и сквозь переданными слотами панели `mode-extra`, `item-leading`, `item-name-suffix`, `item-trailing` и `menu-extra` — переключатель не рендерит собственной строки темы.

`[D]` Две стороны различаются тем, где живёт состояние открытия. Vue держит приватный ref `menuOpen` и выставляет `closeMenu()`; зеркало Rust **контролируемо**: `open` — свойство, и каждое намерение — нажатие триггера, закрытие поповера по подложке/Escape и `request-close` панели (тема применена или нажато Customize) — вливается в `on_open_change(bool)`. Девятка Rust ещё и убирает с триггера `aria-haspopup` / `aria-expanded` / `title`, потому что у зеркалированного `IconButton` нет сквозной передачи атрибутов; выживает только его `aria-label`. Это дефект против vue-шного контракта доступности, а не выбор дизайна, и он снова перечислен в разделе о доступности.

```hikari tsx
import { HkThemeToggle } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", alignItems: "center", gap: "12px", width: "320px" };

export default () => (
  <div style={row}>
    <HkThemeToggle />
    <span>A single palette trigger; the menu holds the mode strip and the theme list.</span>
  </div>
);
```

```hikari rust
use hikari_components::theme::ThemeToggle;
rsx! {
    div { style: "display:flex;align-items:center;gap:12px;width:320px",
        ThemeToggle { open: false, is_desktop: true }
        span { "A single palette trigger; the menu holds the mode strip and the theme list." }
    }
}
```
## Контролируемое меню и каналы хоста

Поскольку состояние открытия в Rust — свойство, снимок честен в обе стороны: с `open: false` триггер рендерится один, а тела меню нет в дереве; с `open: true` рендерятся поповер, панель и встроенный диалог схемы. `is_desktop` выбирает ступень триггера на лестнице хрома (`ghost/32` на широких экранах, `ghost/28` ниже) — у крейта нет живого измерения точки перелома, поэтому хост решает, какое значение передать.

`anchor` — измеренный прямоугольник триггера как `PopoverAnchorRect`. Vue передаёт `HPopover` живой ref элемента; зеркало не может, потому что зеркалированный `IconButton` не несёт канала element-id, поэтому хост измеряет и передаёт его через `feedback::popover::anchor_rect_from_element_id`. Без привязки поповеру некуда указывать.

Каждое намерение панели перепорождается под более плоским именем: `on_mode_change`, `on_select_theme`, `on_delete_theme`, `on_scheme_update` (vue-шный `update:scheme`, порождаемый после того, как собственное Save диалога уже попросило закрыться), `on_open_customize` и четыре канала редактора диалога (`on_scheme_dialog_open_change`, `on_scheme_token_change`, `on_scheme_mode_change`, `on_scheme_name_change`, `on_scheme_picker_open_change`). Применение темы — `addCustomTheme` + `setTheme` во Vue — шаг хоста с обеих сторон.

```hikari tsx
import { HkThemeToggle } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", alignItems: "center", gap: "12px", width: "320px" };

export default () => (
  <div style={row}>
    <HkThemeToggle popoverPlacement="bottom-start" />
  </div>
);
```

```hikari rust
use hikari_components::theme::ThemeToggle;
rsx! {
    div { style: "display:flex;align-items:center;gap:12px;width:320px",
        ThemeToggle { open: false, is_desktop: true, popover_placement: PopoverPlacement::BottomStart }
    }
}
```
## Размещение собственной поверхности настройки

`externalCustomize` — аварийный выход: когда он задан, запись «Customize» порождает `open-customize` и закрывает меню (в этом порядке) вместо открытия встроенного [ColorSchemeDialog](./color-scheme-dialog.md), и внутренний диалог не рендерится вовсе. Компонент Vue дополнительно выставляет `closeMenu()`, чтобы содержимое хоста, живущее *внутри* меню, — аффорданс строки, открывающий окно второго уровня, — могло закрыть ту форму, в которой находится меню: десктопный поповер или мобильную шторку.

Три слота на строку остаются настраиваемыми хостом: `item-leading` рендерится в фиксированной ячейке значка каждой строки, чтобы имена оставались выровненными, `item-name-suffix` рендерится встроенно сразу после разрешённого имени, а `item-trailing` рендерит тихое замыкающее содержимое (бейджи, метки). Сами аффордансы строки живут на стандартной дорожке действий; `itemActions` — **свойство**-обратный вызов, а не слот, потому что Vue нормализовал бы возвраты слота в vnode и уничтожил бы простые объекты действий.

```hikari tsx
import { HkThemeToggle } from "@celestia-island/hikari";
import { Sun, Palette } from "lucide-vue-next";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", alignItems: "center", gap: "12px", width: "320px" };

export default () => (
  <div style={row}>
    <HkThemeToggle
      externalCustomize
      onOpen-customize={() => {}}
      v-slots={{
        "item-leading": () => <Palette size={14} />,
        "item-trailing": () => <Sun size={14} />,
      }}
    />
  </div>
);
```

```hikari rust
use hikari_components::theme::{ThemeItemScope, ThemeToggle};

rsx! {
    div { style: "display:flex;align-items:center;gap:12px;width:320px",
        ThemeToggle {
            external_customize: true,
            item_leading: Some(Callback::new(|_scope: ThemeItemScope| rsx! { span { "◆" } })),
            item_trailing: Some(Callback::new(|_scope: ThemeItemScope| rsx! { span { "☼" } })),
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
| `popoverPlacement` | `String as PropType<PopupPlacement>` | `"bottom-end"` | — |
| `externalCustomize` | `Boolean` | `false` | — |
| `itemActions` | <code>Function as PropType&lt;(scope: ThemeItemScope) =&gt; HkListRowAction[] &#124; undefined&gt;</code> | `undefined` | — |

**События**

| Событие | Полезная нагрузка |
| --- | --- |
| `update:scheme` | `HCustomTheme` |
| `open-customize` | — |

### Rust

**Свойства** — `ThemeToggle`

| Свойство | Тип | По умолчанию | Описание |
| --- | --- | --- | --- |
| `open` | `bool` | `false` | Controlled menu state (Vue: the internal `menuOpen` ref — see the header delta). |
| `popover_placement` | `PopoverPlacement` | `PopoverPlacement::BottomEnd` | Popover placement (Vue: `popoverPlacement`, default bottom-end). |
| `is_desktop` | `bool` | `false` | Wide-screen rung of the chrome size ladder (Vue: `useChromeActionSize`). |
| `anchor` | `Option<PopoverAnchorRect>` | `None` | The trigger's measured rect, host-supplied (see the header delta). |
| `current_mode` | `ThemeMode` | `ThemeMode::System` | — |
| `effective_mode` | `crate::theme::color_scheme_editor::SchemeMode` | `SchemeMode::Dark` | — |
| `altitude_deg` | `f64` | `0.0` | — |
| `themes` | `Vec<ThemeListItem>` | `Vec::new()` | — |
| `current_theme` | `String` | `""` | — |
| `external_customize` | `bool` | `false` | The host owns the customization surface (Vue: `externalCustomize`) — the toggle forwards it and re-emits `open-customize`. |
| `scheme_dialog_open` | `bool` | `false` | — |
| `scheme_draft` | `crate::theme::color_scheme_editor::CustomTheme` | `crate::theme::color_scheme_editor::CustomTheme::default()` | — |
| `scheme_mode` | `crate::theme::color_scheme_editor::SchemeMode` | `SchemeMode::Dark` | — |
| `scheme_dark` | `crate::theme::color_scheme_editor::SchemeTokens` | `crate::theme::color_scheme_editor::SchemeTokens::default()` | — |
| `scheme_light` | `crate::theme::color_scheme_editor::SchemeTokens` | `crate::theme::color_scheme_editor::SchemeTokens::default()` | — |
| `scheme_name` | `String` | `""` | — |
| `scheme_open_picker` | `Option<crate::theme::color_scheme_editor::SchemeEditKey>` | `None` | — |
| `mode_extra` | `Option<Element>` | `None` | — |
| `item_leading` | `Option<Callback<ThemeItemScope, Element>>` | `None` | — |
| `item_name_suffix` | `Option<Callback<ThemeItemScope, Element>>` | `None` | — |
| `item_trailing` | `Option<Callback<ThemeItemScope, Element>>` | `None` | — |
| `menu_extra` | `Option<Element>` | `None` | — |
| `children` | `Element` | `(empty)` | — |
| `solar_editor` | `Option<crate::layout::solar_location_setting::SolarLocationEditorProps>` | `None` | The solar editor, forwarded verbatim to the panel. |
| `on_open_change` | `Option<EventHandler<bool>>` | `None` | The menu asks to open/close (the trigger press, the popover's own backdrop/Esc close, and the panel's request-close all funnel here). |
| `on_scheme_update` | `Option<EventHandler<crate::theme::color_scheme_editor::CustomTheme>>` | `None` | A theme was applied (Vue: `update:scheme` — re-emitted from the panel's dialog confirm). |
| `on_open_customize` | `Option<EventHandler<()>>` | `None` | Customize pressed while `external_customize` (Vue: `open-customize`). |
| `on_mode_change` | `Option<EventHandler<ThemeMode>>` | `None` | Mode option pressed, forwarded to the panel. |
| `on_select_theme` | `Option<EventHandler<String>>` | `None` | Theme row pressed, forwarded. |
| `on_delete_theme` | `Option<EventHandler<String>>` | `None` | Custom theme delete pressed, forwarded. |
| `on_scheme_dialog_open_change` | `Option<EventHandler<bool>>` | `None` | The built-in dialog's desired open state, forwarded. |
| `on_scheme_token_change` | `Option<EventHandler<crate::theme::color_scheme_editor::SchemeTokenEdit>>` | `None` | The dialog editor's channels, forwarded. |
| `on_scheme_mode_change` | `Option<EventHandler<crate::theme::color_scheme_editor::SchemeMode>>` | `None` | — |
| `on_scheme_name_change` | `Option<EventHandler<String>>` | `None` | — |
| `on_scheme_picker_open_change` | `Option<EventHandler<Option<crate::theme::color_scheme_editor::SchemeEditKey>>>` | `None` | — |
| `on_open_solar` | `Option<EventHandler<()>>` | `None` | The auto option's solar entry was pressed (host flips `open`). |
| `on_solar_strategy_change` | `Option<EventHandler<crate::layout::solar_location_setting::SolarLocationStrategy>>` | `None` | — |
| `on_solar_time_zone_change` | `Option<EventHandler<String>>` | `None` | — |
| `on_solar_hemisphere_change` | `Option<EventHandler<crate::layout::solar_location_setting::SolarHemisphere>>` | `None` | — |
| `on_solar_retry_probe` | `Option<EventHandler<()>>` | `None` | — |
| `on_solar_applied` | `Option<EventHandler<crate::layout::solar_location_setting::SolarLocationStrategy>>` | `None` | — |
| `on_solar_open_change` | `Option<EventHandler<bool>>` | `None` | — |

<!-- api:end -->
## Доступность

- Триггер берёт доступное имя из `hikari::theme.themes` («Themes») и является настоящей `<button>`, поэтому это одна остановка Tab, активируемая Enter и Space.
- Vue метит триггер `aria-haspopup="menu"` и держит `aria-expanded` в шаге с открытым состоянием, а имя зеркалирует в нативный `title`. `[D]` Зеркало Rust отбрасывает все три атрибута — зеркалированный `IconButton` не выставляет сквозной передачи атрибутов, поэтому в DOM доходит только `aria-label`. На стороне Rust меню объявляется обычной кнопкой, чьё состояние никогда не меняется; шапка `theme_toggle.rs` записывает это как дельту, к которой стоит вернуться, когда у `IconButton` появится канал атрибутов.
- Тело меню — собственный контракт панели, а не переключателя: его полоса режима — именованная радиогруппа, его строки темы — элементы `role="listitem"` с `aria-current` на активной, а его дорожка действий — именованная панель инструментов. См. [ThemePanelContent](./theme-panel-content.md).
- На телефонах поповер становится нижней шторкой с тем же заголовком, поэтому поверхность сохраняет одно имя во всех факторах формы; отдельного мобильного триггера, которому нужно имя, нет.
- `closeMenu()` во Vue — программный аффорданс, а не объявляемый элемент управления: хост, закрывающий меню изнутри него, сам двигает фокус, потому что переключатель не подключает возврат фокуса.

## Связанные компоненты

- [ThemePanelContent](./theme-panel-content.md) — тело меню, которое оборачивает этот хром, и компонент, который стоит монтировать встроенно, когда хост владеет собственной поверхностью настроек.
