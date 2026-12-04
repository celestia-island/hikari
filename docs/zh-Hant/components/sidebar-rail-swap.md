---
title: SidebarRailSwap 側欄軌道切換
icon: arrow-left-right
component:
  layer: layer2
  group: navigation
  order: 60
  vue: HkSidebarRailSwap
  rust: SidebarRailSwap
---

# SidebarRailSwap 側欄軌道切換

`HkSidebarRailSwap` 是可收合側欄的內容交接：你給它側欄內容體的兩種密度——圖示軌道與滿寬直欄——而它經由不透明度溶解交換它們，每一代釘在自己的寬度。它補上每個手搓軌道都有的缺陷：面板的 `width` 在動畫而密度瞬間改變，所以單一已掛載的內容體在動畫中的寬度被重新排版——滿寬列在展開時被壓進仍是 56px 的面板，收合時從仍是寬的面板滑出去。

- 交換是軌道能力的內容那一半；驅動它的懸停切換器是 [SidebarRailToggle](./sidebar-rail-toggle.md)，而交換必須坐在其中的裁切容器是軌道宿主的 `.hk-sidebar-rail-clip`（見下方宿主契約）。設了 `collapsible` 時 [Sidebar](./sidebar.md) 會掛載兩者，所以你只在訂製宿主裡手動組裝。
- 兩個只在原地交換、不涉寬度的視圖，底層溶解是 `HkCrossfade`——這個元件組合它，而不是發明第二個淡出。
- 區段在一欄裡收合到頁首的側欄是手風琴，不是密度翻轉；這個元件只把一個內容體換成另一個。

## 匯入

```tsx
import { HkSidebarRailSwap } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // SidebarRailSwap, SidebarRailSwapProps
use hikari_components::prelude::*; // rsx!, VNode, EventHandler
```

Rust 形態是普通函式 `SidebarRailSwap(SidebarRailSwapProps { … })`。在 `rsx!` 裡每個 prop 都可以省略；省略的 `rail` 是 `false`，而寬度預設 `56px` / `280px`，正是 Vue 的預設。交換的 Rust 形態是**受控**的，不是自驅動的：想要溶解的宿主把 `phase` / `previous` / `previous_key` 傳進自己的狀態機（見最後一節）。

## 兩代，一次溶解

`rail` 選哪一代上台：`true` 是圖示軌道（收合密度），`false` 是完整側欄（含窺視）。那一代渲染在帶 key 的項目裡，其 `data-crossfade-key` 是 `"rail"` 或 `"full"`，而軌道那一代——也只有軌道那一代——帶 `data-rail="true"`。請把密度衣裝瞄準那個包裝，永不瞄準交換根：宿主層級屬性會隨狀態翻轉，並在溶解中途重新為凍結的離開副本上樣式。

寬度是釘在那一代上的行內不透明 CSS 字串。不設定就用 `56px` / `280px`；`var()` 引用直接透傳，所以經由 token 重調面板寬度的宿主只需交進同一個 token。請給交換它面板實際靜止的寬度——樣式表把交換縮到最寬那一代的尺寸，那就是讓「原始內容寬度」保證成為結構性而非逐帧的原因。

下面的 TSX 樣本用核取方塊驅動 `rail`，好讓交換可被觀察；Rust 樣本是兩個靜止狀態並排，因為快照永不執行事件處理器。

```hikari tsx
import { ref } from "vue";
import { HkSidebarRailSwap } from "@celestia-island/hikari";
import { HkCheckbox } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stage: CSSProperties = {
  display: "flex",
  alignItems: "flex-start",
  gap: "16px",
  borderRadius: "12px",
  overflow: "hidden",
  background: "#eef2f7",
  padding: "8px",
};
const railLabel: CSSProperties = { fontSize: "12px" };
const fullLabel: CSSProperties = { fontSize: "12px", whiteSpace: "nowrap" };

export default () => {
  const rail = ref(false);
  return (
    <div style={stage}>
      <HkSidebarRailSwap rail={rail.value} railWidth="56px" expandedWidth="200px">
        {rail.value ? <span style={railLabel}>Rail body</span> : <span style={fullLabel}>Full sidebar body</span>}
      </HkSidebarRailSwap>
      <HkCheckbox modelValue={rail.value} onUpdate:modelValue={(v: boolean) => { rail.value = v; }} label="Collapsed" />
    </div>
  );
};
```

```hikari rust
rsx! {
    div { style: "display:flex;align-items:flex-start;gap:16px;border-radius:12px;overflow:hidden;background:#eef2f7;padding:8px",
        SidebarRailSwap {
            rail: true,
            rail_width: "56px".to_string(),
            expanded_width: "200px".to_string(),
            span { style: "font-size:12px", "Rail body" }
        }
        SidebarRailSwap {
            rail: false,
            rail_width: "56px".to_string(),
            expanded_width: "200px".to_string(),
            span { style: "font-size:12px;white-space:nowrap", "Full sidebar body" }
        }
    }
}
```

## 宿主契約

交換發出兩個屬於軌道家族共用樣式表而不是自己的類別：`hk-sidebar-rail-swap` 搭在溶解根上，而 `hk-sidebar-rail-generation` 包住內容體。兩者都不在這裡宣告——Vue 元件匯入 `HkSidebarRail.scss` 取幾何，自己不附樣式表，而 Rust 鏡像的 `styles()` 出於同樣理由為空。由此得出兩條規則，宿主必須兩者都守住：

- 交換必須是 `.hk-sidebar-rail-clip` 的**直接子節點**。樣式表的尺寸規則是子組合器；嵌套深一層的交換得不到 flex 軌道，並在裁切直欄裡收合到內容寬度。
- 裁切需要祖先 `.hk-sidebar-rail-host`，那是承載面板寬度與軌道 token 的東西。

下面是那個結構的縮小版：裁切得到 120px 視窗，而裡面每一代釘在自己的寬度（軌道 `56px`、滿版 `200px`），所以裁切有東西可切。Rust 樣本在那一個裁切裡並排渲染兩代——`rsx!` 無法在元素內對宿主變數分支，`let` 也不能住在裡面，所以兩個內容體都在 `rsx!` 之前建好。

```hikari tsx
import { ref } from "vue";
import { HkSidebarRailSwap } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const clip: CSSProperties = { width: "120px", overflow: "hidden", background: "#eef2f7" };
const host: CSSProperties = { display: "flex", flexDirection: "column", gap: "4px", padding: "8px" };
const railLabel: CSSProperties = { fontSize: "12px" };
const fullLabel: CSSProperties = { fontSize: "12px", whiteSpace: "nowrap" };

export default () => {
  const rail = ref(true);
  return (
    <div class="hk-sidebar-rail-host" style={host}>
      <div class="hk-sidebar-rail-clip" style={clip}>
        <HkSidebarRailSwap rail={rail.value} railWidth="56px" expandedWidth="200px">
          <span style={rail.value ? railLabel : fullLabel}>{rail.value ? "A" : "Accounts"}</span>
        </HkSidebarRailSwap>
      </div>
      <button type="button" onClick={() => { rail.value = !rail.value; }}>
        {rail.value ? "Expand" : "Collapse"}
      </button>
    </div>
  );
};
```

```hikari rust
let rail_body: Element = rsx! { span { style: "font-size:12px", "A" } };
let full_body: Element = rsx! { span { style: "font-size:12px;white-space:nowrap", "Accounts" } };
rsx! {
    div { class: "hk-sidebar-rail-host", style: "display:flex;flex-direction:column;gap:4px;padding:8px",
        div { class: "hk-sidebar-rail-clip", style: "width:120px;overflow:hidden;background:#eef2f7",
            SidebarRailSwap {
                rail: true,
                rail_width: "56px".to_string(),
                expanded_width: "200px".to_string(),
                {rail_body}
            }
            SidebarRailSwap {
                rail: false,
                rail_width: "56px".to_string(),
                expanded_width: "200px".to_string(),
                {full_body}
            }
        }
    }
}
```

## 一次切換的代價，以及兩種形態的差異

每次翻轉都**重新掛載進來的**那一代，與標籤面板交換相同：捲過的內容體讓進來的副本從頂端開始，而插槽裡的不受控狀態不會延續。需要狀態活過翻轉的宿主，請把它抬到交換之上（一個 provide/inject store），而不是留在插槽內某個實例 ref 裡。選單自己的折疊狀態是已記載的例外，不是這個元件造成的——軌道外殼把它留在交換之上。

焦點是另一個代價。溶解結束時離開那一代帶著 `inert` 與 `aria-hidden` 卸載，所以聚焦的後代被模糊；軌道套件自己的關閉路徑把焦點交給切換器，但驅動自己關閉路徑的訂製宿主擁有那個交接。溶解進行期間兩代都在畫面上，而離開那個丟掉指標事件。

圖示飛行層——圖示從展開位置滑進軌道欄——只在 Vue 一側，經由 `useRailIconFlight`；它不是交換自己 props 的一部分，而選擇參與的圖示必須帶 `data-flip-icon="<row key>"`（由選單蓋上）才會參與。**[D]** Rust 鏡像宣告飛行詞彙與它的計時數學（`RAIL_FLIP_ICON_ATTR`、`rail_flight_window_ms`、`rail_flight_sweep_ms` 等）但不附飛行：出貨的產物沒有 DOM 可量測或複製，所以那裡溶解就是交接。

**[D]** 溶解本身在 Rust 是**受控**而不是擁有：鏡像 `Crossfade` 沒有過渡鉤子，所以交換轉發 `phase` / `previous` / `previous_key`，而在 `Idle` 預設下正好一代被掛載。**[D]** 預設插槽的 `{ rail }` 參數沒有 tairitsu 對應物——`children` 照原樣渲染，所以宿主自己對同一個 `rail` 值分支。**[D]** 空寬度在 Rust 完全不渲染行內寬度（Vue 會發出空的 `style=""`）。

<!-- api:start -->
## API

### Vue

**屬性**

| 名稱 | 類型 | 預設值 | 必填 |
| --- | --- | --- | --- |
| `rail` | `Boolean` | `false` | — |
| `railWidth` | `String` | `"56px"` | — |
| `expandedWidth` | `String` | `"280px"` | — |

### Rust

**屬性** — `SidebarRailSwap`

| 屬性 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `rail` | `bool` | `false` | Which generation is active: true = the icon rail (the collapsed density), false = the full sidebar (including a peek). |
| `rail_width` | `String` | `"56px".to_string()` | Pinned width of the RAIL generation (Vue: `railWidth`, default `56px`). |
| `expanded_width` | `String` | `"280px".to_string()` | Pinned width of the EXPANDED generation (Vue: `expandedWidth`, default `280px`) — a CSS length or a `var()` reference. |
| `phase` | `CrossfadePhase` | `CrossfadePhase::Idle` | The controlled crossfade phase (see the header delta): `Idle` renders the settled single-generation state. |
| `previous_key` | `Option<String>` | `None` | Key of the generation the host is still holding for the dissolve (Vue: the leaving item's key, owned by `<Transition>`). |
| `previous` | `Option<Element>` | `None` | The frozen outgoing generation (Vue: `<Transition>`'s retained vnode). |
| `children` | `Element` | `(empty)` | The generation's content (Vue: the default slot; see the header delta about the scoped `{ rail }` parameter). |
| `class` | `String` | `""` | Fallthrough host class, appended after `hk-sidebar-rail-swap` (Vue's attr merge onto HkCrossfade's root). |

<!-- api:end -->

## 無障礙

- 交換不加自己的角色、名稱或地標；那一代的包裝是純 `<div>`，所以側欄自己的語意（`<nav>`、`aria-label`、連結清單）隨你渲染進去的內容體旅行。
- 離開那一代在溶解期間帶 `inert` 與 `aria-hidden`，所以螢幕閱讀器使用者只聽到一個側欄，永不聽到它的過期副本，而 Tab 按壓也到不了凍結的副本。
- 因為那個凍結會模糊離開副本裡任何聚焦的東西，收合時請刻意移動焦點：當聚焦節點住在交換視窗裡時，軌道套件把它交給切換器——切換器是使用者接下來需要的控制項。
- 減少動態保留簡短的不透明度交換並殺掉寬度滑動，所以交接退化為快速一沉；它永不擠壓內容，而那正是把每一代釘在自己寬度的全部重點。

## 相關元件

- [SidebarRailToggle](./sidebar-rail-toggle.md) —— 在軌道宿主上翻轉 `rail` 的圓形懸停切換器。
- [Sidebar](./sidebar.md) —— 可收合時掛載切換器與這個交換的面板。
- [DockBar](./dock-bar.md) —— 邊緣的浮動外觀；交換反而是流內面板內容。
- [ScrollContainer](./scroll-container.md) —— 長側欄內容體通常被放進的捲動區域。
- `HkCrossfade` —— 這個元件所建於其上的同位置溶解原語。
