---
title: IconButton Кнопка со значком
icon: mouse-pointer
component:
  layer: layer1
  group: buttons
  order: 20
  vue: HkIconButton
  rust: IconButton
---

# IconButton Кнопка со значком

`HkIconButton` — квадратный триггер только с значком, который использует каждая строка оформления: панели инструментов, заголовки страниц, строки списков, заголовки диалогов. Он бывает в шести размерах коробки от 16px до 40px и в пяти цветах, и может нести собственную точку-индикатор статуса.

- Несколько связанных кнопок со значком, действующих как один элемент управления — переключатель видов, набор переключателей, плотная панель инструментов — место в [HkIconButtonGroup](./icon-button-group.md), который добавляет подсказку и общую дорожку.
- Текстовая кнопка, которая случайно содержит только глиф, сводится к тому же квадрату; держи её [Button](./button.md), когда подпись может вернуться.

## Импорт

```tsx
import { HkIconButton } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // IconButton, IconButtonVariant, IconButtonSize
use hikari_components::prelude::*; // rsx!, VNode, Icon, MdiIcon
```

## Варианты

Вариант — это цвет: `ghost` (по умолчанию) рисует только глиф, `primary`, `secondary`, `danger` и `success` заливают квадрат. Кнопке со значком всегда нужно доступное имя — передавай `aria-label`.

```hikari tsx
import { HkIconButton } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "12px", alignItems: "center" };

export default () => (
  <div style={row}>
    <HkIconButton icon="Plus" aria-label="Add" />
    <HkIconButton icon="Plus" variant="primary" aria-label="Add" />
    <HkIconButton icon="Plus" variant="secondary" aria-label="Add" />
    <HkIconButton icon="Plus" variant="danger" aria-label="Remove" />
    <HkIconButton icon="Plus" variant="success" aria-label="Approve" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:12px;align-items:center",
        IconButton { icon: Some(MdiIcon::Plus), aria_label: Some("Add".to_string()) }
        IconButton { icon: Some(MdiIcon::Plus), variant: IconButtonVariant::Primary, aria_label: Some("Add".to_string()) }
        IconButton { icon: Some(MdiIcon::Plus), variant: IconButtonVariant::Secondary, aria_label: Some("Add".to_string()) }
        IconButton { icon: Some(MdiIcon::Plus), variant: IconButtonVariant::Danger, aria_label: Some("Remove".to_string()) }
        IconButton { icon: Some(MdiIcon::Plus), variant: IconButtonVariant::Success, aria_label: Some("Approve".to_string()) }
    }
}
```

## Размеры

Шесть шагов коробки в пикселях: 16, 24, 28, 32 (по умолчанию), 36 и 40. Шаг 28px совпадает с оформлением заголовка; глиф растёт вместе с коробкой. В форме Vue `icon` — имя в реестре (имя экспорта lucide, например `"Search"`); в форме Rust — типизированный `MdiIcon`.

```hikari tsx
import { HkIconButton } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "12px", alignItems: "center" };

export default () => (
  <div style={row}>
    <HkIconButton icon="Search" size={16} aria-label="Search" />
    <HkIconButton icon="Search" size={24} aria-label="Search" />
    <HkIconButton icon="Search" size={28} aria-label="Search" />
    <HkIconButton icon="Search" size={32} aria-label="Search" />
    <HkIconButton icon="Search" size={36} aria-label="Search" />
    <HkIconButton icon="Search" size={40} aria-label="Search" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:12px;align-items:center",
        IconButton { icon: Some(MdiIcon::Magnify), size: IconButtonSize::S16, aria_label: Some("Search".to_string()) }
        IconButton { icon: Some(MdiIcon::Magnify), size: IconButtonSize::S24, aria_label: Some("Search".to_string()) }
        IconButton { icon: Some(MdiIcon::Magnify), size: IconButtonSize::S28, aria_label: Some("Search".to_string()) }
        IconButton { icon: Some(MdiIcon::Magnify), size: IconButtonSize::S32, aria_label: Some("Search".to_string()) }
        IconButton { icon: Some(MdiIcon::Magnify), size: IconButtonSize::S36, aria_label: Some("Search".to_string()) }
        IconButton { icon: Some(MdiIcon::Magnify), size: IconButtonSize::S40, aria_label: Some("Search".to_string()) }
    }
}
```

## Точка статуса, title и отключённое состояние

`dot` рисует небольшую метку статуса внутри собственной коробки кнопки, в правом нижнем углу; `dotVariant` выбирает её тон. Точка — декоративный элемент, если `dotLabel` не даёт ей имени. Нативный `title` добавляет подсказку при наведении — это не доступное имя, поэтому он дополняет `aria-label`, а не заменяет его. В форме Rust `title` — явное свойство; в форме Vue объявленные свойства компонента его не перечисляют, поэтому пример TSX его опускает.

```hikari tsx
import { HkIconButton } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "12px", alignItems: "center" };

export default () => (
  <div style={row}>
    <HkIconButton icon="Bell" aria-label="Notifications" dot dotLabel="3 unread" />
    <HkIconButton icon="Bell" aria-label="Alerts" dot dotVariant="error" />
    <HkIconButton icon="Pencil" aria-label="Rename" disabled />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:12px;align-items:center",
        IconButton {
            icon: Some(MdiIcon::Bell),
            aria_label: Some("Notifications".to_string()),
            dot: true,
            dot_label: Some("3 unread".to_string()),
        }
        IconButton {
            icon: Some(MdiIcon::Bell),
            aria_label: Some("Alerts".to_string()),
            dot: true,
            dot_variant: IconButtonDotVariant::Error,
        }
        IconButton { icon: Some(MdiIcon::Pencil), aria_label: Some("Rename".to_string()), disabled: true }
    }
}
```

## Свой глиф

Слот по умолчанию перевешивает свойство `icon`, поэтому в квадрате может стоять любой отрисовываемый глиф — пользовательский SVG, компонент изображения, значок другого набора.

```hikari tsx
import { HkIcon, HkIconButton } from "@celestia-island/hikari";

export default () => (
  <HkIconButton aria-label="Information">
    <HkIcon name="Info" size={20} />
  </HkIconButton>
);
```

```hikari rust
rsx! {
    IconButton {
        aria_label: Some("Information".to_string()),
        children: rsx! { Icon { icon: MdiIcon::Information, size: 20 } },
    }
}
```

## Взаимодействие

`click` несёт нативный `MouseEvent`. Пример — переключатель отключения звука: глиф, цвет и доступное имя следуют одному кусочку состояния.

```hikari tsx
import { ref } from "vue";
import { HkIconButton } from "@celestia-island/hikari";

export default () => {
  const muted = ref(false);
  return (
    <HkIconButton
      icon={muted.value ? "VolumeX" : "Volume2"}
      variant={muted.value ? "primary" : "ghost"}
      aria-label={muted.value ? "Unmute" : "Mute"}
      onClick={() => {
        muted.value = !muted.value;
      }}
    />
  );
};
```

<!-- api:start -->
## API

### Vue

**Свойства**

| Имя | Тип | По умолчанию | Обязательный |
| --- | --- | --- | --- |
| `icon` | `String` | `""` | — |
| `variant` | <code>String as PropType&lt;"ghost" &#124; "primary" &#124; "secondary" &#124; "danger" &#124; "success"&gt;</code> | `"ghost"` | — |
| `size` | <code>Number as PropType&lt;16 &#124; 24 &#124; 28 &#124; 32 &#124; 36 &#124; 40&gt;</code> | `32` | — |
| `disabled` | `Boolean` | `false` | — |
| `dot` | `Boolean` | `false` | — |
| `dotVariant` | `String as PropType<CornerBadgeVariant>` | `"success"` | — |
| `dotLabel` | `String` | `undefined` | — |

**События**

| Событие | Полезная нагрузка |
| --- | --- |
| `click` | `MouseEvent` |

### Rust

**Свойства** — `IconButton`

| Свойство | Тип | По умолчанию | Описание |
| --- | --- | --- | --- |
| `icon` | `Option<MdiIcon>` | `None` | The glyph (Rust: a typed MDI icon — Vue passes a name string through `HIcon`). |
| `variant` | `IconButtonVariant` | `IconButtonVariant::Ghost` | Ink (`hk-icon-button-{variant}`). |
| `size` | `IconButtonSize` | `IconButtonSize::S32` | Box step (`hk-icon-button-{size}`). |
| `disabled` | `bool` | `false` | Native `disabled`. |
| `dot` | `bool` | `false` | Button-owned status dot (`.hk-icon-button-dot`), laid out INSIDE the button's own box so the mark and the control read as one silhouette. |
| `dot_variant` | `IconButtonDotVariant` | `IconButtonDotVariant::Success` | Tone of the status dot. |
| `dot_label` | `Option<String>` | `None` | Accessible name for the dot. |
| `aria_label` | `Option<String>` | `None` | Accessible name for the button itself (Vue: `attrs['aria-label']`). |
| `title` | `Option<String>` | `None` | Native `title` (Vue: `attrs.title`). |
| `aria_expanded` | `Option<bool>` | `None` | Disclosure state (Vue: `attrs['aria-expanded']`). |
| `aria_describedby` | `Option<String>` | `None` | id of the element describing this button (Vue: `attrs['aria-describedby']`). |
| `icon_slot` | `Option<Element>` | `None` | Named `icon` slot: wins over the default slot and the `icon` prop (Vue: `slots.icon`). |
| `children` | `Element` | `(empty)` | Default slot: a natural `<HIconButton><Icon/></HIconButton>` composition. |
| `onclick` | `Option<EventHandler<MouseEvent>>` | `None` | Click handler (Vue: the `click` emit). |
| `class` | `String` | `""` | Extra class appended after the size/variant classes. |
| `style` | `String` | `""` | Host `style` attribute; omitted when empty. |
| `button_type` | `Option<String>` | `None` | `type` attribute passthrough. |
| `autofocus` | `bool` | `false` | Autofocus attribute (Vue: attrs passthrough). |

<!-- api:end -->

## Доступность

- Всегда передавай `aria-label`: один глиф не называет ничего, а подсказка `title` не считается доступным именем.
- Кнопка — настоящий `<button>` с `type="button"` по умолчанию, поэтому она никогда не отправляет окружающую форму случайно.
- Точка статуса — декоративный элемент с `aria-hidden`, если `dotLabel` не даёт ей имени; описывай в этой подписи состояние, которое обозначает точка.
- Атрибуты вроде `aria-expanded` и `aria-describedby` пробрасываются на элемент кнопки; в форме Rust это явные свойства.

## Связанные компоненты

- [HkIconButtonGroup](./icon-button-group.md) — селектор или полоса действий из кнопок со значком.
- [Button](./button.md) — текстовая кнопка того же семейства.
- [HkHoverRevealAction](./hover-reveal-action.md) — держит кнопки со значком в строке скрытыми, пока на строку не наведены.
