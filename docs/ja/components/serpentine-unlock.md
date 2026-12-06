---
title: 蛇行アンロック
icon: spline
component:
  layer: layer3
  group: status-feedback
  order: 612
  vue: HkSerpentineUnlock
  parent: delete-gate-window
---

# SerpentineUnlock

- これは**キャプチャではありません**。サーバー側での検証は一切行われません。破壊的な操作に、事故や手慣れた動作では起こせないだけの運動注意力のコストを払わせるために存在します。
- 削除ウィンドウの中で使ってください（[DeleteGateWindow](./delete-gate-window.md) はこれを唯一の確定コントロールとしてマウントします）。周囲の確認をホストが自前で持つ場合に限り、直接マウントします。
- 判断だけで足りる確認なら [HkConfirmDialog](./confirm-dialog.md) です。このコントロールのコストこそが要点なので、不可逆な行為に使います。

## インポート

```tsx
import { HkSerpentineUnlock } from "@celestia-island/hikari";
```

`HkSerpentineUnlock` は Vue 専用です。`packages/components/src` には `serpentine_unlock.rs` も `pub fn SerpentineUnlock` もないため、このページの Rust 側は今回のウェーブでは対応するものを持ちません。3 つの文字列プロップ `label`、`grabHint`、`trackingHint` が必須で、それ以外（`seed`、`turns`、`tone`、`disabled`、`resetKey`）は任意のチューニング用です。`tone` のデフォルトは `"danger"` です。

## レーンとハンドル

レーンはマウントごとに生成されます。3 行のポリラインで、垂直中央線上で左端から始まり、水平と垂直の脚を厳密に交互にしながら 3〜5 回のシード付き 90° の折り返しを作り、最後は水平な脚で中央線上の右端に戻って終わります。`turns` はコーナー数の範囲 `[min, max]` です。描画される数はその範囲内でシード付きで選ばれ、構成可能な奇数に丸められるため、偶数の指定は**下方向**にクランプされます。デフォルトは `[3, 5]` です。

`seed` はレーンを再現可能にします。本番では省略してください（マウントごとに新しい迷路が生まれるのが意図された動作です）。テストやデザインレビューでは固定値を渡します。`label` はこれから起きることを名付け（「this workspace」など）、`grabHint` はハンドルをつかむ前の指示、`trackingHint` は移動中の指示です。

```hikari tsx
import { HkSerpentineUnlock } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "24px", width: "520px" };

export default () => (
  <div style={column}>
    <HkSerpentineUnlock
      label="this workspace"
      grabHint="Hold the handle and follow the lane"
      trackingHint="Keep going"
      seed={7}
    />
    <HkSerpentineUnlock
      label="this account"
      grabHint="Hold the handle and trace the whole lane"
      trackingHint="Keep going — release only at the end"
      turns={[5, 7]}
      tone="danger"
      seed={11}
    />
  </div>
);
```

`tone` はデフォルトが `"danger"`（削除クラスの強調）で、中立的なゲートには `"default"` を使います。修飾クラスは `hk-serpentine--danger` です。レーン自体は `aria-hidden` の下にあるプレーンな SVG ポリラインで、走破済みのオーバーレイを `stroke-dashoffset` で描きます。視覚的な進捗は装飾であり、*通知される*進捗はヒント行です。

## 追跡、リリース、そしてスナップバック

静止位置のハンドルから 24px 以内の押下でハンドルをつかみます。レーンの他の場所での不用意なクリックはまず無視されるため、手が滑っても進行中のスナップバックを止めてしまうことはありません。追跡中はポインタがレーン上に投影され（最近傍点）、進捗は投影された弧の割合になります。垂直な脚のぶんレーンの弧は x 方向の幅より長いので、反対側の端に達するとちょうど 1 になります。追跡は意図的に寛容です。レーンから 30px 以内ではハンドルが追随し、その外ではハンドルはその場にとどまります（タッチの揺れが移動のコストになってはならないため）。失敗状態はありません。

98% 以上でのリリースで確定します。それより早いリリースは `cancel(progress)` を発行し、ハンドルをばねで戻します。`prefers-reduced-motion: reduce` の下では、そのばねは即時のリセットに縮みます。`disabled` はゲートを不活性にし、Tab 順から外します。`resetKey` はハンドルを元に戻し、外部からのキャンセル後に確定状態を消します。

```hikari tsx
import { HkSerpentineUnlock } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";
import { ref } from "vue";

const wrap: CSSProperties = { display: "grid", gap: "12px", width: "520px" };
const busy = ref(false);
const resetKey = ref(0);
const status = ref("Idle");

export default () => (
  <div style={wrap}>
    <HkSerpentineUnlock
      label="this workspace"
      grabHint="Hold the handle and follow the lane"
      trackingHint="Keep going"
      disabled={busy.value}
      resetKey={resetKey.value}
      seed={3}
      onConfirm={() => { busy.value = true; status.value = "Confirmed — deleting…"; }}
      onCancel={(progress: number) => { status.value = `Released at ${Math.round(progress * 100)}%`; }}
    />
    <button type="button" onClick={() => { busy.value = false; resetKey.value += 1; status.value = "Idle"; }}>
      Re-arm
    </button>
    <p style={{ margin: 0, fontSize: "13px" }}>{status.value}</p>
  </div>
);
```

再アームボタンはホスト自身のものです。`disabled` を消して `resetKey` を進めますが、これこそがこのプロップが存在する理由である外部キャンセルの経路です。ゲートはすべてのポインタとキーボードの入口で `disabled` を読むため、削除の実行中に親がこれを切り替えても、ゲートと競合せずにゲートが凍結されます。

## キーボードの経路

ゲートはフォーカス可能で、その仕事のすべてにポインタなしで到達できます。フォーカスして `Space` を押し続けるとハンドルをつかみ、矢印キーで操縦し（1 回の押下でレーンに沿って 20 ステップのうち 1 つ進みます）、離してゴールで `Enter` を押します。`Escape` は現在の進捗の位置でキャンセルします。

```hikari tsx
import { HkSerpentineUnlock } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px", width: "520px" };

export default () => (
  <div style={column}>
    <HkSerpentineUnlock
      label="this workspace"
      grabHint="Press Space to grab, then steer with the arrow keys"
      trackingHint="Keep going, then press Enter at the end"
      tone="default"
      seed={2}
    />
    <p style={{ margin: 0, fontSize: "13px" }}>
      Keyboard: Space grabs, the arrow keys walk, Enter confirms at the goal, Escape cancels.
    </p>
  </div>
);
```

上の `tone="default"` のゲートは中立のバリアントです。危険の強調を伴わない同じ移動で、結果が可逆な「所有権の移譲」のような行為にふさわしい形です。

**Vue 専用。** このコンポーネントに Rust の双子はないため、このページのすべての例は TSX 専用です。これをホストする削除ウィンドウにも Rust の構成はなく、意図的なゲートを必要とする Rust ホストは、ミラーされたモーダルの脇に自前で作ります。

<!-- api:start -->
## API

### Vue

**プロップ**

| 名前 | 型 | デフォルト | 必須 |
| --- | --- | --- | --- |
| `label` | `String` | — | ✓ |
| `grabHint` | `String` | — | ✓ |
| `trackingHint` | `String` | — | ✓ |
| `seed` | `Number` | `null` | — |
| `turns` | `asPropType<[number, number]>(Array)` | `null` | — |
| `tone` | <code>String as PropType&lt;"default" &#124; "danger"&gt;</code> | `"danger"` | — |
| `disabled` | `Boolean` | `false` | — |
| `resetKey` | `Number` | `0` | — |

**イベント**

| イベント | ペイロード |
| --- | --- |
| `confirm` | — |
| `cancel` | `number` |

<!-- api:end -->

## アクセシビリティ

- ゲートのルートは `label` で名付けられた `role="group"` なので、そのグループはこれから行うこと（「this workspace, group」）を通知し、移動をその中に含みます。
- 有効時は `tabindex="0"`、`disabled` 時は `-1` の Tab 停止点で、完全なキーボード経路を持ちます。`Space` でつかみ、矢印キーで操縦し、ゴールで `Enter` により確定し、`Escape` でキャンセルするので、ジェスチャーがポインタ専用になることはありません。
- ヒント行は `aria-live="polite"` で、進捗を 20% の帯（0、20、40、60、80、100）で、両方向に再計算しながら伝えます。移動はスクリーンリーダーユーザーに、視覚的な進捗バーが他の全員に与えるのと同じウェイポイントを与えます。
- レーンの SVG とハンドルは `aria-hidden` の装飾です。ポリラインの何も公開されないので、マウントごとにジオメトリが変わっても、スクリーンリーダーが意味のない形に出会うことはありません。
- 移動を完了した後、親がその結果を処理している間、ゲートは `aria-busy` になり、ヒント行は成功の印ではなくスピナーを表示します。ゲートは親の行為が成功したかどうかを知らず、チェックマークは自分が所有しない完了を主張することになるためです。**ソースの欠陥：** ゲートのルートは `aria-busy="true"` を試行が確定した間だけ描画します。移動の前と移動中の状態は何も持たず、この属性は親が実際に所有するビジー段階（ヒント行のスピナー）と組み合わせられることはありません。そのためスクリーンリーダーは、削除の実行中、グループにビジーの表示がないまま、動くヒントテキストを聞くことになります。
- `prefers-reduced-motion: reduce` はスナップバックのばねを即時リセットに置き換えます。ゲートの動作は変わらず、動きだけが取り除かれます。

## 関連コンポーネント

- [DeleteGateWindow](./delete-gate-window.md) — このゲートを `danger` のトーンで唯一の確定コントロールとしてマウントする確認ウィンドウです。
