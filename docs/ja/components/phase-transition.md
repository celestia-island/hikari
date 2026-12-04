---
title: PhaseTransition フェーズトランジション
icon: iteration-ccw
component:
  layer: layer2
  group: motion
  order: 180
  vue: HkPhaseTransition
  rust: PhaseTransition
---

# PhaseTransition

`HkPhaseTransition` は状態機械の入れ替えです。`type` を持つ `state` オブジェクトを与えると、その型の名前のスロットを `mode="out-in"` のトランジションの中で描画し、型と状態の残りのフィールドでキー付けします。「この面には名前の付いたフェーズがあり、各フェーズが独自のマークアップを持つ」ための小さな、より古いプリミティブです。読み込み中、空、エラー、完了などです。

- フェーズがすでに閉じたスロットの集合で、各フェーズのマークアップが独立に書かれているときに使います。変化はスライドを伴う短いフェードです（`out-in`: 新しいフェーズが来る前に古いフェーズが退出します）。一度に 1 つのフェーズです。
- [Crossfade](./crossfade.md) と同じ道具では**ありません**。あちらは両方の世代を 1 つのセルに保ち、純粋な不透明度でディゾルブします。こちらはスロットをキー付けし、2 つのあいだに退出の拍を伴うフェードと `translateY` を走らせます。何もクリップする必要がなく、空白の拍を望まないなら、Crossfade が現代的な選択です。
- 独自の寸法の演出はありません。箱はフェーズ自身の内容に従います。箱がモーフしなければならない入れ替えは [TransitionContainer](./transition-container.md) です。

## インポート

```tsx
import { HkPhaseTransition, type PhaseState } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // PhaseTransition, phase_transition_key
use hikari_components::prelude::*; // PhaseTransitionProps, rsx!, VNode
```

`PhaseTransition` は通常の関数 `PhaseTransition(PhaseTransitionProps { … })` です。`rsx!` の中ではどのプロップも省略でき、フェーズの名前とダイジェストのデフォルトは空文字列で、`content` も同様なので、ラッパーを何も包まずに描画します。`phase_transition_key` はトランジションのキーを組み立てる公開のヘルパーで、ホストはコンポーネントの外で同じキーの導出を固定できます。

フェーズ、スロット、キー

`state` は `{ type, ... }` です。コンポーネントは `state.type` の名前のスロットを引き、状態全体を引数にそれを描画します。スロットが存在しなければ `null` を描画し、ラッパーもエラーもありません。描画された内容は `div.hk-phase-content` で包まれ、ラッパーのキーは `state.type` に他のフィールドの JSON のダイジェストを加えたものなので、フェーズの変化がノードのキーを変え、同じフェーズの中の無関係なフィールドの変化もキーを変えます。

ツリーが `<Transition name="hk-phase" mode="out-in" appear>` なので、最初のフェーズはマウント時にフェードインし（ここでは `appear` は無条件です）、変化は入ってくるフェーズの enter の前に出ていくフェーズの leave を走らせ、スタイルシートの曲線は意図的に非対称です。両方向とも速く（0.15s）、`hk-phase-enter-from` は `translateY(8px)`、`hk-phase-leave-to` は `translateY(-8px)` です。

```hikari tsx
import { HkPhaseTransition } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "12px", width: "380px" };
const buttons: CSSProperties = { display: "flex", gap: "8px" };
const phase = ref("loading");

export default () => (
  <div style={frame}>
    <div style={buttons}>
      <button type="button" onClick={() => { phase.value = "loading"; }}>Loading</button>
      <button type="button" onClick={() => { phase.value = "ready"; }}>Ready</button>
      <button type="button" onClick={() => { phase.value = "empty"; }}>Empty</button>
    </div>
    <HkPhaseTransition state={{ type: phase.value, id: "inbox" }}>
      {{
        loading: () => <p>Loading the inbox…</p>,
        ready: () => <p>Twelve messages, two unread.</p>,
        empty: () => <p>Nothing here yet.</p>,
      }}
    </HkPhaseTransition>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;width:380px",
        button { "data-phase": "loading", "Loading" }
        button { "data-phase": "ready", "Ready" }
        PhaseTransition {
            phase: "ready".to_string(),
            detail: "id:inbox".to_string(),
            content: rsx! { p { "Twelve messages, two unread." } },
        }
    }
}
```

**スナップショットは静止画で、フェードもスライドもそこに含まれません。** Rust のカードは入ってくるフェーズを 2 つの拍のあいだの見え方で描きます。`hk-phase-content` のラッパーが存在し、`key` を保持し、フェーズ自身の内容を運んでいます。`hk-phase-*` のクラスとそのあいだの `translateY` はトランジションを実行しているランタイムのもので、スナップショットはそれをしません。ボタンの行がスナップショットで不活性な装飾なのも同じ理由です。スナップショットはクリックを実行しません。

Rust のミラーが運ぶものと運ばないもの

ミラーは**適応**であり、そのファイルのヘッダーもそう述べています。3 つのことが作り上異なります。

- **名前付きのスロットはありません。** tairitsu の rsx にはスロットのレジストリがないので、呼び出し元はアクティブなフェーズの内容を `content`（要素）として渡し、複数のスロットの 1 つとしてではありません。フェーズ自身の名前は依然として `phase` プロップを得ます。キーの一部だからです。
- **キーのダイジェストは呼び出し元のものです。** Vue は内部で `type + JSON.stringify(entries)` を計算します。ミラーには実行時の JSON のリフレクションがないので、ホストが `detail`（`type` 以外の同じフィールドの独自のダイジェスト）を渡し、ミラーは `phase + ":" + detail` でキー付けし、`detail` が空なら `phase` だけでキー付けします。それが `phase_transition_key` のすることであり、DOM が同一でも 2 つの形式のキーが**バイト単位では同一にならない**理由です。
- **トランジションのドライバーはありません。** `tairitsu` には `<Transition>` の仕組みがないので、スタイルシートの `.hk-phase-enter-active` / `-leave-active` のクラスは Rust では自動のドライバーを持ちません。キーが変わるとラッパーは単に**再マウント**し、フェードが欲しいホストは自分でそれらのクラスを適用する必要があります。CSS はどちらの形式でもコンパイルされて出荷されるので、挙動が違ってもスタイルシートは一致します。

このコンポーネントはどちらの形式でも内容をブロックしません。フェーズは作り上排他的なので、積み重なりも死んだコピーもありません。この古いプリミティブがディゾルブのファミリーより*単純*な唯一の点で、その代償は退出の拍です。

```hikari tsx
import { HkPhaseTransition } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "380px" };
const failures = ref(0);

export default () => (
  <div style={frame}>
    <button type="button" onClick={() => { failures.value += 1; }}>Fail once more</button>
    <HkPhaseTransition state={{ type: failures.value === 0 ? "ready" : "error", attempt: failures.value }}>
      {{
        ready: () => <p>Synced.</p>,
        error: () => <p>Could not reach the server. Attempt {failures.value}.</p>,
      }}
    </HkPhaseTransition>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:380px",
        PhaseTransition {
            phase: "error".to_string(),
            detail: "attempt:2".to_string(),
            content: rsx! { p { "Could not reach the server. Attempt 2." } },
        }
        PhaseTransition {
            phase: "error".to_string(),
            detail: "attempt:3".to_string(),
            content: rsx! { p { "Could not reach the server. Attempt 3." } },
        }
    }
}
```

上の 2 つのカードがキーのダイジェストの要点です。同じ `type`、違う他のフィールド、したがって**2 つの異なるキー**と 2 つの別々の入れ替えで、1 つのフェーズが黙って編集されるのではありません。Vue の例は同じことを反対側から示します。`attempt` のフィールドが状態の一部なので、失敗のたびにエラーのフェーズに入り直し、そのフェードを再生します。静止画では 2 つの Rust のカードは見分けが付きません。違いはピクセルではなく `div.hk-phase-content` の中のキーが運びます。

低モーションとスタイルシート

スタイルシートは `prefers-reduced-motion: reduce` の下でも不透明度のクロスフェードを保ち、両側の `translateY` のスライドを落とし、両方のトラックを `--duration-fast` に短くします。ホストのグローバルの `html[data-css-animations="0"]` のスイッチはホスト自身のテーマのシートが扱い、他のすべてのトランジションと同じようにこれらを留めます。メディアのブロックはスイッチを配線しなかったホストのためにあります。Rust の形式ではホストがクラスを適用しない限りこれらは走らないので、低モーションの Rust のホストはただ動きなしで再マウントします。

<!-- api:start -->
## API

### Vue

**プロップ**

| 名前 | 型 | デフォルト | 必須 |
| --- | --- | --- | --- |
| `state` | `Object as PropType<PhaseState>` | — | ✓ |

### Rust

**プロップ** — `PhaseTransition`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `phase` | `String` | `""` | Vue `state.type` — also the key prefix. |
| `detail` | `String` | `""` | Digest of the state's remaining fields (Vue: JSON of the `k:v` pairs that are not `type`). |
| `content` | `Element` | `(empty)` | The active phase's rendered content (Vue: the slot named `phase`). |

<!-- api:end -->

## アクセシビリティ

- フェーズは排他的で、入れ替えは `out-in` なので、2 つのフェーズが同時にツリーにあって到達可能になることはありません。読むべき古いコピーも、幽霊の中のフォーカストラップもありません。代償は leave と enter のあいだの拍で、そのあいだ領域は一時的に空になります。
- 何も通知されません。`div.hk-phase-content` はロールもライブリージョンの挙動も持たないので、`loading` から `error` へのフェーズの変化は、エラーのフェーズ自身のマークアップがメッセージを運びホストがその隣にライブリージョンを置かない限り、スクリーンリーダーには見えません。
- フォーカスは管理されません。出ていくフェーズの中でフォーカスされたコントロールはそれとともにアンマウントされ、フォーカスは `body` に落ちます。読者が古いフェーズの中で作業していたなら、先に入ってくるフェーズへフォーカスを移してください。
- **スロットがないと何も描画されません。** ラッパーもフォールバックもありません。Vue ではそれは静かな空の領域なので、状態機械が生み出しうるすべての `type` にスロットを保つか、未知のフェーズが意図的な空白であることを確かめてください。Rust には欠けうるスロットはありません。`content` はホストが渡したもので、省かれたものも同じ空白です。
- 低モーションでは入れ替えは平行移動のない短いフェードになり、内容は依然として状態を変え、再マウントだけの Rust の形式は即座に変わります。

## 関連コンポーネント

- [Crossfade](./crossfade.md) — 退出の拍のない、同じ位置の純粋な不透明度のディゾルブです。このコンポーネントのほとんどの用途の現代的な置き換えです。
- [TransitionContainer](./transition-container.md) — 箱が計測されてモーフする内容の入れ替えです。
- [ListTransition](./list-transition.md) — キー付きの行で、「フェーズ」が実際には構成員の変わるリストであるとき向けです。
- [PaneHolder](./pane-holder.md) — フェーズが入れ替えられるのではなくマウントされたままでなければならないとき用です。
