---
title: DirectionalSwap 方向切替
icon: arrow-right-left
component:
  layer: layer2
  group: motion
  order: 150
  vue: HkDirectionalSwap
---

# DirectionalSwap

`HkDirectionalSwap` は方向を意識した内容の入れ替えです。ペインが一方の端からスライドして入り、もう一方の端へ向かってクロスフェードして出ていくので、その動きが読者が**進んだ**のか**戻った**のかを語ります。ステップのフロー、ウィザード、オンボーディングのカルーセル、ソース/プレビューの切り替えの語彙です。

- 入れ替えに*方向*があるときに使います。内容の変化に方向がないなら [Crossfade](./crossfade.md) こそ正しいプリミティブです。意図的にそうしています。その契約は「純粋な不透明度だけで、変形は決して伴わない」であり、既存の利用者はすべてそれに依存しているので、移動はあちらへのプロップではなくこの 2 つ目のコンポーネントに住みます。
- ディゾルブと同様、両方の世代を 1 つのグリッドのセルに積むので、セルは入れ替えのあいだずっと**高いほう**の世代の高さを保ち、面がアニメーションの途中で潰れることはありません。高さの違うペインの入れ替えは、それでも入れ替えが始まったフレームと終わったフレームでスナップします。任意の `animateHeight` がその答えで、下で説明します。
- このコンポーネントは **Vue 専用**です。`packages/components/src` は `DirectionalSwap` を出荷していないので、Rust のホストにそのミラーはありません。Rust で最も近い選択肢は [Crossfade](./crossfade.md) のディゾルブと [TransitionContainer](./transition-container.md) の計測されたモーフです。

## インポート

```tsx
import { HkDirectionalSwap, resolveSwapDirection, type SwapDirection } from "@celestia-island/hikari";
```

`HkDirectionalSwap` はコンポーネントで、`resolveSwapDirection` と `SwapDirection` がその隣の名前付きエクスポートです。`resolveSwapDirection(order, previous, next)` はホスト自身の順序を `"forward"` / `"back"` に変えます。`order` の中で 2 つのキーの位置を比べ、次が前にあるときだけ戻ります。どちらか側で位置が不明なら**進む**に解決されるので、ステップではない入れ替え（タブ、モードの切り替え）でも、2 つのあいだでちらつくのではなく 1 つの一貫した再現可能な方向を得ます。

方向、軸、移動

`direction` はデータで、ホストが記憶しなければならないクラスではありません。前進は終わりの端から入り始まりの端へ出て、戻りはそれを鏡像にし、選択はホストのルートの `data-direction` として DOM に届きます。`axis`（デフォルトは `horizontal`、積み重なる面には `vertical`）は `data-axis` として付き、幾何を所有するのはコンポーネントではなくスタイルシートです。軸ごとに 1 組の規則なので、横と縦が 1 対のカスタムプロパティを共有します。

RTL は水平方向の語彙をもう一度鏡像にします。`[dir="rtl"]` の下では前進が画面上で反対側へ進み、それが右から左のレイアウトで「読者が進んだ」という意味です。

```hikari tsx
import { HkDirectionalSwap } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "16px", width: "360px" };
const buttons: CSSProperties = { display: "flex", gap: "8px" };
const step = ref(1);

export default () => (
  <div style={frame}>
    <div style={buttons}>
      <button type="button" onClick={() => { step.value = 1; }}>Back</button>
      <button type="button" onClick={() => { step.value = 2; }}>Next</button>
    </div>
    <HkDirectionalSwap swapKey={step.value} direction={step.value === 2 ? "forward" : "back"}>
      {step.value === 2
        ? <p>Step two: pick a region.</p>
        : <p>Step one: name the workspace.</p>}
    </HkDirectionalSwap>
    <HkDirectionalSwap swapKey="detail" direction="back" axis="vertical" travel={12}>
      <p>Vertical, back, a shorter travel.</p>
    </HkDirectionalSwap>
  </div>
);
```

`duration` は入れ替えの長さ（ms、ファミリーのデフォルトは 300）、`travel` は距離（px、デフォルトは 24。意図的に小さく、ページのスライドではなく位置の変化です）です。どちらもホストにインラインのカスタムプロパティ（`--hk-swap-duration`、`--hk-swap-travel`）として書かれ、スタイルシートの規則と高さのトゥイーンが 1 つの時計を読む仕組みになっています。上の 2 つ目の入れ替えは `axis="vertical"` と `travel={12}` を示しているので、別の軸での `back` の入れ替えで移動も短くなっています。方向と軸の属性はプレビューがデータとして示すもので、移動そのものはプレビューが静止させておけないアニメーションです。

高さ、任意の高さのトゥイーン、入れ替えのイベント

グリッドは 1 つのことを保証し、それには代償があります。セルは入れ替えのあいだずっと**高いほう**の世代を保つので、高さの違うペインの入れ替えはスナップします。入れ替えが始まった瞬間に高くなり、終わったフレームに低くなります。`animateHeight`（任意、デフォルトはオフ）はまさにそれを和らげます。ラッパーは入ってくるコピーが挿入される前の高さで凍結され、移動と同じ長さとイージングで入ってくる世代の**自身の**高さまでトゥイーンし、enter が決着して退出するコピーが残っていなくなると `auto` に戻ります。

トゥイーンがホストに前提する 2 つの契約があります。ホストは `.hk-dswap-item` に `height` / `min-height` を固定しないこと（読み取りは項目を引き伸ばしを外し、固定はそれを打ち負かします。寸法は項目の子であるペインに与えてください）、そしてホストはボーダーボックスで独自のパディングも枠線も持たないこと（読み取りは `getBoundingClientRect` の数値で、`height` に書かれます）です。仕組みは 2 つの書き込みを挟んだ強制レイアウトのサンドイッチで、**アニメーションのフレームはどこにもありません**。フレームで制御された目標の書き込みはバックグラウンドのタブで飢えます。

`swap` は入れ替えが決着すると `{ key, previous, direction }` を伴って発火するので、ホストはスクローラーとフォーカスの管理に同じ語彙を渡せます。

```hikari tsx
import { HkDirectionalSwap, resolveSwapDirection, type SwapDirection } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "360px" };
const buttons: CSSProperties = { display: "flex", gap: "8px" };
const order = ["name", "region", "review"];
const current = ref("name");
const last = ref<string | null>(null);
const previous = ref("name");

const go = (next: string) => {
  previous.value = current.value;
  current.value = next;
};

export default () => (
  <div style={frame}>
    <div style={buttons}>
      <button type="button" onClick={() => { go("region"); }}>Region</button>
      <button type="button" onClick={() => { go("review"); }}>Review</button>
    </div>
    <HkDirectionalSwap
      swapKey={current.value}
      animateHeight
      direction={resolveSwapDirection(order, previous.value, current.value)}
      onSwap={(payload: { key: string | number; previous: string | number; direction: SwapDirection }) => {
        last.value = `Settled on ${payload.key} from ${payload.previous} (${payload.direction})`;
      }}
    >
      <p>Pane: {current.value}</p>
    </HkDirectionalSwap>
    <p>{last.value ?? "No swap has settled yet."}</p>
  </div>
);
```

例は意図的に方向をホスト側に保ちます。それが契約だからです。現在のキーの隣で前のキーを覚え、両方を `resolveSwapDirection` に渡します。決着の行は `swap` のペイロードが運ぶものを示しています。**このページのどちらの例も Rust のフェンスを持ちません**し、持ちえません。`packages/components/src` は `DirectionalSwap` を出荷していないので、描画する Rust の形式も、描く静止画もありません。このコンポーネントに対して Rust の列が持つ答えは、[Crossfade](./crossfade.md) のディゾルブと [TransitionContainer](./transition-container.md) のモーフだけです。

退出するコピーは死んだ内容で、低モーションはフェードを保つ

出ていくコピーは入れ替えのあいだ `inert` と `aria-hidden` で印付けられ（退出が取り消されれば復元されます）、凍結されたペインの複製が Tab やスクリーンリーダーの仮想カーソルから到達可能なままになることはありません。またスタイルシートがマウスのために `pointer-events: none` にします。スタイルシートはグリッドが表現できない 1 つのこと、`overflow: clip` も保つので、縮む箱より高いペインははみ出るのではなくその中を通って抜けていきます。

`prefers-reduced-motion: reduce` の下ではフェードは保たれ、移動は落とされます。コンポーネントは入れ替えのために `--hk-swap-travel` をゼロにし、メディアクエリが 2 つの `transform` の規則を `none` にし、高さのトゥイーンは完全に飛ばされます（ゼロの期間は「スナップ」の好みであって、壊れたトゥイーンではありません）。読み取りは**入れ替えごと**に行われるので、セッションの途中で変わった OS の設定も次の入れ替えで尊重されます。ホストのグローバルの `html[data-css-animations="0"]` のスイッチも同じように振る舞います。

Vue の rAF で制御された `<Transition>` は [Crossfade](./crossfade.md) の周りと同じように固まりうるので、このコンポーネントも同じ形の停滞のウォッチドッグを持ちます。凍結した退出する項目を伴って窓が切れると、項目が掃かれ、明示的な高さ（トゥイーンが準備されていた場合）が解放され、ラッパーが落とされ、以降キーは同期的に適用されます。`disabled` はその逃げ道の手動版です。より速い後続の入れ替えは走っているトゥイーンを再開するのではなく中断します。トゥイーンは中間の状態で準備されたままになり、次の入れ替えがそこから凍結し直すので、飛びは見えません。

<!-- api:start -->
## API

### Vue

**プロップ**

| 名前 | 型 | デフォルト | 必須 |
| --- | --- | --- | --- |
| `swapKey` | <code>[String, Number] as PropType&lt;string &#124; number&gt;</code> | — | ✓ |
| `direction` | `String as PropType<SwapDirection>` | `"forward"` | — |
| `axis` | <code>String as PropType&lt;"horizontal" &#124; "vertical"&gt;</code> | `"horizontal"` | — |
| `duration` | `Number` | `300` | — |
| `travel` | `Number` | `DEFAULT_TRAVEL_PX` | — |
| `disabled` | `Boolean` | `false` | — |
| `animateHeight` | `Boolean` | `false` | — |
| `tag` | `String` | `"div"` | — |

**イベント**

| イベント | ペイロード |
| --- | --- |
| `swap` | <code>{ key: string &#124; number; previous: string &#124; number; direction: SwapDirection }</code> |

<!-- api:end -->

## アクセシビリティ

- 入れ替えを通知するものはありません。読者が到達するのは入ってくるペインの内容ですが、ライブリージョンも発火せず、名前も変わりません。読者が「ステップ 3 に移った」ことを知る必要があるなら、ペイン自身の見出しかホストのステータス行で述べてください。
- フォーカスは**あなたのために**移されず、退出するコピーは inert なので、退出するペインの中でフォーカスされたコントロールは属性が効いた瞬間にフォーカスを失います。`swapKey` を変える前に入ってくるペインへフォーカスを移してください。`swap` のイベントは入れ替えが決着した瞬間であって、フォーカスが移るべき瞬間ではありません。
- 低モーションは平行移動を落としますがフェードは保ちます。平行移動こそ動きに敏感な読者が免れたい部分であり、フェードは依然として状態の変化を運ぶからです。高さのトゥイーンは同じ好みの下で飛ばされます。そこではスナップ**こそ**が低モーションの契約です。
- ホストの要素は `data-direction` / `data-axis` をデータとして運びます。意味のためにそれらに依存するものはありません。スタイルのフックであって、アクセシブルな説明ではありません。
- `disabled` はトランジションのクラスのない裸の項目を描画するので、入れ替えは同期的で、走らないアニメーションを待って不透明度 0 に置き去りにされる内容はありません。

## 関連コンポーネント

- [Crossfade](./crossfade.md) — 移動のない同じ位置のディゾルブで、このコンポーネントの幾何の Rust のミラーの対応物です。
- [TransitionContainer](./transition-container.md) — 入れ替えが内容だけでなくコンテナの寸法も変えるときの、計測された箱のモーフです。
- [ListTransition](./list-transition.md) — 1 つのペインではなく行のための、キー付きのリストの兄弟です。
- [PaneHolder](./pane-holder.md) — 別のものが画面にあるあいだペインがマウントされたままでなければならないとき用で、このキー付きの入れ替えにはできないことです。
