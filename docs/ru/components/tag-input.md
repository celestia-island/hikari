---
title: TagInput Поле тегов
icon: tags
component:
  layer: layer1
  group: text-inputs
  order: 90
  vue: HkTagInput
  rust: TagInput
---

# TagInput Поле тегов

`HkTagInput` — поле-редактор тегов: выбранные теги живут внутри поля закрываемыми чипами, а одна панель каталога с поиском переключает принадлежность. Значение — упорядоченный массив ключей: порядок — состояние хоста, добавления дописывают в конец, удаления вырезают на месте, а переупорядочивание пишет тот же порядок обратно.

- Одна сумма в каноническом десятичном тексте — [HkMoneyInput](./money-input.md); бюджет токенов с единицей — [HkTokenInput](./token-input.md).
- Шаблон заполнения с плейсхолдерами `{{ token }}` — [HkTemplateField](./template-field.md) — чипы там — рендеринг строки, а не массив ключей.

## Импорт

```tsx
import { HkTagInput, type HkTagOption } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // TagInput, TagOption, TagInputSize
use hikari_components::prelude::*; // rsx!, VNode, EventHandler
```
Компонент не владеет выбранным состоянием: `add` / `remove` срабатывают с ключом, `update:modelValue` — с полным следующим массивом, а хост пишет свойство обратно.

## Каталог и панель

`options` — каталог, который перечисляет панель: каждая опция остаётся в списке с глифом-галочкой, когда выбрана, поэтому «используется ли этот тег» читается с одного прохода. Строки строго группированы: сначала выбранные опции, в порядке `modelValue` хоста, затем невыбранные опции в порядке каталога. Переключение никогда не закрывает панель, а запрос фильтрует внутри двух групп, не пересортируя их. Ключ, которого нет в каталоге, рендерит свой сырой ключ как подпись чипа, поэтому пользовательские теги переживают правки каталога.

```hikari tsx
import { ref, type CSSProperties } from "vue";
import { HkTagInput, type HkTagOption } from "@celestia-island/hikari";

const catalog: HkTagOption[] = [
  { key: "eu-west", label: "Europe (West)", meta: "fra1", flag: "🇪🇺" },
  { key: "us-east", label: "United States (East)", meta: "iad1", flag: "🇺🇸" },
  { key: "ap-northeast", label: "Asia Pacific (North-East)", meta: "hnd1", flag: "🇯🇵" },
  { key: "legacy", label: "Legacy cluster", meta: "retired", disabled: true },
];
const column: CSSProperties = { maxWidth: "26rem" };
const regions = ref<readonly string[]>(["eu-west", "us-east"]);

export default () => (
  <div style={column}>
    <HkTagInput
      modelValue={regions.value}
      onUpdate:modelValue={(keys: string[]) => {
        regions.value = keys;
      }}
      options={catalog}
      label="Deployment regions"
      hint="The first region is the primary one."
    />
  </div>
);
```

```hikari rust
let catalog = vec![
    TagOption { key: "eu-west".to_string(), label: "Europe (West)".to_string(), meta: Some("fra1".to_string()), flag: Some("🇪🇺".to_string()), ..Default::default() },
    TagOption { key: "us-east".to_string(), label: "United States (East)".to_string(), meta: Some("iad1".to_string()), flag: Some("🇺🇸".to_string()), ..Default::default() },
    TagOption { key: "ap-northeast".to_string(), label: "Asia Pacific (North-East)".to_string(), meta: Some("hnd1".to_string()), flag: Some("🇯🇵".to_string()), ..Default::default() },
    TagOption { key: "legacy".to_string(), label: "Legacy cluster".to_string(), meta: Some("retired".to_string()), disabled: true, ..Default::default() },
];
rsx! {
    div { style: "max-width:26rem",
        TagInput {
            model_value: vec!["eu-west".to_string(), "us-east".to_string()],
            options: catalog,
            label: Some("Deployment regions".to_string()),
            hint: Some("The first region is the primary one.".to_string()),
            id: Some("regions".to_string()),
        }
    }
}
```
Зеркало Rust рендерит панель на месте последним ребёнком поля; Vue телепортирует её в общую поверхность поповеров (всплывающий блок на десктопе, нижняя шторка на телефоне), а закрытием вне и наложением владеет хост.

## Свободные теги и ёмкость

С `allowCustom` набранный запрос предлагает замыкающую строку «Use …», поэтому поле может ещё и создавать значение. `maxTags` — предел ёмкости: на пределе каждый аффорданс добавления становится инертным, а × чипов всё равно удаляет — полное поле всегда можно опорожнить.

```hikari tsx
import { ref, type CSSProperties } from "vue";
import { HkTagInput, type HkTagOption } from "@celestia-island/hikari";

const catalog: HkTagOption[] = [
  { key: "cors", label: "CORS origin", keywords: "http tls" },
  { key: "admin", label: "Admin keyword" },
  { key: "beta", label: "Beta flag" },
];
const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "26rem" };
const keywords = ref<readonly string[]>(["cors", "beta"]);

export default () => (
  <div style={column}>
    <HkTagInput
      modelValue={keywords.value}
      onUpdate:modelValue={(keys: string[]) => {
        keywords.value = keys;
      }}
      options={catalog}
      allowCustom
      maxTags={3}
      label="Request filters"
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:26rem",
        TagInput {
            model_value: vec!["cors".to_string(), "beta".to_string()],
            options: vec![
                TagOption { key: "cors".to_string(), label: "CORS origin".to_string(), keywords: Some("http tls".to_string()), ..Default::default() },
                TagOption { key: "admin".to_string(), label: "Admin keyword".to_string(), ..Default::default() },
                TagOption { key: "beta".to_string(), label: "Beta flag".to_string(), ..Default::default() },
            ],
            allow_custom: true,
            max_tags: 3,
            label: Some("Request filters".to_string()),
            id: Some("filters".to_string()),
        }
    }
}
```
## Размеры

`size` выбирает высоту поля — `sm`, `md` (по умолчанию), `lg` — и чип масштабируется вместе с ней: `sm` держит маленький чип, каждая другая ступень использует средний чип. `disabled` убирает встроенный ввод вовсе, потому что отключённый элемент управления не должен фокусироваться, и рендерит плейсхолдер статическим текстом; блок тогда несёт подпись сам с `role="group"`.

```hikari tsx
import { type CSSProperties } from "vue";
import { HkTagInput, type HkTagOption } from "@celestia-island/hikari";

const catalog: HkTagOption[] = [
  { key: "ops", label: "Ops" },
  { key: "billing", label: "Billing" },
];
const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "24rem" };

export default () => (
  <div style={column}>
    <HkTagInput modelValue={["ops"]} options={catalog} size="sm" label="Small" />
    <HkTagInput modelValue={["ops", "billing"]} options={catalog} size="md" label="Medium" />
    <HkTagInput modelValue={["ops"]} options={catalog} size="lg" label="Large" />
    <HkTagInput modelValue={["ops"]} options={catalog} disabled label="Disabled" placeholder="No tags" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:24rem",
        TagInput {
            model_value: vec!["ops".to_string()],
            options: vec![
                TagOption { key: "ops".to_string(), label: "Ops".to_string(), ..Default::default() },
                TagOption { key: "billing".to_string(), label: "Billing".to_string(), ..Default::default() },
            ],
            size: TagInputSize::Sm,
            label: Some("Small".to_string()),
            id: Some("tags-sm".to_string()),
        }
        TagInput {
            model_value: vec!["ops".to_string(), "billing".to_string()],
            options: vec![
                TagOption { key: "ops".to_string(), label: "Ops".to_string(), ..Default::default() },
                TagOption { key: "billing".to_string(), label: "Billing".to_string(), ..Default::default() },
            ],
            size: TagInputSize::Md,
            label: Some("Medium".to_string()),
            id: Some("tags-md".to_string()),
        }
        TagInput {
            model_value: vec!["ops".to_string()],
            options: vec![
                TagOption { key: "ops".to_string(), label: "Ops".to_string(), ..Default::default() },
                TagOption { key: "billing".to_string(), label: "Billing".to_string(), ..Default::default() },
            ],
            size: TagInputSize::Lg,
            label: Some("Large".to_string()),
            id: Some("tags-lg".to_string()),
        }
        TagInput {
            model_value: vec!["ops".to_string()],
            options: vec![
                TagOption { key: "ops".to_string(), label: "Ops".to_string(), ..Default::default() },
                TagOption { key: "billing".to_string(), label: "Billing".to_string(), ..Default::default() },
            ],
            disabled: true,
            label: Some("Disabled".to_string()),
            placeholder: Some("No tags".to_string()),
            id: Some("tags-off".to_string()),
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
| `modelValue` | `Array as PropType<readonly string[]>` | `() => [] as readonly string[]` | — |
| `options` | `Array as PropType<readonly HkTagOption[]>` | `() => [] as readonly HkTagOption[]` | — |
| `allowCustom` | `Boolean` | `false` | — |
| `label` | `String` | `undefined` | — |
| `placeholder` | `String` | `undefined` | — |
| `hint` | `String` | `undefined` | — |
| `disabled` | `Boolean` | `false` | — |
| `size` | <code>String as PropType&lt;"sm" &#124; "md" &#124; "lg"&gt;</code> | `"md"` | — |
| `maxTags` | `Number` | `undefined` | — |
| `searchPlaceholder` | `String` | `undefined` | — |
| `emptyText` | `String` | `undefined` | — |

**События**

| Событие | Полезная нагрузка |
| --- | --- |
| `update:modelValue` | `string[]` |
| `add` | `string` |
| `remove` | `string` |
| `update:open` | `boolean` |

### Rust

**Свойства** — `TagInput`

| Свойство | Тип | По умолчанию | Описание |
| --- | --- | --- | --- |
| `model_value` | `Vec<String>` | `[]` | Selected keys, IN HOST ORDER (order is meaningful to hosts; add appends, remove splices). |
| `options` | `Vec<TagOption>` | `[]` | The catalog the panel lists. |
| `allow_custom` | `bool` | `false` | Offer the trailing "Use “&lt;query&gt;”" row (free-text tags). |
| `label` | `Option<String>` | `None` | Field caption; also names the panel and the control. |
| `placeholder` | `Option<String>` | `None` | Shown inside the field while no tag &amp; query — the inline input's placeholder. |
| `hint` | `Option<String>` | `None` | Muted helper line under the field. |
| `disabled` | `bool` | `false` | — |
| `size` | `TagInputSize` | `TagInputSize::Md` | — |
| `max_tags` | `u32` | `0` | Capacity cap; 0 means unlimited. |
| `search_placeholder` | `Option<String>` | `None` | Search field placeholder; falls back to `t("hikari::tagInput.search", "Search")`. |
| `empty_text` | `Option<String>` | `None` | "No matches" row text; falls back to `t("hikari::tagInput.empty", "No matches")`. |
| `id` | `Option<String>` | `None` | Element id the caption's `for` points at, and the seed of the listbox / row / custom stop ids (Vue generates one with `useId`; tairitsu has no analogue, so nothing is emitted when this is `None`). |
| `listbox_id` | `Option<String>` | `None` | Explicit listbox id; derived as `{id}-listbox` when omitted. |
| `open` | `bool` | `false` | Panel visibility (Vue: the local `open`). |
| `query` | `String` | `""` | The inline query (Vue: the local `query`). |
| `active_index` | `i32` | `-1` | The keyboard cursor: an index into the stops, `-1` = nothing active (Vue: the local `activeIndex`). |
| `onupdate_model_value` | `Option<EventHandler<Vec<String>>>` | `None` | Vue: `update:modelValue` — the full next array. |
| `onadd` | `Option<EventHandler<String>>` | `None` | Vue: the `add` emit (fires before `update:modelValue`). |
| `onremove` | `Option<EventHandler<String>>` | `None` | Vue: the `remove` emit (fires before `update:modelValue`). |
| `onupdate_open` | `Option<EventHandler<bool>>` | `None` | Vue: the `open` emit (every open/close edge). |
| `onquery` | `Option<EventHandler<String>>` | `None` | The inline query's writer — the Rust-side stand-in for Vue's local `query` ref writes (row filtering, "Use …" consumption). |
| `onactive` | `Option<EventHandler<i32>>` | `None` | The cursor's writer — the Rust-side stand-in for Vue's local `activeIndex` writes. |

<!-- api:end -->
## Доступность

- Встроенный ввод — комбобокс: `role="combobox"`, `aria-expanded`, `aria-controls` (id listbox) и `aria-autocomplete="list"`; строки — `role="option"` с `aria-selected`, а активная строка публикуется как `aria-activedescendant`, поэтому фокус никогда не покидает поле.
- ArrowDown / ArrowUp обходят видимые строки и строку создания (всегда последнюю остановку), заворачиваясь на обоих концах; Enter активирует активную строку, а когда активной нет — добавляет первую строку, которую запрос ещё может добавить: выбранная строка никогда не цель слепого Enter, поэтому Enter не может удалить тег, на который смотрит пользователь.
- Backspace на пустом запросе удаляет последний тег; Escape один раз складывает панель и никогда не отбрасывает зафиксированный тег.
- Alt+ArrowUp / Alt+ArrowDown двигают активную выбранную строку на один слот внутри выбранной группы — клавиатурная половина переупорядочивания, с жёсткими упорами на краях группы.
- Шеврон — настоящая кнопка, названная заголовком поля (`label`, иначе локализованное «Tags»), а × каждого чипа называет тег, который удаляет.

## Связанные компоненты

- [HkMoneyInput](./money-input.md) — денежная сумма поверх канонического десятичного текста.
- [HkTokenInput](./token-input.md) — бюджет токенов с выбором единицы.
- [HkTemplateField](./template-field.md) — редактор шаблонов заполнения `{{ token }}`.
- [HkPlaceholderMarquee](./placeholder-marquee.md) — стратегия переполнения для плейсхолдера, который не влезает.
