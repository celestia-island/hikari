---
title: 認証カード
icon: id-card-lanyard
component:
  layer: layer3
  group: auth-identity
  order: 10
  vue: HkAuthCard
  rust: AuthCard
---

# AuthCard

`HkAuthCard` は Celestia のあらゆるサインイン画面が描かれるシェルです。中央寄せのヘッダー（任意のロゴ、タイトル、任意のサブタイトル）の下に縦並びのフォーム本文、そしてフォームの下に並ぶ行（ログイン状態を保持する、プロトコルへの同意、「アカウントを作成」リンクなど）のための任意のフッター帯を置きます。カードの枠と滑らかな高さトランジションを持ちますが、フィールドは決して持ちません。

`AuthCard` はそのシェルの Rust ミラーで、`hikari_components::auth` にあります（`theme::` のミラーとは違い、クレートルートから到達できます）。

- 画面が *フォームそのもの* であるとき（ログイン、登録、初回セットアップ）に使います。フォームのない画面（中継のスプラッシュ、コールバックの交換、端末での成功ページ）は [AuthHandoff](./auth-handoff.md) で、[AuthScreen](./auth-screen.md) の中で同じ `.s-auth-card` の文法を描きます。
- カードは枠であってフォームの仕組みではありません。フィールド、検証バナー、送信ボタンはホストのマークアップであり、カードのスロット配置（ヘッダー／本文／フッター。下記）が契約のすべてです。
- カードは **自前のスタイルシートを持ちません**。その幾何は `packages/vue/src/styles/admin-tokens.scss` にある `s-*` の認証ボキャブラリーです。Rust の形式を描画するホストは、カードが描画されるために `vue-admin-tokens` のクロームレイヤーを読み込む必要があります。

## インポート

```tsx
import { HkAuthCard } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // AuthCard
use hikari_components::prelude::*; // AuthCardProps, rsx!, VNode
```

Rust の形式は通常の関数 `AuthCard(AuthCardProps { … })` で、`rsx!` の中では要素形式 `AuthCard { … }` になります。4 つのスロットは 1 対 1 で対応します。Vue の `logo` スロットは `logo`、デフォルトスロットは `children`（既定値があるので素の `Element` です。`Some(…)` ではなく `children: rsx! { … }` と書きます）、そして `footer` は `footer` で、`Option<Element>` なのでこちらは `Some(rsx! { … })` を取ります。

## 枠と、各スロットが受け取るもの

ルートは `div.s-auth-card` を包む `div.s-auth-card-height` です。ラッパーは次の節で述べる高さの契約のためだけに存在し、それ以外の役割はありません。カードの中では行は固定です。`div.s-auth-header`（ロゴ、`h1.s-auth-title`、サブタイトルが空でないときだけ `p.s-auth-subtitle`）、本文用の `div.s-auth-form`、フッタースロットが渡されたときは `div.s-auth-footer` です。

`footer` は最も広い行に合わせてサイズを決め、カード内で中央寄せする flex の **列** です。スロットの子はそれぞれ自分の行になり、行は 1 つの左端を共有します。1 行として読ませたい行は単一の子要素でなければなりません。トップレベルの子が 2 つあっても同じ行を共有することはありません。廃止されたフォームとフッターのあいだの `methods` ブロックはなくなりました（方式の選択肢はフローのセグメントグループにあり、フォームの下に積む行にあるのではありません）。

幅の上限はカスタムプロパティ 1 つ、`--hk-auth-card-max-width`（フォールバック `28rem`）です。任意の祖先要素に設定すれば、すべての認証サーフェスの上限をまとめて掛けられます。

```hikari tsx
import { HkAuthCard, HkButton, HkCheckbox, HkInput } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const field: CSSProperties = { display: "grid", gap: "12px" };
const row: CSSProperties = { display: "flex", gap: "8px", alignItems: "center" };

export default () => (
  <HkAuthCard
    title="Sign in"
    subtitle="Continue to your workspace"
    v-slots={{
      logo: () => <span style={{ fontWeight: "700" }}>Celestia</span>,
      default: () => (
        <div style={field}>
          <HkInput label="Email" type="email" placeholder="you@example.com" />
          <HkButton variant="primary" block>Continue</HkButton>
        </div>
      ),
      footer: () => [
        <span style={row}>
          <HkCheckbox modelValue={false} label="Remember me" />
        </span>,
        <a href="#reset">Forgot your password?</a>,
      ],
    }}
  />
);
```

```hikari rust
rsx! {
    AuthCard {
        title: "Sign in".to_string(),
        subtitle: Some("Continue to your workspace".to_string()),
        logo: Some(rsx! { span { style: "font-weight:700", "Celestia" } }),
        children: rsx! {
            div { style: "display:grid;gap:12px",
                Input {
                    label: Some("Email".to_string()),
                    input_type: Some("email".to_string()),
                    placeholder: Some("you@example.com".to_string()),
                }
                Button { variant: ButtonVariant::Primary, block: true, "Continue" }
            }
        },
        footer: Some(rsx! {
            span { style: "display:flex;gap:8px;align-items:center",
                Checkbox { checked: false, label: Some("Remember me".to_string()) }
            }
            a { href: "#reset", "Forgot your password?" }
        }),
    }
}
```

## 滑らかな高さの契約

カードの内容は消費側が駆動します。チャネルのタブが本文を差し替え、検証バナーが現れ、ロケールの切り替えがラベルの折り返しを変えます。そのままだと高さは 2 つのレイアウトのあいだで飛びます。ラッパーは明示的な `height` を持ち、カードの自然な高さに向かってアニメーションします。

- **マウント**: アニメーション状態が不可能なあいだにラッパーは `offsetHeight` から高さを初期化するので、最初の描画がアニメーションすることはありません。
- カード（ラッパーではない）に付けた `ResizeObserver` が内容由来の変化で発火します。1px 未満の変化は無視されるので、丸めのノイズがサイクルを始めることはありません。
- 実際の変化は `s-auth-card--measuring` を付け（`overflow: hidden` が適用される唯一の場所です）、そのうえで高さを書き換え、CSS トランジションがラッパーをアニメーションさせます。
- クリップはラッパー自身の `transitionend`（`propertyName === "height"`）で解除され、それが来なかった場合は 450 ms のバックストップタイマーでも解除されます。アニメーションのあいだでなければカードはクリップを持たないので、静止時の影、フォーカスリング、ポップオーバーが切り取られることはありません。
- `prefers-reduced-motion: reduce` はトランジションを無効にするので、オブザーバーは計測ウィンドウを **開かずに** 高さを直接書きます（バックストップ用に保持したクリップでは、隠すためのアニメーションもないまま影が切り取られてしまいます）。

`smoothHeight: false` は完全にオプトアウトします。ラッパーは依然として描画されます（DOM の形は安定したままです）が、高さのスタイルもオブザーバーもリスナーも設定されません。このプロップは **マウント時に 1 回だけ** 読まれ、実行時の切り替えは無視されるので、新しい値を適用したいときは `:key` を変えて再マウントしてください。`ResizeObserver` がない場合も、コンポーネントは同じように退化します。

`[D]` Rust の `AuthCard` は `smooth_height` を受け取りますがそれは **効きません**。ミラーには要素ごとの参照とオブザーバーの組がなく、高さも初期化されず、高さの変化は瞬間的に切り替わります。`.s-auth-card-height` ラッパーは依然として描画されるので、`.s-auth-card` を直接の子として名指すホストのセレクターは動き続け、シートのトランジションとモーション低減のオプトアウトも、それがなくても無害なままです。

```hikari tsx
import { HkAuthCard } from "@celestia-island/hikari";

export default () => (
  <div style={{ display: "grid", gap: "16px" }}>
    <HkAuthCard title="Animated" subtitle="The wrapper tracks the natural height">
      <p>Short body.</p>
    </HkAuthCard>
    <HkAuthCard smoothHeight={false} title="Static" subtitle="Height changes snap">
      <p>Short body.</p>
    </HkAuthCard>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px",
        AuthCard {
            title: "Animated".to_string(),
            subtitle: Some("The wrapper tracks the natural height".to_string()),
            children: rsx! { p { "Short body." } },
        }
        AuthCard {
            title: "Static".to_string(),
            subtitle: Some("Height changes snap".to_string()),
            smooth_height: false,
            children: rsx! { p { "Short body." } },
        }
    }
}
```

## 幅の上限 — 1 つのプロパティ、3 つのプリセット

Vue は上限をカスタムプロパティとして **だけ** 公開します。Rust の形式は `max_width` を追加し、`sm`（22rem）、`md`（標準の `28rem`）、`lg`（36rem）、あるいはそのまま素通しされる任意の CSS `max-width` 値を受け取ります。ミラーはプリセットを解決し、まったく同じ `--hk-auth-card-max-width` をラッパーへインラインで公開するので、ラッパーとカードは構造上ひとつの数値にとどまります。空または空白だけの `max_width` は未設定と同じ扱いです。`style` 属性はまったく出力されず、シートの `28rem` フォールバックが支配します。Vue でプロパティに何も設定しないのと同じ形です。

`class` はラッパーに追加される明示的な Rust プロップです（Vue では `attrs.class` が同じ場所に流れ込みます）。廃止された生の `style` の素通しは `max_width` に置き換えられました。

```hikari tsx
import { HkAuthCard } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const three: CSSProperties = { display: "grid", gap: "16px", gridTemplateColumns: "repeat(3, minmax(0, 1fr))" };

export default () => (
  <div style={three}>
    <HkAuthCard title="Default" subtitle="28rem">
      <p>Body.</p>
    </HkAuthCard>
    <HkAuthCard title="Capped" subtitle="The sheet's own cap">
      <p>Body.</p>
    </HkAuthCard>
    <HkAuthCard title="Footer" subtitle="Rows share one left edge" v-slots={{ footer: () => <span>Terms</span> }}>
      <p>Body.</p>
    </HkAuthCard>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;grid-template-columns:repeat(3,minmax(0,1fr))",
        AuthCard {
            title: "Default".to_string(),
            subtitle: Some("28rem".to_string()),
            children: rsx! { p { "Body." } },
        }
        AuthCard {
            title: "Capped".to_string(),
            subtitle: Some("18rem via the property".to_string()),
            max_width: Some("18rem".to_string()),
            children: rsx! { p { "Body." } },
        }
        AuthCard {
            title: "Footer".to_string(),
            subtitle: Some("Rows share one left edge".to_string()),
            children: rsx! { p { "Body." } },
            footer: Some(rsx! { span { "Terms" } }),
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
| `title` | `String` | — | ✓ |
| `subtitle` | `String` | `""` | — |
| `smoothHeight` | `Boolean` | `true` | — |

### Rust

**プロップ** — `AuthCard`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `title` | `String` | `""` | Header title (Vue: `title`, required). |
| `subtitle` | `Option<String>` | `None` | Header subtitle; empty/absent renders no line. |
| `logo` | `Option<Element>` | `None` | Header logo slot (Vue: the `logo` slot), rendered before the title inside `.s-auth-header`. |
| `children` | `Element` | `(empty)` | Card body — Vue's default slot, rendered inside `.s-auth-form`. |
| `footer` | `Option<Element>` | `None` | The `footer` slot: one centered row per child under the card body. |
| `smooth_height` | `bool` | `true` | Vue: `smoothHeight` (default true). |
| `max_width` | `Option<String>` | `None` | Card cap: a preset name (`sm` / `md` / `lg`) or any CSS `max-width` value; unset keeps the sheet's own `28rem` fallback. |
| `class` | `String` | `""` | Host class, appended to the `.s-auth-card-height` wrapper (Vue falls `attrs.class` through to the root element). |

<!-- api:end -->

## アクセシビリティ

- ヘッダーはカードの見出しです。`title` は `h1` になるので、認証カードが 1 つのページはちょうど 1 つのトップレベル見出しを持ちます。すでに `h1` を持つ画面（自前のページタイトルを持つシェル）では 2 つ目になってしまいます。カードには見出しレベルの調整手段がありません。
- `subtitle` は `<p>` であって見出しではなく、空のときは完全に省かれるので、空文字列がアクセシビリティツリーに空の段落を残すことはありません。
- カードは自前のランドマークも ARIA ロールも追加しません。命名とグループ化はホストが中に置くものから来ます。フォームの意味づけを得たいときは本文を本物の `<form>` で包んでください。フッターはただの `div` で、その行はホストが書いたままです。
- ロゴスロットは同じヘッダー内で `h1` より **先に** 描画されるので、テキストのロゴはタイトルより前に読み上げられます。`<img>` のロゴには自前の `alt` が必要で、装飾的なマークは読み飛ばされるよう `alt=""` にすべきです。
- `--hk-auth-card-max-width` は描画される幅を変えるだけで、リフローの契約は追加しません。またカードが内部でスクロールすることもありません。長いフッターはカードを高くし、スクロール可能にはしません。
- 滑らかな高さのラッパーはトランジション付きのただの `div` です。計測用のクリップは最大でトランジション 1 回分（または 450 ms）しか続かず、静止時に適用されることはありません。したがってフォーカス中の要素をアクセシビリティツリーやポインターからアニメーション以上に長く隠すことはできません。

## 関連コンポーネント

- [AuthScreen](./auth-screen.md) — このカードをヘッダー帯とコンプライアンスフッターのあいだで中央寄せする全画面シェル。
- [AuthHandoff](./auth-handoff.md) — フォームのないサインイン画面（リダイレクト、完了処理中、成功、失敗、期限切れ）。
- [AuthSubmitButton](./auth-submit-button.md) — カードの本文に属する送信コントロール。
