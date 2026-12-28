---
title: 設定本体
icon: settings-2
component:
  layer: layer3
  group: onboarding-system
  order: 681
  parent: settings-dialog
  vue: HkSettingsBody
  rust: SettingsBody
---

# SettingsBody

`HkSettingsBody` はウィンドウのない、セクション分けされた設定の外装です。セクションの項目の左のレールと、アクティブなセクションを示す右のペインからなり、ホストは自前のページ、ルート、ドロワーの中にマウントできます。`HkSettingsDialog` が [Modal](./modal.md) に包む部品なので、ページに埋め込まれたサーフェスとダイアログは 1 つの実装を共有します。ホストのチームがアプリごとに手で書いていた形（「古典的な設定ウィンドウ」の構造）は、いまでは 1 つのコンポーネントです。

- 設定が独自のページやルートに値するとき（電話の設定画面、ワークスペースの環境設定のページなど）に使います。ダイアログは誤ったコンテナでしょう。ウィンドウの中では代わりにダイアログをマウントしてください。この本体を独自のモーダルで包まないでください。
- 電話の構造はそれ自身のものです。ファミリーのブレークポイント未満ではレールが上部に移って横スクロールのストリップになり、ペインがそれに続くので、ページに埋め込まれた本体もダイアログと同じレスポンシブな外装を得ます。
- 内容について表示に徹しています。1 つのペインで、セクションごとの保存はありません。ペインに入るものの語彙は `SettingsGroup` / `SettingsSub` / `SettingsHint` です。

## インポート

```tsx
import { HkSettingsBody, type HkSettingsSection } from "@celestia-island/hikari";
```

```rust
use hikari_components::prelude::*; // SettingsBodyProps, SettingsSection, VNode, VText
use tairitsu_vdom::VElement;        // wrappers around the component call
```

`HkSettingsBody` は Vue のバレルからその名前と `HSettingsBody` で出荷され、`HkSettingsSection` の形も一緒に含まれます。Rust のミラーは **`theme::` のメンバー**です。`SettingsBodyProps` と `SettingsSection` はプレリュードが公開しますが、`SettingsBody` は公開しません。このツリーに対してコンパイルしたとき失敗する綴りは次のとおりです。

- `use hikari_components::theme::SettingsBody;` + `rsx! { SettingsBody { … } }` → `error: could not find SettingsBody in this scope` です。コンポーネントのブロックはプレリュードのプロップの集合に対して解決するからです。
- `rsx! { theme::SettingsBody { … } }`、および別名のモジュール（`use hikari_components::theme as th;` + `th::SettingsBody`）→ `::` の位置に `error: unexpected token` になります。ブロックは裸の識別子を求めます。

コンパイルが通る形（このページのすべてのフェンスが使うもの）は関数の呼び出しです。`VNode` を返すヘルパーの中の `hikari_components::theme::SettingsBody(hikari_components::theme::SettingsBodyProps { … })` を、手で組み立てた要素の `{expr}` の子として埋め込みます。すべての例を開幕させる包括的な `use hikari_components::*;` に後からの `use` が勝つことはないので、どの別名も失敗するどちらの形も修復しません。

## レール、セクション、選択

`sections` は必須で順序があります。各項目は `{ key, label, icon?, disabled? }` です。Vue の `icon` はコンポーネントでレールの中で 16px で描画され、ミラーの `icon` は `Option<Element>`（ホストが組み立てる vnode）です。tairitsu のスロットはレンダー関数ではなく要素だからです。無効な項目は描画されますが起動できません。

選択は制御されたチャネルです。Vue では `section` は `v-model:section` で、バインドすればホストが押下のたびに `update:section` を聞き、バインドしなければコンポーネントが状態を内部に保ちます。着地のデフォルトは**最初の使用可能な**セクションで、無効なものは決して選ばれません。Vue のウォッチャーは即時なので、すでに `section="network"` にディープリンクしてマウントする開幕側はそのデフォルトに勝ちます。無効や不明なキーは決してアクティブになりません。それらへのディープリンクはロックされたペインではなく最初の使用可能なセクションに着地します。

```hikari tsx
import { HkSettingsBody, type HkSettingsSection } from "@celestia-island/hikari";
import { ref } from "vue";

const sections: HkSettingsSection[] = [
  { key: "general", label: "General" },
  { key: "network", label: "Network" },
  { key: "tokens", label: "Access tokens", disabled: true },
];
const section = ref("network");

export default () => (
  <HkSettingsBody
    sections={sections}
    section={section.value}
    navLabel="Settings sections"
    onUpdate:section={(key: string) => { section.value = key; }}
  >
    {{
      general: () => <p>Language, theme and density.</p>,
      network: () => <p>Proxy host and port.</p>,
      tokens: () => <p>Locked until the workspace is verified.</p>,
    }}
  </HkSettingsBody>
);
```

```hikari rust
fn settings_body() -> VNode {
    let sections = vec![
        hikari_components::theme::SettingsSection {
            key: "general".to_string(),
            label: "General".to_string(),
            ..Default::default()
        },
        hikari_components::theme::SettingsSection {
            key: "network".to_string(),
            label: "Network".to_string(),
            ..Default::default()
        },
        hikari_components::theme::SettingsSection {
            key: "tokens".to_string(),
            label: "Access tokens".to_string(),
            disabled: true,
            ..Default::default()
        },
    ];
    let session_body = hikari_components::theme::SettingsBody(hikari_components::theme::SettingsBodyProps {
        sections,
        section: Some("network".to_string()),
        nav_label: Some("Settings sections".to_string()),
        children: tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new("Proxy host and port.")),
        ..Default::default()
    });
    tairitsu_vdom::VNode::Fragment(vec![session_body])
}
rsx! { div { {settings_body()} } }
```

2 つのカードは同じ扉を使います。バインドされたキーがペインを名付けます。Vue はセクションのキーごとに 1 つのレンダラーを供給し、本体が `slots[active]` を選びます。ミラーは単一の `children` の要素を取るので、Rust のホストはペインの内容を自分で切り替えます。そちらではキーは制御されたプロップなので、キーはすでにホストが所有しています。

## ペインとスクロールの契約

ペインは本体の唯一のスクローラーで、デスクトップのレールは独立してスクロールします。Vue は両方を `HkScrollContainer` として実装します。オーバーレイのスクロールバーの外装がネイティブのバーを置き換え、レールは選択のヒントに参加し（レールの帯の外にスクロールされたアクティブな項目が、ぼかした原色の縁を灯します）、セクションを切り替えるとペインを先頭にリセットします。半分スクロールされたペインに着くのは壊れたページに読めるからです。ダイアログの中では、モーダルの本体自身のスクローラーはホストが渡す高さの規則によって数学的に休ませられるので、スクロールバーはちょうど 1 つです。

電話の分岐はファミリーのブレークポイントで駆動されます。その下ではレールがタブの上部ストリップになり、端のフェードとともに横スクロールし、アクティブなタブを視野に保ち、同じ無効の状態を描画します。ペインはその下に小さな隙間をあけて座ります。ルートが `data-phone` を運ぶのはその分岐だけです。スタイルシートの列のレイアウトはその属性の有無に鍵をかけます。

**[D]** ミラーでは、レールとペインは `HkScrollContainer` を通さず（今回のウェーブにそのミラーはありません）スタイルシートのビューポートのリズムをインラインで運び、ネイティブのバーでスクロールします。ペインの入れ替えはモーフせずにハードカットし、ペインは切り替えで自身のスクロールをリセットしません。電話の分岐は（`settings_phone_layout(viewport_width)` が純粋な規則です）ライブに測られるのではなく `phone` プロップを通じてホストが決めます。電話のストリップは `HTabs` にミラーがないので素の中央寄せのボタンの帯です。これらが Rust のホストが対応しなければならない 4 つの差分で、それ以外はすべて（アクティブなセクションの解決、レールのクラス、`aria-current` / `aria-disabled` の属性）が 1 対 1 でミラーされます。

```hikari rust
fn settings_body_phone() -> VNode {
    let sections = vec![
        hikari_components::theme::SettingsSection {
            key: "general".to_string(),
            label: "General".to_string(),
            ..Default::default()
        },
        hikari_components::theme::SettingsSection {
            key: "network".to_string(),
            label: "Network".to_string(),
            ..Default::default()
        },
    ];
    let session_body = hikari_components::theme::SettingsBody(hikari_components::theme::SettingsBodyProps {
        sections,
        nav_label: Some("Settings sections".to_string()),
        phone: hikari_components::theme::settings_phone_layout(390),
        children: tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new("Language, theme and density.")),
        ..Default::default()
    });
    tairitsu_vdom::VNode::Fragment(vec![session_body])
}
rsx! { div { {settings_body_phone()} } }
```

カードは 390px のビューポートが電話かどうかを純粋なヘルパーに尋ねるので、ホストが開くときやリサイズのときに行うのと同じ決定が例に見えます。バインドされていない `section` はその後 `general`、最初の使用可能なキーに解決されます。

## 単体の埋め込みとダイアログ

本体はウィンドウなしで使えることを意図しています。ページの上では自身の外に何も所有しません（オーバーレイも高さの契約もありません）ので、どれだけ高く成長しうるかはホスト自身のレイアウトが決めます。`style` はミラーではルートの自由形式の文字列です（Vue では属性のフォールスルーで、ダイアログが `--hk-settings-height` を渡すのはそういう仕組みです）。ダイアログの寄与はまさにその高さです。デフォルトの `calc(70vh - 6.5rem)` がタイトルバーとパディングの余地を残す安定したフレームで、モーダルの本体は決してスクロールせず、ペインが常にスクロールします。

埋め込む前に知っておく価値のある Vue 側の仕組みがもう 1 つあります。本体は落ち着いたペインの入れ替えをファミリーのシートのプロトコルのイベント（`hk-stepflow-swap`）として転送し、`HkModal` がそれをフレームの再計測に変えます。ページの上ではモーダルの祖先が誰も聞かず、イベントはどこにも泡立ちません。無害ですが、短いセクションが高いセクションを開いたときにダイアログのシートが正しく成長する理由と、この本体の周りに自前のフレームを組むホストが自分で再計測しなければならない理由を説明します。

`nav_label` はデスクトップのレールのアクセシブル名です。ランドマークのためにも、同じ文字列を取る電話の並行するストリップのためにも、渡してください。

```hikari rust
fn embedded_body() -> VNode {
    let sections = vec![hikari_components::theme::SettingsSection {
        key: "general".to_string(),
        label: "General".to_string(),
        ..Default::default()
    }];
    let session_body = hikari_components::theme::SettingsBody(hikari_components::theme::SettingsBodyProps {
        sections,
        nav_label: Some("Workspace settings".to_string()),
        style: "height:360px".to_string(),
        children: tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new("Language, theme and density.")),
        ..Default::default()
    });
    tairitsu_vdom::VNode::Fragment(vec![session_body])
}
rsx! { div { {embedded_body()} } }
```

```hikari tsx
import { HkSettingsBody, type HkSettingsSection } from "@celestia-island/hikari";

const sections: HkSettingsSection[] = [{ key: "general", label: "General" }];

export default () => (
  <HkSettingsBody
    sections={sections}
    section="general"
    navLabel="Workspace settings"
    style={{ height: "360px" }}
  >
    {{ general: () => <p>Language, theme and density.</p> }}
  </HkSettingsBody>
);
```

埋め込まれたカードはダイアログの `--hk-settings-height` ではなく `style:` を通じて自身の高さを固定します。これがページに埋め込まれた本体が取る形です。箱はホストが、レールとペインは本体が所有します。

<!-- api:start -->
## API

### Vue

**プロップ**

| 名前 | 型 | デフォルト | 必須 |
| --- | --- | --- | --- |
| `sections` | `Array as PropType<HkSettingsSection[]>` | — | ✓ |
| `section` | `String` | `undefined` | — |
| `navLabel` | `String` | `undefined` | — |

**イベント**

| イベント | ペイロード |
| --- | --- |
| `update:section` | `string` |

### Rust

**プロップ** — `SettingsBody`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `sections` | `Vec<SettingsSection>` | `[]` | Rail entries, in rail order. |
| `section` | `Option<String>` | `None` | Active section key (Vue: `v-model:section`; `None` = unbound — the first usable section, re-resolved every render). |
| `nav_label` | `Option<String>` | `None` | Accessible name for the rail navigation. |
| `phone` | `bool` | `false` | Host-decided phone layout (see `settings_phone_layout` and the header deltas). |
| `style` | `String` | `""` | Host style for the root (the dialog's `--hk-settings-height` rides here; Vue's attribute fallthrough). |
| `on_section_change` | `Option<EventHandler<String>>` | `None` | Fired when a rail entry is pressed (Vue: `update:section`); the host writes the key back into `section`. |
| `children` | `Element` | `(empty)` | The ACTIVE section's pane content (Vue: the per-section slots — see the header deltas). |

<!-- api:end -->

## アクセシビリティ

- デスクトップのレールは `nav_label` で名付けられた `<nav>` です。プロップがなければナビゲーションのランドマークではありますが名前がなく、ページに複数のナビゲーションを持つ設定サーフェスは曖昧になります。電話ではストリップが同じ名前を取ります。
- 項目は本物の `<button type="button">` の要素です。アクティブなものは `aria-current="true"` を、無効なものは `disabled` と `aria-disabled="true"` を運び、そのハンドラーは emit する前に返ります。レールのアイコンは `aria-hidden` のスパンに座るので、ラベルが名前です。
- アクティブなセクションは最初の*使用可能な*項目に解決されるので、キーボードやスクリーンリーダーのユーザーが着くペインは決してロックされたものではなく、無効や不明なキーへのディープリンクも死んだペインを見せるのではなく同じ使用可能な項目に解決されます。
- ペイン自体はロールも名前も持ちません。ホストがそこに描画するものは見出し（`SettingsGroup` の `h3` が意図されたものです）で開くべきで、そうすれば内容が自身の構造を持ちます。
- Vue はセクションの切り替えでペインのスクロールをリセットし、アクティブな電話のタブを視野に保ちますが、ミラーはどちらもしません。Rust のサーフェスでペインを切り替えるホストは、自身のスクロール位置をリセットすべきです。
- 本体の中の何もボタンの `aria-current` の移動以外にセクションの変更を通知しません。変更を読み上げてほしいホストは、新しいペインの見出しにフォーカスを移すべきです。

## 関連コンポーネント

- [SettingsDialog](./settings-dialog.md) — この本体を包むウィンドウで、安定したフレームの高さとモーダルの閉じる契約が住んでいます。
