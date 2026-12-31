---
title: リスト行
icon: list-ordered
component:
  layer: layer2
  group: tables-lists
  order: 40
  vue: HkListRow
  rust: ListRow
---

# ListRow

`HkListRow` はカードリストの 1 つの項目です。任意の色調付きアイコンチップ、メイン列（タイトル、サブタイトル、自由形式のデフォルトスロット）、そしてバッジ・スイッチ・ボタンのためにインライン末端に固定された末尾の列からなります。行はデフォルトでは `role="listitem"` で、頼んだときにだけコントロールになります。`clickable` が行全体のドリルスルー（カーソル、ホバーのウォッシュ、フォーカスリング、タブの停止点、Enter と Space）を足します。その構造——縁のある面、1 つの内側の余白に細い罫線を挟んで並ぶ行、素の `ul` / `ol` は決して使わない——はコンソールファミリーの「カード行」の標準で、コンポーネントになる前に 10 もの画面でコピペされていました。

- これらの行を積み、リストの面、細い罫線の区切り、空状態を所有する帯は [CardList](./card-list.md) です。このページは行だけを扱います。
- 各項目が上から下へ読むレコード——サーバー、テーマ、保存したクエリ——のときにこの行を使ってください。データが表形式——レコードごとに比較可能な複数の列——なら、リストではなくテーブルです。
- 行には 2 種類の行レベルのコントロールが付きます。`trailing` スロット（常に表示され、レコード自身の内容の一部）と `actions` レーン（名前でラベル付けされたアイコンボタンで、操作されるまで隠れています）です。`trailing` スロットは行が常設のコントロールを置く場所で、`actions` は行のオプションメニューが住む場所です。
- 要素が 1 つの `actions` 配列は、[RowActions](./row-actions.md) と同じ「行アクション」の考え方です。RowActions はライブラリの残りが使う、独立したトリガーとポップアップのコンポーネントです。2 つはマークアップの異なる別のコンポーネントで、どちらを使うかが最後の節の主題です。

## インポート

```tsx
import { HkListRow, type HkListRowAction, type HkListRowActionsMode } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // ListRow, card_list_icon_tone, StatTone
use hikari_components::prelude::*; // ListRowProps, rsx!, VNode, MdiIcon, EventHandler, MouseEvent
```

Rust の形は通常の関数 `ListRow(ListRowProps { … })` です。`rsx!` の中では要素形式 `ListRow { … }` になり、どのプロップも省略できます。コンポーネントは自前のスタイルシートを持ちません。その規則はカードリストのシートにあり、Rust のレジストリはすでにそれを `card-list` の下に持っています。

## 構造：アイコン、メイン列、末尾

行は最大 5 つのセルからなるフレックスの 1 行です。`icon`（Vue では任意のアイコンコンポーネント）は標準の `HkIconChip` の中に描画され、`iconTone` がスタットカードのパレットから色合いを選びます。デフォルトは `primary` で、`success`、`warning`、`error`、`info`、`muted` も使えます。続いてメイン列です。`title` と `subtitle` はそれぞれ独自の行を持ち、どちらも行を広げずに省略記号で切り詰められます。デフォルトスロットはその下に、行の自由形式の本体として描画されます。末尾のセルは `trailing` スロットで、インライン末端に押し出され、スロットが何かを持っているときにだけ描画されます。

`icon` を省くとチップのセルごと消えるので、メイン列は行自身の内側の余白から始まります。Vue は `icon` をコンポーネントとして型付けし、チップ自身のグリフのサイズでマウントします。Rust のミラーは型付きの `MdiIcon` を受け取って同じチップを描画するので、2 つの形はグリフの配管が違うだけで同一のボックスを生みます。

```hikari tsx
import { HkCardList, HkListRow } from "@celestia-island/hikari";
import { Server } from "lucide-vue-next";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "460px" };

export default () => (
  <div style={frame}>
    <HkCardList>
      <HkListRow
        icon={Server}
        iconTone="primary"
        title="api-prod-01"
        subtitle="198.51.100.11 · Running"
      />
      <HkListRow
        icon={Server}
        iconTone="error"
        title="api-prod-02"
        subtitle="198.51.100.12 · Unreachable"
      />
      <HkListRow title="No chip on this row" subtitle="The main column starts at the row's inset." />
    </HkCardList>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:460px",
        CardList {
            has_rows: true,
            ListRow {
                icon: Some(MdiIcon::CubeOutline),
                icon_tone: StatTone::Primary,
                title: Some("api-prod-01".to_string()),
                subtitle: Some("198.51.100.11 · Running".to_string()),
            }
            ListRow {
                icon: Some(MdiIcon::CubeOutline),
                icon_tone: StatTone::Error,
                title: Some("api-prod-02".to_string()),
                subtitle: Some("198.51.100.12 · Unreachable".to_string()),
            }
            ListRow {
                title: Some("No chip on this row".to_string()),
                subtitle: Some("The main column starts at the row's inset.".to_string()),
            }
        }
    }
}
```

行の自由形式の本体はデフォルトスロット（Vue の `slots.default`、Rust の `children`）で、メイン列の中でサブタイトルの後に描画されます。プログレスバー、タグの行、段落——レコードの末尾のコントロールではなく、依然としてその同一性の一部であるもの——を置く場所です。だからこそスロットはメイン列の隣ではなく内側にあります。

## ドリルスルーと、端で止まるクリック

`clickable` は行全体を押下の対象に変えます。ポインターのカーソルとホバーのウォッシュを設定し、行に `tabindex="0"` を与え、Enter と Space が発生元のイベントとともに `click` を emit するようにします。ポインターの押下が emit するのと同じイベントです。`clickable` がなければ行は無反応で、タブの停止点もハンドラーもカーソル変化もありません。

これには 2 つのガードが伴います。`trailing` 列の中と `actions` レーンの中の押下はそれぞれのラッパーで止まるので、末尾のセルで切り替えたスイッチやアクションレーンの削除ボタンが、行の選択まで行うことは決してありません。2026-11-13 の現場報告は、行の削除が行も開いてしまったというものでした。キーボードはフォーカスされたボタン上に通常のバブリングする `click` を合成するので、ガードはコンテナに置かれ、両方の経路を覆います。

**[D]** ガードは、2 つの形でキーボードの歩みが違う理由でもあります。Vue は行の keydown ハンドラーで `e.target !== e.currentTarget` を確認し、フォーカス可能な子からバブルしてくるキーには手を出しません。Rust のミラーにはイベントターゲットがないため、その keydown ハンドラーはキーを読み取って動作します。バブリングのガードは、ミラーではなく Vue の追加の検査によって綴られているのです。

```hikari tsx
import { HkBadge, HkCardList, HkListRow, HkSwitch } from "@celestia-island/hikari";
import { Server } from "lucide-vue-next";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "460px" };
const archived = ref(false);
const opened = ref("nothing yet");

export default () => (
  <div style={frame}>
    <HkCardList>
      <HkListRow
        clickable
        icon={Server}
        title="api-prod-01"
        subtitle="Press the row to drill through."
        v-slots={{ trailing: () => <HkBadge variant="success">Running</HkBadge> }}
        onClick={() => { opened.value = "api-prod-01"; }}
      />
      <HkListRow
        clickable
        icon={Server}
        title="api-prod-02"
        subtitle="The switch here owns its press."
        v-slots={{
          trailing: () => <HkSwitch modelValue={archived.value} onUpdate:modelValue={(v: boolean) => { archived.value = v; }} />,
        }}
        onClick={() => { opened.value = "api-prod-02"; }}
      />
    </HkCardList>
    <p>Last opened: {opened.value} · archived: {String(archived.value)}</p>
  </div>
);
```

```hikari rust
let switches = EventHandler::new(|_value: bool| {});

rsx! {
    div { style: "width:460px",
        CardList {
            has_rows: true,
            ListRow {
                clickable: true,
                icon: Some(MdiIcon::CubeOutline),
                icon_tone: StatTone::Primary,
                title: Some("api-prod-01".to_string()),
                subtitle: Some("Press the row to drill through.".to_string()),
                trailing: Some(rsx! {
                    Badge { variant: BadgeVariant::Success, "Running" }
                }),
            }
            ListRow {
                clickable: true,
                icon: Some(MdiIcon::CubeOutline),
                title: Some("api-prod-02".to_string()),
                subtitle: Some("The switch here owns its press.".to_string()),
                trailing: Some(rsx! {
                    Switch { checked: false, on_change: Some(switches.clone()) }
                }),
            }
        }
    }
}
```

Rust の `ListRow` は `click` emit を `onclick` として受け取ります。ミラーはそれを 2 回クローンし、1 度はポインターハンドラーへ、1 度は keydown ハンドラーへ渡すので、2 つの呼び出し箇所は 1 つのハンドラー値を共有し、どちらの腕もそれを生き延びることはできません。下の Vue の形がインタラクティブなほうです。1 行目は押すと件数を更新し、2 行目のスイッチはそれに触れずに切り替わります。伝播停止の契約が実際に動いている様子です。

## アクションレーン：オーバーレイ、常設、タッチメニュー

`actions` は行のオプションコントロールの配列です。`{ name, icon?, danger?, disabled?, onSelect }`。`name` は必須です。ボタンの唯一の同一性だからです。ポインター機器ではツールチップのテキスト、ツールチップが決して発火しないタッチではメニュー行のラベルになります。

`actionsMode` がレイアウトを選びます。`overlay`（デフォルト）は配列をフローの外に退避させます。行の幅を取らず、隠れたままで、操作中だけ末尾の内容を一時的に覆います。ポインター機器ではホバーまたはキーボードのフォーカスで、タッチではタップです。`persistent` は配列に最後の列を与え、見えたままにします。前者のレイアウトでは `role="toolbar"` と `actionsLabel` がレーンを名付けます。

レーンには 2 つ目の顔もあり、プロップではなくデバイスによって選ばれます。タッチ主体のビューポートでは、行はアクションごとのボタンの代わりに 1 つの `⋯` トリガーを描画します。そのトリガーは `aria-haspopup="menu"` と `aria-expanded` を持ち、行がアクション名であるポップアップメニューを開き、選ばれたアクションの `onSelect` だけが実行されます。`actionsMenuLabel` がそのトリガーとメニューのタイトルを名付け、`actionsLabel` にフォールバックします。

レーンは Vue 専用です。Rust の `ListRow` には `actions` も `actionsMode` もタッチのトリガーもなく、Rust の行のコントロールはホストが `trailing` に入れたものです。

```hikari tsx
import { HkCardList, HkListRow, type HkListRowAction } from "@celestia-island/hikari";
import { KeyRound, Server, Trash2 } from "lucide-vue-next";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "520px" };
const log = ref<string[]>([]);

const record = (name: string): HkListRowAction[] => [
  { name: "Rotate key", icon: KeyRound, onSelect: () => { log.value = [`${name}: rotate`, ...log.value]; } },
  { name: "Delete", icon: Trash2, danger: true, onSelect: () => { log.value = [`${name}: delete`, ...log.value]; } },
];

export default () => (
  <div style={frame}>
    <HkCardList>
      <HkListRow
        clickable
        icon={Server}
        title="api-prod-01"
        subtitle="Overlay lane — hover or focus the row."
        actions={record("api-prod-01")}
        actionsLabel="Record actions"
        actionsMenuLabel="Record actions"
      />
      <HkListRow
        icon={Server}
        title="api-prod-02"
        subtitle="Persistent lane — the array owns the last column."
        actions={record("api-prod-02")}
        actionsMode="persistent"
        actionsLabel="Record actions"
      />
    </HkCardList>
    <p>Log: {log.value.length ? log.value.join(" · ") : "nothing selected yet"}</p>
  </div>
);
```

レーンの押下を運ぶイベントはないので、行は依然として `click` というただ 1 つの emit だけを持ち、レーンがそれを生むことは決してありません。各アクションの `onSelect` が報告であり、[Tabs](./tabs.md) に付属する `actions` のアクションごとのコールバックとまったく同じです。

## 行の中の行アクションと、その隣の RowActions

いま 2 つのコンポーネントが「行の上の `⋯`」を提供しており、互換ではありません。

- **レーン**（このコンポーネントの `actions`）はリスト行の性質です。ポインター機器では名前付きアイコンボタンのツールバー、タッチでは単一のメニュートリガーで、行自身の最後の列の中に住み、`HkListRowAction` 配列で供給されます。
- **`HkRowActions`** は独立したゴーストのアイコンボタンで、任意の `HkMenu` ポップアップ、`open` / `select` の emit、`size` の段、ローカライズされたデフォルトのラベルを持ちます。テーブルと、カードリスト以外のあらゆるコンテナのための一般的な行コントロールのアフォーダンスです。[RowActions](./row-actions.md) を参照してください。

単純な `⋯` とメニューのアフォーダンスが欲しいカードリストは、レーンを使う代わりに `trailing` に `HkRowActions` を置けます。テーブルの行は `HkRowActions` を使い、レーンはまったく持ちません。
<!-- api:start -->
## API

### Vue

**プロップ**

| 名前 | 型 | デフォルト | 必須 |
| --- | --- | --- | --- |
| `icon` | `[Object, Function] as PropType<Component>` | `undefined` | — |
| `iconTone` | `String as PropType<StatTone>` | `"primary"` | — |
| `title` | `String` | `undefined` | — |
| `subtitle` | `String` | `undefined` | — |
| `value` | `String` | `undefined` | — |
| `chevron` | `Boolean` | `false` | — |
| `disabled` | `Boolean` | `false` | — |
| `clickable` | `Boolean` | `false` | — |
| `actions` | `Array as PropType<HkListRowAction[]>` | `undefined` | — |
| `actionsMode` | `String as PropType<HkListRowActionsMode>` | `"overlay"` | — |
| `actionsLabel` | `String` | `undefined` | — |
| `actionsMenuLabel` | `String` | `undefined` | — |

**イベント**

| イベント | ペイロード |
| --- | --- |
| `click` | <code>MouseEvent &#124; KeyboardEvent</code> |

### Rust

**プロップ** — `ListRow`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `icon` | `Option<MdiIcon>` | `None` | The leading glyph (Vue: an icon component through `HkIconChip`). |
| `icon_tone` | `StatTone` | `StatTone::Muted` | — |
| `title` | `Option<String>` | `None` | — |
| `subtitle` | `Option<String>` | `None` | — |
| `value` | `Option<String>` | `None` | Right-aligned state text before the trailing slot ("On", "Auto"). |
| `chevron` | `bool` | `false` | Decorative navigation chevron after the trailing slot (aria-hidden). |
| `disabled` | `bool` | `false` | Whole-row disabled: aria-disabled, no tab stop, no click. |
| `clickable` | `bool` | `false` | Whole-row click (drill-through). |
| `onclick` | `Option<EventHandler<MouseEvent>>` | `None` | — |
| `trailing` | `Option<Element>` | `None` | The trailing slot: badges, switches, actions. |
| `children` | `Element` | `(empty)` | — |

<!-- api:end -->

## 値・シェブロン・無効行

`value` はメイン列とトレーリングスロットの間に右寄せの状態テキスト列を追加します——"On"、"Auto"、件数など——省略記号で切り詰めるスタイルなので、長い値がトレーリングのコントロールを行外へ押し出しません。`chevron` はトレーリングスロットの後に装飾用の `ChevronRight` を追加します（aria-hidden）——ドリルインできる行を示し、ラベルは増やしません。

`disabled` は行全体を無効にします——`aria-disabled="true"` を描画し、タブ停動点とクリック時のホバー契約を外し、クリック可能な行はポインタ押下でも Enter や Space でも `click` を発行しなくなります。トレーリングの内容は独自の stopPropagation ガードを保つため、ホストが有効のままにするスイッチやボタンは自分の押下を引き続き所有します。

Rust のミラーは同じ 3 つのフィールド（`value: Option<String>`、`chevron: bool`、`disabled: bool`）を持ち、同じ `hk-list-row-value`、`hk-list-row-chevron`、`hk-list-row-disabled` のマークアップを描画し、無効な行は tabindex、クリック、keydown ハンドラを外します。

## アクセシビリティ

- 行は `role="listitem"` です。`CardList` がその周りに `role="list"` を用意し、2 つは一体です。リストの外のリスト項目は、特に何としても読み上げられません。
- 行を到達可能にするのは `clickable` です。`tabindex="0"` と Enter / Space のハンドラーを足すので、行は 1 つのタブの停止点になり、ロールを主張せずにボタンのように振る舞います。すでにナビゲートするコンテナ（リンクで包まれたタイル）の中の `clickable` な行は、1 つの停止点に 2 つのアクティベーションを置くことになります。
- アイコンチップは `aria-hidden` なので、アイコンだけの行にはアクセシブルなテキストがまったくありません。そうした行にはタイトルかサブタイトルを与えるか、チップが代弁しているテキストをデフォルトスロットに持たせてください。
- **[D]** チップのデフォルトの色合いが異なります。Vue の `iconTone` は `primary` がデフォルトですが、Rust の `icon_tone` フィールドは自前の `#[default]` を持たないため `StatTone` のデフォルトである `muted` にフォールバックします。プライマリのチップを先頭に立てたい Rust の行は `icon_tone: StatTone::Primary` を明示的に渡さなければなりません。省略すると、Vue の行が色付きのチップを表示するところで灰色のチップが描画されます。
- 各アクションの `name` はボタンのアクセシブル名（`aria-label`）であり、装飾ではありません。`name` のないアクションは名前のないボタンを描画します。`actionsLabel` がツールバーを名付けるので、レーンはばらばらのボタンの連なりではなく「Record actions, toolbar」として届きます。
- タッチではレーンは `aria-haspopup="menu"` と `aria-expanded` を持つ 1 つのトリガーに畳まれるので、開いた状態が読み上げられます。メニュー自身の行は、ポインターのレーンがツールチップとして示すのと同じ名前を持ちます。
- クリックのガードは意味的なもので、見た目だけのものではありません。これがなければ行レベルの削除がドリルスルーも行い、キーボードのユーザーは 1 回の Enter で 2 つの操作を得てしまいます。

## 関連コンポーネント

- [CardList](./card-list.md) — 行を積み、細い罫線を描き、空状態を描画する面。
- [RowActions](./row-actions.md) — カードリストの項目ではない行のための、独立した `⋯` トリガーとそのメニュー。
- [Badge](./badge.md) — 末尾のセルの通常の中身。
- [Switch](./switch.md) — クリックのガードを証明する末尾のコントロール。行を開かずに切り替わります。
- [IconChip](./icon-chip.md) — 先頭のアイコンが描画されるチップ。色調のパレットを持ちます。
