---
title: 仮想マウスパッド
icon: mouse
component:
  layer: layer3
  group: window-desktop
  order: 170
  vue: HkVirtualMousePad
---

# VirtualMousePad

`HkVirtualMousePad` は仮想マウスのタッチ平面です。面をドラッグするとホストがすでに持っているポインターが動き、3 つのマウスボタンはポインターのすぐそばに並ぶか、ホストのドックに置かれます。自分でポインター状態を作ることはありません。ホストはすでに駆動している 1 つの `useVirtualPointer` を渡し、パッドはジェスチャーをその状態遷移に変えます。

- リモート画面が指そのものではなく指で動くポインターに駆動されるとき（直接タッチではなく仮想マウスモデル）に使います。
- ジェスチャー面とボタンの座席だけで、セッションもトランスポートもフレームも持ちません。
- このコンポーネントは **Vue 専用** です。Rust クレートにリモート入力のサーフェスはありません。

## インポート

```tsx
import { HkVirtualMousePad, useVirtualPointer } from "@celestia-island/hikari";
```

`HkVirtualMousePad` は 4 つのプロップを取り、イベントは出しません:

- `mode`（`"follow"` または `"planar"`、必須）が操作モデルを選びます。
- `pointer`（`UseVirtualPointer`、必須）はホストの唯一のポインター状態機械です。
- `viewport`（`RemoteViewport`、必須）はポインターが住むリモートのピクセル空間です。
- `buttonsTarget`（`HTMLElement`、任意）は planar の 3 ボタン座席を描く場所で、通常はドックバーの 1 席です。

## 2 つのモデル

**follow** は `HkVirtualCursor` を組み合わせ、任意のミドルローブを有効にします。3 つのボタンはポインターのすぐ横、親指がすでにある場所に並びます。

**planar** はどこでも移動専用です。面全体がポインターをドラッグし、ボタンは**スコープ付き** `buttons` スロットで公開されます。ホストは `press(mask, down, pointerId?)`、`held`（現在のマスク）、`pressed`（このパッドが押したビット）を受け取り、`press` はパッド自身の「1 ビットに 1 人の持ち主」経路を通り、`MASK_LEFT` / `MASK_MIDDLE` / `MASK_RIGHT` だけを受け付けます（他のビットは無視されます）。`buttonsTarget` にドックバーに置いた座席の要素を渡すと座席はそこへ転送され、対象がなければボタンはインラインに描画されます。`follow` に戻す・対象を空にする・対象要素が文書から外れる、のいずれでもパッドは自分が保持するビットを解放するので、消えた座席が遠隔のボタンを押しっぱなしにしません。由来の `pointerId` を渡すと、パッドのウィンドウレベルの pointerup/cancel も、押下後にホストがボタンを取り除いた場合のビットを解放します。省略した場合はその解放はホストの責任です。

```tsx
import { MASK_LEFT, type HkVirtualMousePadButtonsSlot } from "@celestia-island/hikari";

// A host button styled through the seat slot:
const seatSlot = (slot: HkVirtualMousePadButtonsSlot) => (
  <button
    type="button"
    aria-pressed={(slot.pressed & MASK_LEFT) !== 0}
    onPointerdown={(event) => slot.press(MASK_LEFT, true, event.pointerId)}
    onPointerup={() => slot.press(MASK_LEFT, false)}
  >
    left
  </button>
);
```

```hikari tsx
import { HkVirtualMousePad, useVirtualPointer } from "@celestia-island/hikari";
import { defineComponent, ref } from "vue";
import type { CSSProperties } from "vue";

export default defineComponent({
  name: "VirtualMousePadDemo",
  setup() {
    const viewport = ref({ width: 1280, height: 720 });
    const readout = ref("no frames yet");
    const pointer = useVirtualPointer(viewport, {
      pointer: (x: number, y: number, buttons: number) => {
        readout.value = `${x}, ${y} · buttons ${buttons}`;
      },
      wheel: () => {},
    });
    const surface: CSSProperties = { position: "relative", height: "280px", border: "1px solid #ccc", borderRadius: "8px", background: "#0d1117" };
    return () => (
      <div>
        <div style={surface}>
          <HkVirtualMousePad mode="follow" pointer={pointer} viewport={viewport.value} />
        </div>
        <p>{readout.value}</p>
      </div>
    );
  },
});
```

例が `position: relative` の「寸法のないセッション面」を描いているのは、パッドが絶対配置のオーバーレイだからです。包含ブロックを覆い、すべてのドラッグはそのボックスから換算されます。

## 1 つのポインター状態、1 ビットに 1 つの持ち主

パッドは 3 種類の遷移を、すべてホストが渡したポインター経由で起こします。`state` を読み（ポインター位置と押されているビット）、ドラッグから `nudge` を呼び、ボタンのローブから `press` を呼びます。だからホストの sink はすべてのフレームを見ます。二つ目の部分的な状態機械は真実を分岐させるので、パッドはコンポジションを自分で呼ばず `pointer` をプロップで受け取ります。

パッドは他の面がすでに押しているビットを決して引き継ぎません。パッド自身の `pressedHere` にそのビットがない（＝他の面が持っている）あいだは押下を出さず、解放はこのパッドが実際に押したビットにだけ出します。ホスト側の `RemoteButtonActions` 契約はワイヤーフレームを送る前に全持ち主を union します。1 ビットに 1 人の持ち主です。


`buttons` スロットは**スコープ付き**です。`press` はパッド自身の「1 ビットに 1 人の持ち主」経路を通り同じポインター状態を更新します。第 3 引数に由来の `pointerId` を渡すと、パッドの window レベルの pointerup/cancel が、押下後にホストがボタンを取り除いた場合のビットも解放します。省略した場合はその解放はホストの責任です。mode/対象の変化とアンマウントではパッドが自分のビットを解放します。`press` は `MASK_LEFT` / `MASK_MIDDLE` / `MASK_RIGHT` だけを受け付け、他のビットは無視されます。スロットのペイロード型はエクスポートされた `HkVirtualMousePadButtonsSlot` です。

```hikari tsx
import { HkVirtualMousePad, useVirtualPointer } from "@celestia-island/hikari";
import { defineComponent, ref } from "vue";
import type { CSSProperties } from "vue";

export default defineComponent({
  name: "PlanarPadDemo",
  setup() {
    const seat = ref<HTMLElement | null>(null);
    const viewport = ref({ width: 1280, height: 720 });
    const readout = ref("no frames yet");
    const pointer = useVirtualPointer(viewport, {
      pointer: (x: number, y: number, buttons: number) => {
        readout.value = `${x}, ${y} · buttons ${buttons}`;
      },
      wheel: () => {},
    });
    const surface: CSSProperties = { position: "relative", height: "260px", border: "1px solid #ccc", borderRadius: "8px", background: "#0d1117" };
    const bar: CSSProperties = { display: "flex", gap: "6px", marginTop: "8px" };
    return () => (
      <div>
        <div style={surface}>
          <HkVirtualMousePad
            mode="planar"
            pointer={pointer}
            viewport={viewport.value}
            buttonsTarget={seat.value}
          />
        </div>
        <div style={bar} ref={seat} />
        <p>{readout.value}</p>
      </div>
    );
  },
});
```

<!-- api:start -->
## API

### Vue

**プロップ**

| 名前 | 型 | デフォルト | 必須 |
| --- | --- | --- | --- |
| `mode` | <code>String as PropType&lt;"follow" &#124; "planar"&gt;</code> | — | ✓ |
| `pointer` | `Object as PropType<UseVirtualPointer>` | — | ✓ |
| `viewport` | `Object as PropType<RemoteViewport>` | — | ✓ |
| `buttonsTarget` | <code>Object as PropType&lt;HTMLElement &#124; null&gt;</code> | `null` | — |

<!-- api:end -->

## アクセシビリティ

- パッドのルートはラベル付きの `group`（「Virtual mouse pad」）です。
- ドラッグはポインター専用であり、それは正直です。キーボード利用者はタッチ平面ではなくホスト自身のフォーカス可能なコントロールでリモートポインターを動かします。
- 3 つの座席ボタンはローカライズされたアクセシブルな名前を持つ本物のボタンで、押されているボタンは `data-held` を露出するので、押下状態は色だけに頼りません。
- `planar` ではボタンはホストのドックの座席なので、フォーカス順はパッドではなくドックに従います。

## 関連コンポーネント

- [VirtualCursor](./virtual-cursor.md) — follow モードが組み合わせる描画ポインター。
- [RemoteInputDock](./remote-input-dock.md) — planar のボタン座席を載せるドックバー。
- [VirtualKeyboard](./virtual-keyboard.md) — 同じリモート操作サーフェスのキー側。
