---
title: QrCode 二維碼
icon: qr-code
component:
  layer: layer1
  group: data-display
  order: 170
  vue: HkQrCode
  rust: QrCode
---

# QrCode 二維碼

`HkQrCode` 從任意負載渲染可掃描的二維碼——通常是兩因素註冊用的 `otpauth://` URI。碼永遠是白卡上的深色模組，與應用主題無關，所以在深色模式下仍可掃；空或只有空白的負載完全不渲染碼。

- 負載以位元組模式編碼，帶自動版本選擇（1–40）與你傳的錯誤更正級，所以更長的字串只是讓碼更密。
- 使用者打的一次性代碼是 [HkOtpInput](./otp-input.md) 的工作；二維碼是把秘密交給另一台裝置用的。
- 可複製的設定連結是 [HkCopyBadge](./copy-badge.md)；二維碼是那個字串的掃我版。

## 匯入

```tsx
import { HkQrCode } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // QrCode, QrErrorCorrectionLevel
use hikari_components::prelude::*; // rsx!, VNode
```

兩種形態從同一個 vendored 編碼器編出同樣的矩陣，所以一邊渲染的碼與另一邊在模組上逐位元相同。Vue 形態在 `watch` 裡重新編碼；Rust 形態每次渲染都重新編碼——對傳值的宿主是同樣的可觀察契約。

## 負載與尺寸

`value` 是負載；`size` 是以 CSS 像素計的渲染方形（預設 168），而 `margin` 是以模組計的淨空（預設 2）。若卡片不是白色，請把淨空維持至少 2 個模組——掃描器需要那圈亮框才找得到碼。

下面的 Vue 圍欄畫出矩陣；Rust 圍欄把同樣的負載渲染成 SVG 網格。

```hikari tsx
import { HkQrCode } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "24px", alignItems: "flex-start" };

export default () => (
  <div style={row}>
    <HkQrCode value="otpauth://totp/hikari:ada@example.com?secret=JBSWY3DPEHPK3PXQ&issuer=hikari" size={168} />
    <HkQrCode value="https://example.com/enrol?token=4f9a" size={120} margin={4} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:24px;align-items:flex-start",
        QrCode {
            value: "otpauth://totp/hikari:ada@example.com?secret=JBSWY3DPEHPK3PXQ&issuer=hikari".to_string(),
            size: 168.0,
        }
        QrCode {
            value: "https://example.com/enrol?token=4f9a".to_string(),
            size: 120.0,
            margin: 4.0,
        }
    }
}
```

## 錯誤更正

`level` 以密度換韌性：`L`（約 7% 可還原）、`M`（預設，約 15%）、`Q`（約 25%）與 `H`（約 30%）。會被刮傷或以角度拍攝的表面上的碼需要 `Q` 或 `H`；乾淨的螢幕碼在 `M` 就行。負載決定版本，所以同一字串上更高的級讓同一方形更密。

```hikari tsx
import { HkQrCode } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "16px", alignItems: "flex-start" };

export default () => (
  <div style={row}>
    <HkQrCode value="https://example.com/enrol?token=4f9a" level="L" size={112} />
    <HkQrCode value="https://example.com/enrol?token=4f9a" level="M" size={112} />
    <HkQrCode value="https://example.com/enrol?token=4f9a" level="Q" size={112} />
    <HkQrCode value="https://example.com/enrol?token=4f9a" level="H" size={112} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:16px;align-items:flex-start",
        QrCode {
            value: "https://example.com/enrol?token=4f9a".to_string(),
            level: QrErrorCorrectionLevel::L,
            size: 112.0,
        }
        QrCode {
            value: "https://example.com/enrol?token=4f9a".to_string(),
            level: QrErrorCorrectionLevel::M,
            size: 112.0,
        }
        QrCode {
            value: "https://example.com/enrol?token=4f9a".to_string(),
            level: QrErrorCorrectionLevel::Q,
            size: 112.0,
        }
        QrCode {
            value: "https://example.com/enrol?token=4f9a".to_string(),
            level: QrErrorCorrectionLevel::H,
            size: 112.0,
        }
    }
}
```

## 墨色、反轉與說明

`colorDark` 與 `colorLight` 繪出模組；`inverse` 為進階深卡用途交換它們——但對許多手機相機而言，淺色碼在深色底上更難鎖定，所以預設的淺色卡片仍是高對比選擇。`label` 在碼下方渲染說明*並且*成為它的無障礙名稱；沒有標籤時名稱回落到本地化的「QR code」。

Rust 鏡像發出 SVG 而不是畫畫布（它沒有 canvas 操作）：同樣的模組網格、同樣的 `hk-qr-canvas` 類別、同樣的卡片。溢出的負載在兩種形態都渲染沒有模組的淺色卡片。

```hikari tsx
import { HkQrCode } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "24px", alignItems: "flex-start" };

export default () => (
  <div style={row}>
    <HkQrCode value="https://example.com/enrol?token=4f9a" label="Enrolment link" size={132} />
    <HkQrCode value="https://example.com/enrol?token=4f9a" label="Inverse" size={132} inverse />
    <HkQrCode value="  " label="Nothing to encode" size={132} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:24px;align-items:flex-start",
        QrCode {
            value: "https://example.com/enrol?token=4f9a".to_string(),
            label: "Enrolment link".to_string(),
            size: 132.0,
        }
        QrCode {
            value: "https://example.com/enrol?token=4f9a".to_string(),
            label: "Inverse".to_string(),
            size: 132.0,
            inverse: true,
        }
        QrCode {
            value: "  ".to_string(),
            label: "Nothing to encode".to_string(),
            size: 132.0,
        }
    }
}
```

<!-- api:start -->
## API

### Vue

**屬性**

| 名稱 | 類型 | 預設值 | 必填 |
| --- | --- | --- | --- |
| `value` | `String` | `""` | — |
| `size` | `Number` | `168` | — |
| `margin` | `Number` | `2` | — |
| `level` | `String as PropType<QrErrorCorrectionLevel>` | `"M"` | — |
| `colorDark` | `String` | `"#000000"` | — |
| `colorLight` | `String` | `"#ffffff"` | — |
| `inverse` | `Boolean` | `false` | — |
| `label` | `String` | `""` | — |
| `disabled` | `Boolean` | `false` | — |

### Rust

**屬性** — `QrCode`

| 屬性 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `value` | `String` | `""` | Payload to encode (Vue default `""`); whitespace-only renders nothing. |
| `size` | `f64` | `168.0` | Rendered square size in CSS px (Vue default 168). |
| `margin` | `f64` | `2.0` | Quiet-zone width in modules (Vue default 2). |
| `level` | `QrErrorCorrectionLevel` | `QrErrorCorrectionLevel::M` | Error-correction level (Vue default `"M"`). |
| `color_dark` | `String` | `"#000000".to_string()` | Dark module ink (Vue default `"#000000"`). |
| `color_light` | `String` | `"#ffffff".to_string()` | Light module ink (Vue default `"#ffffff"`). |
| `inverse` | `bool` | `false` | Swap dark/light (advanced use with a dark card; Vue default false). |
| `label` | `String` | `""` | Optional caption under the QR (also the accessible name when set). |
| `disabled` | `bool` | `false` | Declared in Vue and never read there — kept inert for prop parity (see the header delta). |

<!-- api:end -->

## 無障礙

- 碼是有名稱的圖片：`role="img"` 加 `aria-label`，有 `label` 時是它，否則為本地化的「QR code」。裸的「QR code」名稱對螢幕閱讀器使用者什麼都不說關於在掃什麼——只要負載對人有關聯的用途，就請傳 `label`。
- 說明是可見文字，不是名稱的替代：輔助技術讀名稱，明眼使用者讀說明。
- 卡片裡沒有東西可聚焦，也不發出事件；二維碼是靜態表面。
- 淺色卡片是刻意的，不是裝飾：深色模式不得為模組重新上色，因為低對比或反轉的碼掃不到。出貨前請檢查自訂 `colorDark` / `colorLight` 對的對比。

## 相關元件

- [HkCopyBadge](./copy-badge.md) —— 同一個註冊 token 的可複製字串版本。
- [HkOtpInput](./otp-input.md) —— 手打的一次性代碼欄位，兩因素流程的另一半。
- [Comment](./comment.md) —— 評論區塊，當掃描目標在討論串註記裡分享時。
