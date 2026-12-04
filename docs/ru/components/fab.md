---
title: Fab Плавающая кнопка действия
icon: plus
component:
  layer: layer1
  group: buttons
  order: 40
  vue: HkFab
  rust: Fab
---

# Fab Плавающая кнопка действия

`HkFab` — это плавающая кнопка действия: круглая закреплённая кнопка-триггер для единственного основного действия поверхности, с необязательным скоростным набором подписанных мини-действий, которые раскрываются из неё. Она позиционируется исключительно средствами CSS: `positioning` и `corner` выбирают угол ближайшего позиционированного предка (или вьюпорта), а `offsetX` / `offsetY` точно настраивают отступы.

- Обычные действия страницы живут в её панели инструментов или подвале в виде [Button](./button.md); fab зарезервирован для того единственного действия, которое доступно из любой точки поверхности.
- Действие только со значком внутри строки — это [HkIconButton](./icon-button.md), который не закреплён и не имеет скоростного набора.

## Импорт

```tsx
import { HkFab, type HFabAction } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Fab, FabSize, FabCorner, FabAction, …
use hikari_components::prelude::*; // rsx!, VNode, Icon, MdiIcon
```

## Размеры и варианты

Три размера — `sm`, `md` (по умолчанию), `lg` — и две «краски»: `glass`, полупрозрачная поверхность по умолчанию, и `primary`, залитая основным цветом. Каждая сцена ниже — позиционированный контейнер, поэтому fab закрепляется к сцене, а не к странице.

```hikari tsx
import { HkFab } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "12px" };
const stage: CSSProperties = {
  position: "relative",
  height: "180px",
  flex: "1 1 0",
  minWidth: "140px",
  border: "1px dashed #a1a1aa",
  borderRadius: "8px",
};

export default () => (
  <div style={row}>
    <div style={stage}>
      <HkFab icon="Plus" aria-label="Add" size="sm" />
    </div>
    <div style={stage}>
      <HkFab icon="Plus" aria-label="Add" />
    </div>
    <div style={stage}>
      <HkFab icon="Plus" aria-label="Add" size="lg" />
    </div>
    <div style={stage}>
      <HkFab icon="Plus" aria-label="Add" variant="primary" />
    </div>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:12px",
        div { style: "position:relative;height:180px;flex:1 1 0;min-width:140px;border:1px dashed #a1a1aa;border-radius:8px",
            Fab { icon: Some(MdiIcon::Plus), aria_label: "Add".to_string(), size: FabSize::Sm }
        }
        div { style: "position:relative;height:180px;flex:1 1 0;min-width:140px;border:1px dashed #a1a1aa;border-radius:8px",
            Fab { icon: Some(MdiIcon::Plus), aria_label: "Add".to_string() }
        }
        div { style: "position:relative;height:180px;flex:1 1 0;min-width:140px;border:1px dashed #a1a1aa;border-radius:8px",
            Fab { icon: Some(MdiIcon::Plus), aria_label: "Add".to_string(), size: FabSize::Lg }
        }
        div { style: "position:relative;height:180px;flex:1 1 0;min-width:140px;border:1px dashed #a1a1aa;border-radius:8px",
            Fab { icon: Some(MdiIcon::Plus), aria_label: "Add".to_string(), variant: FabVariant::Primary }
        }
    }
}
```

## Углы и смещения

`corner` — одно из значений `bottom-right` (по умолчанию), `bottom-left`, `top-right`, `top-left`; `offsetX` и `offsetY` — это CSS-длины, добавляемые к отступу выбранного угла. При `positioning="fixed"` точкой привязки становится вьюпорт вместо предка — обычный выбор для fab на всё приложение, здесь не показанный, потому что он выйдет за пределы сцены.

```hikari tsx
import { HkFab } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stage: CSSProperties = {
  position: "relative",
  height: "220px",
  border: "1px dashed #a1a1aa",
  borderRadius: "8px",
};

export default () => (
  <div style={stage}>
    <HkFab icon="Plus" aria-label="Add" corner="bottom-left" />
    <HkFab icon="Pencil" aria-label="Compose" corner="top-right" offsetX="24px" offsetY="24px" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "position:relative;height:220px;border:1px dashed #a1a1aa;border-radius:8px",
        Fab { icon: Some(MdiIcon::Plus), aria_label: "Add".to_string(), corner: FabCorner::BottomLeft }
        Fab {
            icon: Some(MdiIcon::Pencil),
            aria_label: "Compose".to_string(),
            corner: FabCorner::TopRight,
            offset_x: Some("24px".to_string()),
            offset_y: Some("24px".to_string()),
        }
    }
}
```

## Скоростной набор

С `actions` основная кнопка переключает скоростной набор: каждое действие — мини-кнопка с глифом и видимой подписью, а `expandDirection` задаёт направление их раскрытия (по умолчанию `up`). Нажатие основной кнопки генерирует `click`, затем `toggle` с запрошенным состоянием раскрытия; нажатие действия выполняет его `onClick` и закрывает набор. Escape и pointer-down снаружи его тоже закрывают. В примере на Vue набор открывается при нажатии кнопки.

Зеркало на Rust не хранит собственного состояния: `open` — это свойство, которое хост переключает из `on_open_change`, поэтому снимок ниже показывает набор открытым.

```hikari tsx
import { HkFab, type HFabAction } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const actions: HFabAction[] = [
  { key: "doc", label: "New document", icon: "FileText" },
  { key: "upload", label: "Upload", icon: "Upload" },
];
const stage: CSSProperties = {
  position: "relative",
  height: "220px",
  border: "1px dashed #a1a1aa",
  borderRadius: "8px",
};

export default () => (
  <div style={stage}>
    <HkFab icon="Plus" aria-label="Create" actions={actions} corner="bottom-right" expandDirection="up" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "position:relative;height:220px;border:1px dashed #a1a1aa;border-radius:8px",
        Fab {
            icon: Some(MdiIcon::Plus),
            aria_label: "Create".to_string(),
            corner: FabCorner::BottomRight,
            expand_direction: FabExpandDirection::Up,
            open: true,
            actions: Some(vec![
                FabAction {
                    key: "doc".to_string(),
                    label: Some("New document".to_string()),
                    icon: Some(MdiIcon::FileEdit),
                    ..Default::default()
                },
                FabAction {
                    key: "upload".to_string(),
                    label: Some("Upload".to_string()),
                    icon: Some(MdiIcon::Upload),
                    ..Default::default()
                },
            ]),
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
| `icon` | `String` | `""` | — |
| `ariaLabel` | `String` | `""` | — |
| `positioning` | `String as PropType<FabPositioning>` | `"absolute"` | — |
| `corner` | `String as PropType<FabCorner>` | `"bottom-right"` | — |
| `offsetX` | `String` | `undefined` | — |
| `offsetY` | `String` | `undefined` | — |
| `size` | `String as PropType<FabSize>` | `"md"` | — |
| `variant` | `String as PropType<FabVariant>` | `"glass"` | — |
| `disabled` | `Boolean` | `false` | — |
| `actions` | `Array as PropType<HFabAction[]>` | `undefined` | — |
| `expandDirection` | `String as PropType<FabExpandDirection>` | `"up"` | — |
| `layer` | `String as PropType<FabLayer>` | `"host"` | — |

**События**

| Событие | Полезная нагрузка |
| --- | --- |
| `click` | `MouseEvent` |
| `toggle` | `boolean` |

### Rust

**Свойства** — `Fab`

| Свойство | Тип | По умолчанию | Описание |
| --- | --- | --- | --- |
| `icon` | `Option<MdiIcon>` | `None` | The main glyph (Vue: a registry name string; the Rust primitive is typed). |
| `aria_label` | `String` | `""` | Accessible label for the main button (Vue: `ariaLabel`). |
| `positioning` | `FabPositioning` | `FabPositioning::Absolute` | — |
| `corner` | `FabCorner` | `FabCorner::BottomRight` | — |
| `offset_x` | `Option<String>` | `None` | `--hk-fab-offset-x` override (Vue: `offsetX`). |
| `offset_y` | `Option<String>` | `None` | `--hk-fab-offset-y` override (Vue: `offsetY`). |
| `size` | `FabSize` | `FabSize::Md` | — |
| `variant` | `FabVariant` | `FabVariant::Glass` | — |
| `disabled` | `bool` | `false` | — |
| `actions` | `Option<Vec<FabAction>>` | `None` | Speed-dial entries; empty = a plain round icon button. |
| `expand_direction` | `FabExpandDirection` | `FabExpandDirection::Up` | — |
| `open` | `bool` | `false` | The dial's open flag (Vue owns this internally; the mirror is controlled — see the header delta). |
| `onclick` | `Option<EventHandler<MouseEvent>>` | `None` | Fired on a main-button press (before any toggle request). |
| `on_open_change` | `Option<EventHandler<bool>>` | `None` | Fired with the requested open state (main press with actions, or an action press closing the dial). |
| `on_action` | `Option<EventHandler<String>>` | `None` | Fired for an activated speed-dial entry (with the entry key). |

<!-- api:end -->

## Замечания

- `layer="top"` поднимает fab над всеми окнами через плавающий оверлей, поэтому его набор остаётся доступным, пока открыто модальное окно или панель-лист; тогда углом и смещениями владеет сам оверлей. В форме на Rust такого слоя нет, и она рендерится в дереве.
- Всегда передавай `aria-label`: основная кнопка содержит только значок. Когда набор существует, она также публикует `aria-expanded`.
- Мини-действия достижимы с клавиатуры только пока набор открыт, и каждое из них названо своим `label` (или своим `key`, когда подписи нет).

## Связанные компоненты

- [Button](./button.md) — действия, которые живут в панели инструментов или в подвале.
- [HkIconButton](./icon-button.md) — действие только со значком внутри строки.
- [HkAddTile](./add-tile.md) — пунктирный аффорданс "добавить" внутри контента, для списков, а не для страниц.
