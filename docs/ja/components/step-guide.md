---
title: ステップガイド
icon: book-open
component:
  layer: layer3
  group: onboarding-system
  order: 340
  vue: HStepGuide
  rust: StepGuide
---

# StepGuide

`HStepGuide` は大きな図版付きのステップ一覧で、ハードウェアが関わるフロー向けの「いま物理的に何をするのか」を見せる面です。各ステップは角の丸いカードで、カードの面に大きく図版、その下に短い命令形のタイトルと 1 行の説明があり、順序番号がカードの外側の角に固定されます。ステップの id を `doneIds` に渡すと、順序番号がチェックに置き換わり、カードに成功時の縁取りが付きます。そのためこのガイドはフローが進むにつれてチェックリストも兼ねます。

- あるステップに*絵*が必要なときに使います。ケーブルを差す、ボタンを押さえる、ポートを指し示す、などです。図版のないフローでは、`HkSteps` と `HkStepper` のほうが小ぶりな面です。
- 向きはビューポートではなく**利用可能な幅**に従います。このガイドは自身のコンテナクエリのルートなので、幅の広いホストではカードを横に並べ、隣り合うステップの間をシェブロンでつなぎ、幅が足りなくなって初めて縦に積みます。`layout="grid"` にすると、代わりに自動詰めのグリッドとして折り返します。
- ここに記述されているステップはデータであり、ウィザードではありません。何かが勝手に進むことも、フォーカスが閉じ込められることもありません。

## インポート

```tsx
import { HStepGuide, type StepGuideItem } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // StepGuide, StepGuideItem, StepGuideLayout
use hikari_components::prelude::*; // StepGuideProps, rsx!, VNode
```

Rust 形式は通常の関数 `StepGuide(StepGuideProps { … })` です。Vue 側の綴りに注意してください。バレルはこのコンポーネントを **`HStepGuide`** としてエクスポートしており、`HkStepGuide` ではありません。`import { HkStepGuide }` は現在 `TS2724` になりますが、背後のファイルは `HStepGuide.tsx` です。どちらの側でも `items` が空なら**何も描画しません**。Vue は `null` を返し、ミラーは空の vnode を返すので、準備できていないガイドがページに隙間を残すことはありません。`rsx!` の中ではどのプロップも省略でき、Vue と同じ既定値になります。

## ステップ、図版、順序番号

ステップは `{ id, title, description?, icon?, image?, alt? }` です。`id` は安定したキー、`title` は命令形の行、`description` は任意で、**空文字列なら両側ともまったく行を描画しません**（JS の真偽判定を意図的にミラーしています）。`icon` と `image` の両方が指定されたときは `icon` が優先されます。

図版のレーンは意図的に寛容です。`icon` はコンポーネント（lucide のグリフか自作の SVG コンポーネント）、`image` はビットマップやスクリーンショットの URL で、どちらもないとき図版の枠は `aria-hidden` になります。テキストだけのステップからなるガイドも正しく、番号付きのカード一覧として読めるだけです。

```hikari tsx
import { HStepGuide, type StepGuideItem } from "@celestia-island/hikari";

const items: StepGuideItem[] = [
  { id: "cable", title: "Unplug the board", description: "Leave the SD card in place." },
  { id: "button", title: "Hold the button", description: "Keep it pressed while you reconnect the cable." },
  { id: "write", title: "Write the image", description: "Release once the progress bar starts." },
];

export default () => (
  <div style={{ width: "760px" }}>
    <HStepGuide items={items} title="Flashing a board" />
  </div>
);
```

```hikari rust
let items = vec![
    StepGuideItem {
        id: "cable".to_string(),
        title: "Unplug the board".to_string(),
        description: Some("Leave the SD card in place.".to_string()),
        ..Default::default()
    },
    StepGuideItem {
        id: "button".to_string(),
        title: "Hold the button".to_string(),
        description: Some("Keep it pressed while you reconnect the cable.".to_string()),
        ..Default::default()
    },
    StepGuideItem {
        id: "write".to_string(),
        title: "Write the image".to_string(),
        description: Some("Release once the progress bar starts.".to_string()),
        ..Default::default()
    },
];
rsx! {
    div { style: "width:760px",
        StepGuide { items, title: Some("Flashing a board".to_string()) }
    }
}
```

**[D]** Rust の `title` は `Option<String>` で、ミラーも空の見出しを拒否するので、`title: Some("")` と `None` は同じものを描画します。Vue の `props.title &&` ガードに忠実です。`alt` も同じ規則で、`None` はステップの title にフォールバックし、`Some("")` は空の alt のままです。

## 完了状態とチェックリストとしての読み方

`doneIds` は id のリストで、ステップごとのフラグではありません。ステップはその id がリストにあれば完了で、チェックのグリフはどちらの側でもバイト単位で同一の `<svg>` です。完了したカードも説明と図版を保ちます。変わるのは順序番号だけで、シートが成功の縁取りを加えます。そのため終わったフローも、何をしたかの記録として読めます。

進捗カウンターも「現在のステップ」という状態もありません。ガイドは一覧と完了した id の集合を提示するだけです。「ここにいる」というスタイルが必要なフローは、現在のステップの `description` に別の文を渡すか、ガイドの `title` を活用してホスト側で実現します。

```hikari tsx
import { HStepGuide, type StepGuideItem } from "@celestia-island/hikari";
import { ref } from "vue";

const items: StepGuideItem[] = [
  { id: "pick", title: "Pick a board", description: "Choose the device you want to flash." },
  { id: "write", title: "Write the image", description: "Hold the button while plugging the cable in." },
  { id: "verify", title: "Verify" },
];

const done = ref<string[]>(["pick"]);

export default () => (
  <div style={{ display: "grid", gap: "12px", width: "560px" }}>
    <HStepGuide items={items} doneIds={done.value} title="Install" />
    <button
      type="button"
      onClick={() => {
        const pending = items.filter((item) => !(done.value ?? []).includes(item.id));
        const next = pending[0];
        done.value = next ? [...(done.value ?? []), next.id] : [];
      }}
    >
      Mark next step done
    </button>
  </div>
);
```

```hikari rust
let items = vec![
    StepGuideItem {
        id: "pick".to_string(),
        title: "Pick a board".to_string(),
        description: Some("Choose the device you want to flash.".to_string()),
        ..Default::default()
    },
    StepGuideItem {
        id: "write".to_string(),
        title: "Write the image".to_string(),
        description: Some("Hold the button while plugging the cable in.".to_string()),
        ..Default::default()
    },
    StepGuideItem {
        id: "verify".to_string(),
        title: "Verify".to_string(),
        description: None,
        ..Default::default()
    },
];
rsx! {
    div { style: "width:560px",
        StepGuide {
            items,
            done_ids: vec!["pick".to_string()],
            title: Some("Install".to_string()),
        }
    }
}
```

## レイアウトと、ミラーがホストに委ねるもの

`layout` は `list`（既定。幅に応じたカードを並べ、隣り合うステップの間にシェブロンを置く）または `grid`（自動詰めのグリッド。順序ではなく参照用の一覧に向く）です。選択は `data-layout` として書き出され、見た目はすべて CSS なので、どちらの形式も同じ属性を運び、あとはシートが担います。

構造上の唯一の違いは図版のスロットです。Vue は `h(item.icon, { class: "hk-step-guide-art-svg" })` を呼ぶので、`icon` として渡したコンポーネントはシートの 68% サイズ指定クラスをそのまま受け取ります。Rust は `item.icon: Option<Element>` に**組み立て済みの vnode** を取り、vnode にクラスを注入することはできません。そのサイズ指定が欲しい Rust ホストは、グリフを自分でクラス付きに組み立てます（`Icon` か inner-html ホストが想定される形です）。`.hk-step-guide-art-svg` フックは純粋な CSS のままで、ミラーは Vue が出荷していないラッパー枠を追加しません。

```hikari tsx
import { HStepGuide, type StepGuideItem } from "@celestia-island/hikari";
import { Cable, HardDriveDownload, ShieldCheck } from "lucide-vue-next";

const items: StepGuideItem[] = [
  { id: "connect", title: "Connect", description: "USB-C into the debug port.", icon: Cable },
  { id: "flash", title: "Flash", description: "Pick the image and press write.", icon: HardDriveDownload },
  { id: "check", title: "Check", description: "Boot once before you close the case.", icon: ShieldCheck },
];

export default () => (
  <div style={{ display: "grid", gap: "24px", width: "720px" }}>
    <HStepGuide items={items} layout="list" title="List layout" />
    <HStepGuide items={items} layout="grid" title="Grid layout" />
  </div>
);
```

```hikari rust
let items = vec![
    StepGuideItem {
        id: "connect".to_string(),
        title: "Connect".to_string(),
        description: Some("USB-C into the debug port.".to_string()),
        ..Default::default()
    },
    StepGuideItem {
        id: "flash".to_string(),
        title: "Flash".to_string(),
        description: Some("Pick the image and press write.".to_string()),
        ..Default::default()
    },
    StepGuideItem {
        id: "check".to_string(),
        title: "Check".to_string(),
        description: Some("Boot once before you close the case.".to_string()),
        ..Default::default()
    },
];
rsx! {
    div { style: "display:grid;gap:24px;width:720px",
        StepGuide { items: items.clone(), layout: StepGuideLayout::List, title: Some("List layout".to_string()) }
        StepGuide { items, layout: StepGuideLayout::Grid, title: Some("Grid layout".to_string()) }
    }
}
```

Rust のカードはグリフを意図的に何も出荷していません。`MdiIcon` のセットにはダウンロードやケーブルの項目がなく、でっち上げたものは上の lucide の 3 つとは別の絵になってしまうからです。`data-layout` の違いは図版なしでも十分に分かります。リストはシェブロンで折り返し、グリッドは行を埋めます。

<!-- api:start -->
## API

### Vue

**プロップ**

| 名前 | 型 | デフォルト | 必須 |
| --- | --- | --- | --- |
| `items` | `Array as PropType<StepGuideItem[]>` | — | ✓ |
| `doneIds` | `Array as PropType<string[]>` | `() => []` | — |
| `layout` | <code>String as PropType&lt;"list" &#124; "grid"&gt;</code> | `"list"` | — |
| `title` | `String` | `undefined` | — |

### Rust

**プロップ** — `StepGuide`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `items` | `Vec<StepGuideItem>` | `[]` | The steps in render order (Vue: `items`, required there; the Rust default renders NOTHING, exactly like Vue's empty-array `null`). |
| `done_ids` | `Vec<String>` | `[]` | Steps whose ids appear here render as completed (check, success edge) so the guide doubles as a checklist. |
| `layout` | `StepGuideLayout` | `StepGuideLayout::List` | Width-responsive flow cards (default) or an auto-fill card grid. |
| `title` | `Option<String>` | `None` | Section heading above the steps. |

<!-- api:end -->

## アクセシビリティ

- ステップは本物の `<ol>` なので、スクリーンリーダーは「3 項目」と各カードの位置を読み上げます。順序番号が視覚専用なのは、一覧上の位置を繰り返しているという意味にとどまりません。`data-done` のチェックがそれを `aria-hidden` のグリフに置き換えるので、完了したステップはマークアップだけからは完了として読み上げられません。
- チェックのグリフは両側とも `aria-hidden="true"` です。「完了」を伝える必要があるなら、ステップ自身のテキストか、隣接する状態の語で述べてください。
- 図版の枠が `aria-hidden="true"` なのは、ステップに図版がまったくないときだけです。`<img>` は `alt`（既定では `alt ?? title`）を持ち、コンポーネントのアイコンはそのまま描画されるので、装飾的であるか自分で名前を持つべきです。
- `title` の見出しは `h4` なので、ガイドがすでに `h1`–`h3` を持つページの中で使われることを前提にしています。ページの最上部に置くガイドは、その前に自前の見出しが欲しくなります。
- ガイドの中でインタラクティブなものはなく、フォーカスを取るものもありません。「完了にする」操作はホストのボタンです（第 2 セクションを参照）。カードはその役割ではありません。

## 関連コンポーネント

- [UserGuide](./user-guide.md) — ガイドツアーのオーバーレイで、両半分にミラーされ（`HkUserGuide` / `UserGuide`）、役割の異なる別のコンポーネントです。
