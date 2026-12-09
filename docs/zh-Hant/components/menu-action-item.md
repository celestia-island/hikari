---
title: 選單動作項
icon: square-mouse-pointer
component:
  layer: layer2
  group: menus-tabs
  order: 60
  vue: HkMenuActionItem
---

# MenuActionItem 選單動作項

`HkMenuActionItem` 是選單的一個可選列：一個 `<button type="button" role="menuitem">`，持有選填的前導圖示格、一個標籤與選填的尾端後綴。它渲染成沒有自己清單包裝的裸按鈕，所以它在任何選單宿主裡都能用——彈出層、抽屜頁腳、手建選單清單——而你放在它身上的每個屬性（`class`、`ref`、`aria-*`）都穿透到按鈕元素。

- 它的度量不是自己的：這一列是函式庫統一選單項目文法的採用者之一（列高、圖示格、懸停底色、作用中面容、危險著色、停用變暗、內縮焦點環），所以由這些列組成的選單，與它周圍的選取選項和其他列家族對齊。
- 小組說明下方的一串列是 [MenuSection](./menu-section.md)；使用者選單上方的頭像／名稱列是 [MenuIdentityItem](./menu-identity-item.md)。三者共用同樣的內距，好讓選單讀起來像同一份清單。
- 可能是 `<a>` 或手風琴群組的導覽列是 [NavItem](./nav-item.md)，而整條導覽帶是 [NavSidebar](./nav-sidebar.md)。這一列永遠是按鈕，它自己永不連結到任何地方，也不建選單——它回報按壓，其餘留給宿主。

## 匯入

```tsx
import { HkMenuActionItem } from "@celestia-island/hikari";
```

元件以 `HkMenuActionItem` 與簡短別名 `HMenuActionItem` 匯出。這一列沒有 Rust 鏡像：crate 的選單程式碼是 `Menu`、`MenuPanel` 與 `MenuItem`，沒有一個是這個元件，所以本頁僅限 Vue。

`role="menuitem"` 無條件放在每一列，但元件不在它周圍建選單：沒有 `role="menu"` 容器、沒有漫遊 `tabindex`、沒有方向鍵處理。那些屬於宿主——選單的鍵盤與螢幕閱讀器契約來自容器，不是來自單一列。

## 圖示、標籤與尾端插槽

`icon` 是前導的*節點*，不是註冊名：傳一個字形元素（例如 `iconByName("Camera")`，或你自己匯入的 lucide 元件），這一列把它包進文法固定的 16px 圖示格。所以任何字形尺寸都置中進同一欄，而列的狀態以列自己的墨色為它著色——危險列上是紅色。這個 prop 刻意型別鬆散（`Object`），好讓建在與 hikari 不同 Vue 副本上的宿主永不撞到 VNode 型別身分錯誤。

`label` 是必填的，也是列的文字；樣式表對它做省略號截斷，而不是把列撐寬。`suffix` 是標籤之後渲染的插槽——一個計數、一個鍵盤提示、一個勾選——而它是你的內容：元件不對它加樣式，所以它該讀作次要時請給它低調墨色。

```hikari tsx
import { HkMenuActionItem, iconByName } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const list: CSSProperties = { display: "grid", gap: "4px", width: "240px" };
const hint: CSSProperties = { color: "#8a929e", font: "inherit" };

export default {
  setup() {
    return () => (
      <div style={list}>
        <HkMenuActionItem label="Take a screenshot" icon={iconByName("Camera")} />
        <HkMenuActionItem label="Copy link" icon={iconByName("Copy")} />
        <HkMenuActionItem
          label="Rename"
          v-slots={{
            suffix: () => <span style={hint}>⇧R</span>,
          }}
        />
      </div>
    );
  },
};
```

## 狀態：作用中、危險、停用

這一列擁有三個狀態 props，全是視覺的：

- `active` 標示當前列——文法的作用中面容：一點主色淡染、強框線、主色文字與較重標籤。它是給「這份清單只選一列」的「你在這裡」面容；它不是切換，而這一列無法把自己按回去。
- `danger` 為破壞性動作（登出、刪除）給這一列著色。它同時寫 `data-danger`（文法的狀態鉤子——樣式表真正畫的那一個）與舊版 `hk-menu-action-item--danger` 類別——tsx 仍然發出它，只為相容保留，而且沒有樣式表命中它（`HkMenuActionItem.scss` 的開頭寫明）——懸停底色也跟著轉紅。
- `disabled` 寫原生 `disabled` 屬性，所以這一列變暗到 45%、忽略按壓並離開 Tab 順序。

三者都沒有時，這一列是靜止面容。指標懸停時它取文法的淡主色底色與中等框線——除非它是 active（勝過懸停），或 disabled（完全退出底色）。在底部底板或行動端模態內容體裡，同一個類別在樣式表 context 文法裡註冊，所以這一列加寬到觸控幾何（最小高度 44px、20px 圖示格），不必任何自己的媒體查詢。

```hikari tsx
import { HkMenuActionItem } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const list: CSSProperties = { display: "grid", gap: "4px", width: "240px" };

export default {
  setup() {
    return () => (
      <div style={list} role="menu" aria-label="Workspace">
        <HkMenuActionItem label="Overview" active />
        <HkMenuActionItem label="Connections" />
        <HkMenuActionItem label="Log out" danger />
        <HkMenuActionItem label="Delete workspace" danger disabled />
      </div>
    );
  },
};
```

## 互動

一次按壓發出一個帶原始 `MouseEvent` 的 `click` 事件。元件不保持狀態，也不導覽任何地方，而停用的列永不發出，因為原生按鈕在處理器執行之前就吞掉按壓。

鍵盤行為是按鈕自己的：Tab 到達這一列（除非停用），Enter 或 Space 按下它，而 `:focus-visible` 畫出文法 2px、內縮 2px 的焦點環，好讓它留在列的盒子裡。選單移動鍵——方向鍵、Home/End、typeahead——不在此實作；需要它們的選單宿主必須自己在列之間移動焦點。

```hikari tsx
import { HkMenuActionItem } from "@celestia-island/hikari";
import { ref, type CSSProperties } from "vue";

const list: CSSProperties = { display: "grid", gap: "4px", width: "240px" };
const column: CSSProperties = { display: "grid", gap: "12px" };
const note: CSSProperties = { margin: "0", font: "inherit", color: "#5b6472" };

export default {
  setup() {
    const picked = ref("Copy link");

    return () => (
      <div style={column}>
        <div style={list} role="menu" aria-label="Row actions">
          {["Copy link", "Move to folder", "Archive"].map((label) => (
            <HkMenuActionItem
              key={label}
              label={label}
              active={picked.value === label}
              onClick={() => {
                picked.value = label;
              }}
            />
          ))}
        </div>
        <p style={note}>Last pressed: {picked.value}</p>
      </div>
    );
  },
};
```

這一列之所以標自己作用中，只是因為宿主把按下的標籤與當前的比較：按壓不在列上切換任何東西。

<!-- api:start -->
## API

### Vue

**屬性**

| 名稱 | 類型 | 預設值 | 必填 |
| --- | --- | --- | --- |
| `icon` | `Object` | `undefined` | — |
| `label` | `String` | — | ✓ |
| `danger` | `Boolean` | `false` | — |
| `disabled` | `Boolean` | `false` | — |
| `active` | `Boolean` | `false` | — |

**事件**

| 事件 | 負載 |
| --- | --- |
| `click` | `MouseEvent` |

<!-- api:end -->

## 無障礙

- 這一列是真正的 `<button type="button">`，所以可聚焦、可用 Enter 或 Space 按下、並被播報為按鈕。它的無障礙名稱是標籤文字加上尾端插槽持有的任何東西——計數在標籤之後被讀（「Share shift S」）是正常的，`aria-hidden` 字形不貢獻任何東西。
- `role="menuitem"` 承諾一個元件並不建立的選單。在 `role="menu"` 容器裡，選單項目預期以方向鍵到達、由容器管理焦點；這一列把那留給宿主。在不是這種容器的地方，角色仍被播報，所以這一列讀起來像沒有選單語意的群組裡的選單項目——那就是為什麼這裡每個範例都把這些列放進具名 `role="menu"` 清單。
- `active` 只是視覺的。這一列不寫 `aria-current`、`aria-selected` 或 `aria-pressed`，所以輔助技術無法分辨當前列與其他列；要緊時，請在標籤裡說出狀態，或從宿主一側標記這一列。
- `danger` 是顏色，不是字。破壞性意圖只經由標籤到達輔助技術，所以標籤必須說出會發生什麼（「Delete workspace」，而不是「Delete」）。
- `disabled` 用原生屬性，所以這一列離開 Tab 順序，並被播報為不可用。停用的列是到不了，而不是使用者能嘗試的錯誤。
- 焦點環畫在列內部（`outline-offset: -2px`），所以這一列貼齊面板邊緣時仍看得見。

## 相關元件

- [MenuIdentityItem](./menu-identity-item.md) —— 這些動作列上方的頭像／名稱列，同樣的內距，自己沒有互動。
- [MenuSection](./menu-section.md) —— 這一列通常所在的具名 `role="group"` 列串。
- [NavItem](./nav-item.md) —— 導覽列，帶它的錨點與手風琴形態，當某一列必須連結到某處或展開子清單時。
- [NavSidebar](./nav-sidebar.md) —— 現成的導覽列帶，當清單是應用側欄而不是彈出選單時。
