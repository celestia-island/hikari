---
title: Cookie 同意
icon: cookie
component:
  layer: layer3
  group: onboarding-system
  order: 70
  vue: HkCookieConsent
  rust: CookieConsent
---

# CookieConsent

`HkCookieConsent` は最小限の GDPR の Cookie 通知です。承諾の動詞を伴う小さなテキスト 1 行を、訪問者が承諾するまで 1 回だけ表示し、承諾後は acknowledgment の印として小さな Cookie グリフだけが残ります。バナーはこれで全部です。設定ダイアログも、カテゴリの一覧も、ポリシーのエディターもありません。

`CookieConsent` はその通知の Rust ミラーですが、**制御型** です。Vue では `localStorage` を読みタイムゾーンを推測しますが、Rust の形式は `visible` / `accepted` をプロップとして受け取り、すべての選択をコールバックで報告します。

- デプロイに同意の 1 行だけが必要なときに使います。実際の同意管理サーフェス（カテゴリ、トグル、保存されるポリシー文書）はホスト自身のダイアログであり、Rust の形式はそのために `customize` の動詞まで用意しています。
- この通知はトーストでもダイアログでもページレイアウトのバナー領域でもありません。インラインの `span` で、どこに置くかはホストが決めます。
- Vue 側では通知の可視性が実際に時刻に依存します（マウント時に、ストレージとタイムゾーンから決まります）。ページのフッターに組み込む前に下の「Europe ゲート」を読んでください。

## インポート

```tsx
import { HkCookieConsent } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // CookieConsent
use hikari_components::prelude::*; // CookieConsentProps, rsx!, VNode
```

`HkCookieConsent` は **プロップをまったく持ちません**。自身の状態から描画します。Rust の形式は同じ状態をプロップとして（`visible`、`accepted`、`text` と 3 つのラベルの上書き）、加えて 3 つのコールバック（`on_accept`、`on_reject`、`on_customize`）を取ります。

## Europe ゲートとストレージキー

Vue はマウント時にすべてを決めます。

1. `localStorage["hikari-cookies-accepted"]` を読み、文字列がちょうど `"1"` なら承諾済みとして扱います。
2. 承諾済みでなければ `Intl.DateTimeFormat().resolvedOptions().timeZone` を読み、ゾーン名が `"Europe/"` で始まるときだけ通知を表示します。
3. 承諾時には同じキーに `"1"` を書き戻し、ローカルの承諾フラグを立てて通知を隠します。

`Europe/*` の外では何も描画されず、何も書かれません。キーは hikari 自身の名前空間（`hikari-cookies-accepted`）です。上流の plana-legacy 由来の実装は `plana-cookies-accepted` を使っていたので、レガシー層から移行したホストは一度だけ未承諾から始まります。

`[D]` Rust の形式はこれを一切しません。`visible` と `accepted` はプロップとして届き、ストレージ、Europe の判定、ポリシーの決定はホストが所有します。それによりこの通知はブラウザーなしで描画できます。描画のゲートには内面化する価値のある順序規則が 1 つあり、**承諾済みが可視より優先** します。承諾後に `visible: true` のままにしておくホストも、マーカーに畳まれます。

```hikari tsx
import { HkCookieConsent } from "@celestia-island/hikari";

export default () => (
  <div style={{ display: "grid", gap: "8px" }}>
    <HkCookieConsent />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:8px",
        CookieConsent { visible: true }
        CookieConsent {
            visible: false,
            accepted: true,
        }
    }
}
```

TSX のカードはゲートについて正直です。タイムゾーンが `Europe/*` ゾーンでなく、ストレージキーも未設定のマシンでは、マウントしたコンポーネントは何も描画しません。Rust のカードは常に描画します（通知、続いて acknowledgment グリフ）。両方の状態が渡されているからです。

## 3 つの描画モード

このコンポーネントの出力はちょうど 3 つで、2 つのフラグから選ばれます。

| モード | フラグ | 出力 |
| --- | --- | --- |
| 非表示 | `visible: false`、`accepted: false` | 何もなし |
| 通知 | `visible: true`、`accepted: false` | テキストと動詞を伴う `span.s-cookie-consent` |
| 承諾済み | `accepted: true` | Cookie グリフだけ。12px、控えめ |

Vue の通知モードは、テキストの子 1 つとボタン 1 つです。バンドルの文言「This site uses cookies」と、「OK」と表示する承諾ボタンです。どちらも 1 つの `<span>` の中にあるので、通知はフッターの 1 行やステータスバーに収まり、流れを壊しません。位置指定のバナーではありません。

承諾済みのマーカーは `svg.s-cookie-consent-icon` で、成功色の `opacity: 0.5`、`cursor: default` で描かれます。承諾を示すだけで、クリックしても何もしません。

```hikari tsx
import { HkCookieConsent } from "@celestia-island/hikari";

export default () => (
  <div style={{ display: "grid", gap: "12px" }}>
    <p>Footer line above the notice:</p>
    <HkCookieConsent />
    <p>Footer line below the notice.</p>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px",
        p { "Footer line above the notice:" }
        CookieConsent { visible: true, text: Some("This site uses cookies".to_string()) }
        p { "Footer line below the notice." }
    }
}
```

## 承諾、拒否、カスタマイズ

Vue が備える動詞は **1 つ**、承諾だけです。Rust の形式は 3 つ備えます。拒否の経路のない同意バナーはもはや同意バナーとは言えないからです。

- `accept` は常に描画されます。
- `reject` は常に描画されます。
- `customize` は `on_customize` が配線されているとき **だけ** 描画されます。配線のないボタンは死んでしまうからです。

3 つとも同じクラス `.s-cookie-consent-ok` を身にまとい（シートはテキストアクションの声をちょうど 1 種類定義しています。透明な背景、プライマリのインク、セミボールド）、`data-action` トークン（`accept` / `reject` / `customize`）で区別されます。追加の動詞のために新しいクラスを作ることはありません。スタイルのない拒否ボタンは見えないコントロールになってしまうからです。描画順は reject、accept、そして customize です。

すべてのラベルと通知テキストはクレートのバンドルを既定とし、プロップごとに上書きできます。*設定* のフローが欲しい Rust のホストは `on_customize` を配線して自前のダイアログを開き、ミラーは状態を持たないので、結果は自分で `accepted` / `visible` に書きます。

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;max-width:32rem",
        CookieConsent {
            visible: true,
            accept_label: Some("Accept all".to_string()),
            reject_label: Some("Reject all".to_string()),
        }
        CookieConsent {
            visible: true,
            customize_label: Some("Preferences".to_string()),
            on_customize: Some(event_handler(move |()| {})),
        }
        CookieConsent {
            visible: true,
            accepted: true,
        }
    }
}
```

最初の 2 つの通知は customize の動詞だけが違います。3 つ目のカードは承諾済みモードの同じカードで、クラッシュして戻ってきた経路がまさにこれです（承諾済みが古い `visible: true` に勝ちます）。

<!-- api:start -->
## API

### Vue

### Rust

**プロップ** — `CookieConsent`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `visible` | `bool` | `false` | The notice is on stage (Vue: the local `show` ref, promoted to a prop). |
| `accepted` | `bool` | `false` | The visitor already chose (Vue: the local `accepted` ref; the host persists it). |
| `text` | `Option<String>` | `None` | Notice copy override; unset keeps the bundle's text. |
| `accept_label` | `Option<String>` | `None` | Accept verb label override (Vue's default is "OK"). |
| `reject_label` | `Option<String>` | `None` | Reject verb label override (wave addition, see the header). |
| `customize_label` | `Option<String>` | `None` | Customize verb label override (rendered only when `on_customize` is wired). |
| `on_accept` | `Option<EventHandler<()>>` | `None` | The visitor consented. |
| `on_reject` | `Option<EventHandler<()>>` | `None` | The visitor refused the optional categories. |
| `on_customize` | `Option<EventHandler<()>>` | `None` | The visitor asked for the preferences surface (host-side dialog). |

<!-- api:end -->

## アクセシビリティ

- 通知モードはテキストのあとに本物の `<button type="button">` 要素が続きます。動詞は読み上げ順でキーボードから到達でき、可視のラベルがそのままアクセシブルな名前になります。Rust のボタンは `type="button"` を明示するので、`<form>` の中にマウントされた通知が事故で送信ボタンになることはありません。
- **ライブ領域もバナーのロールもありません。** 通知はホストがマウントしたときに現れ、スクリーンリーダーはそこへ移動してはじめて到達します。アナウンスが必要なホストは、自前の polite なライブ領域の中にマウントしてください。
- 承諾済みのマーカーは `aria-hidden="true"` の SVG グリフなので、承諾するとスクリーンリーダーの利用者は通知を完全に失います。「Cookie 承諾済み」というテキストはどこにもありません。
- 通知の色は `--text-2xs`（0.625rem）での `rgb(var(--color-muted))` です。文字スケールで最小の段階、控えめなインクです。法的な脚注であり、訪問者に一瞥で読ませるものではありません。
- 承諾ボタンのフォーカスリングは明示されています（`outline: 2px solid`、2px のオフセット）。reject と customize の動詞はクラスを共有するのでリングも共有します。
- フォーカスを閉じ込めるものもモーダルも作らないので、通知がページを遮ることはありません。訪問者はそれを無視して作業を続けられます。

## 関連コンポーネント

- [AuthScreen](./auth-screen.md) — 認証ページのシェル。そのフッターはデプロイのコンプライアンス行を同じように載せます。
- [Alert](./alert.md) — インラインのメッセージコンポーネント。通知にアイコンとトーンが要るときに使います。
