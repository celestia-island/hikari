---
title: Alert 警告條
icon: triangle-alert
component:
  layer: layer1
  group: feedback
  order: 10
  vue: HkAlert
  rust: Alert
---

# Alert 警告條

`HkAlert` 是靜態訊息條：一個字形、選填的一行粗體標題與一段正文，以四種語意變體之一的墨色呈現。它待在頁面、卡片或表單的流裡——不浮起、不過期、也不搶焦點。

- 自己冒出來、從角落滑入又自己消失的東西是瞬時通知，不是警告條。
- 需要先做決定、頁面才能繼續的動作屬於 [HkConfirmDialog](./confirm-dialog.md) 或 [HkModal](./modal.md)，不屬於訊息條。

## 匯入

```tsx
import { HkAlert, type AlertVariant, type AlertSize } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Alert, AlertVariant, AlertSize
use hikari_components::prelude::*; // rsx!, VNode, Icon, MdiIcon
```

## 變體

`variant` 同時是墨色與播報語氣：`error`（預設）、`warning`、`info` 與 `success`。每個變體也自選字形——`error` 與 `warning` 是三角形、`info` 是資訊標記、`success` 是勾選——所以訊息在顏色被辨識之前就已經讀得正確。

```hikari tsx
import { HkAlert } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px" };

export default () => (
  <div style={column}>
    <HkAlert variant="error" message="The card was declined by the bank." />
    <HkAlert variant="warning" message="Your session expires in 5 minutes." />
    <HkAlert variant="info" message="Nightly backups run at 02:00 UTC." />
    <HkAlert variant="success" message="Your changes have been saved." />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px",
        Alert { variant: AlertVariant::Error, message: "The card was declined by the bank.".to_string() }
        Alert { variant: AlertVariant::Warning, message: "Your session expires in 5 minutes.".to_string() }
        Alert { variant: AlertVariant::Info, message: "Nightly backups run at 02:00 UTC.".to_string() }
        Alert { variant: AlertVariant::Success, message: "Your changes have been saved.".to_string() }
    }
}
```

## 標題、尺寸與橫幅

`title` 會在內容體上方加一行粗體標題。`size` 把字級從 `sm` 經 `md`（預設）到 `lg` 分級，而 `banner` 把這條訊息變成緊貼頁首下方的滿寬呈現。`padding` 用共用的容器級距之一——`none`、`xs`、`sm`、`md`、`lg`——覆寫方塊自己的間距，寫進每個容器都消費的同一個 `--hk-pad` 自訂屬性，所以一份樣式表就夠兩個渲染器共用。下面的 Rust 範例只示範尺寸級距：`padding` 欄位在鏡像上存在（`Option<HkPad>`），但 `HkPad` 型別無法經由文件所記載的 `use hikari_components::*` 加 prelude 匯入取得，所以範例寫不出它——這是一個值得在上游修掉的再匯出缺口，而不是在本頁修。

```hikari tsx
import { HkAlert } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px" };

export default () => (
  <div style={column}>
    <HkAlert
      variant="error"
      title="We could not reach the server"
      message="Your draft is kept locally. Retry once the network is back."
    />
    <HkAlert variant="info" message="Compact step" size="sm" padding="xs" />
    <HkAlert variant="warning" message="The database is read-only for maintenance." banner />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px",
        Alert {
            variant: AlertVariant::Error,
            title: Some("We could not reach the server".to_string()),
            message: "Your draft is kept locally. Retry once the network is back.".to_string(),
        }
        Alert {
            variant: AlertVariant::Info,
            message: "Compact step".to_string(),
            size: AlertSize::Sm,
        }
        Alert {
            variant: AlertVariant::Warning,
            message: "The database is read-only for maintenance.".to_string(),
            banner: true,
        }
    }
}
```

## 關閉與自訂內容

設定 `closable` 時，訊息條尾端帶一個 ✕，按下會發出 `close`。Vue 在按壓時自行關閉該實例——沒有 `v-model`，所以要再顯示就得在呼叫端重新掛載。Rust 鏡像沒有本機狀態可以躲：只要 `visible` 為 `true` 它就持續渲染、發出 `on_close`，由宿主翻轉 `visible`（或卸載警告條）——下面的第二段示範的就是這個形狀。

`icon` 插槽（Rust：`icon` 元素 prop）取代變體的字形，預設插槽（Rust：`body`）取代 `message` 文字。

```hikari tsx
import { HkAlert } from "@celestia-island/hikari";
import { HkIcon } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px" };

export default () => (
  <div style={column}>
    <HkAlert
      variant="info"
      closable
      message="A new version is available."
      onClose={() => {}}
      v-slots={{ icon: () => <HkIcon name="Package" size={20} /> }}
    />
    <HkAlert variant="success" title="Import finished" message="312 rows added, 4 skipped." />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px",
        Alert {
            variant: AlertVariant::Info,
            message: "A new version is available.".to_string(),
            closable: true,
            icon: Some(rsx! { Icon { icon: MdiIcon::Package, size: 18 } }),
        }
        Alert {
            variant: AlertVariant::Success,
            title: Some("Import finished".to_string()),
            message: String::new(),
            body: Some(rsx! { span { "312 rows added, 4 skipped." } }),
        }
    }
}
```

## 無障礙

- 除非主動退出，根節點就是一塊即時區域：`error` 與 `warning` 發布 `role="alert"` 配 `aria-live="assertive"`，`info` 與 `success` 發布 `role="status"` 配 `aria-live="polite"`。整條訊息是同一塊區域，所以標題與內容體會被一起播報。
- 即時區域只播報它註冊之後插入或變更的內容；掛載時就已存在的警告條會像靜態文字一樣依文件順序被讀取。請在條件出現時掛載警告條——倉內消費者也是這麼用的。
- `ownsLiveRegion={false}` 去掉 `role` / `aria-live` 這一對而保留外觀，用於嵌在已擁有該區域的容器裡的警告條。不退出時，巢狀的警告條會播報兩次。
- 不要只靠顏色：變體字形與墨色承載同樣的意義。
- ✕ 是帶無障礙名稱的標準圖示按鈕（`hikari::alert.close`，回落為 "Close"），也是整條訊息裡唯一可聚焦的部分。

<!-- api:start -->
## API

### Vue

**屬性**

| 名稱 | 類型 | 預設值 | 必填 |
| --- | --- | --- | --- |
| `variant` | `String as PropType<AlertVariant>` | `"error"` | — |
| `message` | `String` | — | ✓ |
| `title` | `String` | `undefined` | — |
| `closable` | `Boolean` | `false` | — |
| `banner` | `Boolean` | `false` | — |
| `size` | `String as PropType<AlertSize>` | `"md"` | — |
| `padding` | `String as PropType<HkPad>` | `undefined` | — |
| `ownsLiveRegion` | `Boolean` | `true` | — |

**事件**

| 事件 | 負載 |
| --- | --- |
| `close` | — |

### Rust

**屬性** — `Alert`

| 屬性 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `variant` | `AlertVariant` | `AlertVariant::Error` | Semantic variant; also picks the default icon and the ink color. |
| `message` | `String` | `""` | Body text (Vue: `message`, required). |
| `title` | `Option<String>` | `None` | Optional bold heading above the body (`hk-alert-title`). |
| `closable` | `bool` | `false` | Render the ✕ button; clicking hides this instance and fires `AlertProps::on_close`. |
| `banner` | `bool` | `false` | Full-width banner presentation (`hk-alert-banner`). |
| `size` | `AlertSize` | `AlertSize::Md` | Size step (`hk-alert-{size}`). |
| `padding` | `Option<HkPad>` | `None` | Shared container-padding override (`--hk-pad`; see `utils::pad`). |
| `owns_live_region` | `bool` | `true` | Mirror of the Vue `ownsLiveRegion` prop (default `true`): `false` drops the root's `role`/`aria-live` pair while keeping the visuals, for an alert nested inside a container that already owns the live region (the failed `HkAuthHandoff` card). |
| `icon` | `Option<Element>` | `None` | Icon slot: replaces the per-variant default icon. |
| `body` | `Option<Element>` | `None` | Body slot (Vue: the default slot). |
| `visible` | `bool` | `true` | Keep rendering the alert (Vue: the uncontrolled local dismissal flag; see the file-header delta — the host owns this on the Rust side). |
| `on_close` | `Option<EventHandler<MouseEvent>>` | `None` | Fired when the ✕ button is clicked; the host flips `visible`. |
| `class` | `String` | `""` | — |

<!-- api:end -->

## 相關元件

- [HkSpinner](./spinner.md) —— 行內的忙碌指示，不帶訊息。
- [HkEmptyState](./empty-state.md) —— 還沒有內容的區域所用的佔位，含它的載入變體。
- [HkLoadingVeil](./loading-veil.md) —— 跨導覽的等待所用的阻擋式覆蓋層。
- [Button](./button.md) —— 警告條常指出的文字動作。
- [HkConfirmDialog](./confirm-dialog.md) —— 不可逆的步驟之前先問一句。
