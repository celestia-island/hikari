---
title: Button Кнопка
icon: rectangle-horizontal
component:
  layer: layer1
  group: buttons
  order: 10
  vue: HkButton
  rust: Button
---

# Button Кнопка

`HkButton` — канонический компонент кнопки системы дизайна: нативный элемент `<button>` с пятью семантическими вариантами, четырьмя размерными шагами, необязательным ведущим или замыкающим глифом, плашкой сочетания клавиш, состоянием занятости и доступным именем. Берите его всякий раз, когда пользователь запускает действие — отправка формы, footer диалога, команда панели инструментов.

- Для триггера, состоящего только из значка, в плотном ряду панели управления используйте [HkIconButton](./icon-button.md): та же семья в квадратном габарите.
- Для единственного плавающего основного действия страницы используйте [HkFab](./fab.md).
- Для пунктирного элемента «добавить ещё один» используйте [HkAddTile](./add-tile.md).

## Импорт

```tsx
import { HkButton } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Button, ButtonVariant, ButtonSize
use hikari_components::prelude::*; // rsx!, VNode, Icon, MdiIcon
```

Форма Rust — обычная функция, `Button(ButtonProps { … })`. Внутри `rsx!` любое свойство можно опустить — опущенное свойство принимает значение по умолчанию — а дочерние элементы компонента заполняют его слот по умолчанию. В примерах ниже опущены импорты, которые страница только что показала.

## Варианты

Вариант выбирает цвет текста и заливку: `primary` (по умолчанию) — для единственного основного действия поверхности, `secondary` — для спутников основного действия, `outline` — для более тихого действия в рамке, `ghost` — для действия, которое находится внутри другого содержимого, и `danger` — для разрушительного действия.

```hikari tsx
import { HkButton } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "12px", alignItems: "center", flexWrap: "wrap" };

export default () => (
  <div style={row}>
    <HkButton variant="primary">Primary</HkButton>
    <HkButton variant="secondary">Secondary</HkButton>
    <HkButton variant="outline">Outline</HkButton>
    <HkButton variant="ghost">Ghost</HkButton>
    <HkButton variant="danger">Danger</HkButton>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:12px;align-items:center;flex-wrap:wrap",
        Button { variant: ButtonVariant::Primary, "Primary" }
        Button { variant: ButtonVariant::Secondary, "Secondary" }
        Button { variant: ButtonVariant::Outline, "Outline" }
        Button { variant: ButtonVariant::Ghost, "Ghost" }
        Button { variant: ButtonVariant::Danger, "Danger" }
    }
}
```

## Размеры

Четыре шага, `xs` / `sm` / `md` / `lg`; по умолчанию `md`. Шаг задаёт внутренние отступы, минимальную высоту и размер шрифта; глиф на каждом шаге остаётся 16px.

```hikari tsx
import { HkButton } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "12px", alignItems: "center", flexWrap: "wrap" };

export default () => (
  <div style={row}>
    <HkButton size="xs">Extra small</HkButton>
    <HkButton size="sm">Small</HkButton>
    <HkButton size="md">Medium</HkButton>
    <HkButton size="lg">Large</HkButton>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:12px;align-items:center;flex-wrap:wrap",
        Button { size: ButtonSize::Xs, "Extra small" }
        Button { size: ButtonSize::Sm, "Small" }
        Button { size: ButtonSize::Md, "Medium" }
        Button { size: ButtonSize::Lg, "Large" }
    }
}
```

## Глифы, подписи и сочетания клавиш

`icon` и `suffix` ставят 16px глиф до и после подписи, а `shortcut` рисует в конце плашку `kbd`. Кнопка, которая несёт глиф, но не несёт текста, схлопывается в тот же квадрат, что и кнопка со значком. Передавайте `label` вместо слота по умолчанию, когда подпись должна служить также доступным именем — а при `collapseLabel`, контрольной точке, ниже которой видимая подпись исчезает, она обязана это делать.

В форме Vue `icon` и `suffix` — это имена в реестре (имена экспортов lucide, например `"Plus"`); в форме Rust это слоты элементов, поэтому пример передаёт собственный `Icon` крейта.

```hikari tsx
import { HkButton } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "12px", alignItems: "center", flexWrap: "wrap" };

export default () => (
  <div style={row}>
    <HkButton icon="Plus" label="New document" />
    <HkButton label="Continue" suffix="ArrowRight" />
    <HkButton shortcut="Ctrl+K" label="Search" />
    <HkButton icon="Check" label="Done" variant="outline" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:12px;align-items:center;flex-wrap:wrap",
        Button {
            icon: Some(rsx! { Icon { icon: MdiIcon::Plus, size: 16 } }),
            label: Some("New document".to_string()),
        }
        Button {
            label: Some("Continue".to_string()),
            suffix: Some(rsx! { Icon { icon: MdiIcon::ArrowRight, size: 16 } }),
        }
        Button { shortcut: Some("Ctrl+K".to_string()), label: Some("Search".to_string()) }
        Button {
            variant: ButtonVariant::Outline,
            icon: Some(rsx! { Icon { icon: MdiIcon::Check, size: 16 } }),
            label: Some("Done".to_string()),
        }
    }
}
```

## Состояния

`loading` заменяет глиф кольцом, выставляет `aria-busy` и отключает кнопку, оставляя её смонтированной; `disabled` — нативное отключённое состояние; `block` растягивает кнопку на всю ширину контейнера.

```hikari tsx
import { HkButton } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "12px", alignItems: "center", flexWrap: "wrap" };
const full: CSSProperties = { width: "100%" };

export default () => (
  <div style={row}>
    <HkButton loading label="Saving" />
    <HkButton disabled label="Disabled" />
    <HkButton variant="outline" disabled label="Unavailable" />
    <div style={full}>
      <HkButton block label="Full width" />
    </div>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:12px;align-items:center;flex-wrap:wrap",
        Button { loading: true, label: Some("Saving".to_string()) }
        Button { disabled: true, label: Some("Disabled".to_string()) }
        Button { variant: ButtonVariant::Outline, disabled: true, label: Some("Unavailable".to_string()) }
        div { style: "width:100%",
            Button { block: true, label: Some("Full width".to_string()) }
        }
    }
}
```

## Взаимодействие

Событие `click` несёт нативный `MouseEvent`. Пример считает нажатия; у формы Rust здесь нет снимка, потому что снимок — это статичный кадр: он никогда не выполняет обработчик события. `onclick` — свойство Rust, которое принимает то же событие.

```hikari tsx
import { ref } from "vue";
import { HkButton } from "@celestia-island/hikari";

export default () => {
  const count = ref(0);
  return (
    <HkButton
      onClick={() => {
        count.value += 1;
      }}
    >
      Clicked {count.value} {count.value === 1 ? "time" : "times"}
    </HkButton>
  );
};
```

<!-- api:start -->
## API

### Vue

**Свойства**

| Имя | Тип | По умолчанию | Обязательный |
| --- | --- | --- | --- |
| `variant` | `String as PropType<ButtonVariant>` | `"primary"` | — |
| `size` | `String as PropType<ButtonSize>` | `"md"` | — |
| `loading` | `Boolean` | `false` | — |
| `disabled` | `Boolean` | `false` | — |
| `block` | `Boolean` | `false` | — |
| `ariaLabel` | `String` | `undefined` | — |
| `shortcut` | `String` | `undefined` | — |
| `icon` | `String` | `undefined` | — |
| `suffix` | `String` | `undefined` | — |
| `label` | `String` | `undefined` | — |
| `collapseLabel` | `String as PropType<ButtonLabelCollapse>` | `undefined` | — |

**События**

| Событие | Полезная нагрузка |
| --- | --- |
| `click` | `MouseEvent` |

### Rust

**Свойства** — `Button`

| Свойство | Тип | По умолчанию | Описание |
| --- | --- | --- | --- |
| `variant` | `ButtonVariant` | `ButtonVariant::Primary` | Semantic variant (`hk-btn-{variant}`); also the ink/fill pair. |
| `size` | `ButtonSize` | `ButtonSize::Md` | Size step (`hk-btn-{size}`). |
| `loading` | `bool` | `false` | Busy state: renders the SMIL ring, hides the prefix glyph and forces `disabled` (Vue: <code>disabled &#124;&#124; loading</code>) while keeping the button mounted and `aria-busy`. |
| `disabled` | `bool` | `false` | Native `disabled` (plus `loading`, which disables as well). |
| `block` | `bool` | `false` | Full-width presentation (`hk-btn-block`); also suppresses the label-collapse class (a full-width button has nothing to collapse into). |
| `aria_label` | `Option<String>` | `None` | Accessible name override; when unset the `label` text is used (Vue: `ariaLabel ?? label`). |
| `label` | `Option<String>` | `None` | Plain-text label rendered in `.hk-btn-label` after the glyph. |
| `collapse_label` | `Option<ButtonLabelCollapse>` | `None` | Breakpoint below which the label hides and the button collapses to the icon-only square. |
| `shortcut` | `Option<String>` | `None` | Keyboard shortcut hint, rendered as `HKbd` (`size: sm`) in a trailing chip. |
| `icon` | `Option<Element>` | `None` | Prefix glyph slot, rendered inside `.hk-btn-icon` and hidden while `loading` (Vue: the `icon` name prop through `HIcon`; see the file header delta). |
| `suffix` | `Option<Element>` | `None` | Suffix glyph slot, rendered inside `.hk-btn-suffix` (stays visible while loading, like Vue). |
| `children` | `Element` | `(empty)` | Default slot: the button body when no `label` text is given. |
| `onclick` | `Option<EventHandler<MouseEvent>>` | `None` | Click handler (Vue: the `click` emit). |
| `onmouseenter` | `Option<EventHandler<MouseEvent>>` | `None` | Pointer-enter handler on the root `<button>` (Vue: an `onMouseenter` listener reaches the root through the `$attrs` fallthrough). |
| `onmouseleave` | `Option<EventHandler<MouseEvent>>` | `None` | Pointer-leave handler on the root `<button>` (Vue: `onMouseleave` through the fallthrough). |
| `attrs` | `Vec<(String, String)>` | `[]` | Attributes set on the root `<button>` by name, after the component's own: `title`, `id`, `form`, `data-*`, `aria-*`, test hooks (Vue: the `$attrs` fallthrough). |
| `class` | `String` | `""` | Extra class appended after the whole `.hk-btn*` family (Vue merges `attrs.class` last). |
| `style` | `String` | `""` | Host `style` attribute (Vue: <code>attrs.style &#124;&#124; undefined</code> — omitted when empty). |
| `button_type` | `String` | `"button".to_string()` | `type` attribute (Vue: <code>attrs.type &#124;&#124; "button"</code>). |
| `autofocus` | `bool` | `false` | Autofocus attribute (Vue: attrs passthrough). |

<!-- api:end -->

## Доступность

- Кнопка — настоящий `<button>`: она получает фокус и реагирует на Enter и Space. Её доступное имя — свойство `ariaLabel`, иначе свойство `label`, иначе текст слота по умолчанию.
- Кнопке только со значком нужен явный `ariaLabel` — один глиф ничего не называет.
- В состоянии `loading` кнопка публикует `aria-busy="true"` и нативный атрибут `disabled`, так что вспомогательные технологии объявляют состояние занятости вместо того, чтобы элемент просто исчезал.
- При `collapseLabel` видимая подпись исчезает ниже контрольной точки, но `label` остаётся доступным именем.

## Связанные компоненты

- [HkIconButton](./icon-button.md) — квадратный член семьи, состоящий только из значка.
- [HkFab](./fab.md) — плавающая кнопка действия с необязательным скоростным набором.
- [HkAuthSubmitButton](./auth-submit-button.md) — кнопка на всю ширину, которая проводит жизненный цикл приглашения ко входу.
- [HkSupplementInset](./supplement-inset.md) — поверхность кнопки со вторичным элементом управления, раскрываемым при наведении.
