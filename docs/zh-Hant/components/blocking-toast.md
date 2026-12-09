---
title: 阻塞提示
icon: octagon-alert
component:
  layer: layer2
  group: popovers
  order: 190
  vue: HkBlockingToast
  rust: BlockingToast
  rust_parts: [BlockingToastCard]
---

# BlockingToast 阻塞提示

`HkBlockingToast` 渲染輕提示形狀、會阻擋流程的同意提示：一張緊湊卡片，待在與瞬時堆疊相同的固定右上欄裡，持有一個語氣字形、選填的粗體標題、訊息、一個確認按鈕與一個取消 ✕。它從不自動消失——流程在等使用者的回答，或等一個選填的逾時。它是 `useBlockingToast` / `use_blocking_toast` 閘門的渲染器；`BlockingToastCard` 是那一張卡片（Vue：`HkBlockingToastCard`），與安排它的宿主一同記載。

- 當回答會阻擋呼叫方時用它——「移除這個裝置？」、「讓這一群組的管理員檢視你的用量？」——而置中對話框會顯得太重。
- 使用者可以忽略的訊息是 [Toast](./toast.md)；會維持一段時間的條件是 [PersistentToast](./persistent-toast.md)。
- 提示會**堆疊**：每次 `showBlockingToast` 呼叫都立刻渲染自己的卡片，並各自結案。第二個提示從不等待第一個。

## 匯入

```tsx
import {
  HBlockingToast,
  useBlockingToast,
  showBlockingToast,
  resolveBlockingToast,
  clearBlockingToasts,
} from "@celestia-island/hikari";
import type { BlockingToastItem, BlockingToastOptions, BlockingToastVariant } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // BlockingToast, BlockingToastCard, BlockingToastItem,
                                   // BlockingToastOptions, BlockingToastVariant, BlockingToastOutcome,
                                   // BlockingToastStore, use_blocking_toast, show_blocking_toast,
                                   // resolve_blocking_toast, clear_blocking_toasts, blocking_toast_timeout_ms
use hikari_components::prelude::*; // BlockingToastProps, BlockingToastCardProps, rsx!, VNode, Callback
```

Vue 元件匯出為 **`HBlockingToast`**（不是 `HkBlockingToast`）。Rust 形態對宿主是 `BlockingToast(BlockingToastProps { … })`，對單一卡片是 `BlockingToastCard(BlockingToastCardProps { … })`。

## 問一個問題：Vue 用 promise，Rust 用回呼

`showBlockingToast(message, options)` 在 Vue 上回傳 `Promise<boolean>`：確認得到 `true`，取消**或**逾時得到 `false`。Rust 閘門沒有東西可 await，所以結果以回呼送達——`BlockingToastOptions` 上的 `on_confirm`、`on_cancel`、`on_timeout`——而 Vue 合併在一起的兩種結果保持分開，因為逾時通常想要不同的文案。把同一個處理器傳給 `on_cancel` 與 `on_timeout` 就取回 Vue 的形狀。`resolveBlockingToast(id, true)` 以程式化方式結案一個提示；`clearBlockingToasts()` 把每個待決提示都以取消結案。

閘門從一個佇列渲染，所以請在外殼層級**只掛載一次**宿主，放在輕提示宿主旁邊。每張卡片都帶 `role="alertdialog"` 且 `aria-label` = `title ?? message`；確認按鈕在危险卡片上是 `danger`，其他兩種是 `primary`，一律小尺寸；取消是屋規格的 ghost ✕、尺寸 24，其無障礙名稱是解析後的取消標籤，而按鈕順序是**主動作先（左）、關閉次之（右）**——與其他確認表面相同的順序。

```hikari tsx
import { ref } from "vue";
import { HBlockingToast, showBlockingToast } from "@celestia-island/hikari";

const answer = ref<string | null>(null);

async function removeDevice() {
  const confirmed = await showBlockingToast("Disconnect `laptop-14` from your account?", {
    title: "Remove device",
    confirmLabel: "Remove",
    cancelLabel: "Keep device",
    variant: "danger",
    timeoutMs: 30000,
  });
  answer.value = confirmed ? "removed" : "kept";
}

removeDevice();

export default () => (
  <div>
    <HBlockingToast />
    <p>{`Decision: ${answer.value ?? "pending"}`}</p>
  </div>
);
```

```hikari rust
rsx! {
    div {
        BlockingToastCard {
            item: BlockingToastItem {
                id: 4002,
                title: Some("Remove device".to_string()),
                message: "Disconnect `laptop-14` from your account?".to_string(),
                confirm_label: Some("Remove".to_string()),
                cancel_label: Some("Keep device".to_string()),
                variant: BlockingToastVariant::Danger,
                timeout_ms: blocking_toast_timeout_ms(Some(30000)),
                ..Default::default()
            },
        }
    }
}
```

兩張卡片問同一個問題。TSX 那張是活的：按 Remove 或 Keep device，它底下的行就翻成 `removed` 或 `kept`；放著 30 秒，它就翻成 `kept`——逾時解析為 `false`，與取消產生的值相同。Rust 卡片是靜止的：危險語氣、`Alert` 字形、危險按鈕裡的 Remove，以及作為 ✕ 名稱的 Keep device；在樣本裡按它不會結案任何東西，因為文件頁沒有掛載 store。

## 語氣、標籤與 Rust 的接縫

三種語氣：`info`（預設，「Confirm」）、`warning`（`AlertTriangle` 字形）與 `danger`（破壞性的那個）。每個標籤都回落到 i18n——`hikari::blockingToast.confirm` / `hikari::blockingToast.cancel`——所以沒有 `confirmLabel` / `cancelLabel` 的卡片仍以使用者的語言讀得出來；取消文字**只**活在 ✕ 的無障礙名稱裡（`aria-label` + `title`），從不作為可見文字。

> **Rust 差異，於原始碼中宣告。** Rust 的確認按鈕直接發出 `hk-btn*` 契約（`hk-btn hk-btn-primary hk-btn-sm`），而不是組裝 Rust 的 `Button`——它如今就是 `HButton` 的鏡像、發出同樣的 `hk-btn*` 類別，所以差異只在代碼形態而不在標記；容器就地渲染，沒有逐卡片的行內 z-index（樣式表的 z 帶負責排序，最新者在後）；過渡與離開幾何的釘住沒有被重現；而危險字形是 `MdiIcon::Alert`，lucide 的 `XCircle` / `CheckCircle` 並非這些名字所畫的字形（打包的是 `circle-alert` 與 `check`）。

> **Rust 缺口。** `BlockingToast` 以 `items` 取 props（`Option<Vec<BlockingToastItem>>`，`None` 渲染共用佇列）——沒有哪個 prop 能讓文件頁顯示它沒有排進佇列的卡片，而圍欄裡的 `BlockingToast { items: … }` 編譯不過：`error[E0422]: cannot find struct, variant or union type 'BlockingToastProps' in this scope`。`BlockingToastOptions` 也帶 `on_confirm` / `on_cancel` / `on_timeout`，而 Vue 的選項只帶資料，所以請直接用 `BlockingToastItem` 建卡片；`timeout_ms: blocking_toast_timeout_ms(Some(n))` 就是 store 所套用的同一個正規化（`Some(0)` 表示「不逾時」）。

```hikari rust
rsx! {
    div {
        BlockingToastCard {
            item: BlockingToastItem {
                id: 4001,
                title: Some("Attack blocked".to_string()),
                message: "snowfox tried to take 14 damage; 6 absorbed by the ward.".to_string(),
                confirm_label: Some("Retaliate".to_string()),
                variant: BlockingToastVariant::Warning,
                ..Default::default()
            },
        }
    }
}
```

同一表面上的警告卡片：三角形字形、一行標題、訊息，以及作為確認標籤的 Retaliate。`cancel_label` 留空，所以 ✕ 由 i18n 預設的「Cancel」命名——那是回落路徑，不是缺少名稱。

<!-- api:start -->
## API

### Vue

### Rust

**屬性** — `BlockingToast`

| 屬性 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `items` | `Option<Vec<BlockingToastItem>>` | `None` | Render exactly these cards instead of the shared queue (keeps the card layer usable standalone / in tests). |
| `class` | `String` | `""` | — |


**屬性** — `BlockingToastCard`

| 屬性 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `item` | `BlockingToastItem` | `Default::default()` | — |
| `on_resolve` | `Option<Callback<bool>>` | `None` | Fired with `true` on confirm and `false` on cancel (Vue: the `confirm` / `cancel` emits). |

<!-- api:end -->

## 無障礙

- 卡片是 `role="alertdialog"` 且 `aria-label` = `title ?? message`，所以播報命名的是那個問題，而不是唸出原始內容體。
- 與對話框不同：沒有焦點陷阱、沒有滾動鎖、沒有初始焦點——提示在等的時候，使用者仍可繼續在別處工作。卡片由一般的 Tab 順序到達，而且它**不是**即時區域，所以排進佇列的提示不會在每次無關更新時被重播。
- 確認按鈕的可見文字就是它的名稱。取消控制項是圖示按鈕，其 `aria-label` 與 `title` 是解析後的取消標籤，所以即使按鈕只顯示一個 ✕，「Keep device」也會被聽到。
- 順序編碼了兩次意義：字形命名語氣，而主動作／關閉的順序（確認在左、取消在右）是各確認表面共通的屋規格。
- 逾時對輔助技術是靜默的：沒有任何東西播報提示會到期。若期限要緊，請在訊息裡說明。

## 相關元件

- [Toast](./toast.md) —— 這些卡片旁邊的瞬時堆疊。
- [IconButton](./icon-button.md) —— 取消所搭的 ghost ✕ 座位。
- [Button](./button.md) —— 確認所複製的按鈕家族，其間距與標籤都來自它。
- [PersistentToast](./persistent-toast.md) —— 在條件成立期間停留的晶片，而不是只問一次。
