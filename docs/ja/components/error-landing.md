---
title: エラー着地点
icon: octagon-x
component:
  layer: layer3
  group: status-feedback
  order: 90
  vue: HkErrorLanding
  rust: ErrorLanding
---

# ErrorLanding

`HkErrorLanding` はファミリーで唯一のエラーカードです。トーンのアイコン、チップとしての wire エラーコードおよび／または HTTP ステータス、見出し、説明、常に開いている生の詳細ペイン、アクション行を描きます。形はビューポート全体のページ（`variant="page"`、既定）か、捕捉した領域を満たす流れの中のカード（`variant="inline"`）のどちらかです。

- 単体のエラーページやルートレベルの乗っ取りには `page` を、カードがペインの内側に住むときは `inline` を使ってください（組み込みの利用者は [ErrorBoundary](./error-boundary.md) です）。
- カードは表示専用でルートに依存しません。ルーターには決して触れないので、SPA のオーバーレイ、モーダル、サーバー描画のエラーページのどれもマウントできます。
- ホストが翻訳するものはすべて翻訳済みの形で届き（`title`、`description`）、組み込みのアクションも文言はホストから来ます。コンポーネントが翻訳するのは自前のラベルだけです。

`ErrorLanding` は Rust のミラーで、クレートの `theme` モジュールにあります。

## インポート

```tsx
import { HkErrorLanding, type HErrorTone, type HErrorLandingVariant } from "@celestia-island/hikari";
```

```rust
// The mirror lives in the crate's `theme` module, not at its root.
use hikari_components::theme::{ErrorLanding, ErrorLandingProps, ErrorLandingTone, ErrorLandingVariant};
```

Rust のインポートは名指しする必要があります。クレートルートの `pub use theme::{ … }` はテーマの API を並べていてこのカードは含まないので、`use hikari_components::*` だけでは `ErrorLanding` が解決されず、`rsx! { theme::ErrorLanding { … } }` も解析できません（`rsx!` のコンポーネントブロックは識別子をとり、パスはとりません）。どちらもゲートに対して確認済みです。兄弟と同じくミラーはプロップ構造体を取るので、フェンスは `{ErrorLanding(ErrorLandingProps { … })}` として描画します。

## page と inline、そして常設の詳細フレーム

`variant` は `"page"`（ビューポート全体の背景。単体のエラーページとオーバーレイ向け）または `"inline"`（背景なし。カードはビューポートではなくホスト領域の高さを満たすので、同じカードが捕捉したペインの中で中央に収まります）です。

`fill` は `inline` でだけ意味を持ち、コンポーネントがそれを強制します。`is-fill` クラスが付くのは `fill` が真 **かつ** バリアントが inline のときで、Vue の複合判定をミラーしています。fill はカードを高さの確定した flex ペインの縮む領域として置き直します。残りの空間へ伸び、詳細フレームを下限まで圧縮するので、ペインより高いカードがページをスクロールに押し込むことはありません。ホストはカードを高さの確定した flex の子としてレイアウトすることで、この取り決めの自分の側を守る必要があります。

詳細ペインは内容に合わせて伸び縮みしません。**固定された常設のフレーム**（9rem と約 20vh の大きいほう）で、JSON ノードを畳んだり開いたりしてもその中に描画されるものが変わるだけです。長いスタックはカードを伸ばさずフレームの中でスクロールします。これは意図的な差し戻しです。内容に合わせるフレームでは、モバイルで折りたたみ状態のたびにエラーカード全体が飛び跳ねていました。

```hikari tsx
import { HkErrorLanding } from "@celestia-island/hikari";

export default () => (
  <div style={{ height: "420px", overflow: "hidden", border: "1px solid #ccc", borderRadius: "8px" }}>
    <HkErrorLanding
      variant="inline"
      title="This page could not be loaded"
      description="The route answered with a malformed payload. Nothing was changed on your side."
      code="invalid_payload"
      status={422}
      copyText={"invalid_payload\n\nThe route answered with a malformed payload."}
    />
  </div>
);
```

```hikari rust
use hikari_components::theme::{ErrorLanding, ErrorLandingProps, ErrorLandingVariant};
rsx! {
    div { style: "height:420px;overflow:hidden;border:1px solid #ccc;border-radius:8px",
        {ErrorLanding(ErrorLandingProps {
            variant: ErrorLandingVariant::Inline,
            title: "This page could not be loaded".to_string(),
            description: "The route answered with a malformed payload. Nothing was changed on your side.".to_string(),
            code: "invalid_payload".to_string(),
            status: Some(422),
            copy_text: "invalid_payload\n\nThe route answered with a malformed payload.".to_string(),
            ..Default::default()
        })}
    }
}
```

`page` バリアントがここで枠に囲まれているのは意図的です。ビューポート全体を所有するので、ドキュメントのステージで枠のないインスタンスはページ全体を塗りつぶしてしまいます。

## トーン、チップ、コピーアクション

`tone` は `"error"`（既定）、`"warning"`、`"info"` のいずれかです。アイコン（error と warning は `TriangleAlert`、info は `Info`）、ルートクラス `is-{tone}`、そして見落としやすい部分である **コードチップのバッジバリアント** を決めるので、チップ、アイコン、カードの洗い出しは常に同じ深刻度を語ります。

`code` は着地点自身の `__code` クラスを持つモノスペースの `sm` バッジとして描画され、`status` は `HTTP {status}` と読むモノスペースの控えめなバッジとして描画されます。どちらも欠けていてよく、両方欠けているときはメタ行がまったくありません。空の `code` 文字列は欠けている扱いです。チップは省かれ、空で描画されることはありません。

組み込みのコピーアクションはデザインの標準どおりです。`copyText`（ホストがクリップボードに載せたいエラー情報の全体）を渡すと、カードは「Copy error details」ボタンを **最初の** アクションとして、`actions` スロットが描画するものの左に置きます。空の `copyText` はこれを無効にします。Vue は共有のクリップボード＋トーストの経路を実行し、ボタンのテキストが「Copied」に変わることは決してありません。フィードバックはトーストだけです。`copyLabel` が文言を上書きします。

`[D]` Rust のミラーにはクリップボードがありません。ボタンは `on_copy` を発火し、書き込みとフィードバックの所有はホストで、ラベルとグリフは一定のままです。ミラーすべきコピー済みの状態がないからです。

```hikari tsx
import { HkErrorLanding } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stack: CSSProperties = { display: "grid", gap: "16px" };

export default () => (
  <div style={stack}>
    <div style={{ height: "260px", overflow: "hidden" }}>
      <HkErrorLanding variant="inline" tone="info" title="Signed out" description="Your session ended in another tab." code="session_ended" />
    </div>
    <div style={{ height: "260px", overflow: "hidden" }}>
      <HkErrorLanding variant="inline" tone="warning" title="Quota almost spent" description="This workspace has used 92% of its monthly quota." status={429} copyText="HTTP 429 quota" />
    </div>
  </div>
);
```

```hikari rust
use hikari_components::theme::{ErrorLanding, ErrorLandingProps, ErrorLandingTone, ErrorLandingVariant};
rsx! {
    div { style: "display:grid;gap:16px",
        div { style: "height:260px;overflow:hidden",
            {ErrorLanding(ErrorLandingProps {
                variant: ErrorLandingVariant::Inline,
                tone: ErrorLandingTone::Info,
                title: "Signed out".to_string(),
                description: "Your session ended in another tab.".to_string(),
                code: "session_ended".to_string(),
                ..Default::default()
            })}
        }
        div { style: "height:260px;overflow:hidden",
            {ErrorLanding(ErrorLandingProps {
                variant: ErrorLandingVariant::Inline,
                tone: ErrorLandingTone::Warning,
                title: "Quota almost spent".to_string(),
                description: "This workspace has used 92% of its monthly quota.".to_string(),
                status: Some(429),
                copy_text: "HTTP 429 quota".to_string(),
                ..Default::default()
            })}
        }
    }
}
```

## 詳細、アクション、ラベルの契約

デフォルトスロットが生の詳細ペインそのものです。ホストが提供すると、カードはスロットの内容の上に「Raw error details」のラベルを付けた常設のフレームを描画します。スロットがなければ詳細のブロックはまったくありません。ホストは通常そこに [JsonTree](./json-tree.md) を描画します。

`actions` スロットは組み込みのコピーボタンのあとに、`aria-live="polite"` の行の中で描画されます。行はスロットが存在するか `copyText` が空でないときに現れるので、コピーだけのカードにも行が付きます。`brand` スロットはカードの最上部、アイコンの上に描画され、自前のラッパーを持ちません。

3 つのラベルはコンポーネント自身のもので、バンドルから翻訳されます。既定の見出し（`title` が空のときは「Something went wrong」。truthiness の判定なので `title: ""` はフォールバックします）、詳細のラベル、コピーボタンのラベルです。それ以外は `description` を含めてすべて書かれたとおりです。

`[D]` スタイルを当てる前に知っておくべきミラーの違いが 2 つあります。同梱のアイコンセットには lucide の `Braces` も `Copy` もないので、詳細のラベルは `MdiIcon::Code` を、コピーボタンは `MdiIcon::ContentCopy` を身にまといます。また Vue のカードが詳細ペインに両軸で付けるオーバーレイスクロールバーには Rust の対応物がなく、ペインはやはりスクロールします（シートの `overflow: auto`）が、描かれたつまみだけがありません。

```hikari tsx
import { HkErrorLanding, HkButton, HkJsonTree } from "@celestia-island/hikari";

export default () => (
  <div style={{ height: "420px", overflow: "hidden" }}>
    <HkErrorLanding
      variant="inline"
      title="The export failed"
      description="Two of nine pages could not be rendered."
      code="partial_export"
      copyText={"partial_export\n\nTwo of nine pages could not be rendered.\n\npage 3: timeout\npage 7: malformed table"}
      v-slots={{
        default: () => (
          <HkJsonTree
            ariaLabel="export error details"
            value={{ code: "partial_export", pages: [3, 7] }}
          />
        ),
        actions: () => <HkButton size="sm" variant="secondary">Retry export</HkButton>,
      }}
    />
  </div>
);
```

```hikari rust
use hikari_components::theme::{ErrorLanding, ErrorLandingProps, ErrorLandingVariant};
rsx! {
    div { style: "height:420px;overflow:hidden",
        {ErrorLanding(ErrorLandingProps {
            variant: ErrorLandingVariant::Inline,
            title: "The export failed".to_string(),
            description: "Two of nine pages could not be rendered.".to_string(),
            code: "partial_export".to_string(),
            copy_text: "partial_export\n\nTwo of nine pages could not be rendered.".to_string(),
            children: Some(rsx! {
                JsonTree {
                    aria_label: Some("export error details".to_string()),
                }
            }),
            actions: Some(rsx! {
                Button { size: ButtonSize::Sm, variant: ButtonVariant::Secondary, "Retry export" }
            }),
            ..Default::default()
        })}
    }
}
```

<!-- api:start -->
## API

### Vue

**プロップ**

| 名前 | 型 | デフォルト | 必須 |
| --- | --- | --- | --- |
| `title` | `String` | `""` | — |
| `description` | `String` | `""` | — |
| `code` | `String` | `""` | — |
| `status` | `Number` | `undefined` | — |
| `copyText` | `String` | `""` | — |
| `copyLabel` | `String` | `""` | — |
| `tone` | `String as PropType<HErrorTone>` | `"error"` | — |
| `variant` | `String as PropType<HErrorLandingVariant>` | `"page"` | — |
| `fill` | `Boolean` | `false` | — |

### Rust

**プロップ** — `ErrorLanding`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `title` | `String` | `""` | Pre-translated headline; empty falls back to the bundle default. |
| `description` | `String` | `""` | Pre-translated secondary text; newlines render as line breaks (the sheet's `white-space: pre-line`). |
| `code` | `String` | `""` | Wire error code chip (e.g. `unknown_provider`); empty omits the chip. |
| `status` | `Option<i32>` | `None` | HTTP status chip (e.g. 400); `None` omits the chip. |
| `copy_text` | `String` | `""` | Full error info the built-in copy action hands to the host (empty disables the action). |
| `copy_label` | `String` | `""` | Wording override for the built-in copy button; empty uses the bundle. |
| `tone` | `ErrorLandingTone` | `ErrorLandingTone::Error` | Visual severity (Vue default `error`). |
| `variant` | `ErrorLandingVariant` | `ErrorLandingVariant::Page` | Layout variant (Vue default `page`). |
| `fill` | `bool` | `false` | Fill seating — grow into a definite-height flex pane and let the details frame compress (inline variant only, like Vue). |
| `brand` | `Option<Element>` | `None` | Brand slot content, rendered at the card's top edge. |
| `children` | `Option<Element>` | `None` | The raw-details slot (Vue: the default slot — hosts render a JSON tree there). |
| `actions` | `Option<Element>` | `None` | Host action buttons, seated AFTER the built-in copy action. |
| `on_copy` | `Option<EventHandler<()>>` | `None` | The built-in copy verb — the host performs the actual clipboard write AND owns all copy feedback (see the header deltas). |

<!-- api:end -->

## アクセシビリティ

- 見出しは `h1` です。`inline` 版は、すでに `h1` を持つページの内側に入れ子になることが多い形で、そこでは 2 つ目のトップレベル見出しを追加します。カードがペインの中にあるときはアウトラインを確認してください。
- トーンのアイコンは `aria-hidden="true"` を帯びた `div` の中にあるので、深刻度はラベルではなく `is-{tone}` クラスとチップの色で伝えられます。スクリーンリーダーの利用者はコードのテキストを聞き、「エラー」とは聞きません。
- コードとステータスのチップはバッジ、つまりテキストです。モノスペースの `data-mono` 属性は見た目です。`aria-live` は付いていないので、マウント済みのカードでのステータスの変化は読み上げられません。
- アクション行は `aria-live="polite"` です。これが、コピーの確認や新しく加わったアクションが読み上げられる理由です。コピーボタン自身のラベルは決して変わらないので、アナウンスがあるとすればそれはホストのトーストです。
- 改行を含む `description` はシートが `white-space: pre-line` で描画するので、複数行の診断は画面上で改行を保ちます。支援技術はなおそれを 1 つのテキストブロックとして読みます。
- 詳細ペインは固定高さのスクロール領域で、`tabindex` がありません。キーボード利用者は内容自身のフォーカス可能な要素を通してしか中身に到達できず、マウスを使わない利用者はそうした要素のないスタックをスクロールできません。上のラベルは `aria-hidden` なので、ペイン自体には読み上げられる名前がありません。
- Vue はファミリーのオーバーレイスクロールバーを両軸でペインに付けます。Rust のカードはスクロールしても描かれたつまみがありません。ペインのキーボードとスクリーンリーダーの挙動は同じで、見える手がかりだけが欠けています。

## 関連コンポーネント

- [ErrorBoundary](./error-boundary.md) — このカードをインライン版で描画する、インラインのクラッシュガード。
- [ErrorReportingOverlay](./error-reporting-overlay.md) — このカードの上に組まれた、ビューポート全体の乗っ取り。
- [JsonTree](./json-tree.md) — 生の詳細ペインのいつもの中身。
- [Badge](./badge.md) — コードとステータスが描画されるチップ。
