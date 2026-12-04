---
title: SidebarRailToggle サイドバーレールトグル
icon: panel-left-close
component:
  layer: layer2
  group: navigation
  order: 50
  vue: HkSidebarRailToggle
  rust: SidebarRailToggle
---

# SidebarRailToggle

`HkSidebarRailToggle` は、サイドバーをアイコンレールへ折りたたみ、また元へ戻す小さな円形のボタンです。パネルのコンテンツ側の枠線をまたぎ（円の中心が枠線の上にあり、その半分がコンテンツ側に張り出します）、サイドバーの領域がホバーまたはフォーカスされるまで見えずクリックもできません。形状、出現、フェードはこのコンポーネントのマークアップではなく、レールのスタイルシートにあります。

- このコントロールはレール対応のパネルに属します。Vue では [Sidebar](./sidebar.md) の `collapsible` プロップがこれをマウントし、クリックをレール状態機械へ配線します。このページが扱うのは、ホストが自分で置いたときに得られるボタンです。
- レールと全幅の密度の間のコンテンツの受け渡しは `SidebarRailSwap` です。このコンポーネントは切り替えを要求するだけです。パネルと状態機械は [Sidebar](./sidebar.md) です。
- これはクロームのコントロールであり、ナビゲーションの行ではありません。パネル内の行には [NavItem](./nav-item.md) か [NavSidebar](./nav-sidebar.md) を使ってください。

## インポート

```tsx
import { HkSidebarRailToggle, isPointerOverRailToggle } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // SidebarRailToggle, RailToggleAction, is_pointer_over_rail_toggle
use hikari_components::prelude::*; // rsx!, VNode, EventHandler
```

Rust の形は通常の関数 `SidebarRailToggle(SidebarRailToggleProps { … })` です。`rsx!` の中ではどのプロップも省略でき、省略した `expanded` は `true` となります。Vue と同じ既定値です。

## 状態と字形の向き

`expanded` が表すのはボタンではなく*サイドバー*です。`true`（既定）はパネルが全幅で押下すると折りたたまれることを、`false` はアイコンレールで押下すると展開されることを意味します。押下はペイロードなしで `toggle` を emit します。コンポーネント自身は何も反転させないので、状態はホストが所有し、新しい値を渡し戻します。

字形はその向きに従い、しかも*パネル*ではなく*アクション*の向きに従います。全幅時は 2 つのシェブロンが寄り合う形（›‹、「サイドバーを絞り込む」）を、レール上では離れ合う形（‹›、「元へ戻す」）を示します。この組は左右対称なので、右から左のレイアウトでも字形を反転する必要はありません。シェブロンは軸を描かずに書かれるので、行き先への矢印ではなく締め付ける動作として読まれます。

```hikari tsx
import { HkSidebarRailToggle } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const host: CSSProperties = {
  position: "relative",
  display: "flex",
  alignItems: "center",
  justifyContent: "space-between",
  gap: "16px",
  height: "96px",
  padding: "0 24px",
  borderRadius: "12px",
  background: "#eef2f7",
};

export default () => {
  const expanded = ref(true);
  return (
    <div style={host}>
      <span>{expanded.value ? "Full width" : "Icon rail"}</span>
      <HkSidebarRailToggle expanded={expanded.value} onToggle={() => { expanded.value = !expanded.value; }} />
    </div>
  );
};
```

```hikari rust
rsx! {
    div { style: "display:flex;align-items:center;justify-content:space-between;gap:16px;height:96px;padding:0 24px;border-radius:12px;background:#eef2f7",
        span { "Collapse →" }
        SidebarRailToggle { expanded: true }
        span { "Expand →" }
        SidebarRailToggle { expanded: false }
    }
}
```

Vue のサンプルはライブです。押下が `toggle` を emit し、ホストが自分のフラグを反転させ、それが字形とラベルを切り替えます。Rust のスナップショットは静止画でハンドラーを走らせないため、両方の状態を並べて示します。ライブのホストも同じように `expanded` を保持し、反転を `on_toggle` で受け取ります。

どちらのサンプルも実際のサイドバーではなく素の明るいボックスに対して描かれるので、何もホバーされておらず、その領域は `hk-sidebar-rail-host` クラスを持ちません。そのため 2 つの円は `opacity: 0` の位置にあります。ライブのコントロールがフェードアウトしている状態で、ポインターをボックスに乗せる（または Tab で入る）と現れます。

## どこに置かれる必要があるか：出現と当たり判定

ボタンは祖先の領域が関与するまで `opacity: 0; pointer-events: none` です。出現のセレクターは `hk-sidebar-rail-host` を持つ祖先を基点にしています。

```css
.hk-sidebar-rail-host:hover .hk-sidebar-rail-toggle,
.hk-sidebar-rail-host:focus-within .hk-sidebar-rail-toggle { opacity: 1; pointer-events: auto; }
```

したがってそのクラスを持たないホストでは、このコントロールは見えず到達もできません。マークアップには存在しますが、見えもせずクリックもできません。[Sidebar](./sidebar.md) は `collapsible` が設定されたときにそのクラスを自ら付与しますが、独自のホストは自分で追加しなければなりません。同じクラスが円の位置を読む形状トークン（`--hk-sidebar-rail-toggle-size: 24px`、`--hk-sidebar-rail-border-width: 1px`）を宣言するので、再調整はホストか、ホストとトグルの間に入れる必要があり、その上の祖先に置くことは決してできません。

円がレール自身のホバー面の上にあるため、ボタンの上にポインターを止めると、パネルのホバーピークが構えられ、カーソルの下でドロワーが開いてしまいます。ホストはこれを、幾何的な包含判定を状態機械に渡すことで防ぎます。`isPointerOverRailToggle(host, x, y)` はホストの内側で `.hk-sidebar-rail-toggle` を探し、その点がそのボックスの 2 ピクセル以内にあるかを報告します。`event.target` ではなく幾何を使うのは意図的です。出現前のボタンは `pointer-events: none` なのでポインターの対象は下の要素であり、対象に対する包含判定では「トグルの上ではない」となってしまうからです。

```hikari tsx
import { HkSidebarRailToggle, isPointerOverRailToggle } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const host: CSSProperties = {
  position: "relative",
  display: "flex",
  alignItems: "center",
  gap: "12px",
  height: "96px",
  padding: "0 24px",
  borderRadius: "12px",
  background: "#eef2f7",
};

export default () => {
  const expanded = ref(false);
  const resting = ref("move the pointer over the button");
  const track = (event: PointerEvent) => {
    const target = event.currentTarget as HTMLElement | null;
    resting.value = isPointerOverRailToggle(target, event.clientX, event.clientY)
      ? "the pointer is on the toggle"
      : "the pointer is elsewhere in the host";
  };
  return (
    <div style={host} onPointermove={track}>
      <span>{resting.value}</span>
      <HkSidebarRailToggle expanded={expanded.value} onToggle={() => { expanded.value = !expanded.value; }} />
    </div>
  );
};
```

上のホストはデモのためだけに独自のクラス名を持ち（`hk-sidebar-rail-host` は設定していません）、そのためボタンはここではドキュメント自身のスタイルで表示されています。読む価値があるのは当たり判定の部分で、[Sidebar](./sidebar.md) がポインターの移動と進入のたびに行うのと同じ呼び出しです。

## アクセシブル名と状態

円は標準のアイコンボタンの 24px 段でゴーストのバリアント、シェブロンの組は 14px です。丸い形は作り込みではありません。`.hk-icon-button` は `--hi-icon-button-radius` から角を描き、既定は 8px の角です。レールのスタイルシートが `.hk-sidebar-rail-toggle .hk-icon-button` でその変数を向け直すので、ボタンが円になるのは `.hk-sidebar-rail-toggle` のラッパーの内側だけで、このコンポーネントは常にそのラッパーを描画します。

アクセシブル名は翻訳テーブルから来て状態に従います。全幅時は `hikari::sidebar.collapse`（「Collapse sidebar」）、レール上では `hikari::sidebar.expand`（「Expand sidebar」）なので、ボタンは常にこれから行う操作を説明します。`aria-expanded` は常にリテラルの `"true"` / `"false"` として描画され、一方ラッパーの `data-expanded` 属性は全幅時だけ存在します。状態のマークアップはスタイルシートのため、ARIA の状態は支援技術のためのものです。

名前は参照で解決されるので、文字列はどちらの形でも同じです。Rust のミラーは独自のバンドルキー（`components.hk.sidebarRailToggle.*`）を読み、同じ英語をフォールバックに使います。2 つのキー体系は、ロケールのエントリーを出荷する人が足並みをそろえる必要があります。

```hikari tsx
import { HkSidebarRailToggle } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", alignItems: "center", gap: "24px", padding: "16px 24px", borderRadius: "12px", background: "#eef2f7" };

export default () => (
  <div style={row}>
    <HkSidebarRailToggle expanded />
    <HkSidebarRailToggle expanded={false} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;align-items:center;gap:24px;padding:16px 24px;border-radius:12px;background:#eef2f7",
        SidebarRailToggle { expanded: true }
        SidebarRailToggle { expanded: false }
    }
}
```

<!-- api:start -->
## API

### Vue

**プロップ**

| 名前 | 型 | デフォルト | 必須 |
| --- | --- | --- | --- |
| `expanded` | `Boolean` | `true` | — |

**イベント**

| イベント | ペイロード |
| --- | --- |
| `toggle` | — |

### Rust

**プロップ** — `SidebarRailToggle`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `expanded` | `bool` | `true` | True while the sidebar is at FULL width (clicking will collapse); false while it is an icon rail (clicking will expand). |
| `on_toggle` | `Option<EventHandler<()>>` | `None` | The `toggle` emit (Vue: `emits: { toggle: () => true }`, no payload). |
| `class` | `String` | `""` | Fallthrough host class on the positioning wrapper (Vue: the single-root attr merge). |

<!-- api:end -->

## アクセシビリティ

- コントロールは本物の `<button type="button">` なので、Tab で到達し、Enter または Space で押され、フォームを送信することは決してありません。
- 名前は常に現在の状態に対する操作を示します（「Collapse sidebar」/「Expand sidebar」）。押す前にスクリーンリーダーの利用者が必要とすることがこれです。シェブロン自体は `aria-hidden` です。
- `aria-expanded` はどちらの側でも状態を反映します。向きに注意してください。報告するのは*サイドバー*が展開されているかどうかであり、そのため全幅時に「Collapse sidebar」とアナウンスするボタンは同時に `aria-expanded="true"` でもあります。開閉コントロールとしては整合していますが、名前と状態は逆を指します。この逆転は、パネルの状態を公開しつつ操作にラベルを付けることから構造的に生じるもので、バグではありません。
- ボタンへのキーボードの道は領域の `:focus-within` による出現を通ります。サイドバーへ Tab すると円が見えるようになり、ドキュメント順で Tab がそこに達します（パネルの最後の子で、クリップの後ろです）。フォーカス可能な領域の外にトグルを描画する独自のホストは、その機能を失います。
- ホバーピークのドロワーが開いているときに Escape を押すとピークが閉じますが、その結び付けはボタンではなく [Sidebar](./sidebar.md) の状態機械に属します。
- 円のボックスは 24px で、44px のタッチターゲットのガイドラインを下回ります。リングはスタイルシートが細い影で描き、ホバーとフォーカスでのインクの変化はアイコンボタンの一族から来るので、その大きさでも判読できますが、タッチ専用のレイアウトではホストがより大きなヒット領域に置くべきです。

## 関連コンポーネント

- [Sidebar](./sidebar.md) — このボタンをマウントし、出現させ、折りたたみ状態を所有するレール対応のパネルです。
- [SidebarRailSwap](./sidebar-rail-swap.md) — 切り替えが駆動する、レールと全幅のコンテンツの受け渡しです。
- [NavItem](./nav-item.md) — パネル内の行で、アイコンと全幅の両方の密度を持ちます。
- [NavSidebar](./nav-sidebar.md) — そうした行を束ねた既製のバンドです。
