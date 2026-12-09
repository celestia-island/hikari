---
title: メニュー（Rust 版）
icon: square-menu
component:
  layer: layer2
  group: menus-tabs
  order: 40
  rust: Menu
  rust_parts: [MenuItem, SubMenu]
---

# Menu (Rust)

`Menu` は Rust クレートの古いメニューのコンテナです。`<ul role="menu">` で、クラスリストはパレットから来る（`hk-menu` に、インライン / モード / コンパクト / ポップオーバーのマーカーが付きます）もので、子は行です。`MenuItem` は 1 つの行で、`SubMenu` は折りたたみ可能な行のグループです。このページは**Rust クレートのネイティブコンポーネント（ミラー以前のオリジナル）**を扱います。既存の Rust のページがビルドし続けられるようにするもので、新しい面では Vue のメニュー [HkMenu](./menu.md) を使ってください。

`MenuItem` と `SubMenu` には自身のページがありません。文脈を与えるコンテナとともにここで文書化します。

- 共有された名前が罠です。[HkMenu](./menu.md) はドロップダウンの面の上に組まれた Vue 専用のカスケードメニューで、この `Menu` は独自の行のコンポーネントを持つインラインの Rust のリストであり、**Vue にこれをミラーするものはありません**。
- すでにこの形（常に見えている静的なアクションやリンクのリスト）を描画している Rust のページを移行しているあいだは使ってください。トリガーから開くメニューには Vue の [HkMenu](./menu.md) を、自身の行を持たないメニューのコンテナには現在の [MenuPanel](./menu-panel.md) を使ってください。
- 生きたメニューが必要とする副次的な状態（どの行がアクティブか、どのグループが開いているか）はこれらのコンポーネントの内側に閉じ込めてあり、ホストはどれも見られません。選択に依存する前に第 3 節を読んでください。

## インポート

```rust
use hikari_components::*;          // Menu, MenuItem, SubMenu, MenuMode, MenuItemHeight
use hikari_components::prelude::*; // MenuProps, MenuItemProps, SubMenuProps, rsx!, VNode, Icon, MdiIcon
```

どれもプロップの構造体を取る通常の関数です。`Menu(MenuProps { … })`、`MenuItem(MenuItemProps { … })`、`SubMenu(SubMenuProps { … })` です。3 つのプロップの構造体は prelude にあり、`MenuMode` と `MenuItemHeight` はありません。`MenuItem::height` と `SubMenu::height` を除き、すべてのフィールドにデフォルトがあります。この 2 つは `#[default]` を宣言しないので、行の `rsx!` ブロックは高さ（`MenuItemHeight::Default` か 2 つの密度の変種のどちらか）を名指しする必要があります。

`Menu` と `SubMenu` はどちらも `children` の要素を取ります。`Menu` と `SubMenu` のどちらでも**bare で**（`children: rsx! { … }`）書いてください。どちらかを `Some(…)` で包むと型エラーになります。

コンテナ、モード、密度

`Menu` はその `<ul>` に 1 つのクラスリストを組み立てます。`hk-menu`、`inline` のときは `hk-menu-inline`、モードのクラス（デフォルトは `hk-menu-vertical`、`MenuMode::Horizontal` では `hk-menu-horizontal`）、`compact` のときは `hk-menu-compact`、`in_popover` のときは `hk-menu-popover`、そして `class` です。`<ul>` は `role="menu"` を運び、`children` をそのまま描画します。コンテナは行も区切りも見出しも自分では加えません。

`default_active` はどの行も読まないシグナルを seed し、`mode` と `compact` は 2 つの見た目のスイッチで、`glow` / `in_popover` は `MenuItem` が読むコンテキストを通って流れるだけです（下を参照）。`on_select` は宣言され、決して呼ばれません。どの行もそれに選択を報告しません。

```hikari rust
rsx! {
    div { style: "display:flex;gap:24px;align-items:flex-start",
        Menu {
            default_active: "inbox".to_string(),
            inline: true,
            children: rsx! {
                MenuItem {
                    item_key: "inbox".to_string(),
                    icon: Some(rsx! { Icon { icon: MdiIcon::Mail, size: 16 } }),
                    children: rsx! { span { "Inbox" } },
                }
                MenuItem {
                    item_key: "starred".to_string(),
                    icon: Some(rsx! { Icon { icon: MdiIcon::Star, size: 16 } }),
                    children: rsx! { span { "Starred" } },
                }
                MenuItem {
                    item_key: "snoozed".to_string(),
                    disabled: true,
                    children: rsx! { span { "Snoozed" } },
                }
            },
            glow: true,
        }
        Menu {
            mode: MenuMode::Horizontal,
            compact: true,
            children: rsx! {
                MenuItem { item_key: "file".to_string(), children: rsx! { span { "File" } } }
                MenuItem { item_key: "edit".to_string(), children: rsx! { span { "Edit" } } }
            },
            in_popover: true,
        }
    }
}
```

行: `MenuItem` と `SubMenu`

`MenuItem` は `li.hk-menu-item[role="menuitem"]` を描画し、`data-key` が `item_key`、（標準ではない）属性 `aria_disabled` が `"true"` / `"false"` の無効フラグ、クリックのハンドラーを備え、その中に `div.hk-menu-item-inner` が `icon` を包む任意の `span.hk-menu-item-icon` と `children` を包む `span.hk-menu-item-content` を保持します。`class` は行自身のクラスに付加され、`height` は `hk-menu-height-default` / `-compact` / `-extra-compact` のどれかを加えます。

行のクリックは無効でないときにだけ実行されます。マウスイベントを伴って `onclick` を呼び、次に、その行が `request_close` を持つ `Menu` の中にあればその閉じるコールバックを呼びます。それが行が参加する唯一のメニュー階層の挙動で、ポップオーバーのためです。ポップアップの中で押された行はポップアップを閉じます。

`SubMenu` は `li.hk-menu-submenu[role="none"]` を描画し、`data-key`、タイトルの帯、入れ子の `<ul role="menu">` を備えます。タイトルの帯は（ボタンではない）`div` で、高さのクラス、同じ `aria_disabled` 属性、任意のアイコン、`title` を持つ `span`、開いているときは下、閉じているときは右を指す `Arrow` のグリフを運びます。タイトルの押下は、グループが無効でない限り `default_expanded` から seed されたシグナルを切り替えます。入れ子のリストの可視性はインラインで書かれ、`display: block` / `none`、`opacity` 1 / 0、`translateX(0)` / `translateX(-8px)`、それに固定の `padding-left: 1em` で、その `aria-hidden` は開閉の状態に従います。

`item_key` と `level` は運ばれますが、レイアウトのために読まれることはありません。入れ子は `level` ではなくホストの `children` です。

```hikari rust
rsx! {
    div { style: "display:grid;gap:24px;width:280px",
        Menu {
            children: rsx! {
                MenuItem {
                    item_key: "profile".to_string(),
                    height: MenuItemHeight::Default,
                    children: rsx! { span { "Profile" } },
                }
                MenuItem {
                    item_key: "api".to_string(),
                    height: MenuItemHeight::Compact,
                    children: rsx! { span { "API keys" } },
                }
                SubMenu {
                    item_key: "more".to_string(),
                    title: "More".to_string(),
                    children: rsx! {
                        MenuItem { item_key: "archive".to_string(), children: rsx! { span { "Archive" } } }
                        MenuItem { item_key: "trash".to_string(), children: rsx! { span { "Trash" } } }
                    },
                }
            },
        }
        Menu {
            compact: true,
            children: rsx! {
                MenuItem {
                    item_key: "dense".to_string(),
                    height: MenuItemHeight::ExtraCompact,
                    children: rsx! { span { "Extra compact row" } },
                }
            },
        }
    }
}
```

`default_expanded` のデフォルトは `false` なので、上のどちらのグループも入れ子のリストを閉じた状態で描画します。行を見るには `true` にしてください（次の例の最初のグループがそうしています）。閉じ直すのはユーザーの押下で、スナップショットはそれを実行しません。

ホストが到達できない状態

3 つの状態がこれらのコンポーネントの内側にあり、公開されていません。

- **開いているグループ。** `SubMenu` は自身のシグナルを所有し、押下がそれを反転させても新しい値を報告するものはありません。ホストはグループが開いているかを読めず、外から開けず、選択を永続化もできません。
- **選択。** `Menu::default_active` はどの行も読まないシグナルを seed し、`MenuItem` には `active` プロップもアクティブのクラスもありません。どの行も選択されて見えることはありません。`on_select` は決して呼ばれないので、ホストは「現在の行」についての独自の考えを持ち、`class` か行の `children` で描く必要があります。
- **グロー。** `MenuItem::glow` と `Menu::glow` / `Menu::in_popover` が行を `Glow` の飾りで包むかを決めます。`should_glow` は行自身のフラグ OR（メニューがポップオーバーの中にあり、かつメニューのグローが有効）です。`SubMenu` のタイトルは常にグローのラッパーを通り、そのラッパーは `MenuItem` のラッパーが設定する `block` のフラグも落とすので、2 つのラッパーはまったく同じ形ではありません。

`request_close` はメニュー上の `Callback<()>` で、有効なすべての `MenuItem` が自身のハンドラーの後に呼びます。`SubMenu` はそれを読むことも下へ渡すこともないので、グループの中の行はメニューを閉じません。

```hikari rust
rsx! {
    div { style: "display:grid;gap:24px;width:280px",
        Menu {
            children: rsx! {
                SubMenu {
                    item_key: "open".to_string(),
                    title: "Open by default".to_string(),
                    default_expanded: true,
                    children: rsx! {
                        MenuItem { item_key: "child".to_string(), children: rsx! { span { "A nested row" } } }
                    },
                }
                SubMenu {
                    item_key: "shut".to_string(),
                    title: "Shut by default".to_string(),
                    default_expanded: false,
                    children: rsx! {
                        MenuItem { item_key: "hidden".to_string(), children: rsx! { span { "Hidden until pressed" } } }
                    },
                }
            },
        }
        Menu {
            in_popover: true,
            glow: true,
            request_close: Some(Callback::new(|_unit: ()| {})),
            children: rsx! {
                MenuItem {
                    item_key: "logout".to_string(),
                    glow: true,
                    children: rsx! { span { "Log out" } },
                }
            },
        }
    }
}
```

2 つのグループは `default_expanded` だけが異なります。1 つ目は入れ子のリストを `display: block` で描画し、2 つ目は `display: none` と `aria-hidden="true"` で描画します。そのフラグが違いのすべてで、アニメーションも計測もありません。

<!-- api:start -->
## API

### Rust

**プロップ** — `Menu`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `default_active` | `String` | `""` | — |
| `inline` | `bool` | `false` | — |
| `mode` | `MenuMode` | `MenuMode::Vertical` | — |
| `compact` | `bool` | `false` | — |
| `class` | `String` | `""` | — |
| `children` | `Element` | `(empty)` | — |
| `on_select` | `Option<EventHandler<String>>` | `None` | — |
| `in_popover` | `bool` | `false` | — |
| `glow` | `bool` | `false` | — |
| `request_close` | `Option<Callback<()>>` | `None` | — |


**プロップ** — `MenuItem`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `item_key` | `String` | `"".to_string()` | — |
| `disabled` | `bool` | `false` | — |
| `icon` | `Option<Element>` | `None` | — |
| `children` | `Element` | `VNode::empty()` | — |
| `class` | `String` | `"".to_string()` | — |
| `level` | `u32` | `0` | — |
| `height` | `MenuItemHeight` | `MenuItemHeight::Default` | — |
| `onclick` | `Option<EventHandler<MouseEvent>>` | `None` | — |
| `glow` | `bool` | `false` | — |


**プロップ** — `SubMenu`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `item_key` | `String` | `""` | — |
| `title` | `String` | `""` | — |
| `icon` | `Option<Element>` | `None` | — |
| `disabled` | `bool` | `false` | — |
| `default_expanded` | `bool` | `false` | — |
| `level` | `u32` | `0` | — |
| `height` | `MenuItemHeight` | `MenuItemHeight::Default` | — |
| `children` | `Element` | `(empty)` | — |
| `class` | `String` | `""` | — |

<!-- api:end -->

## アクセシビリティ

- コンテナは本物の `ul[role="menu"]`、各 `MenuItem` は `li[role="menuitem"]`、`SubMenu` はタイトルの帯と入れ子の `ul[role="menu"]` を包む `li[role="none"]` です。ロールは揃っていますが、それらが約束する挙動を実装するものはありません。矢印キーの移動も、ロービング `tabindex` も、`aria-activedescendant` も、フォーカスの管理も、Menu キーの扱いもありません。キーボードのユーザーが行に到達できるのはホストがフォーカス可能にしたときだけです。
- `SubMenu` のタイトルはボタンではなく `div` です。ロールも `tabindex` もキーボードの活性化もないので、グループはポインターでしか開けません。開閉の状態も通知されません。入れ子のリストは `aria-hidden` を運びますが、タイトルは `aria-expanded` を運ばず、`aria-controls` の対象にもなっていません。
- 無効のフラグは DOM に属性 **`aria_disabled`** として届きます。アンダースコアなのはレンダーがそのように書くからで、支援技術は `aria-disabled` をまったく見ません。行のクリックのハンドラーはフラグを確認しますが、要素はフォーカス可能なままで、DOM の中で状態をスクリーンリーダーに述べるものはないので、無効な行は視覚的に淡くなるだけで、それ以外は何も言いません。
- `SubMenu` のタイトルの中の矢印のグリフは `aria-hidden` のないインライン SVG なので、スクリーンリーダーがそこで止まって何も読み上げないことがあります。
- グローのラッパーは、行がグローするときに `li` とその内容のあいだに `div` を挿入します。それは見た目だけですが、ホストが `:first-child` 型のセレクターで行をスタイルするときは、勘定に入れるべき要素が 1 つ増えることになります。

## 関連コンポーネント

- [HkMenu](./menu.md) — 現在のメニューの Vue 側です。カスケードするポップアップか、インラインのサイドバーの変種で、このコンポーネントのミラーではありません。
- [MenuPanel](./menu-panel.md) — リストが素の、常に開いた行のパネルであるときの、今日の両言語のメニューのコンテナです。
- [MenuActionItem](./menu-action-item.md) — メニューのアクションの現在の行の文法で、アイコンのセルとこの面に欠けている状態を備えます。
- [NavItem](./nav-item.md) — 行が何であるかからその要素を選ぶナビゲーションの行で、リストがアクションではなくルートであるとき向けです。
