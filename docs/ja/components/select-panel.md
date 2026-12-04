---
title: SelectPanel セレクトパネル
icon: panel-bottom-open
component:
  layer: layer2
  group: popovers
  order: 160
  vue: HkSelectPanel
  rust: SelectPanel
---

# SelectPanel

`HkSelectPanel` はセレクトが開くドロップダウンの**サーフェス**で、セレクトのトリガーから切り離されています。アンカーと行の内容を渡せば、`HkSelect` が開くはずだったパネルとまったく同じに振る舞います。トリガーの片側に開くデスクトップのポップアウト、スマートフォンでのボトムシート、スクリム、グラバー、見出し、そして行です。

- `<select>` にならずにドロップダウンの*見た目と振る舞い*が欲しいときに使います。アイコンボタンにアンカーしたフィルターポップオーバー、チェックボックスリストのポップオーバー、行のマークアップを独自にしたピッカーなどです。すでに自分のトリガーを持つフィールド型のコントロールには [PopupSelect](./popup-select.md)、動詞のメニューには [ContextMenuProvider](./context-menu-provider.md) がこのキャンバスを借り、選択肢のモデルのない自由なパネル内容には [Popover](./popover.md) を使ってください。
- これは連鎖の**構造**側の端です。[PopupSelect](./popup-select.md) はセレクト風のリストの前にトリガーを置くコンポーネントで、Vue 側ではそのコンポーネントはこのパネルではなく `HkPopover` を合成します。両者が共有するのは、そのまま使える DOM の文法（`hk-select-popout*`、`hk-select-sheet*`、`.hk-select-option`）と形状のヘルパーです。だからコンテキストメニューもセレクトのポップアウトもパネルのポップオーバーも、アンカーに対して同じように落ち着きます。
- 内容の帯は 2 つあり、これが重要です。既定スロットは**スクロールし**、固定されたヘッダーはしません。ライブフィルターの検索フィールドを `pinnedHeader` に置けば、カタログがその下でスクロールする間もそこに留まります。

## インポート

```tsx
import { HkSelectPanel } from "@celestia-island/hikari";
import type { PanelAnchor, SelectPanelPlacement } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // SelectPanel, SelectPanelBranch, SelectPanelPlacement,
                                   // select_panel_branch, select_panel_popout_style, select_panel_cap_style,
                                   // select_panel_rows, select_panel_commit_row, select_panel_key_action,
                                   // select_panel_outside_click_closes, SelectOption, SelectAnchorRect,
                                   // select_popout_style, step_highlight
use hikari_components::prelude::*; // SelectPanelProps, rsx!, VNode, Element, EventHandler
```

Rust の形は `SelectPanel(SelectPanelProps { … })` です。2 つのプロップ名が Vue と異なります。アンカーは**矩形**（`SelectAnchorRect`、`PopoverAnchorRect` と同じ形）で、Vue の `pinnedHeader` *スロット*は `pinned_header: Option<Element>` です。行は任意のマークアップではなく型付きのモデル（`Vec<SelectOption>`）です。

## 配置、幅の一致、上限

`placement` は `bottom-start`（どちらの既定も）、`bottom-center`、`bottom-end`、`top-start`、`top-center`、`top-end` です。`offset` はアンカーとの間隔（どちらの側でも 4px）で、`matchAnchorWidth` はポップアウトの最小幅をトリガーに揃えます。これはすべてのドロップダウンが求めるセレクトとの一致です。

`maxHeight` が上限を課すのは**デスクトップのポップアウト**だけで、それ以外ではありません。`.hk-select-popout` の `--hk-select-panel-max-height` として公開され、モバイルのシートは意図的にそれを無視します（シートは一族の上限であるビューポートの 80% まで内容に寄り添います）。不正な形式の値はサニタイズされず、計算値の時点で無効となって `max-height: none`、つまり上限なしに解決されます。

```hikari tsx
import { HkSelectPanel } from "@celestia-island/hikari";
import type { PanelAnchor } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { position: "relative", height: "300px", paddingTop: "8px" };
const anchor = ref<HTMLElement | null>(null);
const open = ref(true);

export default () => (
  <div style={frame}>
    <button ref={anchor} type="button" onClick={() => { open.value = !open.value; }}>Mailbox</button>
    <HkSelectPanel
      open={open.value}
      anchorRef={anchor.value as unknown as PanelAnchor | null}
      placement="bottom-start"
      title="Mailbox"
      maxHeight="min(18rem, 45dvh)"
      onUpdate:open={(next: boolean) => { open.value = next; }}
    >
      <div class="hk-select-option">Inbox</div>
      <div class="hk-select-option">Archive</div>
    </HkSelectPanel>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "position:relative;height:300px;padding-top:8px",
        SelectPanel {
            open: true,
            options: vec![
                SelectOption { value: "inbox".to_string(), label: "Inbox".to_string(), disabled: false },
                SelectOption { value: "archive".to_string(), label: "Archive".to_string(), disabled: false },
            ],
            model_value: "inbox".to_string(),
            highlighted_index: 0,
            title: "Mailbox".to_string(),
            max_height: Some("min(18rem, 45dvh)".to_string()),
            anchor: Some(SelectAnchorRect { x: 0.0, y: 8.0, width: 180.0, height: 32.0 }),
            active_branch: Some(SelectPanelBranch::Popout),
        }
    }
}
```

どちらのカードもトリガーの下に開いたポップアウトを示します。`div.hk-select-popout-host[data-side="bottom"][data-align="start"]` が `div.hk-select-popout[aria-label="Mailbox"]` を包み、上限は内側のパネルに付きます。Vue の行はスロットが描画するもの次第で、Rust の行は `options` から 4 つの `data-*` マーカー付きで生成されます。TSX のカードは動くパネルで、トリガーを押し、行の領域をクリックし、Escape を押すか外側をクリックします。Rust のカードは与えられたフレームを描き、`active_branch` が `Popout` に固定されているので、サーバー描画（デスクトップの幅を報告します）がシートの枝へ移ることは決してありません。

> **スナップショットに示せないもの（Rust）。** ポップアウトは `SelectAnchorRect` からのインラインの `position: fixed` の形状で描画され、ミラーはそれをテレポートしません。したがってホストが書いたボックスの中に描かれます。このページのすべての例が明示的な `anchor` を渡し、パネルを有限のラッパーの中に保っているのはそのためです。`data-hk-outside` の盾の属性は静的描画では**存在しません**。`outside_click::arm` はブラウザーの外では「待ち受けるページがない」と報告するからで、ここでのその不在は振る舞いの欠落ではありません。

## 2 つの形態と、固定された帯

`sheetOnMobile`（どちらの側でも既定 `true`）は 768px 未満でパネルをボトムシートとしてドッキングします。スクリム（クリックで閉じます）、`role="dialog"` + `aria-modal="true"` のパネル、グラバー、✕ 付きの見出し行、そしてリストです。ブレークポイントを超えるとアンカー付きのポップアウトです。Vue は開く瞬間に一度決め、生まれたときの形態（`activeBranch`）を覚えるので、途中でビューポートをまたいでも生まれた形で閉じます。Rust のミラーはそれを制御プロップ `active_branch` として受け取るか、描画のたびにライブのビューポートから決め直します。

`pinned_header` / の `pinnedHeader` スロットは構造の決定であり、スタイルの決定ではありません。これがあると、ポップアウトは `is-pinned-header` 修飾子、`.hk-select-popout-pinned` の見出し、`.hk-select-popout-body-host` → `.hk-select-popout-body` のスクロール領域を得ます（シートではタイトル行と本体の間に `.hk-select-sheet-pinned` が入ります）。なければポップアウトはスロット以前の DOM をそのまま保ち、1 つのボックスとしてスクロールします。

```hikari tsx
import { HkSelectPanel } from "@celestia-island/hikari";
import type { PanelAnchor } from "@celestia-island/hikari";
import { h, ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { position: "relative", height: "320px", paddingTop: "8px" };
const anchor = ref<HTMLElement | null>(null);
const open = ref(true);

export default () => (
  <div style={frame}>
    <button ref={anchor} type="button" onClick={() => { open.value = !open.value; }}>Channel</button>
    <HkSelectPanel
      open={open.value}
      anchorRef={anchor.value as unknown as PanelAnchor | null}
      title="Channel"
      maxHeight="min(16rem, 45dvh)"
      onUpdate:open={(next: boolean) => { open.value = next; }}
      v-slots={{
        pinnedHeader: () => h("input", { "aria-label": "Filter channels", placeholder: "Filter" }),
      }}
    >
      <div class="hk-select-option">General</div>
      <div class="hk-select-option">Random</div>
    </HkSelectPanel>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "position:relative;height:320px;padding-top:8px",
        SelectPanel {
            open: true,
            options: vec![
                SelectOption { value: "general".to_string(), label: "General".to_string(), disabled: false },
                SelectOption { value: "random".to_string(), label: "Random".to_string(), disabled: false },
            ],
            highlighted_index: -1,
            title: "Channel".to_string(),
            max_height: Some("min(16rem, 45dvh)".to_string()),
            anchor: Some(SelectAnchorRect { x: 0.0, y: 8.0, width: 180.0, height: 32.0 }),
            active_branch: Some(SelectPanelBranch::Popout),
            pinned_header: Some(rsx! {
                input { "aria-label": "Filter channels", placeholder: "Filter" }
            }),
        }
    }
}
```

どちらのカードもその帯を持ちます。TSX のカードは `pinnedHeader` スロットを通じて（スロットの*有無*が描画のたびに `hasPinnedHeader()` に読まれます）、Rust のカードは `pinned_header: Some(...)` を通じて。結果の列は同じで（固定の見出し、本体のホスト、本体、行）、行も同じ `.hk-select-option` マーカーです。固定のヘッダーがあってもパネルは本体を囲む閉じたフレックスの列なので、`max_height` は依然としてパネルに効きます。

> **Rust の欠落 — トランジションもサイズのモーフもオーバーレイスクロールバーもなし。** クレートは入退場のトランジション（`hk-select-popout-*` / `hk-select-sheet-*` は Vue の `<Transition>` の名前です）、サーフェスの機械、戻るガード、`scrollIntoView`、オーバーレイスクロールバーをどれも出荷しません。同じボックスを描画し、ネイティブのバーはスタイルシートに任せ、パネルにするのとまったく同じように本体では隠します。固定の帯が変えるのはスクロールバーが*置かれる場所*で、そこにバーがあることではありません。

## キー、外側のクリック、状態の分け方

Vue は `open` の書き込み手を親に置き、`highlightedIndex` / `activeBranch` をローカルの ref に置きます。パネルは自分のサーフェスからの `keydown` を転送するので、選択肢のモデルを持つ所有者（`HkSelect` など）が自分の矢印 / Enter のナビゲーションを走らせられます。Rust のミラーは何も保存しません。`open`、`highlighted_index`、`active_branch` はすべてプロップで、`on_open_change` / `on_highlight_change` / `on_value_change` の書き込み手を伴い、キーの文法は純粋な `select_panel_key_action(key)` です。矢印はカーソルを端で折り返しながら進め、Enter は無効でなければハイライト中の行を確定し、Escape は閉じて**キーをちょうど 1 回消費する**ので、パネルをホストするダイアログが同じ押下で閉じることはありません。

外側のクリックはポップアウトの枝だけでクレートのページ全体の盾です（シートはスクリムで閉じます）。トリガーのセレクターを `anchor_selector` に渡す必要があります。そうしないとトリガーのクリックが、トリガー自身の切り替えが走る前にパネルを閉じてしまいます。`select_panel_outside_click_closes(open, sheet_branch, in_anchor, in_panel_host)` はホストが直接問えるエクスポートされた述語です。

```hikari tsx
import { HkSelectPanel } from "@celestia-island/hikari";
import type { PanelAnchor } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { position: "relative", height: "300px", paddingTop: "8px" };
const anchor = ref<HTMLElement | null>(null);
const open = ref(true);

export default () => (
  <div style={frame}>
    <button ref={anchor} type="button" onClick={() => { open.value = !open.value; }}>Channel</button>
    <HkSelectPanel
      open={open.value}
      anchorRef={anchor.value as unknown as PanelAnchor | null}
      title="Channel"
      placement="top-start"
      sheetOnMobile={false}
      onUpdate:open={(next: boolean) => { open.value = next; }}
    >
      <div class="hk-select-option">General</div>
      <div class="hk-select-option">Random</div>
    </HkSelectPanel>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "position:relative;height:300px;padding-top:120px",
        SelectPanel {
            open: true,
            options: vec![
                SelectOption { value: "general".to_string(), label: "General".to_string(), disabled: false },
                SelectOption { value: "random".to_string(), label: "Random".to_string(), disabled: false },
            ],
            highlighted_index: 1,
            title: "Channel".to_string(),
            placement: SelectPanelPlacement::TopStart,
            anchor: Some(SelectAnchorRect { x: 0.0, y: 120.0, width: 180.0, height: 32.0 }),
            anchor_selector: Some("#channel-trigger".to_string()),
            active_branch: Some(SelectPanelBranch::Popout),
            sheet_on_mobile: false,
        }
    }
}
```

上向きの配置が要点です。ページの下端近くのコントロールはパネルをトリガーの**上**に開き、どちらのカードも `top-start` でそう述べます（Rust の形状は `top` ではなく `bottom` を書くので、パネルの高さは要りません）。Rust のカードが `anchor_selector` を加えるのは、「押下はトリガーに落ちたか?」に矩形は答えられないからであり、`sheet_on_mobile: false` が Rust 側でポップアウトを固定します。これはプレビューでデスクトップのブレークポイントを決して出ないことで TSX のカードが無償で得ているものです。

`[D]` **自動反転もクランプもありません。** どちらの機能も*計測された*パネルのボックス（`offsetWidth` / `offsetHeight`、ポップアップのビューポート、余白へのクランプ）を必要とし、クレートには ref と計測を組にする仕組みがありません。Rust のミラーは配置された側と位置合わせをそのまま使うので（まさに Vue の `autoFlip: false` の経路です）、Vue が**解決後の**向きを書くところで、`data-side` / `data-align` は**配置された**向きを運びます。

`[D]` **ブレークポイントでの自動クローズはありません。** Vue はビューポートが 768px をまたいだときに開いているパネルを閉じます。Rust の枝は描画ごとに決め直される（または `active_branch` で固定される）ので、ホストはリサイズ時にエクスポートされた `select_panel_branch(sheet_on_mobile, viewport_width)` で再評価します。

> **ソースの欠陥（Rust）。** `SelectPanelProps::open` は「Vue: `open`、必須 — 制御型（親がフラグを所有する）」と文書化されていますが、**`#[default]` を持ちません**。上の生成された API の表が Default の列に `false` を示すのは、ツールが型自身の既定値にフォールバックするからだけです。したがって Rust の呼び出し箇所は `open:` を書かなければならず、`..Default::default()` は静かに `open: false` を生みます。壊れるものはありませんが、リスクは `..Default::default()` でプロップを組み立てて黙って何も描画しないホストです。閉じたパネルは設計上空の vnode を生む（「閉じたパネルはサーフェスをマウントしない」）からです。`open: true`（またはホストの実際のフラグ）を明示的に渡してください。

> **ソースの欠陥（Rust）。** シートの枝の ✕ の字形は Vue のリテラル 16 ではなく `IconButtonSize::glyph_px`（サイズ 32 で 20px）で描かれ、これは `IconButton` のミラーがすべての呼び出し元のために文書化している行単位の差です。見た目のことですが、Rust 側のシートの閉じるボタンが Vue 側より目に見えて大きいことを意味します。

<!-- api:start -->
## API

### Vue

**プロップ**

| 名前 | 型 | デフォルト | 必須 |
| --- | --- | --- | --- |
| `open` | `Boolean` | — | ✓ |
| `anchorRef` | <code>Object as PropType&lt;PanelAnchor &#124; null&gt;</code> | `null` | — |
| `title` | `String` | `""` | — |
| `placement` | `String as PropType<SelectPanelPlacement>` | `"bottom-start"` | — |
| `autoFlip` | `Boolean` | `true` | — |
| `offset` | `Number` | `4` | — |
| `matchAnchorWidth` | `Boolean` | `true` | — |
| `maxHeight` | `String` | `undefined` | — |
| `sheetOnMobile` | `Boolean` | `true` | — |
| `aboveChrome` | `Boolean` | `false` | — |

**イベント**

| イベント | ペイロード |
| --- | --- |
| `update:open` | `boolean` |
| `keydown` | `KeyboardEvent` |

### Rust

**プロップ** — `SelectPanel`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `open` | `bool` | `false` | Vue: `open`, required — CONTROLLED (the parent owns the flag). |
| `options` | `Vec<SelectOption>` | `[]` | The rows the surface carries. |
| `model_value` | `String` | `""` | The row that reads as selected (`data-checked`). |
| `highlighted_index` | `i32` | `-1` | Keyboard/pointer highlight; `-1` means "none" (Vue: the local `highlightedIndex` ref). |
| `title` | `String` | `""` | Sheet heading and the popout's `aria-label` (Vue: `title`, published as <code>title &#124;&#124; undefined</code>). |
| `placement` | `SelectPanelPlacement` | `SelectPanelPlacement::BottomStart` | Desktop-popout placement (Vue default `"bottom-start"`). |
| `offset` | `f64` | `4.0` | Gap between the trigger and the popout, in px (Vue default 4). |
| `match_anchor_width` | `bool` | `true` | Tie the popout's minimum width to the trigger (Vue default true). |
| `max_height` | `Option<String>` | `None` | Cap for the DESKTOP POPOUT, as any CSS length (Vue: `maxHeight`). |
| `pinned_header` | `Option<Element>` | `None` | Vue's `pinnedHeader` SLOT: chrome that must stay reachable while the content scrolls — a live-filter search field above a long catalog, first of all. |
| `sheet_on_mobile` | `bool` | `true` | Dock as a bottom sheet on phone-width viewports (Vue default true). |
| `active_branch` | `Option<SelectPanelBranch>` | `None` | The form factor the surface opened in (Vue's local `activeBranch` ref, promoted like the other refs). |
| `anchor` | `Option<SelectAnchorRect>` | `None` | The trigger rect to anchor against (`feedback::popover:: anchor_rect_from_element_id` measures one by id). |
| `anchor_selector` | `Option<String>` | `None` | A CSS selector for the trigger the host anchors against (Vue: `anchorRef`). |
| `class` | `String` | `""` | Extra class on the surface root (the popout host / the sheet panel). |
| `on_open_change` | `Option<EventHandler<bool>>` | `None` | Fires with the desired open state (Vue: `update:open`). |
| `on_value_change` | `Option<EventHandler<String>>` | `None` | Fires with the chosen row's value. |
| `on_highlight_change` | `Option<EventHandler<i32>>` | `None` | Fires with the desired highlight index. |

<!-- api:end -->

## アクセシビリティ

- サーフェスは `title` で名付けてください。ポップアウトの `aria-label` になり、シートでは見出しとアクセシブル名の両方になります。タイトルのないパネルは名前のないレイヤーです。
- シートの枝は本物のダイアログです。`role="dialog"`、`aria-modal="true"`、`tabindex="-1"`、グラバー、ローカライズされた「Close」で名付けられた ✕ を持ちます。ポップアウトの枝は独自の `role` を持たず、セマンティクスは行が運ぶことが前提です。Vue は `keydown` を所有者へ転送するので、その選択肢のモデルが `aria-selected` / listbox のロールを供給します。Rust のミラーは `div.hk-select-option` マーカーを描画し、ロールはホスト自身のラッパーに任せます。
- Escape は 1 つのレイヤーを閉じ、キーを消費します（`select_panel_key_action` → `CloseAndConsume`）。パネルをホストするダイアログは自分の Escape を保てます。矢印は折り返し、Enter は確定できる行だけを確定し、他のキーはすべて転送されます。
- キーが届くにはパネルがフォーカスを持たなければならず、Vue のシートは開いたときに自分へフォーカスします。Rust のミラーはしません。ホストがフォーカスを中へ移し、閉じたときに戻します。
- 行は状態を**存在するかどうかだけ**の属性で示します。`data-highlighted`、`data-checked`、`data-disabled` は存在する（`="true"`）か存在しないかのどちらかで、決して `="false"` になりません。直列化された `"false"` でも `[data-*]` セレクターに一致してしまうからです。文字列としてではなく真偽値として読んでください。
- 検索フィールドはスクロールする内容ではなく `pinnedHeader` に置いてください。そうしないと最初のスワイプでフィルター（とそのフォーカスリング）がシートの外へスクロールされます。
- `[D]` Vue はモバイルのシートで重複タイトルのフィルターを走らせます（`.hk-sheet-dup-title` はパネルのタイトルを繰り返して開く内容を隠します）。Rust のミラーは行だけを描画して決して走査しません。クラスは独自のマークアップをスロットするホストのためのフックとして残ります。

## 関連コンポーネント

- [PopupSelect](./popup-select.md) — このパネルの脇に組み立てられた、トリガーとリストのコントロールです。
- [Popover](./popover.md) — 内容に選択肢のモデルがないときの、汎用のアンカー付きサーフェスです。
- [ContextMenuProvider](./context-menu-provider.md) — このキャンバス上の、ポインターにアンカーしたメニューです。
- [Select](./select.md) — このサーフェスの抽出元である正規のフィールドです。
