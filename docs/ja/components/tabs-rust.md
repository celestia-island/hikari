---
title: タブ（Rust 版）
icon: panel-top-bottom-dashed
component:
  layer: layer2
  group: menus-tabs
  order: 20
  rust: Tabs
  rust_parts: [TabPane]
---

# Tabs (Rust)

`Tabs` は Rust クレートの古いタブのコンテナです。`.hk-tabs` のボックスで、`.hk-tabs-nav` がトリガーとインクのバーを保持し、`.hk-tabs-content` がパネルを保持します。`TabPane` はトリガー 1 つとパネル 1 つを提供する子です。このページは**Rust クレートのネイティブコンポーネント（ミラー以前のオリジナル）**を扱います。既存の Rust のページがビルドし続けられるようにするもので、新しい面では Vue の帯 [HkTabs](./tabs.md) を使ってください。

`TabPane` には自身のページがありません。駆動するコンテナとともにここで文書化します。

- 共有された名前が罠です。[HkTabs](./tabs.md) とその Rust のミラー `SegmentedTabs` が現在の組です（`tablist` / `tabpanel` の意味論、スライドするピルのインジケーター、矢印キーの移動）。この `Tabs` は無関係な古い Rust のコンポーネントで、**Vue にこれをミラーするものはありません**。この形を描画する `HkTabs` の変種は存在しません。
- 宣言されているが空の `TabPosition` の変種（`Right` / `Bottom` / `Left`）はクラス名を変えるだけで、`on_change` は決して呼ばれません。この面は動くスイッチではなく静的なコンテナです。どちらかに頼る前に第 2 節と第 3 節を読んでください。
- すでにこの形を描画している Rust のページを移行しているあいだは使ってください。新しい組は Vue 側では [HkTabs](./tabs.md) で、その Rust のミラー `SegmentedTabs` はセグメント化された変種だけをカバーします。

## インポート

```rust
use hikari_components::*;          // Tabs, TabPane, TabPosition
use hikari_components::prelude::*; // TabsProps, TabPaneProps, rsx!, VNode
```

どちらも通常の関数 `Tabs(TabsProps { … })` と `TabPane(TabPaneProps { … })` です。`TabsProps` と `TabPaneProps` は prelude にあり、`TabPosition` はありません。`rsx!` の中ではどのプロップも省略できます。`default_active` のデフォルトは `""`、`tab_position` は `TabPosition::Top`、`animated` は `true`、`class` / `children` は空文字列 / 空の vnode です。実際には 2 つの要素のスロットは必須です。`Tabs` は `children` に `#[default]` を持たないので、`rsx!` の子ブロックを **bare で**（`children: rsx! { … }`）、`Some(…)` で包まずに与えてください。

**このコンポーネントの Rust の例は doc のゲートを通れません。** `Tabs` は `props.children` を**2 度**描画し（`.hk-tabs-nav-list` の中に 1 度、`.hk-tabs-content` の中に 1 度）、各 `TabPane` は `Tabs` が提供するコンテキストから自分のアクティブのフラグを読みます。フェンスは 1 つのコンポーネントの本体と、その後の単一の `render_to_html()` に包まれます。フェンスが組み立てる `TabPane` は、`Tabs` がコンテキストを提供する前に構築され（`#[component]` は VNode を組み立てるときに本体を実行します）、そこで panic します。

```
thread 'main' panicked at packages/components/src/navigation/tabs.rs:134:54:
TabsContext not found
```
その報告の中の `:134:54` は rustc 自身の出力です。列はメッセージの文字列ではなく `expect(` の呼び出しの開始を指しています。


両方の半分は単独で描画できます（子を空にした `Tabs`、`provide_context(Signal::new(…))` を渡した `TabPane`）。しかしフェンスで両者を入れ子にするには、子を構築する前に signal を手で seed する必要があり、それはこのコンポーネントの自然な流れが決して作らない形です。したがってこのページはクレートネイティブのコンポーネントのフェンスを**持ちません**。呼び出しの形と生成されるマークアップは、下の散文とインラインのコードで説明します。

## コンテナが描画するもの

`Tabs` はルートに 1 つのクラスリストを書きます。`hk-tabs`、位置のクラス（`hk-tabs-top` / `hk-tabs-right` / `hk-tabs-bottom` / `hk-tabs-left`）、`animated` が真なら `hk-tabs-animated`、そして `class` です。それ以外でプロップから導かれるものはありません。

その中には固定された順序で 2 つの子があります。

- `.hk-tabs-nav` は `.hk-tabs-nav-list[role="tablist"]`（その子は**再び** `props.children` です）と `.hk-tabs-ink-bar` を保持します。インクのバーはリテラルの `transform: translateX(...)` を運びます。プレースホルダーの文字列がそのまま通されるので何も配置せず、Rust には計測のパスがありません。
- `.hk-tabs-content` は `role="tabpanel"` を持ち、もう一度 `props.children` を持ちます。

内容の領域が nav と同じ子のリストであるため、ペインが `TabPane` である `Tabs` は、すべてのペインのトリガーの組とすべてのペインの本体を**両方の**領域に持ちます。コンテナの中にペインごとの表示の規則はありません。ペインの開閉を決めるのは `TabPane` 自身の `aria-hidden` / アクティブのクラスだけで、内容の領域は `children` が生んだものを何でも描画します。パネルをちょうど 1 つ見せたいなら、2 つの領域は自分でレイアウトしてください。

## `TabPane` と、それが必要とするコンテキスト

`TabPane` は自己充足的ではありません。`use_context::<Signal<String>>()` を呼び、何も提供していなければ **panic** します。

```
thread 'main' panicked at packages/components/src/navigation/tabs.rs:134:54:
TabsContext not found
```

そのコンテキストを提供するのは `Tabs` だけで、しかも `Tabs` 自身が描画しているあいだに限られます。したがって意図された呼び出しの形は、描画中の `Tabs` の直接の子としての `TabPane` です。`TabPane` を単独で置くことも、コンテナ自身の描画より前に評価することもできません。`Tabs` は `default_active` からシグナルを seed し、二度と書き込まないので、アクティブなペインは**マウント時の定数**です。外から見えるタブを変える方法はなく、変化を報告するイベントもありません。

ペインは 1 つのフラグメントに 2 つのノードを描画します。

- `div.hk-tabs-tab[role="tab"]` で、`data-key` が `item_key`、`aria-selected` がアクティブかどうか、`aria-disabled` が `disabled`、必要に応じて `hk-tab-active` / `hk-tab-disabled` のクラス、`icon` を包む任意の `span.hk-tabs-tab-icon`、`tab` を持つ `span.hk-tabs-tab-label` を備えます。
- `div.hk-tabs-tabpane[role="tabpanel"]` で、`data-key`、アクティブでないときは `aria-hidden` が `"true"`、`hk-tabpane-active` / `hk-tabpane-inactive` のクラスを備え、`children` は**アクティブなあいだだけ**描画されます（非アクティブなペインの本体は要素の内側の空の vnode です）。

`item_key` はコンテナの `default_active` と素の文字列として比較されます。それは同時にペインの唯一の識別子でもあるので、キーを共有する 2 つのペインは同時にアクティブになります。

意図された呼び出しの形は、コンテナにそのプロップ（`default_active`、`tab_position`、`animated`、`class`、`on_change`）を与え、ペインを保持する **bare の** `children` ブロックを 1 つ置くものです。各ペインは `item_key`、`tab`、`disabled`、`icon`、bare の `children` ブロック、`class` を運びます。

## 動かないプロップ

`TabPosition::Right` / `Bottom` / `Left` はルートの位置のクラスだけを変えます。nav はスタイルシートが位置のクラスから作るものになり、インクのバーは常に空で、内容の領域は常に nav に従うので、3 つの変種はレイアウトではなくクラス名で異なります。

`animated` も同様に `hk-tabs-animated` を加えるか外すだけです。ここの Rust のコードはインクのバーを読むこともペインを計測することもありません。`on_change` は宣言され、決して呼ばれません。どちらのコンポーネントもそれを何にも配線しておらず、そもそも選択は変えられません（上記を参照）。

`TabPane::icon` は自由な `Element` で、与えられたとおりに 16px 程度のアイコンのセルに包まれます。グリフは望むサイズで描画してください。`disabled` は `aria-disabled` とクラスには届きますが、本物の `disabled` 属性には届きません。トリガーは `div` なので、フォーカス可能でクリックできそうなまま残り、押下を抑止するものはありません。

<!-- api:start -->
## API

### Rust

**プロップ** — `Tabs`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `default_active` | `String` | `""` | — |
| `tab_position` | `TabPosition` | `TabPosition::Top` | — |
| `animated` | `bool` | `true` | — |
| `class` | `String` | `""` | — |
| `children` | `Element` | `(empty)` | — |
| `on_change` | `Option<EventHandler<String>>` | `None` | — |


**プロップ** — `TabPane`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `item_key` | `String` | `""` | — |
| `tab` | `String` | `""` | — |
| `disabled` | `bool` | `false` | — |
| `icon` | `Option<Element>` | `None` | — |
| `children` | `Element` | `(empty)` | — |
| `class` | `String` | `""` | — |

<!-- api:end -->

## アクセシビリティ

- 2 つのロールはこの面の良い部分です。nav は `role="tablist"` を運び、各 `TabPane` が `data-key` と `aria-selected` を持つ `role="tab"` を提供し、その本体は非アクティブのあいだ `aria-hidden` を持つ `role="tabpanel"` です。視覚的な状態がコンテナに駆動されていなくても、スクリーンリーダーはこのパターンを得ます。
- **名前が欠けています。** tablist に `aria-label` はなく、各タブに `id` / `aria-controls` もなく、パネルに `aria-labelledby` もありません。どちらの側もタブをそのパネルに結び付けないので、支援技術はパターンの 2 つの半分を接続できず、複数の帯があるページは名前のない `tablist` を複数生みます。
- **無効は無効ではありません。** `disabled` は `div[role="tab"]` に `aria-disabled` を書きますが、ネイティブの `disabled` も `tabindex` の管理もハンドラーもないので、状態は通知されますが強制されません。
- **キーボードで操作できるものはありません。** ロールを持つ `div` はネイティブの活性化を運びません。矢印キーの走査も、ロービング `tabindex` も、フォーカスの管理もありません。ホストが挙動を足さない限り帯は不活性で、しかもホストは動く選択のモデルなしにはそれを足せません。このコンポーネントにはそれがないからです。
- **重複した内容。** 同じ子が両方の領域に描画されるので、コンテナが設計どおりに使われるとパネルがドキュメントに 2 度現れます。これに基づくページを出荷する前に DOM のタブとパネルを数えてください。

## 関連コンポーネント

- [HkTabs](./tabs.md) — 現在の帯で、Vue 側にあり、セグメント化された変種にはその Rust のミラー `SegmentedTabs` があります。
- [Menu (Rust)](./menu-rust.md) — 同じファミリーの兄弟のクレートネイティブコンテナです。同じ時代で、同じように Vue の名前からずれています。
- [AdaptiveTabs](./adaptive-tabs.md) — 狭い画面でもオプションに到達できるままでなければならないタブバーの、現在の答えです。
