---
title: NavItem ナビ項目
icon: square-chevron-right
component:
  layer: layer2
  group: navigation
  order: 20
  vue: HkNavItem
  rust: NavItem
---

# NavItem

`HkNavItem` はナビゲーションリストの 1 行で、その行が*何であるか*から描画する要素を選びます。ページ内のアクションなら `<button>`、行き先なら `<a>`、子要素がフラグメントリンクであるアコーディオングループならそのグループです。3 つの枝は 1 つの行の文法（ライブラリのメニュー項目スタイルシートの寸法トークン）を共有するので、これらの行で作ったサイドバーは、各行がどこにリンクしていても高さ、アイコンセル、ホバーの塗りが単一のまま保たれます。

- 1 行は 1 つの行き先か 1 つのグループです。行を積み重ねてアプリのサイドバーにし、アクティブなルートを自動で設定し、navigate イベントを発行するバンドは [NavSidebar](./nav-sidebar.md) です。
- 行の積み重ねが入るスクロール可能なパネルは [Sidebar](./sidebar.md) です。このページが扱うのは行だけです。
- 末尾のシェブロンはライブラリアイコンセットの右シェブロンで、グループが開くと 4 分の 1 回転します。グループのコントロールは行そのものであって、独立した開閉ボタンではありません。

## インポート

```tsx
import { HkNavItem } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // NavItem, NavItemChild, NavItemKind
use hikari_components::prelude::*; // rsx!, VNode, Icon, MdiIcon, EventHandler, MouseEvent
```

Rust の形は通常の関数 `NavItem(NavItemProps { … })` です。`rsx!` の中ではどのプロップも省略できます。ミラーは Vue の `children` 配列プロップを `sub_items` に改名し（`children` はスロットの意味、つまり Vue の既定スロットを保ちます）、さらに 2 つの Vue 内部状態をプロップへ移しています。これが下の 3 番目の節の主題です。

## 行が描画する要素

枝は決まった順序で決まります。空でない子行リストが `to` に優先し、`to` が `href` に優先し、そのどれも持たない行は素のボタンになります。枝の違いはマークアップだけにとどまりません。

- `to` の枝は `active` の間 `aria-current="page"` を持ち、`href` の枝は持ちません。
- アンカーの枝はどちらも `click` を発行します。無効なアンカーは `href` の形を保ちつつ減光し、押下を飲み込みます（`aria-disabled` とスタイルシートのゲート）。一方、無効なボタンはネイティブの `disabled` 属性を持つので、Tab 順から外れます。
- グループの枝はボタンの周りにラッパーの `div` を描画し、子はグループが開いている間だけ存在します。

`to` / `href` はどちらもライブラリの URL 許可リストを通ります（`http:`、`https:`、`mailto:`、`tel:`、`/` で始まるパス、`#` フラグメント、`./` / `../` が通ります。それ以外は不活性な `"#"` になります）。例外は子行です。フラグメントはスキームを持てないので、常に同じドキュメント上の `#<child.id>` にリンクします。

```hikari tsx
import { HkNavItem } from "@celestia-island/hikari";
import { Cable, LayoutDashboard } from "lucide-vue-next";
import type { CSSProperties } from "vue";

const list: CSSProperties = { display: "grid", gap: "4px", maxWidth: "240px" };

export default () => (
  <div style={list}>
    <HkNavItem active to="/dashboard" v-slots={{ icon: () => <LayoutDashboard size={16} /> }}>
      Overview
    </HkNavItem>
    <HkNavItem href="https://example.com/docs">Docs</HkNavItem>
    <HkNavItem disabled v-slots={{ icon: () => <Cable size={16} /> }}>
      Connections
    </HkNavItem>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:4px;max-width:240px",
        NavItem {
            active: true,
            to: Some("/dashboard".to_string()),
            icon_slot: Some(rsx! { Icon { icon: MdiIcon::ViewDashboard, size: 16 } }),
            "Overview"
        }
        NavItem {
            href: Some("https://example.com/docs".to_string()),
            "Docs"
        }
        NavItem {
            disabled: true,
            icon_slot: Some(rsx! { Icon { icon: MdiIcon::SwapHorizontal, size: 16 } }),
            "Connections"
        }
    }
}
```

## アイコンとラベルのスロット

行の内容は 2 つのスロットで、それぞれ何かを持つときだけ独自の span で包まれます。先頭の字形用が `icon`、ラベル用が `default` です。アイコンセル（16px）とラベルの省略記号はスタイルシートが受け持つので、長い名前は行を広げるのではなく切り詰められます。

子行には独自の 3 つ目のセルがあります。インライン方向の終端へ寄せられた小さなピルである `badge` です。バッジは子行にのみ存在し（Vue では `NavItemChild` だけが読む場所です）、件数が必要なトップレベルの行は代わりにラベルスロットへ入れます。

Rust のミラーではアイコンはコンポーネントではなく型付きの `MdiIcon` で、`icon_slot: Some(empty_vnode())` は意図的に空のアイコンセルを保ちます。これはスロット関数が何も返さないときの Vue のスロット有無テストと同じ振る舞いです。

```hikari tsx
import { HkNavItem } from "@celestia-island/hikari";
import { FolderOpen, Layers } from "lucide-vue-next";
import type { CSSProperties } from "vue";

const list: CSSProperties = { display: "grid", gap: "4px", maxWidth: "240px" };

export default () => (
  <div style={list}>
    <HkNavItem
      children={[
        { id: "alpha", label: "Alpha", active: true, badge: "3" },
        { id: "beta", label: "Beta" },
      ]}
    >
      Environments
    </HkNavItem>
    <HkNavItem v-slots={{ icon: () => <FolderOpen size={16} /> }}>Exports</HkNavItem>
    <HkNavItem v-slots={{ icon: () => <Layers size={16} /> }}>A label long enough to be truncated by the row</HkNavItem>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:4px;max-width:240px",
        NavItem {
            sub_items: vec![
                NavItemChild { id: "alpha".to_string(), label: "Alpha".to_string(), active: true, badge: Some("3".to_string()), ..Default::default() },
                NavItemChild { id: "beta".to_string(), label: "Beta".to_string(), ..Default::default() },
            ],
            "Environments"
        }
        NavItem {
            icon_slot: Some(rsx! { Icon { icon: MdiIcon::BookOpen, size: 16 } }),
            "Exports"
        }
        NavItem {
            icon_slot: Some(rsx! { Icon { icon: MdiIcon::Layers, size: 16 } }),
            "A label long enough to be truncated by the row"
        }
    }
}
```

## アコーディオングループと、それを動かす 2 つの方法

Vue ではアコーディオングループの開閉状態は非公開です。コンポーネントが閉じた状態から始まる `expanded` ref を持ち、グループのボタンがそれを反転させ、子行がグループの内側に現れます。外から状態を読むことはできず、反転を報告するイベントもありません。ボタンの押下は `click` の emit にも届きません（行のハンドラーではなくグループ自身のハンドラーが走ります）。そのため、グループが開いているかを知る必要があるホストは、Vue ではこのコンポーネントからそれを得られません。独自の子リストでグループを再描画するか、独自のアコーディオンのマークアップを使います。

Rust のミラーはその状態をコンポーネントの内側に保てません（フレームワークのコンポーネント本体フックは描画スコープ付きです）。そこでフラグを制御プロップとして公開します。`expanded` はグループを開いて描画するかどうかを示し、押下は*これから取る*値（`!expanded`）で `on_toggle` を呼びます。ホストがフラグを保持し、それを渡し戻します。同じ制約からさらに 2 つのミラー差が生じます。Vue は子配列の有無をテストするので空の `[]` でもアコーディオンの外枠を描画しますが、ミラーは空かどうかで判定します（Rust の `Vec` は「無い」と「空」を区別できません）。また矢印の字形はライブラリアイコンのマークアップを描画に不活性なホストに載せたもので、これは振る舞いではなく描画の詳細です。

ミラーは状態を持たないので、`sub_items` と `expanded: false` を持つ `NavItem` は下のスナップショットで折りたたまれた外枠を描画し、子は描画しません。ホストがフラグを反転させるまで、2 行の目に見える違いはシェブロンだけです。

```hikari tsx
import { HkNavItem } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const list: CSSProperties = { display: "grid", gap: "4px", maxWidth: "240px" };

export default () => (
  <div style={list}>
    <HkNavItem
      children={[
        { id: "alpha", label: "Alpha", active: true, badge: "3" },
        { id: "beta", label: "Beta" },
      ]}
    >
      Environments
    </HkNavItem>
    <HkNavItem children={[]}>An empty group still renders the shell</HkNavItem>
  </div>
);
```

```hikari rust
let toggles = EventHandler::new(|_expanded: bool| {});

rsx! {
    div { style: "display:grid;gap:4px;max-width:240px",
        NavItem {
            sub_items: vec![
                NavItemChild { id: "alpha".to_string(), label: "Alpha".to_string(), active: true, badge: Some("3".to_string()), ..Default::default() },
                NavItemChild { id: "beta".to_string(), label: "Beta".to_string(), ..Default::default() },
            ],
            expanded: true,
            on_toggle: Some(toggles.clone()),
            "Environments"
        }
        NavItem {
            sub_items: vec![
                NavItemChild { id: "alpha".to_string(), label: "Alpha".to_string(), active: true, badge: Some("3".to_string()), ..Default::default() },
                NavItemChild { id: "beta".to_string(), label: "Beta".to_string(), ..Default::default() },
            ],
            on_toggle: Some(toggles.clone()),
            "Environments (collapsed)"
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
| `active` | `Boolean` | `false` | — |
| `disabled` | `Boolean` | `false` | — |
| `to` | `String` | `undefined` | — |
| `href` | `String` | `undefined` | — |
| `children` | `Array as PropType<NavItemChild[]>` | `undefined` | — |

**イベント**

| イベント | ペイロード |
| --- | --- |
| `click` | `MouseEvent` |

### Rust

**プロップ** — `NavItem`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `active` | `bool` | `false` | Vue: `active` (the row is the current route). |
| `disabled` | `bool` | `false` | Vue: `disabled`. |
| `to` | `Option<String>` | `None` | Vue: `to` — the route target; renders an anchor that also carries `aria-current="page"` while active. |
| `href` | `Option<String>` | `None` | Vue: `href` — a link target without `aria-current`. |
| `sub_items` | `Vec<NavItemChild>` | `[]` | Vue: the `children` ARRAY prop — the child rows of the accordion branch (see the header delta on the rename). |
| `expanded` | `bool` | `false` | The accordion flag (Vue: the local `expanded` ref); controlled here. |
| `icon_slot` | `Option<Element>` | `None` | The icon slot (Vue: `slots.icon`). |
| `children` | `Element` | `(empty)` | The default slot (Vue: `slots.default`, the row label). |
| `onclick` | `Option<EventHandler<MouseEvent>>` | `None` | The `click` emit (Vue: `emits: { click }`). |
| `on_toggle` | `Option<EventHandler<bool>>` | `None` | The accordion toggle; it fires with the NEW value (Vue's group button flips its own ref instead of emitting). |
| `class` | `String` | `""` | Fallthrough host class (Vue: the `class` attr merge on the branch root). |

<!-- api:end -->

## アクセシビリティ

- 要素は行の役割に従うので、ネイティブのセマンティクスがそのまま得られます。ボタンは Enter または Space で押され、リンクは Enter でたどられ、無効状態は `disabled`（ボタン）または `aria-disabled`（アンカー）を通じて支援技術に届きます。
- `to` の行での `active` は `aria-current="page"` を追加します。`href` の行や素のボタンでの同じ `active` は見た目を変えるだけで、これらの枝には現在ページのセマンティクスがありません。現在位置を示す行は `to` で作ってください。
- グループのボタンは `<button type="button">` でラベルスロットから名付けられ、シェブロンはアナウンスではなくクラスで回転されます。ボタンはどちらの形でも `aria-expanded` を持たないので、アコーディオングループの開閉状態は今日では視覚的なものだけです。
- フォーカスリングは行自身のボックス内側に描かれ（`outline-offset: -2px`）、インデントされた子ブロックの中にある子行でも見えるままです。
- 無効なアンカーはたどれなくても Tab 順には残ります。無効なボタンは残りません。行が到達不能なのではなく利用不可であるときは、枝を意識して選んでください。

## 関連コンポーネント

- [NavSidebar](./nav-sidebar.md) — これらの行を束ねた既製のバンドで、ルート照合と navigate イベントを備えます。
- [Sidebar](./sidebar.md) — 行の積み重ねを収めるスクロール可能なパネルで、任意のアイコンレールを備えます。
- [Breadcrumb](./breadcrumb.md) — ページの内側のナビゲーションではなく、ページの上にある階層のための水平の軌跡です。
- [SidebarRailToggle](./sidebar-rail-toggle.md) — 行のパネルをアイコンレールへ折りたたむ円形のコントロールです。
