---
title: 刪除關鍵事實
icon: highlighter
component:
  layer: layer3
  group: status-feedback
  order: 611
  vue: HkDeleteFact
  parent: delete-gate-window
---

# DeleteFact 刪除關鍵事實

- 讀者要認出自己目標所需的每一項事實各用一個晶片：名稱（有別名時也帶別名）、擁有者、大小或計數，以及附屬資源的名稱。
- 這個晶片刻意極小，而且沒有狀態：它是一對 `<span>`，一個標籤部分與一個值部分，沒有東西可聚焦，也沒有東西可關閉。
- 承載它的閘門是 [DeleteGateWindow](./delete-gate-window.md)；真正確認刪除的控制項是 [SerpentineUnlock](./serpentine-unlock.md)。

## 匯入

```tsx
import { HkDeleteFact } from "@celestia-island/hikari";
```

`HkDeleteFact` 僅限 Vue：`packages/components/src` 沒有 `delete_fact.rs`，也沒有 `pub fn DeleteFact`，所以本頁的 Rust 一側在這個波次裡沒有對應物。兩個 props 都是必填字串——`label` 是事實的名稱（「Name」、「Owner」、「Repositories」），`value` 是那項事實的內容（「ml-lab」、「demiurge」、「7」）。

## 標籤與值

元件在自己的包裝裡正好渲染兩個 span：`.hk-delete-fact-label` 放事實名稱，`.hk-delete-fact-value` 放值。沒有分隔符、沒有圖示、沒有插槽——兩者之間的視覺分隔是樣式表的事，所以晶片在訊息中間維持一個兩詞片語，而不是自己一張卡片。

```hikari tsx
import { HkDeleteFact } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", flexWrap: "wrap", gap: "8px" };

export default () => (
  <div style={row}>
    <HkDeleteFact label="Name" value="ml-lab" />
    <HkDeleteFact label="Alias" value="机器学习实验室" />
    <HkDeleteFact label="Owner" value="demiurge" />
    <HkDeleteFact label="Repositories" value="7" />
  </div>
);
```

上面兩個值都是純字串，那就是整個 prop 表面：晶片無法渲染標記、巢狀標籤或連結。值本身是清單的事實（「ci-cache, datasets, checkpoints」）就寫成一個字串，其餘交由訊息自己的措辭。

## 在閘門訊息裡

晶片真正的家是刪除視窗的預設插槽。那個視窗自己渲染訊息包裝，所以晶片直接放進去——不必管類別名，也不必管版面——而每一個都成為使用者在碰把手之前所讀句子的部分。

```hikari tsx
import { HkDeleteGateWindow, HkDeleteFact } from "@celestia-island/hikari";

export default () => (
  <HkDeleteGateWindow
    open
    title="Delete workspace"
    label="this workspace"
    grabHint="Hold the handle and follow the lane"
    trackingHint="Keep going"
    seed={5}
  >
    <HkDeleteFact label="Name" value="ml-lab" />
    <HkDeleteFact label="Owner" value="demiurge" />
    <HkDeleteFact label="Attached" value="ci-cache, datasets, checkpoints" />
  </HkDeleteGateWindow>
);
```

## 一事實一晶片

讓這個標籤值得成為元件的規則：刪除閘門不得留下任何匿名的東西。使用者辨認目標所依據的別名、會注意到的那位擁有者、可以一眼確認的計數，以及隨之而去的事物名稱——每項事實各得一個晶片，因為晶片是眼睛能落上去的東西，而一段散文是眼睛在前往按鈕的路上會跳過的東西。

```hikari tsx
import { HkDeleteGateWindow, HkDeleteFact } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const wrap: CSSProperties = { display: "grid", gap: "12px", fontSize: "14px" };

export default () => (
  <div style={wrap}>
    <p style={{ margin: 0 }}>You are about to delete</p>
    <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
      <HkDeleteFact label="Name" value="ml-lab" />
      <HkDeleteFact label="Owner" value="demiurge" />
    </div>
    <p style={{ margin: 0 }}>
      <HkDeleteFact label="Repositories" value="7" /> and{" "}
      <HkDeleteFact label="Snapshots" value="12" /> will be removed with it.
    </p>
  </div>
);
```

第二段展示這個標籤在做它被造出來做的工作：晶片坐在句子*裡面*，所以閱讀順序是句子的，不是表格的。**僅限 Vue。** 這個元件沒有 Rust 對應件，所以本頁每個範例都只有 TSX；Rust 刪除閘門把同樣的事實渲染成純 span，放在它自己的確認控制項旁邊。

<!-- api:start -->
## API

### Vue

**屬性**

| 名稱 | 類型 | 預設值 | 必填 |
| --- | --- | --- | --- |
| `label` | `String` | — | ✓ |
| `value` | `String` | — | ✓ |

<!-- api:end -->

## 無障礙

- 晶片是包裝 `<span>` 裡的兩個純 `<span>`：沒有角色、沒有 `aria-label`、沒有可聚焦的部分，所以它讀起來就是它本身的文字——「Name ml-lab」——在周圍的句子裡。
- 因為標籤與值在視覺上分隔、卻不被播報成一對，標籤應該是短名詞（「Name」、「Owner」）而不是完整句子；讀者聽到的是兩個詞緊接在一起，而包裝什麼都不告訴他們。
- 晶片裡沒有任何東西可互動，所以它從不成為 Tab 停靠點，也無法偷走位在它下方的閘門把手的按壓。
- 晶片不帶任何只有顏色的訊號：強調是排版的，而標籤／值的區別在強制色彩模式裡仍存活，因為兩者都仍是文字。
- 晶片不是標題，也不是地標——有好幾項事實的閘門仍只有一套無障礙結構：視窗標題與訊息插槽。

## 相關元件

- [DeleteGateWindow](./delete-gate-window.md) —— 這個晶片存在要填的確認視窗；它的訊息插槽是晶片唯一預定的家。
