---
title: 空狀態
icon: inbox
component:
  layer: layer1
  group: feedback
  order: 80
  vue: HkEmptyState
  rust: EmptyState
---

# EmptyState 空狀態

`HkEmptyState` 是「這裡還沒有東西」的面板：一個字形、選填的標題、一行輔助文案與一個動作插槽，排版可以是受限的頁面卡片，也可以是延伸填滿宿主的區域。同一個元件也渲染那個面板的載入變體。

- 從內容裡面加下一項的清單想要的是 [HkAddTile](./add-tile.md)：一塊虛線方磚，顯示新東西會去哪裡，而不是整個面板解釋它的缺席。
- 形狀已經知道的區域，載入時用 [HkSkeleton](./skeleton.md) 填更好；空狀態是給載入回來卻是空的時候。
- 佔據整個表面的等待是 [HkLoadingVeil](./loading-veil.md)，而不是設成 `loading` 的空狀態。

## 匯入

```tsx
import { HkEmptyState } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // EmptyState, EmptyStateFit
use hikari_components::prelude::*; // rsx!, VNode
```

## 標題、說明與動作

`title` 與 `description` 是兩行文案；兩者都選填，而空字串什麼都不渲染，所以宿主可以把它沒有算過的值直接傳進來。動作插槽永遠坐在它們下方自己的盒子裡——一顆 [Button](./button.md)、一個連結、一對按鈕。在 Rust 鏡像裡插槽是 `action` 元素 prop，而就算插槽是空的盒子也會渲染，與 Vue 完全相同。`description` 裡自帶的換行會被保留成換行（面板文案標準把破折號並列寫成換行），因此宿主可以直接傳多行補充說明，不會被折疊成一行。

```hikari tsx
import { HkEmptyState, HkButton } from "@celestia-island/hikari";

export default () => (
  <HkEmptyState
    title="No invoices yet"
    description="Invoices you issue will be listed here."
    v-slots={{ action: () => <HkButton variant="primary">Create the first invoice</HkButton> }}
  />
);
```

```hikari rust
rsx! {
    EmptyState {
        title: Some("No invoices yet".to_string()),
        description: Some("Invoices you issue will be listed here.".to_string()),
        action: Some(rsx! {
            Button { variant: ButtonVariant::Primary, "Create the first invoice" }
        }),
    }
}
```

## 貼合與表面

`fit` 選框架：`page`（預設）是給桌機閱讀表面的受限、置中卡片，而 `fill` 延伸到宿主容器，那是表格內容體或標籤頁面板想要的。`overlay` 是第三種框架：以 `position: absolute; inset: 0` 覆蓋最近的有定位祖先，頁面根不必自備包裝層就能把空狀態置中——外殼保證每個子頁面的空狀態都以此落位居中。這一層對指標透明，底下的內容照常命中；卡片子樹則被抬回 `pointer-events: auto`，動作插槽的按鈕照樣可點。行內留白沿用家族度量（24px 下限、56rem 列上限，手機 12px）。`boxed` 畫元件自己的表面——背景、框線、模糊——預設關閉，因為大多數宿主已經帶了一個；卡片裡的裝框空狀態讀起來會像第二層巢狀佔位。 overlay 相對最近的定位祖先置中（`position: absolute; inset: 0` 的頁面根，或有確定尺寸的 `relative` 容器），寬度規則與 page 變體一致（手機上為全寬減 12px 邊距，桌面端用同一上限），因此 `boxed` + `overlay` 畫出的是置中的卡片；若沒有定位祖先，它會鋪滿視口——忘了給頁面根定位的宿主會把提示畫到頁面外殼之上。

```hikari tsx
import { HkEmptyState } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const region: CSSProperties = {
  height: "220px",
  border: "1px dashed #a1a1aa",
  borderRadius: "8px",
};
const column: CSSProperties = { display: "grid", gap: "16px" };

export default () => (
  <div style={column}>
    <HkEmptyState fit="fill" title="Nothing selected" description="Pick a row to see its details." />
    <div style={region}>
      <HkEmptyState fit="fill" title="No results" />
    </div>
    <HkEmptyState boxed title="No projects" description="Projects you create appear on this page." />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px",
        EmptyState {
            fit: EmptyStateFit::Fill,
            title: Some("Nothing selected".to_string()),
            description: Some("Pick a row to see its details.".to_string()),
        }
        div { style: "height:220px;border:1px dashed #a1a1aa;border-radius:8px",
            EmptyState { fit: EmptyStateFit::Fill, title: Some("No results".to_string()) }
        }
        EmptyState {
            boxed: true,
            title: Some("No projects".to_string()),
            description: Some("Projects you create appear on this page.".to_string()),
        }
    }
}
```

## 圖示與載入變體

圖示插槽取代預設的 48px 包裹字形；在 Vue 裡它是經由插槽傳入的圖示元件或任何可渲染節點，在 Rust 裡它是 `icon` 元素 prop。有 `loading` 時，面板整個丟掉字形、文案與動作，只顯示一個置中的轉圈，成為忙碌的 `status` 區域——宿主在重新抓取同一份清單時所用的形狀。

```hikari tsx
import { HkEmptyState, HkIcon } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px" };

export default () => (
  <div style={column}>
    <HkEmptyState
      title="No connections"
      description="Connect a workspace to start syncing."
      v-slots={{ icon: () => <HkIcon name="Upload" size={48} /> }}
    />
    <HkEmptyState loading />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px",
        EmptyState {
            title: Some("No connections".to_string()),
            description: Some("Connect a workspace to start syncing.".to_string()),
            icon: Some(rsx! { Icon { icon: MdiIcon::Upload, size: 48 } }),
        }
        EmptyState { loading: true }
    }
}
```

## 無障礙

- 載入變體是 `status` 區域，帶 `aria-busy="true"` 與一行螢幕閱讀器專用文字（「Loading」），因為沒有文字的即時區域在轉圈出現時什麼都不播報。
- 其他每個變體都是普通內容：標題是段落而不是標題，所以若面板必須出現在頁面大綱裡，請在周圍的頁面給它自己的標題。
- 動作插槽是普通的可聚焦內容；請在那裡只保留一個主要動作，好讓面板讀起來像單一步驟。
- 預設字形是裝飾，不帶標籤——當缺席需要解釋時，請在 `title` / `description` 裡說，而不是在圖示裡。

<!-- api:start -->
## API

### Vue

**屬性**

| 名稱 | 類型 | 預設值 | 必填 |
| --- | --- | --- | --- |
| `title` | `String` | `undefined` | — |
| `description` | `String` | `undefined` | — |
| `icon` | `[Object, Function] as PropType<Component>` | `undefined` | — |
| `loading` | `Boolean` | `false` | — |
| `fit` | `String as PropType<HkEmptyStateFit>` | `"page"` | — |
| `boxed` | `Boolean` | `false` | — |

### Rust

**屬性** — `EmptyState`

| 屬性 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `title` | `Option<String>` | `None` | Heading text; absent (or empty) omits `p.hk-empty-title` — Vue's default is `undefined` and its template tests truthiness. |
| `description` | `Option<String>` | `None` | Supporting copy; same truthiness rule as `title`. |
| `icon` | `Option<Element>` | `None` | Icon slot content (wins over nothing else — see the header delta: Vue's `props.icon` component and its `icon` slot collapse into this one field). |
| `loading` | `bool` | `false` | Loading variant: only the centered spinner plus the screen-reader text. |
| `fit` | `EmptyStateFit` | `EmptyStateFit::Page` | `page` (default) or `fill`. |
| `boxed` | `bool` | `false` | Draw the component's own surface (Vue default false — most hosts bring their own surface). |
| `action` | `Option<Element>` | `None` | Action slot content, rendered inside `div.hk-empty-action` (non-loading only, even when empty). |

<!-- api:end -->

## 相關元件

- [HkSkeleton](./skeleton.md) —— 仍在載入的區域所用的佔位形狀。
- [HkSpinner](./spinner.md) —— 載入變體所建於其上的忙碌指示。
- [HkAddTile](./add-tile.md) —— 清單的內容內「新增」可負擔性。
- [HkLoadingVeil](./loading-veil.md) —— 整面等待用的阻擋式覆蓋層。
- [Button](./button.md) —— 動作插槽的常客。
- [HkAlert](./alert.md) —— 條件而不是缺席的訊息條。
