---
title: 刪除確認窗
icon: trash
component:
  layer: layer3
  group: status-feedback
  order: 610
  vue: HkDeleteGateWindow
---

# DeleteGateWindow 刪除確認窗

- 確認表面是普通視窗（底下是 [HkModal](./modal.md)）——標題、內容體、關閉；閘門不發明新的覆蓋層；
- 確認控制項是 [HkSerpentineUnlock](./serpentine-unlock.md)，以 `danger` 語氣掛載，它擁有車道、把手、鍵盤路徑與回彈；
- 訊息插槽是要被 [HkDeleteFact](./delete-fact.md) 晶片填滿的，每項關鍵事實一個，好讓這個行為看得見地指名它的目標，而不是對一團匿名東西揮手。

- 任何代價以別人的資料計算的刪除類動作都用它：工作區、一組儲存庫、帶附件的帳號。
- 這個插槽的屋規格是契約的一部分，不是風格建議：文案必須承載該物的名稱（有逐語言別名時也帶上）、它的擁有者、它的大小或計數，以及每一個附屬東西的名稱——各自包在一顆事實晶片裡。
- 只需要一顆按鈕的確認是 [HkConfirmDialog](./confirm-dialog.md)；這個視窗要花使用者真正的動作注意力，那正是它只留給不可逆行為的原因。

## 匯入

```tsx
import { HkDeleteGateWindow } from "@celestia-island/hikari";
```

`HkDeleteGateWindow` 僅限 Vue：`packages/components/src` 沒有 `delete_gate_window.rs`，也沒有 `pub fn DeleteGateWindow`，所以本頁的 Rust 一側在這個波次裡沒有對應物。這個元件是薄組合——它在 `HkSerpentineUnlock` 外面渲染 `HkModal` 並轉發訊息插槽——所以需要同樣閘門的 Rust 宿主，用鏡像對話框加上自己的確認控制項來組合。

## 視窗與它的訊息

`open` 是視窗的可見性（`v-model:open`），`title` 是視窗標題，而預設插槽是訊息區——視窗會渲染它周圍的包裝，所以晶片放進去時不必知道任何類別名。關閉視窗就放棄這個動作：`update:open` 變 false，別的什麼都不發生。`confirm` 在走完並在終點放開之後恰好觸發一次；父層在那裡執行真正的刪除。

```hikari tsx
import { HkDeleteGateWindow, HkDeleteFact } from "@celestia-island/hikari";

export default () => (
  <HkDeleteGateWindow
    open
    title="Delete workspace"
    label="this workspace"
    grabHint="Hold the handle and follow the lane"
    trackingHint="Keep going"
    seed={7}
  >
    <HkDeleteFact label="Name" value="ml-lab" />
    <HkDeleteFact label="Owner" value="demiurge" />
    <HkDeleteFact label="Repositories" value="7" />
    <HkDeleteFact label="Attached" value="ci-cache, datasets, checkpoints" />
  </HkDeleteGateWindow>
);
```

`label` 是確認使用者即將刪掉的東西（「this workspace」）：它在閘門自己的提示行與無障礙名稱裡命名這條走線，所以請維持為能放進句子的名詞片語。`grabHint` 是抓住把手之前的指示，`trackingHint` 是追蹤期間的那一條。

## 走線、語氣與代價

`turns` 是角落數範圍 `[min, max]`（含端點）；實際的數量是在其中種子抽取、並吸附到可建構的奇數值——車道最後一段是結構性的，所以偶數要求會被夾到下限，而省略範圍則維持預設 `[3, 5]`。更高風險的刪除要求更多轉折，那是唯一用來調整手勢代價的旋鈕。

`seed` 讓車道可重現。正式環境省略它，每次掛載都生成新的隨機迷宮；測試與設計審查傳固定種子。`disabled` 在刪除 RPC 進行中關掉閘門。車道每次掛載只生成一次，所以重新開啟同一個視窗不會畫出新迷宮——需要為第二個目標取得新車道的呼叫方要重新掛載視窗（改 `key`），因為閘門元件自己的 `resetKey` 沒有被這個包裝器轉發。

```hikari tsx
import { HkDeleteGateWindow, HkDeleteFact } from "@celestia-island/hikari";

export default () => (
  <HkDeleteGateWindow
    open
    title="Delete account"
    label="this account"
    grabHint="Hold the handle and trace the whole lane"
    trackingHint="Keep going — release only at the end"
    turns={[5, 7]}
    seed={11}
  >
    <HkDeleteFact label="Name" value="ada" />
    <HkDeleteFact label="Owner" value="ada" />
    <HkDeleteFact label="Workspaces" value="2" />
  </HkDeleteGateWindow>
);
```

## 事件與父層的工作

視窗回報三件事：`update:open`（視窗要求關閉）、`confirm`（走線完成）與 `cancel(progress)`（提早放開，帶把手沿車道走到哪裡，`0..1`；父層可以記錄或忽略）。父層在 `confirm` 時的工作就是刪除本身——而進行期間閘門保持忙碌，那正是 `disabled` 的用途。

```hikari tsx
import { HkDeleteGateWindow, HkDeleteFact } from "@celestia-island/hikari";
import { ref } from "vue";

const open = ref(true);
const deleting = ref(false);
const log = ref("");

function confirm(): void {
  deleting.value = true;
  log.value = "Deleting…";
}

export default () => (
  <div style={{ display: "grid", gap: "12px" }}>
    <HkDeleteGateWindow
      open={open.value}
      onUpdate:open={(value: boolean) => { open.value = value; }}
      title="Delete workspace"
      label="this workspace"
      grabHint="Hold the handle and follow the lane"
      trackingHint="Keep going"
      disabled={deleting.value}
      seed={3}
      onConfirm={confirm}
      onCancel={(progress: number) => { log.value = `Released at ${Math.round(progress * 100)}%`; }}
    >
      <HkDeleteFact label="Name" value="ml-lab" />
      <HkDeleteFact label="Owner" value="demiurge" />
    </HkDeleteGateWindow>
    <p style={{ margin: 0, fontSize: "13px" }}>{log.value}</p>
  </div>
);
```

上面的 `onConfirm` 會翻 `disabled`，把閘門凍住——刪除進行期間再按一次不會重新上膛車道。用新目標重新開啟視窗的父層，也該換掉目標的身分，因為車道本身只會被 `seed` 或重新掛載重新種子。

**僅限 Vue。** 本頁每個範例都只有 TSX，理由在匯入一節：這個組合沒有 Rust 對應件。Rust 頁面用鏡像對話框加上自己的確認表面達到同樣形狀，而車道自己的契約請參照 [SerpentineUnlock](./serpentine-unlock.md)。

<!-- api:start -->
## API

### Vue

**屬性**

| 名稱 | 類型 | 預設值 | 必填 |
| --- | --- | --- | --- |
| `open` | `Boolean` | `false` | — |
| `title` | `String` | — | ✓ |
| `label` | `String` | — | ✓ |
| `grabHint` | `String` | — | ✓ |
| `trackingHint` | `String` | — | ✓ |
| `turns` | `asPropType<[number, number]>(Array)` | `null` | — |
| `seed` | `Number` | `null` | — |
| `disabled` | `Boolean` | `false` | — |

**事件**

| 事件 | 負載 |
| --- | --- |
| `update:open` | `boolean` |
| `confirm` | — |
| `cancel` | `number` |

<!-- api:end -->

## 無障礙

- 視窗是普通對話框表面：一個 `h1` 標題、訊息插槽，與一條關閉路徑。Escape 與遮罩遵循對話框自己的可關閉規則，所以閘門繼承家族的關閉契約，而不是自己發明一套。
- 閘門本身是 `role="group"`，由 `label` 命名——螢幕閱讀器使用者聽到「this workspace, group」，然後是提示行，那行是 `aria-live="polite"`，並隨嘗試進展改變。
- 閘門可聚焦（啟用時 `tabindex="0"`，`disabled` 時 `-1`），並有完整的鍵盤路徑：按住 `Space` 抓取、用方向鍵操控、在終點按 `Enter`、`Escape` 取消。所以閘門不是純指標控制項。
- 父層在處理已完成的走線時，閘門是 `aria-busy`，而它的提示行顯示轉圈而不是成功標記——閘門無法得知刪除是否成功，在那裡放勾選會宣稱一個不屬於它的完成。
- 事實晶片是帶標籤與值的純 span；它們在訊息裡讀作文字，所以周圍的句子結構是父層要寫的（「Deleting … created by …」）。

## 相關元件

- [SerpentineUnlock](./serpentine-unlock.md) —— 這個視窗所掛載、作為唯一確認路徑的刻意動作控制項。
