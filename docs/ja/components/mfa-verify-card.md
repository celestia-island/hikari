---
title: MFA 検証カード
icon: shield-user
component:
  layer: layer3
  group: auth-identity
  order: 602
  vue: HkMfaVerifyCard
  rust: MfaVerifyCard
  parent: login-flow
---

# MfaVerifyCard

サーフェスが自前のフレームを所有するときは単体でマウントし、ホストのフレームがすでにあるときは `bare` を渡してください。[LoginFlow](./login-flow.md) は素の形を使うので、周囲のカードが溶けてなくなることはありません。
カードはバックエンドがアナウンスする第二要素を駆動します。最初の要素は [SignInCard](./sign-in-card.md) の領分で、代替のサインイン先のリストは [AuthChannelList](./auth-channel-list.md) です。
アカウントカードとは別物です。証明するのはファクターであり、名前とパスワードではなく、バックエンドについての知識も持ちません。

## インポート

```tsx
import { HkMfaVerifyCard, type HkMfaFactor } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // MfaVerifyCard, MfaProof, MfaStep
use hikari_components::prelude::*; // MfaVerifyCardProps, rsx!, VNode
```

Rust 版は通常の関数 `MfaVerifyCard(MfaVerifyCardProps { … })` です。`factors` はアナウンスされる種類のリストで、`HkMfaFactor` は共用体 `"passkey" | "totp" | "sms" | "password"`、Rust 側では同じスロットが `MfaStep::{Otp, Recovery}` です。

## ファクターピッカーと証明フィールド

`factors` はアナウンスされる梯子です。未知の種類は除外され、カードは梯子順（パスキー、次に TOTP、次に SMS、次にパスワード）で開始ファクターを選ぶので、フィッシング耐性のあるファクターが存在すれば常に先頭に来ます。空のリストは死んだカードではなくピッカーのないカードを描画し、デプロイメントがちょうど 1 つのファクターをアナウンスするときは `showFactorPicker={false}` が正しい判断です。フィールドの上にある選択肢 1 つのチューザーは装飾です。

`passkey` は空文字列で証明します（WebAuthn のセレモニーはホストのもので、コンシューマー側に留まります）。`totp` と `sms` は 6 セルのコード行で、`sms` はさらに分離された 3+3 の形と再送アクションを得ます。`password` はテキストフィールドで、意図的に最後です。フォールバックの選択肢であり、より強いものがあるときにハイライトされるデフォルトには決してなりません。送信は、トリムされた証明が 6 文字に達するまでブロックされ、ガードは `loading` または `disabled` の間もブロックします。

```hikari tsx
import { HkMfaVerifyCard } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "24px", width: "380px" };

export default () => (
  <div style={frame}>
    <HkMfaVerifyCard factors={["passkey", "totp", "sms", "password"]} accountName="ada" />
    <HkMfaVerifyCard factors={["sms"]} accountName="ada" showFactorPicker={false} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:24px;width:380px",
        MfaVerifyCard {
            step: MfaStep::Otp,
            account_name: "ada".to_string(),
        }
        MfaVerifyCard {
            step: MfaStep::Otp,
            sms: true,
            account_name: "ada".to_string(),
            code: "123456".to_string(),
        }
    }
}
```

ミラーのピッカーはその 2 つのステップをそれぞれのローカライズされたラベル（`Verification code` / `Recovery code`）で提示し、Vue の `KeyRound` と `FilePenLine` の代わりに `ClockOutline` と `FileEdit` のグリフを立てます。Rust のカードの `sms` は、Vue の `sms` の分岐とまったく同じく区切りと再送の行を帯びます。下の骨組みは、Vue のカードが自前のヘッダーのコピーをどう導出するか、そしてファクターピッカーの文言がなぜ契約の一部なのかを示します。

```hikari tsx
import { HkMfaVerifyCard } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "380px" };

export default () => (
  <div style={frame}>
    <HkMfaVerifyCard
      factors={["totp"]}
      accountName="ada"
      title="One more step"
      subtitle="Open your authenticator app and enter the code"
    />
  </div>
);
```

```hikari rust
rsx! {
    MfaVerifyCard {
        step: MfaStep::Otp,
        account_name: "ada".to_string(),
        title: Some("One more step".to_string()),
        subtitle: Some("Open your authenticator app and enter the code".to_string()),
    }
}
```

`title` / `subtitle` の上書きは導出されたコピーに対してそのまま勝ち、Rust 側では存在する上書きは空文字列であってもそのまま使われます。ミラーのヘッダー行は `AuthCard` のもので、[SignInCard](./sign-in-card.md) が描画するのと同じものです。

## エラー、再送、2 つの証明のフロー

カードは**自前のエラープロップを持ちません**。Vue 側で唯一の警告サーフェスは `passkeyRetryHint`、すなわちパスキーのアクションの下の警告アラートです（スコープ付きセレモニーが失敗したとき、ピッカーの他の項目へ促すものです）。拒否されたコードを描画するのはホストの仕事です。メッセージをカードの上かホスト自身のバナーに書き、次にカードが公開する `clearProof()` を呼んで、次の試行が空のフィールドから始まるようにしてください。`resending` は（SMS の分岐のみ）再送のラベルをビジーの動詞に差し替えます。

2 つの証明を持つアカウントは `proven` を渡します。証明済みの種類は成功の印をまとい、再選択できなくなり、カードの導出されたタイトルとサブタイトルが「もう 1 つ検証」の文言に切り替わります。

```hikari tsx
import { HkMfaVerifyCard } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "24px", width: "380px" };

export default () => (
  <div style={frame}>
    <HkMfaVerifyCard factors={["totp", "sms"]} accountName="ada" passkeyRetryHint="Your authenticator did not respond — try another method" />
    <HkMfaVerifyCard factors={["totp", "sms"]} proven="totp" accountName="ada" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:24px;width:380px",
        MfaVerifyCard {
            step: MfaStep::Otp,
            account_name: "ada".to_string(),
            error_code: Some("invalid_code".to_string()),
        }
        MfaVerifyCard {
            step: MfaStep::Otp,
            account_name: "ada".to_string(),
            resending: true,
            resend_remaining: Some(30),
        }
    }
}
```

`[D]` 2 つの形式は拒否をどこに描画するかで異なります。ミラーはエラー帯を所有します。`error` によるホストのテキスト（これが勝ちます）、または `error_code` によるサーバーコードで、寛容にマップされます（`invalid_code`、`invalid-code`、`INVALID_CODE` はすべて同じ失敗を指します）。不正なコード、期限切れ、レート制限、ロック、ネットワーク、そして包括的な受け皿です。拒否が無言で終わることは決してありません。Vue にそのような帯はなく、唯一のアラートは上記のパスキーの注意喚起です。

`[D]` 2 つ目のカードが何を言えるかでも異なります。Vue はすでに証明済みのファクターを `proven` で固定します。ミラーは同じ発想を 2 段の状態機械としてモデル化します（リカバリーコード*こそ*がフォールバックの証明です）。したがって `proven` プロップも、第 2 ステップの文言も、成功の印もありません。再送のクールダウンは Rust 側ではホスト駆動です。状態を持たないコンポーネントにタイマーはないので、カードは `resend_remaining` を制御された数値として受け取って整形するだけ（`Resend in 30s`）で、ホストがデクリメントします。

Rust 側ではカードは内部状態を**まったく**保たず、それが取引のもう半分です。Vue は選択されたファクターと両方の証明フィールドを所有し、`clearProof()` / `focusPassword()` / `selectedFactor()` をコンポーネントの ref を通じて公開します。ミラーは `step`、`code`、`recovery_code` をプロップとして受け取り、すべての変更（`on_step_change`、`on_code_change`、`on_recovery_change`）を報告するので、拒否された証明をクリアすることは ref 呼び出しではなくプロップの書き込みになり、`autofocus` はフォーカス操作がないため省かれます。

## ホストのフレームの内側の素の本体

`bare` はステップアップの本体（ピッカー、エラー帯、証明フィールド、送信、戻る）だけを描画し、カードフレームもヘッダーも描画しません。それを必要とする消費者が [LoginFlow](./login-flow.md) です。アカウント → 検証の移動は 1 つのカードの内側での差し替えなので、ヘッダーのコピーはホストから来て、フレームはその場に留まります。本体はフラグメントとして描画され、ホストの `.s-auth-form` ブロックが列のリズムを所有し続けます。`bare` はセットアップ時に一度だけ読まれ、再マウントで切り替えます。

```hikari tsx
import { HkMfaVerifyCard } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const shell: CSSProperties = {
  width: "380px",
  padding: "24px",
  borderRadius: "16px",
  border: "1px solid rgba(127,127,127,0.25)",
  display: "grid",
  gap: "16px",
};

export default () => (
  <div style={shell}>
    <h2 style={{ margin: 0, fontSize: "18px" }}>Verify account</h2>
    <HkMfaVerifyCard bare factors={["totp", "password"]} accountName="ada" autofocus />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:380px;padding:24px;border-radius:16px;border:1px solid rgba(127,127,127,0.25);display:grid;gap:16px",
        h2 { style: "margin:0;font-size:18px", "Verify account" }
        MfaVerifyCard {
            step: MfaStep::Otp,
            account_name: "ada".to_string(),
            code: "123456".to_string(),
            on_back: Some(event_handler(move |_unit: ()| {})),
        }
    }
}
```

`[D]` ミラーには `bare` スイッチがありません。常に `AuthCard` を組むので、このペアの Rust のカードはホストの箱の中に自前のヘッダーを持ってきますが、Vue の本体はそうしません。上の Rust のコールバックは配線の形を示すために付いていて（`on_back` はユニットイベントを受け取ります）、それが生成するスナップショットがそれを実行することは決してありません。

`autofocus` はカードのマウント時と選択が変わるたびにファクターを**ステージ上で**フォーカスします。コードとパスワードの分岐では証明フィールドを、フィールドがまったくない分岐ではパスキーのアクションを指します。これがあるのは、テキストフィールドだけをフォーカスするカードではパスキーのみのアカウントでキャレットが `<body>` に残り、このカードを別の本体に差し替えるホストがフォーカスを渡す先を持たなかったからです。

<!-- api:start -->
## API

### Vue

**プロップ**

| 名前 | 型 | デフォルト | 必須 |
| --- | --- | --- | --- |
| `factors` | `Array as PropType<readonly string[]>` | `() => []` | — |
| `proven` | `String` | `undefined` | — |
| `accountName` | `String` | `""` | — |
| `title` | `String` | `undefined` | — |
| `subtitle` | `String` | `undefined` | — |
| `logoSrc` | `String` | `undefined` | — |
| `loading` | `Boolean` | `false` | — |
| `disabled` | `Boolean` | `false` | — |
| `resending` | `Boolean` | `false` | — |
| `passkeyRetryHint` | `String` | `undefined` | — |
| `autofocus` | `Boolean` | `false` | — |
| `showFactorPicker` | `Boolean` | `true` | — |
| `bare` | `Boolean` | `false` | — |

**イベント**

| イベント | ペイロード |
| --- | --- |
| `verify` | `HkMfaFactor, string` |
| `resend` | — |
| `back` | — |

### Rust

**プロップ** — `MfaVerifyCard`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `step` | `MfaStep` | `MfaStep::Otp` | The proof on stage (Vue: the local `selected` ref, controlled here). |
| `code` | `String` | `""` | The OTP code (Vue: `code`). |
| `recovery_code` | `String` | `""` | The recovery code (Vue owns this in `password` for its non-code arm). |
| `account_name` | `String` | `""` | The account being verified — drives the "verifying {name}" subtitle (Vue: `accountName`). |
| `title` | `Option<String>` | `None` | Title override; unset keeps the bundle's verify wording. |
| `subtitle` | `Option<String>` | `None` | Subtitle override; unset keeps the account-aware derivation. |
| `logo` | `Option<Element>` | `None` | Card header logo (Vue: the `logo` slot — see the `logoSrc` delta). |
| `sms` | `bool` | `false` | The SMS arm of the OTP step: the separated 3+3 cell shape, the SMS hint and the resend row (Vue: `selected === "sms"`). |
| `loading` | `bool` | `false` | External in-flight state; disables the actions and the proof field. |
| `disabled` | `bool` | `false` | Extra guard on top of the in-flight checks. |
| `resending` | `bool` | `false` | In-flight state of the resend action (swaps its label for the busy verb, exactly like Vue). |
| `resend_remaining` | `Option<u32>` | `None` | Seconds left on the resend cooldown (the wave's controlled countdown: `Some(0)` / `None` mean "ready", any `> 0` blocks the press). |
| `error` | `Option<String>` | `None` | Host-localized error text; wins over `MfaVerifyCardProps::error_code`. |
| `error_code` | `Option<String>` | `None` | The server's rejection code, mapped through `mfa_error_from_code`. |
| `on_verify` | `Option<EventHandler<MfaProof>>` | `None` | The user asks to prove the active step (Vue: the `verify` emit). |
| `on_step_change` | `Option<EventHandler<MfaStep>>` | `None` | The picker moved to another step (Vue: `update:modelValue`). |
| `on_code_change` | `Option<EventHandler<String>>` | `None` | The OTP code changed (Vue: `update:modelValue` on the OtpInput). |
| `on_recovery_change` | `Option<EventHandler<String>>` | `None` | The recovery code changed. |
| `on_resend` | `Option<EventHandler<()>>` | `None` | SMS resend requested (only wired on the `sms` arm). |
| `on_back` | `Option<EventHandler<()>>` | `None` | Abandon the step-up (Vue: the `back` emit). |

<!-- api:end -->

## アクセシビリティ

- ピッカーはスライダーモードのアイコングループです。`role="radiogroup"` で、`aria-label` はカードのタイトルから取ります。各エントリは `role="radio"` のボタンで、`aria-checked`、`data-key`、ローカライズされた `aria-label` を帯びます。グリフは `aria-hidden` の装飾なので、ラベルが名前のすべてです。
- コード行は「Verification code」と名付けられた `role="group"` で、セルはそれぞれ「Digit 1」…「Digit 6」とラベル付けされ、行の下のヒントは `aria-describedby` で結び付けられています。スクリーンリーダーは行、位置、指示をその順に聞きます。
- エラー帯は `role="alert"` なので、拒否された証明はフォーカスを動かさずにアナウンスされます。中のグリフは装飾です。
- `disabled` と処理中状態は証明フィールドと送信に届きます。ピッカーは両形式ともロード中も生きたままで、間違ったファクターを選んだユーザーは依然として切り替えられます。
- `autofocus` はキーボードの経路のために存在します。ステップを差し替えた後、入ってくる本体が（フィールド、またはパスキーのアクションで）キャレットを要求し、`<body>` に残しません。
- パスキーの分岐はテキストフィールドなしでアクションを描画し、そのアクセシブルな名前はグリフではなくローカライズされたファクターのラベルから来ます。

## 関連コンポーネント

- [LoginFlow](./login-flow.md) — このカードがステップアップの本体となっているパネルです。ヘッダーのコピーを導出し、梯子を渡してきます。
