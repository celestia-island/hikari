---
title: タブ
icon: panel-top
component:
  layer: layer2
  group: menus-tabs
  order: 10
  vue: HkTabs
  rust: SegmentedTabs
---

# Tabs

`HkTabs` はライブラリ唯一のピル型の帯で、2 つのモードで働きます。`variant="pill"`（デフォルト）はタブの帯です。`tablist` / `tab` / `aria-selected` の意味論、帯の下の任意のパネル、スライドするインジケーター、単一選択の帯での完全な矢印キーの移動を備えます。`variant="segmented"` は同じ飾りを排他的なオプションのピッカーとして使うもので、`radiogroup` / `radio` / `aria-checked` の意味論、パネルなし、そして帯が行を満たせるようにする `block` の追加を持ちます。

- オプションが 1 つの内容領域の同輩で、画面に出る領域がちょうど 1 つであるときは `pill` を、選択がフォームの値（フィルター、単位、密度）でその下に何も現れないときは `segmented` を使ってください。
- Rust の形式 `SegmentedTabs` は**セグメント化された変種だけ**をミラーします。ピル型の帯の 2 つ目の実装ではなく、描画の部分集合です。その違いが下の第 2 節の主題です。
- 非推奨の Rust の `Tabs` はこのページと同じ名前を共有しますが、まったく別のコンポーネントです。[Tabs (Rust)](./tabs-rust.md) を参照してください。狭い画面で 1 行に畳まれる帯は [AdaptiveTabs](./adaptive-tabs.md) です。

## インポート

```tsx
import { HkTabs, type TabItem, type TabsEndAction, type TabsTriggerAction } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // SegmentedTabs, SegmentedTabOption
use hikari_components::prelude::*; // SegmentedTabsProps, rsx!, VNode
```

Rust の形式は通常の関数 `SegmentedTabs(SegmentedTabsProps { … })` です。Vue の `tabs` 配列はここでは `items`（`key` / `label` / `attrs` / `disabled` を持つ `Vec<SegmentedTabOption>`）で、`modelValue` は `active_key` です。`rsx!` の中ではどのプロップも省略できます。`active_key` のデフォルトは `""`（どのオプションにも一致しません）で、`aria_label` / `class` は空文字列です。

オプション、選択、2 つのモード

オプションは `{ key, label }` に任意の飾りを加えたものです。`icon`（ラベルの前の vnode）、`badge`（下で説明する件数の印）、`disabled`、`span`（block の帯のみ）、`actions`（オプションに付く、ホバーで現れるボタン）、`contextMenu`（右クリック / 長押しの束縛）です。

キーは一意でなければならず、`$indicator` や `$merged` にはできません。`HkTabs` は重複したキーの最初の出現を保ち、残りを捨てます。これにより、インデックスから導かれる機能（インジケーター、キーボードの走査、マージされた連続区間）が 1 つのオプションのリストと整合し続けます。

選択は `modelValue` で制御されます。押すと押されたキーを持つ `update:modelValue` が emit され、コンポーネントが自分で選択を変えることはないので、ホストが値を書き戻します。すでにアクティブなオプションを押し直しても emit はありません（そのオプションが `actions` を持つ場合を除きます。「付随するアクション」を参照）。`variant="pill"` はパネルを描画し、`variant="segmented"` は `renderPanels` が何を言おうと決して描画しません。

```hikari tsx
import { HkTabs } from "@celestia-island/hikari";
import { Layers, Code2 } from "lucide-vue-next";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "24px", width: "420px" };
const mode = ref("pill");
const picking = ref("comfortable");
const views = [
  { key: "preview", label: "Preview", icon: <Layers size={16} /> },
  { key: "source", label: "Source", icon: <Code2 size={16} /> },
];
const densities = [
  { key: "compact", label: "Compact" },
  { key: "comfortable", label: "Comfortable" },
  { key: "spacious", label: "Spacious" },
];

export default () => {
  return (
    <div style={frame}>
      <HkTabs
        tabs={views}
        modelValue={mode.value}
        onUpdate:modelValue={(value: string) => { mode.value = value; }}
      >
        {{
          preview: () => <p>The preview panel.</p>,
          source: () => <pre>The source panel.</pre>,
        }}
      </HkTabs>
      <HkTabs
        variant="segmented"
        block
        ariaLabel="Row density"
        tabs={densities}
        modelValue={picking.value}
        onUpdate:modelValue={(value: string) => { picking.value = value; }}
      />
    </div>
  );
};
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:24px;width:420px",
        SegmentedTabs {
            items: vec![
                SegmentedTabOption { key: "preview".to_string(), label: "Preview".to_string(), ..Default::default() },
                SegmentedTabOption { key: "source".to_string(), label: "Source".to_string(), ..Default::default() },
            ],
            active_key: "preview".to_string(),
        }
        SegmentedTabs {
            items: vec![
                SegmentedTabOption { key: "compact".to_string(), label: "Compact".to_string(), ..Default::default() },
                SegmentedTabOption { key: "comfortable".to_string(), label: "Comfortable".to_string(), ..Default::default() },
                SegmentedTabOption { key: "spacious".to_string(), label: "Spacious".to_string(), ..Default::default() },
            ],
            active_key: "comfortable".to_string(),
            aria_label: "Row density".to_string(),
        }
    }
}
```

上の 2 つの形式は同じものの 2 つの描画では**ありません**。Vue 側はパネルの領域を描き（`renderPanels` はデフォルトでオン）、Rust 側は帯だけを描くので、最初のカードの Rust のプレビューはセグメントの帯を示し、TSX のプレビューは帯とそのパネルを示します。

Rust の部分集合と、ホストに委ねるもの

`SegmentedTabs` は `HkTabs` がセグメントモードで**計測のパスの前に**描く DOM をそのまま emit します。ルートの `.hk-tabs[data-variant="segmented"]`（Vue の描画が刻むリテラルの `data-tauri-drag-region="false"` も付きます）、`.hk-tabs-list[role="radiogroup"]` のトラック、そのスライドするインジケーターのノード（`data-ready` がないので、実行時に計測するまでスタイルシートはそれを透明に保ちます）、そして `aria-checked`、`data-active`、`data-key`、ロービング tabindex を運ぶ `role="radio"` のトリガーです。

意図的に**運ばない**ものは次のとおりです。

- **ピル型の変種はありません。** `tablist` / `tabpanel` の意味論、`renderPanels`、パネルのスロット、`mergeKeys` / `#merged` のセルに Rust の形式はありません。パネル付きのタブの帯が必要な Rust のページは、自分で表示を作るか、Vue のコンポーネントを使ってください。
- **帯レベルのコントロールはありません。** `disabled`（帯全体のフラグ）、`block`（`data-block` / スロット単位の分配）、`startAction` / `endAction`、`scrollable`、`scrollbar`、オプションごとの `icon` / `badge` / `span` / `actions` / `contextMenu` に対応するものがありません。無効なオプションはオプションごとに表現し（`SegmentedTabOption::disabled`）、ミラーはそれを尊重します。
- **キーボードはありません。** `role="radio"` のボタンにはネイティブの挙動がないので、Vue の帯は矢印キー、Home、End を所有しますが、静的なノードはその挙動を何も備えません。ただし**tabindex の契約**はミラーされています。アクティブなオプションは `tabindex` を持たず（ページの Tab 順に加わります）、他のすべてのトリガーは `-1` です。したがってグループは 1 つの Tab 停止点で、その矢印キーはホストが実装するものです。

**制御された選択は運ばれます。** 各トリガーには `on_change` がバインドされています——Vue の `update:modelValue` の座です。ナビゲート可能（無効でない）なオプションを活性化するとその `key` が発行され、`active_key` はホストの所有物です。書き戻せば選択が動きます。アクティブなオプションの再押下では何も発行されません（Vue は再押下の emit を無条件に抑制します。このミラーもそれに従います——同じ値の制御書き戻しは無害ですが無意味です）。無効なオプションは何も発行せず、ハンドラーがバインドされていないときノードの描画は以前と逐字同じです。

パススルーの属性がその最後の点の逃げ道です。`SegmentedTabOption::attrs` は `("name", "value")` の組をそのトリガーにそのまま書き込み、ミラー自身の属性の**後に**書くので、ホストの `data-pane`、`aria-controls`、`hx-*` のフックが黙って上書きされることは決してありません。

**[D]** tabindex の契約の中の挙動の差分が 1 つあります。`active_key` が**ナビゲート可能な**オプションに一致しないとき（まったく一致しない、または一致したものが無効）、Vue は最初のナビゲート可能なトリガーをタブ停止点にし、ミラーも同じです。選択が古いというだけで radiogroup がキーボードから到達不能になることはありません。

```hikari tsx
import { HkTabs } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "12px", width: "320px" };
const base = [
  { key: "day", label: "Day" },
  { key: "week", label: "Week" },
  { key: "month", label: "Month", disabled: true },
];

export default () => (
  <div style={frame}>
    <HkTabs variant="segmented" block tabs={base} modelValue="week" ariaLabel="Range" />
    <HkTabs variant="segmented" block tabs={base} modelValue="stale-key" ariaLabel="Range, stale value" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;width:320px",
        SegmentedTabs {
            items: vec![
                SegmentedTabOption { key: "day".to_string(), label: "Day".to_string(), ..Default::default() },
                SegmentedTabOption { key: "week".to_string(), label: "Week".to_string(), ..Default::default() },
                SegmentedTabOption { key: "month".to_string(), label: "Month".to_string(), disabled: true, ..Default::default() },
            ],
            active_key: "week".to_string(),
            aria_label: "Range".to_string(),
        }
        SegmentedTabs {
            items: vec![
                SegmentedTabOption { key: "day".to_string(), label: "Day".to_string(), ..Default::default() },
                SegmentedTabOption { key: "week".to_string(), label: "Week".to_string(), ..Default::default() },
                SegmentedTabOption { key: "month".to_string(), label: "Month".to_string(), disabled: true, ..Default::default() },
            ],
            active_key: "stale-key".to_string(),
            aria_label: "Range, stale value".to_string(),
        }
    }
}
```

`block` は Vue 専用です。TSX の帯は 320px の枠を満たし、Rust の帯は同じ枠の中で内容に合わせた寸法になります。古い値を使う 2 つ目の帯はどちらの形式でも同じです。フォールバックのタブ停止点はミラーが持つ唯一のキーボードの*状態*で、スナップショットでは属性として書き込まれます。

バッジ、付随するアクション、末端のアクション

`badge` はトリガーのラベルに `HkCornerBadge` を掛けます。`{ count, max?, placement?, variant?, offset?, label? }` です。ゼロも見えたまま残ります。タブの件数は存在の情報であり、通知のノイズではないからです。`placement` のデフォルトは `right`（ラベルの隣で縦方向に中央）で、角のオーバーレイではありません。タブはボタングループの一員だからです。印には `label`（「3 changes」）を与えてください。ない場合、印は `aria-hidden` の装飾になり、件数はどこにも通知されません。

`actions` はトリガーの隣にボタンを置きます。`.hk-tabs-cell` のラッパーの中でトリガーの**兄弟**として描画され（ボタンはボタンを入れ子にできません）、ホバーまたは focus-within で現れ、選択には決して影響しません。各アクションには `key` と `label` が必要で、押すとその `onSelect` が呼ばれます。タッチにはホバーがないので、オプションの `contextMenu` の束縛と組み合わせてください。アクティブなオプションを押し直すとその補助が開閉し、それがタップの経路です。アクションは、そのオプションが `#merged` のセルにマージされているあいだは無視されます。

`startAction` / `endAction` はどちらかのインライン端にある、外へ突き出したアイコンのボタンで、スクロールのビューポートの外にあり、ホバーまたはタップで現れます。押すと `"start"` か `"end"` を伴って `action` が emit されます。デフォルトのグリフはプラスで、ラベルは「Add tab」にフォールバックします。

```hikari tsx
import { HkTabs } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "480px" };
const tabs = [
  { key: "inbox", label: "Inbox", badge: { count: 12, max: 9, label: "12 unread" } },
  { key: "starred", label: "Starred", badge: { count: 3, label: "3 starred" } },
  { key: "archive", label: "Archive" },
];

export default () => (
  <div style={frame}>
    <HkTabs
      tabs={tabs}
      modelValue="inbox"
      ariaLabel="Mailbox"
      endAction={{ label: "New mailbox" }}
      onAction={(side: "start" | "end") => { void side; }}
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:480px",
        SegmentedTabs {
            items: vec![
                SegmentedTabOption { key: "inbox".to_string(), label: "Inbox".to_string(), ..Default::default() },
                SegmentedTabOption { key: "starred".to_string(), label: "Starred".to_string(), ..Default::default() },
                SegmentedTabOption { key: "archive".to_string(), label: "Archive".to_string(), ..Default::default() },
            ],
            active_key: "inbox".to_string(),
            aria_label: "Mailbox".to_string(),
        }
    }
}
```

ラベル付きの両トリガーのバッジと末端のアクションは Vue 専用の状態（`HkCornerBadge`、`HkHoverRevealAction`）です。Rust のミラーにはどちらもないので、同じ帯が 3 つの裸のラベルとして描画されます。

パネル、スクロール、インタラクションの面

`pill` はアクティブなキーをキーとする `.hk-tabs-panels` の領域にアクティブなタブのパネルを描きます。出ていくパネルは 1 つのグリッドセルの中でクロスフェードし、コンテナの高さは入ってくるパネルの自然な寸法に従います。オプションのパネルはその**キー名のスロット**（`slots[tab.key]`）なので、型が付くのは `v-slots={{ preview: () => … }}` の形です。`segmented` の帯はパネルをまったく描かず、アクティブなキーがマージされているときはパネルの領域ごと消えます。

帯はデフォルトで水平のスクローラーに包まれます（`scrollable`）。オプションが収まっているあいだは中央寄せ（または `block` の下では行を満たす形）で、幅が足りなくなるとページのバーのオーバーフローの挙動を帯が引き受けます。端のフェードが隠れたオプションを示唆し、スワイプやホイールでそこへ到達でき、選択が変わるたびにアクティブなオプションがビューにスクロールされます。`scrollbar` はドラッグの手段を求めるホスト向けにオーバーレイのスクロールバーを有効にします。

キーボードの移動はトラックに属します。右 / 下矢印と左 / 上矢印は折り返し付きで選択を動かし、Home と End は最初と最後のナビゲート可能なオプションへ飛びます。無効なオプションとマージされて外れたオプションは飛ばされ、**選択はフォーカスに従います**。`#merged` のセル自身のインタラクティブな内容の中で押されたキーはそのまま残されます。`ariaLabel` がトラックに名前を付けます（tablist または radiogroup の `aria-label`）。

下の例はインタラクティブなものです。選択を `ref` に保ち、両方のパネルを示すので、プレビューでタブを切り替えるとインジケーターとパネルの領域の両方が変わります。Rust の形式にはこのスナップショットがありません。Rust の例は宣言的で、この帯は押下で駆動されるからです。

```hikari tsx
import { HkTabs } from "@celestia-island/hikari";
import { Plus } from "lucide-vue-next";
import { ref, shallowRef, type ComponentPublicInstance } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "440px" };
const active = ref("inbox");
const tabRef = shallowRef<ComponentPublicInstance | null>(null);

const tabs = [
  {
    key: "inbox",
    label: "Inbox",
    badge: { count: 4, label: "4 unread" },
    actions: [
      {
        key: "mark",
        icon: <Plus size={14} />,
        label: "Mark as read",
        onSelect: () => { active.value = "archive"; },
      },
    ],
  },
  { key: "archive", label: "Archive" },
];

export default () => (
  <div style={frame}>
    <HkTabs
      ref={tabRef}
      tabs={tabs}
      modelValue={active.value}
      onUpdate:modelValue={(value: string) => { active.value = value; }}
      ariaLabel="Mailbox"
    >
      {{
        inbox: () => <p>Four unread messages.</p>,
        archive: () => <p>Archived this month: 128.</p>,
      }}
    </HkTabs>
  </div>
);
```

<!-- api:start -->
## API

### Vue

**プロップ**

| 名前 | 型 | デフォルト | 必須 |
| --- | --- | --- | --- |
| `modelValue` | `String` | — | ✓ |
| `tabs` | `Array as PropType<TabItem[]>` | — | ✓ |
| `variant` | <code>String as PropType&lt;"pill" &#124; "segmented"&gt;</code> | `"pill"` | — |
| `block` | `Boolean` | `false` | — |
| `actionLane` | <code>String as PropType&lt;"collapse" &#124; "reserve"&gt;</code> | `"collapse"` | — |
| `disabled` | `Boolean` | `false` | — |
| `ariaLabel` | `String` | `undefined` | — |
| `renderPanels` | `Boolean` | `true` | — |
| `scrollable` | `Boolean` | `true` | — |
| `scrollbar` | `Boolean` | `false` | — |
| `startAction` | <code>Object as PropType&lt;TabsEndAction &#124; null&gt;</code> | `null` | — |
| `endAction` | <code>Object as PropType&lt;TabsEndAction &#124; null&gt;</code> | `null` | — |
| `mergeKeys` | `Array as PropType<string[]>` | `undefined` | — |

**イベント**

| イベント | ペイロード |
| --- | --- |
| `update:modelValue` | `string` |
| `action` | <code>"start" &#124; "end"</code> |

### Rust

**プロップ** — `SegmentedTabs`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `items` | `Vec<SegmentedTabOption>` | `[]` | The options, in display order. |
| `active_key` | `String` | `""` | The `key` of the active option. |
| `aria_label` | `String` | `"".to_string()` | Accessible name for the radiogroup (mirrors HkTabs `ariaLabel`). |
| `on_change` | `Option<EventHandler<String>>` | `None` | Fired when the user activates a navigable (non-disabled) option (Vue: `update:modelValue`, payload = the option's `key`). |
| `class` | `String` | `""` | — |

<!-- api:end -->

## アクセシビリティ

- 2 つのモードは意図的に異なることを通知します。`pill` は `tablist` で、そのトリガーは `aria-selected` を持つ `tab` であり、下のパネルは `tabpanel` です。`segmented` は `radiogroup` で、そのトリガーは `aria-checked` を持つ `radio` です。どちらのトラックも `ariaLabel` からアクセシブル名を取ります。名前のあるポップオーバーの中の名前のない radiogroup こそ、ラベルが存在する理由で防ぐものなので、帯が単独で立つときは必ず渡してください。
- トラックはロービング tabindex を運びます。アクティブなオプションがグループ唯一の Tab 停止点で、他は `-1` となり矢印キーで到達します。選択がナビゲート可能なオプションに一致しないときは、代わりに最初のナビゲート可能なものが停止点になるので、グループがキーボードから到達不能になることはありません。無効なオプションは `aria-disabled` と `disabled`（Tab 順と矢印の移動の両方で飛ばされます）になり、帯全体の `disabled` はすべてのトリガーをその状態にします。
- スライドするインジケーターは装飾です。選択はすでに `aria-selected` / `aria-checked` で述べられているので、ピルが動くのを見ることが前提になるものはありません。`data-ready` のフェードはマウント時の唐突な出現を止めるだけです。
- `label` のない `badge` は `aria-hidden` で描画されるので、件数はどこにも通知されません。件数をアクセシブル名に残すには `label`（「4 unread」）を渡してください。トリガーのスロット（`trigger-<key>`）はアイコンとバッジを完全に置き換えるので、独自のアクセシブル名を持つ必要があります。
- 付随する `actions` は `aria-label` とネイティブの `title` を持つ本物のボタンですが、ホバーまたは focus-within でしか現れません。タッチでは到達できる経路がオプションの `contextMenu` の束縛か、アクティブなオプションの押し直しです。
- `SegmentedTabs` は同じロール、名前、tabindex の契約を備えますが、挙動はありません。フォーカスはページの Tab キーでしか移らず、`role="radio"` の意味論で宣伝している矢印キーはホストが実装するものです。

## 関連コンポーネント

- [Tabs (Rust)](./tabs-rust.md) — 非推奨の Rust の `Tabs` / `TabPane` です。同じ名前ですが別のコンポーネントで、Vue の対応物はありません。
- [AdaptiveTabs](./adaptive-tabs.md) — 溢れたオプションをスクロールさせるのではなく 1 つのメニューの行に畳むタブバーです。
- [PillToggleGroup](./pill-toggle-group.md) — 1 つの選択ではなく複数選択の切り替えのための、同じピルの飾りです。
- [MenuPanel](./menu-panel.md) — 帯のオプションがパネルではなくメニューを開くときの、メニューのリストのコンテナです。
