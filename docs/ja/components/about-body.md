---
title: アバウト本体
icon: notebook-text
component:
  layer: layer3
  group: onboarding-system
  order: 671
  parent: about-modal
  vue: HkAboutBody
  rust: AboutBody
---

# AboutBody

`HkAboutBody` は [AboutModal](./about-modal.md) の中のブランディングのカードです。ロゴの印、アプリの名前とバージョンの行、クレジットの文、コンポーネントのバージョンの行、ライセンスとリンクのグループ、法的な届け出、著作権のフッターです。単独でエクスポートされているのは、すでにフレームを所有するホスト（デスクトップの設定ペインが常設の例です）がウィンドウを開く代わりにこの本体を直接マウントするためです。そうすればモーダルとペインは、食い違う 2 つではなく 1 つの実装を描画します。

- サーフェスがすでにペイン、ドロワー、キオスクのオーバーレイで、*内容*だけが欲しいときにマウントします。中央寄せのウィンドウとその閉じる仕組みもホストが必要とするときは [AboutModal](./about-modal.md) をマウントします。
- 本体は開いた状態を持ちません。与えられたものを描画するだけで、どこに住みいつ消えるかを決めるのは呼び出し側の仕事です。
- 単にダイアログを開くバージョンのチップについては [StatusBar](./status-bar.md) の `footer` の帯を見てください。このページはカードそのものです。

## インポート

```tsx
import { HkAboutBody, type HAboutComponentVersion, type HAboutCredit, type HAboutLink } from "@celestia-island/hikari";
```

```rust
use hikari_components::prelude::*;   // AboutBodyProps, AboutLink, AboutCredit, AboutComponentVersion, AboutMetaTone…
use tairitsu_vdom::{VElement, VNode, VText}; // the wrapper and the vnode plumbing
```

`HkAboutBody` は Vue のバレルにその名前と `HAboutBody` で出荷され、その配列が取る `HAbout*` のインターフェースも一緒に含まれます。Rust 側では `AboutBody` は **`theme::` のメンバー**で、その配置がインポートの話のすべてです。プレリュードが公開するのはプロップの型だけで、プロップの型だけです。このツリーに対してありそうな綴りをコンパイルすると次のようになります。

- `use hikari_components::theme::AboutBody;` + `rsx! { AboutBody { … } }` → `error: could not find AboutBody in this scope` で、コンパイラーは最も近い名前として `AboutModalProps` を指します。`rsx!` のブロックはプレリュードを通じて解決し、プレリュードにあるのは `AboutBodyProps` だけだからです。
- `rsx! { theme::AboutBody { … } }` と `use hikari_components::theme as th;` + `th::AboutBody` → `::` に対して `error: unexpected token` になります。コンポーネントのブロックは裸の識別子を受け取り、パスは受け取りません。
- 包括的な `use hikari_components::*;` の後に書かれた `use` は影を落とされるので、遅いインポートはどちらの綴りも修復しません。

コンパイルが通るもの、そしてここのすべてのフェンスが使うものは、**完全修飾のパスを伴う関数の呼び出し**です。`VNode` を返すヘルパーの中の `hikari_components::theme::AboutBody(hikari_components::theme::AboutBodyProps { … })` で、ヘルパーは `tairitsu_vdom::VElement` で組み立てた本物の要素の `{expr}` の子として埋め込みます。`AboutBodyProps` の型自体はプレリュードにあるので、型だけを名付けるホストはパスを必要としません。

## 同一性のブロック

カードは常にヘッダーで始まります。ロゴの印（`logoSrc` は `src` と `alt=""` を持つ `img`、そうでなければ `app_name` の最初の文字を大文字にしたタイルで、名前が空ならタイルは素のままです）、続いて `h2` としてのアプリの名前とバージョンの行です。バージョンの行はローカライズされた「Version」の語と `version` で、`tagline` が設定され空でなければ `aria-hidden` の `·` の後ろに加わります。

`app_name` と `version` はどちらも、Vue が必須としているのにミラーでは空文字列がデフォルトなので、忘れっぽい Rust のホストはコンパイルエラーではなく空の見出しを得ます。両方渡してください。`description` はクレジットのブロックの下の 2 つ目の中央寄せの行で、ヘッダーとは独立です。

```hikari tsx
import { HkAboutBody } from "@celestia-island/hikari";

export default () => (
  <HkAboutBody
    appName="Celestia Island"
    version="0.12.3"
    tagline="The island console"
    description="A general-purpose host for the island's services."
  />
);
```

```hikari rust
fn identity_card() -> VNode {
    let card = hikari_components::theme::AboutBody(hikari_components::theme::AboutBodyProps {
        app_name: "Celestia Island".to_string(),
        version: "0.12.3".to_string(),
        tagline: Some("The island console".to_string()),
        description: Some("A general-purpose host for the island's services.".to_string()),
        ..Default::default()
    });
    tairitsu_vdom::VNode::Fragment(vec![card])
}
rsx! { div { {identity_card()} } }
```

`description` だけでも、クレジットがまったくなくてもクレジットのブロックを開きます。ゲートは `credits.len() > 0 || description is non-empty` なので、空の description の文字列は何も寄与せず、空でないものはブロックを単独で描画します。

## クレジット、仕様の行、リンク

クレジットの行は、ホストがロケールごとに言い回しと順序を決められるよう部品から組み立てられた文です。部品はリテラルの `text` の連なりか `name` のどちらかで、`href` を持つ `name` はその部品自身の `face` を持つ本物のリンクになり、持たない名前は `.s-about-modal-credit-name` のプレーンなテキストとして描画されます。どちらのフィールドも持たない部品は行が組み立てられる前に落とされ、生き残った部品のない行はまったく描画されません。

仕様のカードは `component_versions` です。コンポーネントごとに 1 つの行で、ラベルと値のセルです。値のセルは等幅の `value` を保持し、設定されていれば `meta` のトーンのピルを保持します。**空の `value` は等幅のセルを落とします**。報告すべきバージョンを持たないコンポーネントのための意図された形で、行はトーンのピルのラベルだけとして読まれます。`meta_tone` は `neutral`（デフォルト）、`positive`、`caution`、`danger` で、テキストから推測されることは決してありません。

```hikari tsx
import { HkAboutBody, type HAboutComponentVersion, type HAboutCredit } from "@celestia-island/hikari";

const credits: HAboutCredit[] = [
  { text: "Built by " },
  { name: "Celestia Island", href: "https://example.com", face: "plain" },
  { text: ", maintained by " },
  { name: "the island team" },
];
const versions: HAboutComponentVersion[] = [
  { label: "WebUI", value: "0.12.3", meta: "production", metaTone: "positive" },
  { label: "Gateway", value: "control-7c1e2a4", meta: "staging", metaTone: "caution" },
  { label: "Node engine", value: "", meta: "not wired up", metaTone: "danger" },
];

export default () => (
  <HkAboutBody appName="Celestia Island" version="0.12.3" credits={credits} componentVersions={versions} />
);
```

```hikari rust
fn credits_card() -> VNode {
    let credits = vec![
        hikari_components::theme::AboutCredit {
            text: Some("Built by ".to_string()),
            ..Default::default()
        },
        hikari_components::theme::AboutCredit {
            name: Some("Celestia Island".to_string()),
            href: Some("https://example.com".to_string()),
            face: Some(hikari_components::theme::AboutLinkFace::Plain),
            ..Default::default()
        },
        hikari_components::theme::AboutCredit {
            text: Some(", maintained by ".to_string()),
            ..Default::default()
        },
        hikari_components::theme::AboutCredit {
            name: Some("the island team".to_string()),
            ..Default::default()
        },
    ];
    let versions = vec![
        hikari_components::theme::AboutComponentVersion {
            label: "WebUI".to_string(),
            value: "0.12.3".to_string(),
            meta: Some("production".to_string()),
            meta_tone: Some(hikari_components::theme::AboutMetaTone::Positive),
        },
        hikari_components::theme::AboutComponentVersion {
            label: "Node engine".to_string(),
            value: String::new(),
            meta: Some("not wired up".to_string()),
            meta_tone: Some(hikari_components::theme::AboutMetaTone::Danger),
        },
    ];
    let card = hikari_components::theme::AboutBody(hikari_components::theme::AboutBodyProps {
        app_name: "Celestia Island".to_string(),
        version: "0.12.3".to_string(),
        credits,
        component_versions: versions,
        ..Default::default()
    });
    tairitsu_vdom::VNode::Fragment(vec![card])
}
rsx! { div { {credits_card()} } }
```

2 つのカードは同じ部品から同じ文を組み立てます。目に見える違いの 1 つはミラーのものです。アイコンだけのリンクはブランド名をテキストとして印刷します（下の差分を参照）。上のクレジットの名前が、`face` が求めない限りチップではなくプレーンなテキストであるのもそのためです。

## リンク、届け出、背景、ミラーの差分

`licenses` と `links` は、生のリストが空でないときにそれぞれチップのグループとして描画され、可視性のフィルターが各グループの中で適用されます。`label` も `icon` も持たない項目は落とされるので、生の URL を名前とする、見えないがフォーカスできるアンカーは出荷されません。`face` は見せ方で、`chip`（デフォルトのゴーストタグ）、`plain`（素のテキスト）、`accent`（原色の素のテキスト）です。アクセシブル名は `aria_label`、次にラベル、次にアイコンのブランド名、次に生の `href` の順で解決されます。

`footer_links` は法的な届け出で、2 つの形を持ちます。`filings_as_chips` はそれらを独自の `data-slot="filings"` のチップのグループとして描画し（デスクトップの方針）、デフォルトは素の `.s-about-modal-footer-links` のテキストの行を描画します（モーダルの方針）。著作権は無条件です。`© {year} {holder}` と読む控えめな `Badge` で、ホルダーは `copyright`、なければ `app_name` です。

**[D]** ミラーが意図的に Vue から離れるところです。**ブランドのグリフはありません**。梱包された lucide のセットに GitHub の印がないので、アイコンだけのリンクは印ではなくテキストとして「GitHub」を表示します。`backdrop` は `Element`（Vue はファクトリーを取ります）で、クリップされポインタに不活性な兄弟のレイヤーに `aria-hidden` で乗ります。年は `new Date().getFullYear()` の代わりに、純粋な暦の変換器を通した `platform::now_timestamp()` から計算されます。そして可視性/aria/トーンの規則は純粋な関数（`about_visible_links`、`about_link_aria_label`、`about_meta_tone` など）としてエクスポートされるので、ホストは同じ決定を事前に計算できます。もう 1 つの非対称性を率直に述べておきます。`children`（ホストの末尾の内容、Vue のデフォルトスロット）はミラーでは `Option<Element>` で、著作権のフッターの後に追加されます。

```hikari tsx
import { HkAboutBody, type HAboutLink } from "@celestia-island/hikari";

const licenses: HAboutLink[] = [
  { label: "SySL-1.0", href: "https://example.com/license" },
  { label: "BUSL-1.1", href: "https://example.com/busl", face: "plain" },
];
const links: HAboutLink[] = [
  { label: "celestia.example", href: "https://example.com", face: "accent" },
  { href: "https://example.com/home", icon: "github", ariaLabel: "Project home" },
];
const filings: HAboutLink[] = [{ label: "Privacy", href: "https://example.com/privacy", face: "accent" }];

export default () => (
  <HkAboutBody
    appName="Celestia Island"
    version="0.12.3"
    copyright="Celestia Island contributors"
    licenses={licenses}
    links={links}
    footerLinks={filings}
    filingsAsChips
  />
);
```

```hikari rust
fn links_card() -> VNode {
    let licenses = vec![
        hikari_components::theme::AboutLink {
            label: Some("SySL-1.0".to_string()),
            href: "https://example.com/license".to_string(),
            ..Default::default()
        },
        hikari_components::theme::AboutLink {
            label: Some("BUSL-1.1".to_string()),
            href: "https://example.com/busl".to_string(),
            face: Some(hikari_components::theme::AboutLinkFace::Plain),
            ..Default::default()
        },
    ];
    let links = vec![
        hikari_components::theme::AboutLink {
            label: Some("celestia.example".to_string()),
            href: "https://example.com".to_string(),
            face: Some(hikari_components::theme::AboutLinkFace::Accent),
            ..Default::default()
        },
        hikari_components::theme::AboutLink {
            label: None,
            href: "https://example.com/home".to_string(),
            icon: Some(hikari_components::theme::AboutLinkIcon::Github),
            aria_label: Some("Project home".to_string()),
            ..Default::default()
        },
    ];
    let card = hikari_components::theme::AboutBody(hikari_components::theme::AboutBodyProps {
        app_name: "Celestia Island".to_string(),
        version: "0.12.3".to_string(),
        copyright: Some("Celestia Island contributors".to_string()),
        licenses,
        links,
        footer_links: vec![hikari_components::theme::AboutLink {
            label: Some("Privacy".to_string()),
            href: "https://example.com/privacy".to_string(),
            face: Some(hikari_components::theme::AboutLinkFace::Accent),
            ..Default::default()
        }],
        filings_as_chips: true,
        ..Default::default()
    });
    tairitsu_vdom::VNode::Fragment(vec![card])
}
rsx! { div { {links_card()} } }
```

ミラーのアイコンだけの項目は、Vue が印を描くところに「GitHub」を印刷し、それ以外はすべて（2 つのチップの face、届け出のチップのグループ、著作権のホルダーの上書き）同一に描画されます。`backdrop` は両方のカードで意図的に省かれています。装飾的なサブツリーで、そのどれも静止したスナップショットには見えないからです。

<!-- api:start -->
## API

### Vue

**プロップ**

| 名前 | 型 | デフォルト | 必須 |
| --- | --- | --- | --- |
| `appName` | `String` | — | ✓ |
| `version` | `String` | — | ✓ |
| `logoSrc` | `String` | `undefined` | — |
| `tagline` | `String` | `undefined` | — |
| `description` | `String` | `undefined` | — |
| `credits` | `Array as PropType<HAboutCredit[]>` | `() => []` | — |
| `licenses` | `Array as PropType<HAboutLink[]>` | `() => []` | — |
| `componentVersions` | `Array as PropType<HAboutComponentVersion[]>` | `() => []` | — |
| `copyright` | `String` | `undefined` | — |
| `links` | `Array as PropType<HAboutLink[]>` | `() => []` | — |
| `footerLinks` | `Array as PropType<HAboutLink[]>` | `() => []` | — |
| `filingsAsChips` | `Boolean` | `false` | — |
| `backdrop` | `Function as PropType<() => unknown>` | `undefined` | — |

### Rust

**プロップ** — `AboutBody`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `app_name` | `String` | `""` | Application display name (Vue: required). |
| `version` | `String` | `""` | Application version (e.g. "0.1.4"; Vue: required). |
| `logo_src` | `Option<String>` | `None` | Optional logo image URL — replaces the first-letter tile. |
| `tagline` | `Option<String>` | `None` | Optional one-liner beside the version (the app tagline). |
| `description` | `Option<String>` | `None` | Optional centered small line under the credits (organization blurb). |
| `credits` | `Vec<AboutCredit>` | `[]` | Credits sentence: text runs and linked names. |
| `licenses` | `Vec<AboutLink>` | `[]` | License links (e.g. SySL-1.0 / BUSL-1.1), rendered centered. |
| `component_versions` | `Vec<AboutComponentVersion>` | `[]` | Software-component version rows (WebUI / engines). |
| `copyright` | `Option<String>` | `None` | Copyright holder in the footer (defaults to the app name). |
| `links` | `Vec<AboutLink>` | `[]` | External links (site domains, the project's GitHub home). |
| `footer_links` | `Vec<AboutLink>` | `[]` | Legal links above the copyright (ICP filings). |
| `filings_as_chips` | `bool` | `false` | Render the legal filings as a chip group instead of the bare footer-text row (the desktop surface's standing direction). |
| `backdrop` | `Option<Element>` | `None` | Decorative backdrop subtree, rendered behind the content inside a clipped, pointer-inert layer (Vue: a factory; see the header delta). |
| `children` | `Option<Element>` | `None` | Host tail content, appended after the copyright footer (Vue: the default slot). |

<!-- api:end -->

## アクセシビリティ

- カードはアプリの名前を持つ `h2` で導き、著作権のバッジを持つ `footer` 要素で終わります。バージョンの行は `p` です。読者はクレジットの散文を先に聞くのではなく、見出しで同一性へナビゲートできます。
- すべてのリンクは `target="_blank"` と `rel="noopener noreferrer"` を持つ本物の `<a href>` です。ラベルのあるリンクはラベルを名前として取り、アイコンだけのリンクは明示的な `aria_label`、なければアイコンのブランド名を取ります。ラベルもアイコンもない項目は除外されるので、生の URL だけを名前とするフォーカス可能なターゲットはありません。
- タグラインの前の `·` は `aria-hidden` なので、バージョンの行は「Version 0.12.3, The island console」と読みます。ロゴの `img` は `alt=""` を運び、文字のタイルは装飾的なテキストです。
- 仕様のカードは `div` の行の中の `span` のマークアップで、テーブルでも定義リストでもないので、何もそれをセットとして通知しません。バージョンの行をグループとして導入する必要があるホストは、行に頼らずカードの上に独自のラベル付き見出しを置くべきです。
- `backdrop` が設定されると、クリップされポインタに不活性なレイヤーの中で `aria-hidden="true"` として描画されるので、装飾的なアートワークがアクセシビリティツリーやタブ順に入ることは決してありません。
- 本体自体はランドマークもロールも名前も持ちません。それは内容で、それを包むもの（ダイアログ、設定ペイン）がランドマークとアクセシブル名を所有します。

## 関連コンポーネント

- [AboutModal](./about-modal.md) — この本体をマウントする中央寄せのウィンドウです。タイトル、✕、オーバーレイの押下、幅を所有します。
