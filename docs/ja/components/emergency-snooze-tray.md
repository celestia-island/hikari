---
title: 緊急スヌーズトレイ
icon: alarm-clock-off
component:
  layer: layer3
  group: status-feedback
  order: 130
  vue: HkEmergencySnoozeTray
---

# EmergencySnoozeTray

`HkEmergencySnoozeTray` はスヌーズされた緊急アラートの行き先です。「今は隠す」でアラートが消えてはいけないので、帯はクロームバーの末尾の隅（デスクトップのタイトルバーとブラウザーのヘッダーが共有する帯）の永続チップに最小化されます。ホストはウィンドウのコントロールの隣にトレイをマウントします。

上流の部品の上に載せた **純粋な合成** です。チップは `HkPersistentToast`（深刻度のトーンアイコン、ラベル、ホバー／ピンの詳細カード）、行は `HkPersistentToastGroup`（最初の N 個が見え、残りは `+N` のカウンターに畳まれます）です。ここに特注のチップのマークアップはありません。

- [EmergencyAlert](./emergency-alert.md) をマウントするときは常にこれを置きます。2 つは 1 つのフローの 2 つの半分で、帯は立っている条件のため、トレイはユーザーが隠したもののためです。
- スヌーズ中のアラートがないあいだトレイは **何も描画しません**。見せるものがないときにクロームの行にコストをかけません。
- このコンポーネントは **Vue 専用** です。Rust クレートにトレイも緊急コンテキストもありません。

## インポート

```tsx
import { HEmergencySnoozeTray, snoozeEmergencyAlert, raiseEmergencyAlert } from "@celestia-island/hikari";
```

`HEmergencySnoozeTray` のプロップは 2 つで、どちらも幅に関わるものです。

- `iconOnly`（既定 `false`）はすべてのチップをトーンアイコンだけに畳みます。いつ畳むかはホストが決めます（想定される駆動役は `useBreakpoint().isMobile` です）。ブレークポイントはクロームバーの文脈であって、トレイ自身の関心事ではないからです。
- `maxVisible`（既定 `0`、つまり「トレイに任せる」）は `+N` カウンターが引き継ぐまでに表示するチップの数です。`0` は **`iconOnly` のときは 1**、**それ以外は 3** に解決され、これはまさにモバイルの「アイコン 1 つ＋件数」の形です。

共有の緊急アラートコンテキスト（`useEmergencyAlert`）を読むので、何を表示すべきかを知るためのプロップは不要です。

## チップ — トーン、ラベル、詳細カード

スヌーズされた各アラートは 1 つのチップになり、そのトーンは深刻度に従います（`danger` のアラートはエラーのトーン、`warning` のアラートは警告のトーン）。ラベルはアラートのタイトルです。チップは折り返さずに切り詰めるので、詳細カードが存在します。チップにホバーするかフォーカスすると、元のトーストのテキスト（トーンアイコン、タイトル、説明）を示す固定されたカードが開きます。

そのカードがトレイの語る物語のすべてです。トレイ自身の「Show again」ボタンは **廃止** されました。スヌーズされたアラートの復元は、ジャーナルのサーフェスである [NotificationBell](./notification-bell.md) のパネルに住んでいます。したがってアラートを隠したユーザーは 2 か所でそれを見つけられ、呼び戻せるのはベルだけです。

チップはコピーも閉じる操作口も持ちません。リマインダーの行であって、コントロールのサーフェスではありません。

```hikari tsx
import { HEmergencySnoozeTray, raiseEmergencyAlert, snoozeEmergencyAlert } from "@celestia-island/hikari";

raiseEmergencyAlert({
  id: "demo:quota",
  severity: "warning",
  title: "Export quota exhausted",
  description: "Exports resume in the next cycle.",
  code: "QUOTA_EXHAUSTED",
});
snoozeEmergencyAlert("demo:quota");

export default () => (
  <div style={{ display: "flex", justifyContent: "flex-end", alignItems: "center", padding: "12px", gap: "12px" }}>
    <span>session</span>
    <HEmergencySnoozeTray />
  </div>
);
```

この例はモジュールスコープで発生させてスヌーズするので、トレイは最初の描画からチップを持ちます。実際のページではどちらの呼び出しも、インポート時ではなくその条件自身のライフサイクルに属します。

## 狭いバーと折りたたみ

`iconOnly` では、各チップはラベルを落としてトーンのグリフだけになります。それでも本物のボタンで、詳細スロットを通して完全に操作でき、ラベルテキストから取った `aria-label` でアナウンスされます。トレイがラベルを支援技術から奪うのではなく、ピクセルからだけ奪います。

グループは最初の `maxVisible` 個を表示し、残りに `+N` カウンターを描画します。そのカウンターは素の span で対話的な要素ではないので、非常に長いスヌーズの行列をトレイから展開することはできません。完全な一覧はベルのパネルにあります。

トレイは `min-width: 0` 付きの `inline-flex` なので、flex のクローム行に置いても行を広げずに済みます。グループはチップを 2 行目に折り返すのではなく、あふれを畳みます。

```hikari tsx
import { HEmergencySnoozeTray, raiseEmergencyAlert, snoozeEmergencyAlert } from "@celestia-island/hikari";

const ids = ["demo:a", "demo:b", "demo:c", "demo:d"];
for (const [index, id] of ids.entries()) {
  raiseEmergencyAlert({ id, severity: index % 2 === 0 ? "warning" : "danger", title: `Condition ${index + 1}` });
  snoozeEmergencyAlert(id);
}

export default () => (
  <div style={{ display: "grid", gap: "16px", justifyItems: "end", padding: "12px" }}>
    <HEmergencySnoozeTray />
    <HEmergencySnoozeTray maxVisible={2} />
    <HEmergencySnoozeTray iconOnly />
  </div>
);
```

3 つの行は、同じ 4 つのスヌーズされたアラートを 3 つの方針で示しています。既定（3 チップとカウンター）、明示的な `maxVisible={2}`、そしてモバイルの形（アイコンチップ 1 つとカウンター）です。

## 置き場所と、それがしないこと

トレイはクロームバーの末尾の隅、ウィンドウのコントロールの隣に属し、一度だけマウントされます（[EmergencyAlert](./emergency-alert.md) と [NotificationBell](./notification-bell.md) と同じ、シェルごとに一度の規則です）。自前のスタイルシートが意図的に小さいのは、トレイのインライン行と詳細カードの内容ブロックだけを定義するからです。チップのインクは上流のトーンクラスから来ます。

タイマーもポーリングも、自前の状態もありません。トレイはアラートコンテキストが変わったときに再描画し、スヌーズでなくなったアラート（スヌーズ解除、クリア、アクティブとして再発生）は単に行から消えます。

```hikari tsx
import { HEmergencySnoozeTray, HEmergencyAlert, raiseEmergencyAlert } from "@celestia-island/hikari";
import { ref } from "vue";

const bars = ref(true);

export default () => (
  <div style={{ display: "grid", gap: "12px" }}>
    <button
      type="button"
      onClick={() => {
        raiseEmergencyAlert({ id: "demo:relay", severity: "warning", title: "Relay degraded", description: "Latency above budget." });
      }}
    >
      Raise a warning (snooze it with the band's own button, or Escape)
    </button>
    <div style={{ display: "flex", justifyContent: "flex-end", gap: "12px", border: "1px dashed #ccc", padding: "8px" }}>
      <HEmergencySnoozeTray iconOnly={bars.value} />
      <button type="button" onClick={() => { bars.value = !bars.value; }}>toggle icon-only</button>
    </div>
    <HEmergencyAlert />
  </div>
);
```

<!-- api:start -->
## API

### Vue

**プロップ**

| 名前 | 型 | デフォルト | 必須 |
| --- | --- | --- | --- |
| `iconOnly` | `Boolean` | `false` | — |
| `maxVisible` | `Number` | `0` | — |

<!-- api:end -->

## アクセシビリティ

- 各チップは本物の `<button>` で、アラートのタイトルからアクセシブルな名前を持ちます。`iconOnly` モードでも同じで、ラベルはピクセルから `aria-label` へ移るだけで落ちはしません。トーンはチップのトーンクラスとアイコンで表され、名前では表されないので、警告のチップと危険のチップは同じ種類の名前でアナウンスされます。
- 詳細カードはホバー **とフォーカス** で開くので、切り詰められたアラートのタイトルの全文にポインターなしで到達できます。チップにフォーカスを保つ以外にキーボードで開いたままにする方法はなく、詳細の操作口が存在することは何も読み上げません。
- `+N` カウンターはロールもポップアップもないプレーンテキストです。スクリーンリーダーの利用者は件数は聞けますが、畳まれたチップにトレイから到達できません。完全な一覧（復元アクション付き）はベルのパネルにあります。
- スヌーズ中のものがないときトレイは何も描画しないので、クロームの行に空のプレースホルダーも、フォーカス可能な死んだ領域もありません。
- トレイはライブ領域ではありません。トレイが画面にあるあいだにアラートをスヌーズすると、チップが黙って加わります。条件をアナウンスしたのはアラート自身の assertive な帯であり、トレイはそれを可視に保つだけです。
- チップは末尾のクロームの隅に DOM 順で並ぶので、読み上げ順は深刻度順ではなくアラート順です。トレイはトーンで並べ替えません。

## 関連コンポーネント

- [EmergencyAlert](./emergency-alert.md) — 「今は隠す」がアラートをここへ送る帯。
- [NotificationBell](./notification-bell.md) — スヌーズされたエピソードを「Show again」アクション付きで列挙するパネル。
- [BlockingToast](./blocking-toast.md) — 却下が失われずに記録される、もう 1 つの部材。
