---
title: ナビサイドバー
icon: panel-left
component:
  layer: layer2
  group: navigation
  order: 30
  vue: HkNavSidebar
  rust: NavSidebar
---

# NavSidebar

`HkNavSidebar` は既製のナビゲーションバンドです。アプリのルートごとに 1 つのエントリーを渡すと、それぞれ 1 行ずつ描画し、ルートが現在のものと等しい行をマークし、押下を対象ルート付きの navigate イベントとして報告します。ルートの配列から動くサイドバーへ向かう最短の道です。行は [NavItem](./nav-item.md) なので、バンドはその行の文法を継承し、それを囲むパネルは [Sidebar](./sidebar.md) です。

- ナビゲーションを自分で組みたいとき（グループ、ヘッダー、フッター、折りたたまれるアイコンレール）は、[NavItem](./nav-item.md) から直接行を作り [Sidebar](./sidebar.md) に入れてください。このコンポーネントは常に 1 つの平坦なリストを描画します。
- バンドのルートは素の文字列として比較されるので、ルーティングを自前で持つホストに向いています。ページの上にある祖先の軌跡は [Breadcrumb](./breadcrumb.md) の仕事です。
- プロップのうち 2 つは名前から想像されるようには働きません。`collapsed` は Vue で何も変えず、Rust の形はパネルなしでバンドを描画します。どちらも発見に任せず、下で文書化します。

## インポート

```tsx
import { HkNavSidebar } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // NavSidebar, NavSidebarItem
use hikari_components::prelude::*; // rsx!, VNode, EventHandler
```

Rust の形は通常の関数 `NavSidebar(NavSidebarProps { … })` で、Vue の `navItems` プロップはそちらでは `items` です。`rsx!` の中ではどのプロップも省略でき、省略したリストは空のバンドを描画します。

## 項目、アクティブルート、バッジ

各エントリーは `{ key, icon, label, route, disabled?, badge? }` です。`icon` は字形コンポーネントの名前ではなく*名前*で、コンポーネント自身のアイコンテーブルの 20 のキーの 1 つです（`chart`、`plug`、`bot`、`cpu`、`zap`、`folder`、`radio`、`monitor`、`box`、`link`、`key`、`shield`、`bar`、`gauge`、`mic`、`settings`、`panels`、`bell`、`share`、`manifest`）。テーブルにないキーはアイコンを描かずに空のアイコンセルを保つので、ラベルの位置はそろったままです。

`currentRoute` は各エントリーの `route` と文字列の完全一致で比較されます。前方一致も末尾スラッシュの正規化もされないので、`/dashboard/` と `/dashboard` は別のルートです。押下は押されたエントリーのルート付きで `navigate` を emit します。バンド自身はアクティブな行を変えないので、ルートを反映するかどうかはホストが決めます。

`badge` はラベルの後に小さなピルを描画し、アクセシブル名は「‹badge› pending」（「3 pending」）になります。バッジの文字列が空のときは省略されます。Vue ではそのラベル文字列が英語で直書きされていますが、Rust の形は翻訳バンドル（`components.hk.navSidebar.badgePending`、`"{badge} pending"`）を通じて同じ文字列を描画するので、ホスト側で翻訳できます。

```hikari tsx
import { HkNavSidebar } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const items = [
  { key: "overview", icon: "chart", label: "Overview", route: "/dashboard", badge: "3" },
  { key: "connections", icon: "plug", label: "Connections", route: "/connections" },
  { key: "keys", icon: "key", label: "API keys", route: "/keys" },
  { key: "billing", icon: "gauge", label: "Billing", route: "/billing", disabled: true },
  { key: "mystery", icon: "nope", label: "Unknown icon key", route: "/mystery" },
];
const frame: CSSProperties = { width: "224px" };

export default () => (
  <div style={frame}>
    <HkNavSidebar navItems={items} currentRoute="/dashboard" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:224px",
        NavSidebar {
            items: vec![
                NavSidebarItem { key: "overview".to_string(), icon: "chart".to_string(), label: "Overview".to_string(), route: "/dashboard".to_string(), badge: Some("3".to_string()), ..Default::default() },
                NavSidebarItem { key: "connections".to_string(), icon: "plug".to_string(), label: "Connections".to_string(), route: "/connections".to_string(), ..Default::default() },
                NavSidebarItem { key: "keys".to_string(), icon: "key".to_string(), label: "API keys".to_string(), route: "/keys".to_string(), ..Default::default() },
                NavSidebarItem { key: "billing".to_string(), icon: "gauge".to_string(), label: "Billing".to_string(), route: "/billing".to_string(), disabled: true, ..Default::default() },
                NavSidebarItem { key: "mystery".to_string(), icon: "nope".to_string(), label: "Unknown icon key".to_string(), route: "/mystery".to_string(), ..Default::default() },
            ],
            current_route: "/dashboard".to_string(),
        }
    }
}
```

## パネルと、`collapsed` が何もしない理由

Vue ではバンドは `<HSidebar width="224px">` の内側にマウントされます。パネルの外枠、スクロールする本体、枠線は [Sidebar](./sidebar.md) のもので、このコンポーネントが提供するのは `<nav>` とその行だけです。その幅はコンポーネント内のリテラルなので、バンドはホストが与えるどの列の中でも常に 224px 幅です。

`collapsed` はこのコンポーネントに宣言されていますが、パネルへは一切渡されません。Vue の描画は `width` だけを渡します。したがってフラグが何と言おうと、バンドはラベルが見えたまま全幅に留まり、Rust の形はサーフェスの一致のためにプロップを保ち、Vue の形が見せられない折りたたみレイアウトを発明するのではなく同じ描画を再現します。アイコンレールが欲しいときは、[Sidebar](./sidebar.md) 自身のレール（`collapsible` / `collapsed` プロップ）を使うか、行を自分で組んでください。

Rust の形はパネルを**描画しません**。クレートの `Sidebar` は Rust クレートのネイティブコンポーネント（ミラー以前のオリジナル）なので、`HkSidebar` のミラーはまだ合成に使えません。`NavSidebar` は、Vue がパネルの中に入れ子にしている `<nav>` バンドをそのまま描画し、パネルはホストに任せ、使うべき幅を `nav_sidebar_panel_width()`（`"224px"`）としてエクスポートします。

```hikari tsx
import { HkNavSidebar } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const items = [
  { key: "overview", icon: "chart", label: "Overview", route: "/dashboard" },
  { key: "settings", icon: "settings", label: "Settings", route: "/settings" },
];
const frame: CSSProperties = { display: "grid", gap: "16px", width: "224px" };

export default () => (
  <div style={frame}>
    <HkNavSidebar navItems={items} currentRoute="/dashboard" />
    <HkNavSidebar navItems={items} currentRoute="/dashboard" collapsed />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;width:224px",
        NavSidebar {
            items: vec![
                NavSidebarItem { key: "overview".to_string(), icon: "chart".to_string(), label: "Overview".to_string(), route: "/dashboard".to_string(), ..Default::default() },
                NavSidebarItem { key: "settings".to_string(), icon: "settings".to_string(), label: "Settings".to_string(), route: "/settings".to_string(), ..Default::default() },
            ],
            current_route: "/dashboard".to_string(),
        }
        NavSidebar {
            items: vec![
                NavSidebarItem { key: "overview".to_string(), icon: "chart".to_string(), label: "Overview".to_string(), route: "/dashboard".to_string(), ..Default::default() },
                NavSidebarItem { key: "settings".to_string(), icon: "settings".to_string(), label: "Settings".to_string(), route: "/settings".to_string(), ..Default::default() },
            ],
            current_route: "/dashboard".to_string(),
            collapsed: true,
        }
    }
}
```

上の 2 行が同一なのは意図的です。`collapsed` はどちらの側でも不活性です。

## アイコンと、2 つの語彙

Vue は各エントリーのアイコンキーを lucide のコンポーネントに解決するので、バンドはそのセットが持つものを描きます。Rust のミラーは同じ 20 のキーを、クレートの意図的に小さい `MdiIcon` enum に解決します。9 つは完全な対応物（`zap`、`mic`、`settings`、`panels`、`bell`、`box`、`chart`、`bar`、`manifest`）で、残りの 11 は最小セットにある最も近い字形です。`plug` は双方向矢印、`folder` は開いた本、`radio` は右矢印、`monitor` は列の分割、`link` は分岐、`key` はタグ、`shield` はチェックの円、`share` は水平の展開、`cpu` / `bot` は立方体と吹き出しです。未知のキーはどちらの側でもミスで、アイコンセルを空のままにします。同じ字形を別の場所に置きたいホストには、`nav_sidebar_icon(key)` が純粋なマッピングです。

```hikari tsx
import { HkNavSidebar } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const items = [
  { key: "chart", icon: "chart", label: "Overview", route: "/" },
  { key: "plug", icon: "plug", label: "Connections", route: "/connections" },
  { key: "folder", icon: "folder", label: "Exports", route: "/exports" },
  { key: "bell", icon: "bell", label: "Notifications", route: "/notifications" },
];
const frame: CSSProperties = { width: "224px" };

export default () => (
  <div style={frame}>
    <HkNavSidebar navItems={items} currentRoute="/connections" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:224px",
        NavSidebar {
            items: vec![
                NavSidebarItem { key: "chart".to_string(), icon: "chart".to_string(), label: "Overview".to_string(), route: "/".to_string(), ..Default::default() },
                NavSidebarItem { key: "plug".to_string(), icon: "plug".to_string(), label: "Connections".to_string(), route: "/connections".to_string(), ..Default::default() },
                NavSidebarItem { key: "folder".to_string(), icon: "folder".to_string(), label: "Exports".to_string(), route: "/exports".to_string(), ..Default::default() },
                NavSidebarItem { key: "bell".to_string(), icon: "bell".to_string(), label: "Notifications".to_string(), route: "/notifications".to_string(), ..Default::default() },
            ],
            current_route: "/connections".to_string(),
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
| `navItems` | `Array as PropType<NavItem[]>` | — | ✓ |
| `currentRoute` | `String` | — | ✓ |
| `collapsed` | `Boolean` | `false` | — |

**イベント**

| イベント | ペイロード |
| --- | --- |
| `navigate` | — |

### Rust

**プロップ** — `NavSidebar`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `items` | `Vec<NavSidebarItem>` | `[]` | Vue: `navItems` (required upstream; an empty list renders an empty band). |
| `current_route` | `String` | `""` | Vue: `currentRoute` (required upstream) — the row whose `route` equals it is the active one. |
| `collapsed` | `bool` | `false` | Vue: `collapsed` — see the header delta: declared upstream and never threaded into the panel, so it changes nothing in the render. |
| `on_navigate` | `Option<EventHandler<String>>` | `None` | The `navigate` emit (Vue: `emits: ["navigate"]`, payload `route`). |
| `class` | `String` | `""` | Host class for the band (Vue: attribute fallthrough on `<nav>`). |

<!-- api:end -->

## アクセシビリティ

- バンドは `<nav>` ランドマークです。どちらの側でも独自のアクセシブル名を持たず、行はリンクではなくボタンなので、「navigate」とはボタンの押下であり、その後ページが変わります。支援技術はこれをページ間のナビゲーションとしてはアナウンスしません。
- アクティブな行は視覚的に、また `data-active` でマークされますが、`aria-current` ではマークされません。その属性は [NavItem](./nav-item.md) の `to` の枝のもので、このバンドはそれを使いません。したがって現在のルートは色と太さの変化でしかありません。
- `disabled` のエントリーはネイティブに無効なボタンとして描画されるので、Tab 順から外れ、無効としてアナウンスされます（[NavItem](./nav-item.md) のアンカーの枝では同じフラグでも行はフォーカス可能なままです）。
- バッジのピルは `aria-hidden` を持たず、そのアクセシブル名（「3 pending」）はピルの `aria-label` から来るので、件数はラベルの一部としてではなくラベルの後に読み上げられます。
- Rust の形が提供するのは `<nav>` とその行だけです。その周りにホストが何というランドマークを置くか、パネル自身のスクロールとフォーカスの振る舞いは、ホストの責任です。

## 関連コンポーネント

- [NavItem](./nav-item.md) — このバンドを組み立てる 1 行で、アコーディオングループとアンカーの形を備えます。
- [Sidebar](./sidebar.md) — Vue のバンドがマウントされるパネルとアイコンレールです。
- [SidebarRailToggle](./sidebar-rail-toggle.md) — パネルをアイコンレールへ折りたたむ円形のコントロールです。
- [Breadcrumb](./breadcrumb.md) — ページの上にある軌跡で、アプリのナビゲーションではなく階層のためのものです。
- [ModalBreadcrumb](./modal-breadcrumb.md) — 問題のナビゲーションが開いているオーバーレイの積み重ねであるときの、ウィンドウ連なりの帯です。
