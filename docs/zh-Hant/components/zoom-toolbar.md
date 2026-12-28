---
title: 縮放工具列
icon: zoom-in
component:
  layer: layer3
  group: media-viewer
  order: 180
  vue: HkZoomToolbar
  rust: ZoomToolbar
---

# ZoomToolbar 縮放工具列

`HkZoomToolbar` 是騎在圖片或場景檢視器之上的浮動縮放簇：一顆縮小按鈕、一個百分比讀數、一顆放大按鈕，以及——只在視圖離開靜止狀態時——一顆重設按鈕。它經由 props 反映檢視器狀態、經由事件轉發意圖；它自己不執行任何縮放。

- 當檢視器已擁有縮放級別、只缺使用者要點的外觀時用它；元件兩側都無狀態，所以攝影機留在它該在的地方。
- Rust 鏡像 `ZoomToolbar` 是這個元件的一對一鏡像（同樣類別、同樣三個意圖、同樣渲染閘門），也是較舊 [ZoomControls 縮放控制](./zoom-controls.md)（兩半鏡像，`HkZoomControls` / `ZoomControls`）的預期替代品，後者自帶 signal、自帶 `--hi-*` token 家族與不同類別家族。
- 自帶平移縮放的完整攝影機表面是 [NodeCanvas](./node-canvas.md)；工具列是你掛在它上面的外觀。

## 匯入

```tsx
import { HkZoomToolbar } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // ZoomToolbar
use hikari_components::prelude::*; // ZoomToolbarProps, rsx!, VNode
```

在 Vue 裡元件只以其 `Hk*` 名字匯出。在 Rust 裡鏡像是普通函式 `ZoomToolbar(ZoomToolbarProps { … })`；在 `rsx!` 裡元素形式是 `ZoomToolbar { … }` 而每個 prop 都可以省略。

## 縮放、百分比與渲染閘門

`zoom` 是**縮放**而不是百分比：`1` 是 100%，而標籤是 `Math.round(zoom * 100)` 加 `%`。視圖既未縮放又無法再縮小時元件完全不渲染：

```text
if (!isZoomed && !canZoomOut) return null;
```

那個閘門正是工具列能無條件掛在檢視器之上的全部理由：靜止時——貼合或縮到最小——沒有東西可復原，所以外觀消失而圖片保住整個表面。

```hikari tsx
import { HkZoomToolbar } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { position: "relative", height: "96px", background: "#111418", borderRadius: "8px" };

export default () => (
  <div style={frame}>
    <HkZoomToolbar zoom={1.5} canZoomIn={true} canZoomOut={true} isZoomed={true} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "position:relative;height:96px;background:#111418;border-radius:8px",
        ZoomToolbar {
            zoom: 1.5,
            can_zoom_in: true,
            can_zoom_out: true,
            is_zoomed: true,
        }
    }
}
```

簇在樣式表裡是 `position: absolute`（右上，以表面的間距 token 內縮），所以它需要定位祖先——一個 `position: relative` 框架，或檢視器自己的畫布包裝。掛在頁面 body 上時它改釘在文件右上角。

## 三顆按鈕、它們的守衛與重設閘門

按鈕，依樣式表的順序：

| 槽 | 字形 | 類別 | `disabled` 時機 |
| --- | --- | --- | --- |
| Zoom out | lucide `zoom-out` 14px | `hk-zoom-btn` | `!canZoomOut` |
| Readout | — | `hk-zoom-label` | （不是控制項） |
| Zoom in | lucide `zoom-in` 14px | `hk-zoom-btn` | `!canZoomIn` |
| Reset | lucide `rotate-ccw` 14px | `hk-zoom-btn hk-zoom-reset-btn` | 永不——它要嘛渲染要嘛缺席 |

`isZoomed` 做雙重任務：它是上面元件閘門的一半，**也**是重設按鈕自己的渲染閘門。兩個步進按鈕在簇存在期間永遠存在；它們是停用而不是移除，所以簇保住寬度，而使用者看到到達限值而不是看著按鈕消失。重設按鈕以行內起點框線與步進按鈕分隔，那就是為什麼 out → label → in → reset 的順序是固定的而不是樣式偏好。

```hikari tsx
import { HkZoomToolbar } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = {
  position: "relative",
  height: "128px",
  background: "#111418",
  borderRadius: "8px",
  display: "grid",
  gap: "8px",
  alignContent: "start",
};

export default () => (
  <div style={frame}>
    <HkZoomToolbar zoom={4} canZoomIn={false} canZoomOut={true} isZoomed={true} />
    <HkZoomToolbar zoom={0.25} canZoomIn={true} canZoomOut={false} isZoomed={false} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "position:relative;height:128px;background:#111418;border-radius:8px;display:grid;gap:8px;align-content:start",
        ZoomToolbar {
            zoom: 4.0,
            can_zoom_in: false,
            can_zoom_out: true,
            is_zoomed: true,
        }
        ZoomToolbar {
            zoom: 0.25,
            can_zoom_in: true,
            can_zoom_out: false,
            is_zoomed: false,
        }
    }
}
```

第一簇在天花板——放大變灰，重設存在。第二簇在地板：它未縮放但仍能縮小，所以簇渲染時縮小變灰而**完全沒有重設按鈕**。注意兩簇都絕對定位在同一個框架裡，所以在預覽裡它們重疊；那是樣式表的定位，不是層疊缺陷。

## 標籤捨入與非有限情形

Vue 以 `Math.round(zoom * 100)` 捨入，那是半**向上**朝 +∞：`1.005` 讀 `101%`、`0.995` 讀 `100%`、`-0.004` 讀 `0%`——JavaScript 永不印 `-0`。Rust 鏡像以它自己的 `js_round` 而不是 `f64::round` 重現那點（後者把平局送離零，在正好 `x.5` 時會不一致），並加上一個 Vue 沒有答案的情形：非有限的 `zoom`（攝影機計算失敗產生的 `NaN`）在鏡像解析成 `0`，而 JavaScript 會印 `NaN%`。其他每個值都逐位元相同。

鏡像也為它的三個 `aria-label` 帶同樣的 i18n key（`components.hk.zoomToolbar.zoomOut` / `.zoomIn` / `.reset`，以英文字面量作回落）；Vue 讀 `hikari::zoomToolbar.*` 並帶同樣的回落，所以英文 DOM 兩側相同。

```hikari rust
rsx! {
    div { style: "position:relative;height:120px;background:#111418;border-radius:8px",
        ZoomToolbar {
            zoom: 1.005,
            can_zoom_in: true,
            can_zoom_out: true,
            is_zoomed: true,
        }
    }
}
```

```hikari tsx
import { HkZoomToolbar } from "@celestia-island/hikari";

export default () => (
  <div style={{ position: "relative", height: "120px", background: "#111418", borderRadius: "8px" }}>
    <HkZoomToolbar zoom={1.005} canZoomIn canZoomOut isZoomed />
  </div>
);
```

## 互動

兩種形態都無狀態：每次按壓發出意圖且什麼都不寫回。沒有 `update:zoom`——忽略事件的宿主會看到標籤留在原處而攝影機移動，所以接這些意圖是必須的，不是選填。

Vue 事件是 `zoomIn`、`zoomOut` 與 `reset`，都沒有負載。宿主應該移動自己的縮放、從它重算 `canZoomIn` / `canZoomOut` / `isZoomed`，並把它們傳回去。因為守衛是 props，忘記重算的宿主會留下什麼都不做的活按鈕，或該工作卻死掉的按鈕——元件永不自己推導守衛。

```hikari tsx
import { HkZoomToolbar } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { position: "relative", height: "96px", background: "#111418", borderRadius: "8px" };
const step = 1.25;
const zoom = ref(1);

export default () => {
  const apply = (next: number) => {
    zoom.value = Math.min(4, Math.max(0.25, Math.round(next * 100) / 100));
  };
  return (
    <div style={frame}>
      <HkZoomToolbar
        zoom={zoom.value}
        canZoomIn={zoom.value < 4}
        canZoomOut={zoom.value > 0.25}
        isZoomed={zoom.value !== 1}
        onZoomIn={() => apply(zoom.value * step)}
        onZoomOut={() => apply(zoom.value / step)}
        onReset={() => apply(1)}
      />
    </div>
  );
};
```

這一個刻意沒有 Rust 圍欄：鏡像唯一的狀態是 props，所以互動樣本的快照會是第一節同樣的靜止帧。Rust 宿主自己寫意圖——從事件讀新縮放、重新推導三個守衛、把它們當 `zoom` / `can_zoom_in` / `can_zoom_out` / `is_zoomed` 傳回。

觸控路徑是同樣三顆按鈕——工具列自己沒有手勢、沒有雙擊、沒有長按。滾輪與捏合屬於底下的檢視器，那就是為什麼工具列完全不帶手勢處理器。

## Rust：受控攝影機，以及鏡像略過什麼

鏡像是 props 的純函式。`zoom` 預設 `1.0`（Vue 標它必填；Rust prop 必須可 `Default` 建構），三個守衛預設 `false`，而三個意圖是型別 `Option<EventHandler<MouseEvent>>` 的 `on_zoom_in` / `on_zoom_out` / `on_reset`。按鈕是 `variant: ghost, size: sm` 的鏡像 `Button`，正如 Vue 渲染 `HButton`——樣式表的 `.hk-zoom-btn.hk-btn` 規則只在兩個類別家族落在同一元素時匹配，所以手搓的按鈕元素會失去 24×24 尺寸。

原始碼檔頭所記載的差異：

- **沒有貼合控制。** 標準原始碼正好三個意圖（out / in / reset）。這裡沒有「fit」按鈕也沒有階梯：縮放級別屬於餵 `zoom` 的檢視器，而元件裡唯一的級別數學是百分比標籤。±5% / ±15% 階梯住在小地圖家族，不在這裡。
- **字形是受信任的靜態標記。** 鏡像經由自己 `display:contents` 宿主上的 `dangerous_inner_html` 掛載 lucide 的 path 資料（`rsx!` 的 `svg {}` 子節點會在 HTML 命名空間裡建立而永不畫出）。每個包裝帶 lucide 自己的 `class="lucide lucide-{name}-icon lucide-{name}"` 加 `aria-hidden="true"`，所以按鈕的 `aria-label` 在兩種形態都仍是無障礙名稱。
- **標籤來自 i18n key。** 鏡像讀 `components.hk.zoomToolbar.*`，而 Vue 在渲染函式裡硬寫英文字面量；回落是同樣的詞，所以英文 DOM 相同，只有本地化建置不同。
- **`zoom` 有預設值。** Vue 的 `required` 標記在可 `Default` 建構的 props 結構上沒有 Rust 等價物，所以省略的 `zoom` 渲染 `100%` 而不是建不起來。

最後一點的後果在快照本身就看得到：`zoom` 是唯一一個在呼叫點省略時會**改變像素**的 props 差異，而守衛才是閘控按鈕的東西——所以永遠明確傳四個，兩個預覽就會相符。

快照永不執行事件處理器，所以上面每個範例的 Rust 一側都是靜止帧：按鈕帶它們的 `disabled` 屬性，或重設按鈕缺席，而什麼都按不了。

*Rust 快照備註：* 卡片展示鏡像發出的靜態 HTML——逐屬性就是 Vue 在互動之前所渲染的，不是活的 widget。

<!-- api:start -->
## API

### Vue

**屬性**

| 名稱 | 類型 | 預設值 | 必填 |
| --- | --- | --- | --- |
| `zoom` | `Number` | — | ✓ |
| `canZoomIn` | `Boolean` | — | ✓ |
| `canZoomOut` | `Boolean` | — | ✓ |
| `isZoomed` | `Boolean` | — | ✓ |

**事件**

| 事件 | 負載 |
| --- | --- |
| `zoomIn` | — |
| `zoomOut` | — |
| `reset` | — |

### Rust

**屬性** — `ZoomToolbar`

| 屬性 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `zoom` | `f64` | `1.0` | The viewer's zoom SCALE (Vue: `zoom`, required there; `1.0` here because Rust props need a `Default`). |
| `can_zoom_in` | `bool` | `false` | Gate for the zoom-in button (Vue: `canZoomIn`, required). |
| `can_zoom_out` | `bool` | `false` | Gate for the zoom-out button AND half of the component gate (Vue: `canZoomOut`, required). |
| `is_zoomed` | `bool` | `false` | Half of the component gate and the reset button's render gate (Vue: `isZoomed`, required). |
| `on_zoom_in` | `Option<EventHandler<MouseEvent>>` | `None` | Zoom-in intent (Vue: `emit("zoomIn")`). |
| `on_zoom_out` | `Option<EventHandler<MouseEvent>>` | `None` | Zoom-out intent (Vue: `emit("zoomOut")`). |
| `on_reset` | `Option<EventHandler<MouseEvent>>` | `None` | Reset intent (Vue: `emit("reset")`). |

<!-- api:end -->

## 無障礙

- 每顆按鈕的無障礙名稱是它的 `aria-label`——「Zoom out」、「Zoom in」、「Reset zoom」——而字形是 `aria-hidden` 裝飾。字形不播報任何東西，所以標籤就是全部契約。
- 百分比讀數是帶 `user-select: none` 的純 span。它不是 `role="status"`，也不自己播報：想讓新級別被說出的宿主必須播報它，因為默默改變的讀數對螢幕閱讀器不可見。
- `disabled` 只在限值期間把步進按鈕移出 Tab 順序——它是原生停用按鈕，所以瀏覽器處理焦點丟失；重設按鈕永不「停用」，它缺席，那是「沒有東西可重設」的正確形狀。
- 簇是 `position: absolute` 且不帶自己的角色：它不是工具列地標，所以不出現在地標清單裡。檢視器需要作為群組導覽時，請把它放進檢視器自己的標籤裡。
- 對比：讀數在 85% 不透明度、帶背景模糊的表面上用低調墨色 token。在雜亂照片上，模糊是讓它可讀的東西；移除背景濾鏡的宿主（不支援的瀏覽器）得到半透明面板上的純低調墨色。

## 相關元件

- [ZoomControls 縮放控制](./zoom-controls.md) —— 較舊的縮放簇，在兩半上鏡像（`HkZoomControls` / `ZoomControls`），帶自己的 signal 與 token 家族；新表面請偏好這個元件。
