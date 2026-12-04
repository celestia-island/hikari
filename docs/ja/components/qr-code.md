---
title: QrCode QR コード
icon: qr-code
component:
  layer: layer1
  group: data-display
  order: 170
  vue: HkQrCode
  rust: QrCode
---

# QrCode

`HkQrCode` は任意のペイロードからスキャン可能な QR コードを描画します。典型的なのは二要素認証の登録用 `otpauth://` URI です。コードは常に白いカード上の濃色モジュールで、アプリのテーマに依存しません。ダークモードでもスキャンできるからです。空、または空白だけのペイロードではコードをまったく描画しません。

- ペイロードはバイトモードで符号化され、バージョンは 1〜40 から自動選択、誤り訂正レベルは渡した値になります。長い文字列はそれだけで密度の高いコードになるだけです。
- ユーザーが入力するワンタイムコードは [HkOtpInput](./otp-input.md) の仕事です。QR コードは秘密を別の端末へ渡すためのものです。
- コピー可能なセットアップリンクは [HkCopyBadge](./copy-badge.md) です。QR コードはその文字列の「スキャンしてね」の双子です。

## インポート

```tsx
import { HkQrCode } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // QrCode, QrErrorCorrectionLevel
use hikari_components::prelude::*; // rsx!, VNode
```

どちらの形式も同じベンダー取り込みのエンコーダから同じ行列を符号化するので、一方が描いたコードともう一方が描いたコードはモジュール単位でバイト同一です。Vue の形式は `watch` で再符号化し、Rust の形式は描画のたびに再符号化します。値を渡すホストから見れば同じ観測可能な契約です。

## ペイロードとサイズ

`value` がペイロード、`size` は描画される正方形の CSS ピクセル数（デフォルト 168）、`margin` は静止ゾーンをモジュール数で表したもの（デフォルト 2）です。カードが白でないなら静止ゾーンは最低 2 モジュールに保ってください。スキャナーはコードを見つけるために明るい縁を必要とします。

下の Vue のフェンスは行列を描画し、Rust のフェンスは同じペイロードを SVG のグリッドとして描画します。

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

## 誤り訂正

`level` は密度と耐性を引き換えにします。`L`（約 7% 復元可）、`M`（デフォルト、約 15%）、`Q`（約 25%）、`H`（約 30%）です。傷が付く表面や斜めから撮影されるような場所に印刷するコードは `Q` か `H` がよく、きれいな画面のコードは `M` で十分です。バージョンはペイロードが決めるので、同じ文字列でレベルを上げれば同じ正方形がより密になります。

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

## インク、反転、キャプション

`colorDark` と `colorLight` はモジュールを塗ります。`inverse` は上級者向けの暗いカードでの利用のために両者を入れ替えますが、暗い地に明るいコードは多くのスマートフォンのカメラが捉えにくいので、デフォルトの明るいカードこそ高コントラストの選択です。`label` はコードの下にキャプションを描画し、*かつ*そのアクセシブル名になります。ラベルがないときは名前がローカライズ済みの「QR code」にフォールバックします。

Rust ミラーはキャンバスに塗る代わりに SVG を出力します（キャンバスの操作を持たないため）。モジュールの並びも `hk-qr-canvas` クラスもカードも同じです。あふれるペイロードではどちらの形式でもモジュールのない明るいカードが描画されます。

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

**プロップ**

| 名前 | 型 | デフォルト | 必須 |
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

**プロップ** — `QrCode`

| プロップ | 型 | デフォルト | 説明 |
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

## アクセシビリティ

- コードは名前を持つ画像です。`role="img"` と `aria-label` を持ち、名前は `label` があればそれ、なければローカライズ済みの「QR code」です。裸の「QR code」という名前は、何をスキャンするのかスクリーンリーダーの利用者に何も伝えません。ペイロードに人間にとって意味のある用途があるなら、必ず `label` を渡してください。
- キャプションは目に見えるテキストであって、名前の代わりではありません。支援技術は名前を読み、目の見える利用者はキャプションを読みます。
- カードの中にフォーカスできるものはなく、イベントも発火しません。QR コードは静止した面です。
- 明るいカードは意図されたもので、装飾ではありません。ダークモードがモジュールの色を変えてはいけないのは、低コントラストや反転したコードはスキャンに失敗するからです。カスタムの `colorDark` / `colorLight` を組み合わせたら、出す前にコントラストを確認してください。

## 関連コンポーネント

- [HkCopyBadge](./copy-badge.md) — 同じ登録トークンの、コピーできる文字列版。
- [HkOtpInput](./otp-input.md) — 入力するワンタイムコードのフィールド。二要素の流れのもう半分です。
- [Comment](./comment.md) — スキャン対象がスレッド付きのメモで共有されるときの、コメントブロック。
