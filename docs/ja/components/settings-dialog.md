---
title: 設定ダイアログ
icon: settings
component:
  layer: layer3
  group: onboarding-system
  order: 680
  vue: HkSettingsDialog
  rust: SettingsDialog
---

# SettingsDialog

`HkSettingsDialog` は古典的な設定ウィンドウです。[Modal](./modal.md) で、本体はセクションの項目の左のレールと、アクティブなセクションの内容を示す右のペインからなり、フレームの高さが安定しているのでモーダル自身のスクロールバーがペインのものと競合しません。`SettingsBody` の薄いラッパーです。本体はページにマウントでき、ダイアログは同じ本体をウィンドウの中に入れたものです。ペインに入る 2 つの内容の部品は `SettingsGroup` と `SettingsSub` で、コントロールの下の控えめな説明の行には `SettingsHint` を使います。

- 設定に複数のセクションがあり、ユーザーが下のページを失わずにそれらの間を移動する必要があるときに使います。単一のフォームはプレーンなモーダルです。設定の*サーフェス*がこれです。
- 768px 未満では同じ外装が、ペインの上のセクションのタブの上部ストリップに反転します。電話で設定の**ページ**を求めるホストは、`SettingsBody` を自前のルートで描画し、そこではこのダイアログをマウントしません。
- Rust のミラーは `theme::` のコンポーネントです。`SettingsDialog`、`SettingsBody`、`SettingsGroup`、`SettingsSub`、`SettingsHint` はすべて `hikari_components::theme` のメンバーで、インポートのセクションがフェンスの中でそれが何を要するかを正確に綴ります。

## インポート

```tsx
import {
  HkSettingsDialog,
  HkSettingsBody,
  HkSettingsGroup,
  HkSettingsSub,
  HkSettingsHint,
  type HkSettingsSection,
} from "@celestia-island/hikari";
```

```rust
use hikari_components::prelude::*; // SettingsDialogProps, SettingsSection, SettingsBodyProps, SettingsGroupProps
use tairitsu_vdom::{VElement, VNode, VText}; // wrappers, fragments and text nodes
```

Vue のバレルはファミリー全体と `HkSettingsSection` の形をエクスポートします。綴りが重要なのは Rust 側です。プレリュードにあるのは**プロップ**の型（`SettingsDialogProps`、`SettingsBodyProps`、`SettingsGroupProps`、…）で、コンポーネント自体は `theme::` にあり、完全修飾のパスでのみ到達できます。このツリーに対して代替の綴りをコンパイルすると次のようになります。

- `use hikari_components::theme::SettingsDialog;` の後の `rsx! { SettingsDialog { … } }` → `error: could not find SettingsDialog in this scope` です。マクロはコンポーネントのブロックをプレリュードを通じて解決し、プレリュードが公開するのは `SettingsDialogProps` だけで `SettingsDialog` という名前のものはありません。
- `rsx! { theme::SettingsDialog { … } }` と `use hikari_components::theme as th;` + `th::SettingsDialog` → `::` の位置に `error: unexpected token` になります。ブロックは裸の識別子を取ります。
- すべての例が開幕に使う包括的な `use hikari_components::*;` に、後からの `use` は勝てません。そのためどの別名も再インポートもこれを直しません。

コンパイルできる形は呼び出しです。`hikari_components::theme::SettingsDialog(hikari_components::theme::SettingsDialogProps { … })` を `VNode` を返すヘルパーの中で呼び、ヘルパーを要素の `{expr}` の子として埋め込みます。`SettingsSection` はクレートのルートで再エクスポートされるプレーンなデータの構造体で、パスを必要としません。

## ウィンドウ、レール、フレームの高さ

`open` は `false` のデフォルトで制御され、閉じている間は空の vnode を描画します。✕ とオーバーレイの押下は `on_open_change(false)` で戻ってきます。`width` は設定の標準の `58rem` がデフォルトで、`height` はペインがその中でスクロールする**安定した外装**を記述します。デフォルトの `calc(70vh - 6.5rem)` はタイトルバーとパディングを考慮しており、ダイアログはそれを本体のルートの `--hk-settings-height` カスタムプロパティとして書き込みます。フレームの高さが安定しているので、モーダルの本体のスクローラーは休んだままで、唯一のスクロールバーはペインです。

`sections` はレールで、順序付きです。各項目は `key`（アクティブなセクションを追跡する同一性でもあります）、`label`、任意の `icon`、`disabled` のフラグを持ちます。着地のデフォルトは**最初の使用可能な**セクションで、無効なものは決して選ばれず、無効や不明なキーは決してアクティブになりません。ロックされたペインへのディープリンクは、死んだペインを開くのではなく最初の使用可能なセクションに着地します。ペインの内容は 1 つのスロットです。Vue は `slots[activeKey]` を描画するので、ホストはセクションのキーごとに 1 つのレンダラーを供給します。Rust のミラーは単一の `children` の要素を取り、ホストがそれを切り替えます。そちらではアクティブなキーは制御されたプロップだからです。

```hikari rust
fn settings_window() -> VNode {
    let sections = vec![
        hikari_components::theme::SettingsSection {
            key: "appearance".to_string(),
            label: "Appearance".to_string(),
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
    let dialog = hikari_components::theme::SettingsDialog(hikari_components::theme::SettingsDialogProps {
        open: true,
        title: "Settings".to_string(),
        sections,
        children: tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new("Appearance controls")),
        ..Default::default()
    });
    tairitsu_vdom::VNode::Fragment(vec![dialog])
}
rsx! { div { {settings_window()} } }
```

```hikari tsx
import { HkSettingsDialog, type HkSettingsSection } from "@celestia-island/hikari";
import { ref } from "vue";

const sections: HkSettingsSection[] = [
  { key: "appearance", label: "Appearance" },
  { key: "network", label: "Network" },
  { key: "tokens", label: "Access tokens", disabled: true },
];
const section = ref("network");

export default () => (
  <HkSettingsDialog
    modelValue
    title="Settings"
    width="58rem"
    sections={sections}
    section={section.value}
    navLabel="Settings sections"
    onUpdate:modelValue={() => {}}
    onUpdate:section={(key: string) => { section.value = key; }}
    v-slots={{
      appearance: () => <p>Language, theme and density.</p>,
      network: () => <p>Proxy host and port.</p>,
      tokens: () => <p>Locked until the workspace is verified.</p>,
    }}
  />
);
```

`section` がバインドされていないとき、ミラーはレンダーごとにアクティブなキーを解決します。ここでは `appearance` です。`tokens` が無効で `network` は 2 番目にすぎないからです。無効な項目もレールに描画され、`disabled` と `aria-disabled` を運びますが、その押下は何もしません。

## セクションの状態、電話のストリップ、差分

選択はミラーでは `section` + `on_section_change` で、Vue では `v-model:section` で制御されます。レールの押下はキーを emit し、ホストがそれを書き戻します。ガードはどちらの側でも適用されるので、無効な項目はボタンをすり抜けた押下によっても選択できません。キーをバインドしないのは Vue では「内部状態」のモードです。ミラーではバインドされていない `section` は、レンダーごとに最初の使用可能なキーに再解決されるだけです。

`phone` は外装のレイアウトの分岐です。Vue は `useBreakpoint`（`window.innerWidth < 768`）からそれを導出し、リサイズでライブに反転します。ミラーにはブレークポイントのフックがなく、答えをホストから受け取ります。呼ぶべき純粋な規則は `settings_phone_layout(viewport_width)` です。電話ではデスクトップのレールが上部のストリップになり、ルートが `data-phone` 属性を得ます。スタイルシートの列のレイアウトがそれに鍵をかけます。デスクトップではその属性はまったくありません。

**[D]** ミラーの違いは、すべて今回のウェーブの「インスタンスごとの状態もタイマーもない」から下流にあります。`HkScrollContainer` のミラーがないので、レールとペインはスタイルシートのビューポートのリズムをインラインで運び、ネイティブのバーでスクロールします。ペインの入れ替えはモーフせずにハードカットし（`HkTransitionContainer` がありません）、ペインは切り替えで自身のスクロールをリセットしません。電話のストリップは `HTabs` にミラーがないので素の中央寄せのボタンの帯です。そして 1 つの `children` の要素が Vue のセクションごとのスロットのチャネルを置き換えます。ダイアログ自体は同じ委譲を保ちます。タイトル、`width`、`contentClass="hk-settings-host"` はミラーされた `Modal` に渡されます。

```hikari rust
fn settings_window_phone() -> VNode {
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
    let dialog = hikari_components::theme::SettingsDialog(hikari_components::theme::SettingsDialogProps {
        open: true,
        title: "Settings".to_string(),
        sections,
        section: Some("network".to_string()),
        nav_label: Some("Settings sections".to_string()),
        phone: true,
        height: "calc(100vh - 4rem)".to_string(),
        children: tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new("Network controls")),
        ..Default::default()
    });
    tairitsu_vdom::VNode::Fragment(vec![dialog])
}
rsx! { div { {settings_window_phone()} } }
```

```hikari tsx
import { HkSettingsDialog, HkSettingsGroup, HkSettingsSub, HkSettingsHint, type HkSettingsSection } from "@celestia-island/hikari";

const sections: HkSettingsSection[] = [
  { key: "network", label: "Network" },
  { key: "appearance", label: "Appearance" },
];

export default () => (
  <HkSettingsDialog
    modelValue
    title="Settings"
    height="calc(70vh - 6.5rem)"
    sections={sections}
    section="network"
    navLabel="Settings sections"
    onUpdate:modelValue={() => {}}
    onUpdate:section={() => {}}
    v-slots={{
      network: () => (
        <HkSettingsGroup title="Network">
          <p>Requests leave this workspace through one transport.</p>
          <HkSettingsSub title="Proxy">
            <HkSettingsHint>Applies to every outgoing request.</HkSettingsHint>
          </HkSettingsSub>
        </HkSettingsGroup>
      ),
      appearance: () => <p>Language, theme and density.</p>,
    }}
  />
);
```

電話のカードはセクションを `network` に固定し（バインドされ使用可能なキーなので最初の使用可能なもののデフォルトに勝ちます）、支援技術のためにナビゲーションを名付け、より高い外装を求めます。ダイアログについて他に何も変わりません。分岐はメディアクエリではなくホストの決定です。

## 内容の部品：Group、Sub、Hint

3 つの語彙のコンポーネントは意図的に愚直です。`SettingsGroup` は任意の `h3` のタイトルを持つ `section` で、コントロールの組が住むカードです。`SettingsSub` はそのカードの中のタイトルのあるブロックのための、任意の `h4` のタイトルを持つ `div` です。`SettingsHint` はコントロールの下の 1 つの控えめな文のための `p` です。タイトルはテキストでは任意です。Vue はタイトルが偽値のときに見出しのノードを飛ばし、ミラーは文字列が空のときに飛ばします。空文字列はどちらでも見出しを*まったく*描画しません。

どれも何も保存せずコンテキストも読まないので、任意のペインで、プレーンなページで、または文面が求める任意の順序で互いに入れ子にして使えます。ダイアログはそれらを要求しません（ペインのスロットが生み出すものを描画するだけです）が、それらを使うことが、設定のサーフェスをフォームの投棄ではなく設定のサーフェスに見せ続けることです。

```hikari rust
fn pane_content() -> VNode {
    let group = hikari_components::theme::SettingsGroup(hikari_components::theme::SettingsGroupProps {
        title: Some("Network".to_string()),
        children: tairitsu_vdom::VNode::Fragment(vec![
            hikari_components::theme::SettingsSub(hikari_components::theme::SettingsSubProps {
                title: Some("Proxy".to_string()),
                children: tairitsu_vdom::VNode::Fragment(vec![
                    hikari_components::theme::SettingsHint(hikari_components::theme::SettingsHintProps {
                        children: tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new(
                            "Applies to every outgoing request.",
                        )),
                    }),
                ]),
            }),
        ]),
    });
    tairitsu_vdom::VNode::Fragment(vec![group])
}
rsx! { div { {pane_content()} } }
```

```hikari tsx
import { HkSettingsGroup, HkSettingsSub, HkSettingsHint } from "@celestia-island/hikari";

export default () => (
  <div style={{ width: "360px" }}>
    <HkSettingsGroup title="Network">
      <HkSettingsSub title="Proxy">
        <HkSettingsHint>Applies to every outgoing request.</HkSettingsHint>
      </HkSettingsSub>
    </HkSettingsGroup>
  </div>
);
```

カードは、`children` プロップが上のウィンドウに運ぶのとまったく同じ内容です。「Network」というタイトルのグループ、「Proxy」というタイトルのサブブロック、その下のヒントです。入れ子は `VNode::Fragment` で行われます。3 つとも `children: Element` を取り、ミラーには兄弟の積み重ねのためのスロットの構文がないからです。

<!-- api:start -->
## API

### Vue

**プロップ**

| 名前 | 型 | デフォルト | 必須 |
| --- | --- | --- | --- |
| `modelValue` | `Boolean` | `false` | — |
| `title` | `String` | `""` | — |
| `width` | `String` | `"58rem"` | — |
| `sections` | `Array as PropType<HkSettingsSection[]>` | — | ✓ |
| `section` | `String` | `undefined` | — |
| `navLabel` | `String` | `undefined` | — |
| `height` | `String` | `"calc(70vh - 6.5rem)"` | — |

**イベント**

| イベント | ペイロード |
| --- | --- |
| `update:modelValue` | `boolean` |
| `update:section` | `string` |

### Rust

**プロップ** — `SettingsDialog`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `open` | `bool` | `false` | Controlled open state (Vue: `modelValue`). |
| `title` | `String` | `""` | Modal title (Vue default `""`). |
| `width` | `String` | `"58rem".to_string()` | Modal max-width (CSS value or HkModal preset; Vue default `"58rem"`). |
| `sections` | `Vec<SettingsSection>` | `[]` | Rail entries — passed through to the body. |
| `section` | `Option<String>` | `None` | Active section key (Vue: `v-model:section`). |
| `nav_label` | `Option<String>` | `None` | Accessible name for the rail navigation. |
| `height` | `String` | `"calc(70vh - 6.5rem)".to_string()` | Shell height — the stable frame the pane scrolls inside (Vue default `"calc(70vh - 6.5rem)"`). |
| `phone` | `bool` | `false` | Host-decided phone layout (forwarded to the body). |
| `children` | `Element` | `(empty)` | The ACTIVE section's pane content. |
| `on_open_change` | `Option<EventHandler<bool>>` | `None` | Fired when the user asks to close (Vue: `update:modelValue`). |
| `on_section_change` | `Option<EventHandler<String>>` | `None` | Fired when a rail entry is pressed (Vue: `update:section`); the host writes the key back into `section`. |

<!-- api:end -->

## アクセシビリティ

- ウィンドウはミラーされた `Modal` です。`role="dialog"`、`aria-modal="true"`、タイトルからの `aria-label` です。ここでは `title` のデフォルトが空文字列なので、1 つ渡してください。タイトルのない設定ウィンドウはアクセシブル名を持ちません。
- デスクトップのレールは `<nav>` で、`nav_label`（ハードコードされた文字列ではなくプロップです）からアクセシブル名を取るので、スクリーンリーダーは匿名のナビゲーションのリージョンではなく「Settings sections」として通知します。ラベルがなければランドマークではありますが名前はありません。
- レールの項目は本物の `<button type="button">` の要素です。アクティブなものは `aria-current="true"` を運び、無効なものは `disabled`、`aria-disabled="true"`、早期に返る押下のハンドラーを運ぶので、通知され、存在し、起動できません。ラベルはボタンのテキストで、アイコンは `aria-hidden` のスパンに座ります。
- 着地のデフォルトは最初の*使用可能な*セクションなので、キーボードユーザーが着くペインは決して死んだものではありません。無効や不明なキーへのディープリンクも、ロックされたペインを見せるのではなく同じ最初の使用可能なセクションに解決されます。
- 電話ではナビゲーションはペインの上の同じボタンのストリップになります。分岐は配置とそれに続くパネルによって通知され、`data-phone` 属性は表示のためだけのものです。
- 3 つの内容の部品は `section > h3`、`div > h4`、`p` を描画します。それらはペンに見出しのアウトラインを与え、長い設定ペインをナビゲート可能にするのはそれです。タイトルを保ち、スタイル付きのテキストに平坦化しないでください。

## 関連コンポーネント

- [Modal](./modal.md) — このダイアログが幅、✕、オーバーレイの押下、Escape、フォーカスの仕組みを委譲するウィンドウのフレームです。
