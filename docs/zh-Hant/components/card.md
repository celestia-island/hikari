---
title: Card 卡片
icon: rectangle-vertical
component:
  layer: layer1
  group: data-display
  order: 30
  vue: HkCard
  rust: Card
---

# Card 卡片

`HkCard` 是標準表面：一個帶框線、模糊背景的面板，把相關內容歸在選填的頁首與選填的頁腳之下。它擁有函式庫的容器內距 token，而且有了 `scrollable`，它的內容體就成為卡片唯一的滾動區，所以宿主永遠不必巢狀自己的滾動層。

- 為某一列標註的短狀態行或計數是 [Badge](./badge.md)，不是卡片。
- 邀請第一個項目的空表面——虛線的「再加一個」——是方磚而不是卡片。
- 卡片只是呈現；整個表面上的點擊處理器是宿主的，見本頁的互動備註。

## 匯入

```tsx
import { HkCard } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Card, HkPad
use hikari_components::prelude::*; // rsx!, VNode, EventHandler, MouseEvent
```

Rust 形態是普通函式 `Card(CardProps { … })`。在 `rsx!` 裡每個 prop 都可以省略，省略的 prop 取預設值，而元件的子節點填滿內容體插槽。

## 頁首、內容體與頁腳

`title` 在頁首裡渲染 `h3.hk-card-title`；`#header` 插槽整個取代那份頁首內容，並優先於 `title`。預設插槽是內容體。`#footer` 插槽只在被給時渲染，並以自己的上邊框分隔。

```hikari tsx
import { HkCard } from "@celestia-island/hikari";
import { HkButton } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "360px" };

export default () => (
  <div style={column}>
    <HkCard
      title="Deployment"
      v-slots={{
        default: () => <p>The last release went out twelve minutes ago.</p>,
        footer: () => <HkButton size="sm" variant="secondary">View log</HkButton>,
      }}
    />
    <HkCard
      v-slots={{
        header: () => <strong>Custom header</strong>,
        default: () => <p>The header slot replaces the title entirely.</p>,
      }}
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:360px",
        Card {
            title: Some("Deployment".to_string()),
            footer: Some(rsx! { p { "View log" } }),
            p { "The last release went out twelve minutes ago." }
        }
        Card {
            header: Some(rsx! { strong { "Custom header" } }),
            p { "The header slot replaces the title entirely." }
        }
    }
}
```

## 內距

內容體的內縮讀取共用的 `--hk-pad` token，預設為卡片歷史上的 16px。`padding` prop 把具名級距對映到該 token——`none`、`xs`、`sm`、`md`、`lg`——而 `padded={false}` 整個去掉內縮（`hk-card-body-unpadded` 類別）。`padded` 為 false 時明確的 `padding` 仍然套用，因為無內距規則讀的是同一個 token，只是以 `0` 作為它的回落值。

Rust 鏡像以 `Option<HkPad>` 取同樣的刻度；`None` 保持歷史外觀，與 Vue 的未設定 prop 完全相同。`HkPad` 住在 crate 的 `utils` 模組而不是 prelude，所以樣本把它寫成 `hikari_components::utils::HkPad`。

```hikari tsx
import { HkCard } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "360px" };

export default () => (
  <div style={column}>
    <HkCard title="Default inset">
      <p>The body sits on its own padding.</p>
    </HkCard>
    <HkCard title="No inset" padded={false}>
      <p>Content runs edge to edge.</p>
    </HkCard>
    <HkCard title="Wide inset" padding="lg">
      <p>Roomy content.</p>
    </HkCard>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:360px",
        Card { title: Some("Default inset".to_string()),
            p { "The body sits on its own padding." }
        }
        Card {
            title: Some("No inset".to_string()),
            padded: false,
            p { "Content runs edge to edge." }
        }
        Card {
            title: Some("Wide inset".to_string()),
            padding: Some(hikari_components::utils::HkPad::Lg),
            p { "Roomy content." }
        }
    }
}
```

## 可滾動內容體與懸停

有了 `scrollable`，卡片變成直欄：頁首與頁腳保持自然高度，內容體填滿其餘並滾動，而內容內距移進滾動區，好讓滾動條貼著卡片邊緣。卡片需要從它的 context 得到高度——網格拉伸、max-height，或 flex 父節點——否則沒有東西可滾動。在 Rust 鏡像裡那個盒子必須是包裝：`CardProps` 不宣告 `style` 欄位，所以卡片不渲染自己的高度，樣本把高度交給外圍的 `div`。

`hoverable` 加上指標游標與邊框強調：邊框變亮，按壓時再變淡，而卡片在可聚焦時取得可見的焦點環。不涉及 transform，所以懸停永遠不會推開鄰居。

```hikari tsx
import { HkCard } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "360px" };
const body: CSSProperties = { maxHeight: "120px" };

export default () => (
  <div style={column}>
    <HkCard title="Scrollable" scrollable style={body}>
      <p>Line one.</p>
      <p>Line two.</p>
      <p>Line three.</p>
      <p>Line four.</p>
      <p>Line five.</p>
      <p>Line six.</p>
    </HkCard>
    <HkCard title="Hoverable" hoverable>
      <p>Hover or focus it to see the border emphasis.</p>
    </HkCard>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:360px",
        div { style: "max-height:120px",
            Card { title: Some("Scrollable".to_string()), scrollable: true,
                p { "Line one." }
                p { "Line two." }
                p { "Line three." }
                p { "Line four." }
                p { "Line five." }
                p { "Line six." }
            }
        }
        Card { title: Some("Hoverable".to_string()), hoverable: true,
            p { "Hover or focus it to see the border emphasis." }
        }
    }
}
```

## 互動

卡片為表面上任何地方的按壓發出 `click`，可懸停卡片就是這樣被做成整面目標的。處理器不談可聚焦性，而元件不接受 `tabindex` prop——屬性穿透到根 `<div>`，但 Vue 的 JSX 型別只接受元件宣告過的 prop，所以包裝元素才是把卡片放進 Tab 順序的可移植方式。`hoverable` 的樣式是那份契約的視覺一半。

Rust 鏡像經由 `onclick` 回報同一次按壓。快照從不執行事件處理器，所以下面只有 Vue 樣本是互動的。

```hikari tsx
import { ref } from "vue";
import { HkCard } from "@celestia-island/hikari";

export default () => {
  const opens = ref(0);
  return (
    <div
      role="button"
      tabindex="0"
      onKeydown={(event: KeyboardEvent) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          opens.value += 1;
        }
      }}
    >
      <HkCard
        title="Open me"
        hoverable
        onClick={() => {
          opens.value += 1;
        }}
      >
        <p>
          Opened {opens.value} {opens.value === 1 ? "time" : "times"}.
        </p>
      </HkCard>
    </div>
  );
};
```

```hikari rust
rsx! {
    Card {
        title: Some("Open me".to_string()),
        hoverable: true,
        onclick: Some(EventHandler::new(|_event: MouseEvent| {})),
        p { "A press on any part of the card reaches this handler." }
    }
}
```

<!-- api:start -->
## API

### Vue

**屬性**

| 名稱 | 類型 | 預設值 | 必填 |
| --- | --- | --- | --- |
| `title` | `String` | `undefined` | — |
| `hoverable` | `Boolean` | `false` | — |
| `padded` | `Boolean` | `true` | — |
| `padding` | `String as PropType<HkPad>` | `undefined` | — |
| `scrollable` | `Boolean` | `false` | — |
| `class` | `String` | `""` | — |

**事件**

| 事件 | 負載 |
| --- | --- |
| `click` | `MouseEvent` |

### Rust

**屬性** — `Card`

| 屬性 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `title` | `Option<String>` | `None` | Header title (`h3.hk-card-title`). |
| `hoverable` | `bool` | `false` | Hover lift (`hk-card-hoverable`). |
| `padded` | `bool` | `true` | Body padding (Vue default true; false emits `hk-card-body-unpadded`). |
| `padding` | `Option<HkPad>` | `None` | Shared container-padding override (`--hk-pad`; see `utils::pad`). |
| `scrollable` | `bool` | `false` | Turn the body into a scroll region (`hk-card-scrollable`). |
| `class` | `String` | `""` | — |
| `header` | `Option<Element>` | `None` | Header slot content (wins over `title`). |
| `footer` | `Option<Element>` | `None` | Footer slot content. |
| `children` | `Element` | `(empty)` | — |
| `onclick` | `Option<EventHandler<MouseEvent>>` | `None` | Fired on a click anywhere on the card. |

<!-- api:end -->

## 無障礙

- 卡片是普通的 `<div>`：沒有地標角色，也沒有無障礙名稱。`title` 是真的 `h3`，所以它確實加入標題大綱——請相對於頁面自己的標題保持層級合理，而當卡片的說明文字不該是標題時，請用 `#header` 插槽。
- `hoverable` 卡片看起來可點，所以它也必須能用鍵盤操作。卡片不宣告 `tabindex` prop，所以可移植的形狀是在卡片外面套一個可聚焦的包裝（`role="button"` 與 `tabindex="0"`，並處理 Enter / Space），或在卡片裡放一顆按鈕承載真正的動作。元件會在本身可聚焦的卡片上提供焦點環，但不提供按鍵處理。
- 可滾動的內容體就是滾動容器；鍵盤使用者只有在它可聚焦時才到得了，所以當它的內容必須不用指標也能滾動時，請給它 `tabindex="0"`。

## 相關元件

- [Badge](./badge.md) —— 通常坐在卡片頁首裡的小語氣編碼標籤。
- [Tag](./tag.md) —— 可移除晶片，用於卡片內的篩選條件與選取項。
- [HkAvatar](./avatar.md) —— 卡片擁有者列的身分晶片。
