---
title: Диалог цветовой схемы
icon: swatch-book
component:
  layer: layer3
  group: window-desktop
  order: 652
  parent: theme-toggle
  vue: HColorSchemeDialog
  rust: ColorSchemeDialog
---

# ColorSchemeDialog Диалог цветовой схемы

`HColorSchemeDialog` — это модальное окно «Edit scheme»: тонкая обёртка, которой принадлежит только оформление окна — заголовок, подвал с Decline / Save и жизненный цикл открытие → повторное заполнение → сохранение — вокруг [ColorSchemeEditor](./color-scheme-editor.md), а форма токенов — это уже он. Диалог относится к составному компоненту theme-toggle, потому что панель открывает его из своего пункта настройки.

Подтверждение испускает `confirm` с `HCustomTheme` (структурно это `CustomThemePreset`); вызывающая сторона сохраняет её через `useTheme().addCustomTheme()` и применяет через `setTheme()`. Диалог сам тему никогда не применяет.

### Когда использовать

- Пункт настройки в [ThemePanelContent](./theme-panel-content.md) — обычный путь сюда; монтировать диалог напрямую стоит только тогда, когда у хоста есть собственный вход «новая схема».
- Хост, который хочет разместить форму в своей панели или вкладке, пропускает эту обёртку и монтирует [ColorSchemeEditor](./color-scheme-editor.md).
- Рамка окна — общее модальное окно библиотеки, [Modal](./modal.md), — поэтому удержание фокуса, обработка Escape и стек окон входят в его контракт, а не в контракт этой страницы.

## Импорт

```tsx
import { HColorSchemeDialog, type HCustomTheme } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;                        // (nothing from the crate root)
use hikari_components::prelude::*;               // ColorSchemeDialogProps, rsx!, VNode
use hikari_components::theme::ColorSchemeDialog; // the component lives under `theme`
```

Rust-компонент — `ColorSchemeDialog(ColorSchemeDialogProps { … })`, объявлен в `hikari_components::theme`. Корень crate реэкспортирует только имена провайдера темы, а prelude — только типы свойств, поэтому блочный `use` снова оказывается единственным написанием, которое компилируется внутри `rsx!`: голый тег даёт `error[E0425]: cannot find function, tuple struct or tuple variant`, а и `theme::ColorSchemeDialog { … }`, и `hikari_components::theme::ColorSchemeDialog { … }` дают `error: unexpected token`, потому что тег компонента должен быть голым идентификатором. `ColorSchemeDialogProps` входит в prelude, а тип полезной нагрузки `CustomTheme` реэкспортируется из диалога точно так же, как Vue реэкспортирует из него `HCustomTheme`.

## Жизненный цикл: открытие, повторное заполнение, сохранение

Открытие управляется `modelValue` (обязательным на стороне Vue). Каждый раз, когда значение переходит из закрытого в открытое, Vue вызывает `reset()` редактора, поэтому форма отражает текущий действующий режим и текущие предзаполнения — `initialDark`, `initialLight` и `initialGroups`, каждое по умолчанию берётся из схемы штатного пресета по умолчанию и из групповых значений по умолчанию реестра. Закрытие **не** сбрасывает; сбрасывает следующее открытие.

Сохранение запрашивает у редактора черновик (`getDraft()`), испускает его как `confirm` и затем закрывает себя (`update:modelValue(false)`) — именно в таком порядке. Если ссылки на редактор нет, `handleConfirm` возвращается без испускания и без закрытия — это реальный крайний случай только если редактор не смонтировался.

`[D]` Rust-зеркало управляется целиком извне: внутреннего черновика, который можно прочитать, нет, поэтому полезной нагрузкой сохранения служит **свойство** `draft` — снимок, который хост собрал из потока изменений редактора, — а каждое намерение редактора (`on_token_change`, `on_mode_change`, `on_name_change`, `on_picker_open_change`) пробрасывается без изменений. Наблюдатель повторного заполнения при открытии принадлежит хосту; чистая половина — это `color_scheme_editor::scheme_editor_reset`, а помощник по формированию id — `color_scheme_editor::custom_theme_id`.

```hikari tsx
import { HColorSchemeDialog } from "@celestia-island/hikari";

export default () => (
  <HColorSchemeDialog modelValue onUpdate:modelValue={() => {}} onConfirm={() => {}} />
);
```

```hikari rust
use hikari_components::theme::ColorSchemeDialog;
rsx! {
    div { style: "width:420px",
        ColorSchemeDialog { open: true, theme_name: "Dusk".to_string() }
    }
}
```

## Рамка, заголовок и подвал

Окно использует общую модальную рамку с заголовком "Edit scheme" и шириной `36rem`; на телефоне эта рамка, как и любое другое модальное окно, закрепляется снизу как нижний лист. В подвале ровно два действия — **Decline** (secondary) и **Save** (primary), именно в таком порядке. В Vue оба собираются на месте из ключей i18n `hikari::protocol.decline` и `hikari::theme.save`; в Rust-зеркале эта пара приходит из чистой функции `color_scheme_dialog_footer_spec`, чтобы тесты могли закрепить порядок и варианты, не заглядывая в отрисованное дерево.

`[D]` Два переименования следуют тому же образцу: свойство Vue — `modelValue`, тогда как Rust принимает `open`; а закрытие на стороне Rust — один канал, `on_open_change(bool)`, в который стекаются Decline, Save, ✕, нажатие на оверлей и Escape, тогда как Vue испускает `update:modelValue` из всех них плюс отдельный `confirm`.

Rust-рамка рендерится на месте, а не телепортируется, поэтому хост, который монтирует её внутри контейнера с обрезкой, обрежет окно; Vue телепортирует в body. Это то же отличие, что документирует [Modal](./modal.md).

```hikari tsx
import { HColorSchemeDialog } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "420px" };

export default () => (
  <div style={frame}>
    <HColorSchemeDialog
      modelValue
      onUpdate:modelValue={() => {}}
      onConfirm={() => {}}
    />
  </div>
);
```

```hikari rust
use hikari_components::theme::ColorSchemeDialog;
rsx! {
    div { style: "width:420px",
        ColorSchemeDialog {
            open: true,
            show_name: false,
            theme_name: "Dusk".to_string(),
        }
    }
}
```

## Предзаполнения и что несёт черновик

Предзаполнения — это обычные таблицы токенов (`ThemeSchemeTokens` в Vue, `SchemeTokens` в Rust) плюс карты групп расширения. Два вида слотов намеренно необязательны, и на обеих сторонах с ними обращаются именно так: цвета содержимого на сплошной заливке (`onSolidText`, `onSolidIcon`) и «чернила» для каждого тона (`onDanger`, `onSuccess`, `onWarning`, `onInfo`). Предзаполнение, в котором их нет, сбрасывает их в белый (содержимое) или обратно к собственному решению заливки («чернила»), а не оставляет устаревшее значение внутри редактора.

Черновик, который создаёт сохранение, несёт `id`, `name`, необязательную карту `nameI18n` для каждой локали, тёмную и светлую таблицы токенов и — только когда зарегистрированы группы расширения — таблицу `groups` со слотами каждой группы. Редактор Vue формирует id как `custom-theme-${Date.now()}`; хост, которому нужен стабильный id, должен перезаписать его после подтверждения.

`[D]` У этих свойств `initial*` нет аналога в Rust: зеркало берёт вместо них **живые** `dark`, `light` и `theme_name`, а также `show_name` и раскрытый выбор. Хост, который хочет поведения Vue «чистый холст при каждом открытии», передаёт свежие свойства, когда переключает `open`.

```hikari tsx
import { HColorSchemeDialog } from "@celestia-island/hikari";

export default () => (
  <HColorSchemeDialog
    modelValue
    onUpdate:modelValue={() => {}}
    onConfirm={(theme) => { void theme.id; }}
  />
);
```

<!-- api:start -->
## API

### Vue

**Свойства**

| Имя | Тип | По умолчанию | Обязательный |
| --- | --- | --- | --- |
| `modelValue` | `Boolean` | — | ✓ |
| `initialDark` | `Object as PropType<ThemeSchemeTokens>` | `undefined` | — |
| `initialLight` | `Object as PropType<ThemeSchemeTokens>` | `undefined` | — |
| `initialGroups` | `Object as PropType<ThemeTokenGroupModes>` | `undefined` | — |

**События**

| Событие | Полезная нагрузка |
| --- | --- |
| `update:modelValue` | `boolean` |
| `confirm` | `HCustomTheme` |

### Rust

**Свойства** — `ColorSchemeDialog`

| Свойство | Тип | По умолчанию | Описание |
| --- | --- | --- | --- |
| `open` | `bool` | `false` | Controlled open state (Vue: `modelValue`, required there). |
| `mode` | `SchemeMode` | `SchemeMode::Dark` | Which palette the nested editor edits. |
| `dark` | `SchemeTokens` | `SchemeTokens::default()` | The live dark draft. |
| `light` | `SchemeTokens` | `SchemeTokens::default()` | The live light draft. |
| `theme_name` | `String` | `""` | The scheme name field value. |
| `show_name` | `bool` | `true` | Render the editor's built-in name input (Vue: `showName`). |
| `open_picker` | `Option<SchemeEditKey>` | `None` | The editor's currently disclosed picker. |
| `draft` | `CustomTheme` | `CustomTheme::default()` | The Save payload — the host-assembled draft snapshot (Vue: `getDraft()`; see the header delta). |
| `children` | `Element` | `(empty)` | Host extension-group panels for the nested editor. |
| `on_confirm` | `Option<EventHandler<CustomTheme>>` | `None` | Fired with the draft on Save, then the dialog asks to close (Vue: `confirm` + `update:modelValue(false)`). |
| `on_open_change` | `Option<EventHandler<bool>>` | `None` | Fired with the desired open state (Vue: `update:modelValue`) — Decline, Save, ✕, overlay click and Esc all funnel here as `false` through the modal's own close channel. |
| `on_token_change` | `Option<EventHandler<SchemeTokenEdit>>` | `None` | Every picker edit, forwarded to the editor (host-held draft). |
| `on_mode_change` | `Option<EventHandler<SchemeMode>>` | `None` | Mode tab press, forwarded. |
| `on_name_change` | `Option<EventHandler<String>>` | `None` | Name field input, forwarded. |
| `on_picker_open_change` | `Option<EventHandler<Option<SchemeEditKey>>>` | `None` | Picker disclosure press, forwarded. |

<!-- api:end -->

## Доступность

- Модальное окно — это `role="dialog"` с `aria-modal="true"` и именем **"Edit scheme"**, взятым из заголовка, — так что пользователь скринридера узнаёт, в какую поверхность он попал, не читая форму.
- Удержание фокуса, клавиша Escape и возврат фокуса при закрытии входят в контракт общей модальной рамки (см. [Modal](./modal.md)); Rust-рамка поставляет атрибуты и `tabindex="-1"`, но **без удержания и без управления фокусом**, поэтому чистый Rust-хост сам размещает и возвращает фокус.
- Оба действия подвала — настоящие кнопки с видимым текстом ("Decline", "Save"), поэтому ни одно не зависит от имени значка; Save — вариант primary, что одновременно служит визуальной подсказкой о порядке.
- Тело — область прокрутки внутри рамки; длинная форма групп расширения всё равно прокручивается внутри окна, а не вырастает за пределы вьюпорта. Rust-зеркало использует ту же рамку, так что это верно и для него, но элементы раскрытия внутри редактора на той стороне принадлежат хосту.
- Виджеты цвета внутри — это подписанные выборы цвета: каждый образец несёт `aria-label`, объединяющий имя токена и его значение (например, "Primary #000000"), а полоса режима — это именованный `radiogroup` ("Editing palette"). Факты по отдельным элементам управления см. в [ColorSchemeEditor](./color-scheme-editor.md).

## Связанные компоненты

- [ColorSchemeEditor](./color-scheme-editor.md) — форма токенов, которую обрамляет этот диалог, и компонент для монтирования, когда окном владеет хост.
