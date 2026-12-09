---
title: 側欄
icon: panel-left-open
component:
  layer: layer2
  group: navigation
  order: 40
  vue: HkSidebar
---

# Sidebar 側欄

`HkSidebar` 是導覽清單所住的停靠面板：一個 `<header>` 帶、一個捲動的 `<body>` 與一個 `<footer>` 帶，在 `<nav>` 裡，然後在 `<aside>` 裡。它擁有三件手搓面板老是搞錯的事——一條隨內容體走過密度變化的覆蓋捲動條、在收合後存活的捲動位置，以及（`collapsible` 時）整個圖示軌道能力：懸停顯現的切換器、懸停窺視抽屜，與軌道和滿版密度之間的寬度交接。

- 帶 `mobile` 時同一個面板變成全螢幕抽屜：宿主切換它，而點覆蓋區發出 `close`。
- 內容體裡的列是 [NavItem](./nav-item.md)，或來自 [NavSidebar](./nav-sidebar.md) 的整條帶。頁面上方的麵包屑軌跡是 [Breadcrumb](./breadcrumb.md)。
- 本頁僅限 Vue：Rust crate 的 `Sidebar` 是一個 Rust crate 原生元件（鏡像之前的原件），記載於 [Sidebar 側欄（Rust 版）](./sidebar-rust.md)，所以這個面板沒有鏡像。軌道切換器本身見 [SidebarRailToggle](./sidebar-rail-toggle.md)；它的內容交接見 [SidebarRailSwap](./sidebar-rail-swap.md)。

## 匯入

```tsx
import { HkSidebar, type HkSidebarSlots, useSidebarRail } from "@celestia-island/hikari";
```

## 帶、寬度與插槽

三個插槽填滿面板：`header`（內容體上方的固定帶）、`default`（捲動內容體）與 `footer`（它下方的固定帶）。任一都可省略；內容體永遠取存在的帶之間的空間。

`width` 是滿寬時的版面寬度（預設 `280px`），`collapsedWidth` 是圖示軌道寬度（預設 `56px`）。面板停靠期間，宿主的行內寬度與面板自己的寬度都行內寫出，所以面板在宿主給它的任何欄裡自己定尺寸，而收合動畫的是寬度而不是重新掛載版面。軌道寬度也餵樣式表的 `--hk-sidebar-rail-w` token，它算出內容體的行內內距，所以純圖示列不論你選什麼寬度都保持正方的正方形。

```hikari tsx
import { HkSidebar, HkNavItem } from "@celestia-island/hikari";
import { Cable, LayoutDashboard, Settings } from "lucide-vue-next";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { height: "320px", display: "flex", background: "#eef2f7" };
const content: CSSProperties = { flex: 1, padding: "24px" };

export default () => (
  <div style={frame}>
    <HkSidebar width="248px">
      {{
        header: () => <strong>Acme</strong>,
        default: () => (
          <nav>
            <HkNavItem active to="/dashboard" v-slots={{ icon: () => <LayoutDashboard size={16} /> }}>
              Overview
            </HkNavItem>
            <HkNavItem to="/connections" v-slots={{ icon: () => <Cable size={16} /> }}>
              Connections
            </HkNavItem>
            <HkNavItem to="/settings" v-slots={{ icon: () => <Settings size={16} /> }}>
              Settings
            </HkNavItem>
          </nav>
        ),
        footer: () => <small>Signed in as ada@example.com</small>,
      }}
    </HkSidebar>
    <div style={content}>The content column keeps its own layout.</div>
  </div>
);
```

## 可收合的軌道

`collapsible` 是選用的軌道能力。沒有它時面板是普通靜態側欄：`collapsed` 只切換一個呈現性的 56px 軌道衣裝，沒有切換器也沒有窺視。有它時發生四件事：

- 面板內掛載一個 [SidebarRailToggle](./sidebar-rail-toggle.md)，跨在它面向內容的框線上，在區域被懸停或聚焦之前不可見；
- 收合期間，指標停在軌道上 `peekDelay` ms（預設 400）會把面板開成**窺視**——一個滑出到內容上方的覆蓋層，而版面盒停在軌道寬度，所以內容欄永不位移；
- 離開區域在窺視關閉前啟動 `peekGrace`（預設 150），而在那個視窗內重新進入會取消它，所以斜向的指標移動不會閃爍；Escape 立刻關掉開著的窺視；
- `collapsed` 變成 **v-model 通道**：切換器翻轉內部狀態並發出 `update:collapsed`。外部變更到達時 prop 讓那個狀態同步，所以保存旗標的宿主可以一直傳回它。

內容體插槽有作用域：它收到 `{ collapsed, peeking, closePeek }`。`collapsed` 是擁有當前那一代的密度——為真時渲染純圖示列、為假時渲染満列——而 `closePeek` 讓列點擊像外殼自己的 navigate 處理器那樣關掉窺視。

`peekDelay` 與 `peekGrace` 是兩個計時旋鈕，而狀態機把兩者夾限在零。`peekDelay` 為 0 時指標一上膛就開窺視，沒有停留；`peekGrace` 為 0 時指標一離開就關，沒有重新進入視窗。

```hikari tsx
import { HkSidebar, HkNavItem } from "@celestia-island/hikari";
import { Cable, LayoutDashboard, Settings } from "lucide-vue-next";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { height: "320px", display: "flex", background: "#eef2f7" };
const content: CSSProperties = { flex: 1, padding: "24px" };

export default () => {
  const collapsed = ref(true);
  return (
    <div style={frame}>
      <HkSidebar
        collapsible
        width="240px"
        collapsedWidth="56px"
        collapsed={collapsed.value}
        onUpdate:collapsed={(value: boolean) => { collapsed.value = value; }}
      >
        {{
          header: () => <strong>{collapsed.value ? "A" : "Acme"}</strong>,
          default: (scope: { collapsed: boolean; peeking: boolean }) => (
            <nav>
              <HkNavItem active to="/dashboard" v-slots={{ icon: () => <LayoutDashboard size={16} /> }}>
                {scope.collapsed ? "" : "Overview"}
              </HkNavItem>
              <HkNavItem to="/connections" v-slots={{ icon: () => <Cable size={16} /> }}>
                {scope.collapsed ? "" : "Connections"}
              </HkNavItem>
              <HkNavItem to="/settings" v-slots={{ icon: () => <Settings size={16} /> }}>
                {scope.collapsed ? "" : "Settings"}
              </HkNavItem>
            </nav>
          ),
        }}
      </HkSidebar>
      <div style={content}>Hover the rail to peek; the content column never shifts.</div>
    </div>
  );
};
```

## 捲動與手機抽屜

內容體是唯一的捲動區：頁首與頁腳保持自然高度，而內容體得到接在帶上的覆蓋捲動條，所以外觀與其他每個捲動容器共用而不是逐面板重新上樣式。內容體被替換時儲存捲動位置，而在進來那一代還原，那就是為什麼收合或窺視不再讓長導覽彈回頂端。內容體也以捲動尾巴（預設 24px，`--hk-sidebar-scroll-tail`）結束，所以完全捲到底的清單明顯在邊緣之上結束，而不是親吻它。

`mobile` 把面板換成帶自己背景的固定、滿視窗區抽屜；元件於是完全不寫行內寬度，而點背景本身（`event.target === event.currentTarget`）發出 `close`。手機形狀永不以收合版面排布——抽屜就是手機形態，而軌道能力在那裡被忽略而不是半套用。

```hikari tsx
import { HkSidebar, HkNavItem } from "@celestia-island/hikari";
import { LayoutDashboard, Settings } from "lucide-vue-next";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "24px" };
const band: CSSProperties = { height: "220px", display: "flex", background: "#eef2f7" };
const pane: CSSProperties = { flex: 1, padding: "16px" };

export default () => (
  <div style={frame}>
    <div style={band}>
      <HkSidebar width="200px">
        {{
          default: () => (
            <nav>
              <HkNavItem active to="/dashboard" v-slots={{ icon: () => <LayoutDashboard size={16} /> }}>
                Overview
              </HkNavItem>
              <HkNavItem to="/settings" v-slots={{ icon: () => <Settings size={16} /> }}>
                Settings
              </HkNavItem>
            </nav>
          ),
          footer: () => <small>Body scrolls; bands stay put.</small>,
        }}
      </HkSidebar>
      <div style={pane}>Docked panel.</div>
    </div>
    <div style={band}>
      <HkSidebar width="200px" collapsed>
        {{
          default: () => (
            <nav>
              <HkNavItem active to="/dashboard" v-slots={{ icon: () => <LayoutDashboard size={16} /> }} />
              <HkNavItem to="/settings" v-slots={{ icon: () => <Settings size={16} /> }} />
            </nav>
          ),
        }}
      </HkSidebar>
      <div style={pane}>Presentational rail: no toggle, no peek.</div>
    </div>
  </div>
);
```

<!-- api:start -->
## API

### Vue

**屬性**

| 名稱 | 類型 | 預設值 | 必填 |
| --- | --- | --- | --- |
| `collapsed` | `Boolean` | `false` | — |
| `mobile` | `Boolean` | `false` | — |
| `width` | `String` | `"280px"` | — |
| `collapsible` | `Boolean` | `false` | — |
| `collapsedWidth` | `String` | `"56px"` | — |
| `peekDelay` | `Number` | `400` | — |
| `peekGrace` | `Number` | `150` | — |

**事件**

| 事件 | 負載 |
| --- | --- |
| `close` | — |
| `update:collapsed` | `boolean` |

<!-- api:end -->

## 無障礙

- 面板是含 `<nav>` 的 `<aside>`；兩者都不從元件得到無障礙名稱，所以導覽地標無名。頁面上不只一個 nav 時，宿主應該為該區域命名。
- 軌道切換器是名為「Collapse sidebar」/「Expand sidebar」並帶 `aria-expanded` 的真按鈕；它由 `:focus-within` 顯現，所以 Tab 進 aside 就畫出它，而下一個 Tab 到達它。框架把焦點移出關閉中的窺視時，交給切換器而不是讓它掉到 `<body>`。
- Escape 關掉開著的窺視，而面板停止事件，好讓外層不會也看到它。那個綁定只在 `collapsible` 開著且版面不是手機時存在。
- 捲動內容體預設不可聚焦：鍵盤使用者經由列到達它的內容，但只能藉由聚焦裡面的東西來捲動內容體——面板不加自己的捲動停靠點。
- 手機抽屜是滿視窗區覆蓋層，沒有焦點陷阱，也沒有在背後頁面上放 `aria-hidden`，所以底下頁面仍在無障礙樹與 Tab 順序裡。開啟時把焦點移進抽屜、以及用 Escape 關閉它，是宿主的事；元件只把背景點擊回報為 `close`。
- 沒有 `collapsible` 的 `collapsed` 是呈現性的：沒有東西播報軌道狀態，而標籤就是宿主在內容體裡渲染的任何東西。

## 相關元件

- [NavItem](./nav-item.md) —— 內容體通常被填滿的列，在它的圖示與滿版密度。
- [NavSidebar](./nav-sidebar.md) —— 現成的列帶，在 Vue 裡掛在這個面板內。
- [SidebarRailToggle](./sidebar-rail-toggle.md) —— 設了 `collapsible` 時這個面板所掛載的圓形切換器。
- [SidebarRailSwap](./sidebar-rail-swap.md) —— 面板在內部組合的軌道／滿版內容交接。
- [Breadcrumb](./breadcrumb.md) —— 面板停靠其旁的內容欄上方的軌跡。
