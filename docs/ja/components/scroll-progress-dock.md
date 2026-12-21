---
title: スクロールプログレスドック
icon: gauge
component:
  layer: layer2
  group: scroll-layout
  order: 30
  vue: HkScrollProgressDock
---

# ScrollProgressDock

`HkScrollProgressDock` はスクロールするリストの上に小さなピルを浮かべ、読み手が見えている行を名指し（「Rows 11 → 20 of 340」）、そのピルをジャンプのコントロールに変えます。既定でオンで単独で動きます。スクロール領域とリストの間に座り、領域を感知し、画面にある登録済みのリストがどれであれを述べます。リストはドックの存在を知る必要がありません。

- リストの下のスクロール領域には [HkScrollContainer](./scroll-container.md) を使ってください。ピルが欲しいリストはドックの部分木の内側に描画するだけで済みます。
- 同じビューポートにツールバーを固定するには [HkScrollPin](./scroll-pin.md) を使ってください。別の機能で、ピルの 2 つ目の版ではありません。
- 端の先にまだ内容が隠れていることを伝えるのは [HkEdgeGlow](./edge-glow.md) です。

## インポート

```tsx
import { HkScrollProgressDock } from "@celestia-island/hikari";
```

このページは Vue の実装だけを文書化しています。`packages/components/src` は Rust のスクロールプログレスドックを出荷していないので、下のすべての例は TSX です。

## ピルが住む場所

`HkScrollContainer` はビューポートとホストの要素を無条件に提供するので、コンテナの内側のドックはそのビューポートを感知し、ピルをホストの上へテレポートします。絶対配置で下端の中央にあり、内容と一緒にスクロールし去ることはありません。単独で、どのコンテナの外にあるドックは感知するものがなく、`viewport` が渡されるまで遅延したままです。非 null の要素は提供されたものに優先し、省略された、または明示的な `null` は上のコンテナに従います。ドック自身のスコープにはボックスがまったくないので、単独の消費者はピルを自分で位置付けます。したがって下の例はドックをコンテナの内側に置き、テレポートは相対配置のホストの上に落ちます。

ピルが現れるのは 3 つの前提が成り立つときだけです。何かがドックに登録され、ビューポートが実際に垂直方向であふれ、アクティブなリストが少なくとも 1 行あることです。帯は部分的な行も数えた見えている行の範囲で、分母は登録された合計、または宣言された合計が欠けている・有限でない・1 未満・実際に存在する行より少ないときはライブの DOM の行数です。そのため宣言より多くの行を読み込んだリストが、自分の終端を越えた帯を示すことは決してありません。

```hikari tsx
import { HkScrollContainer } from "@celestia-island/hikari";
import { HkScrollProgressDock } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const box: CSSProperties = { maxHeight: "200px", maxWidth: "360px", border: "1px solid var(--hi-color-border)" };
const body: CSSProperties = { height: "480px", padding: "8px" };

export default () => (
  <HkScrollContainer style={box}>
    <HkScrollProgressDock>
      <div style={body}>
        <p>Row one.</p>
        <p>Row two.</p>
        <p>Row three.</p>
        <p>Row four.</p>
        <p>Row five.</p>
        <p>Row six.</p>
        <p>Row seven.</p>
        <p>Row eight.</p>
      </div>
    </HkScrollProgressDock>
  </HkScrollContainer>
);
```

あの例のピルは初回描画では隠れたままです。ピルには登録されたリストが必要で、素のスロットは何も登録しないからです。またリストが登録されていても隠れた状態で始まり、スクロールのオフセットが変わっている間だけ点き、その後のアイドルの窓でフェードアウトします。アイドルでもホバー可能なままなので、ジャンプのサーフェスは先にスクロールしなくても到達できます。

そこで下の例はドックの `selector` を通じて行を述べます。どのリストのコンポーネントもより豊かな配線を出荷しており、ドックが提供するレジストラーを inject し、ルートの要素と権威ある合計を持つハンドルを渡します。まさに `HkTable` がそうしています。素のスロットにはそのような仕組みがありませんが、セレクターの文法だけでも手作りの名簿には十分です。

## 行、合計、セレクター

何が 1 行かを決めるつまみは 2 つです。`selector`（既定は `tbody tr`）は帯とフォールバックの合計に数える子孫を選びます。既定が意図的に本体の行だけに一致するのは、素の `tr` ではヘッダーの行を 1 行目に数えてすべてのインデックスがずれるからです。自分の行の文法を持つリストは代わりに `getRows()` を持つハンドルをドックに渡し、これはセレクターに優先し、`undefined` を受け取ってセレクターにフォールバックします。セクションの帯が本体の `<tr>` であってもデータの行ではないテーブルが正直でいられるのはこのためです。登録も登録解除も即座に効くので、あふれるビューポートにマウントするリストはスクロールを待たずに記述可能になります。

```hikari tsx
import { ref } from "vue";
import { HkScrollContainer } from "@celestia-island/hikari";
import { HkScrollProgressDock } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const box: CSSProperties = { maxHeight: "200px", maxWidth: "360px", border: "1px solid var(--hi-color-border)" };
const body: CSSProperties = { display: "grid", gap: "4px", padding: "8px" };
const row: CSSProperties = { padding: "8px", border: "1px solid var(--hi-color-border)" };

const list = ref<HTMLElement | null>(null);
const total = 340;

export default () => (
  <HkScrollContainer style={box}>
    <HkScrollProgressDock selector=".roster-row" idle={1200}>
      <div ref={list} style={body}>
        {Array.from({ length: 8 }, (_, index) => (
          <div key={index} class="roster-row" style={row}>
            Card {index + 1} of {total}
          </div>
        ))}
      </div>
    </HkScrollProgressDock>
  </HkScrollContainer>
);
```

`selector` は素のスロットにとってのオプトインのすべてです。1 行である要素を指せば、ドックはそれらの要素を数え、帯を作り、ジャンプします。ピルはリストが登録してからでないと現れないので、登録するリストのコンポーネントか、自分自身のハンドルと組み合わせてください。

ドックはまた、他のドックと競合するのではなく降ります。`disabled` はそれをオフにし、許されたスイッチを閉じたシェルはその面のすべてのドックをオフにし、有効なドックの下の入れ子のドックはスロットを素のフラグメントとして描画し、何も提供せずリスナーも入れません。ドックの連鎖では最も外側の有効なものが部分木に奉仕するので、既定では存在できるピルはちょうど 1 つです。手作りの合成が部分木ごとに 1 つのドックを保つのも同じ理由です。

`takeover` は唯一認められた例外で、**有界な内側のスクロール領域**のためのものです。`takeover: true` を付けると、外側のドックが有効でも自分の部分木を受け持ちます。ドキュメントシェルのフォールバックドックはページを説明し続け、このドックは自分が包む固定高さの領域を説明し、それぞれが自分のピルを描きます。明示的でスコープ限定の指定であり（[`HkDataTable`](./data-table.md) は `scrollDock` のビューポートにこれを付けます）、シェルの許可スイッチや `disabled` を決して迂回しません。ドックをオフにした面では 1 つも表示されません。

## ジャンプのサーフェス

ピルは装飾ではなく本物のコントロールです。`role="button"`、ローカライズされたアクセシブル名、ポップオーバーの配線を運びます。ホバーできるポインターは遅延なしでホバーでパネルを開き、クリックかタップは固定して開くのでポインターが離れても残ります。`Esc`、外側のクリック、2 度目のピルの押下、確定されたジャンプがそれを閉じます。モバイルのビューポートでは同じサーフェスがピルの上にアンカーされるのではなく、シートとして下端から立ち上がります。

パネルは現在の帯、目盛りごとにライブでジャンプするスクラブのスライダー、Go ボタン付きの行のフィールドを示します。ジャンプは行 N をビューポートの帯の先頭に置きます。読み込まれた行にクランプされ（宣言された合計が届いた行より多い場合は、その行が存在するまでスクロールできません）、スクラブは目盛りごとに emit しスムーズなスクロールではジェスチャーに遅れるので、スムーズではなく即時です。

```hikari tsx
import { ref } from "vue";
import { HkButton } from "@celestia-island/hikari";
import { HkScrollProgressDock } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const box: CSSProperties = { maxHeight: "200px", maxWidth: "360px", border: "1px solid var(--hi-color-border)" };
const column: CSSProperties = { display: "grid", gap: "8px", maxWidth: "360px" };
const body: CSSProperties = { display: "grid", gap: "4px", padding: "8px" };

export default () => {
  const page = ref(0);
  return (
    <div style={column}>
      <HkScrollProgressDock viewport={null} idle={600}>
        <div style={box}>
          <div style={body}>
            <p>Rows of page {page.value + 1} scroll under the pill.</p>
            <p>Row two.</p>
            <p>Row three.</p>
            <p>Row four.</p>
            <p>Row five.</p>
            <p>Row six.</p>
            <p>Row seven.</p>
            <p>Row eight.</p>
            <p>Row nine.</p>
            <p>Row ten.</p>
          </div>
        </div>
      </HkScrollProgressDock>
      <HkButton size="sm" onClick={() => { page.value += 1; }}>
        Load the next page
      </HkButton>
    </div>
  );
};
```

<!-- api:start -->
## API

### Vue

**プロップ**

| 名前 | 型 | デフォルト | 必須 |
| --- | --- | --- | --- |
| `disabled` | `Boolean` | `false` | — |
| `takeover` | `Boolean` | `false` | — |
| `viewport` | <code>Object as PropType&lt;HTMLElement &#124; null&gt;</code> | `undefined` | — |
| `idle` | `Number` | `900` | — |
| `selector` | `String` | `"tbody tr"` | — |

<!-- api:end -->

## アクセシビリティ

- 帯の数字はピルの中の装飾的なスパンです。トリガーのアクセシブル名はローカライズされた「Jump to row」のラベルであり数字ではないので、スクリーンリーダーは数字の連なりではなくボタンをアナウンスします。
- ピルはフォーカス可能なボタンです。`Enter` と `Space` がキーボードからパネルを切り替え、`Esc` がそれを閉じます。パネルはトリガーの `aria-haspopup` と `aria-expanded` を通じて自分の状態を報告します。
- ジャンプのパネルは現在の帯を丁寧なライブリージョンで報告するので、スクラブやジャンプは新しい範囲を読み上げ、利用者がどこへ着地したかを推測させません。
- スライダーは独自のアクセシブルなラベルを、数値のフィールドはフィールドのラベルを運ぶので、パネルの両方のコントロールが名付けられています。
- ピルのジャンプはフォーカスを動かさずにスクロールのオフセットを動かすので、キーボードの利用者は操作していたコントロールを保てます。

## 関連コンポーネント

- [HkScrollContainer](./scroll-container.md) — ドックが感知しテレポートするビューポートとホストを提供します。
- [HkScrollPin](./scroll-pin.md) — 同じビューポートの端でのスティッキーな内容で、内容が述べられるのではなく留まるべきときに。
- `HkTable` — 自分の行の文法をドックに登録する、大きなリストのコンポーネントです。
