---
title: 選單
icon: menu
component:
  layer: layer2
  group: menus-tabs
  order: 30
  vue: HkMenu
---

# Menu 選單

`HkMenu` 是函式庫的串接選單：每個動作給一個條目（有分支的條目再給 `children`），它就渲染成選單——桌機是錨定彈出層、行動端是一疊底部底板——一次一層，而深層錨在開啟它們的那一列上。呈現不是這個元件自己的：每一層都經由 `HkSelectPanel` 渲染，那是函式庫選取所用的同一個下拉表面，所以外部點擊關閉、Escape、彈出層 z 堆疊與逐層 back-guard 記錄都是共用的，而不是重新實作。

- 它的另一個變體 `variant="sidebar"` 根本不是彈出層：它是帶可折疊群組的行內垂直導覽清單，用於沒有東西可開的抽屜或設定側軌。
- 列由這個元件畫；單列文法屬於 [MenuActionItem](./menu-action-item.md)（動作列）、[MenuIdentityItem](./menu-identity-item.md)（人／工作區標頭列）與 [MenuSection](./menu-section.md)（具名串），而這些列所在的單純容器是 [MenuPanel](./menu-panel.md)。
- Rust crate 的 `Menu` 與本頁同名，但是不同元件：見 [Menu (Rust)](./menu-rust.md)。

## 匯入

```tsx
import { HkMenu, type HkMenuItem } from "@celestia-island/hikari";
```

`HkMenu` 僅限 Vue——Rust crate 沒有它的鏡像（它的 `Menu` 是 Rust crate 原生元件，鏡像之前的原件）。公開的 `HkMenuItem` 型別在元件旁邊匯出。

## 項目、串接與作用中列

一個項目是 `{ key, label, icon?, iconNoScale?, flag?, checked?, disabled?, danger?, badge?, children? }`。`icon` 是**元件**，不是名稱（傳匯入的字形，例如 `Settings`），以 16px 畫在列的圖示格；`iconNoScale` 標記「尺寸帶意義」的字形（一個狀態圓點），好讓側欄的軌道翻轉傳遞它而不補間它。`badge` 是右對齊的計數藥丸，只有側欄變體渲染它。`children` 非空的項目是分支，不是動作。

`open` 是必填且受控的：它為真時選單渲染面板樹，而在它翻成 false 之後的一個離開視窗（320ms）內保持掛載，好讓面板能動畫關閉。一次關閉——外部點擊、Escape、選取葉節點——以 `false` 發出 `update:open`；宿主把值寫回。按葉節點也會以項目的 key 與項目本身發出 `select`。

`checked` 讓一層選擇啟用前導勾選欄：`checked: true` 畫出標記，`false` 的項目畫空佔位好讓標籤保持對齊，而 `"auto"` 只在該層有項目設了 `checked` 時才保留該欄。所以單純的動作選單不顯示勾選欄。

`activeKey`（側欄變體）標示當前列；包含它的群組在掛載時自行開啟，所以新的側欄會顯示你在哪裡。

```hikari tsx
import { HkMenu } from "@celestia-island/hikari";
import { Check, Globe, Settings, Trash2 } from "lucide-vue-next";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "260px" };
const open = ref(true);
const items = [
  { key: "theme", label: "Theme", icon: Settings },
  {
    key: "language",
    label: "Language",
    icon: Globe,
    children: [
      { key: "en", label: "English", checked: true },
      { key: "zh", label: "简体中文", checked: false },
    ],
  },
  { key: "delete", label: "Delete workspace", icon: Trash2, danger: true },
];

export default () => (
  <div style={frame}>
    <HkMenu
      variant="sidebar"
      open={open.value}
      onUpdate:open={(value: boolean) => { open.value = value; }}
      title="Workspace"
      activeKey="theme"
      items={items}
    />
  </div>
);
```

側欄變體是 `HkMenu` 中不需要錨定表面就能渲染的部分，所以預覽展示的是它。設了 `checked` 的項目渲染勾選格（上面的 `Check` 字形是同一個標記）；兩種 `checked` 值都會畫出該欄。

## 錨定、定位與面板上限

彈出變體從不就地渲染：`HkMenu` 渲染 `HkSelectPanel`，而每一個把自己 teleport 到文件 body。那有三個後果：

- **宿主必須提供錨點。** `anchorRef` 是 `{ getBoundingClientRect(), contains() }` 物件——真元素合格，合成錨點也是。為 `null` 時面板沒有可掛的位置，只會被夾限進視窗區，所以選單掛在觸發器上時務必傳錨點。
- `placement` 選基底側（預設 `bottom-start`，加上其他 `*-start` 側），`offset` 是間隙（預設 6px）；`autoFlip`（預設 `true`）把所選側放不下的面板移到對面垂直側，而 `matchAnchorWidth` 讓彈出層取錨點寬度。
- `maxHeight` 封頂**每一層的桌機彈出層**（像 `min(18rem, 45dvh)` 這樣的 CSS 長度）；行動端底板忽略它，因為底板貼合內容直到家族的視窗區 80% 上限。`aboveChrome` 把面板 teleport 到頂部根，好讓觸發器位於視窗字幕帶上的選單畫在帶之上而不是底下。

因為彈出層被 teleport，彈出變體的範例**在自己的盒子裡什麼都不顯示**：卡片擷取自己的子樹，而面板不在其中——在文件站點上它們改為畫在頁面之上。本頁的範例留在側欄變體，它就地渲染，並演練同樣的項目模型。

```hikari tsx
import { HkMenu } from "@celestia-island/hikari";
import { Cog, Palette, User } from "lucide-vue-next";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "240px" };

export default () => {
  const open = ref(false);
  return (
    <div style={frame}>
      <HkMenu
        variant="sidebar"
        open={open.value}
        defaultExpandGroups
        collapsed={false}
        items={[
          { key: "account", label: "Account", icon: User },
          {
            key: "prefs",
            label: "Preferences",
            icon: Palette,
            children: [
              { key: "appearance", label: "Appearance", icon: Cog },
              { key: "shortcuts", label: "Keyboard shortcuts", badge: "12" },
            ],
          },
          { key: "disabled", label: "Not available yet", disabled: true },
        ]}
        activeKey="account"
        onSelect={(key: string) => { void key; }}
      />
    </div>
  );
};
```

`defaultExpandGroups` 把手風琴變成目錄——每個群組一開始就開，只有使用者收合才關掉一個。`collapsed` 把側欄切到圖示軌道模式：列變成置中的圖示按鈕，標籤住在提示裡、徽章退化成角落圓點，而群組標頭變成仍然遞迴開啟子節點的插入符列。沒有圖示的葉節點回落到標籤首字，所以沒有目的地在缺字形時消失。

## 插槽：header、pinned header 與 before-item

根層取三個插槽。

- `header` 是列**上方**的捲動帶，在面板的捲動區內——放區段標籤或身分卡的地方。
- `pinnedHeader` 是不得捲動的外觀：把即時篩選搜尋欄位轉發到這裡，清單就在它底下捲動而不是把它一起帶走。
- `before-item` 是作用域的（`{ key }`），在**每個根列**之前被呼叫；它的節點被接成該列的直接前驅，沒有包裝也沒有分隔線，所以列的標記由宿主提供。它為必須直接坐在另一列上方的一次性列而存在——「Log out」上方的一個帳號動作。它在串接層、行動端子底板與預設插槽取代項目模型時無作用。

串接層與行動端子底板既沒有 `header` 也沒有 `pinnedHeader`。

```hikari tsx
import { HkMenu } from "@celestia-island/hikari";
import { LogOut, Settings, Wallet } from "lucide-vue-next";
import { h, ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "260px" };

export default () => {
  const open = ref(false);
  return (
    <div style={frame}>
      <HkMenu
        variant="sidebar"
        open={open.value}
        title="Account"
        activeKey="billing"
        items={[
          { key: "settings", label: "Settings", icon: Settings },
          { key: "billing", label: "Billing", icon: Wallet },
          { key: "logout", label: "Log out", icon: LogOut, danger: true },
        ]}
      >
        {{
          header: () => h("p", { style: { margin: "0", fontSize: "12px" } }, "Rendered above the rows."),
        }}
      </HkMenu>
    </div>
  );
};
```

側欄變體讀同一個 `header` 插槽——它自己的列上方那條帶，同樣的包裝類別——所以帳號選單不論在桌機彈出或坐在抽屜裡都維持一套文法。**`pinnedHeader` 與 `before-item` 只屬於彈出變體的根層**；側欄忽略它們。

## 面板機制交給你的行為

有幾個行為源自經由 `HkSelectPanel` 渲染，而不是源自 `HkMenu` 自己做的任何事：

- **桌機串接。** 按分支會開啟（或切到）錨在該列的巢狀面板——在它右邊，視窗區不夠時翻到左邊。懸停兄弟分支會把開啟的子選單切到它；懸停某層的一列會收合更深的一切。按葉節點會發出 `select` 並關閉選單。
- **行動端底板。** 在函式庫全域 768px 斷點以下，每一層（含根層）都停靠成自己的底部底板，帶遮幕、抓取條與面板標題。每層擁有一筆 back-guard 歷史記錄，所以系統返回手勢正好關閉一層。
- **外部點擊依深度歸屬。** 捕獲階段監聽器記下點擊落在的最深選單層，而當點擊明顯屬於更深的面板時，面板自己的關閉請求會被忽略——面板是被 teleport 的兄弟而不是巢狀 DOM，否則淺層的會在深層的底下被拆掉。
- **按葉節點會在關閉前取消 back-guard 回捲**，因為非同步導覽不得被延後的 `history.go(-n)` 彈回。

`mobileBreakpoint` 為 API 相容而保留，已不再決定任何東西——共用的面板表面擁有那個決定。`title` 命名底板的頁首與彈出層的無障礙名稱；`collapsed`、`defaultExpandGroups` 與 `activeKey` 僅限側欄。

<!-- api:start -->
## API

### Vue

**屬性**

| 名稱 | 類型 | 預設值 | 必填 |
| --- | --- | --- | --- |
| `variant` | <code>String as PropType&lt;"popup" &#124; "sidebar"&gt;</code> | `"popup"` | — |
| `activeKey` | `String` | `undefined` | — |
| `title` | `String` | `""` | — |
| `items` | `Array as PropType<HkMenuItem[]>` | — | ✓ |
| `open` | `Boolean` | — | ✓ |
| `anchorRef` | <code>Object as PropType&lt;PanelAnchor &#124; null&gt;</code> | `null` | — |
| `placement` | <code>String as PropType&lt; "bottom-start" &#124; "bottom-end" &#124; "top-start" &#124; "top-end" &#124; "right-start" &#124; "left-start" &gt;</code> | `"bottom-start"` | — |
| `mobileBreakpoint` | `Number` | `768` | — |
| `branchMode` | <code>String as PropType&lt;"fold" &#124; "cascade"&gt;</code> | `"fold"` | — |
| `offset` | `Number` | `6` | — |
| `selectMode` | <code>[String, Boolean] as PropType&lt;"auto" &#124; boolean&gt;</code> | `"auto"` | — |
| `matchAnchorWidth` | `Boolean` | `false` | — |
| `maxHeight` | `String` | `undefined` | — |
| `autoFlip` | `Boolean` | `true` | — |
| `defaultExpandGroups` | `Boolean` | `false` | — |
| `collapsed` | `Boolean` | `false` | — |
| `aboveChrome` | `Boolean` | `false` | — |

**事件**

| 事件 | 負載 |
| --- | --- |
| `update:open` | — |
| `select` | — |

<!-- api:end -->

## 無障礙

- 彈出變體的各層是 `HkSelectPanel`：根以 `title` 作為無障礙名稱，串接層用開啟它的分支列的名字，而行動端底板用該列標籤作為頁首。沒有 `title` 時桌機彈出層是無名的。
- `HkMenu` 把它的列渲染成該面板裡的普通按鈕（`button.hk-menu-row`）——不是 `role="menu"` / `role="menuitem"` 結構。面板提供容器語意（行動端底板上是對話框，以標題為名）但沒有選單方向鍵導覽，所以不要承諾 Menu 鍵行為：列用 Tab 到達。
- 側欄變體是由 `title` 命名的 `<nav>`（回落到字面的「menu」）。它的列是按鈕，而它的群組切換器是帶 `aria-expanded` 與 `aria-haspopup="true"` 的按鈕——開關狀態被播報，而折疊是尊重 reduced-motion 與全域動畫開關的高度過渡。
- 軌道模式下每一列經由提示取它的標籤（加上徽章計數）作為 `aria-label`，而作用中列另帶 `aria-current="page"`，所以純圖示直欄保持可讀。
- 側欄列的 `checked` 畫出 `aria-hidden` 的勾選格；這個狀態不在列的無障礙名稱裡陳述，所以狀態要緊時請把視覺勾選配上標籤措辭。
- `disabled` 列是原生停用的按鈕；`danger` 只有顏色，所以破壞性列需要說出來的措辭。

## 相關元件

- [Menu (Rust)](./menu-rust.md) —— Rust 的 `Menu` / `MenuItem` / `SubMenu`：同名，不同的、沒有鏡像的元件。
- [MenuPanel](./menu-panel.md) —— 兩種語言都附的單純選單容器，用於永遠開著的選單。
- [MenuActionItem](./menu-action-item.md)、[MenuIdentityItem](./menu-identity-item.md)、[MenuSection](./menu-section.md) —— 這個選單文法所由組成的列與具名串。
- [NavSidebar](./nav-sidebar.md) 與 [NavItem](./nav-item.md) —— 導覽帶與導覽列，當清單是路由而不是動作時。
