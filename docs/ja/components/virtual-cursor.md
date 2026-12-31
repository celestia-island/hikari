---
title: 仮想カーソル
icon: mouse-pointer-2
component:
  layer: layer3
  group: window-desktop
  order: 150
  vue: HkVirtualCursor
---

# VirtualCursor

`HkVirtualCursor` はリモートマウスの描画側の半分です。リモート画面の表示ボックスの上に載るポインターのオーバーレイで、ポインターの **リモート** 座標にポインターのグリフを描き、加えて 2 つの本物のタッチターゲット（左ボタンと右ボタンのローブ）を持ち、マウスボタンのないスマートフォンからクリックできるようにします。

- ホストがポインターの状態を所有し（`useVirtualPointer` のループ、またはリモート操作ページが組み立てるドック全体）、それをリモートのサーフェスの上に描く必要があるときに使います。コンポーネント自体は表示とローブだけで、トランスポートとは決して話しません。
- 座標はビューポートのパーセンテージなので、下のキャンバスのレターボックスやフィルの変換がグリフをピクセルと一緒に運びます。位置はリモートのピクセルで届き、写像はコンポーネントの仕事です。
- リモート操作用のバー全体（矢印パッド、ホイールノッチ、キーボードの切り替え）はドック `HkRemoteInputDock` です。このページはカーソルのサーフェスだけを扱います。

## インポート

```tsx
import { HkVirtualCursor, MASK_LEFT, MASK_MIDDLE, MASK_RIGHT } from "@celestia-island/hikari";
import type { RemoteViewport, VirtualCursorSize } from "@celestia-island/hikari";
```

`MASK_LEFT`（`0b001`）、`MASK_MIDDLE`（`0b010`）、`MASK_RIGHT`（`0b100`）はリモートのワイヤーが使うのと同じボタンマスクです。`buttons` はライブのマスクを取り、`press` は単一のビットの押下ないし解放を報告します。

## 位置とパーセンテージの写像

`x` と `y` は必須で、**リモートのピクセル** であり CSS ピクセルではありません。グリフはオーバーレイの箱に対する `left` / `top` のパーセンテージで配置されます。

```text
left% = viewport.width  > 0 ? (x / viewport.width)  * 100 : 0
top%  = viewport.height > 0 ? (y / viewport.height) * 100 : 0
```

`viewport` の幅または高さが 0 のときは、ゼロで割る代わりに両方ともに `0%` へ潰れます。したがってページの箱ではなく、実際のリモート画面のサイズ（`{ width, height }`）を渡してください。オーバーレイ自体はマウントされた場所の上で `position: absolute; inset: 0` で、`pointer-events: none` です。ポインターの下のサーフェスは自身のジェスチャを受け取り続けます。

```hikari tsx
import { HkVirtualCursor } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stage: CSSProperties = {
  position: "relative",
  width: "320px",
  height: "180px",
  background: "#0b0d12",
  borderRadius: "8px",
};
const viewport = { width: 1280, height: 720 };

export default () => (
  <div style={stage}>
    <HkVirtualCursor x={640} y={360} viewport={viewport} label="Remote pointer" />
  </div>
);
```

グリフはホットスポットから右下に垂れます。シートは 18×27 の矢印を描き、箱を各方向に 1 ピクセルずらすので、リモート画面の正確な中心にあるポインターは中心より少し右下に描かれます。それは配置の誤りではなくポインターの本当の形です。矢印は意図的にテーマのインクではなく明るい固定のインクと暗い輪郭ですが、リモートのサーフェスはどのアプリテーマでも暗いからです。ターミナルと同じ教義で、リモートのキャンバスはページのパレットに従わないものとして扱います。

## 2 つのローブと押下状態

2 つのローブは矢印の尾の下の本物のボタン要素（`type="button"`）で、フォーカスでき、押せて、キャンセルできます。ローブは **`buttons` の中で自分のビットが立っている** ときは常に押下中（`data-held`）として描画され、このサーフェスが押したのか別のサーフェスが押したのかは問いません。

```text
leftHeld  = (buttons & MASK_LEFT)  !== 0
rightHeld = (buttons & MASK_RIGHT) !== 0
```

したがってホストのマスクが、カーソルが *どう見えるか* の唯一の真実です。シェルの押下中のスタイルはローブをブランドのアクセントで塗り直し、ユーザーはドラッグが進行中であることをそれで見ます。

```hikari tsx
import { HkVirtualCursor, MASK_LEFT, MASK_RIGHT } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stage: CSSProperties = {
  position: "relative",
  width: "320px",
  height: "180px",
  background: "#0b0d12",
  borderRadius: "8px",
  overflow: "hidden",
};
const viewport = { width: 1280, height: 720 };

export default () => (
  <div style={stage}>
    <HkVirtualCursor
      x={300}
      y={200}
      viewport={viewport}
      buttons={MASK_LEFT | MASK_RIGHT}
      label="Remote pointer, both buttons held"
    />
  </div>
);
```

サンプルでは両方のビットがマスクに入っているので、どちらのローブも点灯して描画されています。範囲外の `buttons` 値（古いマスク、このサーフェスが決して立てないビットを含むワイヤー値）は、余計に何も点灯させません。読まれるのは上の 2 つのビットだけで、中央のビットはここでは決して参照されません。

## 押下の所有、イベント、解体

コンポーネントはプロップ以外にちょうど 1 つの状態を所有します。`pressedHere`、つまり **このサーフェス** が倒したビットの集合です。規則は、ローブは自分が押したボタンだけを解放するというものです。そのため別のサーフェス（ドックのパッド、ホスト側の保持）が保持しているドラッグは、ここでの `pointerleave` を生き延びます。

- `lobeDown(mask)` — そのビットがすでに誰かに保持されている（`(buttons & mask) !== 0 && (pressedHere & mask) === 0`）ときは何もしません。そうでなければそのビットを主張し、`press(mask, true)` を発行します。ローブは他の保持者が所有するビットを引き継ぐことは決してありません。その解放は他の保持者が残っていることを知り得ず、早すぎる解放は飛行中のドラッグを落とすからです。
- `lobeUp(mask)` — このサーフェスがそのビットを所有しているのでなければ何もしません。所有していればそれをクリアし、`press(mask, false)` を発行します。

- `pointerup`、`pointerleave`、`pointercancel` はローブのどれでもそれを解放し、各ローブの `pointerdown` は `preventDefault()` を呼ぶので、ブラウザー自身のドラッグや選択が押下を飲み込むことはありません。アンマウント時（`onBeforeUnmount`）には両方のビットが同じ `lobeUp` を通して解放されるので、モードの切り替えやセッションの切断がリモートのボタンを押しっぱなしのままにすることはあり得ません。

```hikari tsx
import { HkVirtualCursor, MASK_LEFT, MASK_RIGHT } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const stage: CSSProperties = {
  position: "relative",
  width: "320px",
  height: "180px",
  background: "#0b0d12",
  borderRadius: "8px",
  overflow: "hidden",
};
const viewport = { width: 1280, height: 720 };
const mask = ref(0);
const log = ref<string[]>([]);

const column: CSSProperties = { display: "grid", gap: "12px" };

export default () => (
  <div style={column}>
    <div style={stage}>
      <HkVirtualCursor
        x={420}
        y={260}
        viewport={viewport}
        buttons={mask.value}
        label="Remote pointer, interactive"
        onPress={(button: number, down: boolean) => {
          mask.value = down ? mask.value | button : mask.value & ~button;
          const name = button === MASK_LEFT ? "left" : button === MASK_RIGHT ? "right" : "other";
          log.value = [...log.value.slice(-3), `${name} ${down ? "down" : "up"}`];
        }}
      />
    </div>
    <p>{log.value.length === 0 ? "Hold a lobe to press that remote button." : log.value.join(" · ")}</p>
  </div>
);
```

サンプルはインタラクティブなほうです。ローブを押し続けるとマスクがホストを往復するので、保持しているあいだローブは点灯したままです。そしてページの他の場所で解放されたローブ（押している最中の `pointerleave`）は、自分の `false` を発行します。左のビットを解放しても右のビットには触れません。
<!-- api:start -->
## API

### Vue

**プロップ**

| 名前 | 型 | デフォルト | 必須 |
| --- | --- | --- | --- |
| `x` | `Number` | — | ✓ |
| `y` | `Number` | — | ✓ |
| `viewport` | `Object as PropType<RemoteViewport>` | — | ✓ |
| `buttons` | `Number` | `0` | — |
| `label` | `String` | `""` | — |
| `middle` | `Boolean` | `false` | — |
| `size` | `[String, Number] as PropType<VirtualCursorSize>` | `"md"` | — |

**イベント**

| イベント | ペイロード |
| --- | --- |
| `press` | `number, boolean` |

<!-- api:end -->

## カーソルのサイズ

`size` はカーソルのスケールを設定します——"sm"、"md"（既定）、"lg"、または md の幾何に対する倍率として使う数値（1 = md、つまり 1.5 は 1.5 倍の大きさ）。md の基準は従来の 18×27 の矢印と 30×24 のローブで、md の既定は描画されるすべてのピクセルを変えません。

コンポーネントは解決されたスケールが md と異なるときだけ `--hk-virtual-cursor-scale` カスタムプロパティを字形へ書き込み（スタイルシートのフォールバックは 1）、矢印とそのローブは寸法、凡例文字、ローブの角丸をそれに掛けるので、ポインタ全体が一緒に拡縮します。有限でない、または正でない数値はカーソルを潰す代わりに md へフォールバックします。

## アクセシビリティ

- ローブは本物のボタン要素で、i18n テーブル（`hikari::remoteInput.btn.left` / `.right`、フォールバックは「left button」/「right button」）から `aria-label` を取るので、Tab キーで到達でき、名前で読み上げられます。サーフェスでフォーカス可能なのはこことだけです。グリフは装飾です。
- オーバーレイのルートは `role="presentation"` と `aria-label={label}` を持ちます。presentation のロールはアクセシビリティツリーから名前を剥ぎ取るので、`label` プロップが何かのアクセシブルな名前になることはありません。サーフェスに名前が必要なら、カーソルの周り（リモート画面の領域）に名前を付けてください。`label` を渡しても害はありませんが、オーバーレイにラベルを付けることはありません。
- 矢印の svg は `aria-hidden="true"` で、ローブは可視テキストを持たないので、どちらもノイズを持ち込みません。
- タッチではホバーがありません。指がローブから滑り出ると `pointerleave` が発火してボタンを解放します。これは意図的です。ユーザーに見えないまま押しっぱなしのリモートボタンのほうが、落ちたドラッグより悪いからです。
- アンマウントすると保持中のボタンが解放されるので、画面を離れてもリモートがドラッグの途中で詰まったままになることはありません。

## 関連コンポーネント

- [ImagePreview](./image-preview.md) — カーソルの下にあるのがリモート画面全体ではなく 1 枚の画像のときの、読み込み抵抗のある画像タイル。
