---
title: PasswordSurface 密碼輸入表面
icon: lock-keyhole
component:
  layer: layer1
  group: text-inputs
  order: 130
  rust: PasswordSurface
---

# PasswordSurface 密碼輸入表面

`PasswordSurface` 是 Rust crate 的帶框密碼欄位：一個鎖泊位、一個點陣、三條覆蓋泳道（佔位／已輸入提示／全選提示）、遮罩 `<input>`、選填的強度點或顯示眼，以及盒子下方給大小寫鎖與全形回饋的提示對。它是密碼欄位背後的渲染引擎，而它顯示的每一位元狀態都是宿主擁有的 prop。

- 當表單收集祕密而宿主能自己持有欄位狀態時用它：`value`、`visible` 與 `PasswordFeedback` 捆包。
- 欄位自己的包裝、標籤、錯誤行與提示行不是這個表面的一部分——需要那些的宿主自己在它周圍組外觀。
- 隨它出貨的純輔助項（`password_level`、`password_validation`、`password_candidates`）可單獨使用，用於清單或建議清單，不渲染任何表面。

這個元件的 Vue 原始碼未從套件 barrel 匯出，所以本頁只記載 Rust 形態。

## 匯入

```rust
use hikari_components::*;          // PasswordSurface, PasswordSize, PasswordTrailing, PasswordRevealTrigger
use hikari_components::prelude::*; // rsx!, VNode, EventHandler, PasswordSurfaceProps
```

Rust 形態是普通函式 `PasswordSurface(PasswordSurfaceProps { … })`。在 `rsx!` 裡每個 prop 都可以省略——省略的 prop 取預設值。下面的範例省略頁面剛剛展示的匯入。

## 尺寸、狀態與提示

`size` 選三個盒高之一（`PasswordSize::Sm`、`Md`——預設——與 `Lg`），`error` 畫錯誤墨色，`disabled` 與 `readonly` 到達原生元素，而 `required` 標記它。覆蓋泳道跟隨 `feedback` 捆包：聚焦的欄位顯示它聚焦的佔位，已填但未聚焦的欄位顯示已輸入提示，而 `caps_lock` / `full_width` 在盒子下方升起兩行提示。

```hikari rust
rsx! {
    div { style: "display:flex;flex-direction:column;gap:16px;max-width:28rem",
        PasswordSurface {
            placeholder: Some("Password".to_string()),
            feedback: PasswordFeedback { focused: true, ..PasswordFeedback::default() },
        }
        PasswordSurface {
            value: "hunter2".to_string(),
            name: Some("password".to_string()),
            feedback: PasswordFeedback { caps_lock: true, ..PasswordFeedback::default() },
        }
        PasswordSurface {
            value: "hunter2".to_string(),
            feedback: PasswordFeedback { full_width: true, ..PasswordFeedback::default() },
        }
        PasswordSurface {
            size: PasswordSize::Lg,
            placeholder: Some("Too short".to_string()),
            error: true,
            required: true,
        }
        PasswordSurface {
            value: "hunter2".to_string(),
            disabled: true,
            placeholder: Some("Disabled".to_string()),
        }
    }
}
```

## 尾端可負擔性與顯示

`trailing` 決定右緣放什麼：`PasswordTrailing::Eye`（預設）渲染顯示眼、`PasswordTrailing::Strength` 渲染帶提示的紅綠燈點、`PasswordTrailing::None` 兩者都不渲染。點只在欄位有值時出現，而它的級別來自宿主的 `host_strength`（有給時），否則來自內建 `password_level`。

表面永不自己翻顯示：按壓經由 `on_visibility_change` 發布所請求的狀態，宿主把它存進 `visible`，而 `visible` 時眼變成劃掉的字形並畫 `data-revealing`。`reveal_trigger` 說明那次按壓是長按（`PasswordRevealTrigger::Hold`，預設）還是切換。顯示的字形是宿主內容（`reveal_content`），只在 `visible` 時渲染。

```hikari rust
rsx! {
    div { style: "display:flex;flex-direction:column;gap:16px;max-width:28rem",
        PasswordSurface { value: "hunter2".to_string(), size: PasswordSize::Sm }
        PasswordSurface { value: "hunter2".to_string(), reveal_trigger: PasswordRevealTrigger::Toggle }
        PasswordSurface {
            value: "hunter2".to_string(),
            size: PasswordSize::Lg,
            visible: true,
            reveal_content: Some(rsx! { span { class: "host-reveal", "hunter2" } }),
        }
        PasswordSurface { value: "Password1".to_string(), trailing: PasswordTrailing::Strength }
        PasswordSurface { value: "Password1".to_string(), trailing: PasswordTrailing::Strength, size: PasswordSize::Sm }
        PasswordSurface { value: "Str0ng!Passw0rd".to_string(), trailing: PasswordTrailing::Strength, size: PasswordSize::Lg }
        PasswordSurface { value: "hunter2".to_string(), trailing: PasswordTrailing::None }
    }
}
```

## 插槽與值契約

呼叫方的插槽保持 Vue 形態的優先序：`prefix` 勝過 `prefix_icon`，而任一都取代內建鎖；`suffix` 勝過 `suffix_icon`，而任一都讓內建的眼或點退位。`class` 與 `style` 落在盒子本身。

值在出門時被淨化。`on_value_change` 收到編輯後欄位該持有的東西：`pending_clear` 設著時，所存的密碼只是佔位，而打字蓋過它只保留新的尾巴；一個全形字元（一次一個，如原始碼）被丟掉，而 `on_feedback_change` 以 `full_width` 回報它。

```hikari rust
rsx! {
    div { style: "display:flex;flex-direction:column;gap:16px;max-width:28rem",
        PasswordSurface {
            prefix: Some(rsx! { span { class: "host-prefix", "PIN" } }),
            placeholder: Some("PIN".to_string()),
            id: Some("pin".to_string()),
        }
        PasswordSurface {
            value: "hunter2".to_string(),
            suffix: Some(rsx! { span { class: "host-suffix", "suffix" } }),
        }
        PasswordSurface {
            value: "hunter2".to_string(),
            on_value_change: Some(EventHandler::new(|_value: String| {})),
            on_visibility_change: Some(EventHandler::new(|_visible: bool| {})),
            on_feedback_change: Some(EventHandler::new(|_feedback: PasswordFeedback| {})),
        }
    }
}
```

<!-- api:start -->
## API

### Rust

**屬性** — `PasswordSurface`

| 屬性 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `value` | `String` | `""` | The controlled value (Vue: `modelValue`). |
| `visible` | `bool` | `false` | The controlled reveal state (Vue: the internal `revealing` ref). |
| `feedback` | `PasswordFeedback` | `Default::default()` | The controlled transient flag bundle (focus, caps-lock, full-width, all-selected, pending-clear). |
| `placeholder` | `Option<String>` | `None` | Idle placeholder text (Vue: `placeholder`). |
| `disabled` | `bool` | `false` | — |
| `readonly` | `bool` | `false` | — |
| `required` | `bool` | `false` | — |
| `error` | `bool` | `false` | Error ink on the box (Vue: `error`; the message itself is HkInput's). |
| `name` | `Option<String>` | `None` | Native `name` attribute. |
| `autocomplete` | `Option<String>` | `None` | Native `autocomplete`; `None` renders Vue's browser default `"off"` (see &#91;D6&#93; — the runtime credential policy is the host's call). |
| `id` | `Option<String>` | `None` | The id the invisible input owns (Vue: `id`; no id is generated). |
| `size` | `PasswordSize` | `PasswordSize::Md` | — |
| `trailing` | `PasswordTrailing` | `PasswordTrailing::Eye` | — |
| `reveal_trigger` | `PasswordRevealTrigger` | `PasswordRevealTrigger::Hold` | Reveal interaction mode (hold / toggle). |
| `reveal_strategy` | `PasswordRevealStrategy` | `PasswordRevealStrategy::Filter` | What the reveal paints (Vue: `revealStrategy`, default `filter`). |
| `placeholder_variant` | `PasswordPlaceholderVariant` | `PasswordPlaceholderVariant::Marquee` | The placeholder's overflow strategy (Vue: `placeholderVariant`, shipped through `HkInput` on the password path). |
| `reveal_auto_hide_ms` | `u32` | `8000` | Toggle mode only (Vue: `revealAutoHideMs`, default 8000, `0` disables): the delay published through `on_auto_hide` when a toggle reveal is pressed. |
| `on_auto_hide` | `Option<EventHandler<Option<u32>>>` | `None` | The auto-hide INTENT: `Some(ms)` = hide the reveal after this delay, `None` = disarm. |
| `host_strength` | `Option<PasswordLevel>` | `None` | The host classifier's verdict (Vue: the `strengthEvaluator` prop, &#91;D5&#93;); `None` uses `password_level`. |
| `submit_on_enter` | `Option<EventHandler<()>>` | `None` | Submit intent on a modifier-free Enter (Vue: `submitOnEnter`). |
| `prefix` | `Option<Element>` | `None` | Prefix slot (Vue: `#prefix`); wins over `prefix_icon` and replaces the built-in lock. |
| `prefix_icon` | `Option<Element>` | `None` | Prefix icon slot (Vue: `#prefixIcon`). |
| `suffix` | `Option<Element>` | `None` | Suffix slot (Vue: `#suffix`); wins over `suffix_icon` and stands the built-in eye / strength dot down. |
| `suffix_icon` | `Option<Element>` | `None` | Suffix icon slot (Vue: `#suffixIcon`). |
| `reveal_content` | `Option<Element>` | `None` | The revealed glyphs, rendered while `visible` (the canvas replacement, &#91;D1&#93;). |
| `class` | `String` | `""` | Host class, appended to `.hk-pwd-box`. |
| `input_attrs` | `Vec<(String, String)>` | `[]` | Host attributes set on the invisible `<input class="hk-pwd-input">` by name, after the component's own — this is Vue's `{...restAttrs}` landing spot (`HkPasswordSurface.tsx`: the spread sits on the input, after `class="hk-pwd-input"`), and it is the element that must carry them: an `aria-label` on the box `div` names nothing, a textbox is named on the textbox. |
| `attrs` | `Vec<(String, String)>` | `[]` | Host attributes set on the BOX (`.hk-pwd-box`) — the mirror's own affordance for styling hooks that belong to the surface chrome (`data-*`, `title`). |
| `style` | `String` | `""` | Host style attribute on `.hk-pwd-box` (Vue: the fallthrough `style`). |
| `on_value_change` | `Option<EventHandler<String>>` | `None` | Vue: `update:modelValue`, emitted with the sanitized value. |
| `on_feedback_change` | `Option<EventHandler<PasswordFeedback>>` | `None` | The flag transitions the surface can derive itself (input / focus / blur): store the bundle and pass it back in. |
| `on_visibility_change` | `Option<EventHandler<bool>>` | `None` | The reveal intent (`true` = show, `false` = hide). |
| `on_clear` | `Option<EventHandler<()>>` | `None` | The blur-hint click: clear the value and focus the field. |
| `on_focus_request` | `Option<EventHandler<()>>` | `None` | A placeholder tap: focus the field (Vue calls `input.focus()`). |
| `on_focus` | `Option<EventHandler<FocusEvent>>` | `None` | Vue: the `focus` emit. |
| `on_blur` | `Option<EventHandler<FocusEvent>>` | `None` | Vue: the `blur` emit. |
| `on_keydown` | `Option<EventHandler<KeyboardEvent>>` | `None` | Vue: the `keydown` emit, forwarded after the Enter interception. |

<!-- api:end -->

## 備註

- 表面什麼都不存。每個暫態旗標住在 `PasswordFeedback` 捆包裡（`focused`、`caps_lock`、`full_width`、`all_selected`、`pending_clear`）：元件推導輸入、聚焦與失焦轉換並經由 `on_feedback_change` 發布它們，而宿主把捆包原樣傳回。
- 大小寫鎖與全選回饋由宿主觀察：crate 的鍵盤事件不帶修飾鍵狀態，也沒有選取 API，所以那兩個旗標經由 `feedback` 到達。
- 點陣是靜態 SVG 而不是畫布，所以沒有漣漪、沒有呼吸動畫、沒有逐帧抖動。它以 `currentColor` 畫出。
- 顯示的字形是宿主的 `reveal_content`；元素自己永不把原生 `input` 切成 `type="text"`。
- 沒有文件層級監聽器：長按顯示也會在盒子自己的釋放與離開邊緣結束，所以拖出盒子會提早結束它——永不卡住，也永不比要求更久可見。
- Enter 提交是 `submit_on_enter`，且只在 IME 組合之外、無修飾鍵的 Enter 觸發。
- 表面旁的純輔助項值得直接呼叫：`password_level`（`Weak` / `Fair` / `Strong`）、`password_rule_table` / `password_validation`（密碼／確認對的第一條失敗規則）與 `password_candidates`（確定性的建議產生器——同樣的種子產生同樣的清單）。
- 這個元件的 Vue 原始碼未從套件 barrel 匯出，所以本頁沒有 Vue 標籤。

## 無障礙

- 盒子是真正的 `<input type="password">`，帶 `autocomplete`（預設 `"off"`）、`data-1p-ignore` 與 `data-lpignore`，好讓密碼管理員不礙事而流程歸宿主。
- 眼是 `<button type="button">`，本地化 `aria-label` 跟隨觸發模式：切換時是「Show password」/「Hide password」，長按時是「Hold to show password」。它可用 Space 或 Enter 從鍵盤操作，而按住的自動重複被忽略。
- 強度點帶 `role="img"` 與形如「Password strength: Fair」的 `aria-label`；點陣自己是 `aria-hidden` 裝飾。
- `placeholder` 回落到目錄的「Enter your password」；佔位是提示不是名稱——請給欄位自己的可見或程式化標籤。

## 相關元件

- [Input](./input.md) —— 一般文字欄位：說明、提示、錯誤行、textarea 與數字模式。
- [SearchInput](./search-input.md) —— 裸搜尋欄位，帶自己的前導字形與清除可負擔性。
- [NumberInput](./number-input.md) —— 帶框的數字欄位，帶步進欄。
