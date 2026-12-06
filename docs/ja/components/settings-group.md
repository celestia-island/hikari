---
title: 設定グループ
icon: square-library
component:
  layer: layer3
  group: onboarding-system
  order: 682
  parent: settings-dialog
  vue: HkSettingsGroup
  rust: SettingsGroup
---

# SettingsGroup

`HkSettingsGroup` は設定ペインの中で 1 組のコントロールが住むカードです。任意の `h3` のタイトルを持つ `section` 要素に、呼び出し側が中に入れたものを続けたものです。設定サーフェスの 3 つの内容の部品の 1 つで、残りはカードの中のタイトルのあるブロックのための `SettingsSub` と、コントロールの下の控えめな行のための `SettingsHint` です。[SettingsDialog](./settings-dialog.md) と、設定の本体を直接マウントするあらゆるページが使います。

- 設定のペイン、環境設定のパネル、セクションごとのページの本体の中の、タイトルのあるカードです。主題ごとに 1 枚のカード（「Network」「Appearance」「Notifications」）で、その下にコントロールが並びます。
- カードの中のラベルのあるサブブロック（「Network」の下の「Proxy」）には `SettingsSub` を、コントロールを説明する文には `SettingsHint` を使ってください。それら 2 つのスラッグのページはこのバッチには含まれないので、短い名前のままにしてください。
- グループは表示に徹しています。何も保存せず、コンテキストも読まず、独自のスタイルも登録せず、`div` レベルのブロックを受け入れるものの中に入れ子にできます。

## インポート

```tsx
import { HkSettingsGroup } from "@celestia-island/hikari";
```

```rust
use hikari_components::prelude::*;   // SettingsGroupProps, VNode, VText
use tairitsu_vdom::VElement;          // wrappers around the component call
```

`HkSettingsGroup` は Vue のバレルから完全な名前と `HSettingsGroup` の別名でエクスポートされます。Rust 側では `SettingsGroup` は **`theme::` のメンバー**です。プレリュードが公開するのは `SettingsGroupProps` で、コンポーネントは決して公開しません。このツリーに対してコンパイルすると、明白に見える綴りが失敗する綴りです。

- `use hikari_components::theme::SettingsGroup;` + `rsx! { SettingsGroup { … } }` → `error: could not find SettingsGroup in this scope` です。ブロックはプレリュードを通じて解決し、プレリュードにあるのはプロップの型だけです。
- `rsx! { theme::SettingsGroup { … } }`（または `theme as th` の別名に続く `th::SettingsGroup`）→ `::` の位置に `error: unexpected token` になります。ブロックは裸の識別子を取り、パスは取りません。

コンパイルが通る形は呼び出しのパスです。`hikari_components::theme::SettingsGroup(hikari_components::theme::SettingsGroupProps { … })` を `VNode` を返すヘルパーの中で呼び、そのヘルパーを本物の要素の `{expr}` の子として埋め込みます。すべての例の先頭の包括的な `use hikari_components::*;` に後からの `use` が勝つことはないので、失敗する 2 つの綴りを修復するものは他にありません。

## タイトルのあるカード

`title` は任意です。**空でない**文字列を設定すると、カードは `h3.hk-settings-group-title` を描画し、続いて子を描画します。未設定か空のときは見出しのノードがまったくなく、箱は依然として描画され、単に最初の子から始まります。それがプロップの全面で、意図的です。コンポーネントはカードと見出しのレベルを与え、その中身のレイアウトは与えません。

タイトルが `h3` なので、グループからなる設定ペインは第 3 レベルの本物の見出しのアウトラインを持ち、スクリーンリーダーのユーザーがすべてのコントロールをタブで渡り歩くのではなく主題の間をジャンプできます。`SettingsSub` はそのアウトラインを `h4` で続けます。

```hikari tsx
import { HkSettingsGroup } from "@celestia-island/hikari";

export default () => (
  <HkSettingsGroup title="Network">
    <p>Requests go through the proxy configured below.</p>
  </HkSettingsGroup>
);
```

```hikari rust
fn group() -> VNode {
    let card = hikari_components::theme::SettingsGroup(hikari_components::theme::SettingsGroupProps {
        title: Some("Network".to_string()),
        children: tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new(
            "Requests go through the proxy configured below."
        )),
    });
    tairitsu_vdom::VNode::Fragment(vec![card])
}
rsx! { div { {group()} } }
```

どちらのカードも同じ `h3` を持つ同じ `section` と、中に 1 つの段落です。Rust 側が子を `children:` と綴るのは、tairitsu のスロットが子のリストではなく `Element` だからです。

## タイトルのないカード

`title` を未設定のままにする（または空文字列を渡す）と、見出しが落ちてフレームは保たれます。周囲のペインがすでにセクションのタイトルを運んでいる場合（アクティブなセクションが「Network」のダイアログは、その下のすべてのカードにその語の繰り返しを必要としません）や、カードがタイトルのある主題ではなく行の連なりのためのまとめの仕掛けである場合に使う形です。

空文字列の場合と未設定の場合は、どちらの実装でも同じ結果です。Vue は `h3` を描画するか決めるときにタイトルを真偽値でテストし、ミラーは `!text.is_empty()` でフィルターします。そのため変数から `Some("")` を渡すホストは、空の見出しではなく見出しなしを得ます。2 つの可能な契約のうち、より予測可能な方です。

```hikari tsx
import { HkSettingsGroup, HkSettingsSub } from "@celestia-island/hikari";

export default () => (
  <HkSettingsGroup>
    <p>Untitled: the pane's own heading already names this section.</p>
    <HkSettingsSub title="Proxy">
      <p>A titled block still gets its h4 inside an untitled card.</p>
    </HkSettingsSub>
  </HkSettingsGroup>
);
```

```hikari rust
fn untitled_group() -> VNode {
    let inner = hikari_components::theme::SettingsSub(
        hikari_components::theme::SettingsSubProps {
            title: Some("Proxy".to_string()),
            children: tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new(
                "A titled block still gets its h4 inside an untitled card.",
            )),
        },
    );
    let card = hikari_components::theme::SettingsGroup(hikari_components::theme::SettingsGroupProps {
        title: None,
        children: tairitsu_vdom::VNode::Fragment(vec![
            tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new(
                "Untitled: the pane's own heading already names this section.",
            )),
            inner,
        ]),
    });
    tairitsu_vdom::VNode::Fragment(vec![card])
}
rsx! { div { {untitled_group()} } }
```

入れ子は意図された階層を示します。本文のテキストとタイトルのあるサブブロックを保持するタイトルのないカードです。フラグメントのラッパーは、`children` が単一の `Element` なのでミラーが 2 つの兄弟を積む方法です。

## ペインでの構成とミラーの差分

グループは設定ペインができている素材です。実用的なペインはこう読みます。主題ごとに 1 枚のカード、それぞれに短い導入の文、コントロール、そして説明が必要なコントロールの下の `SettingsHint` の行。1 つの主題に 2 つの読者がいるとき（例えばプロキシの設定と証明書の設定）はカードの中のサブブロックです。ダイアログはそのどれも強制しません（そのペインのスロットはホストが生み出すものを描画するだけです）が、この語彙がホストに同じ箱をインラインのスタイルで再発明させないようにします。

**[D]** ミラーは Vue と 3 つの小さな記述された点で異なります。コンポーネントの隣に純粋なレンダラー `settings_group_node(title, children)` がエクスポートされるので、ホストはマウントを通じてだけでなく（例えば仮想化されたリストのために）ツリーの外で同一のカードを組み立てられます。タイトルのゲートは真偽値のテストではなく明示的な空文字列のチェックなので、空文字列をプロップに補間するホストはどちらの言語でも見出しを得ません。そしてコンポーネントはどちらの言語でも独自のスタイルシートを持ちません。`.hk-settings-group*` の規則はダイアログとともに同梱される設定のスタイルシートから来るので、`SettingsBody` や `SettingsDialog` を一度もマウントせずにグループをマウントするページは、マークアップを得るが装いを得ません。

```hikari tsx
import { HkSettingsGroup, HkSettingsSub, HkSettingsHint } from "@celestia-island/hikari";

export default () => (
  <div>
    <HkSettingsGroup title="Network">
      <p>Requests go through the proxy below.</p>
      <HkSettingsSub title="Proxy">
        <p>Host and port of the HTTP proxy.</p>
      </HkSettingsSub>
      <HkSettingsHint>Applies to every outgoing request.</HkSettingsHint>
    </HkSettingsGroup>
    <HkSettingsGroup title="Appearance">
      <p>Theme and density follow the workspace defaults.</p>
    </HkSettingsGroup>
  </div>
);
```

```hikari rust
fn pane() -> VNode {
    let network = hikari_components::theme::SettingsGroup(
        hikari_components::theme::SettingsGroupProps {
            title: Some("Network".to_string()),
            children: tairitsu_vdom::VNode::Fragment(vec![
                tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new(
                    "Requests go through the proxy below.",
                )),
                hikari_components::theme::SettingsSub(
                    hikari_components::theme::SettingsSubProps {
                        title: Some("Proxy".to_string()),
                        children: tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new(
                            "Host and port of the HTTP proxy.",
                        )),
                    },
                ),
                hikari_components::theme::SettingsHint(
                    hikari_components::theme::SettingsHintProps {
                        children: tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new(
                            "Applies to every outgoing request.",
                        )),
                    },
                ),
            ]),
        },
    );
    let appearance = hikari_components::theme::SettingsGroup(
        hikari_components::theme::SettingsGroupProps {
            title: Some("Appearance".to_string()),
            children: tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new(
                "Theme and density follow the workspace defaults.",
            )),
        },
    );
    tairitsu_vdom::VNode::Fragment(vec![network, appearance])
}
rsx! { div { {pane()} } }
```

レールが提示する順序の 2 枚のカードで、1 枚目がサブブロックとヒントを運びます。`SettingsSub` と `SettingsHint` の呼び出しを落としても、依然として 2 枚の有効なカードです。語彙は合成可能で、必須ではありません。

<!-- api:start -->
## API

### Vue

**プロップ**

| 名前 | 型 | デフォルト | 必須 |
| --- | --- | --- | --- |
| `title` | `String` | `undefined` | — |

### Rust

**プロップ** — `SettingsGroup`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `title` | `Option<String>` | `None` | — |
| `children` | `Element` | `(empty)` | — |

<!-- api:end -->

## アクセシビリティ

- カードは `<h3>` の見出しを持つ本物の `<section>` なので、グループから作られた設定ペインは行の壁ではなくナビゲート可能な構造を持ちます。タイトルのないカードは見出しを持たず、アウトラインに何も寄与しないことも意味します。周囲の見出しがすでに主題を名付けているときにだけ意図された使い方です。
- 見出しのテキストは `title` からそのまま来て、セクションに他のアクセシブル名はないので、スクリーンリーダーがそのリージョンに対して通知するのはタイトルです。それを翻訳するのはホストの仕事で、コンポーネントの中で文字列をローカライズするものはありません。
- コンポーネントはロールもランドマークも独自の Tab 停止点も加えません。プレーンなブロックで、中で到達できるものはすべて子から来ます（`SettingsSub` は `h4` でアウトラインを続け、ヒントは `p` です）。
- カードはインタラクティブなサーフェスを持たないので、フォーカスするものもビジー、展開、無効として通知するものもありません。それらの状態が必要なホストはカードではなくコントロールを置きます。
- `.hk-settings-group*` のスタイルは設定のスタイルシートとともに届くので、設定のサーフェスの外でマウントされたグループはスタイルのない `section` に見えます。例のマークアップではなく見た目を判断する前に知っておく価値があります。

## 関連コンポーネント

- [SettingsDialog](./settings-dialog.md) — これらのカードをホストするウィンドウとレールで、カードのクラスが依存する設定のスタイルシートを同梱するコンポーネントです。
