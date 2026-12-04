---
title: SidebarRailToggle 側欄軌道切換器
icon: panel-left-close
component:
  layer: layer2
  group: navigation
  order: 50
  vue: HkSidebarRailToggle
  rust: SidebarRailToggle
---

# SidebarRailToggle 側欄軌道切換器

`HkSidebarRailToggle` 是把側欄收合到圖示軌道、並讓它回來的圓形小按鈕。它跨在面板面向內容的框線上——圓心坐在框線上，所以一半懸在內容上方——而在側欄區域被懸停或聚焦之前，它看不見也不可點擊。幾何、顯現與淡出住在軌道樣式表裡，不在這個元件的標記裡。

- 這個控制項屬於有能力開軌道的面板。在 Vue 裡，[Sidebar](./sidebar.md) 的 `collapsible` prop 替你掛載它並把點擊接到軌道狀態機；本頁記載宿主自己放置時所得到的按鈕。
- 軌道與滿寬密度之間的內容交接是 `SidebarRailSwap`；這個元件只要求翻轉。面板與狀態機在 [Sidebar](./sidebar.md)。
- 這是外觀控制項，不是導覽列：面板裡的列請用 [NavItem](./nav-item.md) 或 [NavSidebar](./nav-sidebar.md)。

## 匯入

```tsx
import { HkSidebarRailToggle, isPointerOverRailToggle } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // SidebarRailToggle, RailToggleAction, is_pointer_over_rail_toggle
use hikari_components::prelude::*; // rsx!, VNode, EventHandler
```

Rust 形態是普通函式 `SidebarRailToggle(SidebarRailToggleProps { … })`。在 `rsx!` 裡每個 prop 都可以省略，而省略的 `expanded` 是 `true`——與 Vue 同一個預設。

## 狀態，以及字形方向

`expanded` 描述的是*側欄*，不是按鈕：`true`（預設）表示面板在滿寬而按壓會收合它，`false` 表示它是圖示軌道而按壓會展開它。按壓發出沒有負載的 `toggle`；元件自己不翻任何東西，所以宿主擁有狀態並把新值傳回。

字形跟隨那個方向——而它是*動作*的方向，不是面板的。滿寬時按鈕顯示兩個相向的雪佛龍（›‹，「把側欄擠進去」）；在軌道上它們背向（‹›，「讓它出來」）。那一對是鏡像對稱的，所以由右至左版面不需要翻轉字形，而雪佛龍不畫軸，所以它們讀成擠壓而不是指向某處的箭頭。

```hikari tsx
import { HkSidebarRailToggle } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const host: CSSProperties = {
  position: "relative",
  display: "flex",
  alignItems: "center",
  justifyContent: "space-between",
  gap: "16px",
  height: "96px",
  padding: "0 24px",
  borderRadius: "12px",
  background: "#eef2f7",
};

export default () => {
  const expanded = ref(true);
  return (
    <div style={host}>
      <span>{expanded.value ? "Full width" : "Icon rail"}</span>
      <HkSidebarRailToggle expanded={expanded.value} onToggle={() => { expanded.value = !expanded.value; }} />
    </div>
  );
};
```

```hikari rust
rsx! {
    div { style: "display:flex;align-items:center;justify-content:space-between;gap:16px;height:96px;padding:0 24px;border-radius:12px;background:#eef2f7",
        span { "Collapse →" }
        SidebarRailToggle { expanded: true }
        span { "Expand →" }
        SidebarRailToggle { expanded: false }
    }
}
```

Vue 樣本是活的：按壓發出 `toggle`，而宿主翻自己的旗標，那會反轉字形與標籤。Rust 快照是靜止的——它不執行處理器——所以並排展示兩個狀態；活宿主以同樣方式儲存 `expanded`，並經由 `on_toggle` 收到翻轉。

兩個樣本都對著普通淺色盒而不是真側欄繪製，所以什麼都沒被懸停，而區域也沒有 `hk-sidebar-rail-host` 類別：兩個圓停在 `opacity: 0`。它們是活的的控制項，只是淡出——把指標移到盒上（或用 Tab 進入）它們就出現。

## 它必須坐在哪裡：顯現與命中測試

按鈕在它的祖先區域被接觸之前是 `opacity: 0; pointer-events: none`。顯現選擇器錨在帶 `hk-sidebar-rail-host` 的祖先上：

```css
.hk-sidebar-rail-host:hover .hk-sidebar-rail-toggle,
.hk-sidebar-rail-host:focus-within .hk-sidebar-rail-toggle { opacity: 1; pointer-events: auto; }
```

所以在不帶那個類別的宿主上，控制項渲染成看不見也到不了——存在於標記裡，但既看不到也點不到。[Sidebar](./sidebar.md) 在設了 `collapsible` 時自己蓋上那個類別；訂製宿主必須加上它。同一個類別宣告圓的位置所讀的幾何 token（`--hk-sidebar-rail-toggle-size: 24px`、`--hk-sidebar-rail-border-width: 1px`），所以重調必須落在宿主上或宿主與切換器之間，永不在它之上的祖先。

因為圓坐在軌道自己的懸停表面上，指標停在按鈕上否則會上膛面板的懸停窺視並在游標底下開抽屜。宿主以把幾何包含測試餵進狀態機來阻止那件事：`isPointerOverRailToggle(host, x, y)` 在宿主裡找 `.hk-sidebar-rail-toggle` 並回報該點是否在其盒子兩像素內。用幾何而不是 `event.target` 是刻意的——顯現之前按鈕是 `pointer-events: none`，所以指標的目標是它底下的元素，而對目標做包含測試會說「不在切換器上」。

```hikari tsx
import { HkSidebarRailToggle, isPointerOverRailToggle } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const host: CSSProperties = {
  position: "relative",
  display: "flex",
  alignItems: "center",
  gap: "12px",
  height: "96px",
  padding: "0 24px",
  borderRadius: "12px",
  background: "#eef2f7",
};

export default () => {
  const expanded = ref(false);
  const resting = ref("move the pointer over the button");
  const track = (event: PointerEvent) => {
    const target = event.currentTarget as HTMLElement | null;
    resting.value = isPointerOverRailToggle(target, event.clientX, event.clientY)
      ? "the pointer is on the toggle"
      : "the pointer is elsewhere in the host";
  };
  return (
    <div style={host} onPointermove={track}>
      <span>{resting.value}</span>
      <HkSidebarRailToggle expanded={expanded.value} onToggle={() => { expanded.value = !expanded.value; }} />
    </div>
  );
};
```

上面的宿主只為示範帶自己的類別名（它不設 `hk-sidebar-rail-host`），所以按鈕在這裡由文件自己的樣式顯示；命中測試才是值得讀的部分——那是 [Sidebar](./sidebar.md) 每次指標移動與進入時所做的同一個呼叫。

## 無障礙名稱與狀態

圓是 24px 級距、ghost 變體的標準圖示按鈕，而雪佛龍對是 14px。圓形不是內建的：`.hk-icon-button` 從 `--hi-icon-button-radius` 畫它的角，那預設 8px 角。軌道樣式表在 `.hk-sidebar-rail-toggle .hk-icon-button` 上重指那個變數，所以按鈕只在 `.hk-sidebar-rail-toggle` 包裝裡是圓的——而這個元件永遠渲染那個包裝。

無障礙名稱來自翻譯表並跟隨狀態——滿寬時是 `hikari::sidebar.collapse`（「Collapse sidebar」），在軌道上是 `hikari::sidebar.expand`（「Expand sidebar」）——所以按鈕永遠描述它將執行的動作。`aria-expanded` 永遠以字面 `"true"` / `"false"` 渲染，而包裝的 `data-expanded` 屬性只在滿寬時存在；狀態標記是給樣式表的，而 ARIA 狀態是給輔助技術的。

名稱靠查表解析，所以字串在兩種形態相同；Rust 鏡像讀自己的 bundle key（`components.hk.sidebarRailToggle.*`），以同樣的英文作回落，而兩套 key 家族必須由出貨語言條目的人保持同步。

```hikari tsx
import { HkSidebarRailToggle } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", alignItems: "center", gap: "24px", padding: "16px 24px", borderRadius: "12px", background: "#eef2f7" };

export default () => (
  <div style={row}>
    <HkSidebarRailToggle expanded />
    <HkSidebarRailToggle expanded={false} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;align-items:center;gap:24px;padding:16px 24px;border-radius:12px;background:#eef2f7",
        SidebarRailToggle { expanded: true }
        SidebarRailToggle { expanded: false }
    }
}
```

<!-- api:start -->
## API

### Vue

**屬性**

| 名稱 | 類型 | 預設值 | 必填 |
| --- | --- | --- | --- |
| `expanded` | `Boolean` | `true` | — |

**事件**

| 事件 | 負載 |
| --- | --- |
| `toggle` | — |

### Rust

**屬性** — `SidebarRailToggle`

| 屬性 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `expanded` | `bool` | `true` | True while the sidebar is at FULL width (clicking will collapse); false while it is an icon rail (clicking will expand). |
| `on_toggle` | `Option<EventHandler<()>>` | `None` | The `toggle` emit (Vue: `emits: { toggle: () => true }`, no payload). |
| `class` | `String` | `""` | Fallthrough host class on the positioning wrapper (Vue: the single-root attr merge). |

<!-- api:end -->

## 無障礙

- 控制項是真的 `<button type="button">`，所以可用 Tab 到達、用 Enter 或 Space 按壓，且永不送出表單。
- 它的名稱永遠陳述當前狀態的動作（「Collapse sidebar」 / 「Expand sidebar」），那是螢幕閱讀器使用者按之前需要的；雪佛龍自己是 `aria-hidden`。
- `aria-expanded` 兩側都鏡像狀態。注意方向：它回報*側欄*是否展開，所以滿寬時播報「Collapse sidebar」的按鈕同時也是 `aria-expanded="true"`——與揭露控制項一致，但名稱與狀態指向相反——那個相反由「標示動作同時發布面板狀態」依構造而來，不是缺陷。
- 到按鈕的鍵盤路徑經由區域的 `:focus-within` 顯現：Tab 進側欄讓圓可見，而 Tab 依文件順序到達它（它是面板的最後子節點，在裁切之後）。把切換器渲染在可聚焦區域之外的訂製宿主，會失去那個可負擔性。
- 懸停窺視抽屜開著時按 Escape 會關掉窺視；那個綁定屬於 [Sidebar](./sidebar.md) 裡的狀態機，不是按鈕。
- 圓的盒子是 24px，低於 44px 觸控目標準則。它的環由樣式表以細陰影畫出，而懸停與聚焦時的墨色變化來自圖示按鈕家族，所以在那個尺寸仍可辨——但在只有觸控的版面裡，宿主應該把它放在更大的命中區。

## 相關元件

- [Sidebar](./sidebar.md) —— 掛載這個按鈕、顯現它並擁有收合狀態的有軌道能力面板。
- [SidebarRailSwap](./sidebar-rail-swap.md) —— 翻轉所驅動的軌道／滿版內容交接。
- [NavItem](./nav-item.md) —— 面板裡的列，在它們的圖示與滿版密度。
- [NavSidebar](./nav-sidebar.md) —— 那些列的現成帶。
