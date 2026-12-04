---
title: IconButton 圖示按鈕
icon: mouse-pointer
component:
  layer: layer1
  group: buttons
  order: 20
  vue: HkIconButton
  rust: IconButton
---

# IconButton 圖示按鈕

`HkIconButton` 是每個外觀列所用的方形、純圖示觸發器：工具列、頁首、清單列、對話框頁首。它有從 16px 到 40px 的六種盒尺寸與五種墨色，而且可以帶自己的狀態圓點。

- 當作單一控制項的幾個相關圖示按鈕——檢視切換器、切換集合、緊湊工具列——屬於 [HkIconButtonGroup](./icon-button-group.md)，它加上提示與共用的軌道。
- 恰好只放一個字形的文字按鈕會收合成同樣的方形；說明文字可能回來時，請讓它維持 [Button](./button.md)。

## 匯入

```tsx
import { HkIconButton } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // IconButton, IconButtonVariant, IconButtonSize
use hikari_components::prelude::*; // rsx!, VNode, Icon, MdiIcon
```

## 變體

變體就是墨色：`ghost`（預設）只畫字形，`primary`、`secondary`、`danger` 與 `success` 填滿方形。圖示按鈕永遠需要無障礙名稱——請傳 `aria-label`。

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

## 尺寸

六個以像素計的盒階：16、24、28、32（預設）、36 與 40。28px 那一階對應頁首外觀；字形隨盒長大。在 Vue 形態裡 `icon` 是註冊名（例如 `"Search"` 這樣的 lucide 匯出名）；在 Rust 形態裡它是具型別的 `MdiIcon`。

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

## 狀態圓點、title 與停用狀態

`dot` 在按鈕自己的盒子裡、右下角畫一個小狀態標記；`dotVariant` 選它的語氣。圓點是裝飾，除非 `dotLabel` 為它命名。原生 `title` 在懸停時加提示——它不是無障礙名稱，所以它補充 `aria-label` 而不是取代它。在 Rust 形態裡 `title` 是明確的 prop；在 Vue 形態裡元件宣告的 props 沒有列出它，這就是 TSX 範例略過它的原因。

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

## 自己的字形

預設插槽優先於 `icon` prop，所以任何可渲染字形都能坐進方形——自訂 SVG、圖片元件、其他圖示集的圖示。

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

## 互動

`click` 帶原生 `MouseEvent`。範例是靜音切換：字形、墨色與無障礙名稱全都跟隨同一份狀態。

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

**屬性**

| 名稱 | 類型 | 預設值 | 必填 |
| --- | --- | --- | --- |
| `icon` | `String` | `""` | — |
| `variant` | <code>String as PropType&lt;"ghost" &#124; "primary" &#124; "secondary" &#124; "danger" &#124; "success"&gt;</code> | `"ghost"` | — |
| `size` | <code>Number as PropType&lt;16 &#124; 24 &#124; 28 &#124; 32 &#124; 36 &#124; 40&gt;</code> | `32` | — |
| `disabled` | `Boolean` | `false` | — |
| `dot` | `Boolean` | `false` | — |
| `dotVariant` | `String as PropType<CornerBadgeVariant>` | `"success"` | — |
| `dotLabel` | `String` | `undefined` | — |

**事件**

| 事件 | 負載 |
| --- | --- |
| `click` | `MouseEvent` |

### Rust

**屬性** — `IconButton`

| 屬性 | 類型 | 預設值 | 說明 |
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

## 無障礙

- 務必傳 `aria-label`：光有字形什麼都命名不了，而 `title` 提示不算無障礙名稱。
- 按鈕是真正的 `<button>`，預設 `type="button"`，所以它永遠不會意外送出周圍的表單。
- 狀態圓點除非 `dotLabel` 給它名稱，否則就是 `aria-hidden` 的裝飾；請在那個標籤裡描述圓點所代表的狀態。
- `aria-expanded` 與 `aria-describedby` 之類的屬性穿透到按鈕元素；在 Rust 形態裡它們是明確的 props。

## 相關元件

- [HkIconButtonGroup](./icon-button-group.md) —— 圖示按鈕的選擇器或動作條。
- [Button](./button.md) —— 同一家族的文字按鈕。
- [HkHoverRevealAction](./hover-reveal-action.md) —— 把一列的圖示按鈕藏到懸停該列才出現。
