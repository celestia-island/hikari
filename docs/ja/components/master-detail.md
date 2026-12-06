---
title: マスターディテール
icon: columns-2
component:
  layer: layer3
  group: page-scaffold
  order: 400
  vue: HkMasterDetail
---

# MasterDetail

`HkMasterDetail` はファミリー標準の 2 ペイン型の一覧＋詳細コンソールです。受信トレイ、リプレイのブラウザ、監査ログ、MOD の一覧など、行を 1 つ選ぶとその内容が一覧の隣に表示されるあらゆる一覧に使えます。全体は**ホストが高さを決める**（ルートに `height: 100%`）1 つの高さいっぱいのフレックス行で、一覧の列は固定幅の隙間のないサイドバー、詳細の領域が残りを取って内部でスクロールし、**カードの装飾を持ちません**。角の丸みも影も余白もありません。ページ自体は決してスクロールしません。

- 行とその内容を同時に見せる必要があり、一覧が長くて自前のスクロールを要する程度のときに使います。
- 詳細は**レイアウトの領域**で、浮かぶカードではありません。これは記録された製品上の判断なので、そのペインをカードで包まないでください。
- 選択はホストのものです。コンポーネントは `detailOpen` を受け取り、`close` を返します。どの行が選ばれているかをコンポーネントが持つことはありません。
- 一覧と詳細を同時に見せず、切り替えるページは [AdaptiveDialog](./adaptive-dialog.md)、レコードのグリッドは [AdminTablePage](./admin-table-page.md) です。

## インポート

```tsx
import { HkMasterDetail, type HkMasterDetailSlots } from "@celestia-island/hikari";
```

`HkMasterDetail` には **Rust の対応物がありません**。クレートは `MasterDetail` を出荷していないので、以下の 3 セクションはすべて TSX のフェンスです。

## 2 つのペイン、頭の帯、閉じる手段

一覧の列は `listWidth` の幅（既定は `"20rem"`）で、1px の区切り線が付きます。詳細が残りの幅を取ります。`listWidth` が取るのはグリッドのトラックではなく素の CSS の**幅**です。トラックに見える値（`minmax(…)`、`1fr`、`repeat(…)`）は拒否され、`20rem` に置き換えられ、異なる不正値ごとに開発時のみ 1 回警告が出ます。以前の文法はトラックで、これは幅としては不正だったため、ブラウザが宣言を破棄して列が潰れました。

詳細ペインの頭の帯（`.hk-master-detail-detail-head`）は、中身があるときだけ描画されます。ホストの `actions` スロット、閉じる手段、またはその両方です。閉じる手段自体も、詳細が**開いて**いて `close` のリスナーが束縛されているときだけ描画されます。ホストが解除できないペインには押すべきボタンがなく、閉じたペインには閉じるものがありません。アクションは閉じるボタンより前に来ます。

`detailTitle` は必須です。詳細の領域に名前を与え、狭いウィンドウ形式ではウィンドウの可視タイトルになります。

```hikari tsx
import { HkMasterDetail } from "@celestia-island/hikari";
import { ref } from "vue";

const messages = [
  { id: "m-1", from: "ada", subject: "Edge rollout", body: "Can we stage the rollout on edge-eu first?" },
  { id: "m-2", from: "grace", subject: "Budget", body: "The October budget is 12% over the plan." },
  { id: "m-3", from: "linus", subject: "Incident 41", body: "Postmortem draft is in the wiki under IR-41." },
];

const selected = ref<string | null>("m-1");

export default () => (
  <div style={{ height: "320px", border: "1px solid rgb(var(--color-text) / 12%)" }}>
    <HkMasterDetail
      detailOpen={selected.value != null}
      detailTitle="Message"
      emptyTitle="Pick a message"
      emptyDescription="The roster on the left lists every message in this mailbox."
      listWidth="16rem"
      onClose={() => { selected.value = null; }}
      v-slots={{
        list: () => (
          <ul style={{ listStyle: "none", margin: 0, padding: 0 }}>
            {messages.map((message) => (
              <li key={message.id}>
                <button
                  type="button"
                  aria-current={selected.value === message.id ? "true" : undefined}
                  onClick={() => { selected.value = message.id; }}
                  style={{ display: "block", width: "100%", textAlign: "left", padding: "8px" }}
                >
                  {message.subject}
                </button>
              </li>
            ))}
          </ul>
        ),
        detail: () => {
          const message = messages.find((entry) => entry.id === selected.value);
          return message ? (
            <article>
              <h2>{message.subject}</h2>
              <p>{message.from}</p>
              <p>{message.body}</p>
            </article>
          ) : null;
        },
      }}
    />
  </div>
);
```

## 狭いビューポート：2 つの形式

`splitAt`（既定は `768`、ファミリーのスマートフォンのブレークポイント）未満では 2 つの狭い形式があり、どちらになるかは幅ではなく**解除できるかどうか**で決まります。

- `close` を束縛するホストは選択を解除できるので、詳細は `HkModal` に乗ります（スマートフォンではボトムシートとしてドッキングします）。モーダルは**マウントされたまま**で `detailOpen` によって駆動されるため、閉じればウィンドウ自身の退場モーションが走りフォーカスが復元されます。閉じている最中にアンマウントすると、キーボードのフォーカスが `<body>` に取り残されてしまいます。
- `close` を**束縛しない**ホストは選択を解除できません。モーダルにすると、スクリム・フォーカストラップ・body スクロールのロックで利用者を閉じ込めてしまうので、代わりに詳細が列全体になります。ナビゲーションはホストが持ち、オーバーレイはまったくありません。

### 形式を描画のたびに決め直す理由

この判断は意図的に、描画のたびに読み直されます。`instance.vnode.props.onClose` は追跡されない読み取りなので、computed にすると最初の答えを固定してしまい、マウント後に `close` を束縛したホストは誤った形式に閉じ込められます。

```hikari tsx
import { HkMasterDetail } from "@celestia-island/hikari";
import { ref } from "vue";

const items = ["Alpha", "Bravo", "Charlie"];
const picked = ref<string | null>(null);

// A dismissable host: on a narrow viewport this pane becomes the window.
export default () => (
  <div style={{ height: "300px" }}>
    <HkMasterDetail
      detailOpen={picked.value != null}
      detailTitle="Item"
      closeLabel="Close item"
      onClose={() => { picked.value = null; }}
      v-slots={{
        list: () => (
          <ul style={{ listStyle: "none", margin: 0, padding: 0 }}>
            {items.map((item) => (
              <li key={item}>
                <button type="button" onClick={() => { picked.value = item; }}>{item}</button>
              </li>
            ))}
          </ul>
        ),
        detail: () => <p>{picked.value}</p>,
        actions: () => <button type="button">Copy</button>,
      }}
    />
  </div>
);
```

プレビューの幅を 768px 未満にすると、同じマークアップがボトムシートになります。`onClose` の束縛を外すと、代わりにインラインの列になります。コンポーネントの他の部分は何も変わりません。

## 空の状態、スクロールのレール、スロット

広いレイアウトで `detailOpen` が false のとき、詳細ペインは詳細の代わりに `HkEmptyState`（`boxed`、`emptyTitle` / `emptyDescription` / `emptyIcon` 付き）を描画します。右半分が空白だと、壊れたレイアウトに見えてしまうからです。`emptyTitle` はローカライズされた「Nothing selected」にフォールバックします。

2 つのインライン形式はどちらも、スクロールする箱ではなくペインに取り付けた**オーバーレイのスクロールバーのレール**を持ちます。スクロールする箱の中のトラックは内容と一緒に動いてしまうからです。狭い**ウィンドウ**形式には自前のレールがありません。`HkModal` の本体がスクロールし、そのレールはモーダルのものです。

3 つのスロットは単純な描画で、ペインは**状態を渡しません**。`list` は一覧の列、`detail` は選択された本体、`actions` は末尾側の頭のアクション（閉じる手段の前に描画されます）です。

```hikari tsx
import { HkMasterDetail } from "@celestia-island/hikari";
import { ref } from "vue";

const entries = Array.from({ length: 24 }, (_, i) => ({ id: `row-${i}`, label: `Replay ${i + 1}` }));
const open = ref(false);

export default () => (
  <div style={{ display: "grid", gap: "12px" }}>
    <div style={{ height: "260px" }}>
      <HkMasterDetail
        detailOpen={open.value}
        detailTitle="Replay"
        emptyTitle="No replay selected"
        emptyDescription="Pick a replay from the roster."
        splitAt={4000}
        v-slots={{
          list: () => (
            <div>
              <div style={{ display: "flex", justifyContent: "space-between", padding: "8px", fontSize: "12px" }}>
                <span>Replays</span>
                <span>{entries.length}</span>
              </div>
              <ul style={{ listStyle: "none", margin: 0, padding: 0 }}>
                {entries.map((entry) => (
                  <li key={entry.id}>
                    <button type="button" onClick={() => { open.value = true; }} style={{ width: "100%", textAlign: "left", padding: "6px 8px" }}>
                      {entry.label}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          ),
          detail: () => {
            const last = entries[entries.length - 1];
            return (
              <div>
                <p>Frame timeline for {last?.label}.</p>
                {Array.from({ length: 20 }, (_, i) => (
                  <p key={i} style={{ margin: 0 }}>t = {i * 0.5}s</p>
                ))}
              </div>
            );
          },
        }}
      />
    </div>
    <button type="button" onClick={() => { open.value = !open.value; }}>Toggle detail</button>
  </div>
);
```

`splitAt={4000}` は実際のどのビューポートでも狭いインライン形式を強制するので、一覧が隣になくてもペインのレールとスクロールが機能することを確かめる一番簡単な方法です。

<!-- api:start -->
## API

### Vue

**プロップ**

| 名前 | 型 | デフォルト | 必須 |
| --- | --- | --- | --- |
| `detailOpen` | `Boolean` | `false` | — |
| `detailTitle` | `String` | — | ✓ |
| `emptyTitle` | `String` | `""` | — |
| `emptyDescription` | `String` | `undefined` | — |
| `emptyIcon` | `[Object, Function] as PropType<Component>` | `undefined` | — |
| `listWidth` | `String` | `"20rem"` | — |
| `splitAt` | `Number` | `768` | — |
| `closeLabel` | `String` | `undefined` | — |

**イベント**

| イベント | ペイロード |
| --- | --- |
| `close` | — |

<!-- api:end -->

## アクセシビリティ

- 詳細の領域は `detailTitle` で名前を付けた `role="region"` の `section` なので、スクリーンリーダーの利用者がジャンプできるランドマークになります。`detailTitle` が任意ではなく必須なのはそのためです。
- 閉じる手段はアイコンだけの `HkIconButton` で、`aria-label` は `closeLabel`（既定はローカライズされた「Close」）です。描画されるのは `close` のリスナーがあり詳細が開いているときだけで、何もできないコントロールがタブ順に入ることはありません。
- 狭いウィンドウ形式では同じ `closeLabel` がモーダル自身の閉じるボタンにも転送されるので、ホストの独自ラベルはどちらの形式でも同じように読まれます。
- 一覧の列には組み込みの role も名前も**ありません**。`list` スロットの内容が自分の意味論（`ul`、テーブル、`HkScrollContainer` など）を持ちます。コンポーネントはそこにラベルを付けません。
- 空の状態は `HkEmptyState` で、`emptyTitle` から自分の名前を得ます。2 つのペインがスクリーンリーダーにとって紛らわしいなら、ホストの `list` スロットがどちらがどちらかを伝えるべきです。
- ペインのスクロールバーのレールは装飾的な部品です。スクロール自体はネイティブなので、キーボード利用者はレールではなく通常のフォーカスでペインの中を移動します。

## 関連コンポーネント

- [AdminTablePage](./admin-table-page.md) — 一覧のページです。ヘッダーと状態を持つページ全体の一覧で、詳細を画面に残す必要がないときに使います。
