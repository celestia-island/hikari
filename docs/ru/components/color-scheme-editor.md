---
title: Редактор цветовой схемы
icon: paintbrush
component:
  layer: layer3
  group: window-desktop
  order: 653
  parent: theme-toggle
  vue: HkColorSchemeEditor
  rust: ColorSchemeEditor
---

# ColorSchemeEditor Редактор цветовой схемы

`HkColorSchemeEditor` — это редактируемое тело формы пользовательской цветовой схемы: поле имени с переводами для каждой локали, полоса Dark / Light, выбирающая, какая палитра редактируется, семь образцов акцентных цветов и раздел "Extended colors" с цветами содержимого на фирменной заливке и любыми группами токенов расширения, которые зарегистрировало приложение. Он относится к составному компоненту theme-toggle и представляет собой форму внутри [ColorSchemeDialog](./color-scheme-dialog.md).

Редактор редактирует семь акцентных токенов (`primary`, `secondary`, `accent`, `success`, `error`, `warning`, `info`) для каждого режима; каждый остальной поверхностный токен **выводится** из них. В этом разделении весь смысл: схема создаётся как палитра, а не как сорок независимых цветов.

### Когда использовать

- Монтируй его внутри [ColorSchemeDialog](./color-scheme-dialog.md), если только у хоста нет собственного окна — вкладки настроек, панели, боковой панели, — и тогда этот компонент и есть вся форма.
- Оформление окна, жизненный цикл открытие → повторное заполнение → сохранение и полезная нагрузка `confirm` принадлежат тому диалогу, а не этому компоненту.
- Сам элемент управления образцом цвета — [ColorPicker](./color-picker.md); полоса режима — сегментированный `HkTabs` из библиотеки.

## Импорт

```tsx
import { HkColorSchemeEditor, type HCustomTheme } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;                        // (nothing from the crate root)
use hikari_components::prelude::*;               // ColorSchemeEditorProps, rsx!, VNode
use hikari_components::theme::ColorSchemeEditor; // the component lives under `theme`
```

`ColorSchemeEditor(ColorSchemeEditorProps { … })` объявлен в `hikari_components::theme`; корень crate реэкспортирует только имена провайдера темы, а prelude приносит только тип свойств. Внутри `rsx!` блочный `use` — единственное работающее написание; голый тег сообщает

```text
error[E0425]: cannot find function, tuple struct or tuple variant `ColorSchemeEditor` in this scope
```

а форма с путём, вроде `theme::ColorSchemeEditor { … }`, сообщает `error: unexpected token`. Типы значений подчиняются тому же правилу: хосту, который строит таблицы токенов, нужны `SchemeTokens`, `SchemeRgb` и `SchemeMode` в собственном списке `use`, потому что ни один из них не приходит из prelude — `mode: SchemeMode::Light` без импорта даёт `error[E0433]: cannot find type` `SchemeMode` `in this scope`.

## Имя, переводы для локалей и полоса режима

`showName` (по умолчанию true) рендерит встроенное поле ввода имени с подписью "Theme name" и подсказкой-заполнителем "Custom theme". Хосты, у которых поле имени находится в другом месте — например, на вкладке "basic" над редактором, — передают `showName: false` и пропихивают значение через выставленный `setThemeName()`; черновик всё равно его несёт.

Карта имён для каждой локали — отдельное поле: это `Record<locale, string>`, фиксируемый по мере ввода пользователем и зеркально отражаемый компонентом локализованного ввода. Базовое имя остаётся не зависящим от языка запасным вариантом; карта лишь добавляет переводы, а пустые записи отбрасываются до того, как черновик уходит наружу. Список языков по умолчанию — собственный каталог hikari (`HK_LOCALE_CATALOG`); хост с переключателем языка на уровне приложения передаёт тот же список, который использует там.

Полоса режима — это сегментированный `radiogroup` из Dark / Light, и она **не** переключает тему приложения: она выбирает, какую палитру редактирует эта форма. Это сказано в подсказке под полосой, потому что такое недоразумение легко спровоцировать.

```hikari tsx
import { HkColorSchemeEditor } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const form: CSSProperties = { width: "420px" };

export default () => (
  <div style={form}>
    <HkColorSchemeEditor />
  </div>
);
```

```hikari rust
use hikari_components::theme::ColorSchemeEditor;
rsx! {
    div { style: "width:420px",
        ColorSchemeEditor { show_name: true }
    }
}
```

## Акцентные токены и выводимая поверхность

Семь образцов акцентных цветов стоят в одной сетке. Правка любого из них заново выводит поверхностные токены для текущего режима: `background`, `surface`, `text`, `muted`, `border`, `focusedBorder`, `selectedBackground`, `selectedText` и `statusBarBackground`. Вывод детерминирован и живёт вне компонента, поэтому одна и та же палитра всегда даёт одну и ту же схему.

Два цвета содержимого на фирменной заливке — `onSolidText` (текст на фирменных заливках) и `onSolidIcon` (значки и фигуры, например бегунок переключателя) — выбираются пользователем и никогда не выводятся. Они рендерятся как **первая группа** раздела "Extended colors", а не в ряду акцентов, и это намеренное размещение: это нишевые, редко настраиваемые цвета, которым место среди остальных палитр расширения.

«Чернила» для каждого тона (`onDanger`, `onSuccess`, `onWarning`, `onInfo`) следуют внутреннему правилу: белые по умолчанию, чёрные только когда заливка достаточно светлая, чтобы в этом была нужда, — решается один раз функцией `solidInk` и никогда «той стороной, которая выигрывает соотношение WCAG». Сохранённые «чернила» живут, пока ещё читаются на своей заливке; как только контраст опускается ниже 4.5, их заменяют «чернила» по внутреннему правилу, потому что нечитаемая подпись — не дизайнерское решение.

`[D]` Цветовая арифметика различается по сторонам. Vue перемножает каналы без округления (`p.r * 0.27` остаётся дробным вплоть до текста cssvar); Rust-зеркало по той же причине держит каналы в `f64` и округляет только на границе выбора цвета, в `SchemeRgb::as_rgb8`.

```hikari tsx
import { HkColorSchemeEditor } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const form: CSSProperties = { width: "420px" };

export default () => (
  <div style={form}>
    <HkColorSchemeEditor showName={false} initialName="Dusk" />
  </div>
);
```

```hikari rust
use hikari_components::theme::ColorSchemeEditor;
rsx! {
    div { style: "width:420px",
        ColorSchemeEditor { show_name: false, theme_name: "Dusk".to_string() }
    }
}
```

## Группы расширения

Когда приложение регистрирует группы токенов расширения (`registerTokenGroup` / `registerTokenGroupConfig`), раздел рендерит одну панель раскрытия на группу — по одной на подраздел для групп с подразделами — со слотами, разложенными в сетку на 2–3 столбца. Элемент управления следует виду слота: выборы цвета с ограниченным оттенком, показывающие полные локализованные названия цветов, ползунки с единицами измерения для числовых слотов и сегментированные полосы вкладок для перечислимых слотов. Реестр реактивен, поэтому группа, зарегистрированная после первой отрисовки редактора, появляется без повторного монтирования.

`[D]` Rust-зеркало не рендерит панели групп: у числовых ползунков, полос перечислений и оболочки раскрытия там пока нет зеркал, поэтому хост сам рендерит свои панели расширения через слот `children` после фирменной сетки. Помощники цветовой арифметики, которые Vue вычисляет внутри компонента, на стороне Rust вынесены в чистые функции — `scheme_editor_reset` для повторного заполнения и `custom_theme_id` для id черновика, — чтобы хост переиспользовал ровно тот же вывод, а не писал вторую копию.

`[D]` Раскрытие выбора цвета на стороне Rust одноканальное: `open_picker` — это `Option<SchemeEditKey>`, а нажатия уходят через `on_picker_open_change`, поэтому открыта одна панель за раз. Выбор цвета в Vue владеет собственным флагом открытия в каждом экземпляре, поэтому открытыми могут быть сразу несколько.

```hikari tsx
import { HkColorSchemeEditor } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const form: CSSProperties = { width: "420px" };

export default () => (
  <div style={form}>
    <HkColorSchemeEditor
      initialName="Dusk"
      localeOptions={[{ code: "en", label: "English" }, { code: "zh-Hans", label: "简体中文" }]}
    />
  </div>
);
```

```hikari rust
use hikari_components::theme::{ColorSchemeEditor, SchemeMode};
rsx! {
    div { style: "width:420px",
        ColorSchemeEditor {
            mode: SchemeMode::Light,
            theme_name: "Dusk".to_string(),
            show_name: true,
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
| `initialDark` | `Object as PropType<ThemeSchemeTokens>` | `undefined` | — |
| `initialLight` | `Object as PropType<ThemeSchemeTokens>` | `undefined` | — |
| `initialGroups` | `Object as PropType<ThemeTokenGroupModes>` | `undefined` | — |
| `initialName` | `String` | `""` | — |
| `initialNameI18n` | `Object as PropType<Record<string, string>>` | `undefined` | — |
| `localeOptions` | `Array as PropType<HkLocaleOption[]>` | `() => HK_LOCALE_CATALOG.map((e) => ({ code: e.code, label: e.label }))` | — |
| `showName` | `Boolean` | `true` | — |

### Rust

**Свойства** — `ColorSchemeEditor`

| Свойство | Тип | По умолчанию | Описание |
| --- | --- | --- | --- |
| `mode` | `SchemeMode` | `SchemeMode::Dark` | Which palette the editor edits (Vue: `modeTab`, default dark) — controlled; see the header delta. |
| `dark` | `SchemeTokens` | `SchemeTokens::default()` | The live dark draft (host-held). |
| `light` | `SchemeTokens` | `SchemeTokens::default()` | The live light draft (host-held). |
| `theme_name` | `String` | `""` | The scheme name field value (Vue: `initialName` seeded `themeName`). |
| `show_name` | `bool` | `true` | Render the built-in name input (Vue: `showName`, default true). |
| `open_picker` | `Option<SchemeEditKey>` | `None` | The currently disclosed picker (single-channel disclosure; see the header delta). |
| `on_token_change` | `Option<EventHandler<SchemeTokenEdit>>` | `None` | Every picker edit (accent and on-solid alike). |
| `on_mode_change` | `Option<EventHandler<SchemeMode>>` | `None` | Mode tab press (Vue: `update:modelValue` on the segmented strip). |
| `on_name_change` | `Option<EventHandler<String>>` | `None` | Name field input (Vue: `update:modelValue` on `HInput`). |
| `on_picker_open_change` | `Option<EventHandler<Option<SchemeEditKey>>>` | `None` | Picker disclosure press (the trigger toggling a panel). |
| `children` | `Element` | `(empty)` | Host extension-group panels, rendered after the on-solid grid (Vue: one expansion panel per registered token group). |

<!-- api:end -->

## Доступность

- Каждый образец — подписанная кнопка: доступное имя объединяет локализованное имя токена и его значение (например, "Primary #000000"), а кнопка имеет `aria-haspopup="dialog"` с `aria-expanded`, отслеживающим панель выбора цвета. Хост, который рендерит свою сетку образцов (слот `children` в Rust), должен нести те же имена.
- Полоса Dark / Light — это `radiogroup` с триггерами `role="radio"`, несущими `aria-checked`, и перемещаемым tabindex — активная ступень является точкой останова Tab для группы, остальные достижимы стрелками. Rust-зеркало называет группу **"Editing palette"**; имя говорит о том, что эта полоса служит для редактирования, а не переключает приложение.
- Поле имени — настоящая пара `<label>` + `<input>`, поэтому дополнительный `aria-label` ему не нужен. Поле локализованного имени — тоже подписанное поле ввода с меню чипов для каждого языка.
- Подсказка о режиме под полосой — видимый текст, а не всплывающая подсказка, поэтому уточнение «эти вкладки выбирают, какую палитру ты редактируешь» доступно каждому пользователю, а не только при наведении.
- Числовые и перечислимые слоты в группах расширения на стороне Rust подписаны обёрткой поля вокруг элемента управления; `HSlider` в Vue принимает подпись слота как свой `ariaLabel`. Ни один из них не полагается только на видимую подпись.
- Панели выбора цвета в Vue закрываются при нажатии снаружи и по Escape собственной обработкой; Rust-зеркало принимает `open_picker` как свойство и сообщает о нажатиях, поэтому закрытие должен подключить хост (та же деградация, которую документируют зеркала мини-карты и постоянного тоста).

## Связанные компоненты

- [ColorSchemeDialog](./color-scheme-dialog.md) — окно "Edit scheme", которое обрамляет эту форму и владеет её жизненным циклом сохранения.
