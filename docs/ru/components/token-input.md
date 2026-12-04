---
title: TokenInput Поле токенов
icon: circuit-board
component:
  layer: layer1
  group: text-inputs
  order: 80
  vue: HkTokenInput
  rust: TokenInput
---

# TokenInput Поле токенов

`HkTokenInput` — самостоятельный редактор бюджета токенов: сегмент значения, показывающий текущий счёт («128K», «1.5M», «—», когда не задан), плюс выпадающий список суффикса единицы (`auto` / `K` / `M` / `B`). Он не несёт собственного внешнего хрома, поэтому хосты кладут его в любой слот — чаще всего в замыкающий слот поля ползунка, где композиция живёт в хосте.

- Сумма денег в каноническом десятичном тексте — [HkMoneyInput](./money-input.md); бюджет токенов — абсолютное число с единицей, а не отформатированная валюта.
- Упорядоченный набор ключей тегов — [HkTagInput](./tag-input.md).
- Шаблон заполнения `{{ token }}` — [HkTemplateField](./template-field.md).

## Импорт

```tsx
import { HkTokenInput, compactTokenCount, type TokenUnit } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // TokenInput, TokenUnitChoice, ParsedTokenCommit, …
use hikari_components::prelude::*; // rsx!, VNode, SelectOption, EventHandler
```
`modelValue` — абсолютный счёт (`null` = не задан), а `update:modelValue` / `update:unit` — две записи, которые хост обязан применить.

## Отображаемые единицы

`unit="auto"` сжимает значение до его натуральной величины; явная единица делит и дописывает свою букву, поэтому `1500000` читается как `1500K`, `1.5M` или `2.5B` в зависимости от суффикса. `format` переопределяет встроенное сжатие собственной функцией хоста `(value, unit) => string`.

```hikari tsx
import { type CSSProperties } from "vue";
import { HkTokenInput } from "@celestia-island/hikari";

const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "20rem" };

export default () => (
  <div style={column}>
    <HkTokenInput modelValue={1500000} unit="auto" ariaLabel="Token budget" />
    <HkTokenInput modelValue={1500000} unit="K" ariaLabel="Token budget in thousands" />
    <HkTokenInput modelValue={null} ariaLabel="Token budget, unset" />
    <HkTokenInput modelValue={256000} disabled ariaLabel="Token budget, disabled" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:20rem",
        TokenInput { model_value: Some(1_500_000.0), unit: TokenUnitChoice::Auto, aria_label: Some("Token budget".to_string()) }
        TokenInput { model_value: Some(1_500_000.0), unit: TokenUnitChoice::Kilo, aria_label: Some("Token budget in thousands".to_string()) }
        TokenInput { aria_label: Some("Token budget, unset".to_string()) }
        TokenInput { model_value: Some(256_000.0), disabled: true, aria_label: Some("Token budget, disabled".to_string()) }
    }
}
```
Незаданное значение рендерит длинное тире; выборщик единицы — общая композиция `Select`, поэтому он приносит собственный триггер и всплывающий блок.

## Форматтер хоста

`format` побеждает каждую встроенную ветвь — передайте `compactTokenCount` через обёртку, чтобы добавить суффикс, или верните любую строку, нужную поверхности. В зеркале Rust `format` — это `Callback`, потому что свойство-функция Vue несёт возвращаемое значение.

```hikari tsx
import { type CSSProperties } from "vue";
import { HkTokenInput, compactTokenCount } from "@celestia-island/hikari";

const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "20rem" };
const tokens = (value: number | null) => (value == null ? "not set" : `${compactTokenCount(value)} tokens`);

export default () => (
  <div style={column}>
    <HkTokenInput modelValue={128000} format={tokens} ariaLabel="Compact budget" />
    <HkTokenInput modelValue={null} format={tokens} ariaLabel="Budget, unset" />
  </div>
);
```

```hikari rust
let tokens = Callback::new(|(value, _unit): (Option<f64>, TokenUnitChoice)| match value {
    None => "not set".to_string(),
    Some(value) => format!("{} tokens", compact_token_count(Some(value))),
});
rsx! {
    div { style: "display:grid;gap:16px;max-width:20rem",
        TokenInput { model_value: Some(128_000.0), format: Some(tokens.clone()), aria_label: Some("Compact budget".to_string()) }
        TokenInput { format: Some(tokens), aria_label: Some("Budget, unset".to_string()) }
    }
}
```
## Поведение редактирования

Нажатие на сегмент значения просит редактор точности (`editor_open` в зеркале Rust); арифметика редактора следует фиксированной семантике: он открывается в натуральной величине значения, переворот единицы выражает тот же абсолютный бюджет заново (`1.5M` ⇄ `1500K`), а не пересчитывает его, намеренно опустошённое поле снимает значение, а переходный неразбираемый промежуточный вид («1e», «-») ничего не фиксирует. Зеркало Rust выставляет эту алгебру свободными функциями — `seed_editor_unit`, `rescale_editor_text`, `parse_editor_commit`, `switch_unit_expression` — которые редактор на стороне хоста может переиспользовать; форма Vue держит то же поведение внутри своих внутренностей.

Форма Vue монтирует редактор в адаптивном диалоге (перетаскиваемое десктопное окно / мобильная шторка) и принимает слот `#editor` для собственного тела. У зеркала Rust в этой волне нет хоста диалога: кнопка значения только порождает `onupdate_editor_open(true)`, а тело рендерит хост — чистые функции выше и есть вся арифметика этого редактора.

<!-- api:start -->
## API

### Vue

**Свойства**

| Имя | Тип | По умолчанию | Обязательный |
| --- | --- | --- | --- |
| `modelValue` | <code>Number as () =&gt; number &#124; null</code> | `null` | — |
| `unit` | <code>String as () =&gt; "auto" &#124; TokenUnit</code> | `"auto"` | — |
| `disabled` | `Boolean` | `false` | — |
| `editorTitle` | `String` | `undefined` | — |
| `format` | <code>Function as PropType&lt;(value: number &#124; null, unit: "auto" &#124; TokenUnit) =&gt; string&gt;</code> | `undefined` | — |
| `ariaLabel` | `String` | `undefined` | — |

**События**

| Событие | Полезная нагрузка |
| --- | --- |
| `update:modelValue` | <code>number &#124; null</code> |
| `update:unit` | <code>"auto" &#124; TokenUnit</code> |

### Rust

**Свойства** — `TokenInput`

| Свойство | Тип | По умолчанию | Описание |
| --- | --- | --- | --- |
| `model_value` | `Option<f64>` | `None` | Vue: `modelValue` — the absolute token count; `None` = unset (`null`). |
| `unit` | `TokenUnitChoice` | `TokenUnitChoice::Auto` | Vue: `unit`, default `auto`. |
| `disabled` | `bool` | `false` | — |
| `editor_title` | `Option<String>` | `None` | The precision editor's title (Vue: `editorTitle`); falls back to `t("hikari::tokenField.editValue", "Edit value")`. |
| `aria_label` | `Option<String>` | `None` | Accessible name of the whole group (Vue: `ariaLabel`). |
| `format` | `Option<Callback<(Option<f64>, TokenUnitChoice), String>>` | `None` | Vue's `format` — a host display formatter `(value, unit) => string` that wins over the built-in compaction. |
| `editor_open` | `bool` | `false` | The precision editor's open flag (Vue: the local `editorOpen` ref); the dialog body itself is host-side (see the deltas). |
| `unit_open` | `bool` | `false` | The nested unit picker's open flag (the mirrored `Select`'s controlled contract; Vue's HkSelect owns this internally). |
| `unit_highlighted_index` | `i32` | `-1` | The nested unit picker's highlight index (`-1` = none), same contract. |
| `onupdate_model_value` | `Option<EventHandler<Option<f64>>>` | `None` | Vue: `update:modelValue` (fired by the host's editor, using the pure commit rules this module exposes). |
| `onupdate_unit` | `Option<EventHandler<TokenUnitChoice>>` | `None` | Vue: `update:unit` — the suffix picker asked for another unit. |
| `onupdate_editor_open` | `Option<EventHandler<bool>>` | `None` | The value button asked to open the precision editor (Vue: `openEditor`). |
| `on_unit_open_change` | `Option<EventHandler<bool>>` | `None` | Nested unit picker: `update:open`. |
| `on_unit_highlight_change` | `Option<EventHandler<i32>>` | `None` | Nested unit picker: the highlight moved. |

<!-- api:end -->
## Доступность

- Корень — `role="group"`, названный `ariaLabel`; дайте его, потому что один сегмент значения — это триггер из глифа и числа.
- Триггер значения — настоящая `<button>` с `aria-haspopup="dialog"`, и его доступное имя — `"{editor title}: {display}"`, — поэтому незаданное поле объявляется как «Edit value: —», а не как пустой элемент управления.
- Выпадающий список суффикса — общий select, со своей семантикой триггера и навигацией с клавиатуры.

## Связанные компоненты

- [HkMoneyInput](./money-input.md) — денежная сумма поверх канонического десятичного текста.
- [HkTagInput](./tag-input.md) — упорядоченное поле тегов с каталогом с поиском.
- [HkTemplateField](./template-field.md) — редактор шаблонов заполнения `{{ token }}`.
- [HkPlaceholderMarquee](./placeholder-marquee.md) — стратегия переполнения для плейсхолдера, который не влезает.
