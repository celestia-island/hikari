---
title: 通知ベル
icon: bell-dot
component:
  layer: layer3
  group: status-feedback
  order: 110
  vue: HkNotificationBell
---

# NotificationBell

`HkNotificationBell` はベルのトリガーと通知センターパネルを **1 つの合成** として提供します。未読ドットを載せたクローム段のアイコンボタンに、通知ジャーナルが記録したすべてを列挙するポップオーバーが付きます（閉じられるトースト、決着したブロッキングゲート、緊急アラートのエピソード、ホストが記録した永続チップ）。行ごとのコピー・閉じる・復元の操作口と「すべてクリア」のフッターも備えます。

- アプリシェルごとに 1 回、右上のボタン列に置きます。「何か見落としていたか」に答えるサーフェスです。
- ジャーナル自体は `useNotificationCenter` で、トーストファミリーの保存側の半分です。ベルはその上の 1 つのビューであり、記録の発信元ではありません。
- 配置はホストのものです。ファミリーの基準位置は右上のアクションクラスタで、設定の歯車の左にあるベルで、決してページ本文のボタンではありません。コンポーネント自身の仕事はトリガー、ドット、パネル本体です。
- このコンポーネントは **Vue 専用** です。コンポーネントクレートにベル、ポップオーバー、ジャーナルの Rust ミラーはありません。

## インポート

```tsx
import { HNotificationBell, recordNotification } from "@celestia-island/hikari";
```

`HNotificationBell` のプロップはちょうど 1 つ、`aboveChrome`（既定 `false`）です。ベルをホストのウィンドウキャプション帯に **載せて** マウントするときは `isNative()` を渡してください。それによりパネルは、吊り下げた行に埋もれることなく、タイトルバーより上のレイヤー（`#hk-top-root` / `--hk-z-top-layer`）に描画されます。ブラウザーの顔にはキャプション帯がないので、既定のままでかまいません。

## 読み取りの意味論 — パネルを開くことが既読の証

ドットが答えるのは「何か見落としていたか」であって、「画面に何かあるか」ではありません。パネルを開くとジャーナル全体が既読になります。未読フラグを消すのはそれだけで、行ごとの「既読にする」も明示的なコマンドもありません。ベルはその既読の印をトリガー自身に組み込みます。`dot` がオン、`dotVariant="primary"`、そして `dotLabel`（「未読の通知」）は件数が 0 より上にあるあいだだけ存在します。そのためボタンのアクセシブルな名前は、印が本物であるときにちょうど伸びます。

トリガーは `useChromeActionSize()` でサイズを決めたクローム段のゴーストアイコンボタンなので、検索や設定のボタンと同じ行に読めます。アクセシブルな名前は「Notifications」、`aria-haspopup="dialog"` を宣言し、`aria-expanded` をパネルと同期します。

記録は **再生なし** です。ジャーナルの項目は何が表示されたかの記録であって、ライブな再発火ではありません。トーストのアクションは呼び出し側のクロージャで、再生されることはありません。唯一の例外はスヌーズされた緊急アラートで、その項目は実際の `onResummon` 経路を運びます。`useEmergencyAlert` が配線し、緊急ファミリー自身の「もう一度表示」の文言でラベルされます。

```hikari tsx
import { HNotificationBell, recordNotification } from "@celestia-island/hikari";

recordNotification({ id: "demo:sync", kind: "custom", tone: "success", title: "Workspace synced" });
recordNotification({ id: "demo:quota", kind: "custom", tone: "warning", title: "Quota almost spent", code: "QUOTA_80", detail: "82% of the monthly quota is used." });
recordNotification({ id: "demo:api", kind: "custom", tone: "error", title: "API request failed", code: "E_TIMEOUT", detail: "The member list answered after 30s." });

export default () => (
  <div style={{ display: "flex", justifyContent: "flex-end", padding: "12px" }}>
    <HNotificationBell />
  </div>
);
```

この例はモジュールスコープで 3 つの項目を記録するので、パネルは開いた瞬間から内容を持ちます。記録で必須なのは `id`、`kind`、`tone`、`title` だけで、他のすべてのフィールドには既定値があります。

## 行 — トーン、グループ化、状態チップ

パネルは新しいものを先頭に並べ、本体は記録ごとではなく **異なるメッセージ** ごとに 1 行です。行はトーン＋タイトル＋コード＋詳細でグループ化され、最新のメンバーがグループの顔になります。その時刻、その状態、そのアクションです。2 つ以上の記録からなるグループは、トーンのグリフに件数バッジを載せます。

件数バッジはもう一度見る価値があります。両方の読者に向けて書かれているからです。見える上限は `99+` で `aria-hidden`、もう 1 つのスクリーンリーダー専用の span が上限のない組（「3 msgs」）を語ります。どちらもグリフの `aria-hidden` の箱の外にあります。

状態の語はタイトルのあとに兄弟チップとして現れます。スヌーズ中の項目には「Hidden」、クリアされたものには「Resolved」。タイトルの span の一部ではなく兄弟にしてあるのは意図的です。長いタイトルは省略され、省略記号が先に状態の語を食ってしまうからです。

行の詳細行は `code` をモノスペースの `<code>` として、そのあとに `detail` を描画します。どちらも任意です。タイムスタンプは `<time>` 要素で、可視テキストは今日なら `HH:mm`、それ以外は `MM-dd HH:mm` で、アクティブなロケールで `Intl.DateTimeFormat` を通して整形されます。

```hikari tsx
import { HNotificationBell, recordNotification } from "@celestia-island/hikari";

recordNotification({ id: "demo:same", kind: "custom", tone: "error", title: "Backup failed", code: "E_IO", detail: "Connection reset." });
recordNotification({ id: "demo:same-2", kind: "custom", tone: "error", title: "Backup failed", code: "E_IO", detail: "Connection reset." });
recordNotification({ id: "demo:info", kind: "custom", tone: "info", title: "Policy updated" });

export default () => (
  <div style={{ display: "flex", justifyContent: "flex-end", padding: "12px" }}>
    <HNotificationBell />
  </div>
);
```

同じ記録が 2 つあると `2` の件数を持つ 1 行にたたまれ、3 つ目は別のトーンの独立した行になります。

## 行ごとのアクション、モーション、空のパネル

各行は最大 3 つのコントロールをこの順で載せられます。

- **コピー** — トーストファミリーが既定でコピー可能と見なすトーン（error と warning）のときだけ。行自体が切り詰めているので、クリップボードには記録の **全体**（タイトル、コード、詳細を 1 行ずつ）を書きます。
- **閉じる** — 1 つの X がグループの閉じられるメンバーをすべて忘れます。ライブな緊急エピソードでは **オフ** になります。その項目が唯一の復元の取っ手を運ぶからです。
- **復元** — 復元可能なメンバー（`onResummon` を持つ `snoozed` 状態）ごとに 1 ボタンで、最初の 1 つだけではありません。同じエピソードが 2 つあれば 2 つのエピソードで、それぞれに自前のコールバックがあるからです。

行はライブラリ自身のリストの振り付け（ポップのフェード＆セトルと FLIP の移動）で出入りし、これはアニメーションバスに報告し、モーション低減、バスのパークフラグ、グローバルの CSS アニメーションスイッチの下では畳まれます。行が退出しているあいだ、リストは退出ウィンドウ（320 ms）のあいだパッチ前の高さを保つので、最下部のゴーストが縮むスクロールポートに切り取られることはありません。「No notifications yet」のキャプションはそのウィンドウのあとにはじめてマウントされるので、フェード中の行の下に描画されることはありません。

「すべてクリア」のフッターは行が存在するあいだだけ描画されます。空のジャーナルでもベルは表示され続けるので、ホストのクロームが初回利用でリフローすることはありません。そのときベルはただのゴーストアイコンボタンです。空状態で描画が変わるのは、ドットに報告すべき未読件数がないことと、パネル本体が行の代わりにキャプションを表示することだけです。

```hikari tsx
import { HNotificationBell, recordNotification } from "@celestia-island/hikari";
import { ref } from "vue";

const added = ref(false);

export default () => (
  <div style={{ display: "grid", gap: "8px", justifyContent: "end", padding: "12px" }}>
    <button
      type="button"
      onClick={() => {
        if (added.value) return;
        added.value = true;
        recordNotification({ id: "demo:late", kind: "custom", tone: "warning", title: "Disk almost full", detail: "92% of the export volume." });
      }}
    >
      Record an entry
    </button>
    <HNotificationBell />
  </div>
);
```

<!-- api:start -->
## API

### Vue

**プロップ**

| 名前 | 型 | デフォルト | 必須 |
| --- | --- | --- | --- |
| `aboveChrome` | `Boolean` | `false` | — |

<!-- api:end -->

## アクセシビリティ

- トリガーのアクセシブルな名前はバンドルの「Notifications」で、`dotLabel` は未読件数が 0 より上にあるあいだだけ存在します。したがって印は、それが真であるときにちょうどアクセシブルな事実として存在します。ただしそのためにはホストが `dotLabel` を配線している必要があります（`HkNotificationBell` は配線しています。`dot` だけを持つ手組みの `HkIconButton` は装飾を得るだけで、それ以外は何も得ません）。
- トリガーの `aria-haspopup="dialog"` は何が開くかを説明します。サーフェスは `sheetOnMobile` モードの `HkPopover` です。広い画面ではアンカー付きのフライアウト、スマートフォンではボトムシートで、ブレークポイントをまたいでも安全に生きたまま移れます。どちらのモダリティでも「Notifications」というタイトルを運びます。
- リストは `role="list"` を持つ `ul` です。空のキャプションがメッセージを担っているあいだ、行のないリストは `aria-hidden="true"` にされるので、スクリーンリーダーがその脇で空のリストを聞くことはありません。
- 件数バッジは 2 つに分かれています。見える `99+` は `aria-hidden` で、視覚的に隠された span が上限のない「N msgs」のテキストを担います。状態の語（「Hidden」/「Resolved」）は行の中のプレーンテキストです。
- 行ごとのコントロールはバンドルから取った `aria-label`（「Copy」「Dismiss」「Show again」）を持つアイコンボタンです。コピーボタンはさらにネイティブの `title` も運びます。アイコンだけが操作口のすべてだからです。
- 行のタイムスタンプはローカライズされた可視テキストを持つ `<time datetime="…">` なので、機械可読な瞬間はツールに届き、読み手は人間の形を聞きます。
- パネルは開示であって通知のストリームではありません。記録されたものを表示するだけで、中の何もライブ領域としては印されないので、パネルを開いているあいだに届いた行は読み上げられません。到着をアナウンスする必要があるホストは、自前のライブ領域が必要です。

## 関連コンポーネント

- [BlockingToast](./blocking-toast.md) — その決着がここに記録されるゲート。
- [EmergencyAlert](./emergency-alert.md) — スヌーズされたエピソードがこのパネルに復元アクション付きで現れる乗っ取り。
- [EmergencySnoozeTray](./emergency-snooze-tray.md) — ベルのパネルが閉じているあいだ、スヌーズされたエピソードを保持するクロームバーのトレイ。
