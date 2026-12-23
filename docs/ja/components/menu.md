---
title: メニュー
icon: menu
component:
  layer: layer2
  group: menus-tabs
  order: 30
  vue: HkMenu
---

# Menu

`HkMenu` はライブラリのカスケードメニューです。アクションごとに 1 つの項目（分岐するものには `children` も）を与えるとメニューを描画します。デスクトップではアンカー付きのポップアウト、モバイルではボトムシートの積み重ねで、一度に 1 階層ずつ表示し、深い階層はそれを開いた行にアンカーされます。見た目はこのコンポーネント自身のものではありません。すべての階層は `HkSelectPanel` を通じて描画され、ライブラリのセレクトが使うのと同じドロップダウンの面なので、外側クリックでの閉じる、Escape、ポップアップの z スタック、階層ごとの戻るガードのエントリは共有され、再実装されていません。

- もう 1 つの変種 `variant="sidebar"` はポップアップではありません。開くものを持たない、ドロワーや設定のレール用の、折りたたみ可能なグループを持つインラインの縦のナビゲーションのリストです。
- 行はこのコンポーネントが描画しますが、単一行の文法は [MenuActionItem](./menu-action-item.md)（アクションの行）、[MenuIdentityItem](./menu-identity-item.md)（人物 / ワークスペースのヘッダーの行）、[MenuSection](./menu-section.md)（キャプション付きの連なり）のもので、それらの行が住む素のコンテナは [MenuPanel](./menu-panel.md) です。
- Rust クレートの `Menu` はこのページと同じ名前を共有しますが、別のコンポーネントです。[Menu (Rust)](./menu-rust.md) を参照してください。

## インポート

```tsx
import { HkMenu, type HkMenuItem } from "@celestia-island/hikari";
```

`HkMenu` は Vue 専用です。Rust クレートにそのミラーはありません（その `Menu` は Rust クレートのネイティブコンポーネント、ミラー以前のオリジナルです）。公開の `HkMenuItem` 型はコンポーネントの隣にエクスポートされています。

項目、カスケード、アクティブな行

項目は `{ key, label, icon?, iconNoScale?, flag?, checked?, disabled?, danger?, badge?, children? }` です。`icon` は名前ではなく**コンポーネント**で（インポートしたグリフ、たとえば `Settings` を渡します）、行のアイコンのセルに 16px で描画されます。`iconNoScale` はサイズが意味を持つグリフ（状態の点）を印付け、サイドバーのレールの切り替えがそのサイズを補間せずに移動させるようにします。`badge` は右寄せの件数のピルで、これが描画されるのはサイドバーの変種だけです。空でない `children` を持つ項目はアクションではなく分岐です。

`open` は必須で制御されます。メニューはそれが真のあいだパネルのツリーを描画し、偽に切り替わってから 1 つの退場の窓（320ms）のあいだマウントされたままで、パネルが閉じるアニメーションを見せられます。閉じること（外側のクリック、Escape、葉の選択）は `update:open` を `false` で emit し、ホストが値を書き戻します。葉の押下は項目のキーと項目自身を伴って `select` も emit します。

`checked` はある階層を先頭のチェックの列に参加させます。`checked: true` は印を描き、`false` の項目は空のプレースホルダーを描くのでラベルの位置が揃います。`"auto"` はその階層の項目のどれかがそもそも `checked` を設定したときにだけ列を確保します。したがって素のアクションのメニューにはチェックの列が現れません。

`activeKey`（サイドバーの変種）は現在の行を印付けます。それを含むグループはマウント時に自分で開くので、新しいサイドバーは自分がどこにいるかを示します。

```hikari tsx
import { HkMenu } from "@celestia-island/hikari";
import { Check, Globe, Settings, Trash2 } from "lucide-vue-next";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "260px" };
const open = ref(true);
const items = [
  { key: "theme", label: "Theme", icon: Settings },
  {
    key: "language",
    label: "Language",
    icon: Globe,
    children: [
      { key: "en", label: "English", checked: true },
      { key: "zh", label: "简体中文", checked: false },
    ],
  },
  { key: "delete", label: "Delete workspace", icon: Trash2, danger: true },
];

export default () => (
  <div style={frame}>
    <HkMenu
      variant="sidebar"
      open={open.value}
      onUpdate:open={(value: boolean) => { open.value = value; }}
      title="Workspace"
      activeKey="theme"
      items={items}
    />
  </div>
);
```

サイドバーの変種は `HkMenu` のうちアンカー付きの面なしで描画される部分なので、プレビューに映るのはこれです。`checked` が設定された項目はチェックのセルを描画し（上の `Check` のグリフが同じ印です）、どちらの `checked` の値でも列が描かれます。

アンカー、配置、パネルの上限

ポップアップの変種がインラインで描画されることは決してありません。`HkMenu` は `HkSelectPanel` を描画し、各パネルが自分自身を document の body へテレポートします。これには 3 つの結果があります。

- **ホストがあanchor を供給しなければなりません。** `anchorRef` は `{ getBoundingClientRect(), contains() }` のオブジェクトです。本物の要素が適格で、合成のアンカーも同じです。`null` だとパネルがぶら下がる配置済みの辺を持たず、ビューポートに収めるだけになるので、メニューがトリガーから垂れ下がるなら必ずアンカーを渡してください。
- `placement` は基準の辺を選び（デフォルトは `bottom-start` で、他の `*-start` の辺も指定できます）、`offset` は間隔（デフォルト 6px）です。`autoFlip`（デフォルト `true`）は、配置された辺に収まらないパネルを反対の縦の辺へ移し、`matchAnchorWidth` はポップアウトをアンカーの幅に揃えます。
- `maxHeight` は**すべての階層のデスクトップのポップアウト**の上限です（`min(18rem, 45dvh)` のような CSS の長さ）。モバイルのシートはこれを無視します。シートはファミリーのビューポートの 80% の上限まで内容に沿うからです。`aboveChrome` はパネルを最上位のルートにテレポートするので、トリガーがウィンドウのキャプションの帯にあるメニューは、その帯の下ではなく上に描画されます。

ポップアウトはテレポートされるので、ポップアップの変種の例は**自分の箱には何も映しません**。カードは自身のサブツリーを捕らえますが、パネルはそこにありません。ドキュメントサイトでは代わりにページの上に描画されます。このページの例はインラインで描画されるサイドバーの変種にとどまり、同じ項目のモデルを扱います。

```hikari tsx
import { HkMenu } from "@celestia-island/hikari";
import { Cog, Palette, User } from "lucide-vue-next";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "240px" };

export default () => {
  const open = ref(false);
  return (
    <div style={frame}>
      <HkMenu
        variant="sidebar"
        open={open.value}
        defaultExpandGroups
        collapsed={false}
        items={[
          { key: "account", label: "Account", icon: User },
          {
            key: "prefs",
            label: "Preferences",
            icon: Palette,
            children: [
              { key: "appearance", label: "Appearance", icon: Cog },
              { key: "shortcuts", label: "Keyboard shortcuts", badge: "12" },
            ],
          },
          { key: "disabled", label: "Not available yet", disabled: true },
        ]}
        activeKey="account"
        onSelect={(key: string) => { void key; }}
      />
    </div>
  );
};
```

`defaultExpandGroups` はアコーディオンを目次に変えます。すべてのグループが開いた状態で始まり、ユーザーが折りたたんだときにだけ閉じます。`collapsed` はサイドバーをアイコンのレールのモードに切り替えます。行はラベルがツールチップにある中央寄せのアイコンのボタンになり、バッジは角の点に劣化し、グループのヘッダーは子を再帰的に開くキャレットの行になります。アイコンのない葉はラベルの最初の文字にフォールバックするので、欠けたグリフのせいで行き先が消えることはありません。

スロット: header、pinnedHeader、before-item

ルートの階層は 3 つのスロットを取ります。

- `header` は行の**上**のスクロールする帯で、パネルのスクロール領域の内側にあります。セクションのラベルや身元のカードのための場所です。
- `pinnedHeader` はスクロールしてはならない飾りです。ライブのフィルターの検索フィールドをここに流し込めば、リストはそれを引きずらずにその下をスクロールします。
- `before-item` はスコープ付き（`{ key }`）で、**ルートの各行**のすぐ前に呼ばれます。そのノードはラッパーも区切りもなく、その行の直前の兄弟として差し込まれるので、行のマークアップはホストが供給します。他の行のすぐ上に置かねばならない 1 回限りの行のために存在します（「ログアウト」の上のアカウントの操作など）。カスケードの階層、モバイルのサブシート、デフォルトのスロットが項目のモデルを置き換えたときには不活性です。

カスケードの階層とモバイルのサブシートは `header` も `pinnedHeader` も運びません。

```hikari tsx
import { HkMenu } from "@celestia-island/hikari";
import { LogOut, Settings, Wallet } from "lucide-vue-next";
import { h, ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "260px" };

export default () => {
  const open = ref(false);
  return (
    <div style={frame}>
      <HkMenu
        variant="sidebar"
        open={open.value}
        title="Account"
        activeKey="billing"
        items={[
          { key: "settings", label: "Settings", icon: Settings },
          { key: "billing", label: "Billing", icon: Wallet },
          { key: "logout", label: "Log out", icon: LogOut, danger: true },
        ]}
      >
        {{
          header: () => h("p", { style: { margin: "0", fontSize: "12px" } }, "Rendered above the rows."),
        }}
      </HkMenu>
    </div>
  );
};
```

サイドバーの変種も同じ `header` スロットを読みます。行の上の自身の帯で、ラッパーのクラスも同じなので、アカウントのメニューはデスクトップでポップアップしてもドロワーに収まっても 1 つの文法を保ちます。**`pinnedHeader` と `before-item` はポップアップの変種のルートの階層だけのものです。** サイドバーはそれらを無視します。

パネルの仕組みが与えてくれる挙動

いくつかの挙動は `HkMenu` 自身がすることではなく、`HkSelectPanel` を通じた描画から来ます。

- **デスクトップのカスケード。** 分岐の押下はその行にアンカーされた入れ子のパネルを開き（または切り替え）、ビューポートが尽きると左へフリップします。兄弟の分岐にホバーすると開いているサブメニューがそれに切り替わり、ある階層の行にホバーするとそれより深いものはすべて折りたたまれます。葉の押下は `select` を emit し、メニューを閉じます。
- **モバイルのシート。** ライブラリ全体の 768px のブレークポイント以下では、ルートを含むすべての階層が、スクリム、グラバー、パネルのタイトルを備えた独自のボトムシートとして固定されます。各階層が戻るガードの履歴のエントリを 1 つ持つので、システムの戻るジェスチャーはちょうど 1 階層を閉じます。
- **外側のクリックは深さで帰属されます。** キャプチャの段階のリスナーがクリックの着地した最も深いメニューの階層を記録し、クリックが明らかに深いパネルのものなら、パネル自身の閉じる要求は無視されます。パネルは入れ子の DOM ではなくテレポートされた兄弟なので、そうしなければ浅いものが深いものの下で解体されてしまうからです。
- **葉の押下は閉じる前に戻るガードの巻き戻しを取り消します。** 非同期のナビゲーションが遅延された `history.go(-n)` で押し戻されてはならないからです。

`mobileBreakpoint` は API の互換性のために残されており、何も決めません。その決定は共有のパネルの面が所有します。`title` はシートのヘッダーとポップアウトのアクセシブル名に名前を付け、`collapsed`、`defaultExpandGroups`、`activeKey` はサイドバー専用です。

<!-- api:start -->
## API

### Vue

**プロップ**

| 名前 | 型 | デフォルト | 必須 |
| --- | --- | --- | --- |
| `variant` | <code>String as PropType&lt;"popup" &#124; "sidebar"&gt;</code> | `"popup"` | — |
| `activeKey` | `String` | `undefined` | — |
| `title` | `String` | `""` | — |
| `items` | `Array as PropType<HkMenuItem[]>` | — | ✓ |
| `open` | `Boolean` | — | ✓ |
| `anchorRef` | <code>Object as PropType&lt;PanelAnchor &#124; null&gt;</code> | `null` | — |
| `placement` | <code>String as PropType&lt; "bottom-start" &#124; "bottom-end" &#124; "top-start" &#124; "top-end" &#124; "right-start" &#124; "left-start" &gt;</code> | `"bottom-start"` | — |
| `mobileBreakpoint` | `Number` | `768` | — |
| `branchMode` | <code>String as PropType&lt;"fold" &#124; "cascade"&gt;</code> | `"fold"` | — |
| `offset` | `Number` | `6` | — |
| `selectMode` | <code>[String, Boolean] as PropType&lt;"auto" &#124; boolean&gt;</code> | `"auto"` | — |
| `matchAnchorWidth` | `Boolean` | `false` | — |
| `maxHeight` | `String` | `undefined` | — |
| `autoFlip` | `Boolean` | `true` | — |
| `defaultExpandGroups` | `Boolean` | `false` | — |
| `collapsed` | `Boolean` | `false` | — |
| `aboveChrome` | `Boolean` | `false` | — |

**イベント**

| イベント | ペイロード |
| --- | --- |
| `update:open` | — |
| `select` | — |

<!-- api:end -->

## アクセシビリティ

- ポップアップの変種の階層は `HkSelectPanel` です。ルートはアクセシブル名に `title` を取り、カスケードの階層はそれを開いた分岐の行の名前を取り、モバイルのシートは行のラベルをヘッダーに取ります。`title` がないとデスクトップのポップアウトは名前なしになります。
- `HkMenu` はその行をそのパネルの中の素のボタン（`button.hk-menu-row`）として描画し、`role="menu"` / `role="menuitem"` の構造にはしません。パネルはコンテナの意味論（モバイルのシートではタイトルを名前とするダイアログ）を供給しますが、メニューの矢印キーの移動は供給しないので、Menu キーの挙動を約束しないでください。行には Tab で到達します。
- サイドバーの変種は `title` で名付けられた `<nav>` です（なければリテラルの「menu」にフォールバックします）。その行はボタンで、グループの切り替えは `aria-expanded` と `aria-haspopup="true"` を運ぶボタンです。開閉の状態は通知され、折りたたみは高さのトランジションで、低モーションの設定とグローバルのアニメーションのスイッチを尊重します。
- レールのモードではすべての行がラベル（とバッジの件数）をツールチップを通じた `aria-label` に取り、アクティブな行は `aria-current="page"` も運ぶので、アイコンだけの列も読めます。
- サイドバーの行の `checked` は `aria-hidden` のチェックのセルを描画します。状態は行のアクセシブル名に述べられないので、状態が重要なら目に見えるチェックにラベルの文言を添えてください。
- `disabled` の行はネイティブに無効なボタンです。`danger` は色だけなので、破壊的な行にはそれを言葉で伝える文言が必要です。

## 関連コンポーネント

- [Menu (Rust)](./menu-rust.md) — Rust の `Menu` / `MenuItem` / `SubMenu` です。同じ名前の、ミラーされない別のコンポーネントです。
- [MenuPanel](./menu-panel.md) — 両方の言語が出荷する素のメニューのコンテナで、常に開いているメニュー向けです。
- [MenuActionItem](./menu-action-item.md)、[MenuIdentityItem](./menu-identity-item.md)、[MenuSection](./menu-section.md) — このメニューの文法が組み立てられる行とキャプション付きの連なりです。
- [NavSidebar](./nav-sidebar.md) と [NavItem](./nav-item.md) — リストがアクションではなくルートであるときの、ナビゲーションの帯と行です。
