---
title: 設定ヒント
icon: lightbulb
component:
  layer: layer3
  group: onboarding-system
  order: 684
  parent: settings-dialog
  vue: HkSettingsHint
  rust: SettingsHint
---

# SettingsHint

`HkSettingsHint` は設定ペインのコントロールの下の小さな控えめな説明の行です。1 つの `p` 要素で、ホストがそうでなければラベルのツールチップやプレースホルダーに詰め込むことになる文です。設定の語彙で最も小さいメンバーで（カードの `SettingsGroup`、タイトルのあるブロックの `SettingsSub`）、「なぜこのコントロールがあるのか」「変更するとどうなるか」がアイコンの後ろに隠れるのではなく、ペインの中でプレーンな散文として読めるように存在します。

- コントロールのラベルに属さず、ヒントの属性には長すぎる帰結や注意書きに使います。「Applies to every outgoing request」「Requires a workspace restart」などです。
- エラーのチャネルとしては使わないでください。ヒントはライブリージョンもステータスのロールも持たない静止したテキストなので、検証のメッセージはここではなくフィールド自身のエラーのサーフェスに属します。
- 意図的にツールチップでもポップオーバーでもありません。何も開かず、何もホバーされず、何もフォーカスできません。

## インポート

```tsx
import { HkSettingsHint } from "@celestia-island/hikari";
```

```rust
use hikari_components::prelude::*; // SettingsHintProps, VNode, VText
use tairitsu_vdom::VElement;        // wrappers around the component call
```

`HkSettingsHint` は Vue のバレルからそれ自体と `HSettingsHint` としてエクスポートされます。Rust 側では `SettingsHint` は **`theme::` のメンバー**で、プレリュードにあるのは `SettingsHintProps` だけなので、直接の綴りはコンパイルすると失敗します。

- `use hikari_components::theme::SettingsHint;` + `rsx! { SettingsHint { … } }` → `error: could not find SettingsHint in this scope` です。`rsx!` はコンポーネントのブロックをプレリュードのプロップの集合に対して解決し、そこにあるのはプロップの型だけです。
- `rsx! { theme::SettingsHint { … } }`、および別名の形 `use hikari_components::theme as th;` + `th::SettingsHint` → `::` の位置に `error: unexpected token` になります。コンポーネントのブロックは裸の識別子を取り、パスは取りません。

このページでコンパイルできる綴りは呼び出しです。`VNode` を返すヘルパーの中の `hikari_components::theme::SettingsHint(hikari_components::theme::SettingsHintProps { … })` を、本物の要素の `{expr}` の子として埋め込みます。すべての例を開幕させる包括的な `use hikari_components::*;` が後からの再インポートに影を落とすので、どの別名も失敗する 2 つの形を直しません。

## コントロールの下の 1 つの文

コンポーネントはプロップを 1 つだけ、`children` だけを取ります。`<p class="hk-settings-hint">` をその内容とともに中に描画し、それ以外は何もしません。ラッパーの `div` もアイコンも隠されたライブリージョンのノードもありません。それが API の全面で、意図的です。ヒントはテキストであり、*どの*テキストが属するかというすべての決定はホストのものです。

そのクラスが行をスタイルシートの控えめで小さい書体にします。文より豊かなもの（リンク、コードの例、値の組）も子として機能します（段落は普通のフロー内容です）が、ヒントの中にブロックを入れていることに気づいたホストは、たいてい代わりに `SettingsSub` を求めています。

```hikari tsx
import { HkSettingsHint } from "@celestia-island/hikari";

export default () => <HkSettingsHint>Applies to every outgoing request.</HkSettingsHint>;
```

```hikari rust
fn hint() -> VNode {
    let line = hikari_components::theme::SettingsHint(hikari_components::theme::SettingsHintProps {
        children: tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new(
            "Applies to every outgoing request.",
        )),
    });
    tairitsu_vdom::VNode::Fragment(vec![line])
}
rsx! { div { {hint()} } }
```

どちらのカードも同じ単一の段落です。Vue ではテキストはデフォルトスロットで、ミラーでは `children` です。Rust のカードがそれを名前付きのフィールドとして綴るのはそのためです。

## 配置：フィールドの下かブロックの下か

ヒントはそれが説明するコントロールのすぐ後に、同じブロックの中で属します。読み順はコントロール → 帰結です。いくつかのヒントが 1 つのフィールドの連なりの下に積もるとき、その連なりはたいてい `SettingsSub` のタイトルを求めて、説明の組が名前を持つようになります。タイトルのない 5 つの控えめな行を持つペインは、タイトルのある 2 つの連なりを持つものより走査しにくいです。

ヒントをコントロールの*前*に置くのは別の陳述で、フィールドへの脚注ではなくブロックへの導入の文になります。どちらも有効です。有効でないのは、必須の挙動が述べられている唯一の場所がヒントになることです。控えめなテキストは飛ばされやすいからです。

```hikari tsx
import { HkInput, HkSettingsHint, HkSettingsSub } from "@celestia-island/hikari";

export default () => (
  <HkSettingsSub title="Proxy">
    <HkInput label="Proxy host" modelValue="proxy.internal.example" />
    <HkSettingsHint>Leave blank to use the system proxy.</HkSettingsHint>
    <HkInput label="Bypass list" modelValue="localhost, 127.0.0.1" />
    <HkSettingsHint>Comma-separated hosts; wildcards are not supported.</HkSettingsHint>
  </HkSettingsSub>
);
```

```hikari rust
fn proxy_block() -> VNode {
    let first = hikari_components::theme::SettingsHint(hikari_components::theme::SettingsHintProps {
        children: tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new(
            "Leave blank to use the system proxy.",
        )),
    });
    let second = hikari_components::theme::SettingsHint(hikari_components::theme::SettingsHintProps {
        children: tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new(
            "Comma-separated hosts; wildcards are not supported.",
        )),
    });
    let proxy = hikari_components::theme::SettingsSub(hikari_components::theme::SettingsSubProps {
        title: Some("Proxy".to_string()),
        children: tairitsu_vdom::VNode::Fragment(vec![
            rsx! {
                Input {
                    label: Some("Proxy host".to_string()),
                    model_value: "proxy.internal.example".to_string(),
                }
            },
            first,
            rsx! {
                Input {
                    label: Some("Bypass list".to_string()),
                    model_value: "localhost, 127.0.0.1".to_string(),
                }
            },
            second,
        ]),
    });
    tairitsu_vdom::VNode::Fragment(vec![proxy])
}
rsx! { div { {proxy_block()} } }
```

その対は 1 つのタイトルのある連なりに座り、各ヒントは自分のラベルのすぐ下にあります。読み順が要点です。Rust のカードがラベルをテキストのノードとして綴るのは、ミラーがフォームのウィジェットのプロップからではなく要素とテキストから内容を組み立てるからです。

## テキスト、トーン、ミラーの差分

ヒントは意図的に単色です。トーンのプロップも重大度もアイコンもありません。スタイルシートの控えめな色が唯一のシグナルで、意味は文が担わなければなりません。ペインの中で警告が必要なホストは、コンポーネントが色を付けることを期待するのではなく言葉でそう述べるべきです（「Changing this restarts the workspace」）。そして警告が行動を求めるものであれば、それは控えめなテキストではなく動作の隣に属します。

**[D]** Vue 側との 2 つの記述された違いがあります。ミラーはコンポーネントの隣に純粋なレンダラー `settings_hint_node(children)` を同梱し、ホストがツリーの外で同一の行を組み立てられるようにし、子の vnode をテキストで再ラップせずにそのまま通します。語彙の残りと同様に、`.hk-settings-hint` のスタイルはダイアログか本体が登録する設定のスタイルシートとともに届きます。どちらもマウントしないページに描画されたヒントは、プレーンな段落です。

```hikari tsx
import { HkSettingsHint } from "@celestia-island/hikari";

export default () => (
  <div>
    <HkSettingsHint>Changing the transport restarts the workspace.</HkSettingsHint>
    <HkSettingsHint>
      Two sentences still fit: the first states the consequence, the second states the exception.
    </HkSettingsHint>
  </div>
);
```

```hikari rust
fn hints() -> VNode {
    let restart = hikari_components::theme::SettingsHint(hikari_components::theme::SettingsHintProps {
        children: tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new(
            "Changing the transport restarts the workspace.",
        )),
    });
    let longer = hikari_components::theme::SettingsHint(hikari_components::theme::SettingsHintProps {
        children: tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new(
            "Two sentences still fit: the first states the consequence, the second states the exception.",
        )),
    });
    tairitsu_vdom::VNode::Fragment(vec![restart, longer])
}
rsx! { div { {hints()} } }
```

どちらのカードも現実的な 2 つの長さを示します。1 つの節と、1 対の文です。それより長いものはペインの中では散文として読まれ、ペインがリンクするドキュメントに属するでしょう。

<!-- api:start -->
## API

### Vue

### Rust

**プロップ** — `SettingsHint`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `children` | `Element` | `(empty)` | — |

<!-- api:end -->

## アクセシビリティ

- ヒントは `role` も `aria-live` もフォーカス可能性も持たない `<p>` です。それが従うコントロールの後にドキュメント順で読まれ、配置が重要であるのはまさにそのためです。コントロールの前に読まれたヒントは誤ったことを説明します。
- コントロールに説明として配線されてはいません。`aria-describedby` の関係も ID の慣習もありません。スクリーンリーダーがフィールドとともに説明を通知することを求めるホストは、自分で `aria-describedby` を設定し、ヒントのラッパーを包んで ID を与えなければなりません。コンポーネントは ID を描画しないからです。
- テキストはスタイルによってのみ控えめになるので、文はアクセシビリティツリーに全力で残ります。控えめにするのは視覚的な扱いで、公開の決定ではありません。
- エラーやステータスのチャネルとして使わないでください。ライブリージョンがないので、そこに入れ替えられたメッセージは通知されません。検証のフィードバックはフィールド自身のエラーのサーフェスに属します。
- 1 つの内容という契約は、ホストが誤って `<button>` を入れてそれが動作として通知されることを期待できないことも意味します。段落の中のボタンになってしまうからです。ブロックがコントロールを必要とするときは `SettingsSub` を求めてください。

## 関連コンポーネント

- [SettingsDialog](./settings-dialog.md) — この行がペインに注記する設定のウィンドウで、ヒントに控えめな書体を与える設定のスタイルシートを登録するコンポーネントです。
