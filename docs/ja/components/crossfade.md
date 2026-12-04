---
title: Crossfade クロスフェード
icon: blend
component:
  layer: layer2
  group: motion
  order: 140
  vue: HkCrossfade
  rust: Crossfade
---

# Crossfade

`HkCrossfade` は同じ位置でのディゾルブです。古い内容がフェードアウトするあいだに新しい内容がフェードインし、その場で入れ替わります。すべての世代が同じセルを占める 1 セルのグリッドを描画するので、入れ替えのあいだ 2 つは同じ幾何で重なり、そのあいだに空白の拍が挟まることも、横に並んだリフローも起こりません。内容に合わせて寸法を取るホストは、退出が終わるまで 2 つのうち高いほうの高さのままです。

- キーが「舞台にあるもの」を表し、変化がディゾルブとして読まれるべきときに使います。ビューやモードの切り替え、画面のあいだを移る認証カード、設定のペインなどです。`swapKey` を変えれば入れ替えが走り、同じ値を描画すれば何も起きません。
- 入れ替えは**純粋な不透明度だけで、変形は決して伴いません**。それがその利用者が頼っている契約であり、[DirectionalSwap](./directional-swap.md) がここのプロップではなく別のコンポーネントとして存在する理由でもあり、高さの変わる入れ替えに [TransitionContainer](./transition-container.md) が必要な理由でもあります。後者はこのコンポーネントを包み、箱のモーフをその周りで順序付けます。
- あるペインがもう 1 つが画面にあるあいだ**マウント**されたままでなければならない場合（下書きのストア、キャンバス、ソケット）、ディゾルブは適切な道具ではありません。代わりに [PaneHolder](./pane-holder.md) を使ってください。

## インポート

```tsx
import { HkCrossfade } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Crossfade, CrossfadePhase
use hikari_components::prelude::*; // CrossfadeProps, rsx!, VNode
```

`Crossfade` は通常の関数 `Crossfade(CrossfadeProps { … })` です。`rsx!` の中では要素の形 `Crossfade { … }` になり、どのプロップも省略できます。Vue の形式のデフォルトのスロットは Rust では必須の `children` フィールドで、ミラーが持つ必要があり Vue にはないフィールドが 1 つあります。`previous` は凍結された退場する世代で、スナップショットは Vue の `<Transition>` が自身の子を保持できるようにはサブツリーを捕らえられないからです。

ディゾルブと、スナップショットがそれをどこまで示せるか

入れ替えは 1 つの項目の同一性（`swapKey`）が別のものに置き換わることですが、それはデフォルトモードの `<Transition>` の中です。**`mode` の指定はありません**。その省略がコンポーネントのすべてです。`out-in` なら世代のあいだに退出の空白が戻り、`in-out` なら完全不透明のコピーが 2 つ積み重なります。項目のラッパーは素の `div.hk-crossfade-item` で `data-crossfade-key` を運び、両側は `--duration-normal` をイーズアウトの曲線で走らせ、退出するコピーはポインターのイベントも落とし、入れ替えのために `inert` / `aria-hidden` と印付けられます。

`appear` はマウント時に存在する項目をディゾルブします。デフォルトはオフです。最初の描画（殻、復元されたビュー）がアニメーションするべきではないからです。`tag` はホストの要素（デフォルトは `div`）を選び、Vue ではそのまま適用されます。ミラーは空文字列を `div` にフォールバックさせるので、壊れた要素名が描画されることは決してありません。

```hikari tsx
import { HkCrossfade } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "16px", width: "360px" };
const view = ref("summary");

export default () => (
  <div style={frame}>
    <button type="button" onClick={() => { view.value = view.value === "summary" ? "details" : "summary"; }}>
      Swap view
    </button>
    <HkCrossfade swapKey={view.value}>
      {view.value === "summary"
        ? <p>Summary: three open tasks.</p>
        : <p>Details: the tasks, their owners and their due dates.</p>}
    </HkCrossfade>
    <HkCrossfade swapKey="settings" disabled>
      <p>A synchronous swap: same DOM, no dissolve.</p>
    </HkCrossfade>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;width:360px",
        button { "data-action": "swap-view", "Swap view" }
        Crossfade {
            swap_key: "summary".to_string(),
            phase: CrossfadePhase::Entering,
            previous_key: Some("details".to_string()),
            previous: Some(rsx! { p { "Details: the tasks, their owners and their due dates." } }),
            children: rsx! { p { "Summary: three open tasks." } },
        }
        Crossfade {
            swap_key: "settings".to_string(),
            disabled: true,
            children: rsx! { p { "A synchronous swap: same DOM, no dissolve." } },
        }
    }
}
```

**スナップショットは静止画で、ディゾルブ自体はそこに含まれません。** 上の Rust のフェンスは入れ替えの一瞬を描きます。世代の両方がセルにあり、凍結されたものが入ってくるものの下にあります。それら 2 つの静止画を不透明度 1 から 0、0 から 1 へ運ぶはずのアニメーションは、スナップショットではなくホストのランタイムが駆動します。スナップショットはマークアップを描画するのであって、トランジションは実行しません。`appear` のマウント時のディゾルブと、下で説明する enter の順序付けにも同じことが当てはまり、Rust の列が固定できるのはある段階で DOM に観察できるものだけです。上のカードでは、最初のクロスフェードの 2 つ目の世代が `enter-from`（不透明度 0）に置かれ、保持されたものが `leave-from` にあり、2 つ目のクロスフェードは `disabled` の経路で、素の項目が 1 つで幽霊はありません。

制御された phase（Rust）と Transition のフック（Vue）

Vue はこのコンポーネントを rAF で制御された `<Transition>` のエンジンから駆動します。`beforeEnter` / `beforeLeave` が報告されるトランジションの窓と入れ替えの停滞のウォッチドッグを準備し、`afterLeave` がそれらを決着させ、退出するコピーはその途中で inert と印付けられます。tairitsu にはトランジションのフックがないので、ミラーはそのライフサイクルを**制御された `phase` プロップ**に変え、時計はホストに任せます。

- `enter` — 入れ替えが始まった直後。両方の世代が `*-from` の状態に置かれています。
- `entering` — 同時のディゾルブが走っています。入ってくるものが `*-enter-to`、保持された退出するものが `*-leave-to` にあります。
- `leaving` — 入れ替えの末尾。退出する世代だけがまだアニメーションしています。
- `idle` — 何も進行していません。トランジションのクラスがまったくありません。

それらの状態に対するミラーのクラスの表は、Vue の Transition が書くのと同じ `hk-crossfade-*` のクラスの集合なので、スタイルシートに 2 つ目の方言は要りません。さらに 2 つのプロップが Vue が自力で取る経路を再現します。`suppressed` はホストのウォッチドッグの判定（Vue の内部の `suppress`）で、`disabled` / `suppressed` はどちらも入ってくる世代を**裸で**（トランジションのクラスなし、幽霊なしで）描画します。まさに Vue の劣化した描画経路です。

**ホストが `previous` を駆動し、それがこのコンポーネント最大の差分です。** Vue の `<Transition>` は古い描画済みのサブツリーを `afterLeave` までマウントしたままにしますが、ミラーはサブツリーをスナップショットできないので、ホストが凍結した世代を `previous` と `previous_key` として渡し、退出が決着したときに両方をクリアします。幽霊は phase が `idle` でなく、かつ 2 つのキーが異なるときにだけ存在します（同じキーへの戻りや、空か不在の previous のキーは何も残しません）。そして不在の `previous` の要素も**空の箱**を描画するので、キーだけを保ったホストでもディゾルブの幾何は生き残ります。

```hikari tsx
import { HkCrossfade } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "360px" };

export default () => (
  <div style={frame}>
    <HkCrossfade swapKey="billing" appear enter-delay={0}>
      <p>Billing address</p>
    </HkCrossfade>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:360px",
        Crossfade {
            swap_key: "billing".to_string(),
            phase: CrossfadePhase::Idle,
            children: rsx! { p { "Billing address" } },
        }
        Crossfade {
            swap_key: "billing".to_string(),
            previous_key: Some("shipping".to_string()),
            previous: Some(rsx! { p { "Shipping address" } }),
            phase: CrossfadePhase::Enter,
            children: rsx! { p { "Billing address" } },
        }
    }
}
```

どちらのカードも同じコンポーネントの 1 状態だけ離れた静止画です。1 つ目は決着した世代で、2 つ目は入れ替えのフレーム前です。Vue 側の `appear` と Rust 側のマウント時の `phase: Idle` は同じ陳述であり、「今ここにある内容はアニメーションで入ってきたものではない」という意味です。ミラーには `appear` がまったくありません。制御されたホストはマウント時のディゾルブを `Idle` ではなく `Enter` から始めることで表現するので、そのプロップは無視されるのではなく表からも欠けています。

enter の順序付けと停滞のウォッチドッグ

`enterDelay`（ms、デフォルト `0`）は、**enter** の側をそのフェードが始まる前に一拍だけ不透明度 0 に保持するので、高さの変わる入れ替えは古い内容を先にフェードアウトさせ、箱の準備ができてから新しい内容をフェードインできます。適用される遅延は実行時のスタイルではありません。ホストの `--hk-crossfade-enter-delay` カスタムプロパティとして流れ、スタイルシートの enter の規則がその省略形の `transition` の後にそれを読みます。プロップ自体はコンポーネント自身の予算（ウォッチドッグと報告されるトランジションの窓）を広げるだけで、最悪の場合の保持を覆います。実際にそれを駆動するのは [TransitionContainer](./transition-container.md) です。

安全の話のもう半分は入れ替えの停滞のウォッチドッグです。予算は `450ms`（`CROSSFADE_WATCHDOG_MS`）に負でない `enterDelay` を加えたもので、ディゾルブの健全な完了より上にあります。エンジンが固まった場合（rAF が凍り、退出する項目が決してアンマウントできない）、スイープは凍結されたクラスを剥がし、古い項目を取り除き、次の `swapKey` が Transition を再準備するまで同期的な描画に切り替えます。

ホストを移植する前に知っておく価値のある 2 つの非対称があります。

- **遅延のプロパティの設定の仕方が違います。** Vue は `--hk-crossfade-enter-delay` を外から**祖先**に設定し、入れ替えのたびに `0ms` に戻さねばなりません。そうしないとスロットの中の入れ替えのクロスフェードが古い拍を丸ごと継承します。ミラーはそのプロパティを**自身のルートに、`enter_delay` から**宣言します。入れ替えのクロスフェードは自身の保持をスコープし、ホストの外側の値だけが継承でそこに届きます。
- **ウォッチドッグはタイマーではなくデータです。** Rust では `crossfade_watchdog_budget_ms`、`crossfade_watchdog_should_remove`（凍結された leave のクラス**かつ**もはやアクティブでない項目のキー）、`crossfade_retains_previous` がそれぞれ予算、スイープの述語、保持の規則であり、それを走らせる時計はホストが所有します。

```hikari tsx
import { HkCrossfade } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "360px" };

export default () => (
  <div style={frame}>
    <HkCrossfade swapKey={1}>
      <p>A one-line answer, taller box arriving next.</p>
    </HkCrossfade>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:360px",
        Crossfade {
            swap_key: "detail".to_string(),
            previous_key: Some("summary".to_string()),
            previous: Some(rsx! { p { "The summary that is on its way out." } }),
            phase: CrossfadePhase::Enter,
            enter_delay: 300.0,
            children: rsx! { p { "A longer detail pane, held at opacity 0 until the box has grown." } },
        }
    }
}
```

`enter_delay: 300.0` はミラー自身のルートに `--hk-crossfade-enter-delay:300ms` を書き、予算を `750ms` に広げます。静止画は**フレーム前**です。入ってくる内容はセルにあり、`-enter-from` で透明に描かれ、保持が尽きるのを待っています。非有限値の切り詰めは意図的なものです。`NaN` や無限大は保持なしとして読まれるので、壊れた数が内容を画面の外に置き去りにすることは決してありません。

<!-- api:start -->
## API

### Vue

**プロップ**

| 名前 | 型 | デフォルト | 必須 |
| --- | --- | --- | --- |
| `swapKey` | <code>[String, Number] as PropType&lt;string &#124; number&gt;</code> | — | ✓ |
| `tag` | `String` | `"div"` | — |
| `appear` | `Boolean` | `false` | — |
| `disabled` | `Boolean` | `false` | — |
| `enterDelay` | `Number` | `0` | — |

### Rust

**プロップ** — `Crossfade`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `swap_key` | `String` | `""` | Identity of the content on stage (Vue: `swapKey`, <code>String &#124; number</code>; the mirror keeps the string form and stamps it as `data-crossfade-key`). |
| `previous_key` | `Option<String>` | `None` | Key of the generation the host is still holding for the dissolve. |
| `previous` | `Option<Element>` | `None` | The frozen outgoing generation (Vue: the leaving vnode it manages). |
| `phase` | `CrossfadePhase` | `CrossfadePhase::Idle` | The controlled swap phase (see the header delta). |
| `enter_delay` | `f64` | `0.0` | Enter-side hold in ms (`--hk-crossfade-enter-delay`). |
| `disabled` | `bool` | `false` | No dissolve at all: the swap applies synchronously (Vue `disabled`). |
| `suppressed` | `bool` | `false` | The host's watchdog verdict (Vue's internal `suppress`): render the active generation bare until the next swap re-arms. |
| `tag` | `String` | `"div".to_string()` | Host element tag (Vue `tag`, default `div`). |
| `class` | `String` | `""` | Extra class appended after `hk-crossfade`. |
| `children` | `Element` | `(empty)` | The incoming generation's content (Vue: the default slot). |

<!-- api:end -->

## アクセシビリティ

- 退出する世代は死んだ内容で、**タブ順とアクセシビリティツリーの両方**から外されます。ディゾルブのあいだは `inert` と `aria-hidden="true"` です。そうしないとスクリーンリーダーが入れ替えのあいだペインの古い複製を歩き、Tab の押下が消えようとしているコピーの中に着地しえます。
- **その代償はフォーカスです。** 退出する項目の中でフォーカスされたコントロールは、`inert` が効いた瞬間にブラウザがブラーします。アンマウントがそうするより `--duration` だけ早いです。ユーザーが作業している領域を入れ替えるホストは、**先に**フォーカスを移してから `swapKey` を変えるべきです。
- **低モーションでもディゾルブは保たれますが短くなります**。`prefers-reduced-motion: reduce` の下ではどちらのトランジションの規則も `--duration-fast`（0.15s）にフォールバックします。フェードは動きを運ばないので、入れ替えは取り除かれずに保たれます。グローバルの `html[data-css-animations="0"]` のスイッチを駆動するホストは、テーマのシートですべてのトランジションを留めます。このコンポーネントはそれ用の変種を加えません。
- ホストの要素はデフォルトで素の `<div>` で、ロールも名前もライブの意味論も運びません。読者がそれを聞くことに頼るなら、「ビューが変わった」と自分で通知してください。コンポーネントの中でフォーカスできるものはありません。Tab の停止点はすべてスロットの内容に属します。
- `disabled` とウォッチドッグの `suppressed` の経路はトランジションのクラスのない裸の項目を描画するので、アニメーションを待つあいだ内容が見えなくなる状態はありません。

## 関連コンポーネント

- [DirectionalSwap](./directional-swap.md) — 同じ 1 セルの幾何に、方向を意識した移動を加えたものです。Vue 専用です。
- [TransitionContainer](./transition-container.md) — このディゾルブを計測された幅と高さのモーフで包んだもので、箱の変わる入れ替え向けです。
- [ListTransition](./list-transition.md) — キー付きのリストの兄弟です。行が入り、出て、隙間を詰めます。
- [PhaseTransition](./phase-transition.md) — より古い、状態ごとのスロットで入れ替えるもので、`out-in` の拍と固定のフェードを伴います。
- [PaneHolder](./pane-holder.md) — ペインが入れ替わるのではなくマウントされたままでなければならないときの代替手段です。
- [Glow](./glow.md) と [Background](./background.md) — Rust 専用の環境エフェクトで、内容の入れ替えの外にある動きです。
