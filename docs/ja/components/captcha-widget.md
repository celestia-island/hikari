---
title: CAPTCHA ウィジェット
icon: shield-question-mark
component:
  layer: layer3
  group: auth-identity
  order: 50
  vue: HkCaptchaWidget
  rust: CaptchaWidget
---

# CaptchaWidget

`HkCaptchaWidget` はプロバイダーに依存しないサイレント CAPTCHA の箱です。`provider` がプロトコル（Cloudflare Turnstile または Google reCAPTCHA）を選び、`siteKey` がサイトキーで、コンポーネントはプロバイダーの CDN スクリプトを遅延読み込みします（URL ごとに 1 回だけ）。チャレンジは自前のホスト要素に描画され、チャレンジが成功すると検証トークンを発行します。

`CaptchaWidget` は同じ箱の Rust ミラーですが、**純粋なレンダラー** です。スクリプトも、iframe も、プロバイダーもありません。チャレンジはホストが用意します。

- フォームを CAPTCHA で制限する必要があるときは常に使い、チェックをフォーム内にインラインで出すのではなく送信時に出すべきなら、モーダルのホスト [CaptchaModal](./captcha-modal.md) を優先してください。
- `siteKey` が空（または `disabled`）のモードは実際のデプロイの形であり、退化したケースではありません。キーがないとウィジェットは「このデプロイでは検証が設定されていません」という破線のプレースホルダーを描画し、何も発行しません。したがってデプロイは CAPTCHA プロバイダーなしで出荷し、あとから有効にできます。
- チェックをプロバイダーの CDN なしで実行しなければならないとき（埋め込みホスト、オフラインのコンソール、DOM のない waku）は Rust の形式を選んでください。

## インポート

```tsx
import { HkCaptchaWidget, type HkCaptchaProvider } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // CaptchaWidget, CaptchaChallenge, CaptchaProvider, CaptchaState
use hikari_components::prelude::*; // CaptchaWidgetProps, rsx!, VNode
```

`CaptchaWidget` は通常の関数 `CaptchaWidget(CaptchaWidgetProps { … })` で、`rsx!` の中では要素形式 `CaptchaWidget { … }` になり、どのプロップも省略できます。Rust の既定の `site_key` は `""` で、これが Vue のプレースホルダーモードです。そのため空の `CaptchaWidget {  }` は、`<HkCaptchaWidget siteKey="" />` とまったく同じく注意書きを描画します。

## プレースホルダーモードと、2 つのプロバイダープロトコル

Vue では `siteKey: ""` **または** `disabled: true` がウィジェットを何もしないプレースホルダーモードにします。`div.s-captcha-widget.s-captcha-widget-placeholder` が盾の警告グリフと「このデプロイでは検証が設定されていません（サイトキーが提供されていません）」という注意書きを持ちます。何も読み込まれず、何も発行されません。

プロバイダーモードでは、コンポーネントは次のことをします。

1. スクリプト URL を解決します。`scriptUrl` が指定されていればそれを使い、そうでなければプロバイダーの公式 CDN URL（`turnstile` → `https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit`、`recaptcha` → `https://www.google.com/recaptcha/api.js?render=explicit`）です。
2. そのための `<script async defer>` を追加し、URL ごとに 1 つの promise をページ上のすべてのインスタンスで共有します。
3. ウィジェットを `div.s-captcha-widget-host` に描画し、プロバイダーのトークンコールバックを `verify` に振り向けます。
4. アンマウント時に、描画したプロバイダーのウィジェットを取り除きます。

未知の `provider` 値（設定の打ち間違い）はスクリプトに触れる前に例外を投げ、そのメッセージが `error` に届きます（「no script URL for captcha provider "…"」）。これは意図的です。`undefined` の URL を代入するとブラウザーが `<origin>/undefined` を取得しようとし、偽の読み込み失敗を報告するからです。

Rust の形式は `provider` を **データとしてだけ** 持ちます。`data-provider` に載るだけで何も選択しません。スクリプトがまったく読み込まれないからです。

```hikari tsx
import { HkCaptchaWidget, type HkCaptchaProvider } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const provider = ref<HkCaptchaProvider>("turnstile");
const token = ref("");
const failure = ref("");
const stack: CSSProperties = { display: "grid", gap: "12px" };

export default () => (
  <div style={stack}>
    <HkCaptchaWidget
      siteKey=""
      provider={provider.value}
      onVerify={(value: string) => { token.value = value; }}
      onError={(message: string) => { failure.value = message; }}
    />
    <HkCaptchaWidget siteKey="1x00000000000000000000AA" disabled provider="turnstile" />
    <span>{token.value ? `token: ${token.value}` : failure.value || "no token yet"}</span>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px",
        CaptchaWidget { site_key: String::new() }
        CaptchaWidget { site_key: "1x00000000000000000000AA".to_string(), disabled: true }
    }
}
```

どちらのカードも同じ破線の注意書きを描画します。最初の Vue インスタンスはサイトキーがないため、2 つ目は無効化されているためで、Rust の 2 つは `disabled: true` がそこでキーを上書きするためです。

## Rust の形式 — ホストが用意するチャレンジ

Vue がプロバイダーの iframe をマウントする場所に、Rust のミラーはホストが用意したチャレンジを描画します。

- `challenges` は `CaptchaChallenge { glyphs, seed, width, height }` のリストです。`attempt` が選ぶ項目（インデックス `attempt % len`）は **自己完結した SVG** として描画されます。淡く色を付けた下地、シード由来のノイズ線 4 本、シード由来の斑点 24 個、そしてシード由来の位置・大きさ・回転を持つ `<text>` がグリフごとに 1 つ。同じシードは常に同じフレームを描くので、ウィジェットはテストのために DOM を必要としません。
- `challenge_content` は、ホストが自前のマークアップをホストボックスに入れたいときに `challenges` より優先されるスロットです。
- `attempt` はプロバイダーのリセットを呼ぶ代わりにチャレンジを **切り替え** ます。値を上げるとインデックスが進みます。送信失敗後に新しいチャレンジを強制するのと同じ意図を、データとして表したものです。
- `state` は制御された視覚状態（`idle` / `loading` / `verified` / `error`）で、ルートの `data-state` として公開されます。`loading` はさらに `p.s-captcha-widget-loading` を描画します。

箱は各辺で 32 から 4096 CSS ピクセルのあいだに制限されるので、間違って入った `0` が何かを潰すことも、巨大な値がレイアウトを壊すこともありません。既定は 200×60 です。

```hikari rust
let current = vec![
    CaptchaChallenge::new("7K2M", 11),
    CaptchaChallenge::new("Q4XR", 12),
];
rsx! {
    div { style: "display:grid;gap:12px",
        CaptchaWidget {
            site_key: "host-issued".to_string(),
            challenges: current.clone(),
            attempt: 0,
            state: CaptchaState::Idle,
        }
        CaptchaWidget {
            site_key: "host-issued".to_string(),
            challenges: current,
            attempt: 1,
            state: CaptchaState::Loading,
        }
    }
}
```

2 つ目のインスタンスはもう一方の回転と読み込み行を示します。その `attempt: 1` が 2 つ目のチャレンジを選びます。

## トークン、リセット、そして両者がホストに委ねるもの

Vue のトークンは使い捨てです。送信に失敗したあと、ホストは `attempt` を上げ、それが描画済みのウィジェット id でプロバイダーの `reset()` を呼びます。ウィジェットが存在しないときに `attempt` を変えても何も起きません。リセットするものが何もないからです。

それでもフォームはプレースホルダーモードで始まります。空の `site_key` はどちらの側でもプレースホルダーの判定だからです。Rust のホストは空でないキーと一緒にだけチャレンジを注入します（任意の安定した文字列でかまいません。ミラーはそれをどこにも送りません）。

Rust の形式にはトークンがまったくありません。`[D]` `verify` と `error` イベントには Rust ではウィジェット内の発信元がありません。ウィジェットの中の何もチャレンジを実行できないからです。それらはホスト自身の送信経路です。実際には Rust のホストが運用者に自前のフィールドで答えを求め、`challenges[attempt % len]` と照合し、結果を `state`（および自前のメッセージング）で返しつつ、再試行のために `attempt` を上げます。`scriptUrl` は Rust のサーフェスにはなく、Rust 側の `disabled` は「プレースホルダーを描画する」という意味だけです。Vue の `disabled` はキーがあるときにプロバイダーの描画も止めます。

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;max-width:22rem",
        CaptchaWidget {
            site_key: "host-issued".to_string(),
            challenges: vec![CaptchaChallenge::new("AB34", 7)],
            state: CaptchaState::Verified,
        }
        CaptchaWidget {
            site_key: "host-issued".to_string(),
            challenges: vec![CaptchaChallenge::new("AB34", 7)],
            state: CaptchaState::Error,
        }
        CaptchaWidget { site_key: String::new(), class: "host-slot".to_string() }
    }
}
```

末尾のインスタンスは、ホストのクラスが修飾子のあとのプレースホルダーの箱そのものに載ることを示しています。

<!-- api:start -->
## API

### Vue

**プロップ**

| 名前 | 型 | デフォルト | 必須 |
| --- | --- | --- | --- |
| `siteKey` | `String` | — | ✓ |
| `provider` | `String as PropType<HkCaptchaProvider>` | `"turnstile"` | — |
| `scriptUrl` | `String` | `undefined` | — |
| `attempt` | `Number` | `0` | — |
| `disabled` | `Boolean` | `false` | — |

**イベント**

| イベント | ペイロード |
| --- | --- |
| `verify` | `string` |
| `error` | `string` |

### Rust

**プロップ** — `CaptchaWidget`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `site_key` | `String` | `""` | Vue: `siteKey` (required there; the Rust default `""` is Vue's no-op placeholder mode). |
| `provider` | `CaptchaProvider` | `CaptchaProvider::Turnstile` | The provider protocol this deployment targets (data only, &#91;D1&#93;). |
| `attempt` | `u32` | `0` | Bump to force a fresh challenge (Vue: the provider `reset`, &#91;D3&#93;). |
| `disabled` | `bool` | `false` | Enter the no-op placeholder mode regardless of the site key. |
| `challenges` | `Vec<CaptchaChallenge>` | `[]` | The host's challenge list; `attempt` selects the current entry (&#91;D2&#93;). |
| `state` | `CaptchaState` | `CaptchaState::Idle` | The controlled visual state (Vue: `loading` + the provider callbacks). |
| `challenge_content` | `Option<Element>` | `None` | A host-painted challenge that wins over `challenges` (&#91;D2&#93;). |
| `class` | `String` | `""` | Host class, appended to the root. |

<!-- api:end -->

## アクセシビリティ

- プレースホルダーの箱は、装飾的なグリフの脇のプレーンテキストです。注意書きが検証がなぜないのかを述べるので、スクリーンリーダーの利用者はフォームが完成しているのかと迷わずに済みます。
- Rust のチャレンジ SVG は `role="img"` で、汎用的なアクセシブルな名前（「Verification challenge」）を持ちます。答えは決して属性に書かれません。描かれたグリフがチャレンジそのものです。そのため支援技術がマークアップから解答を読み取ることはできません。
- 読み込み行はウィジェット内の静的テキストで、ライブ領域ではありません。スクリプトの読み込みが遅いとき、ホストが自前の状態を描画しない限り何もアナウンスされません。
- プロバイダーのウィジェットは自前の iframe の中で描画されるので、その内部のキーボード経路とアクセシブルな名前はプロバイダーのものです。ライブラリはその中にフォーカスを閉じ込めることも、ラベルを付けることもありません。
- Rust のウィジェットは自前のフォーカス可能な要素を追加しません。答えの入力欄はホストのものであり、送信コントロールもそのフォーカス順も同じです。
- `state` は `data-state`（視覚的な調子）を動かすだけで、ARIA の状態は追加しません。「検証済み」「失敗」をアナウンスする必要があるホストは、自前のライブ領域で行ってください。

## 関連コンポーネント

- [CaptchaModal](./captcha-modal.md) — このウィジェットのモーダルホストで、送信時に開きます。
- [AuthSubmitButton](./auth-submit-button.md) — 認証チャレンジのライフサイクルの一部として CAPTCHA トークンを取得する送信コントロール。
