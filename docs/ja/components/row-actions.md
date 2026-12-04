---
title: RowActions 行アクション
icon: ellipsis
component:
  layer: layer2
  group: tables-lists
  order: 50
  vue: HkRowActions
---

# RowActions

`HkRowActions` はデータ行の末尾に置く、ライブラリ標準の `⋯` です。名簿のサイズ段のゴーストのアイコンボタン 1 つで、ローカライズされたアクセシブル名を持ち、2 つのモードがあります。押下を報告するだけの**トリガー**（`open` で、ボタン自体を運ぶので、ウィンドウが閉じるときにフォーカスを戻せます）と、渡した項目の上に `HkMenu` ポップアップを載せて選択を報告する**メニュー**です。このコンポーネントが存在するのは、同じ `HkIconButton` と `MoreHorizontal` の組み合わせが画面ごとに手書きされていたからです。標準化しているのはグリフ、サイズの段、ラベル、クリックの隔離です。

- 行のオプションメニューを、その行の隣に開きたいときに使ってください。テーブルの行、パネルの行、カードリストではないあらゆるリストです。
- 所有するのはアフォーダンスであり、行き先ではありません。トリガーモードでは何が開くかを利用側が決め、メニューモードではポップアップはライブラリ自身のものです。メニューではなくウィンドウが必要な行はトリガーモードを選びます。
- 押下は祖先へ届かないように止められるので、クリック可能なセルや行の中に置かれたトリガーは自分だけを開きます。これは [CopyBadge](./copy-badge.md) が従うのと同じ契約であり、行レベルのドリルスルーが二重に発火しない理由です。
- **Vue 専用。** Rust の形はありません。`packages/components/src` は `RowActions` を出荷しておらず、ミラーのカードリストの行は行ごとのコントロールを [ListRow](./list-row.md) 自身の `actions` 配列で表現します。Rust のページは自前の `⋯` ボタンとメニューを描画します。

## インポート

```tsx
import { HkRowActions } from "@celestia-island/hikari";
import type { HkMenuItem } from "@celestia-island/hikari";
```

このコンポーネントはバレルからの単一のデフォルトエクスポートなので、1 つのインポート経路がコンポーネントと、`items` プロップが受け取る項目の型の両方をカバーします。

## 2 つのモード

`label` はトリガーのアクセシブル名で、メニューモードではポップアップのタイトルでもあります。省略するとライブラリのローカライズされた「Row actions」（`hikari::table.rowActions`）にフォールバックするので、名前のないケバブがページに現れることはありません。

`size` は `HkIconButton` のはしご——`16 | 24 | 28 | 32 | 36 | 40`——から段を選び、デフォルトは `28`、行管理パターンが標準とした名簿の段です。グリフはボックスに追随し、`28` までは 14 単位、`32` からは 16 単位なので、大きなトリガーは大きなリングの中の小さなケバブにはなりません。`disabled` はトリガーを暗くし、押下を飲み込み、メニューを開くことを妨げます。

```hikari tsx
import { HkRowActions } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const page: CSSProperties = { display: "grid", gap: "12px", width: "380px" };
const row: CSSProperties = { display: "flex", alignItems: "center", gap: "12px" };
const step: CSSProperties = { display: "flex", alignItems: "center", gap: "12px" };
const name: CSSProperties = { flex: "1 1 auto" };
const opened: string[] = [];

export default () => (
  <div style={page}>
    <div style={row}>
      <span style={name}>api-prod-01</span>
      <HkRowActions
        label="Actions for api-prod-01"
        onOpen={(opener: HTMLElement) => { opened.push(opener.tagName); }}
      />
    </div>
    <div style={step}>
      <HkRowActions size={24} label="Small" />
      <HkRowActions size={28} label="Default" />
      <HkRowActions size={32} label="Medium" />
      <HkRowActions size={40} label="Large" />
      <HkRowActions disabled label="Unavailable" />
    </div>
  </div>
);
```

その例の `opened` がトリガーモードの要点です。`open` のペイロードはトリガー自身の `<button>` 要素なので、呼び出し側はそれを管理ウィンドウに渡し、ウィンドウが閉じるときにフォーカスを戻す要素にできます。`null` になることはありません。自前の ref がまだ着地していなければ、クリックされた要素にフォールバックします。

## メニューモード

`items` を渡すと、同じボタンがメニューのアンカーになります。トリガーに `aria-haspopup="menu"` と `aria-expanded` が現れ、押すとポップアップが切り替わり、行が選ばれると（ポップアップが自分を閉じた後に）`HkMenuItem` 全体を添えて `select` を emit します。`HkMenuItem` のすべてのフィールド——`key`、`label`、`icon`、`danger`、`disabled`、`checked`、`badge`、ネストした `children`——が使えます。ポップアップは本物の `HkMenu` であり、その縮小コピーではないからです。

`placement` はデスクトップのポップアウトの位置を決め、デフォルトは `bottom-end` です。行はテーブルの末尾に並ぶので、`bottom-start` のパネルは画面からはみ出すからです。ライブラリ共通の 768px のブレークポイント以下では、同じポップアップが共有パネルの面にモバイルのボトムシートとしてドッキングし、placement は適用されなくなります。

同じ `⋯` をもう一度押すとメニューが閉じます。これは意図的です。このコンポーネントが置き換える手書きのケバブとメニューの組は再クリックで切り替わり、またポップアップ内のアンカーのヒット包含が、そうしなければその押下を飲み込むからです。

```hikari tsx
import { HkCardList, HkListRow, HkRowActions } from "@celestia-island/hikari";
import type { HkMenuItem } from "@celestia-island/hikari";
import { ExternalLink, KeyRound, Trash2 } from "lucide-vue-next";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "560px" };
const picked = ref("nothing yet");

const servers = [
  { name: "api-prod-01", address: "10.0.0.11", state: "Running" },
  { name: "api-prod-02", address: "10.0.0.12", state: "Degraded" },
];

const itemsFor = (name: string): HkMenuItem[] => [
  { key: "open", label: `Open ${name}`, icon: ExternalLink },
  { key: "rotate", label: "Rotate key", icon: KeyRound },
  { key: "delete", label: "Delete", icon: Trash2, danger: true },
];

export default () => (
  <div style={frame}>
    <HkCardList>
      {servers.map((server) => (
        <HkListRow
          key={server.name}
          title={server.name}
          subtitle={`${server.address} · ${server.state}`}
          v-slots={{
            trailing: () => (
              <HkRowActions
                label={`Actions for ${server.name}`}
                items={itemsFor(server.name)}
                onSelect={(item: HkMenuItem) => { picked.value = `${server.name}: ${item.label}`; }}
              />
            ),
          }}
        />
      ))}
    </HkCardList>
    <p>Picked: {picked.value}</p>
  </div>
);
```

<!-- api:start -->
## API

### Vue

**プロップ**

| 名前 | 型 | デフォルト | 必須 |
| --- | --- | --- | --- |
| `label` | `String` | `undefined` | — |
| `size` | <code>Number as PropType&lt;16 &#124; 24 &#124; 28 &#124; 32 &#124; 36 &#124; 40&gt;</code> | `28` | — |
| `disabled` | `Boolean` | `false` | — |
| `items` | `Array as PropType<HkMenuItem[]>` | `undefined` | — |
| `placement` | <code>String as PropType&lt; "bottom-start" &#124; "bottom-end" &#124; "top-start" &#124; "top-end" &#124; "right-start" &#124; "left-start" &gt;</code> | `"bottom-end"` | — |

**イベント**

| イベント | ペイロード |
| --- | --- |
| `open` | `HTMLElement` |
| `select` | `HkMenuItem` |

<!-- api:end -->

## アクセシビリティ

- トリガーは `HkIconButton` の本物の `<button type="button">` で、`aria-label` は `label`（またはローカライズされた「Row actions」）から来ます。表示テキストのない `⋯` にも名前があるのです。画面に複数の行があるときは行ごとのラベル（「Actions for api-prod-01」）を与えてください。「Row actions」を 20 回繰り返しても何も名付けていません。
- メニューモードではトリガーが `aria-haspopup="menu"` とライブな `aria-expanded` を持ち、開いた状態が読み上げられ、ポップアップが開く前に識別されます。ポップアップ自体は `label` で名付けられ（モバイルではシートのヘッダー、デスクトップではポップアウトのラベル）、その行は `role="menu"` の構造ではなく Tab で到達する普通のボタンです。完全な契約は [Menu](./menu.md) にあります。
- `disabled` はトリガーの `<button>` に（`HkIconButton` を通して）ネイティブの `disabled` 属性を置くので、利用不可として読み上げられ、押下を黙って飲み込むのではなくアクティベーションを飛ばします。トリガーは到達可能なままにして一部の項目だけを利用不可にしたいときは、メニュー自身の項目ごとの `disabled` を使ってください。
- トリガーはクリックの伝播を止めるので、行レベルのアクションが行レベルのナビゲーションも発火させることはありません。キーボードのイベントは止めません。自前の keydown ハンドラーで Enter を待つ行は依然としてそのキーを見ます。そうした行には [ListRow](./list-row.md) が文書化しているターゲットの検査を与えてください。
- グリフは名付けられたボタンの中の装飾です。グリフについて読み上げられることはなく、グリフの形に状態は乗っていません。

## 関連コンポーネント

- [ListRow](./list-row.md) — カードリストの行。その `actions` 配列はこのアフォーダンスのリスト形です。
- [Table](./table.md) — `RowActions` のトリガーが慣例的な末尾のセルになるコンテナ。
- [Menu](./menu.md) — メニューモードがマウントするポップアップ。項目、配置、キーボードの契約を備えます。
- [IconButton](./icon-button.md) — このコンポーネントが組成するボタン。行のコントロールが `⋯` でないときはこれを直接使ってください。
- [CopyBadge](./copy-badge.md) — セルの中で同じ「押下を止める」規則に従う、もう 1 つのインタラクティブな要素。
