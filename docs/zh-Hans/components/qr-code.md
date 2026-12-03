---
title: QrCode 二维码
icon: qr-code
component:
  layer: layer1
  group: data-display
  order: 170
  vue: HkQrCode
  rust: QrCode
---

# QrCode 二维码

`HkQrCode` 把任意载荷渲染成可扫描的二维码——通常是用于二步验证绑定的 `otpauth://` URI。码始终是白卡片上的深色模块，与应用主题无关，因此深色模式下依然可扫；空载荷或纯空白载荷不渲染任何码。

- 载荷按字节模式编码，自动选择版本（1–40）并使用你传入的纠错级别，所以字符串越长码就越密。
- 让用户手输的一次性验证码是 [HkOtpInput](./otp-input.md) 的职责；二维码是把密钥交给另一台设备用的。
- 可复制的绑定链接用 [HkCopyBadge](./copy-badge.md)；二维码是同一串字符的「扫我」版本。

## 导入

```tsx
import { HkQrCode } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // QrCode, QrErrorCorrectionLevel
use hikari_components::prelude::*; // rsx!, VNode
```

两种实现用同一个内置编码器编出同一张矩阵，所以一侧渲染出的码与另一侧逐模块一致。Vue 一侧在 `watch` 里重新编码；Rust 一侧每次渲染都重新编码——对由宿主传入值的受控用法而言，可观察契约相同。

## 载荷与尺寸

`value` 是载荷；`size` 是渲染出的正方形边长（CSS 像素，默认 168），`margin` 是静区宽度（以模块计，默认 2）。若卡片不是白色，静区请至少保持 2 个模块——扫描器要靠这圈留白来定位。

下面的 Vue 围栏真正画出矩阵；Rust 围栏把同一份载荷渲染成 SVG 网格。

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

## 纠错级别

`level` 在密度与容错之间取舍：`L`（约 7% 可恢复）、`M`（默认，约 15%）、`Q`（约 25%）、`H`（约 30%）。会被刮花或需斜角拍摄的印刷码适合 `Q` 或 `H`；干净的屏幕码用 `M` 即可。版本由载荷决定，所以同一字符串用更高等级只会更密。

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

## 墨色、反色与图注

`colorDark` 与 `colorLight` 决定模块颜色；`inverse` 为高级的深色卡片用法对调两者——但浅色压深色的码对许多手机摄像头更难锁定，所以默认的浅色卡片才是高对比度的选择。`label` 会在码下方渲染图注，**同时**成为它的无障碍名；没有 label 时名称回退为本地化的「QR code」。

Rust 镜像输出 SVG 而不是绘制 canvas（它没有 canvas 操作）：同样的模块网格、同样的 `hk-qr-canvas` 类名、同样的卡片。载荷超出容量时，两种实现都渲染出没有模块的浅色卡片。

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

**属性**

| 名称 | 类型 | 默认值 | 必填 |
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

**属性** — `QrCode`

| 属性 | 类型 | 默认值 | 说明 |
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

## 无障碍

- 码是一张有名字的图片：`role="img"` 加 `aria-label`，有 `label` 时用 label，否则用本地化的「QR code」。只有「QR code」这个名字对屏幕阅读器用户毫无信息——只要载荷有可读用途，就传 `label`。
- 图注是可见文本，不是名称的替代：辅助技术读名称，视力用户读图注。
- 卡片里没有可聚焦元素，也不触发事件；二维码是静态表面。
- 浅色卡片是刻意为之，不是装饰：深色模式不得给模块重新着色，因为低对比度或反色的码扫不出来。自定义 `colorDark` / `colorLight` 组合上线前请核对对比度。

## 相关组件

- [HkCopyBadge](./copy-badge.md) —— 同一个绑定令牌的可复制字符串版本。
- [HkOtpInput](./otp-input.md) —— 手输一次性验证码的字段，二步验证流程的另一半。
- [Comment](./comment.md) —— 扫描目标出现在串式留言里时的评论块。
