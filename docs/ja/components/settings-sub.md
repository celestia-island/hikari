---
title: 設定サブ
icon: folder-dot
component:
  layer: layer3
  group: onboarding-system
  order: 683
  parent: settings-dialog
  vue: HkSettingsSub
  rust: SettingsSub
---

# SettingsSub

`HkSettingsSub` は設定カードの中のタイトルのあるサブブロックです。任意の `h4` の見出しを持つ `div` に、そのサブの主題に属するコントロールを続けたものです。`HkSettingsGroup` の 1 つ下のレベルにあり、カードがセクションの主題を運び、サブブロックがその 1 つの側面を運びます（ネットワークの下のプロキシ、通知の下の音の合図）。コントロールの下の控えめな行のための `SettingsHint` と同じ語彙に属します。

- 1 枚のカードが本当にラベルの異なる 2 組のコントロールを保持するときに使ってください。2 つの連なりを区別するものがないなら、カードの中のプレーンな段落で十分で、余分な見出しはアウトラインを長くするだけです。
- カードではありません。設定のスタイルシートで独自の枠を描かないので、カードの中に入れ子になったサブブロックは 2 つ目の箱ではなくそのカードのひとかたまりとして読まれます。
- 締めくくりの部品はカードのための `SettingsGroup` と説明の行のための `SettingsHint` です。それらのスラッグのページはこのバッチにないので、短い名前を使ってください。

## インポート

```tsx
import { HkSettingsSub } from "@celestia-island/hikari";
```

```rust
use hikari_components::prelude::*; // SettingsSubProps, VNode, VText
use tairitsu_vdom::VElement;        // wrappers around the component call
```

`HkSettingsSub` は Vue のバレルにそれ自体と `HSettingsSub` として入っています。Rust 側では `SettingsSub` は **`theme::` のメンバー**で、プレリュードにあるのは `SettingsSubProps` だけです。このツリーに対してコンパイルすると、自然な綴りが失敗します。

- `use hikari_components::theme::SettingsSub;` + `rsx! { SettingsSub { … } }` → `error: could not find SettingsSub in this scope` です。コンポーネントのブロックはプレリュードのプロップの集合に対して解決します。
- `rsx! { theme::SettingsSub { … } }`、またはモジュールの別名に続く `th::SettingsSub` → `::` の位置に `error: unexpected token` になります。ブロックは裸の識別子だけを受け取ります。

機能する形は完全なパスを伴う呼び出しです。`VNode` を返すヘルパーの中の `hikari_components::theme::SettingsSub(hikari_components::theme::SettingsSubProps { … })` を、要素の `{expr}` の子として埋め込みます。そしてすべての例が包括的な `use hikari_components::*;` で始まるので、後からの名前の `use` は影を落とされ、失敗するどちらの形も再インポートでは修復できません。

## タイトルのあるサブブロック

`title` は任意で、ブロックは常に描画されます。空でないタイトルでは、コンポーネントは `h4.hk-settings-sub-title` を出して続いて子を出します。タイトルが未設定か空なら見出しはなく、ブロックは最初の子から始まります。Vue のテストは真偽値で、ミラーのものは空でないかのチェックです。ホストが現実的に渡せるあらゆる入力で結果は同じです。

見出しのレベルがこのコンポーネントの要点です。`SettingsGroup`（`h3`）→ `SettingsSub`（`h4`）として構成された設定ペインは、ダイアログ自身のタイトルの下に 2 レベルのアウトラインを支援技術に与え、長いペインをタブではなく見出しでナビゲートできるようにするのはそれです。

```hikari tsx
import { HkSettingsSub } from "@celestia-island/hikari";

export default () => (
  <HkSettingsSub title="Proxy">
    <p>Host and port of the HTTP proxy.</p>
    <p>Credentials are stored with the workspace, not in this form.</p>
  </HkSettingsSub>
);
```

```hikari rust
fn sub_block() -> VNode {
    let block = hikari_components::theme::SettingsSub(hikari_components::theme::SettingsSubProps {
        title: Some("Proxy".to_string()),
        children: tairitsu_vdom::VNode::Fragment(vec![
            tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new(
                "Host and port of the HTTP proxy.",
            )),
            tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new(
                "Credentials are stored with the workspace, not in this form.",
            )),
        ]),
    });
    tairitsu_vdom::VNode::Fragment(vec![block])
}
rsx! { div { {sub_block()} } }
```

Rust のカードは 2 つの段落を `VNode::Fragment` に積みます。`children` は子のリストではなく単一の `Element` だからです。Vue のカードはそれらを普通の子として渡します。

## カードの中への入れ子

通常の使い方はグループの中のサブブロックで、その組み合わせが実際の設定カードの姿です。導入の文、一般的なコントロール、そして側面ごとに 1 つのタイトルのある連なりで、それぞれに独自のヒントの行を伴います。入れ子を強制するものはありません（サブブロックはプレーンな `div` です）が、カードの中にとどまることがペインの間隔を規則的に保ちます。スタイルシートの規則はその入れ子のために書かれているからです。

サブブロックは設定でないサーフェスでも単独で使えます。単なる `div` に任意の `h4` だからです。別のページに埋め込まれた環境設定のパネルが、ダイアログ全体を引き込まずにタイトルのある下位区分を得られるのは、そういう仕組みです。

```hikari tsx
import { HkSettingsGroup, HkSettingsSub, HkSettingsHint } from "@celestia-island/hikari";

export default () => (
  <HkSettingsGroup title="Network">
    <p>Requests leave this workspace through one transport.</p>
    <HkSettingsSub title="Proxy">
      <p>Host and port of the HTTP proxy.</p>
      <HkSettingsHint>Applies to every outgoing request.</HkSettingsHint>
    </HkSettingsSub>
    <HkSettingsSub title="Certificates">
      <p>A pinned certificate replaces the system trust store.</p>
    </HkSettingsSub>
  </HkSettingsGroup>
);
```

```hikari rust
fn network_card() -> VNode {
    let hint = hikari_components::theme::SettingsHint(hikari_components::theme::SettingsHintProps {
        children: tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new(
            "Applies to every outgoing request.",
        )),
    });
    let proxy = hikari_components::theme::SettingsSub(hikari_components::theme::SettingsSubProps {
        title: Some("Proxy".to_string()),
        children: tairitsu_vdom::VNode::Fragment(vec![
            tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new("Host and port of the HTTP proxy.")),
            hint,
        ]),
    });
    let certs = hikari_components::theme::SettingsSub(hikari_components::theme::SettingsSubProps {
        title: Some("Certificates".to_string()),
        children: tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new(
            "A pinned certificate replaces the system trust store.",
        )),
    });
    let card = hikari_components::theme::SettingsGroup(hikari_components::theme::SettingsGroupProps {
        title: Some("Network".to_string()),
        children: tairitsu_vdom::VNode::Fragment(vec![
            tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new(
                "Requests leave this workspace through one transport.",
            )),
            proxy,
            certs,
        ]),
    });
    tairitsu_vdom::VNode::Fragment(vec![card])
}
rsx! { div { {network_card()} } }
```

1 つの主題の下の 2 つの側面で、1 つがヒントを運びます。アウトラインの中の h3/h4 の対が、読者が行き来するものです。Rust 側は可読性のために下から積みますが、描画されるツリーは同じ入れ子です。

## タイトルのないブロックとミラーの差分

タイトルがなくても、サブブロックは `div.hk-settings-sub` のラッパーを出し続けます。目に見えるラベルなしでスタイルシートのサブブロックの間隔を求めるホストが使うべきもので、一緒に属するが印刷する価値のある名前を持たないフィールドの連なりです。Vue はその場合 `h4` だけを飛ばし、ラッパーは決して飛ばさず、ミラーも同じなので、連なりにタイトルを付けるホストと付けないホストの間でボックスモデルは安定します。

**[D]** ミラーはコンポーネントの隣に純粋なレンダラー `settings_sub_node(title, children)` を公開し、ホストがツリーの外で同一のブロックを組み立てられるようにします。またスタイルシートも持ちません。`.hk-settings-sub*` の規則はダイアログと本体が登録する設定のスタイルシートとともに届くので、どちらもマウントしないページに描画されたサブブロックは `h4` を伴うスタイルのない `div` に見えます。それはこのコンポーネントの欠陥ではなくファミリーの梱包の事実ですが、語彙の断片を単独で埋め込むホストを驚かせる唯一のことです。

```hikari tsx
import { HkSettingsSub } from "@celestia-island/hikari";

export default () => (
  <div>
    <HkSettingsSub>
      <p>Untitled: the wrapper and its spacing survive, the heading does not.</p>
    </HkSettingsSub>
    <HkSettingsSub title="">
      <p>An empty title is treated the same way — no heading node.</p>
    </HkSettingsSub>
  </div>
);
```

```hikari rust
fn bare_blocks() -> VNode {
    let plain = hikari_components::theme::SettingsSub(hikari_components::theme::SettingsSubProps {
        title: None,
        children: tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new(
            "Untitled: the wrapper and its spacing survive, the heading does not.",
        )),
    });
    let empty = hikari_components::theme::SettingsSub(hikari_components::theme::SettingsSubProps {
        title: Some(String::new()),
        children: tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new(
            "An empty title is treated the same way — no heading node.",
        )),
    });
    tairitsu_vdom::VNode::Fragment(vec![plain, empty])
}
rsx! { div { {bare_blocks()} } }
```

どちらのカードも「未設定」と「空文字列」が同じ描画に畳まれることを示し、それは変数からタイトルを補間するホストにとって重要です。`""` を特別扱いする必要は決してありません。

<!-- api:start -->
## API

### Vue

**プロップ**

| 名前 | 型 | デフォルト | 必須 |
| --- | --- | --- | --- |
| `title` | `String` | `undefined` | — |

### Rust

**プロップ** — `SettingsSub`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `title` | `Option<String>` | `None` | — |
| `children` | `Element` | `(empty)` | — |

<!-- api:end -->

## アクセシビリティ

- タイトルがあれば、ブロックはカードの `h3` の 1 つ下の本物の `h4` を描画するので、ペインは本物の 2 レベルのアウトラインを持ちます。タイトルがなければ見出しはまったくなく、ブロックはアウトラインに何も寄与せず、内容としてのみ到達できます。名前のない連なりのための意図された使い方です。
- 見出しのテキストは `title` の文字列そのままで、何もそれをローカライズしないので、翻訳された UI はホスト側で翻訳しなければなりません。
- コンポーネントはロールもランドマークも Tab 停止点も加えません。その中でフォーカスできるものはすべて子から来て、ブロック自体は決してフォーカスを取らず、ビジーの状態も通知せず、周囲のフォームの意味論を妨げません。
- ラッパーは `div` なので、サブブロックはランドマークではありません。スクリーンリーダーはそれをリージョンとしてジャンプできません。ナビゲーションの取っ手は見出しだけであり、連なりに名前があるときにそれを設定すべき理由です。
- `.hk-settings-sub*` のスタイルはこのコンポーネントではなく設定のスタイルシートとともに届くので、設定のサーフェスの外のサブブロックはプレーンなマークアップとして描画されます。構造が先で、装いは設定ペインの中だけです。

## 関連コンポーネント

- [SettingsDialog](./settings-dialog.md) — このブロックがペインを満たすウィンドウで、ブロックのクラスが依存する設定のスタイルシートを持ち込むコンポーネントです。
