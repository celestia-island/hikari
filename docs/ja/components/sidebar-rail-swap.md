---
title: SidebarRailSwap サイドバーレール切替
icon: arrow-left-right
component:
  layer: layer2
  group: navigation
  order: 60
  vue: HkSidebarRailSwap
  rust: SidebarRailSwap
---

# SidebarRailSwap

`HkSidebarRailSwap` は折りたたみ可能なサイドバーのコンテンツの受け渡しです。サイドバー本体の 2 つの密度、アイコンレールと全幅の列を渡すと、不透明度のディゾルブで入れ替え、各世代をそれぞれの幅に固定します。手作りのレールが持っていた欠陥をふさぐものです。パネルの `width` がアニメーションする一方で密度は瞬時に変わるため、1 つのマウントされた本体がアニメーション中の幅で再レイアウトされ、展開時には全幅の行がまだ 56px のパネルへ押し込まれ、折りたたみ時にはまだ広いパネルから滑り出ていました。

- 入れ替えはレール機能のコンテンツ側の半分です。それを駆動するホバートグルは [SidebarRailToggle](./sidebar-rail-toggle.md) で、入れ替えが入るべきクリップ用のコンテナはレールホストの `.hk-sidebar-rail-clip` です（下のホスト契約を参照）。[Sidebar](./sidebar.md) は `collapsible` のときに両方をマウントするので、これを手で組み立てるのは独自のホストだけです。
- 幅を伴わずにその場で入れ替わる 2 つのビューには、下にあるディゾルブ `HkCrossfade` を使います。このコンポーネントは 2 つ目のフェードを発明するのではなく、それを合成しています。
- セクションが 1 つの列の中でヘッダーに折りたたまれるサイドバーは、密度の切り替えではなくアコーディオンです。このコンポーネントはある本体を別の本体に交換するだけです。

## インポート

```tsx
import { HkSidebarRailSwap } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // SidebarRailSwap, SidebarRailSwapProps
use hikari_components::prelude::*; // rsx!, VNode, EventHandler
```

Rust の形は通常の関数 `SidebarRailSwap(SidebarRailSwapProps { … })` です。`rsx!` の中ではどのプロップも省略でき、省略した `rail` は `false`、幅の既定は `56px` / `280px` で、Vue の既定とまったく同じです。Rust の形の入れ替えは自走ではなく**制御**型です。ディゾルブを望むホストは `phase` / `previous` / `previous_key` を自分の状態機械へ渡します（最後の節を参照）。

## 2 つの世代、1 つのディゾルブ

`rail` はどちらの世代が舞台に載るかを選びます。`true` はアイコンレール（折りたたまれた密度）、`false` は全幅のサイドバーで、ピークも含みます。世代は `data-crossfade-key` が `"rail"` か `"full"` であるキー付きの項目の内側に描画され、レールの世代だけが `data-rail="true"` を持ちます。密度の姿はそのラッパーに限定してください。入れ替えのルートには絶対に付けないでください。ホストレベルの属性は状態とともに反転し、ディゾルブ中に凍結された退出コピーまで再スタイルしてしまいます。

幅は不透明な CSS 文字列で、世代にインラインで固定されます。未設定なら `56px` / `280px` が使われ、`var()` 参照はそのまま通るので、トークンでパネル幅を再調整するホストは同じトークンを渡すだけで済みます。入れ替えにはパネルが実際に落ち着く幅を渡してください。スタイルシートは入れ替えを最も広い世代に合わせて縮めるので、「元のコンテンツ幅」の保証がフレームごとの計算ではなく構造になるのです。

下の TSX のサンプルはチェックボックスから `rail` を駆動するので、入れ替えを観察できます。Rust のサンプルは落ち着いた 2 つの状態を並べたもので、スナップショットはイベントハンドラーを走らせないからです。

```hikari tsx
import { ref } from "vue";
import { HkSidebarRailSwap } from "@celestia-island/hikari";
import { HkCheckbox } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stage: CSSProperties = {
  display: "flex",
  alignItems: "flex-start",
  gap: "16px",
  borderRadius: "12px",
  overflow: "hidden",
  background: "#eef2f7",
  padding: "8px",
};
const railLabel: CSSProperties = { fontSize: "12px" };
const fullLabel: CSSProperties = { fontSize: "12px", whiteSpace: "nowrap" };

export default () => {
  const rail = ref(false);
  return (
    <div style={stage}>
      <HkSidebarRailSwap rail={rail.value} railWidth="56px" expandedWidth="200px">
        {rail.value ? <span style={railLabel}>Rail body</span> : <span style={fullLabel}>Full sidebar body</span>}
      </HkSidebarRailSwap>
      <HkCheckbox modelValue={rail.value} onUpdate:modelValue={(v: boolean) => { rail.value = v; }} label="Collapsed" />
    </div>
  );
};
```

```hikari rust
rsx! {
    div { style: "display:flex;align-items:flex-start;gap:16px;border-radius:12px;overflow:hidden;background:#eef2f7;padding:8px",
        SidebarRailSwap {
            rail: true,
            rail_width: "56px".to_string(),
            expanded_width: "200px".to_string(),
            span { style: "font-size:12px", "Rail body" }
        }
        SidebarRailSwap {
            rail: false,
            rail_width: "56px".to_string(),
            expanded_width: "200px".to_string(),
            span { style: "font-size:12px;white-space:nowrap", "Full sidebar body" }
        }
    }
}
```

## ホストとの契約

入れ替えは、自身のものではなくレール一族の共有スタイルシートに属する 2 つのクラスを emit します。`hk-sidebar-rail-swap` はディゾルブのルートに、`hk-sidebar-rail-generation` は本体を包みます。どちらもここでは宣言されていません。Vue のコンポーネントは形状のために `HkSidebarRail.scss` をインポートし、独自のスタイルシートは出荷せず、Rust のミラーも同じ理由で `styles()` が空です。そこから 2 つのルールが導かれ、ホストはその両方を守らなければなりません。

- 入れ替えは `.hk-sidebar-rail-clip` の**直接の子**でなければなりません。スタイルシートのサイズ設定ルールは子結合子で、1 段深く入れ子になった入れ替えはフレックスのトラックを得られず、クリップする列の中でコンテンツ幅まで潰れます。
- クリップには祖先として `.hk-sidebar-rail-host` が必要で、パネル幅とレールのトークンを持つのがこれです。

下はその構造の縮図です。クリップには 120px の窓が与えられ、内側の各世代はそれぞれの幅に固定される（レールは `56px`、全幅は `200px`）ので、クリップが切り取るものがあります。Rust のサンプルは両方の世代をその 1 つのクリップに並べて描画します。`rsx!` は要素の内側でホストの変数で分岐できず、`let` もその中には置けないので、2 つの本体は `rsx!` の前に組み立てられます。

```hikari tsx
import { ref } from "vue";
import { HkSidebarRailSwap } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const clip: CSSProperties = { width: "120px", overflow: "hidden", background: "#eef2f7" };
const host: CSSProperties = { display: "flex", flexDirection: "column", gap: "4px", padding: "8px" };
const railLabel: CSSProperties = { fontSize: "12px" };
const fullLabel: CSSProperties = { fontSize: "12px", whiteSpace: "nowrap" };

export default () => {
  const rail = ref(true);
  return (
    <div class="hk-sidebar-rail-host" style={host}>
      <div class="hk-sidebar-rail-clip" style={clip}>
        <HkSidebarRailSwap rail={rail.value} railWidth="56px" expandedWidth="200px">
          <span style={rail.value ? railLabel : fullLabel}>{rail.value ? "A" : "Accounts"}</span>
        </HkSidebarRailSwap>
      </div>
      <button type="button" onClick={() => { rail.value = !rail.value; }}>
        {rail.value ? "Expand" : "Collapse"}
      </button>
    </div>
  );
};
```

```hikari rust
let rail_body: Element = rsx! { span { style: "font-size:12px", "A" } };
let full_body: Element = rsx! { span { style: "font-size:12px;white-space:nowrap", "Accounts" } };
rsx! {
    div { class: "hk-sidebar-rail-host", style: "display:flex;flex-direction:column;gap:4px;padding:8px",
        div { class: "hk-sidebar-rail-clip", style: "width:120px;overflow:hidden;background:#eef2f7",
            SidebarRailSwap {
                rail: true,
                rail_width: "56px".to_string(),
                expanded_width: "200px".to_string(),
                {rail_body}
            }
            SidebarRailSwap {
                rail: false,
                rail_width: "56px".to_string(),
                expanded_width: "200px".to_string(),
                {full_body}
            }
        }
    }
}
```

## 切り替えのコストと、2 つの形の違い

各切り替えは、タブパネルの入れ替えと同じように、**入ってくる世代を新しくマウントします**。スクロールされた本体は入ってくるコピーが先頭から始まり、スロット内の非制御の状態は引き継がれません。切り替えを越えて状態を残す必要があるホストは、スロット内のインスタンス ref に保つのではなく、入れ替えの上へ持ち上げます（provide / inject のストアなど）。メニュー自身の折りたたみ状態は文書化された例外で、このコンポーネントの仕業ではありません。レールのシェルがそれを入れ替えの上に保ちます。

フォーカスももう 1 つのコストです。ディゾルブが終わると退出する世代は `inert` と `aria-hidden` を付けてアンマウントされるので、フォーカスされていた子孫はブラーされます。レールキット自身の閉じる経路はフォーカスをトグルへ渡しますが、独自の閉じる経路を駆動するホストはその受け渡しを自分で負います。ディゾルブが走っている間は両方の世代が画面にあり、退出する方はポインターイベントを落とします。

アイコンの飛翔レイヤー、つまりアイコンが展開時の位置からレールの列へ滑り込むものは、`useRailIconFlight` による Vue 側だけの機能です。入れ替え自身のプロップには含まれず、参加するアイコンは（メニューが付与する）`data-flip-icon="<row key>"` を持たなければなりません。**[D]** Rust のミラーは飛翔の語彙とそのタイミング計算（`RAIL_FLIP_ICON_ATTR`、`rail_flight_window_ms`、`rail_flight_sweep_ms` など）を宣言していますが、飛翔は出荷していません。出荷される成果物には計測や複製の対象となる DOM がないため、そこではディゾルブが受け渡しになります。

**[D]** ディゾルブ自体は Rust では所有されるのではなく**制御**されます。ミラーされた `Crossfade` にトランジションフックがないため、入れ替えは `phase` / `previous` / `previous_key` を転送し、既定の `Idle` ではちょうど 1 つの世代がマウントされます。**[D]** 既定スロットの `{ rail }` パラメーターに tairitsu の対応物はありません。`children` は与えられたとおりに描画されるので、ホストが同じ `rail` の値で自分で分岐します。**[D]** 空の幅は Rust ではインライン幅をまったく描画しません（Vue は空の `style=""` を出します）。

<!-- api:start -->
## API

### Vue

**プロップ**

| 名前 | 型 | デフォルト | 必須 |
| --- | --- | --- | --- |
| `rail` | `Boolean` | `false` | — |
| `railWidth` | `String` | `"56px"` | — |
| `expandedWidth` | `String` | `"280px"` | — |

### Rust

**プロップ** — `SidebarRailSwap`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `rail` | `bool` | `false` | Which generation is active: true = the icon rail (the collapsed density), false = the full sidebar (including a peek). |
| `rail_width` | `String` | `"56px".to_string()` | Pinned width of the RAIL generation (Vue: `railWidth`, default `56px`). |
| `expanded_width` | `String` | `"280px".to_string()` | Pinned width of the EXPANDED generation (Vue: `expandedWidth`, default `280px`) — a CSS length or a `var()` reference. |
| `phase` | `CrossfadePhase` | `CrossfadePhase::Idle` | The controlled crossfade phase (see the header delta): `Idle` renders the settled single-generation state. |
| `previous_key` | `Option<String>` | `None` | Key of the generation the host is still holding for the dissolve (Vue: the leaving item's key, owned by `<Transition>`). |
| `previous` | `Option<Element>` | `None` | The frozen outgoing generation (Vue: `<Transition>`'s retained vnode). |
| `children` | `Element` | `(empty)` | The generation's content (Vue: the default slot; see the header delta about the scoped `{ rail }` parameter). |
| `class` | `String` | `""` | Fallthrough host class, appended after `hk-sidebar-rail-swap` (Vue's attr merge onto HkCrossfade's root). |

<!-- api:end -->

## アクセシビリティ

- 入れ替えは独自のロールも名前もランドマークも追加しません。世代のラッパーは素の `<div>` なので、サイドバー自身のセマンティクス（`<nav>`、`aria-label`、リンクのリスト）は、描画する本体とともに運ばれます。
- 退出する世代はディゾルブの長さの間 `inert` と `aria-hidden` を持つので、スクリーンリーダーの利用者が聞くサイドバーは 1 つだけで、古い複製を聞くことはなく、Tab の押下が凍結されたコピーに届くこともありません。
- この凍結は退出するコピーの中でフォーカスされていたものをブラーするので、折りたたみ時は意識してフォーカスを移してください。フォーカスのあったノードが入れ替えの窓の内側にあったとき、レールキットはそれをトグルへ渡します。トグルこそ利用者が次に必要とするコントロールです。
- モーション低減時は短い不透明度の入れ替えを保ち、幅のスライドを止めるので、受け渡しは素早い沈み込みへと縮退します。それでもコンテンツを締め付けることはなく、これこそが各世代をそれぞれの幅に固定する要点です。

## 関連コンポーネント

- [SidebarRailToggle](./sidebar-rail-toggle.md) — レールホストで `rail` を切り替える円形のホバートグルです。
- [Sidebar](./sidebar.md) — 折りたたみ可能なときにトグルとこの入れ替えをマウントするパネルです。
- [DockBar](./dock-bar.md) — 端に浮かぶクロームです。入れ替えは代わりにフロー中のパネルコンテンツです。
- [ScrollContainer](./scroll-container.md) — 長いサイドバー本体が通常入れられるスクロール領域です。
- `HkCrossfade` — このコンポーネントの土台である、同位置のディゾルブのプリミティブです。
