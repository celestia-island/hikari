---
title: TransitionContainer トランジションコンテナ
icon: replace
component:
  layer: layer2
  group: motion
  order: 160
  vue: HkTransitionContainer
  rust: TransitionContainer
---

# TransitionContainer

`HkTransitionContainer` はキー付きの**モーフ**のコンテナです。束縛されたキーが変わると、古い内容がフェードアウトし、コンテナ自身の幅や高さが入ってくる内容の自然な寸法へアニメーションし、新しい内容がフェードインします。その中のディゾルブは [Crossfade](./crossfade.md) で、このコンポーネントはその舞台を包み、計測された寸法の変化とその周りの順序付けを加えます。

- 入れ替えが内容だけでなく**箱**も変えるときに使います。パネルの高さが違うタブ、モードのあいだを切り替えるエディター、1 行と 3 行のあいだで状態が交互に変わるカードなどです。同じ箱のままの入れ替えには、素のディゾルブで足り、コストも低くなります。
- `swapKey` は舞台にあるものの同一性で、[Crossfade](./crossfade.md) が所有するのと同じ契約です。同じ値では何も入れ替わりません。
- スクローラーには決して触れません。決着した入れ替えごとに `swap` を `{ key, previous, durationMs }` とともに emit し、ホストがそれを自身のスクロールコンテナの `scrollTo` に転送するので、スクロールバーが適応し、キャレットやアンカーが瞬間移動せずに滑ります。

## インポート

```tsx
import { HkTransitionContainer } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // TransitionContainer, MorphAxis, CrossfadePhase
use hikari_components::prelude::*; // TransitionContainerProps, rsx!, VNode
```

`TransitionContainer` は通常の関数 `TransitionContainer(TransitionContainerProps { … })` です。`rsx!` の中ではどのプロップも省略でき、Vue の形式のデフォルトのスロットは必須の `children` フィールドです。`swap_key` は Vue 側では `required` と書かれ、Rust では空文字列がデフォルトです。そちらでは空のキーは「舞台に何もない」正当な状態なので、ミラーはそれを強制しません。`MorphAxis` と `CrossfadePhase` は `hikari_components` にあります（prelude ではありません）が、`rsx!` の中で書く列挙型の値はインポートを必要としません。

モーフとその順序付け

内側のステージの ResizeObserver がコンテナのインラインの幅と高さを供給し、それらのプロパティの CSS のトランジションが実際のモーフを行います。別スレッドで動き、取り消しも可能です。オブザーバーが使えないとき（古い webview、SSR、テスト用の DOM）は、コンテナは素の auto の寸法に劣化します。モーフのないディゾルブになり、壊れたレイアウトにはなりません。

順序付けは 1 つの判断です。入ってくる内容が古いものと異なる箱を要するときは必ず、**enter** の側がディゾルブ 1 拍ぶん引き戻されます。1 ピクセルのイプシロンがあるので、サブピクセルのノイズが拍を買うことはありません。伸びるときは、古い内容がフェードアウトするあいだ箱が伸び、箱が到着すると新しい内容がフェードインします。縮むときは、古い内容がまず古い高さのままフェードし、その後で箱が折りたたまれます。同じ箱なら、素の同時のディゾルブが残ります。計測が null（レイアウトなしで、すべてがゼロと読める）なら「同じ箱」と読まれ、演出は壊れたものではなくディゾルブへ劣化します。実装された規則は Vue の `resolveEnterDelay` と Rust の `transition_container_resolve_enter_delay` です。

`axis` はどの軸がモーフするかを選び（デフォルトは `height`、横のモーフは `width`、自由に浮くカードは `both`）、`tag` はホストの要素を選びます。

```hikari tsx
import { HkTransitionContainer } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "380px" };
const buttons: CSSProperties = { display: "flex", gap: "8px" };
const section = ref("identity");

export default () => (
  <div style={frame}>
    <div style={buttons}>
      <button type="button" onClick={() => { section.value = "identity"; }}>Identity</button>
      <button type="button" onClick={() => { section.value = "billing"; }}>Billing</button>
    </div>
    <HkTransitionContainer swapKey={section.value}>
      {section.value === "identity"
        ? <p>Identity: a name and a handle.</p>
        : (
          <div>
            <p>Billing address</p>
            <p>Payment method</p>
            <p>Tax identifier</p>
          </div>
        )}
    </HkTransitionContainer>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:380px",
        TransitionContainer {
            swap_key: "billing".to_string(),
            axis: MorphAxis::Height,
            pinned_height: Some(180.0),
            children: rsx! {
                div {
                    p { "Billing address" }
                    p { "Payment method" }
                    p { "Tax identifier" }
                }
            },
        }
    }
}
```

**スナップショットは静止画で、モーフはそれに含まれません。** Rust のフェンスはコンテナをモーフの途中で固定します（インラインで `transition-property:height`、`transition-duration:300ms`、固定された高さ）。その固定された箱こそ、ResizeObserver が古い寸法から新しい寸法へ向かう途中で書いたはずのものです。スナップショットの中では何もアニメーションせず、トゥイーンはホストのランタイムが生きたレイアウトに対してスタイルの変更を適用するときに起こります。

計測された区間はホストのもの（Rust）

Vue は自分で計測しスケジュールします。`watch(swapKey)` で出ていく寸法を固定し、フラッシュの後に入ってくる世代を計測し、決着のタイマーを準備して固定を解放します。tairitsu には DOM のライフサイクルのフックがないので、ミラーは計測を**プロップ**として、判断をホストが呼べる**純粋な関数**として受け取ります。

- `pinned_width` / `pinned_height` — 固定する箱で、`axis` がモーフしている軸にだけ適用され（もう一方の軸は auto のまま）、モーフが決着するとクリアされます。
- `enter_delay` — この入れ替えの**解決済み**の保持、つまり `transition_container_resolve_enter_delay` が返した値です。`--hk-crossfade-enter-delay` として書かれ、内側のステージに転送されます。
- `reduced_motion` / `animations_off` — ホストの事実です。モーフはインラインの `transition-duration` で走り、それにスタイルシートのメディアクエリは勝てないので、ゲートはコンポーネントの中に置かねばなりません。どちらの事実も期間をゼロにします。Vue は入れ替えごとに同じ 2 つの事実を自分で読みます。
- `phase` — 内側のクロスフェードの制御された状態で、ディゾルブのクラスが [Crossfade](./crossfade.md) が文書化しているままにホストの時計に従います。
- `previous` / `previous_key` — 凍結された出ていく世代で、ディゾルブと同じ理由です。

決着の計算も固定されています。`transition_container_settle_delay_ms` は Vue の `max(choreoEndsAt - now, 0) + 40`（40 ms の余裕）、`transition_container_choreo_ms` はモーフに遅延する enter を加えたもので、`transition_container_swap_payload` が Vue の `swap` イベントが運ぶ `TransitionContainerSwap` を組み立てます。ミラーは何も emit しません。タイマーがなければイベントもなく、ホスト自身の決着が引き金になり、ホストがペイロードを自分で組み立てます。

```hikari tsx
import { HkTransitionContainer } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "16px", width: "420px" };
const mode = ref("compact");
const notices = ref<string[]>([]);

export default () => (
  <div style={frame}>
    <button type="button" onClick={() => { mode.value = mode.value === "compact" ? "full" : "compact"; }}>
      Switch mode
    </button>
    <HkTransitionContainer
      swapKey={mode.value}
      axis="both"
      duration={300}
      onSwap={(payload: { key: string | number; previous: string | number; durationMs: number }) => {
        notices.value = [...notices.value, `${payload.previous} to ${payload.key} in ${payload.durationMs}ms`];
      }}
    >
      <div>
        <p>Mode: {mode.value}</p>
        <p>Width and height both morph when the content asks for a different box.</p>
      </div>
    </HkTransitionContainer>
    <p>{notices.value.at(-1) ?? "No swap has settled yet."}</p>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;width:420px",
        TransitionContainer {
            swap_key: "full".to_string(),
            axis: MorphAxis::Both,
            duration: 300.0,
            enter_delay: 300.0,
            pinned_width: Some(420.0),
            pinned_height: Some(120.0),
            phase: CrossfadePhase::Entering,
            previous_key: Some("compact".to_string()),
            previous: Some(rsx! {
                div {
                    p { "Mode: compact" }
                    p { "Two lines leave; the box grows to three." }
                }
            }),
            children: rsx! {
                div {
                    p { "Mode: full" }
                    p { "Width and height both morph when the content asks for a different box." }
                }
            },
        }
    }
}
```

`axis: MorphAxis::Both` は `transition-property:width, height` を書き、`enter_delay: 300.0` は、箱が変わるときにホストが判断の関数から得たはずの解決済みの保持です。静止画は箱が固定され、両方の世代がステージのセルにあり、入ってくるものが 1 拍のあいだ不透明度 0 に保持されているものです。`phase: CrossfadePhase::Entering` がディゾルブのクラスを固定された箱の中に置くので、同じ静止画が各世代のどの向きの運ばれ方も示します。Vue のイベントの `durationMs` は、遅延する enter を含む**演出全体**で、スクロールの滑りが及ぶべき範囲です。

低モーションと、ミラーがスタイルシートに委ねるもの

低モーションのゲートは、インラインの期間がメディアクエリに勝ってしまうので、スタイルシートではなくコンポーネントにあります。`prefers-reduced-motion: reduce` かホストの `html[data-css-animations="0"]` のスイッチの下では、モーフの期間がゼロになり（箱は即座に変わる）、ディゾルブの側は依然として [Crossfade](./crossfade.md) 自身のメディアクエリが扱います。`duration` のデフォルトはファミリーの通常の 300 ms で、ファミリーの `--duration-normal` トークンと一致します。

ホストを移植するときに覚えておくべき非対称が 1 つあります。**保持のプロパティがどこに住むか**です。Vue は `--hk-crossfade-enter-delay` を自身のホストに設定し、入れ替えのたびに `0ms` に戻さねばなりません。そうしないとスロットの中の入れ替えのクロスフェードが古い拍を継承します。ミラーはプロパティを自身のホストにも置きますが、**同じ解決済みの値**を内側のクロスフェードの `enter_delay` に渡し、それによって内側のルートに再宣言させます。だから継承されたプロパティとプロップが食い違うことは決してありません。

<!-- api:start -->
## API

### Vue

**プロップ**

| 名前 | 型 | デフォルト | 必須 |
| --- | --- | --- | --- |
| `swapKey` | <code>[String, Number] as PropType&lt;string &#124; number&gt;</code> | — | ✓ |
| `axis` | <code>String as PropType&lt;"height" &#124; "width" &#124; "both"&gt;</code> | `"height"` | — |
| `duration` | `Number` | `DEFAULT_ANIMATION_DURATION_MS` | — |
| `tag` | `String` | `"div"` | — |

**イベント**

| イベント | ペイロード |
| --- | --- |
| `swap` | <code>{ key: string &#124; number; previous: string &#124; number; durationMs: number }</code> |

### Rust

**プロップ** — `TransitionContainer`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `swap_key` | `String` | `""` | Identity of the content on stage; changing it starts the morph. |
| `previous_key` | `Option<String>` | `None` | The generation still dissolving out (forwarded to the stage). |
| `previous` | `Option<Element>` | `None` | The frozen outgoing content (forwarded to the stage). |
| `phase` | `CrossfadePhase` | `CrossfadePhase::Idle` | The controlled swap phase of the inner crossfade. |
| `axis` | `MorphAxis` | `MorphAxis::Height` | Which axes morph (Vue `axis`). |
| `duration` | `f64` | `300.0` | Morph + dissolve duration, ms (Vue `duration`). |
| `enter_delay` | `f64` | `0.0` | The RESOLVED enter hold for this swap (the value `transition_container_resolve_enter_delay` returned); it is applied as `--hk-crossfade-enter-delay` and reported in the swap payload. |
| `pinned_width` | `Option<f64>` | `None` | Pinned inline width while a morph is in flight (Vue: the measured `{ w }`). |
| `pinned_height` | `Option<f64>` | `None` | Pinned inline height while a morph is in flight. |
| `reduced_motion` | `bool` | `false` | The OS's `prefers-reduced-motion: reduce` fact (the mirror cannot read it). |
| `animations_off` | `bool` | `false` | The host's global animation switch (`html[data-css-animations="0"]`). |
| `tag` | `String` | `"div".to_string()` | Host element tag (Vue `tag`, default `div`). |
| `class` | `String` | `""` | Extra class appended to `hk-tc`. |
| `children` | `Element` | `(empty)` | The content on stage (Vue: the default slot, rendered through the stage's crossfade). |

<!-- api:end -->

## アクセシビリティ

- 退出する世代は inert（`inert` と `aria-hidden`）で、それが包むディゾルブとまったく同じです。スクリーンリーダーがパネルの古い複製を歩くことはなく、Tab がそこに着地することもありません。
- 退出するコピーの中のフォーカスは、そのマーカーが効いたときに失われます。`swapKey` を変える**前に**入ってくる内容へフォーカスを移し、`swap` のイベントを「今通知せよ」ではなく「新しい箱が最終の箱である」と扱ってください。
- コンテナは自分で何も通知しません。ライブリージョンも、読者が声にする状態の属性もありません。寸法の変化は純粋に視覚的です。
- 低モーションでは箱が 1 フレームで変わり、クロスフェードは取り除かれずに短くなります。アニメーションを待つあいだ内容が見えなくなることは決してありません。
- ホストの要素はデフォルトで素の `<div>` で、ロールも名前もありません。Tab の停止点はスロット自身のコントロールです。

## 関連コンポーネント

- [Crossfade](./crossfade.md) — このコンテナが包む舞台です。ディゾルブと停滞のウォッチドッグはあちらのコンポーネントのもので、こちらのものではありません。
- [DirectionalSwap](./directional-swap.md) — 同じ 1 セルの積み重ねに方向のある移動を加えたもので、変化の方向が寸法より重要なとき向けです。
- [ListTransition](./list-transition.md) — キー付きのリストの兄弟です。1 つの箱がモーフするのではなく、多くの行が入って出ます。
- [PaneHolder](./pane-holder.md) — ペインが入れ替えられて計測し直されるのではなく、マウントされたままでなければならないとき用です。
