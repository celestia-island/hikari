---
title: 星系
icon: orbit
component:
  layer: layer3
  group: canvas-visualization
  order: 662
  parent: board-3d
  vue: HkStarSystem
  rust: StarSystem
---

# StarSystem

`HkStarSystem` はすぐ使える 3D のビジネスシーンです。ハブはシステムの恒星として原点と黄金角のリングに座り、ノードは惑星としてその周りを周回し、各天体は名前、状態、詳細を持つラベルチップを運びます。[Board3D](./board-3d.md) を描画するだけなので board-3d の複合に属します。ルート、キャンバスのスロット、ラベルのレイヤー、オーバーレイはすべてボードのものです。

ホストは名簿と選択を所有し、コンポーネントは決定論的な**レイアウト**（惑星がどの恒星に属するか、その軌道半径、周期、自転）を所有します。この分割が要点です。レイアウトはトポロジーを決して推測せず、ID の安定したハッシュから位置を導出するので、同じ名簿は常に同じシーンを描きます。

### 使うべきとき

- ページがフリート、クラスター、その他どんなハブ&スポークのトポロジーであれ、グラフよりもシステムとして読めるものを表示するときに使います。
- ページ自身のオブジェクトを伴うボードだけなら [Board3D](./board-3d.md) で、それがドッキングする隅のミニマップは [Minimap3D](./minimap-3d.md) です。
- 2D のトポロジーは [Board](./board.md) です。このコンポーネントはグラフのエディターではなくシーンです。

## インポート

```tsx
import { HkStarSystem, type HkStarSystemBodyInput } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // StarSystem, StarSystemBodyInput, StarSystemRole
use hikari_components::prelude::*; // StarSystemProps, rsx!, VNode, Element, EventHandler
```

`bodies` はどちらの側でも必須で、レイアウトが必要とする唯一の入力です。Vue 側では各天体は `{ id, label, role, status, online, endpointCount?, detail? }` で、`role` は `"star"` か `"planet"` のどちらかです。Rust 側では `role: StarSystemRole` と同じフィールドを持つ `StarSystemBodyInput` で、`endpoint_count: u32` と `detail: String` が位置引数です。id 以外のすべてのフィールドはレイアウトがチップにコピーするデータであり、レイアウトが解釈するものではありません。例外は `role`（恒星か惑星かを決めます）と `endpoint_count`（衛星の系を描きます）です。

`minimap_slot` は Rust のミラーでは必須で、ホストの [Minimap3D](./minimap-3d.md) をマウントします。`children` はオーバーレイのレイヤーです。

## レイアウトの文法

1 つのハブはシステムの恒星として原点に座ります。複数のハブは黄金角のリングを取り、間隔は 2 つの恒星が重ならないだけ広くなります。惑星は自身の ID の安定したハッシュで恒星に割り当てられ、それはレイアウトのためだけでトポロジーではありません。軌道半径はその恒星の一群の中での順序から来るので、1 つの系の中で半径が衝突することはありません。周期はケプラー風（`T ∝ r^1.5`）で、自転は階層とともにスケールするので、外側の惑星は内側のものより目に見えて長くかかります。

ハッシュは Vue のソースからバイト単位で移植されており、最後の乗算が JavaScript の倍精度の乗算で、その丸められた積が下位ビットを決めるという細部も含みます。これが重要なのは、「よりきれいな」整数のハッシュだと惑星が Vue のシーンとは別の恒星に割り当てられ、2 つのプレビューが同じ名簿について食い違うからです。

衛星は天体ごとに上限があります。60 のステーションを持つハブがシーンを小石で埋めてはいけないからです。ラベルチップは依然として本当の数を報告します。

```hikari tsx
import { HkStarSystem, type HkStarSystemBodyInput } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stage: CSSProperties = { width: "480px", height: "280px", position: "relative" };
const bodies: HkStarSystemBodyInput[] = [
  { id: "hub-a", label: "Hub A", role: "star", status: "Online", online: true, endpointCount: 3, detail: "10 nodes" },
  { id: "node-1", label: "Node 1", role: "planet", status: "Online", online: true, endpointCount: 0, detail: "" },
  { id: "node-2", label: "Node 2", role: "planet", status: "Degraded", online: true, endpointCount: 2, detail: "1 alert" },
];

export default () => (
  <div style={stage}>
    <HkStarSystem bodies={bodies} />
  </div>
);
```

```hikari rust
let bodies = vec![
    StarSystemBodyInput { id: "hub-a".to_string(), label: "Hub A".to_string(), role: StarSystemRole::Star, status: "Online".to_string(), online: true, endpoint_count: 3, detail: "10 nodes".to_string() },
    StarSystemBodyInput { id: "node-1".to_string(), label: "Node 1".to_string(), role: StarSystemRole::Planet, status: "Online".to_string(), online: true, endpoint_count: 0, detail: String::new() },
];
rsx! {
    div { style: "width:480px;height:280px",
        StarSystem {
            bodies: bodies,
            width: 480.0,
            height: 280.0,
            minimap_slot: rsx! { span { "" } },
        }
    }
}
```

## ラベル、選択、カメラ

各天体のチップは `label · status · detail` を中黒で繋いで表示し、空の部分は飛ばします。名簿のコアのチップはデフォルトで「Core」と述べます。チップはボードの CSS2D のラベルの DOM の対応物なので、ページのアクセシビリティツリーにテキストとして座り、クリックして選択できます。選択すると `update:selectedId` を emit し、すでに選択されている天体への明示的なクリックもカメラを再び中央に寄せます。冪等なのは**選択の解除**だけです。天体が名簿から去った選択はクリアされ、`null` として emit されます。

カメラはボードのもので、このコンポーネントが固定します。`fov` 45、距離の窓 3 … 420、透明な背景、初期の視点は `[22, -19, 34]` です。選択が明示的であるときにシーンは飛行しますが、**再マウントはカーソルを飛行なしで復元します**。シーン → リスト → シーンの往復がカメラを乗っ取ってはならないからです。Vue はさらに `focusBody(id)` と `frameFleet(ms)` を公開し、それらの飛行を直接駆動したいホストに応えます。

`[D]` 2 つの側はシーンを異なる形で運びます。Vue はボードのエンジンの上に `holographicFleetScene`（多面体、コロナ、衛星、軌道のリング、ライト）を構築し、すべての GPU リソースを自分で破棄します。Rust のミラーはミラーされたボードのサーフェスを組み立て、フリートが使うカメラと投影されたチップをそれに渡します。ホストが天体を描くのに必要なものはすべてエクスポートされます（`star_system_build_spec`、`star_system_body_position_at`、`star_system_satellite_orbit`、`star_system_fleet_enclosure`、`star_system_focus_flight_pose`、`star_system_apply_follow`）。

```hikari tsx
import { HkStarSystem, type HkStarSystemBodyInput } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const stage: CSSProperties = { width: "480px", height: "280px", position: "relative" };
const selected = ref<string | null>("node-1");
const bodies: HkStarSystemBodyInput[] = [
  { id: "hub-a", label: "Hub A", role: "star", status: "Online", online: true, endpointCount: 3 },
  { id: "node-1", label: "Node 1", role: "planet", status: "Online", online: true },
];

export default () => (
  <div style={stage}>
    <HkStarSystem
      bodies={bodies}
      selectedId={selected.value}
      onUpdate:selectedId={(id: string | null) => { selected.value = id; }}
    />
  </div>
);
```

```hikari rust
let bodies = vec![
    StarSystemBodyInput { id: "hub-a".to_string(), label: "Hub A".to_string(), role: StarSystemRole::Star, status: "Online".to_string(), online: true, endpoint_count: 3, detail: String::new() },
    StarSystemBodyInput { id: "node-1".to_string(), label: "Node 1".to_string(), role: StarSystemRole::Planet, status: "Online".to_string(), online: true, endpoint_count: 0, detail: String::new() },
];
rsx! {
    div { style: "width:480px;height:280px",
        StarSystem {
            bodies: bodies,
            selected_id: Some("node-1".to_string()),
            width: 480.0,
            height: 280.0,
            minimap_slot: rsx! { span { "" } },
        }
    }
}
```

## 時計、チップの整形器、ホストのもの

Vue のシーンはボードのアニメーションループで走り、すべての天体を `elapsed` のポーズに置きます。フレームはレンダラーから来るので、ホストの唯一の仕事は名簿です。`makeLabel` と `makeCoreLabel` は、ホストが独自のチップの要素（ローカライズされ、強化され、独自のクリックの挙動を持つ）を鋳造できるようにします。デフォルトは連結されたテキストを持つ `div.hk-star-system-chip` を構築します。

`[D]` Rust のミラーはその 3 つすべてを置き換えます。`t` は**制御されたプロップ**（シーン開始からの秒）なので、投影、アンカー、フレーミングは `(bodies, t)` の純粋な関数です。そして `label_formatter` は天体 → 文字列のコールバックです。WASI のレンダラーは DOM のノードを鋳造できないからです。チップの外装（`.hk-star-system-chip[.is-core]`）はどちらの側でもスタイルシートのもので同一です。

`[D]` 消えた選択のウォッチャーは Rust 側では純粋な述語（`star_system_selected_still_exists`）になるので、ホスト自身のリデューサーがウォッチャーなしにそれを適用します。`[D]` Rust の `bodies` のリストはレンダーごとに再レイアウトされます（決定論的なレイアウトがそれを安価にします）。一方 Vue は名簿の参照が変わったときだけシーンを再構築します。

```hikari tsx
import { HkStarSystem, type HkStarSystemBodyInput } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stage: CSSProperties = { width: "480px", height: "280px", position: "relative" };
const bodies: HkStarSystemBodyInput[] = [
  { id: "hub-a", label: "Hub A", role: "star", status: "Online", online: true, endpointCount: 2 },
];

export default () => (
  <div style={stage}>
    <HkStarSystem bodies={bodies} selectedId={null} onUpdate:selectedId={() => {}} />
  </div>
);
```

```hikari rust
let bodies = vec![
    StarSystemBodyInput { id: "hub-a".to_string(), label: "Hub A".to_string(), role: StarSystemRole::Star, status: "Online".to_string(), online: true, endpoint_count: 2, detail: String::new() },
];
rsx! {
    div { style: "width:480px;height:280px",
        StarSystem {
            bodies: bodies,
            t: 12.0,
            core_label: "Registry core".to_string(),
            width: 480.0,
            height: 280.0,
            minimap_slot: rsx! { span { "" } },
        }
    }
}
```

<!-- api:start -->
## API

### Vue

**プロップ**

| 名前 | 型 | デフォルト | 必須 |
| --- | --- | --- | --- |
| `bodies` | `Array as PropType<readonly StarSystemBodyInput[]>` | — | ✓ |
| `selectedId` | <code>String as PropType&lt;string &#124; null&gt;</code> | `null` | — |
| `makeLabel` | `Function as PropType<(body: FleetBodySpec) => HTMLElement>` | `undefined` | — |
| `makeCoreLabel` | `Function as PropType<() => HTMLElement>` | `undefined` | — |

**イベント**

| イベント | ペイロード |
| --- | --- |
| `update:selectedId` | <code>string &#124; null</code> |

### Rust

**プロップ** — `StarSystem`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `bodies` | `Vec<StarSystemBodyInput>` | `[]` | The host's roster — every field is caller-owned data. |
| `selected_id` | `Option<String>` | `None` | Controlled selection. |
| `t` | `f64` | `0.0` | Seconds since scene start (Vue: the board's `elapsed`). |
| `core_label` | `String` | `STAR_SYSTEM_CORE_LABEL.to_string()` | The registry core chip's text (Vue's `defaultCoreLabel` writes "Core"). |
| `label_formatter` | `Option<Callback<StarSystemBody, String>>` | `None` | The mirror of `makeLabel`: a body → the chip's TEXT (Vue returns an element). |
| `camera_position` | `[f64; 3]` | `STAR_SYSTEM_INITIAL_POSITION` | The controlled camera eye (Vue passes `initialPosition={[22, -19, 34]}`). |
| `camera_target` | `[f64; 3]` | `STAR_SYSTEM_INITIAL_TARGET` | The controlled orbit pivot. |
| `width` | `f64` | `0.0` | Canvas WIDTH in CSS px (Vue measures the board; the mirror cannot). |
| `height` | `f64` | `0.0` | Canvas HEIGHT in CSS px (see `width`). |
| `canvas_id` | `Option<String>` | `None` | The canvas element's DOM id (the host canvas slot). |
| `ready` | `bool` | `false` | The host has attached its renderer (gates the board's minimap dock). |
| `minimap` | `bool` | `true` | Dock the host's minimap (Vue mounts `HkMinimap3D`; only docked when a slot is actually supplied). |
| `instance_key` | `String` | `""` | The gesture registry key passed through to the board. |
| `children` | `Element` | `(empty)` | Page chrome laid over the sky (Vue: `slots.default`). |
| `minimap_slot` | `Element` | `(empty)` | The host's minimap. |
| `fallback` | `Option<Element>` | `None` | The board's no-WebGL fallback (Vue: `slots.fallback`). |
| `on_select` | `Option<EventHandler<Option<String>>>` | `None` | A body (or the core) asked to be selected; `None` clears the selection (Vue: `update:selectedId`). |

<!-- api:end -->

## アクセシビリティ

- シーンはボードのアクセシビリティを継承します。ルートには**ロールも名前も tabindex も**なく、カメラのインタラクションはすべてポインタ専用です。スクリーンリーダーが到達する内容はチップだけです。
- チップは本物の DOM のテキスト（`label · status · detail`）なので、天体自体は 3D のメッシュであっても、読者は各天体の同一性と状態を聞きます。Vue の `makeLabel` はホストがそこにより強い形（見出し、ボタン）を置けるようにし、Rust の `label_formatter` はテキストだけを返すので、そのチップは独自のロールを運べません。
- チップはクリックで選択できるので、キーボードの経路を持たないポインタのアフォーダンスです。キーボードから選択することを求めるホストは、オーバーレイのスロットに独自の名簿を描画し、そこから `selectedId` を駆動すべきです。
- 選択の変更や天体のオフライン化を通知するライブリージョンはありません。`online` は描画を変えるだけです。状態の遷移を報告するホストは、オーバーレイの中の自前の外装で行うべきです。
- ボードがドッキングするミニマップは、すべてのボタンに独自の名前を運びます。[Minimap3D](./minimap-3d.md) を参照してください。
- `failed` ではボードはホストが供給するフォールバックのスロットに入れ替わります。何もその入れ替えを通知しないので、そのスロットを空の要素ではなく本物のメッセージにしてください。

## 関連コンポーネント

- [Board3D](./board-3d.md) — このシーンが描画される 3D のサーフェスで、カメラ、ラベルのレイヤー、ピッキングの契約を記述するページです。
