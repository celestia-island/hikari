---
title: SecretRevealModal 密鑰顯示對話框
icon: eye-off
component:
  layer: layer2
  group: dialogs
  order: 100
  vue: HkSecretRevealModal
  rust: SecretRevealModal
---

# SecretRevealModal 密鑰顯示對話框

`HkSecretRevealModal` 是只顯示一次的密鑰面板：API 金鑰、token 或產生的密碼只顯示一次，帶「只顯示一次」通知與複製動詞，因為服務永不再顯示它。值是 prop——呼叫方決定它從哪來、何時丟棄（通常是關閉時）。

- 在建立流程的末尾用它，當剛建立的憑證必須在被拿走前複製：新的 API 金鑰、簽章密鑰、邀請連結。
- 當值是使用者*打*進去的輸入時用 [MessageBox](./message-box.md)；這個面板永遠顯示使用者尚未擁有的值。
- Rust 鏡像加上 Vue 形態沒有的按住顯示閘門（見第二節）——在承諾「值在畫面上」給兩側都跑的流程之前，請先讀那個差異。

## 匯入

```tsx
import { HkSecretRevealModal } from "@celestia-island/hikari";
```

```rust
use hikari_components::theme::SecretRevealModal; // the mirror lives in `theme::`, not the crate root
use hikari_components::prelude::*;               // SecretRevealModalProps, rsx!, VNode, EventHandler
```

Rust 一側有兩個匯入事實要緊。第一，**鏡像坐在 `theme` 模組裡**，與設定和主題對話框相鄰，而 crate 根的 `pub use theme::*` 被它明確的 `pub use theme::{…}` 清單遮蔽（那份清單指名提供者、調色板與鉤子，不指名對話框）——所以 crate 根的 glob 不會帶進 `SecretRevealModal`，必須用具名路徑。第二，`rsx!` 元件區塊取裸識別字：區塊層級的 `use hikari_components::theme::SecretRevealModal;` 才讓 `SecretRevealModal { … }` 在巨集裡解析。對圍欄閘門試過三種形式，下面三個結果都是真的：

- `use hikari_components::theme::SecretRevealModal;`（區塊層級）加 `SecretRevealModal { … }` —— **編譯得過**，也是這裡圍欄所用的（配 prelude 的 `SecretRevealModalProps`）。
- `rsx! { theme::SecretRevealModal { … } }` —— **失敗**：``error: unexpected token``，插入點在標籤的 `::` 下。元件區塊取裸識別字。
- `theme::SecretRevealModal(theme::SecretRevealModalProps { … })` 作為普通函式呼叫，其 vnode 渲染成 `{node}` —— **編譯得過**：完整限定路徑在 Rust 裡沒問題，只是不能在元件區塊裡。`use hikari_components::theme::*;` 也行，代價是把整個主題模組的名字拉進圍欄。

`SecretRevealModalProps` *確實*在 prelude 裡（它與其他主題 props 一起再匯出），所以第二行對型別足夠——第一行的具名 `use` 只關於元件函式本身。

## 面板：通知、值盒與複製動詞

框架是 34rem 的 [Modal](./modal.md)，標題組為 `"{label} — {title}"`，`title` 預設本地化的「Secret」，`label` 是呼叫方對密鑰的名稱（「API Key」、「Webhook signing secret」）。明確的 `title` 完全勝過那個組合——包括空字串，那是 Vue 的 nullish `??` 與鏡像的 `Some("")`。

內容體是三部分。一行通知（警告字形加 `notice`，預設「Shown only once」）——那句防止使用者太早關掉對話框的話。一個 `code.s-secret-modal-value` 盒持有密鑰，並以 `data-revealed` 作為狀態鉤子。以及一列帶複製動詞的動作，那是帶自己樣式表類別的原始 `button` 而不是函式庫的 `Button`，並以非空 `value` 閘控，與 Vue 完全一樣——空白也算密鑰。

頁腳是單一次要的「Close」動詞，發出 `update:modelValue(false)`。複製**不**關閉面板：貼錯的值仍需要第二次複製。

```hikari tsx
import { HkSecretRevealModal } from "@celestia-island/hikari";

export default () => (
  <HkSecretRevealModal
    modelValue
    label="API Key"
    value="sk-live-5f2c9a7e41b8"
    notice="Copy it now — it will not be shown again."
    copyLabel="Copy key"
    onUpdate:modelValue={() => {}}
    onCopied={() => {}}
  />
);
```

```hikari rust
use hikari_components::theme::SecretRevealModal;
rsx! {
    SecretRevealModal {
        open: true,
        label: "API Key".to_string(),
        value: "sk-live-5f2c9a7e41b8".to_string(),
        notice: Some("Copy it now — it will not be shown again.".to_string()),
        copy_label: Some("Copy key".to_string()),
        revealed: true,
    }
}
```

兩張卡片都畫出面板。TSX 卡片明碼顯示密鑰，因為 Vue 明碼渲染它；Rust 卡片明確傳 `revealed: true` 以畫出同樣的狀態，因為快照永不執行長按。拿掉那個欄位 Rust 卡片就遮罩值——下一節解釋為什麼。

## Rust 閘門：按住顯示，以及固定的遮罩

**[D]** Rust 形態把值藏在 Vue 沒有的受控顯示後面。`revealed`（預設 `false`）決定 `code` 盒的內容：為真時是密鑰；為假時是**固定的八顆圓點遮罩**，既不攜帶密鑰也不攜帶它的長度。遮罩時盒子另帶 `aria-label`「Hold to show」，以及供宿主設定樣式的 `data-revealed="false"`。

手勢是滑鼠家族：`mousedown`（只限主按鈕，且呼叫 `preventDefault`，所以長按永不選取文字）經由 `on_reveal_request` 發布 `true`；`mouseup` 與 `mouseleave` 發布 `false`。這個堆疊沒有文件層級的 pointer-up，所以回報 `buttons == 0` 的 `mousemove` 充當保底——那是發生在元素從未聽到的某處的釋放。按住的移動（任何按鈕按下）是空操作。空密鑰什麼都不發布，所以空盒子上的長按無法顯示不存在的東西。

宿主必須規劃的兩個後果。觸控按壓本身不驅動顯示——沒有 `touch*` 綁定，只有宿主平台為輕觸合成的任何滑鼠相容事件。而狀態是 prop，所以在宿主寫 `revealed: true` 之前什麼都不顯示；那也是為什麼本頁的圍欄明確傳旗標，因為快照沒有指標可按住。

```hikari rust
use hikari_components::theme::SecretRevealModal;
rsx! {
    SecretRevealModal {
        open: true,
        label: "Webhook signing secret".to_string(),
        value: "whsec_2f9c1b7d4a".to_string(),
    }
}
```

預設狀態：盒子顯示 `••••••••`，不論密鑰的真實長度，複製動詞是活的（值非空），而無障礙名稱告訴使用者這個值是刻意藏起來的。那是尚未接上 `on_reveal_request` 的 Rust 宿主的誠實預設——面板退化為「這裡有密鑰，按一下就看」，而不是在截圖裡洩漏它。

## 複製，以及由誰執行

Vue 的複製動詞跑剪貼板服務並以本地化輕提示確認；`copied` 只在寫入成功時觸發，所以被拒的剪貼板權限是沉默而不是假成功。兩側的閘門相同：空的 `value` 停用按鈕，而處理器重新檢查它，所以停用的按鈕無法被游離的合成點擊觸發。

`[D]` wasip2 沒有剪貼板，而這個版本沒有輕提示宿主，所以 Rust 鏡像經由 `on_copied` 回報按壓，而**宿主**執行寫入（以及任何對它的確認）。按鈕仍以內容閘控——面板永不提供做不了的複製——但在 `on_copied` 上什麼都不做的 Rust 宿主，出貨的是一顆看得出來什麼都不做的按鈕。

```hikari rust
use hikari_components::theme::SecretRevealModal;
rsx! {
    SecretRevealModal {
        open: true,
        label: "Recovery code".to_string(),
        value: String::new(),
        revealed: true,
        notice: Some("Generate a key first.".to_string()),
        copy_label: Some("Copy code".to_string()),
    }
}
```

空狀態：`value` 是 `""`，所以複製動詞以原生 `disabled` 屬性渲染，只有 Close 可作用。那是面板打開之後建立呼叫失敗時頁面所落入的狀態——也是為什麼停用旗標是真屬性而不是視覺樣式。

## 互動

互動範例把開啟旗標與複製確認都留在宿主裡，那也是 Rust 宿主為 `revealed` 所用的形狀。這張卡片的 Rust 一側是上面的宣告式形狀：快照不執行處理器，也不執行長按。

```hikari tsx
import { HkSecretRevealModal } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const open = ref(false);
const copied = ref("Not copied yet.");
const row: CSSProperties = { display: "flex", gap: "12px", alignItems: "center", flexWrap: "wrap" };

export default () => (
  <div style={row}>
    <button type="button" onClick={() => { open.value = true; }}>Create a key</button>
    <span>{copied.value}</span>
    <HkSecretRevealModal
      modelValue={open.value}
      label="Deploy key"
      value="dk_71c0a4e9b3"
      onUpdate:modelValue={(value: boolean) => { open.value = value; }}
      onCopied={() => { copied.value = "Copied to the clipboard."; }}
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
| `label` | `String` | — | ✓ |
| `value` | `String` | — | ✓ |
| `copyLabel` | `String` | `undefined` | — |
| `notice` | `String` | `undefined` | — |
| `title` | `String` | `undefined` | — |

**事件**

| 事件 | 負載 |
| --- | --- |
| `update:modelValue` | `boolean` |
| `copied` | — |

### Rust

**屬性** — `SecretRevealModal`

| 屬性 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `open` | `bool` | `false` | Controlled open state (Vue: `modelValue`). |
| `label` | `String` | `""` | Secret label (e.g. "API Key"). |
| `value` | `String` | `""` | The secret value to reveal. |
| `copy_label` | `Option<String>` | `None` | Copy button label override. |
| `notice` | `Option<String>` | `None` | "Shown once" notice override. |
| `title` | `Option<String>` | `None` | Modal title override (Vue: `title`). |
| `revealed` | `bool` | `false` | Controlled reveal state (the wave-brief hold channel — see the header deltas). |
| `on_reveal_request` | `Option<EventHandler<bool>>` | `None` | Fired with the requested reveal state: `true` on press (hold wants the secret), `false` on release / leave / buttonless move. |
| `on_copied` | `Option<EventHandler<()>>` | `None` | The copy verb — the host performs the clipboard write + toast. |
| `on_open_change` | `Option<EventHandler<bool>>` | `None` | Fired when the user asks to close (Vue: `update:modelValue`); the shell only ever requests `false`. |

<!-- api:end -->

## 無障礙

- 框架是 [Modal](./modal.md) 對話框：`role="dialog"`、`aria-modal="true"`，由組出的標題 `"<label> — <title>"` 命名。請傳具體的 `label`——「API key」作為對話框名稱比「Secret」讀得好。
- 通知在閱讀順序的第一位，因為它是要緊的指示：螢幕閱讀器使用者應該在到達值之前聽到「shown only once」。
- 值盒是持純文字的 `code` 元素，所以它按需逐字元被讀且可被選取。兩側都沒有依長度推導的遮罩，會洩漏密鑰的大小。
- 複製動詞是以內容閘控的真按鈕。停用時它被播報為不可用並被 Tab 跳過；若使用者能到達那個狀態，請把那個狀態配可見說明（通知行就是正確位置）。
- 在 Rust 一側，遮罩時值盒帶 `aria-label`「Hold to show」與 `data-revealed="false"`。顯示通道是綁在 `code` 盒上的指標長按（`mousedown` / `mouseup` / `mouseleave` / `mousemove`），那不是鍵盤操作——必須完全可用鍵盤操作的 Rust 表面，請為面板配上寫 `revealed` 的自己的明確顯示控制。
- 複製確認在 Vue 是視覺的（一個輕提示），在 Rust 是宿主的責任。不論你渲染什麼確認，都請把它渲染成螢幕閱讀器能到達的文字——只在按鈕上換顏色，會讓那些使用者失去輕提示給明眼使用者的確認。

## 相關元件

- [Modal](./modal.md) —— 面板所搭的框架與關閉契約。
- [MessageBox](./message-box.md) —— 命令式提示，用於使用者提供的值。
- [CopyBadge](./copy-badge.md) —— 行內複製可負擔性，當值可以住在頁面上時。
- [ConfirmDialog](./confirm-dialog.md) —— 密鑰被輪換或撤銷之前的確認。
