---
title: エクスパンションパネル
icon: chevrons-down-up
component:
  layer: layer2
  group: menus-tabs
  order: 100
  vue: HkExpansionPanel
  rust: ExpansionPanel
---

# ExpansionPanel

`HkExpansionPanel` は折りたたみ可能なセクションです。全幅のヘッダーの行（タイトル、任意の補足、任意の末尾のアクション、シェブロン）が `aria-expanded` を持つ 1 つのボタンで、その下の本文が `grid-template-rows: 0fr → 1fr` の技法で開くアニメーションをします。この技法が、本文が計測されずに何でも保持できる理由です。どんな内容の高さでも滑らかに折りたたまれ、アニメーションの途中で切れることもなく、`max-height` の見積もりのように行き止まりになることもありません。

- それ以外は縦に長い列の中で、ユーザーが必要なときに開く設定や詳細のグループに使います。カードの本文を持つタイトル付きのセクションは `HkSectionCard`、ペインを入れ替えるタブの帯は `HkAdaptiveTabs` です。
- アクションのスロットは「このグループを編集」の場所です。ヘッダーのシェブロンの手前の領域に描画され、自身のクリックを飲み込むので、インラインのアクションがパネルを切り替えることはありません。
- 本文はパネルが閉じているあいだマウントされたままです。スタイルシートが高さゼロのグリッドのトラックに折りたたみ、ヒットテストとフォーカスから隠すので、下のスナップショットは閉じた状態を空の殻ではなく本物のパネルとして示します。

## インポート

```tsx
import { HkExpansionPanel } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // ExpansionPanel
use hikari_components::prelude::*; // ExpansionPanelProps, rsx!, VNode, EventHandler
```

Rust の形式は通常の関数 `ExpansionPanel(ExpansionPanelProps { … })` で、構造体は prelude にあります。すべてのフィールドにデフォルトがあるので、`rsx!` の中ではどのプロップも省略できます。Vue への対応は 3 つの改名を除いて直接です。`modelValue` は `open`、`#title` / `#subtitle` のスロットは `title_slot` / `subtitle_slot`（`Some(rsx! { … })`）、`#action` スロットは `action`、デフォルトのスロットは `children` です。

ミラーは**制御のみ**です（`open` と `on_open_change`）。Rust のフレームワークにはコンポーネントのインスタンスごとの状態がないので、Vue の非制御の `defaultOpen` の種には対応するものがありません。Vue の形式の 2 つのイベントの emit（`update:modelValue`、続いて `toggle`）は 1 つの `on_open_change` のコールバックに畳まれ、パネルが*取るはず* の値（`!open`）で発火し、今持っている値ではありません。折りたたみ自体は**ネイティブ**です（W289）。Rust の形式は `<details class="hk-expansion-panel" [open] [data-open] [data-disabled]>` を描画し、ヘッダーは `<summary class="hk-expansion-panel-header">` に乗るので、静的な `render_to_html()` の埋め込み（ドキュメントページを含む）はランタイムなしでキーボードも含めて折りたためます。`summary` 自身の `onclick` はネイティブのトグルと併走し、それを決して止めません。ランタイムホストは引き続き `on_open_change(!open)` を受けて制御されたフレームを再描画し（`open` / `data-open` / `aria-expanded` も再同期され）、静的な埋め込みはハンドラーを捨ててブラウザーに折りたたませます。

ヘッダー: タイトル、補足、アクション

`title` は素の文字列で、i18n の解決は呼び出し側が行います。`subtitle` はその下の任意の 2 行目（件数、状態、単位。「9 colors」など）です。どちらにもスロットの上書きがあり（Vue では `#title` / `#subtitle`、Rust では `title_slot` / `subtitle_slot`）、スロットはプロップに勝ちます。

`#action` スロットはテキストとシェブロンのあいだにあります。そのラッパーはクリックの伝播を止めるので、そこに置いたボタンはパネルを折りたたまずに押せます。Vue ではラッパー自身の `onClick` で `stopPropagation`、Rust ではラッパーの `onclick` で同じ呼び出しです。シェブロンは `aria-hidden` で、パネルが開いているあいだ 180° 回転します。回転は視覚的なものだけです。ヘッダーの `aria-expanded` がすでに状態を運んでいるからです。

```hikari tsx
import { HkButton, HkExpansionPanel } from "@celestia-island/hikari";
import { ref, type CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px", width: "320px" };

export default {
  setup() {
    const expanded = ref(false);

    return () => (
      <div style={column}>
        <HkExpansionPanel
          title="Display"
          subtitle="9 colors"
          modelValue={expanded.value}
          onUpdate:modelValue={(open: boolean) => {
            expanded.value = open;
          }}
          v-slots={{
            action: () => (
              <span onClick={(event: Event) => event.stopPropagation()}>
                <HkButton variant="ghost" size="sm">
                  Reset
                </HkButton>
              </span>
            ),
          }}
        >
          <p style={{ margin: "0" }}>Brightness, contrast and the accent color live here.</p>
        </HkExpansionPanel>
      </div>
    );
  },
};
```

```hikari rust
let on_open_change = EventHandler::new(|_next: bool| {});

rsx! {
    div { style: "display:grid;gap:12px;width:320px",
        ExpansionPanel {
            title: "Display".to_string(),
            subtitle: Some("9 colors".to_string()),
            open: false,
            on_open_change: Some(on_open_change.clone()),
            action: Some(rsx! {
                button { "Reset" }
            }),
            p { style: "margin:0", "Brightness, contrast and the accent color live here." }
        }
    }
}
```

Rust のスナップショットは閉じた状態で止まります。ヘッダーが描画され、シェブロンは静止の回転にあり、本文は高さゼロのトラックで DOM にあります。スナップショットは*ハンドラー* を実行しませんが、折りたたみがネイティブの `<details>` なので、ブラウザーで summary を押せば開きます（本文はシートの `details[open]` ルールを通じて同じ `0fr → 1fr` のトラックを走ります）。静的な読者が両方のコマを見られるよう、開いた状態は引き続き独自の例として描かれます（次の節）。

制御された開閉: 2 つの状態

Vue では開閉の状態に 2 つの源があります。`modelValue` を渡すとパネルはそれを監視し、値が変わるたびにパネル自身の内部の開閉フラグに写し、ヘッダーが描画するのはそれです。`modelValue` を省くとパネルは非制御になり、`defaultOpen` が内部の開閉フラグを一度 seed し、その後はヘッダーがそれを反転させます。

押下が何をするかはどちらのモードでも同じで、知っておくべき段階が 1 つあります。ヘッダーはまず内部の開閉フラグを反転させ、次に新しい値で `update:modelValue` と `toggle` を emit します。`v-model`（またはここの 2 つのプロップ）を束縛するホストは、束縛が `modelValue` を書くことでフラグを一致に戻します。イベントを購読するが `modelValue` を書かないホストでも、パネルは見た目には開きます。コンポーネントの内部で内部の開閉フラグの移動を止めるものはないからです。*定数* の `modelValue` を渡すホストはそれを書き戻さないので、プロップが止まったまま内部の開閉フラグが動きます。ウォッチャーは値の変化でしか走らないので、見える状態は制御しているつもりのプロップからずれていきます。パネルがホストに従わねばならなくなったら、リテラルではなく値を束縛してください。

Rust には源が 1 つ（`open`）しかなく、内部のフラグはまったくありません。`on_open_change` を無視するホストは決して動かないパネルを得ます。ミラーが「状態はホストに住む」の正直な形である理由です。

```hikari tsx
import { HkExpansionPanel } from "@celestia-island/hikari";
import { ref, type CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px", width: "320px" };

export default {
  setup() {
    const controlled = ref(true);

    return () => (
      <div style={column}>
        <HkExpansionPanel
          title="Controlled, open"
          modelValue={controlled.value}
          onUpdate:modelValue={(open: boolean) => {
            controlled.value = open;
          }}
        >
          <p style={{ margin: "0" }}>The host owns this flag.</p>
        </HkExpansionPanel>
        <HkExpansionPanel title="Uncontrolled, starts open" defaultOpen>
          <p style={{ margin: "0" }}>The panel owns this flag.</p>
        </HkExpansionPanel>
        <HkExpansionPanel title="Uncontrolled, starts closed">
          <p style={{ margin: "0" }}>Pressing the header folds it open.</p>
        </HkExpansionPanel>
      </div>
    );
  },
};
```

```hikari rust
let on_open_change = EventHandler::new(|_next: bool| {});

rsx! {
    div { style: "display:grid;gap:12px;width:320px",
        ExpansionPanel {
            title: "Controlled, open".to_string(),
            open: true,
            on_open_change: Some(on_open_change.clone()),
            p { style: "margin:0", "The host owns this flag." }
        }
        ExpansionPanel {
            title: "Controlled, open — same shape".to_string(),
            open: true,
            on_open_change: Some(on_open_change.clone()),
            p { style: "margin:0", "The mirror has no uncontrolled seed to demonstrate." }
        }
        ExpansionPanel {
            title: "Controlled, closed".to_string(),
            open: false,
            on_open_change: Some(on_open_change.clone()),
            p { style: "margin:0", "Pressing the header asks the host to open it." }
        }
    }
}
```

Vue のブロックは意図的に 3 つの形すべてを示し、Rust のブロックは意図的にそうしません。`defaultOpen` と「パネルがフラグを所有する」はミラーが持たない状態なので、2 つ目の Rust のパネルは非制御のパネルのふりをせず、別のタイトルで制御された開閉の形を繰り返します。

本文のパディングと、それがクリップの上にない理由

本文のインセットは内側のラッパー（`hk-expansion-panel-content-inner`）にあり、グリッドのトラックがクリップする要素の上にはありません。これは見た目だけの話ではありません。パディングのあるグリッドの項目はゼロまで折りたためないので、その縦のパディングは `0fr` のトラックを生き延び、閉じたすべてのパネルのヘッダーの下に残りの帯として残ってしまいます。この構造が直す「折りたたまれたカードの下の妙なパディング」です。インライン方向のパディングはヘッダーと同じ（12px）なので、本文のテキストはタイトルに揃い、クリップ自体はパディングを持たないままです。

閉じた本文は、閉じるアニメーションが終わると `visibility: hidden` にも切り替わります。折りたたまれたパネルが、誰にも見えない内容へフォーカスの停止点やポインターの当たりを漏らさないようにするためです。`prefers-reduced-motion: reduce` ではシェブロン、本文、内容がトランジションを完全に落とすので、パネルはアニメーションせず即座に開閉します。

`disabled` はパネル全体を 55% まで淡くし、`data-disabled` を書き、ヘッダーに `aria-disabled` とネイティブの `disabled` を付けます。本文は今ある状態を保ち、押下は何かを emit する前に無視されます。

```hikari tsx
import { HkExpansionPanel } from "@celestia-island/hikari";
import { ref, type CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px", width: "320px" };
const hint: CSSProperties = { margin: "0", color: "#5b6472" };

export default {
  setup() {
    const open = ref(false);

    return () => (
      <div style={column}>
        <HkExpansionPanel title="Prose body" subtitle="padding belongs to the panel" modelValue={open.value} onUpdate:modelValue={(next: boolean) => { open.value = next; }}>
          <p style={hint}>Paragraphs, forms and tables all sit on the panel's own inset, so no consumer has to hand-pad a body.</p>
        </HkExpansionPanel>
        <HkExpansionPanel title="Advanced" modelValue={true} disabled>
          <p style={hint}>Disabled panels keep their state and cannot be folded.</p>
        </HkExpansionPanel>
      </div>
    );
  },
};
```

```hikari rust
let on_open_change = EventHandler::new(|_next: bool| {});

rsx! {
    div { style: "display:grid;gap:12px;width:320px",
        ExpansionPanel {
            title: "Prose body".to_string(),
            subtitle: Some("padding belongs to the panel".to_string()),
            open: true,
            on_open_change: Some(on_open_change.clone()),
            p { style: "margin:0;color:#5b6472", "Paragraphs, forms and tables all sit on the panel's own inset, so no consumer has to hand-pad a body." }
        }
        ExpansionPanel {
            title: "Advanced".to_string(),
            open: true,
            disabled: true,
            p { style: "margin:0;color:#5b6472", "Disabled panels keep their state and cannot be folded." }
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
| `modelValue` | `Boolean` | `undefined` | — |
| `defaultOpen` | `Boolean` | `false` | — |
| `title` | `String` | `""` | — |
| `subtitle` | `String` | `undefined` | — |
| `disabled` | `Boolean` | `false` | — |

**イベント**

| イベント | ペイロード |
| --- | --- |
| `update:modelValue` | `boolean` |
| `toggle` | `boolean` |

### Rust

**プロップ** — `ExpansionPanel`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `open` | `bool` | `false` | Controlled open state (Vue: `modelValue`; the uncontrolled seed is the host's job — see the header delta). |
| `title` | `String` | `""` | Header title (plain string; callers resolve i18n themselves, like Vue). |
| `subtitle` | `Option<String>` | `None` | Optional secondary header line. |
| `disabled` | `bool` | `false` | Disable the toggle (body stays in its current state). |
| `on_open_change` | `Option<EventHandler<bool>>` | `None` | Fired with the NEXT open state on a header press (Vue emits `update:modelValue` then `toggle`; the mirror folds both into one). |
| `title_slot` | `Option<Element>` | `None` | Title slot (wins over the `title` string, like Vue's slot precedence). |
| `subtitle_slot` | `Option<Element>` | `None` | Subtitle slot (wins over the `subtitle` string). |
| `action` | `Option<Element>` | `None` | Trailing action row; its clicks never toggle the panel. |
| `children` | `Element` | `(empty)` | — |

<!-- api:end -->

## アクセシビリティ

- ヘッダーの行全体が 1 つの `<button type="button">` なので、タイトル、補足、任意のアクションのスロットが一体として押されます。行で Enter か Space を押すとパネルが切り替わり、行のアクセシブル名はそのテキストの内容で、タイトルが先、補足が次です。
- `aria-expanded` はヘッダーにあり、どちらの形式でも状態に従います（`"true"` / `"false"`）。シェブロンは `aria-hidden` なので、回転は装飾であり、状態は属性から一度だけ通知されます。Rust ではヘッダーはネイティブの `<summary>` なので、ブラウザーは `<details>` 要素自身のセマンティクスから開いた状態を*追加で* アナウンスします。静的な埋め込みではユーザーの折りたたみで `aria-expanded` 属性は再同期されません（ネイティブの disclosure のアナウンスが権威です）が、ランタイムホストは再描画して再同期します。
- 本文は閉じているあいだ DOM に残り、CSS だけで隠されます（`grid-template-rows: 0fr` と `visibility: hidden` をクリップと内側のラッパーに）。`display: none` ではなく、取り除かれもしないので、読み上げのモードが隠れているが存在する箱をどう辿るかによって、内容は「飛ばされる」と「読み上げられる」のあいだのどこかに置かれます。閉じたパネルは存在しないものではなく、見えないものとして扱ってください。折りたたみに本文をアクセシビリティツリーの外に保つことを頼らないでください。
- `disabled` はヘッダーのボタンに `aria-disabled="true"` とネイティブの `disabled` の両方を書き、ヘッダーを Tab 順からも外します。無効なパネルはユーザーが発火を試せるエラーではなく、到達できないものです。Rust には `<summary>` 用の `disabled` 属性がありません。ミラーは `aria-disabled="true"` を書き、ラッパーに `data-disabled` を置き、`tabindex="-1"` でヘッダーを Tab 順から外します（フォーカスできない summary は Enter / Space で折りたためません。`pointer-events: none` だけではキーボードを決して止められません）。シートもポインターの押下を遮ります。
- アクションのスロットのラッパーはクリックの伝播を止めますが、ロールは加えません。その中のインタラクティブなコントロールは（`HkButton` のように）自身が本物のボタンでなければ、支援技術に名前なしでキーボードから到達できません。
- Rust のミラーも同じ描画マーカー（ラッパーの `data-open` / `data-disabled`、ヘッダーの `aria-expanded` と無効の属性）を emit します。両方が同じスタイルシートを描画するからです。違いは、フラグがホストから来ることと、要素が `<div>/<button>` ではなくネイティブの `<details>/<summary>` であることです。

## 関連コンポーネント

- [MenuSection](./menu-section.md) — キャプション付きの行の連なりで、本文を折りたたむのではなくメニューの中でグループ化するためのものです。
- [MenuActionItem](./menu-action-item.md) — パネルの本文がしばしば含むメニューの行です。
- [AdaptiveTabs](./adaptive-tabs.md) — 折りたたみ可能なペインを積み重ねる代わりにペインを入れ替えるタブの帯です。
- `HkSectionCard` — 何も折りたたまれないときの、カードの本文を持つタイトル付きのセクションです。
- `HkTabs` — 狭いビューポートで `HkAdaptiveTabs` が畳む帯です。
