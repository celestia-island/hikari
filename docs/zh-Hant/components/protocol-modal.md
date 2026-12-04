---
title: ProtocolModal 協議對話框
icon: scroll-text
component:
  layer: layer2
  group: dialogs
  order: 80
  vue: HkProtocolModal
  rust: ProtocolModal
---

# ProtocolModal 協議對話框

`HkProtocolModal` 是條款／EULA／隱私權對話框：一個你必須讀的 markdown 內容體，底部有 Decline 與 Accept 兩個動詞。它是 [Modal](./modal.md) 之上的薄組合——框架、背景與關閉路徑都屬於對話框——而它自己的契約是關於「對於內容體是一份文件的表面，‘接受’意味著什麼」。

- 當使用者必須先同意某件事才能繼續時用它：首次啟動的授權、資料處理通知、政策變更後重新同意。
- 當問題只是一句話、不需要閱讀時用 [ConfirmDialog](./confirm-dialog.md)；文字只有一段的協議屬於那裡，不屬於這裡。
- 內容體永遠是 markdown（`content`），永不是插槽：兩個實作以不同的渲染器渲染它，而那個差異記載於下，而不是藏起來。

## 匯入

```tsx
import { HkProtocolModal } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // ProtocolModal, ProtocolModalAction, ProtocolModalVerb
use hikari_components::prelude::*; // ProtocolModalProps, rsx!, VNode, EventHandler
```

Rust 形態是普通函式 `ProtocolModal(ProtocolModalProps { … })`。在 `rsx!` 裡每個 prop 都可以省略；`open: false`（預設）時它什麼都不渲染。

## 受控開啟與三個頁腳動詞

`modelValue`（Rust：`open`）是呼叫方的狀態。關閉框架——✕、背景按壓、Escape——只以 `false` 發出 `update:modelValue`；那算不算拒絕是呼叫方的決定，而那正是協議的重點：關閉不是拒絕。

接受與拒絕是分開的 emit（`accept` / `decline`，Rust `on_accept` / `on_decline`），而**元件在任一個之後都不自己關閉**——由呼叫方決定接受意味著什麼（記錄同意，然後關閉；記錄拒絕，然後以不同的結果關閉）。顯眼的 Rust 輔助項是同一條規則上的純函式：`protocol_modal_actions(content, accept_label, decline_label)` 以 Vue 的順序與 Vue 的啟用旗標回傳三個動詞，而 `protocol_modal_can_accept(content)` 是那個閘門。

頁腳順序是 Copy、Decline、Accept，語氣分別為次要、次要、主要。順序與停用旗標不是外觀問題：Copy 與 Accept 都以非空的 `content` 閘控，所以文件載入失敗的對話框無法被接受——而空字串是唯一會被閘掉的値，空白仍是內容。

```hikari tsx
import { HkProtocolModal } from "@celestia-island/hikari";

const terms = `## Data processing

We process the workspace name and the e-mail address of each member.

- **Storage** — in the region you picked at sign-up.
- **Retention** — deleted projects are purged after 30 days.

You can revoke this consent at any time in the workspace settings.`;

export default () => (
  <HkProtocolModal
    modelValue
    title="Data processing agreement"
    content={terms}
    acceptLabel="Accept"
    declineLabel="Decline"
    onUpdate:modelValue={() => {}}
    onAccept={() => {}}
    onDecline={() => {}}
  />
);
```

```hikari rust
rsx! {
    ProtocolModal {
        open: true,
        title: Some("Data processing agreement".to_string()),
        content: "## Data processing\n\nWe process the workspace name and the e-mail address of each member.\n\n- **Storage** — in the region you picked at sign-up.\n- **Retention** — deleted projects are purged after 30 days.".to_string(),
        accept_label: Some("Accept".to_string()),
        decline_label: Some("Decline".to_string()),
    }
}
```

兩張卡片都畫出開啟的文件：48rem 框架、帶 ✕ 的標題列、渲染出的 markdown，以及三個動詞。TSX 卡片的動詞會 emit 但不關閉；Rust 卡片的動詞以同樣方式接線，但快照不執行處理器。

## 寬度、單一捲動條規則與窄螢幕

`width` 取預設（`xs` … `xl`）或任何 CSS `max-width` 值，預設 `48rem`——比表單對話框寬，因為內容體是可讀行寬的散文。`[D]` Vue 形態把 prop 定型為 `ModalWidth`（具名預設）；任何其他 CSS 長度在執行期都能用，但 Rust 形態取純 `String`，差異在型別檢查的嚴格度，不在行為。

每個視窗正好一條捲動條：內容體隨內容長大，而 [Modal](./modal.md) 的內容體捲動器是唯一的捲動器。舊的 `bodyHeight` prop——在對話框自己的捲動器裡嵌套一個限高捲動區，也就是這個函式庫存在要消除的雙捲動——作為死 API 退役；家族裡從來沒有消費者傳它。`.s-protocol-modal` 包裝是外殼鉤子類別，不是被繪製的表面：所有視覺都來自對話框自己的樣式表。

手機上對話框停靠成底部底板，同一條單一捲動器跟著它；散文重排到底板寬度，而頁腳帶釘在內容體下方。

```hikari tsx
import { HkProtocolModal } from "@celestia-island/hikari";
import { ref } from "vue";

const open = ref(true);

export default () => (
  <div>
    <button type="button" onClick={() => { open.value = true; }}>Read the notice</button>
    <HkProtocolModal
      modelValue={open.value}
      title="Privacy notice"
      width="36rem"
      content={"# Privacy\n\nWe keep the smallest set of records that lets the product work."}
      onUpdate:modelValue={(value: boolean) => { open.value = value; }}
      onAccept={() => {}}
      onDecline={() => {}}
    />
  </div>
);
```

```hikari rust
rsx! {
    ProtocolModal {
        open: true,
        title: Some("Privacy notice".to_string()),
        width: "36rem".to_string(),
        content: "# Privacy\n\nWe keep the smallest set of records that lets the product work.".to_string(),
    }
}
```

TSX 卡片開一個真的、較窄的視窗，帶一段協議；Rust 卡片在開啟狀態宣告同樣的 36rem 框架。只有一段時沒有捲動條可言——單一捲動條規則只有在文件很長時才看得見，那是下一節。

## Markdown、複製動詞與兩個渲染器

**渲染器不同。** Vue 經由 `HMarkdownRenderer` 渲染（一條 `marked` 管線，在瀏覽器裡以 DOMPurify 消毒）。Rust 鏡像經由它自己的 `MarkdownRenderer` 渲染，一個確定性渲染器，轉義原始碼且永不注入宿主原始 HTML。包裝類別逐位元相同，所以對普通標題、清單、強調與引用，兩張卡片看起來一樣——但它們不是同一個引擎，而依賴原始 HTML 的協議會渲染得不同。

**複製動詞在 Rust 一側歸宿主。** Vue 的 Copy 跑剪貼板服務配輕提示；wasip2 沒有剪貼板，而這個版本沒有輕提示宿主，所以 Rust 鏡像經由 `on_copy` 回報按壓，由宿主執行複製（以及任何確認）。按鈕仍以內容閘控，所以它永不在沒有東西可複製時活著。

**[D]** Rust 形態經由對話框的 `footer` 插槽而不是它的 `footer_actions` 清單渲染動詞。鏡像的 `ModalAction` 確實帶 `on_click`，但它是 `EventHandler<()>`——unit 負載——而這三個動詞需要把內容閘門與動詞身分放進處理器裡；插槽讓每顆按鈕都帶上兩者，所以 DOM 是同樣的 `.hk-modal-footer` 帶、同樣三顆小按鈕、同樣順序，而每個處理器都是活的。

```hikari tsx
import { HkProtocolModal } from "@celestia-island/hikari";
import { ref } from "vue";

const open = ref(true);

export default () => (
  <div>
    <button type="button" onClick={() => { open.value = true; }}>Open agreement</button>
    <HkProtocolModal
      modelValue={open.value}
      content={""}
      onUpdate:modelValue={(value: boolean) => { open.value = value; }}
      onAccept={() => {}}
      onDecline={() => {}}
    />
  </div>
);
```

```hikari rust
rsx! {
    ProtocolModal {
        open: true,
        title: Some("Agreement".to_string()),
        content: String::new(),
    }
}
```

兩張卡片都顯示**空**協議：兩側的 `content` 都是 `""`，所以 Copy 與 Accept 帶原生 `disabled` 屬性，只有 Decline 是活的。標題是兩種回落：TSX 卡片省略 `title` 並得到本地化的「Agreement」，Rust 卡片明確傳。那是頁面的文件抓取失敗時所落到的狀態——而那正是閘門要緊的原因：使用者永遠可以拒絕空協議，永遠不能接受它。

## 互動

互動範例把開啟旗標放在 `ref` 裡，並把 Accept 當成頁面擁有的決定：接受記錄同意然後關閉，拒絕記錄拒絕然後關閉。元件本身在動詞之後永不寫 `modelValue`。這張卡片的 Rust 一側是上面的宣告式形狀；快照沒有處理器可執行。

```hikari tsx
import { HkProtocolModal } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const open = ref(false);
const decision = ref("No answer yet.");
const row: CSSProperties = { display: "flex", gap: "12px", alignItems: "center", flexWrap: "wrap" };

export default () => (
  <div style={row}>
    <button type="button" onClick={() => { open.value = true; }}>Review terms</button>
    <span>{decision.value}</span>
    <HkProtocolModal
      modelValue={open.value}
      title="Terms of service"
      content={"## Short version\n\nUse the service kindly, and keep your key to yourself."}
      onUpdate:modelValue={(value: boolean) => { open.value = value; decision.value = value ? decision.value : "Closed without a decision."; }}
      onAccept={() => { open.value = false; decision.value = "Accepted."; }}
      onDecline={() => { open.value = false; decision.value = "Declined."; }}
    />
  </div>
);
```

<!-- api:start -->
## API

### Vue

**屬性**

| 名稱 | 類型 | 預設值 | 必填 |
| --- | --- | --- | --- |
| `modelValue` | `Boolean` | `false` | — |
| `title` | `String` | `undefined` | — |
| `content` | `String` | `""` | — |
| `acceptLabel` | `String` | `undefined` | — |
| `declineLabel` | `String` | `undefined` | — |
| `closable` | `Boolean` | `true` | — |
| `width` | `String as PropType<ModalWidth>` | `"48rem"` | — |

**事件**

| 事件 | 負載 |
| --- | --- |
| `update:modelValue` | `boolean` |
| `accept` | — |
| `decline` | — |

### Rust

**屬性** — `ProtocolModal`

| 屬性 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `open` | `bool` | `false` | Controlled open state (Vue: `modelValue`, default false). |
| `title` | `Option<String>` | `None` | Modal title (Vue: `title`, defaulting to the bundle's "Agreement"). |
| `content` | `String` | `""` | The protocol body as markdown (Vue: `content`, default empty). |
| `accept_label` | `Option<String>` | `None` | Accept button label override (Vue: `acceptLabel`). |
| `decline_label` | `Option<String>` | `None` | Decline button label override (Vue: `declineLabel`). |
| `closable` | `bool` | `true` | Allow dismissing without a decision (✕ / overlay / Esc); Vue default true. |
| `width` | `String` | `"48rem".to_string()` | Modal width — a preset or any CSS max-width (Vue default `"48rem"`). |
| `on_open_change` | `Option<EventHandler<bool>>` | `None` | Fired with the requested open state (Vue: `update:modelValue`); the shell only ever requests `false`, and the caller decides whether close means decline. |
| `on_accept` | `Option<EventHandler<()>>` | `None` | The Accept verb (gated on content, like Vue's disabled button). |
| `on_decline` | `Option<EventHandler<()>>` | `None` | The Decline verb (always live). |
| `on_copy` | `Option<EventHandler<()>>` | `None` | The Copy verb — the mirror's stand-in for Vue's clipboard + toast service; the host copies `content` (see the header delta). |

<!-- api:end -->

## 無障礙

- 框架是 [Modal](./modal.md) 對話框：`role="dialog"`、`aria-modal="true"`、`aria-label` 取目標題（沒傳時是本地化的「Agreement」，而明確的空標題保持空——Vue 的 `??` 是 nullish）。
- 內容體是普通 markdown 輸出——標題、清單與強調保留原生語意，所以螢幕閱讀器使用者能按標題瀏覽文件。請在協議裡放真標題（`##`），不要用粗體段落。
- 動詞是頁腳帶裡的真按鈕，依閱讀順序。拒絕在視覺上與 Tab 順序上都先於接受；主要動詞在最後。
- 停用的 Accept 是原生 `disabled` 按鈕：它被播報為不可用且不可聚焦。因為失敗的文件載入是常見原因，周圍頁面應該說明文件載入失敗，而不是讓使用者對一個死動詞猜。
- ✕ 關閉但不作答。那是刻意的，也是元件不把關閉當成拒絕的原因。
- Rust 遵循同樣的屬性；焦點陷阱、Escape 去重與焦點回復只來自對話框鏡像的 `role` / `tabindex`——Rust 宿主自己放置並還原焦點。

## 相關元件

- [Modal](./modal.md) —— 本頁所建於其上的框架、捲動器與關閉契約。
- [ConfirmDialog](./confirm-dialog.md) —— 一句話的決定，當沒有文件必須讀時。
- [MessageBox](./message-box.md) —— 命令式手足，用於從呼叫點升起的同意。
- [Drawer](./drawer.md) —— 側面板，當文件是頁面的同伴而不是閘門時。
