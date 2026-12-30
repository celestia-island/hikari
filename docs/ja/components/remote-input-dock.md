---
title: リモート入力ドック
icon: gamepad-2
component:
  layer: layer3
  group: window-desktop
  order: 140
  vue: HkRemoteInputDock
---

# RemoteInputDock

`HkRemoteInputDock` はリモコンのダイヤルです。共有、リモート入力ドックはリモートセッションのサーフェスの上にコーナーへ固定されたまま浮かぶボタンで、展開するとリモート入力のコントロールカードになります。ポインターモードの切り替え（直接タッチか仮想マウス）、左／中／右の押し続け用ボタンのパッド、ホイールの上げ下げのタップ、そしてホスト自身のビューコントロール用のスロットからなります。

これは「片方の親指でパッドのボタンを押したまま、もう片方でキャンバスを操作する」という 1 つのインタラクションに対するスマートフォンとデスクトップの答えです。ドックはポインターの状態もトランスポートも所有しません。ボタンのビットとホイールのノッチを、ホストが用意する `actions` オブジェクトへ報告するだけで、それが何を意味するかはホストが決めます。

- ドックの下のサーフェスがセッションに駆動されるリモート画面であるときは常に使います。リモートデスクトップ、ノードコンソール、ポインター付きのメディアパネルなどです。
- ドックはコントロールのサーフェスであって、セッションそのものではありません。ここでは接続も開かず、フレームも描画しません。
- このコンポーネントは **Vue 専用** です。Rust クレートにリモート入力のサーフェスはありません。
- 同じコンポーネントはもう 1 つの形、ドックバーもまといます。`items` を渡すと浮遊ダイヤルが下部のアイコン座席の列になり、各座席はアンカーされたポップオーバーを開いて中身は名前付きスロットです。`collapsed` を渡すとどちらの形もホスト下端の細いハンドルへ収納されます——遠隔セッションを引き継いだときの状態です。

## インポート

```tsx
import {
  HkRemoteInputDock,
  MASK_LEFT,
  MASK_MIDDLE,
  MASK_RIGHT,
  type RemoteButtonActions,
} from "@celestia-island/hikari";
```

`HkRemoteInputDock` は 8 つのプロップと 3 つの v-model を取ります。

- `mode`（`"direct"` または `"virtual"`、既定 `"direct"`）は `v-model:mode` です。コンポーネントは `update:mode` を発行し、自分では決して変更しません。
- `actions`（`RemoteButtonActions | null`、既定 `null`）はホストのトランスポートのクロージャです。存在しないときパッドは **無効** として描画されます。
- `hidden`（既定 `false`）はダイヤル全体を隠します。ライブなセッションがないときなどです。
- `items`（`HkRemoteDockItem[]`、既定 `[]`）はドックバーの座席リストです。空リストはダイヤルの形を保つので、既存の呼び出し側は影響を受けません。
- `collapsed`（既定 `false`）は `v-model:collapsed` です。ハンドルからの展開は `false` を、Escape か外側の pointerdown は `true` を出します。
- `sheetOnMobile`（既定 `false`）は各座席の `HkPopover` に転送されます。モバイル幅（768px 未満）では、開いた座席パネルがアンカー付きポップオーバーではなくボトムシート（クリック可能なスクリム、`aria-modal` パネル、閉じるボタン付きの見出し行）としてドッキングします。デスクトップ幅と v1 ダイヤルカードは変わりません。
- `open`（既定 `undefined`）は `v-model:open` です——ホストが所有する開いている座席のキーです。省略するとドックは内部の単一座席オープン状態を保ち、渡すと（`null` を含む）ドックは prop に従い、ユーザー操作は状態を書き換えずに `update:open` を発行します。これによりホストは接続時にキーボードなどの座席を自動で開けます。
- `popPadding`（既定 `undefined`）は共有コンテナパディングの段階を各座席の `HkPopover`（`padding`）へ転送します。未設定ならポップオーバー自身の内側余白をそのまま保ち、任意の `HkPad` 段階（`"none"`、`"xs"`、`"sm"`、`"md"`、`"lg"`）を渡すとホストの CSS 上書きなしでパネル本体にその標準の内容枠を与えます。

デフォルトスロットはホスト自身のビューコントロール（フィット／フィル、横向きロック）で、パッドの下のカードの行として描画されます。ドックバーの形では横帯の先頭の席として描画されます。

## トランスポートの契約

`RemoteButtonActions` のメソッドはちょうど 2 つで、どちらも意図的に素朴です。

- `setButtons(padHeldMask)` は **パッド自身が保持しているビット**（その時点でパッドが押しているものの絶対マスク）を、遷移のたびに受け取ります。グローバルに押された集合 *ではありません*。ホストはワイヤーにフレームを送る前に、他のすべての保持者（仮想ポインター自身の保持状態、別のサーフェスの保持）とこの値を合成する必要があります。そのまま転送すると、同居する保持者のビットを解放してしまいます。
- `wheel(units)` はホストの現在のポインター位置で縦方向のノッチを受け取ります。正の値は操作者から見て上方向へのスクロールです。

マスクの慣習はノードコンソールのキャンバスがすでに話している UI のマスクです。ビット 0 が左、ビット 1 が **中**、ビット 2 が右で、`MASK_LEFT` / `MASK_MIDDLE` / `MASK_RIGHT` としてエクスポートされています。意図的に VNC のマスク（ビット 1 が右）とは異なります。VNC 的なトランスポートに乗るホストは自分の境界で読み替えます。

```hikari tsx
import { HkRemoteInputDock, MASK_LEFT, MASK_MIDDLE, MASK_RIGHT, type RemoteButtonActions } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const wire = ref("idle");
const actions: RemoteButtonActions = {
  setButtons: (mask: number) => {
    const held = [MASK_LEFT, MASK_MIDDLE, MASK_RIGHT].filter((bit) => (mask & bit) !== 0).length;
    wire.value = `${held} button(s) held (mask ${mask})`;
  },
  wheel: (units: number) => { wire.value = `wheel ${units > 0 ? "up" : "down"}`; },
};

const surface: CSSProperties = { position: "relative", height: "280px", border: "1px solid #ccc", borderRadius: "8px", background: "#0d1117" };

export default () => (
  <div style={surface}>
    <p style={{ color: "#e6edf3", margin: "12px" }}>{wire.value}</p>
    <HkRemoteInputDock actions={actions} />
  </div>
);
```

例が暗く、意図的に寸法のない「セッションサーフェス」を描いているのは、ドックが包含ブロックに対して `absolute` で位置を決めるからです。アンカーになるのは `position: relative` を持つ箱で、それがなければ最も近い位置指定の祖先へ飛んでしまいます。

## 押し続けの意味論 — パッド、ホイール、閉じる操作

3 つのパッドのボタンはポインター専用です。`pointerdown` が押し、`pointerup`、`pointerleave`、`pointercancel` がすべて解放します。遷移のたびにパッドの現在の保持マスクを `setButtons` へ送るので、ボタンからドラッグして外れると解放されます。ポインターが要素を離れたからといってリモート側がボタンを押したままにすることはありません。

パッドを押し続けるとカードは開いたままです。パッドのビットが 1 つでも保持されているあいだ、外側 `pointerdown` による閉じは **待機します**。これが目玉のスマートフォンのフロー（片方の親指で押し、もう片方でキャンバスを操作）であり、閉じが単純な外側 `click` ハンドラーではない理由です。

すべての解体経路が強制的に解放します。Escape、開いているあいだの `hidden` の真への反転、アンマウントのいずれも保持ビットをゼロにし、`setButtons(0)` を送ります。したがって取り除かれたボタンがリモートを押しっぱなしのままにすることはあり得ません。ジェスチャの途中で `actions` オブジェクトが消える場合（セッションの切断）も解放します。無効なパッドはそうでなければ保持を終わらせる `pointerup` を飲み込んでしまうからです。

ホイールのボタンは普通のクリックです。`↑` は `wheel(1)` を、`↓` は `wheel(-1)` を送ります。

```hikari tsx
import { HkRemoteInputDock, type RemoteButtonActions } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const live = ref(true);
const log = ref<string[]>([]);
const actions = ref<RemoteButtonActions | null>({
  setButtons: (mask: number) => { log.value = [...log.value, `buttons ${mask}`]; },
  wheel: (units: number) => { log.value = [...log.value, `wheel ${units}`]; },
});

const surface: CSSProperties = { position: "relative", height: "300px", border: "1px solid #ccc", borderRadius: "8px", background: "#0d1117" };

export default () => (
  <div style={surface}>
    <button type="button" style={{ margin: "12px" }} onClick={() => { live.value = !live.value; actions.value = live.value ? actions.value : null; }}>
      {live.value ? "drop the session" : "restore the session"}
    </button>
    <p style={{ color: "#e6edf3", margin: "12px" }}>{log.value.join(" · ") || "nothing wired yet"}</p>
    <HkRemoteInputDock actions={actions.value} />
  </div>
);
```

セッションを落とすと `actions` が null になり、パッドは無効になり、保持はログに最後の `buttons 0` を残して解放されます。それがライブセッションの失敗経路で、目に見える形にしたものです。

## モード、隠れたダイヤル、ホストのスロット

モードの切り替えは本物の `radiogroup` です。`role="radio"` と `aria-checked` を持つ 2 つのボタン、ロービング tabindex（Tab の停止点はアクティブなものだけ）、そして矢印キーの処理を持ち、Left と Right が 2 つのモードを切り替えて `update:mode` を呼びます。コンポーネントは選択を保存しないので、ホストの `v-model` が真実です。

`hidden` は何も描画せず（コンポーネントは `null` を返します）、カードを開いているあいだに真へ反転するとまずカードを閉じます。保持ビットをすべて解放し、document のリスナーを待機させるので、見えないドックがアプリ全体の Escape を飲み込み続けることはありません。

`Escape` と外側 `pointerdown` のリスナーは `document` の **キャプチャ** フェーズにあります。これにより祖先のモーダルが反応する前にドックが閉じられます。ドックが開いていて隠れていないあいだ、Escape は `preventDefault` と `stopPropagation` を呼びます。

デフォルトスロットはカード自身の行の中でパッドの下に描画されます。フィット／フィル、横向きロック、あるいは所有するサーフェスが加えるその他のビューコントロールの置き場所です。

```hikari tsx
import { HkRemoteInputDock, type RemoteButtonActions } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const mode = ref<"direct" | "virtual">("direct");
const actions: RemoteButtonActions = { setButtons: () => {}, wheel: () => {} };
const surface: CSSProperties = { position: "relative", height: "300px", border: "1px solid #ccc", borderRadius: "8px", background: "#0d1117" };

export default () => (
  <div style={surface}>
    <p style={{ color: "#e6edf3", margin: "12px" }}>mode: {mode.value}</p>
    <HkRemoteInputDock
      actions={actions}
      mode={mode.value}
      onUpdate:mode={(next: "direct" | "virtual") => { mode.value = next; }}
    >
      <button type="button" style={{ fontSize: "12px" }}>Fit</button>
    </HkRemoteInputDock>
  </div>
);
```

## Dock バー（`items`）と収納ハンドル（`collapsed`）

ドックバーの座席はホストの語彙です。ドックはドックである方法を知っていますが、座席が何をするかは知りません:

- `key` — 座席の安定した識別子。
- `icon` — コンポーネント（lucide-vue-next が一式を提供します）。
- `label` — 座席のアクセシブルな名前とポップオーバーのタイトル（ホストがローカライズします）。
- `disabled` — 任意。座席はポップオーバーを開けません。
- `popover` — ドックがその座席のポップオーバー内に描く**スロット名**。
- `active` — 任意。持続的な選択ハイライト（開いている座席もアクティブに数えます）。
- `badge` — 任意のコーナー件数バッジ `{ count, max?, label? }` で、`HkCornerBadge` を通じて描画されます。ホストが `label` を渡さない限り装飾です。

ドックは座席ごとに `HkPopover` を 1 つ、ボタンの上にアンカーして（`placement="top"`）描画し、同時に開くのは 1 つだけです。コンポーネント自身はパネルを一切持ちません。モード選択、クリップボード履歴、ファイルブラウザー——どのパネルもホストの内容で、こうしたポップオーバー内のモード選択の標準は `HkTabs variant="segmented"`（セグメント化されたラジオグループ）であり、新しいコントロールを作ってはいけません。
各座席は標準の `HkTooltip` で包まれた `HkIconButton` で、そのテキストは座席の `label` です。v1 ダイヤルも同じツールチップをアクセシブル名として持ちます。開いたパネルの内容はポップオーバー内に制限され（`max-height: min(60dvh, 32rem)`、`overflow-y: auto`、`overscroll-behavior: contain`）、追加ゾーン付きの仮想キーボードや長い履歴のような高いパネルは、画面からはみ出すのではなく内部でスクロールします。`HkPopover` 自身のパネルは他の利用者のためにそのままです。

`collapsed` はどちらの形も、ホストの下端に幅いっぱいの約 6px の細い帯（ラベル「Show remote tools」）へ収納します。その帯を押すと（マウス、ペン、タッチのいずれでも）ドックが展開し `update:collapsed(false)` を出します。ホバーは細い帯を明るくするだけで、遠隔マシンのタスクバーが同じ下端を占めているためホバーで開くと画面を覆ってしまいます。Escape か外側の pointerdown はそのグラブを収納し `update:collapsed(true)` を出します。収納されたドックは無関係な操作では決して展開しません。ハンドルがそれを開ける場所で、ハンドルへのキーボードフォーカスが文書化された 2 つ目の入口で、フォーカスは最初のコントロールへ移ります。Escape を飲み込むのは、キーがドックまたは開いている座席パネルに向いているときだけです。他の場所のキーはそのまま流れ、グラブがフォーカス中の遠隔の Esc を奪うことはありません。

次の例は新しい形の端から端までの用法です。2 つの座席がそれぞれスロットのパネルを持ち、収納されたハンドルは読者が手で開けます。

```hikari tsx
import { HkRemoteInputDock, type HkRemoteDockItem } from "@celestia-island/hikari";
import { Keyboard, Mouse } from "lucide-vue-next";
import { h, ref } from "vue";
import type { CSSProperties } from "vue";

const items: HkRemoteDockItem[] = [
  { key: "keyboard", icon: Keyboard, label: "Keyboard", popover: "keyboard-panel" },
  { key: "pointer", icon: Mouse, label: "Pointer", popover: "pointer-panel" },
];
const collapsed = ref(true);
const panel: CSSProperties = { display: "grid", gap: "6px", fontSize: "12px" };
const surface: CSSProperties = { position: "relative", height: "260px", border: "1px solid #ccc", borderRadius: "8px", background: "#0d1117" };

export default () => (
  <div style={surface}>
    {h(
      HkRemoteInputDock,
      {
        items,
        collapsed: collapsed.value,
        "onUpdate:collapsed": (next: boolean) => { collapsed.value = next; },
      },
      {
        "keyboard-panel": () => h("div", { style: panel }, "keyboard panel"),
        "pointer-panel": () => h("div", { style: panel }, "pointer panel"),
      },
    )}
  </div>
);
```
<!-- api:start -->
## API

### Vue

**プロップ**

| 名前 | 型 | デフォルト | 必須 |
| --- | --- | --- | --- |
| `mode` | <code>String as PropType&lt;"direct" &#124; "virtual"&gt;</code> | `"direct"` | — |
| `actions` | <code>Object as PropType&lt;RemoteButtonActions &#124; null&gt;</code> | `null` | — |
| `hidden` | `Boolean` | `false` | — |
| `items` | `Array as PropType<HkRemoteDockItem[]>` | `() => []` | — |
| `collapsed` | `Boolean` | `false` | — |
| `sheetOnMobile` | `Boolean` | `false` | — |
| `open` | <code>String as PropType&lt;string &#124; null&gt;</code> | `undefined` | — |
| `popPadding` | `String as PropType<HkPad>` | `undefined` | — |

**イベント**

| イベント | ペイロード |
| --- | --- |
| `update:mode` | <code>"direct" &#124; "virtual"</code> |
| `update:collapsed` | `boolean` |
| `update:open` | <code>string &#124; null</code> |

<!-- api:end -->

## 座席の状態 — active、badge、制御された open

`active` は座席を継続的に選択された状態として示し、プライマリの座席バリエーションはそのフラグか開いているポップオーバーのどちらかに従います——座席はパネルが開いている間アクティブと見なされ、ホストが `active` を設定していれば閉じた後もハイライトを保ちます。アクティブな座席は `data-active="true"` と `aria-current="true"` を描画します——座席はパネルを開くため、現在地の意味論が適しています。

`badge` は `HkCornerBadge` プリミティブを通じて標準のコーナー件数マークを描画します——`max` を超えると「9+」に切り詰め、ゼロでは隠れます。ホストが `label` を渡さない限りマークは装飾（aria-hidden）のままで、`label` を渡すと支援技術向けに件数を名付けます。

`open` は `v-model:open` です——省略するとドックは内部の単一座席オープン状態を保ち、バインドするとドックは prop に従い、座席の押下・Escape・外側からの閉じは `update:open` を発行します（閉じるときは `null`）。`popPadding` は共有コンテナパディングの段階（`none`、`xs`、`sm`、`md`、`lg`）を各座席ポップオーバーへ転送し、携帯幅（<768px）ではバーは 1 行のまま 32px のコンパクト座席、横スクロール、スクロールバー非表示を保ちます。

## アクセシビリティ

- ダイヤルは `aria-expanded` とアクセシブルな名前「Remote input」を持つ `<button>` です。モードのボタンは `aria-checked` だけを運ぶ（`role="radio"` の契約）ので、選ばれたモードの名前は別のステータス行ではなく radiogroup（「Pointer mode」）を通して支援技術に届きます。
- モードの radiogroup は Left / Right 矢印の挙動を宣伝しますが、Home / End は実装しておらず、切り替え以外のラップのキー処理もありません。どちらのキーも現在のモードを反転させるだけです。
- パッドのボタンは **ポインター専用** です。`click` やキーボードの押下ではなく `pointerdown` / `pointerup` に応答します。キーボード利用者はフォーカスできますが（本物のボタンです）、アクティベーションは何もしません。これは見落としではなく、押し続けるジェスチャの正直な限界です。一方ホイールのボタンは普通の `onClick` ハンドラーで、キーボードから動きます。
- パッドとモードのグループはカードの中のラベル付きの 2 つの `group` なので、カードは「Remote input controls」と、それぞれ自前の名前を持つ 2 つのクラスタをアナウンスします。
- `actions` がないときパッドのボタンは `disabled` になり、タブ順から外され、利用不能として読み上げられます。ドックは不活性に見えるだけでなく、本当に不活性です。
- アイコンのみの各座席とダイヤルは標準の `HkTooltip`（`HkIconButtonGroup` のパターン）で包まれており、座席のアクセシブルな `label` がホバーのヒントにもなります。座席自身の `aria-label` はアクセシブル名のままです。
- Escape はカードを閉じ、背景のリスナーが有効なあいだは `preventDefault` と `stopPropagation` を呼びます。隠れたドックは何も飲み込みません。フォーカスの経路はブラウザーの既定で、閉じ込めも復元もしません。
- ドックは z-index 3 の `position: absolute` で、セッションサーフェスより上、仮想カーソルより上にあります。サーフェスの上に載るクロームなので、自分の領域の下でセッションを駆動するはずだったポインターイベントを取ります。

## 関連コンポーネント

- [DockBar](./dock-bar.md) — コントロールがリモート入力のパッドではないときの、セッションサーフェス用の汎用フローティングツールバー。
- [VirtualKeyboard](./virtual-keyboard.md) — ドックの座席が通常ポップオーバーで開くスクリーンキーボード。
- [VirtualMousePad](./virtual-mouse-pad.md) — planar ボタンの座席をこのドックバーに置くポインター面。
- [Fab](./fab.md) — このドックのダイヤルが従うフローティングアクションボタンの文法。
