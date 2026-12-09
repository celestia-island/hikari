---
title: アバウトモーダル
icon: info
component:
  layer: layer3
  group: onboarding-system
  order: 670
  vue: HkAboutModal
  rust: AboutModal
---

# AboutModal

`HkAboutModal` はライブラリのバージョン / 「このビルドについて」のウィンドウです。30rem の中央寄せのダイアログで、内容は全体がブランディングのカードです。ロゴのタイルか画像、アプリの名前とバージョン、クレジットの文、コンポーネントのバージョンとライセンスとサイトのリンクの行からなる仕様のカード、法的な届け出、著作権の行です。そのカードが `AboutBody` で、ダイアログはそれをマウントする [Modal](./modal.md) にすぎません。そのためアバウトのダイアログとデスクトップの設定ペインは、食い違う 2 つのコピーではなく 1 つの本体を描画します。

- メニューの「About」の行、フッターのバージョンのチップ、あらゆるコンソールがいつか持つヘルプのボタンから使ってください。サーフェスは読み取り専用で、フォームはなく、出口は 1 つです。
- ホストがすでにフレーム（設定ペイン、キオスクのオーバーレイ、ドロワー）を所有しているときは `AboutBody` を直接組み立ててください。ウィンドウの外装、閉じる経路、幅はすべて [Modal](./modal.md) に属します。このページはダイアログ自身のプロップとカードの契約を記述します。
- このウィンドウを開くバージョンのチップはこのコンポーネントではありません。ヘッダーや帯の中のボタンで、例えば [StatusBar](./status-bar.md) のバージョンのセルです。

## インポート

```tsx
import {
  HkAboutModal,
  type HAboutComponentVersion,
  type HAboutCredit,
  type HAboutLink,
  type HAboutLinkFace,
  type HAboutLinkIcon,
} from "@celestia-island/hikari";
```

```rust
use hikari_components::prelude::*; // AboutModalProps, VNode, VText
use tairitsu_vdom::VElement;
```

`HkAboutModal` は Vue のバレルに完全な名前と `HAboutModal` の別名で入っています。Rust のミラーは `theme::` のメンバーです。クレートのルートにもプレリュードにもなく、フェンスのチェッカーがそれを厳しく固定するので、書き出しておく価値があります。このツリーに対して 3 つの明白な綴りをコンパイルすると次のようになります。

- `use hikari_components::theme::AboutModal;` + `rsx! { AboutModal { … } }` → `error: could not find AboutModal in this scope` で、最も近い名前は `AboutModalProps` だという注記が付きます。`rsx!` はコンポーネントのブロックをプレリュードのプロップの集合から解決し、プレリュードにあるのは `*Props` の型だけです。
- `rsx! { theme::AboutModal { … } }`、および `use hikari_components::theme as th;` + `th::AboutModal` → `::` を指す `error: unexpected token` になります。コンポーネントのブロックは裸の**識別子**を取り、パスは決して取りません。
- 遅い `use hikari_components::theme::AboutBody;`（または `AboutModal`）もプレリュードを追い払えません。すべての例は包括的な `use hikari_components::*;` で始まり、`rsx!` マクロは依然としてプレリュードのプロップの集合を参照し、同じ末端の名前の 2 つ目の `use` はそれに影を落とされます。

そのためフェンスの綴りは完全なパスを伴う関数の呼び出し `hikari_components::theme::AboutModal(hikari_components::theme::AboutModalProps { … })` で、`VNode` を返すヘルパーの中に置き、ラッパーは `tairitsu_vdom::VElement` で組み立て、ヘルパーは本物の要素の `{expr}` の子として埋め込みます。`AboutModalProps` 自体は*プレリュードにあり*、素の `AboutModalProps { … }` の形は使えます。パスを必要とするのはコンポーネントを名付けることです。

## デフォルトで閉じており、閉じることが何を意味するか

`open` はデフォルトが `false` の制御されたフラグで、閉じたダイアログは空の vnode を返します。ホストは一度マウントし、フラグを切り替えます。中の何も自身の可視性を管理せず、命令的な `show()` もありません。

唯一の出口のチャネルは `on_open_change` です。タイトルバーの ✕ とオーバーレイへの押下がどちらも `false` でそれを呼び、ホストが `open` を書き戻します。本体の中の何も emit せず、カードのすべてのリンクはウィンドウをナビゲートするのではなく新しいタブで開きます（`target="_blank"`、`rel="noopener noreferrer"`）。そのためリンクを読んでもカードを誤って閉じることはありません。Escape とオーバーレイの押下はミラーされた `Modal` に属します。閉じることとフォーカスの契約のすべては [Modal](./modal.md) を参照してください。

```hikari rust
fn closed_by_default() -> VNode {
    let about = hikari_components::theme::AboutModal(hikari_components::theme::AboutModalProps {
        app_name: "Celestia Island".to_string(),
        version: "0.12.3".to_string(),
        ..Default::default()
    });
    tairitsu_vdom::VNode::Fragment(vec![about])
}
rsx! { div { {closed_by_default()} } }
```

上のカードは静止状態です。`open` が未設定なのでフラグメントは空で、画面にあるのはページだけです。続く Rust のカードは `open: true` を渡し、ホストがフラグを書き戻した後に描画するものを示します。

## 同一性、クレジット、仕様のカード

ヘッダーは固定で順序があります。ロゴの印（`logoSrc` は `alt=""` の `img`、そうでなければアプリの名前の最初の文字を大文字にしたタイル）、`h2` としてのアプリの名前、続いてローカライズされた「Version」の語と `version` から組み立てられるバージョンの行です。`tagline` は `aria-hidden` の `·` の区切りの後にその行に加わります。

クレジットのブロックは `credits` が空でないか `description` が空でないときに開き、そうでなければ閉じます。クレジットはリテラルの `text` の連なりか `name` のどちらかです。`href` を持つ `name` は本物のリンク、持たないものはプレーンな `.s-about-modal-credit-name` のスパン、どちらでもない部分は落とされます。仕様のカードはコンポーネントごとに 1 つのラベル/値の行です。`value` は等幅のセルに描画され、`meta` は別のトーンのピルで、**空の `value` は等幅のセルを丸ごと落とします**。報告することが何もないコンポーネントが、`unknown` のバージョン文字列ではなく 1 つの赤い `danger` のラベルとして読まれるのは、そういう仕組みです。

```hikari rust
fn with_versions() -> VNode {
    let about = hikari_components::theme::AboutModal(hikari_components::theme::AboutModalProps {
        open: true,
        app_name: "Celestia Island".to_string(),
        version: "0.12.3".to_string(),
        tagline: Some("The island console".to_string()),
        component_versions: vec![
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
        ],
        ..Default::default()
    });
    tairitsu_vdom::VNode::Fragment(vec![about])
}
rsx! { div { {with_versions()} } }
```

```hikari tsx
import { HkAboutModal, type HAboutComponentVersion } from "@celestia-island/hikari";

const versions: HAboutComponentVersion[] = [
  { label: "WebUI", value: "0.12.3", meta: "production", metaTone: "positive" },
  { label: "Node engine", value: "", meta: "not wired up", metaTone: "danger" },
];

export default () => (
  <HkAboutModal
    modelValue
    appName="Celestia Island"
    version="0.12.3"
    tagline="The island console"
    componentVersions={versions}
    onUpdate:modelValue={() => {}}
  />
);
```
行の契約の両方の分岐がそこに見えます。ポジティブな環境のピルを伴うバージョンと、空の値が等幅のセルを取り除く配線されていないエンジンです。トーンは制御された値（`meta_tone`）で、テキストから推測されることは決してありません。`"unknown"` という語を渡すホストは、ラベルだけの形ではなく等幅の書体でその語を得ます。

## リンク、届け出、フレームの差分

ライセンスと外部のリンクは 1 つのレンダラーを共有します。空でない各リストはチップのグループ（`data-slot="licenses"` / `"links"`）になり、`label` も `icon` も持たない項目は除外されます。このフィルターは、生の URL だけを名前とする、見えないがフォーカスできるアンカーが出荷されないようにするためのものです。`face` は見せ方を選びます。`chip`（デフォルトのゴーストタグ）、`plain`（素のテキスト）、`accent`（原色の素のテキスト）です。アクセシブル名は 1 つの順序で解決されます。明示的な `aria_label`、次にラベル、次にアイコンだけの項目のブランド名、次に生の `href` です。

`filings_as_chips` は法的なリンク（`footer_links`）を素のフッターテキストの行から外し、独自の `data-slot="filings"` のチップのグループへ移します。デスクトップのサーフェスの方針はチップで、モーダルのデフォルトは素の行です。著作権のフッターは常に `© {year} {holder}` と読む控えめな `Badge` として描画され、ホルダーはアプリの名前へフォールバックします。

**[D]** Vue のダイアログと Rust のミラーの 4 つの違いで、すべて意図的なものです。

- **ブランドのグリフはありません。** 梱包された lucide のセットに GitHub の印がないので、先頭のアイコンは決して描画されず、`s-about-modal-link-has-icon` も決して emit されません。それではアイコンだけのリンクが見えずにフォーカス可能になってしまうので、ミラーはブランドの*名前*（「GitHub」）を目に見えるテキストとして印刷します。Vue がアクセシブル名として使うのと同じ文字列です。
- **`backdrop` はファクトリーではなく `Element` です。** Vue はレイヤーがライブのサブツリーを再構築できるよう `() => unknown` を取りますが、ミラーはサブツリー自体を取り、それでもクリッピングとポインタの不活性だけを所有します。
- **年は時計から変換されます。** Vue は `new Date().getFullYear()` を読み、ミラーは `platform::now_timestamp()` を純粋な民用暦の変換器を通して走らせるので、値はテストの下で決定論的であり、ブラウザでは依然としてライブです。
- **タイトルのフォールバックは i18n のバンドルです。** ミラーは Vue のコンテキストではなく `hikari-i18n` を通じて `components.hk.aboutModal.title` を読み、フレーム自体はミラーされた `Modal` です。ここで `content_class`、ヘッダーのスロット、ウィンドウレベルのマテリアルのスロットがないのはそのためです。

```hikari tsx
import { HkAboutModal, type HAboutCredit, type HAboutLink } from "@celestia-island/hikari";

const credits: HAboutCredit[] = [
  { text: "Built by " },
  { name: "Celestia Island", href: "https://example.com", face: "plain" },
];
const licenses: HAboutLink[] = [{ label: "SySL-1.0", href: "https://example.com/license" }];
const links: HAboutLink[] = [{ href: "https://example.com/home", icon: "github", ariaLabel: "Project home" }];
const filings: HAboutLink[] = [{ label: "Privacy", href: "https://example.com/privacy", face: "accent" }];

export default () => (
  <HkAboutModal
    modelValue
    appName="Celestia Island"
    version="0.12.3"
    credits={credits}
    licenses={licenses}
    links={links}
    footerLinks={filings}
    filingsAsChips
    onUpdate:modelValue={() => {}}
  />
);
```

```hikari rust
fn fully_furnished() -> VNode {
    let link = hikari_components::theme::AboutLink {
        label: Some("SySL-1.0".to_string()),
        href: "https://example.com/license".to_string(),
        face: Some(hikari_components::theme::AboutLinkFace::Chip),
        ..Default::default()
    };
    let home = hikari_components::theme::AboutLink {
        label: None,
        href: "https://example.com/home".to_string(),
        icon: Some(hikari_components::theme::AboutLinkIcon::Github),
        aria_label: Some("Project home".to_string()),
        ..Default::default()
    };
    let about = hikari_components::theme::AboutModal(hikari_components::theme::AboutModalProps {
        open: true,
        app_name: "Celestia Island".to_string(),
        version: "0.12.3".to_string(),
        credits: vec![hikari_components::theme::AboutCredit {
            text: Some("Built by ".to_string()),
            ..Default::default()
        }],
        licenses: vec![link],
        links: vec![home],
        footer_links: vec![hikari_components::theme::AboutLink {
            label: Some("Privacy".to_string()),
            href: "https://example.com/privacy".to_string(),
            ..Default::default()
        }],
        filings_as_chips: true,
        ..Default::default()
    });
    tairitsu_vdom::VNode::Fragment(vec![about])
}
rsx! { div { {fully_furnished()} } }
```

```hikari tsx
import { HkAboutModal, type HAboutCredit, type HAboutLink } from "@celestia-island/hikari";

const credits: HAboutCredit[] = [
  { text: "Built by " },
  { name: "Celestia Island", href: "https://example.com", face: "plain" },
];
const licenses: HAboutLink[] = [{ label: "SySL-1.0", href: "https://example.com/license" }];
const links: HAboutLink[] = [{ href: "https://example.com/home", icon: "github", ariaLabel: "Project home" }];
const filings: HAboutLink[] = [{ label: "Privacy", href: "https://example.com/privacy", face: "accent" }];

export default () => (
  <HkAboutModal
    modelValue
    appName="Celestia Island"
    version="0.12.3"
    credits={credits}
    licenses={licenses}
    links={links}
    footerLinks={filings}
    filingsAsChips
    onUpdate:modelValue={() => {}}
  />
);
```

アイコンだけの項目はリンクのテキストとして「GitHub」を印刷し（上のミラーの差分です）、`aria-label="Project home"` を運びます。ラベルのある項目は自身のテキストをアクセシブル名として保ち、Vue が解決するのとまったく同じです。届け出は `filings_as_chips` が設定されているので `filings` のチップのグループとして現れ、クレジットの行は `text` の連なりと名前が連結するので 1 つの文として読まれます。

<!-- api:start -->
## API

### Vue

**プロップ**

| 名前 | 型 | デフォルト | 必須 |
| --- | --- | --- | --- |
| `modelValue` | `Boolean` | `false` | — |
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
| `title` | `String` | `undefined` | — |

**イベント**

| イベント | ペイロード |
| --- | --- |
| `update:modelValue` | `boolean` |

### Rust

**プロップ** — `AboutModal`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `open` | `bool` | `false` | Controlled open state (Vue: `modelValue`). |
| `title` | `Option<String>` | `None` | Modal title override (Vue: `title`, defaulting to "About"). |
| `app_name` | `String` | `""` | Every `HkAboutBody` branding prop, passed through verbatim. |
| `version` | `String` | `""` | — |
| `logo_src` | `Option<String>` | `None` | — |
| `tagline` | `Option<String>` | `None` | — |
| `description` | `Option<String>` | `None` | — |
| `credits` | `Vec<AboutCredit>` | `[]` | — |
| `licenses` | `Vec<AboutLink>` | `[]` | — |
| `component_versions` | `Vec<AboutComponentVersion>` | `[]` | — |
| `copyright` | `Option<String>` | `None` | — |
| `links` | `Vec<AboutLink>` | `[]` | — |
| `footer_links` | `Vec<AboutLink>` | `[]` | — |
| `filings_as_chips` | `bool` | `false` | — |
| `backdrop` | `Option<Element>` | `None` | — |
| `children` | `Option<Element>` | `None` | — |
| `on_open_change` | `Option<EventHandler<bool>>` | `None` | Fired when the user asks to close (Vue: `update:modelValue`); the shell only ever requests `false`. |

<!-- api:end -->

## アクセシビリティ

- ウィンドウはミラーされた `Modal` です。`role="dialog"`、`aria-modal="true"`、タイトル（`title`、またはローカライズされた「About」のフォールバック）から取られた `aria-label` です。したがってタイトルのないダイアログはアクセシブル名を持ちません。フォールバックを保つか、1 つ渡してください。
- カードはアプリの名前を運ぶ `h2` で始まり、著作権はバッジを含む `footer` 要素でそれを閉じます。スクリーンリーダーはクレジットの散文を歩くのではなく、見出しへジャンプできます。
- すべてのリンクは `target="_blank"` と `rel="noopener noreferrer"` を持つ本物の `<a href>` です。ラベルのあるリンクはラベルで名付けられ、アイコンだけのリンクは明示的な `aria_label`、なければブランド名を取ります。ラベルもアイコンもない項目は描画の前に取り除かれるので、フォーカスできる匿名のターゲットは決して存在しません。
- 仕様のカードはテーブルでも定義リストでもない行のマークアップ（`span` の連なり）なので、何もそれをグループとして通知しません。バージョンの組をセットとして導入する必要があるホストは、ウィンドウの内容の上に独自のキャプション付きの見出しを置くべきです。
- `tagline` の区切りは `aria-hidden` なので、バージョンの行は点を綴るのではなく「Version 0.12.3, The island console」と読みます。ロゴの `img` は `alt=""` を運び、文字のフォールバックはラベルのない本文のテキストです。
- ミラーされたフレームは `role`、`aria-modal`、`tabindex="-1"` を同梱しますが**フォーカスのトラップも復帰もありません**。Rust のホストはウィンドウが開いたときにフォーカスを置き、`on_open_change(false)` が発火したときに開いた側へ戻します。

## 関連コンポーネント

- [Modal](./modal.md) — このダイアログが包むウィンドウで、幅、✕、オーバーレイの押下、Escape、ダイアログが委譲するフォーカスの仕組みの所有者です。
