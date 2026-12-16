---
title: 緊急アラート
icon: siren
component:
  layer: layer3
  group: status-feedback
  order: 120
  vue: HkEmergencyAlert
---

# EmergencyAlert

`HkEmergencyAlert` はトーストファミリーの全画面乗っ取りです。ある条件が解決されるまで通常の作業を無効にするとき（クォータの枯渇、すべてのプラットフォームリンクの切断など）、暗くするレイヤーとシグナルの縞模様の帯が、トーンのアイコン、マイクロキッカー、見出し、任意の説明、深刻度のコードチップ、ホストのアクション、組み込みの「今は隠す」スヌーズとともに画面を占めます。

これは緊急アラートコンテキストの **レンダラー兼ホスト** であり、自前の状態を持つコンポーネントではありません。アラートは `useEmergencyAlert`（またはモジュールレベルの関数）を通して発生し、スヌーズされ、クリアされます。このコンポーネントはそのコンテキストがその時点で保持しているものを描画します。トーストの隣のシェルレベルで **一度だけ** マウントしてください。

- 作業そのものを妨げる条件のときはこのコンテキストを使います。閉じられる通知は [Toast](./toast.md) か [Alert](./alert.md)、局所的な失敗は [ErrorBoundary](./error-boundary.md) です。
- 帯は決してブロックしません。レイヤーは `pointer-events: none` で、対話的なのは帯自体だけなので、アラートが出ているあいだも下の作業は続けられます（意図的なユーザーの指示です。作業を通して進めないアラートはモーダルであって、これではありません）。
- このコンポーネントは **Vue 専用** です。Rust クレートに緊急の帯はありません。

## インポート

```tsx
import {
  HEmergencyAlert,
  raiseEmergencyAlert,
  clearEmergencyAlert,
  snoozeEmergencyAlert,
  useEmergencyAlert,
  type EmergencyAction,
  type EmergencyAlertOptions,
  type EmergencySeverity,
} from "@celestia-island/hikari";
```

`HEmergencyAlert` は **プロップを取らず**、何も発行しません。API はすべて、それが読むコンテキストです。`raiseEmergencyAlert(opts)`、`clearEmergencyAlert(id)`、`snoozeEmergencyAlert(id)`、`unsnoozeEmergencyAlert(id)`、あるいはリアクティブな `useEmergencyAlert()` のビュー（`alerts`、`raise`、`clear`、`snooze`）です。

## アラートの発生

アラートは **呼び出し側が決める名前空間付きの id** で識別されます。同じ id を再発生させると既存の項目がその場で更新されます。深刻度、タイトル、説明、コード、キッカー、アクション、閉じられるかどうかです。そしてスヌーズの再来として復活することはありません。ユーザーが隠したアラートは、そのエピソードがクリアされるまで隠れたままです。

`EmergencyAlertOptions` が入力のすべてです。`id`、`severity`（`"danger"` または `"warning"`）、`title`、および任意の `description`、`code`、`kicker`、`actions`、`dismissible`（既定 `true`）、`onSnooze` フック。タイトルと説明は翻訳済みで届く前提です。コンポーネントが翻訳するのは自前のラベルと既定のキッカーだけです。

既定のキッカーは `kicker` が空のときに深刻度の語（「CRITICAL ALERT」/「WARNING」）です。任意のフィールドは本当に任意です。`code` のないアラートはチップを表示せず、`description` のないアラートは説明行を表示しません。

```hikari tsx
import { HNotificationBell, HEmergencyAlert, raiseEmergencyAlert } from "@celestia-island/hikari";

raiseEmergencyAlert({
  id: "demo:links-down",
  severity: "danger",
  title: "Every platform link is down",
  description: "Sessions cannot be relayed until at least one link returns.",
  code: "ALL_PLATFORMS_DOWN",
  dismissible: false,
});

export default () => (
  <div style={{ display: "flex", justifyContent: "flex-end", padding: "12px" }}>
    <HNotificationBell />
    <HEmergencyAlert />
  </div>
);
```

帯は `<body>` へテレポートされるので、例の枠はホストがマウントされている場所にすぎず、読者が見るカードは暗くするスケリムの上、ページの最上部にあります。

`dismissible: false` は、ユーザーが安全に作業を続けてはいけない条件の形です。スヌーズボタンはなく、Escape も何もしません。常に使える脱出路は `clearEmergencyAlert` です。

## 帯 — 優先順位、トーン、「+N」行

帯を取るアラートは 1 つだけです。`danger` が `warning` より優先され、同じ深刻度の中では先に発生したもの（`seq`）が決着をつけます。スヌーズされたアラートが帯を取ることは決してありません。

それ以外のアクティブでスヌーズされていないアラートが黙って消えることはありません。帯は「+N · more alert(s) pending」の行を、それ自体が polite なライブ領域として表示するので、読者は帯がいくつも重なった条件のうち最悪のものを見せているのであって、唯一のものではないと分かります。

トーンは深刻度です。レイヤーは `is-danger` か `is-warning`、最初のアクションは `danger` か `primary`、コードはエラーまたは警告のバッジです。ルートは `role="alert"` と `aria-live="assertive"` を持ち、これがファミリーで唯一の assertive なサーフェスです。

`[D]` `.hk-emergency` レイヤーは `--hk-z-emergency`（既定 96000）から z 帯を読みます。エラーの着地点（95000）より上、ウィンドウのタイトルバー（100001）より厳密に下です。上端は `--hk-chrome-band-inset` で内側に寄せられ、モーダルが使うのと同じ 2 本脚の契約なので、ネイティブシェルではタイトルバーが見えたままドラッグでき、アラートがそれを覆うことはありません。スケリムは固定の 55% の黒で、意図的にテーマ非依存です。テーマの背景トークンを読むスケリムは明るいテーマで白い覆いになり、乗っ取りとして読まれなくなっていました。

```hikari tsx
import { HEmergencyAlert, clearEmergencyAlert, raiseEmergencyAlert } from "@celestia-island/hikari";

raiseEmergencyAlert({
  id: "demo:links-down",
  severity: "danger",
  title: "Every platform link is down",
  code: "ALL_PLATFORMS_DOWN",
  dismissible: false,
});
raiseEmergencyAlert({
  id: "demo:quota",
  severity: "warning",
  title: "Export quota exhausted",
  description: "Exports resume next cycle.",
  code: "QUOTA_EXHAUSTED",
});
clearEmergencyAlert("demo:links-down");

export default () => <HEmergencyAlert />;
```

箇条書きの点が帯です。「+1 · more alert(s) pending」の行がその後ろで待っているクォータ警告で、モジュールスコープでのクリア呼び出しがスナップショットに danger の帯を 1 つだけ残している理由です。

## 帯のテーマ化

帯はテーマパッケージが**丸ごと**描き直すべき表面のひとつ——背景・警告アイコン・動効——であり、テーマがコンポーネント規則に選択子の詳細度で勝つ必要がないよう、2 種類のフックを用意しています。下表の質感 / 動効変数はすべて使用箇所で `var(--…, fallback)` として読まれ、どこにも宣言されていません。テーマは `:root[data-theme="…"]` に一度設定するだけで、body にマウントされた層まで継承されます：

| フック | 描画するもの | 既定値 |
| --- | --- | --- |
| `emergency.icon`（デコラスロット） | バッジ内のグリフ | `HkEmergencyIcon`——lucide の三角形。帯は現在の `severity` をデコラに転送する |
| `--hk-emergency-icon-radius` / `-icon-bg` / `-icon-border` / `-icon-shadow` | グリフの下のバッジ円盤 | 円：トーンのグラデーション、ヘアライン環、ハロー |
| `--hk-emergency-band-texture`（+ `-texture-size` / `-position` / `-repeat`） | トーンのウォッシュと帯の地色の上に重なる追加の塗り層 | なし |
| `--hk-emergency-band-border-top` / `-border-bottom`、`--hk-emergency-band-shadow` | シグナルの縁と立体影 | 2px のトーン線、深く柔らかなドロップシャドウ |
| `--hk-emergency-hairline` / `-hairline-glow` | 各縁の内側の FUI 二重線（`transparent` で退役） | 柔らかな線とそのグロー |
| `--hk-emergency-action-*`（bg / border / color / hover-bg / hover-shadow / hover-filter） | 警告帯の主アクションチップ | ウォッシュ塗り、線の縁、テーマの文字色 |
| `--hk-emergency-title-*` / `-kicker-*`（font / tracking。`weight` は見出しのみ） | 見出しとマイクロラベルの書体 | ページのサンセリフ、mono のキッカー |
| `--hk-emergency-scrim`、`--hk-emergency-scrim-filter` | 帯の背後のベール | 55% の黒インク、2px のぼかし |
| `--hk-emergency-enter-transform` / `-enter-filter` / `-enter-opacity` / `-enter-origin`、`--hk-emergency-band-transition`、`--hk-emergency-fade-duration` / `-fade-ease` | 出入りの振付 | 320ms の `scaleY(0.72)` リフト、240ms の層フェード |
| `--hk-emergency-icon-idle`、`--hk-emergency-edge-idle` | 定常ループ（`animation` 簡略形。`none` で静止） | バッジの呼吸と縁のシグナル脈、2.8s |

重大度ファミリー（`--hk-emergency-tone` / `line` / `line-soft` / `edge-glow` / `wash` / `band-bg` / `scrim`）は旧来の形を保ちます：これらは `.hk-emergency` 上で宣言され、帯の状態ごとに（`.hk-emergency.is-warning`）指し替えるので、テーマは**そこ**で差し替えます。幾何（全幅の帯、72px のバッジ箱、インセット、z バンド）、ポインタ透過、2 つの reduced-motion 停止スイッチはコンポーネント所有のままです。停止規則はすべてのフックの後にプロパティを `none` にするので、差し替えたループが `prefers-reduced-motion` や `.reduce-motion` を超えて生き延びることはありません。

```css
:root[data-theme="hazard-paper"] {
  --hk-emergency-icon-radius: 4px;
  --hk-emergency-icon-bg: linear-gradient(135deg, #e8e8e2, #f6f6f0);
  --hk-emergency-icon-border: 1px solid #4a4d49;
  --hk-emergency-band-texture: repeating-linear-gradient(135deg, rgb(255 245 0 / 18%) 0 8px, transparent 8px 16px);
  --hk-emergency-band-texture-size: 100% 6px;
  --hk-emergency-band-texture-position: 0 0;
  --hk-emergency-band-border-top: 0;
  --hk-emergency-enter-transform: translateY(-14px);
  --hk-emergency-icon-idle: none;
}
```

独自の `emergency.icon` デコラを登録したテーマは、変わらない 72px の箱の中にグリフを描きます。バッジを内蔵したグリフは `--hk-emergency-icon-bg: none; --hk-emergency-icon-border: 0;` で円盤を退役させます。`HkEmergencyAlert.theme.contract.test.ts` がこのフックの形を固定します。

## スヌーズ、フォーカス、キーボードの契約

組み込みのスヌーズボタン（「今は隠す」）は項目が閉じられるときだけ描画され、スヌーズは **条件がクリアされるまで** 帯を隠します。一定時間ではありません。これがエピソードの契約です。スヌーズは id ごとに記憶され、クリア後の次回の発生ではアラートが再び発せられ、`onSnooze` は状態機械の一部ではなくホストのフック（アナリティクス、バナーの件数）です。

フォーカスは帯に従います。

- 帯が現れると、帯の外でフォーカスされていた要素が記憶され、`nextTick` のあとにフォーカスが帯の最初のアクションへ移ります。
- 最後の帯が消えると、**帯がまだそれを所有している場合に限り** フォーカスがその要素へ戻ります。アラートが出ているあいだにユーザーが自分の作業へフォーカスを移していたら、引き戻されることはありません。
- アラートがすでに発生した状態でホストをマウントすると、マウント時に同じ振り付けが 1 回走ります（`document` のない環境では保護されます）。

Escape はスヌーズしますが、フォーカスが帯の中にあるあいだだけで、項目が閉じられるときだけです。キーハンドラーは帯にスコープされるので、モーダルスタック自身の Escape と競合することはありません。スケリム自体は `aria-hidden` で、ポインターイベントを取りません。

```hikari tsx
import { HEmergencyAlert, raiseEmergencyAlert, snoozeEmergencyAlert } from "@celestia-island/hikari";
import { ref } from "vue";

const trail = ref("idle");

export default () => (
  <div style={{ display: "grid", gap: "8px" }}>
    <button
      type="button"
      onClick={() => {
        raiseEmergencyAlert({
          id: "demo:relay",
          severity: "warning",
          title: "Relay degraded",
          description: "Latency above the 400 ms budget.",
          code: "RELAY_DEGRADED",
          onSnooze: () => { trail.value = "snoozed"; },
        });
      }}
    >
      Raise a warning
    </button>
    <button type="button" onClick={() => { snoozeEmergencyAlert("demo:relay"); }}>
      Snooze it
    </button>
    <span>{trail.value}</span>
    <HEmergencyAlert />
  </div>
);
```

<!-- api:start -->
## API

### Vue

<!-- api:end -->

## アクセシビリティ

- 帯のルートは `role="alert"` と `aria-live="assertive"` を持ち、発生はスクリーンリーダーが言っていることを中断します。それが緊急サーフェスの狙いであり、だからこそ作業を無効にする条件のために取っておかなければならない理由でもあります。待てる警告はトーストに属します。
- キッカーは `aria-hidden`、アイコンのブロックも `aria-hidden` で、見出しは `h1`、説明は段落なので、読み上げられる内容は深刻度のトーンを持つタイトルとその説明であり、装飾的なマイクロラベルではありません。
- コードチップと「+N more」の行はテキストです。「+N」の行は自前の `aria-live="polite"` の領域なので、件数が変わったとき、assertive な帯のテキストとは別に読み上げられます。
- フォーカスは実際に動きます。帯の最初のアクションが発生時にフォーカスを受け、クリア時にフォーカスが返されます。ただし帯がまだそれを保持しているときだけです。スケリムはフォーカスを閉じ込めず、下のページは意図的にフォーカス可能なままです。
- Escape は帯の中から、しかも閉じられるアラートのときだけスヌーズします。したがって閉じられない帯にはキーボードショートカットがまったくなく、ホスト自身のアクションが出口になります。
- スヌーズボタンの文言は「Dismiss」ではなく「Hide for now」で、挙動に一致します。アラートは破棄されず最小化され、[NotificationBell](./notification-bell.md) のパネルと [EmergencySnoozeTray](./emergency-snooze-tray.md) に現れます。スヌーズしてからベルパネルでアラートを探すスクリーンリーダーの利用者は、そこに「Show again」のアクションを見つけます。

## 関連コンポーネント

- [EmergencySnoozeTray](./emergency-snooze-tray.md) — スヌーズされたエピソードを到達可能に保つクロームバーのトレイ。
- [NotificationBell](./notification-bell.md) — 復元経路とともにスヌーズされたエピソードも列挙するジャーナルのパネル。
- [Alert](./alert.md) — 作業を妨げない条件のための、流れの中の閉じられるメッセージ。
