---
title: 統計カード
icon: chart-column
component:
  layer: layer3
  group: page-scaffold
  order: 420
  vue: HkStatCard
  rust: StatCard
---

# StatCard

`HkStatCard` は管理画面の統計グリッドのセル 1 つ分で、ラベル、見出しの数値、任意の詳細行からなり、ファミリー共通のカード面に包まれます。ダッシュボードの行の最小単位なので、控えめに徹します。`plain` のカードはラベルの隣の色付きドットで健康状態を示し、テキストの色を変えることは決してありません。

その面を共有し、数値の見せ方だけが異なる形が 4 つあります。`plain`（既定。テキスト中心）、`chip`（値とラベルの隣に色調付きのアイコンチップ）、`ring`（値を内側に持つ 1 本の使用率リング）、`bar`（ラベル＋値の行の下の色調付きプログレスバー）です。件数には `plain`、数値が既知の最大値に占める割合なら `ring` か `bar`、アイコンの行を一目で読ませたいなら `chip` を使ってください。

- 時系列はチャートであって統計のセルではありません。統計カードが 1 つの数値を述べるだけなのに対し、`BarChart` / `TrendChart` はデータの形を描きます。
- 数値のない状態表示は `StatusPill`、タイトル・本文・フッターを持つカードは `SectionCard` です。
- Rust 形式の `StatCard` は同じコンポーネントで、同じクラス、同じシート、同じ色調パレットを使います。文書化された差分は「2 つの形式の差分」に列挙しています。

## インポート

```tsx
import { HkStatCard, type StatTone, type StatVariant } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // StatCard, StatTone, StatVariant
use hikari_components::prelude::*; // StatCardProps, MdiIcon, rsx!, VNode
```

`HkStatCard` は `defineComponent` で、そのモジュールは `statToneColor` ヘルパーと `StatTone` / `StatVariant` の別名もエクスポートします。バレルはそのコンポーネントを `HkStatCard` と旧名の `HStatCard` の両方の名前で、2 つの型別名を `StatTone` / `StatVariant` として再エクスポートします。Rust 形式は通常の関数 `StatCard(StatCardProps { … })` で、`StatTone` と `StatVariant` はクレートのルートにあり、プレリュードには**入っていません**。そのためそれらを名指すホストは `hikari_components::*` からインポートします（上のブロックではそうしています）。

## 4 つの形

`variant` が形を選び、カードの他の部分は変わりません。`plain` は `.hk-stat-card-head` の行（ラベル＋ドット）、値、ヒントの順に描画します。`chip` は `.hk-stat-card-chip-body` を描画し、任意のアイコンチップ、値とラベルの積み、任意の `aside` スロットを置きます。`ring` は 104px 固定・線幅 7px の `HkGaugeRing` を描画して値を（`unit` とともに）中央に置き、その後に 13px のアイコンを載せられるラベルの行が続きます。`bar` はラベル＋値の頭の行を、サイズ `xs` の `HkProgressBar`（セグメント 1 本分の幅）の上に描画します。

`tone` は 4 つすべてで共有され、既定は `muted` です。パレットは `statToneColor(tone)` としてエクスポートされるので、隣接する装飾が対応表を再宣言せずにカードと正確に色を揃えられます。Rust の対応物は `StatTone::color()` で、6 つの値は同一です。

```hikari tsx
import { HkStatCard } from "@celestia-island/hikari";
import { Cpu, Server } from "lucide-vue-next";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "12px", width: "460px" };

export default () => (
  <div style={frame}>
    <HkStatCard label="Hub health" value="2/2" tone="success" hint="entelecheia / arona" />
    <HkStatCard variant="chip" icon={Server} tone="info" label="Running" value={3} />
    <HkStatCard variant="ring" tone="success" pct={37.5} value="38%" unit="cores" icon={Cpu} label="Cores" hint="12 / 32 · monthly" />
    <HkStatCard variant="bar" tone="warning" pct={72} label="Storage" value="72%" hint="47 / 65 GB" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;width:460px",
        StatCard { label: "Hub health".to_string(), value: "2/2".to_string(), tone: StatTone::Success, hint: Some("entelecheia / arona".to_string()) }
        StatCard { variant: StatVariant::Chip, icon: Some(MdiIcon::Check), tone: StatTone::Info, label: "Running".to_string(), value: "3".to_string() }
        StatCard { variant: StatVariant::Ring, tone: StatTone::Success, pct: Some(37.5), value: "38%".to_string(), unit: Some("cores".to_string()), icon: Some(MdiIcon::Check), label: "Cores".to_string(), hint: Some("12 / 32 · monthly".to_string()) }
        StatCard { variant: StatVariant::Bar, tone: StatTone::Warning, pct: Some(72.0), label: "Storage".to_string(), value: "72%".to_string(), hint: Some("47 / 65 GB".to_string()) }
    }
}
```

どちらのカードも同じ 4 つの形ですが、**アイコンは両者の分かれ目**です。Vue はコンポーネントの参照を取り（`icon={Server}`、`chip` では 16px、`ring` では 13px で描画）、ミラーは型付きの `Option<MdiIcon>` を取ります。2 つのアイコンセットはあまり重なっていません。同梱の lucide のセットには `server` や `hard-drive` の字形がないので、上の Rust のカードは TSX のカードがサーバーと CPU を載せている場所にチェックマークを載せています。Rust のアイコンは Vue 側で使った lucide の名前を写すのではなく、`MdiIcon` の名前の一覧（各名前は 1 つの lucide 字形を描く Display 文字列です）から選んでください。

## 値、パーセント、ヒントの行

`value` は Vue 側では `String | Number`、ミラーでは素の `String` です。カードは決して整形しないので、桁区切りや単位が欲しいホストは文字列に書き込みます。`pct` は `ring` と `bar` にだけ伝わり、`clampPct`（ミラーでは `stat_clamp_pct`）によって **0〜100 に丸められます**。`null` / `undefined` は 0 に丸まるので、`pct` のないバーは消えるのではなく空のトラックを描画します。

`hint` は値の下の詳細行です。`.hk-stat-card-hint` として描画され、要素の `title` にもなりますが、両側とも守る例外が 1 つあります。`chip` ではヒントに `title` 属性が**付きません**（ブラウザのツールチップが可視の行を繰り返さないようにするため）。一方 `ring` と `bar` はそれぞれ独自の詳細用の修飾子クラス（`hk-stat-card-ring-detail`、`hk-stat-card-bar-detail`）を追加します。`hint` がなければヒントのノードはまったく描画されません。

```hikari tsx
import { HkStatCard } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "12px", width: "340px" };

export default () => (
  <div style={frame}>
    <HkStatCard variant="bar" label="Memory" value="84%" pct={84} tone="error" hint="13.4 / 16 GB" />
    <HkStatCard variant="bar" label="Queue" value="0" pct={0} tone="muted" hint="idle" />
    <HkStatCard variant="bar" label="Disk" value="over" pct={140} tone="warning" hint="clamped to 100%" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;width:340px",
        StatCard { variant: StatVariant::Bar, label: "Memory".to_string(), value: "84%".to_string(), pct: Some(84.0), tone: StatTone::Error, hint: Some("13.4 / 16 GB".to_string()) }
        StatCard { variant: StatVariant::Bar, label: "Queue".to_string(), value: "0".to_string(), pct: Some(0.0), tone: StatTone::Muted, hint: Some("idle".to_string()) }
        StatCard { variant: StatVariant::Bar, label: "Disk".to_string(), value: "over".to_string(), pct: Some(140.0), tone: StatTone::Warning, hint: Some("clamped to 100%".to_string()) }
    }
}
```

3 番目のバーは丸めが目に見える例です。`pct: 140` はトラックを塗り切ります。`-5` が空のトラックを描くのとちょうど同じです。ここでの `hint` は*自由なテキスト*であり、`pct` から導かれないことに注意してください。ヒントが「72%」で `pct` が 40 のカードは、40% のバーを描きます。両者はホスト側で揃えておいてください。カードは揃えてくれません。

## スロット、ドリルスルー、クリック可能なカード

3 つの Vue スロットがカードを飾り、ミラーは同じ 3 つを `Option<Element>` のプロップとして取ります。`aside`（`chip` のみ。値の積みの隣に来る末尾の要素で、階層バッジや差分に使います）、`footer`（ヒントの下の自由な行。すべての変種）、`action`（ヒントの行の末尾端、カードの右下隅に固定される隅の手段で、典型的にはアイコンボタン）です。`action` スロットは `.hk-stat-card-action` で包まれ、そのクリックハンドラーが `stopPropagation` を呼ぶので、アクションボタンが `clickable` なカードのクリックを二重に発火させることはありません。

`clickable` はカード全体をボタンに変えます。ルートが `role="button"` と `tabindex="0"` を獲得し、クリックで `click` を発火し、カード自体での Enter / Space は `preventDefault` の後に同じイベントを発火します。カード**内部**のフォーカス可能な要素からバブルしてくるキーイベントは無視されます（`e.target !== e.currentTarget`）。そのため `aside` のボタンを、カードのドリルスルーも同時に起こさずに起動できます。

```hikari tsx
import { HkStatCard, HkIconButton } from "@celestia-island/hikari";
import { MoreHorizontal } from "lucide-vue-next";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "300px" };

export default () => (
  <div style={frame}>
    <HkStatCard
      label="Deploys today"
      value={17}
      tone="info"
      hint="last 12:04"
      clickable
      onClick={() => { void 0; }}
    >
      {{
        action: () => (
          <HkIconButton size={24} variant="ghost" aria-label="Customize card">
            {{ icon: () => <MoreHorizontal size={14} /> }}
          </HkIconButton>
        ),
        footer: () => <span>+3 vs. yesterday</span>,
      }}
    </HkStatCard>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:300px",
        StatCard {
            label: "Deploys today".to_string(),
            value: "17".to_string(),
            tone: StatTone::Info,
            hint: Some("last 12:04".to_string()),
            clickable: true,
            action: Some(rsx! {
                button { "⋯" }
            }),
            footer: Some(rsx! {
                span { "+3 vs. yesterday" }
            }),
        }
    }
}
```

Rust のカードは **`role="button"`、`tabindex="0"` で、`aria-label` なしで描画されます**。これは設計上の選択ではなく不具合です。そのボタンのアクセシブル名はカードの中に入ったテキストそのものなので、スクリーンリーダーはラベル、値、ヒントを続けて読み上げ、カードが*何を*するのかを述べません。Vue にも同じ欠落があり、`aria-label` も `aria-labelledby` も設定しません。そのため「クリック可能なカード」はホストが名前を与える必要のあるコントロールとして扱い、アクセシビリティのセクションを参照してください。

このページに関わる、より小さな差分が 2 つあります。

- `padding` はカードに `--hk-pad` カスタムプロパティを 1 つ書き込み、共有の内側余白をカードごとに上書きできるようにします（Vue は `none` / `xs` / `sm` / `md` / `lg`、未設定なら従来の内側余白）。ミラーにも同じプロップがありますが、その型は `HkPad` です。これは `hikari_components::utils` の列挙型で、クレートのルートからもプレリュードからも再エクスポートされていないので、ミラーの `padding` に届くのは `let` 文レベルのインポートを書くか、型の自前のコピーに頼るホストだけです。
- **[D]** Vue の `action` スロットはホストが渡したときだけ存在し、`action` がなければヒントはそのまま描画されます。ミラーは `action` が `Some` のときだけヒントを `.hk-stat-card-foot[data-has-action]` で包み、しかも Vue と違って `action` があって `hint` がないときにもその foot ラッパーを出します。そのため 2 つの DOM は、両方のスロットが埋まっているときと両方が空のときには一致し、その 1 つの境界の場合だけ異なります。

<!-- api:start -->
## API

### Vue

**プロップ**

| 名前 | 型 | デフォルト | 必須 |
| --- | --- | --- | --- |
| `variant` | `String as PropType<StatVariant>` | `"plain"` | — |
| `padding` | `String as PropType<HkPad>` | `undefined` | — |
| `label` | `String` | — | ✓ |
| `value` | `[String, Number]` | — | ✓ |
| `tone` | `String as PropType<StatTone>` | `"muted"` | — |
| `hint` | `String` | `undefined` | — |
| `clickable` | `Boolean` | `false` | — |
| `icon` | `[Object, Function] as PropType<Component>` | `undefined` | — |
| `pct` | `Number` | `undefined` | — |
| `unit` | `String` | `undefined` | — |

**イベント**

| イベント | ペイロード |
| --- | --- |
| `click` | <code>MouseEvent &#124; KeyboardEvent</code> |

### Rust

**プロップ** — `StatCard`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `variant` | `StatVariant` | `StatVariant::Plain` | — |
| `padding` | `Option<HkPad>` | `None` | Shared container-padding override (`--hk-pad`). |
| `label` | `String` | `""` | — |
| `value` | `String` | `""` | The headline value (Vue: <code>string &#124; number</code>). |
| `tone` | `StatTone` | `StatTone::Muted` | — |
| `hint` | `Option<String>` | `None` | — |
| `clickable` | `bool` | `false` | Whole-card click (drill-through). |
| `icon` | `Option<MdiIcon>` | `None` | chip/ring: the leading glyph (Vue passes a component). |
| `pct` | `Option<f64>` | `None` | ring/bar: gauge percentage (clamped to 0–100). |
| `unit` | `Option<String>` | `None` | ring: the unit rendered inside the ring under the value. |
| `onclick` | `Option<EventHandler<MouseEvent>>` | `None` | Fired on a clickable card (click or Enter/Space). |
| `action` | `Option<Element>` | `None` | The `action` slot: a corner affordance in the hint row. |
| `footer` | `Option<Element>` | `None` | The `footer` slot: free-form row under the hint. |
| `aside` | `Option<Element>` | `None` | The `aside` slot (chip variant only). |

<!-- api:end -->

## アクセシビリティ

- どのカードも**テキストの集まり**で、ランドマークではありません。ラベルは `<span>`、値は `<div>` で、どこにも見出しのレベルがありません。そのため 10 枚のカードのグリッドはアウトラインに何も追加しません。グリッドを領域としてナビゲート可能にする必要があるなら、ホストがそれを名前付きの `section` で包みます。
- 健康状態の信号は `aria-hidden="true"` の色付きドットで、色調（`success` / `warning` / `error` など）は**どこにも読み上げられません**。色調が意味を持つカードは、その意味をラベルかヒントに入れる必要があります（「Hub health — degraded」など）。そうしないと、スクリーンリーダーの利用者は中立な「2/2」を読むだけです。
- chip と ring のアイコンは両側とも装飾です（包む span に `aria-hidden="true"`）。そのためアイコンが何かのアクセシブル名になることはありません。
- `clickable` はルートを `tabindex="0"` を持つ `role="button"` にします。Enter と Space で起動し、入れ子のフォーカス可能な要素の中で押されたキーはその要素に任されます。**どちらの実装もボタンに名前を付けません**。ルートに `aria-label` も `aria-labelledby` も `aria-describedby` もないので、計算される名前はカードのテキストをすべて連結したものになります。カードのラベルと値がアクションとして読めないなら（「Deploys today 17 last 12:04」など）、文を完成させる `footer` か `hint` を渡してください。ライブラリの内側からこれを直すことはできません。
- `action` スロットのラッパーはクリックの伝播を止めますが、それ自体はフォーカスの対象ではなく、ホストがその中に置くボタンが自分の名前を持ち込みます。そのボタンは、クリック可能なカードの中でカードの起動と兼ねていない唯一の部分です。
- `hint` は `title` も兼ねるので、ポインターのホバーでは到達できますがキーボードのフォーカスでは到達できません。`plain` / `ring` / `bar` では同じテキストが画面にも表示されるので、誰にとっても読める状態が保たれます。`chip` ではヒントが `title` を持ちませんが、それは意図的で、テキストが画面にあるので失うものはありません。

## 関連コンポーネント

- [Tabs](./tabs.md) — 統計グリッドをよく絞り込むための帯で、ダッシュボードのヘッダーでこれらのセルと対になるピルの装飾です。
