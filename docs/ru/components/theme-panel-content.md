---
title: Содержимое панели темы
icon: palette
component:
  layer: layer3
  group: window-desktop
  order: 651
  parent: theme-toggle
  vue: HkThemePanelContent
  rust: ThemePanelContent
---

# ThemePanelContent Содержимое панели темы

`HkThemePanelContent` — тело меню темы, вынесенное из поповера [ThemeToggle](./theme-toggle.md): полоса цветового режима, строки пресетов и собственных тем с их слотами хоста, запись настройки и дополнительный слот после неё. Он принадлежит композиту переключателя темы, потому что поповер переключателя и каждая поверхность настроек хоста рендерят эту одну реализацию.

Во Vue он сам говорит с движком темы — `useTheme()` — синглтон, — поэтому владеющая поверхность поставляет только слоты и реагирует на два события: `request-close` (тема применена или нажата запись настройки; хост-поповер закрывает свой слой, встроенный хост это игнорирует) и `open-customize` (нажато при заданном `externalCustomize`).

### Когда его использовать

- Монтируйте его напрямую, когда хост владеет собственной страницей настроек и хочет элементы управления темой встроенно, а не за кнопкой; монтируйте [ThemeToggle](./theme-toggle.md), когда достаточно одной кнопки в шапке.
- Два модальных окна, которыми он управляет, имеют собственные страницы: [ColorSchemeDialog](./color-scheme-dialog.md) (с [ColorSchemeEditor](./color-scheme-editor.md) внутри) и [SolarLocationEditor](./solar-location-editor.md). Карточка дневного света, которая раньше жила в панели, — [SolarLocationSetting](./solar-location-setting.md).
- Поскольку диалоги телепортируются, размещать это внутри любой поверхности — выдвижной панели, вкладки настроек, поповера — безопасно.

## Импорт

```tsx
import { HkThemePanelContent, type ThemeItemScope } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;                                     // (nothing from the crate root)
use hikari_components::prelude::*;                            // ThemePanelContentProps, rsx!, VNode, Element, EventHandler
use hikari_components::theme::{ThemePanelContent, ThemeListItem, ThemeMode};
```
Компонент Rust живёт под `hikari_components::theme`. Корень крейта реэкспортирует только имена провайдера темы, поэтому ни глоб крейта, ни prelude не вносят в область видимости ни компонент, ни его типы значений; в prelude только `ThemePanelContentProps`. Блочный `use` выше — **единственное** написание, которое собирается внутри `rsx!`:

- простой `ThemePanelContent { … }` при импортах движка по умолчанию — это `error[E0425]: cannot find function, tuple struct or tuple variant` `ThemePanelContent` `in this scope`;
- `hikari_components::theme::ThemePanelContent { … }` и `theme::ThemePanelContent { … }` оба — `error: unexpected token`, потому что тег компонента в `rsx!` должен быть голым идентификатором;
- именованный импорт работает, и он должен ещё и назвать **типы значений**: `current_mode: ThemeMode` без `ThemeMode` в списке `use` — это `error[E0425]: ... not found in this scope`.

## Полоса цветового режима

Группа режима — `HkTabs` библиотеки в сегментированном режиме: `radiogroup` из «Auto», «Light» и «Dark», — и нажатие вызывает `setMode`. В режиме **auto** половины Light и Dark схлопываются в объединённую ячейку группы: пассивно выглядящую полосу солнечной высоты, показывающую глиф солнца или луны и текущую высоту в формате вроде `+32.5°`. Нажатие на эту полосу спускается в manual на ту сторону, в которую auto сейчас разрешается (день → light, ночь → dark), поэтому отдельного шага «разрешить» нет вовсе. Опции Light и Dark остаются ВКЛЮЧЁННЫМИ в режиме auto намеренно: на пути деградации, где объединённая ячейка не может отрендериться, нажатие всё равно должно вывести из auto.

Замыкающее показание на стороне Rust — чистая функция. `altitude_deg` приходит свойством, а `format_solar_altitude` делает округление ECMAScript `toFixed(1)` — до ближайшей десятой, ничьи к большей десятой, — что явно не собственное `{:.1}` Rust. Таймер повторного тика в 60 секунд и подавление нажатий в 700 ms — заботы среды выполнения хоста; зеркало без состояния не владеет ни тем ни другим.

```hikari tsx
import { HkThemePanelContent } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const panel: CSSProperties = { width: "320px" };

export default () => (
  <div style={panel}>
    <HkThemePanelContent onRequest-close={() => {}} />
  </div>
);
```

```hikari rust
use hikari_components::theme::{ThemePanelContent, ThemeMode};
rsx! {
    div { style: "width:320px",
        ThemePanelContent { current_mode: ThemeMode::System, altitude_deg: 32.46 }
    }
}
```
## Строки темы, запись настройки и дополнения

Каждая тема — стандартная строка списка (`role="listitem"`, `tabindex="0"`, `aria-current` на активной), а не кнопка: выбор — заливка строки плюс её контракт щелчка/Enter. Собственная строка несёт встроенное удаление на стандартной дорожке действий; список `rows` обёрнут в контейнер `role="list"`, чтобы анатомия строки читалась вспомогательным технологиям правильно. Запись настройки — стандартная компактная плитка добавления в конце списка, а `menu-extra` рендерится после панели.

Три слота с областью настраивают анатомию строки: `item-leading` рендерится в фиксированной ячейке значка каждой строки, `item-name-suffix` рендерится встроенно сразу после (разрешённого каталогом) имени, а `item-trailing` рендерит тихое замыкающее содержимое. Отображаемые имена разрешаются сначала через собственную карту `nameI18n` темы, а затем через `t()`, который откатывается к сырой строке для всего, что не является ключом сообщения.

`[D]` Полезная нагрузка слота различается на одно поле: `ThemeItemScope` во Vue несёт `preset` (разрешённый пресет или собственную схему); `ThemeItemScope` в Rust несёт только `id` / `name` / `is_custom`, на том основании, что у клонирования целой схемы на строку на рендер не было потребителя. `itemActions` с обеих сторон — свойство-обратный вызов, а не слот: возвраты слотов нормализовались бы в vnode, а простые объекты действий были бы уничтожены при передаче.

```hikari tsx
import { HkThemePanelContent } from "@celestia-island/hikari";
import { Plus } from "lucide-vue-next";
import type { CSSProperties } from "vue";

const panel: CSSProperties = { width: "320px" };

export default () => (
  <div style={panel}>
    <HkThemePanelContent
      v-slots={{
        "item-name-suffix": () => <Plus size={12} />,
        "menu-extra": () => <p>Display scale lives here.</p>,
      }}
      onRequest-close={() => {}}
    />
  </div>
);
```

```hikari rust
use hikari_components::theme::{ThemeListItem, ThemePanelContent, ThemeMode};
rsx! {
    div { style: "width:320px",
        ThemePanelContent {
            current_mode: ThemeMode::System,
            themes: vec![
                ThemeListItem { id: "default".to_string(), name: "Default".to_string(), is_custom: false },
                ThemeListItem { id: "custom-1".to_string(), name: "Dusk".to_string(), is_custom: true },
            ],
            current_theme: "default".to_string(),
            altitude_deg: 32.46,
        }
    }
}
```
## Два модальных окна, которыми он управляет

`externalCustomize` переключает запись настройки между встроенным [ColorSchemeDialog](./color-scheme-dialog.md) и собственной поверхностью хоста: задан — запись порождает `request-close`, а затем `open-customize`, и внутренний диалог не рендерится вовсе. Снят — нажатие записи открывает диалог; подтверждение в нём вызывает `addCustomTheme` и `setTheme` во Vue и порождает `update:scheme` (Rust: `on_scheme_update`) — применение темы остаётся за хостом.

`solarEditor` — форма записи солнечных часов «всё включено»: опция **auto** получает действие «⋯», раскрываемое при наведении, плюс пункт меню по правому щелчку, и оба открывают [SolarLocationEditor](./solar-location-editor.md), а панель порождает `solar-applied` после того, как редактор применил стратегию. Вне режима auto запись скрывается вовсе, а не сереет — солнечные часы движут тему только в auto, поэтому постоянно мёртвый аффорданс был бы хуже его отсутствия.

`[D]` Vue держит оба флага открытия в локальных ref-ах (`schemeDialogOpen`, `solarEditorOpen`) и заново засевает черновик из движка при каждом открытии; зеркало контролируемо, поэтому состояние открытия диалога, его черновик, редактируемый режим, таблицы тёмных и светлых токенов, имя и раскрытый выборщик приходят как свойства `scheme_*` и уходят через совпадающие каналы `on_scheme_*`. Поэтому повторное засевание принадлежит хосту, который владеет этими свойствами.

```hikari tsx
import { HkThemePanelContent } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const panel: CSSProperties = { width: "320px" };

export default () => (
  <div style={panel}>
    <HkThemePanelContent
      solarEditor
      externalCustomize
      onOpen-customize={() => {}}
      onSolar-applied={() => {}}
      onRequest-close={() => {}}
    />
  </div>
);
```

```hikari rust
use hikari_components::theme::{ThemePanelContent, ThemeMode};
rsx! {
    div { style: "width:320px",
        ThemePanelContent { current_mode: ThemeMode::Light, altitude_deg: -12.0 }
    }
}
```

<!-- api:start -->
## API

### Vue

**Свойства**

| Имя | Тип | По умолчанию | Обязательный |
| --- | --- | --- | --- |
| `externalCustomize` | `Boolean` | `false` | — |
| `itemActions` | <code>Function as PropType&lt;(scope: ThemeItemScope) =&gt; HkListRowAction[] &#124; undefined&gt;</code> | `undefined` | — |
| `solarEditor` | `Boolean` | `false` | — |

**События**

| Событие | Полезная нагрузка |
| --- | --- |
| `update:scheme` | `HCustomTheme` |
| `open-customize` | — |
| `request-close` | — |
| `solar-applied` | — |

### Rust

**Свойства** — `ThemePanelContent`

| Свойство | Тип | По умолчанию | Описание |
| --- | --- | --- | --- |
| `current_mode` | `ThemeMode` | `ThemeMode::System` | The stored color mode (Vue: `useTheme().currentMode`). |
| `effective_mode` | `SchemeMode` | `SchemeMode::Dark` | The side auto currently resolves to (Vue: `effectiveMode`). |
| `altitude_deg` | `f64` | `0.0` | The solar altitude in degrees, live from the host clock (the readout itself is pure — see `format_solar_altitude`). |
| `themes` | `Vec<ThemeListItem>` | `Vec::new()` | The full theme list (Vue: `allThemeList`). |
| `current_theme` | `String` | `""` | The applied theme id (Vue: `currentTheme`). |
| `external_customize` | `bool` | `false` | The host owns the customization surface (Vue: `externalCustomize`). |
| `scheme_dialog_open` | `bool` | `false` | The built-in dialog's open state (Vue: the internal `schemeDialogOpen` ref, externalized — see the header delta). |
| `scheme_draft` | `CustomTheme` | `CustomTheme::default()` | The Save payload the dialog confirms with. |
| `scheme_mode` | `SchemeMode` | `SchemeMode::Dark` | The dialog's editor pass-through (see the dialog file). |
| `scheme_dark` | `SchemeTokens` | `SchemeTokens::default()` | — |
| `scheme_light` | `SchemeTokens` | `SchemeTokens::default()` | — |
| `scheme_name` | `String` | `""` | — |
| `scheme_open_picker` | `Option<SchemeEditKey>` | `None` | — |
| `mode_extra` | `Option<Element>` | `None` | Host strip directly under the mode group (Vue: `mode-extra`). |
| `item_leading` | `Option<Callback<ThemeItemScope, Element>>` | `None` | Per-row leading cell (Vue: `item-leading`); renders for EVERY row. |
| `item_name_suffix` | `Option<Callback<ThemeItemScope, Element>>` | `None` | Per-row inline mark right after the name (Vue: `item-name-suffix`). |
| `item_trailing` | `Option<Callback<ThemeItemScope, Element>>` | `None` | Per-row trailing column (Vue: `item-trailing`); quiet CONTENT — suppresses the built-in delete lane, and clicks inside stop at the column. |
| `item_actions` | `Option<Callback<ThemeItemScope, Vec<ThemeRowAction>>>` | `None` | Per-row option-control builder (Vue: the `itemActions` callback prop — 2026-11-13 the rows ride the standard list row and the host owns the affordances on its lane). |
| `menu_extra` | `Option<Element>` | `None` | Extra menu content after the panel (Vue: `menu-extra`). |
| `solar_editor` | `Option<SolarLocationEditorProps>` | `None` | The solar editor's props (Vue: the `solarEditor` Boolean prop plus the built-in `solarEditorOpen` ref — externalized, see the header). |
| `on_open_solar` | `Option<EventHandler<()>>` | `None` | The auto option's solar entry was pressed (Vue: `solarEditorOpen = true` — the host flips `ThemePanelContentProps::solar_editor`'s `open`). |
| `on_solar_strategy_change` | `Option<EventHandler<SolarLocationStrategy>>` | `None` | A strategy tab was picked in the editor. |
| `on_solar_time_zone_change` | `Option<EventHandler<String>>` | `None` | The globe picker moved the drafted zone. |
| `on_solar_hemisphere_change` | `Option<EventHandler<SolarHemisphere>>` | `None` | The hemisphere strip picked a side. |
| `on_solar_retry_probe` | `Option<EventHandler<()>>` | `None` | The readout's retry affordance was pressed. |
| `on_solar_applied` | `Option<EventHandler<SolarLocationStrategy>>` | `None` | The editor applied a strategy (Vue: the `solar-applied` emit). |
| `on_solar_open_change` | `Option<EventHandler<bool>>` | `None` | The editor's own close channel, forwarded (Vue: the editor's `update:modelValue(false)` — the host rewrites its `solar_editor`). |
| `children` | `Element` | `(empty)` | Extension-group panels forwarded into the dialog's editor. |
| `on_mode_change` | `Option<EventHandler<ThemeMode>>` | `None` | A mode option was pressed (Vue: `setMode`). |
| `on_select_theme` | `Option<EventHandler<String>>` | `None` | A theme row was pressed (Vue: `setTheme` + `request-close` — the mirror fires `ThemePanelContentProps::on_request_close` right after this channel). |
| `on_delete_theme` | `Option<EventHandler<String>>` | `None` | A custom theme's delete was pressed (Vue: `removeCustomTheme`). |
| `on_row_action` | `Option<EventHandler<(String, String)>>` | `None` | A host action from `ThemePanelContentProps::item_actions` was pressed — `(theme_id, action_name)` (names are unique per row). |
| `on_request_close` | `Option<EventHandler<()>>` | `None` | The panel asks its surface to close (theme applied or customize pressed; a popover host closes, an inline host ignores it). |
| `on_open_customize` | `Option<EventHandler<()>>` | `None` | Customize pressed while `external_customize` (Vue: `open-customize`). |
| `on_scheme_update` | `Option<EventHandler<CustomTheme>>` | `None` | The dialog confirmed a scheme (Vue: `update:scheme` — applying it stays with the host). |
| `on_scheme_dialog_open_change` | `Option<EventHandler<bool>>` | `None` | The dialog's desired open state (Vue: the internal ref writer). |
| `on_scheme_token_change` | `Option<EventHandler<SchemeTokenEdit>>` | `None` | The dialog editor's picker-edit channel, forwarded. |
| `on_scheme_mode_change` | `Option<EventHandler<SchemeMode>>` | `None` | The dialog editor's mode channel, forwarded. |
| `on_scheme_name_change` | `Option<EventHandler<String>>` | `None` | The dialog editor's name channel, forwarded. |
| `on_scheme_picker_open_change` | `Option<EventHandler<Option<SchemeEditKey>>>` | `None` | The dialog editor's disclosure channel, forwarded. |

<!-- api:end -->
## Доступность

- Группа режима — `radiogroup` с триггерами `role="radio"`, несущими `aria-checked`; зеркало Rust добавляет доступное имя (**«Color mode»**), которое Vue опускает, на том основании, что безымянная радиогруппа — ровно то, что контракт вкладок и призван предотвращать. Хост, которому нужен побайтово vue-шный DOM, теряет это имя.
- Полоса несёт скользящий tabindex: активный триггер — единственная остановка Tab группы, остальные `-1`, достижимы стрелками. Объединённая ячейка высоты — настоящая `<button>` с `aria-label` и `title` («Auto follows the sun altitude. Press to switch to manual»), поэтому она достижима и сама себя описывает, хотя видимой подписи, кроме числа, у неё нет.
- Строки темы — `role="listitem"` внутри `role="list"`, с `aria-current="true"` на применённой теме и остановкой Tab на каждой строке. Они **не** кнопки: паритет Enter/Space живёт в обработчике keydown строки списка во Vue, а `[D]` зеркало Rust рендерит кликабельный div без этого клавиатурного моста, поэтому хост, работающий только на Rust, должен подключить Enter сам.
- Дорожка действий — именованная панель инструментов (Vue: `hikari::theme.rowActionsLabel`; Rust: «Row actions»), и каждая кнопка несёт собственные `aria-label` и `title`. Дорожка раскрывается при наведении или focus-within; `[D]` у зеркала Rust нет `matchMedia`, поэтому сенсорное меню «⋯» vue-шной версии не зеркалировано, и сенсорная оболочка раскрывает дорожку через собственный мост фокуса.
- Удаление собственной темы помечено `data-danger`; действия хоста в зеркале Rust рендерятся кнопками только с title/aria, потому что у крейта пока нет зеркала подсказок, а встроенная кнопка удаления на той стороне рендерится пустой.
- Запись настройки — настоящая `<button>` (плитка добавления), чей текст и есть доступное имя, и оба открываемых ею модальных окна — именованные диалоги — см. [ColorSchemeDialog](./color-scheme-dialog.md) и [SolarLocationEditor](./solar-location-editor.md).

## Связанные компоненты

- [ThemeToggle](./theme-toggle.md) — триггер в шапке и хром поповера, которые монтируют это содержимое по умолчанию.
