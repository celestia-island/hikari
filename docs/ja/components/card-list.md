---
title: Card List カードリスト
icon: layout-list
component:
  layer: layer2
  group: tables-lists
  order: 30
  vue: HkCardList
  rust: CardList
---

# Card List

`HkCardList` は標準のヘアラインリストです。余白のないカードのボディが、細い罫線で区切られた行の `role="list"` 列になっています。各行は `HkListRow` で、任意の色調付きアイコンチップ、メイン列（タイトル、サブタイトル、自由形式の内容）、バッジ・スイッチ・コントロールのための末尾のレーンからなります。この構造がコンポーネントになる前に 10 ものコンソール画面でコピペされていたから存在します。縁のある面、`px-4 py-3` の行、12px の溝、行間の細い罫線です。

- レコードが*グリッド*である——幅を持つ列、ソート、選択、一括操作——なら [HkTable](./table.md) を使ってください。リストの行には列もヘッダーもありません。
- 行にエディターと行ごとの検証行が必要なら [HkEditableTable](./editable-table.md) を使ってください。
- アイコン、タイトル、末尾のステータスを持つレコードのリストはまさにこのコンポーネントの仕事です。そうしたリストを含む見出し付きのセクションには、[HkSectionCard](./section-card.md) に入れてください。

## インポート

```tsx
import { HkCardList, HkListRow, type HkListRowAction, type HkListRowActionsMode } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // CardList, ListRow, MdiIcon, StatTone
use hikari_components::prelude::*; // CardListProps, ListRowProps, rsx!, VNode
```

Rust の形は 2 つの通常の関数、`CardList(CardListProps { … })` と `ListRow(ListRowProps { … })` です。`CardList` は Vue とまったく同じく、子を `padded: false` の `Card` で包みます。違いは行が存在するかどうかをどう判断するかで、それが 2 つ目の節の主題です。

## 行：アイコン、タイトル、サブタイトル、末尾のレーン

`HkListRow` が行の形です。`icon`（`HkIconChip` として描画）、`iconTone`（デフォルトは `primary`、`HkStatCard` のパレット）、`title`、`subtitle`、メイン列の残りすべてのためのデフォルトスロット、そしてバッジ・スイッチ・小さなボタンのために右端に固定された `trailing` スロットです。どの部分も任意で、タイトルだけの行も正当ですし、デフォルトスロットだけの行が自由形式の場合です。

行は**リスト項目であって、ボタンではありません**。行全体をドリルスルーにするときは `clickable` を設定します。これにより `tabindex="0"`、`hk-list-row-clickable` クラス（カーソル、フォーカス、ホバーの契約）が加わり、行自体がフォーカスされているときのポインタークリック*および* Enter / Space で発火する `click` emit が付きます。フォーカス可能な子からバブルしてくるキーには手を出しません。Vue の形では末尾レーン内のクリックはそのラッパーで止まるので、そのレーンにあるスイッチや削除ボタンは自分の押下を所有し、行のドリルスルーを二重に発火させることはありません。Rust のミラーもレーンを包みます（`div.hk-list-row-trailing`、カードリストのシートでスタイル付け）が、そのラッパーにはクリックのストッパーがありません。末尾の押下は依然として行のハンドラーへバブルし、ドリルスルーも発火させてしまいます。Vue の形はラッパーで止めます。[ListRow](./list-row.md) も同じ差異を記録しています。

```hikari tsx
import { HkCardList, HkListRow, HkBadge } from "@celestia-island/hikari";
import { AlertTriangle, Database, Server } from "lucide-vue-next";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "440px" };

export default () => (
  <div style={frame}>
    <HkCardList>
      <HkListRow
        icon={Server}
        title="edge-proxy"
        subtitle="eu-west-1 · 3 replicas"
        v-slots={{ trailing: () => <HkBadge variant="default">healthy</HkBadge> }}
      />
      <HkListRow
        icon={Database}
        title="billing-db"
        subtitle="eu-central-1 · primary"
        v-slots={{ trailing: () => <HkBadge variant="success">synced</HkBadge> }}
      />
      <HkListRow
        icon={AlertTriangle}
        iconTone="warning"
        title="audit-archive"
        subtitle="us-east-1 · read-only replica"
      />
    </HkCardList>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:440px",
        CardList {
            has_rows: true,
            ListRow {
                icon: Some(MdiIcon::CubeOutline),
                title: Some("edge-proxy".to_string()),
                subtitle: Some("eu-west-1 · 3 replicas".to_string()),
                children: empty_vnode(),
            }
            ListRow {
                icon: Some(MdiIcon::Package),
                title: Some("billing-db".to_string()),
                subtitle: Some("eu-central-1 · primary".to_string()),
                children: empty_vnode(),
            }
            ListRow {
                icon: Some(MdiIcon::Layers),
                title: Some("audit-archive".to_string()),
                subtitle: Some("us-east-1 · read-only replica".to_string()),
                children: empty_vnode(),
            }
        }
    }
}
```

グリフが違うのは意図的です。Vue 側は lucide のセット全体（`Server`、`Database`）を持つのに対し、`MdiIcon` は固定の enum でデータベースや盾のグリフがありません。そのため公開されている最も近い代替（`CubeOutline`、`Package`、`Layers`）を使います。同じリストで、絵柄が 3 つ違うだけです。ミラーについて構造上の注意が 2 つあります。第一に、`has_rows` は明示的なフラグです。Rust の `Element` は常に存在するので、Vue が行う「デフォルトスロットは何か描画したか?」の検査は存在しえません。行を渡すときは常に `has_rows: true` を渡してください。そうしないとリストは空の分岐を描画します。第二に、ミラーの `ListRow` は `children` を**必須**としており（デフォルトがありません）、空のデフォルトスロットは `empty_vnode()`——プレリュードの空のテキストノード——で書きます（`rsx! {}` には要素もブレース式もなく、マクロは `Expected element, braced expression, or control flow` で拒否します）。`trailing` は `Some(rsx! { … })` のスロットで、このサンプルでは省略しているため、Rust のカードにバッジがなく TSX のカードにあるのです。

## 空状態、そして「行なし」とは何か

空の分岐は、Vue のプロップに対応物がない点です。コンポーネントはスロット関数ではなくデフォルトスロットの**描画された** vnode を検査し、コメントのプレースホルダー、空の子配列、false の要素からなるフラグメントを*何も描画されていない*とみなします。これが標準的なイディオムを機能させます。空の配列に対する `<HkListRow v-for="row in rows">` も `v-if` による行も空として読まれるので、リストは空の縁のあるカードを表示するのではなく空のレーンに畳まれます。

`empty` スロットは**リストの面全体**を置き換えます（`role="list"` のラッパーも細い罫線もなし）。`empty` スロットも行もなければ、ボディはカードの中で単に空になります。どちらの場合もリストは余白のないカードの中にあるので、空状態のレーンは自前の内側の余白を用意します。

`total` はスクロール進捗の分母です。最も近い有効な [HkScrollProgressDock](./scroll-progress-dock.md) に転送され、省略するとドックは届けられた DOM の行を数えます。完全に届けられたリストには正しく、ウィンドウ化されたリストでは低めにずれます。

```hikari tsx
import { HkCardList, HkListRow, HkEmptyState } from "@celestia-island/hikari";
import { Server } from "lucide-vue-next";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "440px" };
const servers = ref<{ id: string; name: string; region: string }[]>([]);

export default () => (
  <div style={frame}>
    <HkCardList
      total={12}
      v-slots={{
        default: () =>
          servers.value.map((server) => (
            <HkListRow
              icon={Server}
              title={server.name}
              subtitle={server.region}
            />
          )),
        empty: () => (
          <HkEmptyState
            title="No servers yet"
            description="Register a host to see it here."
          />
        ),
      }}
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:440px",
        CardList {
            has_rows: false,
            empty: Some(rsx! {
                div { style: "padding:32px;text-align:center",
                    p { "No servers yet" }
                    small { "Register a host to see it here." }
                }
            }),
        }
    }
}
```

TSX のカードは空で始まり `empty` レーンを表示します。行のあるリストの最後の行を削除すれば、ホスト側の `v-if` なしで同じレーンに戻ります。Rust のカードも同じ分岐で、`has_rows: false` で駆動されます。そしてその `children` は完全に省略されており、ミラーの `CardList` はそれを必要としません（children が必須なのは `ListRow` だけです）。

## 行アクション：オーバーレイのレーンとタッチメニュー

`actions` は行を、名前付きのコマンドを持つレコードに変えます。ポインター機器では配列はインラインのアイコンボタンのレーンとして描画され、各ボタンはその `name` で名付けられます（その文字列はボタンのアクセシブル名*であり*ツールチップでもあります）。`danger` は破壊的に塗り、`disabled` は押下を拒否します。レーンは `actionsLabel` で名付けられた `role="toolbar"` で包まれ、ホバー / focus-within で現れます。隠れている間は行の幅を一切取りません。`actionsMode: "persistent"` はレーンをフローの中に移し、見えたままにします。

タッチ主体のクライアント（`hover: none` または `pointer: coarse`）では、ツールチップが決して発火しないため、同じ `actions` 配列が `HkMenu` ポップアップを開く単一の ⋯ トリガーになります。この切り替えは自動で、`actionsMenuLabel` がトリガーとメニューのタイトルを名付けます（`actionsLabel` にフォールバック）。行の内側をタップするとオーバーレイのレーンが現れ、他のどこかをタップすると閉じます。

すべてのアクションに `name` が必要です。メニューの選択が戻す際のキーなので、同じ名前の 2 つのアクションは同じ項目です。行ごとに一意に保ってください。

```hikari tsx
import { HkCardList, HkListRow, HkSwitch, type HkListRowAction } from "@celestia-island/hikari";
import { Bell, Pencil, Trash2 } from "lucide-vue-next";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "520px" };
const notify = ref(true);

const actions: HkListRowAction[] = [
  { name: "Edit alert", icon: Pencil, onSelect: () => {} },
  { name: "Mute", icon: Bell, onSelect: () => { notify.value = !notify.value; } },
  { name: "Delete alert", icon: Trash2, danger: true, onSelect: () => {} },
];

export default () => (
  <div style={frame}>
    <HkCardList>
      <HkListRow
        title="Disk usage above 90%"
        subtitle="eval on every 5 minutes"
        actions={actions}
        actionsLabel="Alert actions"
        v-slots={{
          trailing: () => (
            <HkSwitch
              modelValue={notify.value}
              onUpdate:modelValue={(v: boolean) => { notify.value = v; }}
            />
          ),
        }}
      />
      <HkListRow
        title="Certificate expires in 7 days"
        subtitle="checked nightly"
        actions={actions}
        actionsLabel="Alert actions"
        actionsMode="persistent"
        v-slots={{ trailing: () => <span>email</span> }}
      />
    </HkCardList>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:520px",
        CardList {
            has_rows: true,
            ListRow {
                title: Some("Disk usage above 90%".to_string()),
                subtitle: Some("eval on every 5 minutes".to_string()),
                trailing: Some(rsx! { span { "on" } }),
                children: empty_vnode(),
            }
            ListRow {
                title: Some("Certificate expires in 7 days".to_string()),
                subtitle: Some("checked nightly".to_string()),
                trailing: Some(rsx! { span { "email" } }),
                children: empty_vnode(),
            }
        }
    }
}
```

アクションのレーンは Vue 専用です。ミラーは行のシェル、アイコンチップ、タイトル / サブタイトル / デフォルトスロット、末尾スロットを引き継ぎますが、`actions` / `actionsMode` / `actionsLabel` / `actionsMenuLabel` は引き継ぎません。そのため行ごとのコマンドが必要な Rust のリストは、それを `trailing` の**内側**かデフォルトスロットに描画し、クリック処理（とタッチメニュー）を自分で所有します。コマンドが両方の形で同じように振る舞う必要があるなら、Rust のホストにはミラーが引き継いでいる [HkTable](./table.md) の `manageable` 列のほうが適しています。

`HkCardList` 自身の Vue のプロップ一覧は短く、`total` だけです。このページが説明する Vue API の残りは `HkListRow`（そのプロップ、`click` emit、スロット）にあり、上の生成された表はそれを扱っていません。表はページの `component.vue` / `component.rust` の名前に対して生成されるもので、行は 2 つ目のエクスポートだからです。

<!-- api:start -->
## API

### Vue

**プロップ**

| 名前 | 型 | デフォルト | 必須 |
| --- | --- | --- | --- |
| `total` | `Number` | `undefined` | — |

### Rust

**プロップ** — `CardList`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `has_rows` | `bool` | `false` | Whether the default slot actually rendered any row (Vue probes the vnode array; see the header delta). |
| `empty` | `Option<Element>` | `None` | The empty slot: rendered INSTEAD of the list surface when `has_rows` is false (Vue: the `empty` slot). |
| `children` | `Element` | `(empty)` | — |

<!-- api:end -->

## アクセシビリティ

- 行のリストは本物の `role="list"` で、その子は `role="listitem"` です。したがってスクリーンリーダーは項目数を読み上げます。アイコンチップは契約上装飾（`aria-hidden`）なので、行の意味はタイトル / サブタイトルのテキストに宿らなければなりません。唯一のラベルをチップに入れないでください。
- `clickable` な行は Enter / Space ハンドラー付きの `<div role="listitem" tabindex="0">` です。到達も操作もできますが、リンクでもボタンでも**ない**ので、独自のロールを持たないリスト項目として読み上げられます。ナビゲーションとして読み上げるべきドリルスルーは、代わりに行のメインコンテンツの中に `<button>` や `<a>` を包むべきです。Vue の形では、フォーカス可能な子（スイッチ、レーンのボタン）で押されたキーはその子に委ねられますが、ミラーのキーハンドラーにはそのようなターゲットの検査がないため、クリック可能な Rust の行の中のフォーカスされたコントロールで Enter を押すと、行の `onclick` も実行されます。
- ポインター用のアクションレーンは `actionsLabel` で名付けられた `role="toolbar"` で、アクションごとに 1 つの名前付きボタンを持ちます。`actionsLabel` がなければツールバーは名前なしです。タッチの形は 1 つの `aria-haspopup="menu"` トリガーで、その `aria-expanded` がポップアップに追随します。
- 末尾レーンとアクションレーン内のクリックはそのラッパーで止まるので、これらのレーンにあるボタンが行のドリルスルーを発火させることは決してありません。キーボードの Enter が合成するクリックも含みます。
- `total` は進捗の分母にすぎません。リスト自体が読み上げることはなく、進捗を報告する面はドックのピルです。

## 関連コンポーネント

- [HkTable](./table.md) — レコードに幅、ソート、選択、一括の行アクションが必要なときの列グリッド。
- [HkEditableTable](./editable-table.md) — 検証付きのインライン編集のための編集可能グリッド。
- [HkSectionCard](./section-card.md) — 見出し、ヒント、フッターの注記でリストを枠取る、見出し付きセクション。
- [HkScrollProgressDock](./scroll-progress-dock.md) — `total` が流れ込むピル。長いリストの行を数えます。
- [HkEmptyState](./empty-state.md) — このリストの `empty` スロットが通常描画する標準の空レーン。
