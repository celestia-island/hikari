---
title: SearchInput Поле поиска
icon: search
component:
  layer: layer1
  group: text-inputs
  order: 30
  vue: HkSearchInput
  rust: SearchInput
---

# SearchInput Поле поиска

`HkSearchInput` — голое поле поиска: глиф лупы слева, нативный элемент `type="search"` и кнопка очистки, которая появляется, пока в поле есть текст. Это рамка и поле без подписи, без подсказки и без строки ошибки — форма, которую хочет заголовок списка или командная строка, а не строка формы.

- Для подписанного поля внутри формы используй [HkInput](./input.md) с лупой в `#prefixIcon`.
- Для точки входа поиска в оформлении страницы, которая открывает палитру, предпочитай триггер палитры, а не всегда открытое поле.
- Для фильтрации таблицы данных оставь это поле, но привяжи его с коротким `debounce`.

## Импорт

```tsx
import { HkSearchInput } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // SearchInput, SearchInputSize
use hikari_components::prelude::*; // rsx!, VNode
```

Форма Rust — обычная функция, `SearchInput(SearchInputProps { … })`. В отличие от Vue, её свойство `debounce` принимается и инертно: зеркало испускает `search` только по Enter и оставляет окно дребезга (debounce) хосту.

## Размеры

Три ступени — `sm`, `md` (по умолчанию), `lg` — несутся классом `hk-search-input-{size}`. `sm` подходит плотной панели инструментов, `lg` — героическому поиску на всю ширину.

```hikari tsx
import { HkSearchInput } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px", maxWidth: "320px" };

export default () => (
  <div style={column}>
    <HkSearchInput modelValue="" placeholder="Small" size="sm" />
    <HkSearchInput modelValue="" placeholder="Medium" />
    <HkSearchInput modelValue="" placeholder="Large" size="lg" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;max-width:320px",
        SearchInput {
            placeholder: Some("Small".to_string()),
            size: SearchInputSize::Sm,
        }
        SearchInput { placeholder: Some("Medium".to_string()) }
        SearchInput {
            placeholder: Some("Large".to_string()),
            size: SearchInputSize::Lg,
        }
    }
}
```

## Кнопка очистки

Завершающая кнопка рендерится только пока в поле есть текст и оно включено. Нажатие на неё испускает `update:modelValue` с пустой строкой, затем `clear`; во Vue поле получает фокус обратно, чтобы пользователь мог сразу набрать следующий запрос. Передай `clearAriaLabel`, чтобы назвать кнопку самому — по умолчанию это локализованное «Clear search».

```hikari tsx
import { HkSearchInput } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px", maxWidth: "320px" };
const query = ref("invoice");

export default () => (
  <div style={column}>
    <HkSearchInput
      modelValue={query.value}
      onUpdate:modelValue={(value) => (query.value = value)}
      onClear={() => (query.value = "")}
      placeholder="Search invoices"
      clearAriaLabel="Clear the invoice query"
    />
    <HkSearchInput modelValue="" placeholder="Nothing typed, nothing to clear" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;max-width:320px",
        SearchInput {
            model_value: "invoice".to_string(),
            placeholder: Some("Search invoices".to_string()),
            clear_aria_label: "Clear the invoice query".to_string(),
        }
        SearchInput { placeholder: Some("Nothing typed, nothing to clear".to_string()) }
    }
}
```

## Дребезг (debounce) и отключённое состояние

Vue следит за `modelValue` и испускает `search` при каждом изменении — через `setTimeout` длиной `debounce` миллисекунд, когда это свойство больше 0, — и сбрасывает ожидающий таймер по Enter. Rust-зеркало не читает значение поля из события клавиши, поэтому его Enter передаёт управляемый `model_value` и никогда не планирует таймер. Отключённое поле заодно снимает интерактивность маркера размера, кнопку очистки и весь ввод. Фрагмент зеркала держится самого поля: `debounce` там принимается и инертен, а счётчик последнего поиска — взаимодействие на стороне Vue, которое статичный снимок выполнить не может.

```hikari tsx
import { HkSearchInput } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "12px", flexWrap: "wrap", alignItems: "center" };
const hits = ref("—");

export default () => (
  <div style={row}>
    <div style={{ width: "220px" }}>
      <HkSearchInput
        modelValue=""
        placeholder="Debounced search"
        debounce={250}
        onSearch={(value) => (hits.value = value || "—")}
      />
    </div>
    <div style={{ width: "220px" }}>
      <HkSearchInput modelValue="locked" disabled />
    </div>
    <span>Last search: {hits.value}</span>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:12px;flex-wrap:wrap;align-items:center",
        div { style: "width:220px",
            SearchInput {
                placeholder: Some("Debounced search".to_string()),
            }
        }
        div { style: "width:220px",
            SearchInput { model_value: "locked".to_string(), disabled: true }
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
| `modelValue` | `String` | `""` | — |
| `placeholder` | `String` | `undefined` | — |
| `disabled` | `Boolean` | `false` | — |
| `size` | <code>String as PropType&lt;"sm" &#124; "md" &#124; "lg"&gt;</code> | `"md"` | — |
| `debounce` | `Number` | `0` | — |
| `clearAriaLabel` | `String` | `""` | — |
| `role` | `String` | `undefined` | — |

**События**

| Событие | Полезная нагрузка |
| --- | --- |
| `update:modelValue` | `string` |
| `search` | `string` |
| `clear` | — |

### Rust

**Свойства** — `SearchInput`

| Свойство | Тип | По умолчанию | Описание |
| --- | --- | --- | --- |
| `model_value` | `String` | `""` | Vue: `modelValue`, default `""` (controlled). |
| `placeholder` | `Option<String>` | `None` | Native placeholder; `None` falls back to the i18n default exactly like Vue's `placeholder ?? t("hikari::searchInput.placeholder", "Search…")`. |
| `disabled` | `bool` | `false` | — |
| `size` | `SearchInputSize` | `SearchInputSize::Md` | Size step (`hk-search-input-{size}`). |
| `debounce` | `f64` | `0.0` | Vue's `debounce` (ms). |
| `clear_aria_label` | `String` | `""` | Vue's `clearAriaLabel`; the empty default falls back to the i18n string, exactly Vue's <code>clearAriaLabel &#124;&#124; t(...)</code>. |
| `oninput` | `Option<EventHandler<String>>` | `None` | Vue: `update:modelValue` — the field's new text. |
| `onsearch` | `Option<EventHandler<String>>` | `None` | Vue: the `search` emit (the mirror fires it on Enter only). |
| `onclear` | `Option<EventHandler<()>>` | `None` | Vue: the `clear` emit (after the clearing `update:modelValue`). |

<!-- api:end -->

## Доступность

- Поле — нативный `<input type="search">`, поэтому вспомогательные технологии объявляют его как поле поиска, а мобильные клавиатуры предлагают клавишу поиска. У него нет подписи, поэтому дай ему имя: `aria-label` на элементе или видимую подпись, связанную через `for` / `id`.
- Во Vue каждый необъявленный атрибут попадает на поле, а не на рамку — `aria-label`, `aria-controls`, `aria-activedescendant` и `role="combobox"` (объяви `role` как свойство) доходят до input. `class` и `style` остаются на рамке. У Rust-зеркала нет мешка атрибутов: поле несёт те атрибуты, которые оно рендерит.
- Кнопка очистки названа через `clearAriaLabel` (или локализованное значение по умолчанию) и намеренно убрана из порядка Tab (`tabindex="-1"`): Escape или собственное очищение клавиатуры сохраняют фокус на поле, а Tab мимо поля никогда на ней не останавливается.
- `search` испускается при каждом изменении и не является живым регионом: применяй дребезг (debounce) у источника, а не объявляй каждое промежуточное значение.
- Подписывай это поле, а не только его рамку: рамка — обвязка, поле — сам элемент управления.

## Связанные компоненты

- [HkInput](./input.md) — подписанное поле, с лупой в качестве `#prefixIcon`.
- [HkNumberInput](./number-input.md) — числовое поле со столбцом шагов.
- [HkPhoneInput](./phone-input.md) — поле, чей левый аффикс — выбор страны.
- [HkOtpInput](./otp-input.md) — одна ячейка на символ для одноразовых кодов.
