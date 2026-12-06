---
title: 削除ゲートウィンドウ
icon: trash
component:
  layer: layer3
  group: status-feedback
  order: 610
  vue: HkDeleteGateWindow
---

# DeleteGateWindow

確認のサーフェスは普通のウィンドウです（土台は [HkModal](./modal.md)）。タイトル、本体、閉じるを備え、ゲートが新しいオーバーレイを発明することはありません。
確認のコントロールは [HkSerpentineUnlock](./serpentine-unlock.md) で、`danger` のトーンでマウントされ、レーン、ハンドル、キーボードの経路、スナップバックを所有します。
メッセージスロットには [HkDeleteFact](./delete-fact.md) のチップを、重要な事実ごとに 1 つずつ入れる想定です。そうすればその行為は匿名の塊を指すのではなく、対象を目に見える形で名指しします。

他者のデータでコストが測られるあらゆる削除級のアクションに使ってください。ワークスペース、リポジトリの集合、添付付きのアカウントなどです。
スロットに関する HOUSE RULE はスタイルの提案ではなく契約の一部です。コピーはその物の名前（存在すればロケールごとの別名も）、所有者、サイズやカウンター、そしてそれに付随するすべてのものの名前を運ばねばならず、それぞれが事実チップで包まれます。
ボタンだけで足りる確認は [HkConfirmDialog](./confirm-dialog.md) です。このウィンドウはユーザーに実際の運動の注意を払わせるのであり、まさにそのために不可逆な行為にだけ取ってあります。

## インポート

```tsx
import { HkDeleteGateWindow } from "@celestia-island/hikari";
```

`HkDeleteGateWindow` は Vue 専用です。`packages/components/src` に `delete_gate_window.rs` も `pub fn DeleteGateWindow` もないため、このページの Rust 側にはこの波での対応物がありません。コンポーネントは薄い合成で、`HkSerpentineUnlock` の周りに `HkModal` を描画し、メッセージスロットを転送します。同じゲートを必要とする Rust ホストは、ミラーされたモーダルを自前の確認コントロールと組んで合成します。

## ウィンドウとそのメッセージ

`open` はウィンドウの可視性（`v-model:open`）、`title` はウィンドウのタイトル、デフォルトスロットはメッセージ領域です。ウィンドウがその周りのラッパーを描画するので、チップはクラス名を何も知らずに入ります。ウィンドウを閉じると行為は放棄されます。`update:open` が false になり、それ以外は何も起きません。`confirm` は、ゴールで解放された完全な走査の後にちょうど一度だけ発火し、親がそこで実際の削除を行います。

```hikari tsx
import { HkDeleteGateWindow, HkDeleteFact } from "@celestia-island/hikari";

export default () => (
  <HkDeleteGateWindow
    open
    title="Delete workspace"
    label="this workspace"
    grabHint="Hold the handle and follow the lane"
    trackingHint="Keep going"
    seed={7}
  >
    <HkDeleteFact label="Name" value="ml-lab" />
    <HkDeleteFact label="Owner" value="demiurge" />
    <HkDeleteFact label="Repositories" value="7" />
    <HkDeleteFact label="Attached" value="ci-cache, datasets, checkpoints" />
  </HkDeleteGateWindow>
);
```

`label` は確認するユーザーがこれから削除するもの（「this workspace」）で、ゲート自身のヒント行とアクセシブルな名前の中で走査を名指しします。したがって文に収まる名詞句に保ってください。`grabHint` はハンドルを掴む前の指示、`trackingHint` は追跡中の指示です。

## 走査、そのトーン、そのコスト

`turns` はコーナー数の範囲 `[min, max]`（両端を含みます）で、実際の数はその中のシード付きの抽選で、構築可能な奇数にスナップされます。レーンの最後の区間は構造的なので、偶数を要求すると下にクランプされ、範囲を省略するとデフォルトの `[3, 5]` が保たれます。より大きなリスクの削除はより多くのターンを要求し、それがこのジェスチャーのコストを調整する唯一のつまみです。

`seed` はレーンを再現可能にします。本番では省略し、マウントごとに新しいランダムな迷路が生成されます。テストとデザインレビューでは固定のシードを渡します。`disabled` は削除 RPC の処理中にゲートをオフにします。レーンはマウントごとに一度だけ生成されるので、同じウィンドウを開き直しても新しい迷路は描かれません。2 つ目の対象のために新しいレーンが必要な呼び出し側は、ウィンドウを再マウントします（`key` を変える）。ゲートコンポーネント自身の `resetKey` はこのラッパーによって転送されないからです。

```hikari tsx
import { HkDeleteGateWindow, HkDeleteFact } from "@celestia-island/hikari";

export default () => (
  <HkDeleteGateWindow
    open
    title="Delete account"
    label="this account"
    grabHint="Hold the handle and trace the whole lane"
    trackingHint="Keep going — release only at the end"
    turns={[5, 7]}
    seed={11}
  >
    <HkDeleteFact label="Name" value="ada" />
    <HkDeleteFact label="Owner" value="ada" />
    <HkDeleteFact label="Workspaces" value="2" />
  </HkDeleteGateWindow>
);
```

## イベントと親の仕事

ウィンドウは 3 つのことを報告します。`update:open`（ウィンドウが閉じることを求めた）、`confirm`（走査が完了した）、`cancel(progress)`（早すぎる解放で、ハンドルがレーンに沿ってどこまで進んだか `0..1` を運びます。親は記録しても無視しても構いません）。`confirm` での親の仕事は削除そのものであり、それが実行されている間ゲートはビジーのままです。そのために `disabled` があります。

```hikari tsx
import { HkDeleteGateWindow, HkDeleteFact } from "@celestia-island/hikari";
import { ref } from "vue";

const open = ref(true);
const deleting = ref(false);
const log = ref("");

function confirm(): void {
  deleting.value = true;
  log.value = "Deleting…";
}

export default () => (
  <div style={{ display: "grid", gap: "12px" }}>
    <HkDeleteGateWindow
      open={open.value}
      onUpdate:open={(value: boolean) => { open.value = value; }}
      title="Delete workspace"
      label="this workspace"
      grabHint="Hold the handle and follow the lane"
      trackingHint="Keep going"
      disabled={deleting.value}
      seed={3}
      onConfirm={confirm}
      onCancel={(progress: number) => { log.value = `Released at ${Math.round(progress * 100)}%`; }}
    >
      <HkDeleteFact label="Name" value="ml-lab" />
      <HkDeleteFact label="Owner" value="demiurge" />
    </HkDeleteGateWindow>
    <p style={{ margin: 0, fontSize: "13px" }}>{log.value}</p>
  </div>
);
```

上の `onConfirm` は `disabled` を反転させ、ゲートを凍結します。削除が走っている間、2 度目の押下でレーンが再び武装されることはありません。新しい対象でウィンドウを開き直す親は、対象の同一性も変えるべきです。レーン自体は `seed` か再マウントによってしか再シードされないからです。

**Vue 専用。** このページの例はすべて TSX 専用で、その理由は Import の項に述べたとおりです。この合成に Rust の双子はありません。Rust のページは、ミラーされたモーダルを自前の確認サーフェスとともにマウントすることで同じ形に到達し、レーン自身の契約については [SerpentineUnlock](./serpentine-unlock.md) にリンクします。

<!-- api:start -->
## API

### Vue

**プロップ**

| 名前 | 型 | デフォルト | 必須 |
| --- | --- | --- | --- |
| `open` | `Boolean` | `false` | — |
| `title` | `String` | — | ✓ |
| `label` | `String` | — | ✓ |
| `grabHint` | `String` | — | ✓ |
| `trackingHint` | `String` | — | ✓ |
| `turns` | `asPropType<[number, number]>(Array)` | `null` | — |
| `seed` | `Number` | `null` | — |
| `disabled` | `Boolean` | `false` | — |

**イベント**

| イベント | ペイロード |
| --- | --- |
| `update:open` | `boolean` |
| `confirm` | — |
| `cancel` | `number` |

<!-- api:end -->

## アクセシビリティ

ウィンドウは普通のモーダルのサーフェスです。`h1` のタイトル、メッセージスロット、閉じる経路を持ちます。Escape とオーバーレイはモーダル自身の閉じる規則に従うので、ゲートはファミリーの解除の契約を発明せずに継承します。
ゲート自身は `label` で名付けられた `role="group"` です。スクリーンリーダーのユーザーは「this workspace, group」を聞き、続いてヒント行を聞きます。ヒント行は `aria-live="polite"` で、試行が進むにつれて変わります。
ゲートはフォーカス可能（有効時は `tabindex="0"`、`disabled` 時は `-1`）で、完全なキーボード経路を持ちます。`Space` を長押しして掴み、矢印キーで操舵し、ゴールで `Enter` を押し、`Escape` でキャンセルします。したがってゲートはポインター専用のコントロールではありません。
親が完了した走査に対して動いている間、ゲートは `aria-busy` で、ヒント行は成功の印ではなくスピナーを示します。ゲートは削除が成功したかどうかを知りようがなく、そこにチェックマークを置けば自分が所有しない完了を主張してしまうからです。
事実チップはラベルと値を持つ素のスパンで、メッセージの中でテキストとして読まれます。その周りの文の構造を書くのは親の役目です（「Deleting … created by …」）。

## 関連コンポーネント

- [SerpentineUnlock](./serpentine-unlock.md) — このウィンドウが唯一の確認経路としてマウントする、意図的行為のコントロールです。
