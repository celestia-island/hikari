---
title: リストトランジション
icon: list-restart
component:
  layer: layer2
  group: motion
  order: 170
  vue: HkListTransition
  rust: ListTransition
---

# ListTransition

`HkListTransition` はキー付きのリストの演出です。行がフェードしてスケールしながら入り、削除のときは占めていた空間を畳み、兄弟たちが新しい位置へ滑ります。ライブラリの「リストの項目が変わった」のための基本のコンテナで、行、カード、ウォーターフォールがすべて手組みのトゥイーンではなくこれを経由して追加 / 削除 / 並べ替えを行うので、演出、アニメーションの報告、低モーションでの折りたたみは一度だけ書かれています。

- 描画するキー付きのリストの周りで使います。各行に安定したキーを与え、リストを包めば、追加 / 削除 / 移動がファミリーのモーションをただで得ます。一括で描画され静かに現れるべきリストは `appear` をオフのままにします（それがデフォルトです）。
- [Crossfade](./crossfade.md) のリスト側の兄弟です。あちらは**1 つ**の世代の内容をその場で入れ替え、こちらは**多数**の行を同時にアニメーションし、それらが空けた空間も所有します。
- インスタンスを生かしておかねばならない単一のペインには [PaneHolder](./pane-holder.md) を、箱の変わる 1 回の内容の入れ替えには [TransitionContainer](./transition-container.md) を使ってください。

## インポート

```tsx
import { HkListTransition } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // ListTransition, ListTransitionVariant, ListTransitionPhase, ListTransitionItem
use hikari_components::prelude::*; // ListTransitionProps, rsx!, VNode
```

`ListTransition` は通常の関数 `ListTransition(ListTransitionProps { … })` です。`rsx!` の中ではどのプロップも省略でき、空の `items` と退出する行のないことは、行を描画せず panic もしない正当な空のリストです。Vue の形式は行をキー付きのデフォルトのスロットの子として取り、ミラーは `ListTransitionItem { key, content }` のベクタである `items` と、それにホストがまだ保持している行の `leaving` のベクタとして取ります。

変種、長さ、移動のトラック

入場 / 退出の変種は 5 つで、DOM ではどれも `hk-list-{variant}` と名付けられます。

- `pop`（デフォルト）、`slide`、`fade` — 標準の入場 / 退出のフェードです。退出する行は流れから外され（`position: absolute`）、空間が即座に縮みます。
- `grow` — 1 拍ずつずれるスケールインです。退出はその場で折りたたまれ、兄弟がその後で隙間を詰めます。
- `reveal` — 高さを意識した押し込みです。入ってくる行は自然な高さの 80% から広がり、退出する行は縮み戻るので、コンテナ自身の高さがアニメーションします。
- `surface` — ウィンドウの演出です。行が 97% のスケールから落ち着きながらフェードインしつつ 10px 上がり、退出は沈み戻ります。兄弟は空いた空間へ滑ります。

3 つのカスタムプロパティが時計を運びます。移動（FLIP）のトラックは `--hk-list-duration`（0.3s）を走らせ、入場と退出のトラックはその半分（0.15s）を走らせ、移動と**同時に**始まります。古い行が兄弟が滑るあいだに縮んで消え、何も何かを待ちません。ホストはインスタンスごとに `duration` / `enterDuration` / `leaveDuration`（CSS の時間で、ホストの要素に 3 つのプロパティとして公開されます）で上書きするか、カスタムプロパティは継承するので任意の祖先にプロパティを設定します。

`move` は兄弟の FLIP のパスに参加します。オフのときはホストの要素が代わりに `hk-list-move-disabled` を運びます。Vue 専用です。Rust のミラーはそのクラスを書きます（その `move_enabled` プロップ）が、tairitsu は FLIP のパスなしでパッチするので、どちらにせよそこでは何も滑りません。

```hikari tsx
import { HkListTransition } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "24px", width: "340px" };
const rows = ref([{ key: "a", label: "Draft" }, { key: "b", label: "Review" }]);

const add = () => {
  const n = rows.value.length + 1;
  rows.value = [...rows.value, { key: `row-${n}`, label: `Task ${n}` }];
};

export default () => (
  <div style={frame}>
    <button type="button" onClick={add}>Add row</button>
    <HkListTransition move duration="200ms">
      {rows.value.map((row) => (
        <div key={row.key}>{row.label}</div>
      ))}
    </HkListTransition>
    <HkListTransition variant="reveal">
      {rows.value.slice(0, 2).map((row) => (
        <div key={row.key}>{row.label}</div>
      ))}
    </HkListTransition>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:24px;width:340px",
        button { "data-action": "add-row", "Add row" }
        ListTransition {
            move_enabled: true,
            items: vec![
                ListTransitionItem { key: "a".to_string(), content: rsx! { div { "Draft" } } },
                ListTransitionItem { key: "b".to_string(), content: rsx! { div { "Review" } } },
                ListTransitionItem { key: "c".to_string(), content: rsx! { div { "Task 3" } } },
            ],
            leaving: vec![
                ListTransitionItem { key: "gone".to_string(), content: rsx! { div { "Archived" } } },
            ],
        }
        ListTransition {
            variant: ListTransitionVariant::Reveal,
            items: vec![
                ListTransitionItem { key: "a".to_string(), content: rsx! { div { "Draft" } } },
                ListTransitionItem { key: "b".to_string(), content: rsx! { div { "Review" } } },
            ],
        }
    }
}
```

**スナップショットは静止画で、演出はそこに含まれません。** Rust のカードは 1 つのバッチを描きます。`items` の順で 3 つのアクティブな行と、その末尾に続く保持された幽霊が 1 つです。phase はデフォルトの `Idle` なので、どの行もトランジションのクラスを運ばず、幽霊は単に末尾の余分な行としてあります。決着したバッチの絵です。動かすはずのすべての段階（`-enter-from` に置かれる行、FLIP する兄弟、縮んで消える幽霊）はホストのランタイムが駆動し、スナップショットはマークアップを描画するだけでそのどれも実行しません。

制御されたバッチ（Rust）と TransitionGroup（Vue）

Vue の `TransitionGroup` はバッチを子ごとのフックで走らせます。`beforeEnter` / `afterEnter` / `beforeLeave` / `afterLeave` が 1 つの報告されるトランジションの窓を参照カウントし、`beforeLeave` は退出する行をパッチ前の幾何に固定する場所で、絶対配置の幽霊がユーザーが最後に見た場所にちょうど留まります。tairitsu にはトランジションのフックがないので、ミラーはバッチを**制御された `phase`** に変えます。

- `enter` — バッチが始まった直後。入ってくる行が `*-enter-from`、退出する行が `*-leave-from` にあります。
- `entering` — 実行中。入ってくる行が `*-enter-to`、退出する行が `*-leave-to` にあります。
- `leaving` — 末尾。アクティブな行は決着し、出ていく行だけがまだアニメーションしています。
- `idle` — 何も進行していません。クラスがまったくありません。

`list_transition_row_classes` が完全な表で、`list_transition_name` は `disabled` のときに `hk-list-none` を与え（その場合 phase の対応は変わらず、接頭辞だけが移ります）、`list_transition_ghost_keys` は保持の規則（`items` に戻ったキーは決して幽霊にならず、重複は畳まれ、空のキーが行のキーになることはありません）、`list_transition_uses_absolute_leave` は退出の規則がホストの幾何の固定を必要とする変種の集合、`list_transition_enter_ms` は変種が必要とする予算で、すべての変種が 320 ms の報告の窓に収まる理由です。

静止画でも見える構造の差分が 2 つあります。ミラーは**すべての行を、クラスが `list_transition_row_classes()` の返り値そのものである普通の `div` で包み**、`hk-list-{variant}-enter-active` と `hk-list-{variant}-enter-from` / `hk-list-{variant}-enter-to`、または `hk-list-{variant}-leave-active` と `hk-list-{variant}-leave-from` / `hk-list-{variant}-leave-to` を載せ（`disabled` のときは `hk-list-none` の接頭辞になります）、パッチのキーと `data-list-key` を運びます。tairitsu は呼び出し元が渡した要素にクラスを注入できないからです。余分な箱に敏感なレイアウトのホストは `[data-list-key]` で行を指すか、行の内容に自分でスタイルを当ててください。落ち着いた（`Idle`）行はクラスを一切持たず、固定の包装クラスも 2 つ目はありません。`.hk-list-item` という箱は退役した markdown スタイルシートが描いていたもので、いまこのツリーにはそれを出す行も、描く規則も残っていません。またミラーには 6 つではなく 5 つの変種しかありません。Vue の `surface` の変種（ウィンドウの演出）には対応物がないので、`ListTransitionVariant` が提供するのは `pop` / `slide` / `fade` / `grow` / `reveal` で、surface の動きが欲しい Rust のホストは自分で組むか Vue のコンポーネントを使う必要があります。

行の長さは Rust ではプロップではなくスタイルシートのカスタムプロパティなので、報告の予算は Vue のインスタンスごとの拡張ではなく定数の `LIST_TRANSITION_REPORT_MS`（320 ms）です。

```hikari tsx
import { HkListTransition } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "340px" };
const rows = ref([
  { key: "one", label: "One" },
  { key: "two", label: "Two" },
  { key: "three", label: "Three" },
]);

export default () => (
  <div style={frame}>
    <button type="button" onClick={() => { rows.value = rows.value.slice(1); }}>Remove first</button>
    <HkListTransition variant="grow" move appear>
      {rows.value.map((row) => (
        <div key={row.key}>{row.label}</div>
      ))}
    </HkListTransition>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:340px",
        button { "data-action": "remove-first", "Remove first" }
        ListTransition {
            variant: ListTransitionVariant::Slide,
            phase: ListTransitionPhase::Entering,
            move_enabled: true,
            items: vec![
                ListTransitionItem { key: "two".to_string(), content: rsx! { div { "Two" } } },
                ListTransitionItem { key: "three".to_string(), content: rsx! { div { "Three" } } },
            ],
            leaving: vec![
                ListTransitionItem { key: "one".to_string(), content: rsx! { div { "One" } } },
            ],
        }
    }
}
```

そのフェンスは興味深い静止を示します。`phase: Entering` は生き残る 2 つの行に `hk-list-slide-enter-to` を、保持された `one` に `hk-list-slide-leave-to` を置き、それがバッチの後ろを付いていきます。幽霊が退出の途中で、生き残りはすでに着地しているフレームです。`appear` は Vue 専用です。制御されたホストはマウント時の入場を `Enter` から始めることで表現し、ミラーには単にそのプロップがありません。

低モーションと、ホストが負う幾何

スタイルシートは `prefers-reduced-motion: reduce` の下と、ホストの `html[data-css-animations="0"]` のスイッチの下でモーションを無効にします。リストはまさに折りたたみやフィルターが一度に 10 行を消しうる場所で、控えるよう求めた読者にとってその折りたたみがスライドショーになってはならないからです。オプトアウトは（インラインの期間ではなく）スタイルシートに書かれているので、メディアクエリはどちらの形式にも届きます。

Rust のホストがミラーに対して負うのは固定だけです。退出の規則が行を流れから外す変種（`pop` / `slide` / `fade` / `grow`）では、幽霊はホストのパディングの箱に対して位置を決められ、フィットに縮むホストは幽霊が流れを離れた瞬間に原点を合わせ直します。Vue は `beforeLeave` で行をパッチ前の幾何に固定し、同じパッチの段階で補正します。ミラーはその計測をホストに任せます。`list_transition_uses_absolute_leave` がそれを必要とする変種のクラスを名指しし、ホストが保持された行の寸法と位置を自分で決めます。

アニメーションの報告はどちらの形式でもバッチをまたいで参照カウントされます。N 行のバッチは共有のトラックに N の主張を立て、トラックは最後の行が決着するまで有効なままです。CSS の仕事より長生きしなければならない JS の演出（行が消えた後のシートの再配置など）が途中で切られないようにするためです。

<!-- api:start -->
## API

### Vue

**プロップ**

| 名前 | 型 | デフォルト | 必須 |
| --- | --- | --- | --- |
| `tag` | `String` | `"div"` | — |
| `variant` | `String as PropType<ListAnimVariant>` | `"pop"` | — |
| `move` | `Boolean` | `false` | — |
| `appear` | `Boolean` | `false` | — |
| `disabled` | `Boolean` | `false` | — |
| `duration` | `String` | `undefined` | — |
| `enterDuration` | `String` | `undefined` | — |
| `leaveDuration` | `String` | `undefined` | — |

### Rust

**プロップ** — `ListTransition`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `tag` | `String` | `"div".to_string()` | Host element tag (Vue `tag`, default `div`). |
| `variant` | `ListTransitionVariant` | `ListTransitionVariant::Pop` | Enter/leave choreography variant (Vue `variant`). |
| `move_enabled` | `bool` | `false` | FLIP the siblings into their new places (Vue `move`; renamed because `move` is a Rust keyword — same treatment as `Button`'s `type`). |
| `disabled` | `bool` | `false` | No choreography at all: rows render under `hk-list-none` (Vue `disabled`). |
| `phase` | `ListTransitionPhase` | `ListTransitionPhase::Idle` | The controlled batch phase (see the header delta). |
| `items` | `Vec<ListTransitionItem>` | `[]` | The active, keyed rows in render order (Vue: the keyed children). |
| `leaving` | `Vec<ListTransitionItem>` | `[]` | The outgoing rows the host still holds for the leave (Vue: the children TransitionGroup cannot unmount yet). |
| `class` | `String` | `""` | Extra class appended to the group host. |

<!-- api:end -->

## アクセシビリティ

- Vue では消える行は死んだ内容です。退出する行は流れから外されて固定される前に `inert` にされるので、クリックを受けず、さらに重要なことに Tab のフォーカスも受けません。`pointer-events: none` だけではそれはできません。退出の途中で着地した Tab が運命づけられたコントロールにフォーカスし、それがアンマウントされたときにフォーカスを `body` に落としてしまいます。ミラーはホストのために行を inert にできません（その行は素の箱です）。幽霊を周りに保つホストは同じことをすべきです。
- 行ではなくバッチを通知してください。`TransitionGroup` はライブリージョンもリストのロールも加えず、ミラーも同様です。ユーザーの操作なしに行が現れたり消えたりする場合（フィルター、更新）、件数はホスト自身のステータス行に入れるべきです。
- キーは身元であって、ラベルではありません。行の `data-list-key` がモーションの従う対象です。別の内容にキーを再利用すると、移動した行が編集のように見え、同じ行のキーを変えると削除と挿入のように見えます。
- 低モーションでは行はただ現れて消えます（スタイルシート自身の折りたたみで、上書きするインラインの期間はありません）。トランジションの途中で置き去りにされる内容は決してありません。
- ホストの要素はロールのない素のコンテナです。リストの意味論（`ul` / `li`、または ARIA のリスト）はホストが提供するもので、このコンポーネントは付けも外しもしません。ドキュメントの意味でリストであるときは `tag="ul"` とキー付きの `<li>` の行を渡してください。

## 関連コンポーネント

- [Crossfade](./crossfade.md) — その場で入れ替わる 1 世代の内容で、このコンポーネントの多数行の兄弟です。
- [TransitionContainer](./transition-container.md) — 箱がモーフする 1 回の内容の入れ替えで、「リスト」が実際には単一のパネルであるとき向けです。
- [DirectionalSwap](./directional-swap.md) — 方向を意識したペインの入れ替えです。このページの残りの Vue 側の差分と同様、Vue 専用です。
- [PaneHolder](./pane-holder.md) — 行を組み直してはならないときの、マウントしたままにする代替手段です。
