---
title: CardList 卡片列表
icon: layout-list
component:
  layer: layer2
  group: tables-lists
  order: 30
  vue: HkCardList
  rust: CardList
---

# CardList 卡片列表

`HkCardList` 是標準的細線清單：一張無內距的卡片，內容體是 `role="list"` 的列直欄，列之間以細線分隔。每一列是一個 `HkListRow`——選填的語氣上色圖示晶片、主欄（標題、副標題、自由格式內容）與給徽章、開關或控制項的尾端車道。它存在，是因為這套解剖在變成元件之前，已經被複製貼上到十個主控台畫面裡：一個帶框線的表面，列在 `px-4 py-3`，12px 欄距，列之間一條細線。

- 當記錄*就是*一個網格——有寬度的欄、排序、選取、批次動作——請用 [HkTable](./table.md)；清單列沒有欄，也沒有表頭。
- 當列需要編輯器與逐列驗證行時，請用 [HkEditableTable](./editable-table.md)。
- 帶圖示、標題與尾端狀態的記錄清單，正是這個元件的工作；要一個包含這種清單的具名區塊，請放進 [HkSectionCard](./section-card.md)。

## 匯入

```tsx
import { HkCardList, HkListRow, type HkListRowAction, type HkListRowActionsMode } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // CardList, ListRow, MdiIcon, StatTone
use hikari_components::prelude::*; // CardListProps, ListRowProps, rsx!, VNode
```

Rust 形態是兩個普通函式 `CardList(CardListProps { … })` 與 `ListRow(ListRowProps { … })`。`CardList` 把子節點包進 `padded: false` 的 `Card`，與 Vue 完全一樣；差別在它如何判斷到底有沒有列，那是第二節的主題。

## 列：圖示、標題、副標題與尾端車道

`HkListRow` 就是列的形狀：`icon`（渲染成 `HkIconChip`）、`iconTone`（預設 `primary`，即 `HkStatCard` 的調色板）、`title`、`subtitle`、主欄裡放其他東西的預設插槽，以及釘在右緣、給徽章、開關或小按鈕的 `trailing` 插槽。每一件都是選填的——只有標題的列是合法的，只有預設插槽的列則是自由格式的情形。

這一列是**清單項目，不是按鈕**。當整列要下鑽時，請設 `clickable`：它加上 `tabindex="0"`、`hk-list-row-clickable` 類別（游標、焦點與懸停契約），以及 `click` emit，會在指標點擊*與*列本身聚焦時的 Enter / Space 上觸發——從可聚焦子節點冒泡上來的按鍵不受影響。在 Vue 形態裡，尾端車道內的點擊止於它們自己的包裝，所以那個車道裡的開關或刪除按鈕擁有自己的按壓，永遠不會再觸發列的點擊繼續往下走；Rust 鏡像也包了車道（`div.hk-list-row-trailing`，樣式在卡片清單樣式表裡），但那個包裝不帶點擊停止器：尾端的按壓仍會冒泡到列處理器，也會觸發下鑽，而 Vue 形態在包裝處就把它停了。[ListRow](./list-row.md) 記載同樣的分割。

```hikari tsx
import { HkCardList, HkListRow, HkBadge } from "@celestia-island/hikari";
import { AlertTriangle, Database, Server } from "lucide-vue-next";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "440px" };

export default () => (
  <div style={frame}>
    <HkCardList>
      <HkListRow
        icon={Server}
        title="edge-proxy"
        subtitle="eu-west-1 · 3 replicas"
        v-slots={{ trailing: () => <HkBadge variant="default">healthy</HkBadge> }}
      />
      <HkListRow
        icon={Database}
        title="billing-db"
        subtitle="eu-central-1 · primary"
        v-slots={{ trailing: () => <HkBadge variant="success">synced</HkBadge> }}
      />
      <HkListRow
        icon={AlertTriangle}
        iconTone="warning"
        title="audit-archive"
        subtitle="us-east-1 · read-only replica"
      />
    </HkCardList>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:440px",
        CardList {
            has_rows: true,
            ListRow {
                icon: Some(MdiIcon::CubeOutline),
                title: Some("edge-proxy".to_string()),
                subtitle: Some("eu-west-1 · 3 replicas".to_string()),
                children: empty_vnode(),
            }
            ListRow {
                icon: Some(MdiIcon::Package),
                title: Some("billing-db".to_string()),
                subtitle: Some("eu-central-1 · primary".to_string()),
                children: empty_vnode(),
            }
            ListRow {
                icon: Some(MdiIcon::Layers),
                title: Some("audit-archive".to_string()),
                subtitle: Some("us-east-1 · read-only replica".to_string()),
                children: empty_vnode(),
            }
        }
    }
}
```

字形刻意不同：Vue 一側有整套 lucide（`Server`、`Database`），而 `MdiIcon` 是沒有資料庫或盾牌字形的固定列舉，所以改用最接近的已發布替代品（`CubeOutline`、`Package`、`Layers`）——同一份清單，三種不同的象形圖。鏡像有兩個結構性備註。第一，`has_rows` 是明確的旗標：Rust 的 `Element` 永遠存在，所以 Vue 所跑的「預設插槽有沒有渲染任何東西？」探測無法存在——只要傳了列就傳 `has_rows: true`，否則清單會渲染空分支。第二，鏡像的 `ListRow`**要求** `children`（它沒有預設值），而 `empty_vnode()`——prelude 的空文字節點——是寫空預設插槽的方式（`rsx! {}` 既沒有元素也沒有大括號表達式，巨集會以 `Expected element, braced expression, or control flow` 拒絕它）；`trailing` 是 `Some(rsx! { … })` 插槽，本樣本省略了它，這就是 Rust 卡片沒有徽章而 TSX 卡片有的原因。

## 空狀態，以及什麼算「沒有列」

空分支是 Vue 那個 prop 沒有對應物的重點：元件檢視預設插槽**渲染後**的 vnode，而不是插槽函式，並把註解佔位、空的 children 陣列，或一整段都是 false 條目的片段，都當成*什麼都沒渲染*。這正是讓標準慣用法可行的原因——對空陣列的 `<HkListRow v-for="row in rows">` 加上 `v-if` 列，兩者都讀作空，所以清單收合成空車道，而不是顯示一張帶框的空卡片。

空插槽取代的是**整個清單表面**（沒有 `role="list"` 包裝，沒有細線）；沒有 `empty` 插槽也沒有列時，內容體在卡片裡就是空的。兩種情形下清單都在無內距的卡片裡，所以空狀態車道要自己提供內縮。

`total` 是滾動進度的分母：它被轉發給最近的外層已啟用 [HkScrollProgressDock](./scroll-progress-dock.md)，而省略它會讓停靠區改算已交付的 DOM 列——對完整交付的清單是對的，對視窗化的清單則會偏低。

```hikari tsx
import { HkCardList, HkListRow, HkEmptyState } from "@celestia-island/hikari";
import { Server } from "lucide-vue-next";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "440px" };
const servers = ref<{ id: string; name: string; region: string }[]>([]);

export default () => (
  <div style={frame}>
    <HkCardList
      total={12}
      v-slots={{
        default: () =>
          servers.value.map((server) => (
            <HkListRow
              icon={Server}
              title={server.name}
              subtitle={server.region}
            />
          )),
        empty: () => (
          <HkEmptyState
            title="No servers yet"
            description="Register a host to see it here."
          />
        ),
      }}
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:440px",
        CardList {
            has_rows: false,
            empty: Some(rsx! {
                div { style: "padding:32px;text-align:center",
                    p { "No servers yet" }
                    small { "Register a host to see it here." }
                }
            }),
        }
    }
}
```

TSX 卡片從空開始並顯示 `empty` 車道；刪掉一個有內容清單的最後一列，會把它翻回同一個車道，宿主端不需要任何 `v-if`。Rust 卡片是同一個分支，由 `has_rows: false` 驅動——而它的 `children` 完全省略，這對鏡像的 `CardList` 不需要（只有 `ListRow` 要求 children）。

## 列動作：覆蓋車道與觸控選單

`actions` 把一列變成帶具名命令的記錄。在指標裝置上，該陣列渲染成一行內圖示按鈕車道，每個以它的 `name` 命名（那個字串既是按鈕的無障礙名稱*也是*它的提示），`danger` 以破壞性方式畫它，`disabled` 拒絕按壓；這個車道包在由 `actionsLabel` 命名的 `role="toolbar"` 裡，並在懸停／聚焦時顯現——隱藏時不佔這一列的寬度。`actionsMode: "persistent"` 把車道移進流裡，讓它保持可見。

在觸控優先的用戶端（`hover: none` 或 `pointer: coarse`），同一個 `actions` 陣列變成單一的 ⋯ 觸發器，開啟 `HkMenu` 彈出層，因為提示在那裡永遠不會觸發。這個切換是自動的；`actionsMenuLabel` 命名觸發器與選單標題（回落到 `actionsLabel`）。在列內輕觸會顯現覆蓋車道；在別處輕觸會關閉它。

每個動作都需要 `name`。它是選單選取時映回來的 key，所以兩個同名動作就是同一個條目——每列請保持唯一。

```hikari tsx
import { HkCardList, HkListRow, HkSwitch, type HkListRowAction } from "@celestia-island/hikari";
import { Bell, Pencil, Trash2 } from "lucide-vue-next";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "520px" };
const notify = ref(true);

const actions: HkListRowAction[] = [
  { name: "Edit alert", icon: Pencil, onSelect: () => {} },
  { name: "Mute", icon: Bell, onSelect: () => { notify.value = !notify.value; } },
  { name: "Delete alert", icon: Trash2, danger: true, onSelect: () => {} },
];

export default () => (
  <div style={frame}>
    <HkCardList>
      <HkListRow
        title="Disk usage above 90%"
        subtitle="eval on every 5 minutes"
        actions={actions}
        actionsLabel="Alert actions"
        v-slots={{
          trailing: () => (
            <HkSwitch
              modelValue={notify.value}
              onUpdate:modelValue={(v: boolean) => { notify.value = v; }}
            />
          ),
        }}
      />
      <HkListRow
        title="Certificate expires in 7 days"
        subtitle="checked nightly"
        actions={actions}
        actionsLabel="Alert actions"
        actionsMode="persistent"
        v-slots={{ trailing: () => <span>email</span> }}
      />
    </HkCardList>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:520px",
        CardList {
            has_rows: true,
            ListRow {
                title: Some("Disk usage above 90%".to_string()),
                subtitle: Some("eval on every 5 minutes".to_string()),
                trailing: Some(rsx! { span { "on" } }),
                children: empty_vnode(),
            }
            ListRow {
                title: Some("Certificate expires in 7 days".to_string()),
                subtitle: Some("checked nightly".to_string()),
                trailing: Some(rsx! { span { "email" } }),
                children: empty_vnode(),
            }
        }
    }
}
```

動作車道僅限 Vue。鏡像帶有列外殼、圖示晶片、標題／副標題／預設插槽與尾端插槽——但沒有 `actions` / `actionsMode` / `actionsLabel` / `actionsMenuLabel`，所以需要逐列命令的 Rust 清單，要把命令渲染在 `trailing` 或預設插槽**裡面**，並自己擁有點擊處理（與觸控選單）。若命令在兩個面上必須行為一致，Rust 宿主用 [HkTable](./table.md) 的 `manageable` 欄會更好，那個欄鏡像有帶。

`HkCardList` 自己的 Vue prop 清單很短——只有 `total`。本頁所描述的其餘 Vue API 都住在 `HkListRow` 上（它的 props、`click` emit 與插槽），而上面產生的表格沒有涵蓋它：它是為頁面的 `component.vue` / `component.rust` 名字產生的，而列是第二個匯出。

<!-- api:start -->
## API

### Vue

**屬性**

| 名稱 | 類型 | 預設值 | 必填 |
| --- | --- | --- | --- |
| `total` | `Number` | `undefined` | — |

### Rust

**屬性** — `CardList`

| 屬性 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `has_rows` | `bool` | `false` | Whether the default slot actually rendered any row (Vue probes the vnode array; see the header delta). |
| `empty` | `Option<Element>` | `None` | The empty slot: rendered INSTEAD of the list surface when `has_rows` is false (Vue: the `empty` slot). |
| `children` | `Element` | `(empty)` | — |

<!-- api:end -->

## 無障礙

- 列清單是真的 `role="list"`，其子節點是 `role="listitem"`，所以螢幕閱讀器播報項目數。圖示晶片依契約是裝飾（`aria-hidden`），所以列的意義必須住在它的標題／副標題文字裡——不要把唯一的標籤放進晶片。
- `clickable` 列是 `<div role="listitem" tabindex="0">` 配 Enter / Space 處理器：它可到達、可啟動，但它**不是**連結或按鈕，所以它播報成沒有自己角色的清單項目——必須播報成導覽的下鑽，應該在該列主內容裡包一顆 `<button>` 或 `<a>`。在 Vue 形態裡，按在可聚焦子節點（開關、車道按鈕）上的鍵會留給該子節點；鏡像的按鍵處理器沒有這種目標檢查，所以在可點擊 Rust 列裡聚焦控制項上按 Enter 也會執行該列的 `onclick`。
- 指標動作車道是由 `actionsLabel` 命名的 `role="toolbar"`，每個動作一顆具名按鈕；沒有 `actionsLabel`，工具列就是無名的。觸控形態是單一 `aria-haspopup="menu"` 觸發器，其 `aria-expanded` 跟隨彈出層。
- 尾端車道與動作車道內的點擊都止於它們的包裝，所以那些車道裡的按鈕永遠不會觸發該列的下鑽——包括鍵盤 Enter 合成的那次點擊。
- `total` 只是進度分母；清單本身不播報它，而停靠區的藥丸才是回報進度的表面。

## 相關元件

- [HkTable](./table.md) —— 欄網格，當記錄需要寬度、排序、選取或批次列動作時。
- [HkEditableTable](./editable-table.md) —— 帶驗證的行內編輯網格。
- [HkSectionCard](./section-card.md) —— 以標題、提示與頁腳備註框住清單的具名區塊。
- [HkScrollProgressDock](./scroll-progress-dock.md) —— `total` 所餵的藥丸，為長清單計算列數。
- [HkEmptyState](./empty-state.md) —— 這個清單的 `empty` 插槽通常渲染的標準空車道。
