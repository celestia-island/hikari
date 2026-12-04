---
title: TagDotRow Ряд точек-меток
icon: rainbow
component:
  layer: layer1
  group: data-display
  order: 80
  vue: HkTagDotRow
  rust: TagDotRow
---

# TagDotRow Ряд точек-меток

`HkTagDotRow` — горизонтальная полоса переключаемых цветных точек: одна точка на метку, подпись под ней, одно нажатие переключает — средство выбора меток в духе Finder как элемент управления. Метки — это доменно-нейтральные тройки `{ key, color, label }`: словарём и его переводами владеет хост, ряд владеет только геометрией и состояниями. Он говорит на объединённой спецификации пунктов меню, поэтому полоса сохраняет ритм меню внутри слотов заголовка и подвала `HkMenu`, в `HkMenuPanel` или поповере, и растёт вместе с токенами этой таблицы стилей внутри мобильного листа.

- Нажатие только испускает `toggle` с ключом метки — оно никогда не закрывает окружающее меню, поэтому несколько меток можно переключить за один визит. Что значит переключение, решает хост.
- *Применённая* метка несёт `data-active`, `aria-pressed="true"` и мягкое кольцо собственного цвета; неприменённая отступает до 40% непрозрачности, а не исчезает.
- Когда список меток длинный, искомый или должен создаваться на месте, полоса точек — неверный элемент управления — прибегай к средству выбора меток с собственным полем поиска. Одиночная подпись только для чтения на куске содержимого — это [Tag](./tag.md).

## Импорт

```tsx
import { HkTagDotRow, type HkTagDot } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // TagDotRow, HkTagDot, EventHandler
use hikari_components::prelude::*; // rsx!, VNode
```

## Метки и их состояния

Каждая запись `tags` несёт стабильный `key` (значение, которое возвращает `toggle`), `color` (любой цвет CSS — hex, `rgb()`, ссылка `var()`; он записывается дословно в `--hk-tag-color` точки), необязательный `label` и два флага `active` / `disabled`. Точка без подписи отрисовывает только диск; отключённая точка затемнена через нативный атрибут `disabled` и никогда не переключается.

```hikari tsx
import { HkTagDotRow, type HkTagDot } from "@celestia-island/hikari";

const tags: HkTagDot[] = [
  { key: "red", color: "#ef4444", label: "Red", active: true },
  { key: "amber", color: "#f59e0b", label: "Amber" },
  { key: "green", color: "#22c55e", label: "Green" },
  { key: "blue", color: "#3b82f6", label: "Blue", disabled: true },
  { key: "violet", color: "var(--hk-color-primary, #8b5cf6)" },
];

export default () => <HkTagDotRow tags={tags} label="Tags" />;
```

```hikari rust
rsx! {
    TagDotRow {
        label: Some("Tags".to_string()),
        tags: vec![
            HkTagDot { key: "red".to_string(), color: "#ef4444".to_string(), label: Some("Red".to_string()), active: true, ..Default::default() },
            HkTagDot { key: "amber".to_string(), color: "#f59e0b".to_string(), label: Some("Amber".to_string()), ..Default::default() },
            HkTagDot { key: "green".to_string(), color: "#22c55e".to_string(), label: Some("Green".to_string()), ..Default::default() },
            HkTagDot { key: "blue".to_string(), color: "#3b82f6".to_string(), label: Some("Blue".to_string()), disabled: true, ..Default::default() },
            HkTagDot::new("violet", "var(--hk-color-primary, #8b5cf6)"),
        ],
    }
}
```

Полоса Vue ниже живая: нажатие точки переключает её флаг `active` в локальном состоянии, поэтому применённое кольцо и отступившие диски двигаются с твоими нажатиями. Фрагмент Rust выше — та же полоса как стоп-кадр: снимок показывает одну применённую метку, две живые и одну отключённую, и в нём ничего не двигается, пока хост не перерисует с новыми флагами `active`.

## Переключение

`toggle` срабатывает с `key` метки — один раз за нажатие, только на живых точках. Ряд не держит собственного состояния: он перерисовывается из `tags`, которые ты передаёшь обратно, поэтому хост, который отбрасывает событие, отрисовывает полосу, которая никогда не меняется. В примере Vue нажатый ключ переключается в локальном массиве; зеркало Rust принимает обработчик и отрисовывает ту же статичную полосу, потому что шлюз работает без браузера.

```hikari tsx
import { ref } from "vue";
import { HkTagDotRow, type HkTagDot } from "@celestia-island/hikari";

const palette: HkTagDot[] = [
  { key: "urgent", color: "#ef4444", label: "Urgent" },
  { key: "review", color: "#f59e0b", label: "Review" },
  { key: "shipped", color: "#22c55e", label: "Shipped" },
];
const applied = ref<string[]>([]);

const onToggle = (key: string) => {
  applied.value = applied.value.includes(key)
    ? applied.value.filter((entry) => entry !== key)
    : [...applied.value, key];
};

export default () => (
  <HkTagDotRow
    label="Tags"
    tags={palette.map((tag) => ({ ...tag, active: applied.value.includes(tag.key) }))}
    onToggle={onToggle}
  />
);
```

```hikari rust
rsx! {
    TagDotRow {
        label: Some("Tags".to_string()),
        tags: vec![
            HkTagDot { key: "urgent".to_string(), color: "#ef4444".to_string(), label: Some("Urgent".to_string()), active: true, ..Default::default() },
            HkTagDot { key: "review".to_string(), color: "#f59e0b".to_string(), label: Some("Review".to_string()), ..Default::default() },
            HkTagDot { key: "shipped".to_string(), color: "#22c55e".to_string(), label: Some("Shipped".to_string()), ..Default::default() },
        ],
        on_toggle: Some(EventHandler::new(|_key: String| {})),
    }
}
```

<!-- api:start -->
## API

### Vue

**Свойства**

| Имя | Тип | По умолчанию | Обязательный |
| --- | --- | --- | --- |
| `tags` | `Array as PropType<HkTagDot[]>` | — | ✓ |
| `label` | `String` | `undefined` | — |

**События**

| Событие | Полезная нагрузка |
| --- | --- |
| `toggle` | — |

### Rust

**Свойства** — `TagDotRow`

| Свойство | Тип | По умолчанию | Описание |
| --- | --- | --- | --- |
| `tags` | `Vec<HkTagDot>` | `[]` | The tags in render order (Vue: `tags`, required there; the Rust default is the empty strip, which renders the group shell only). |
| `label` | `Option<String>` | `None` | Accessible name for the whole group (Vue: `label`; absent → no `aria-label` attribute, exactly like Vue's undefined). |
| `on_toggle` | `Option<EventHandler<String>>` | `None` | A dot was pressed; carries the tag `key` (Vue: the `toggle` emit). |

<!-- api:end -->

## Доступность

- Корень — это `div` с `role="group"`; `label` становится его `aria-label`. Без него у группы нет собственного имени — хотя у отдельных кнопок оно есть.
- Каждая точка — настоящий `<button type="button">`, чьё доступное имя — её `label` или её `key`, когда у метки нет подписи. Цвет никогда не является единственным каналом: применённая точка ещё и `aria-pressed="true"`.
- `aria-pressed` присутствует всегда (никогда не опускается), поэтому скринридер объявляет и включённое, и выключенное состояние, в отличие от маркера `data-active` только по присутствию, который таблица стилей использует для кольца.
- Отключённая метка несёт нативный атрибут `disabled`, поэтому она пропускается порядком Tab и объявляется недоступной вместо молчаливого игнорирования нажатия.
- Нативный `title` — намеренное разделение: Vue опускает его нарочно (span подписи уже показывает label, а `aria-label` покрывает случай «только точка»), тогда как зеркало Rust выдаёт `title={label}` всякий раз, когда подпись есть, — поэтому подсказка указателя существует только там.

## Связанные компоненты

- [Tag](./tag.md) — одиночная подпись только для чтения для куска содержимого.
- [HkIconChip](./icon-chip.md) — декоративный ведущий глиф, когда отметка — значок, а не цвет.
- [HkStatusPill](./status-pill.md) — компактное показание состояния, которое не является элементом управления.
