---
title: フェイスシェル
icon: panels-top-left
component:
  layer: layer3
  group: page-scaffold
  order: 701
  parent: admin-shell
  vue: HkFaceShell
  rust: FaceShell
---

# FaceShell

`HkFaceShell` は、あらゆるアプリケーションフェイスがクロームを掛ける唯一のフレームです。ヘッダーバンド、任意のサイドバー（またはモバイルではドロワー）を持つボディ行、パディング付きビューポート内でスクロールする（**document** モード）か全体を自分で管理するために渡される（**stage** モード）コンテンツ領域、固定フッターバンド、そして最後に描画される overlays スロットからなります。`HkAdminShell` はこのシェルを document モードに固定したものであり、独自のアクションバーを持つコンソールやコンテンツのライフサイクルを持つキャンバスは、このコンポーネントを直接使います。

- フェイスがステージ（2D ボード、3D シーンなど）であるとき、あるいはフェイスが独自のアクションバーを持ち管理用ラッパーのチャネルを継承すべきでないときは、これを直接使います。
- ページがふつうに文書化されたコンソールであるときは [AdminShell](./admin-shell.md) を使います。同じフレームに、アクションバーの配線が加わり、ステージモードは意図的に存在しません。
- フレームはどちらの言語でも**自前のスタイルシートを持ちません**。ホストの管理用ユーティリティクラスといくつかの `hk-` レイアウトフックを描画するだけなので、そのクロームシートを同梱しないホストは構造だけを得て見た目は得られません。

## インポート

```tsx
import { HkFaceShell, type HkFaceShellSlots, type HkFaceShellHeaderSlot } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // FaceShell, FaceShellProps, FaceShellContentMode, FaceShellRailStyle
use hikari_components::prelude::*; // rsx!, VNode, VElement, PointerEvent, KeyboardEvent
```

`HkFaceShell` とそのスロットペイロード型（`HkFaceShellSlots`、`HkFaceShellHeaderSlot`、`HkFaceShellSidebarSlot`、`HkFaceShellUserPanelSlot`、`HkFaceShellFooterSlot`）は Vue のバレルにあり、ホストのラッパーは自分の `slots` オブジェクトをそれらに対して型付けし、スロットごとの引数チェックを得られます。Rust 側では `FaceShell` が**クレートルート**のコンポーネントでプロップもプレリュードされています。モードの enum は `FaceShellContentMode`、レールスタイルの enum は `FaceShellRailStyle` で、どちらもクレートルートにあります。

## document モードと stage モード

`content_mode` が選ぶのはコンテンツそのものではなくコンテンツを*囲む*ホストです。document モードではコンテンツステージがパディング用ラッパーの中のスクロールビューポート（`overflow: auto`）に包まれ、フェイスがページをスクロールします。stage モードではステージが素のまま描画され、スクロール、キャンバス、フローティングレイヤーはフェイスが持ちます。ステージ自体はどちらのモードでも同じで、`content_key` があればファミリーのクロスフェードを通ってページの入れ替わりが溶けるように遷移し、なければスロットが直接描画されます。

`content_padding` は document モード専用でビューポートの内側に適用されるため、カードの影が端で切れることはありません。`content_bleed_on_mobile` はページ単位のキャンバス向けオプトインです。ブレークポイント未満ではパディングの水平半分が落ち、垂直方向の余白は残ります。スキャナーが安全に書き換えられないパディング値は、そのままの値にフォールバックします。

```hikari tsx
import { HkFaceShell } from "@celestia-island/hikari";

export default () => (
  <HkFaceShell
    contentMode="document"
    contentPadding="1.5rem"
    contentKey="overview"
    v-slots={{
      header: () => <h1>Overview</h1>,
      sidebar: ({ collapsed }: { collapsed: boolean }) => <nav>{collapsed ? "rail" : "Nine providers"}</nav>,
      content: () => <p>Two providers are degraded.</p>,
      footer: () => <p>Build 0.12.3</p>,
    }}
  />
);
```

```hikari rust
fn document_face() -> VNode {
    let body = tairitsu_vdom::VElement::new("p").child(VNode::Text(VText::new("Two providers are degraded.")));
    let frame = FaceShell(FaceShellProps {
        content_mode: FaceShellContentMode::Document,
        content_padding: Some("1.5rem".to_string()),
        content_key: Some("overview".to_string()),
        content: VNode::Element(Box::new(body)),
        ..Default::default()
    });
    tairitsu_vdom::VNode::Fragment(vec![frame])
}
rsx! { div { {document_face()} } }
```

document のカードはふつうのコンソールページです。パディング付きでスクロールでき、キー指定によりルート変更がクロスフェードします。Vue のスロットは密度ペイロードを受け取る関数ですが、ミラーではスロットは要素なので、ホストは密度を自分のプロップから読みます。

## overlays スロットと、stage モードが存在する理由

stage モードこそがこのコンポーネントの存在理由です。ボード、キャンバス、3D シーンはクロームの下の領域を、パディング用ラッパーもフレーム自身のスクロールビューポートもなしに埋め尽くします。どちらもシーンが管理します。描画面の上のホイールはページをスクロールせずズームすべきだからです。`contentMode: FaceShellContentMode::Stage`（Vue では `contentMode="stage"`）を渡すと、両方のラッパーが外れ、コンテンツステージが main 要素の直下に描画されます。

`overlays` はフッターバンドの後、シェルルートの内側に描画されるので、フェイスが持つフローティングレイヤー（ツールパレット、ミニマップ、トーストスタックなど）は、どこかへテレポートされることなくフレーム自身のバンドの上に載ります。

```hikari tsx
import { HkFaceShell } from "@celestia-island/hikari";

export default () => (
  <HkFaceShell
    contentMode="stage"
    v-slots={{
      header: () => <h1>Board</h1>,
      content: () => <p>The canvas owns zoom and pan.</p>,
      overlays: () => <p>Floating palette</p>,
    }}
  />
);
```

```hikari rust
fn stage_face() -> VNode {
    let canvas = tairitsu_vdom::VElement::new("p").child(VNode::Text(VText::new("The canvas owns zoom and pan.")));
    let palette = tairitsu_vdom::VElement::new("p").child(VNode::Text(VText::new("Floating palette")));
    let frame = FaceShell(FaceShellProps {
        content_mode: FaceShellContentMode::Stage,
        content: VNode::Element(Box::new(canvas)),
        overlays: Some(VNode::Element(Box::new(palette))),
        ..Default::default()
    });
    tairitsu_vdom::VNode::Fragment(vec![frame])
}
rsx! { div { {stage_face()} } }
```

そのフェンスで注意すべき名前が 2 つあります。`content_mode` は Vue の `contentMode` のミラー側の綴りで、enum のバリアントは `FaceShellContentMode::Stage` です。overlays スロットは `Option<Element>` なので `Some(…)` が必要です。

## サイドバー、ドロワー、レール

サイドバーは任意で、2 つの姿を持ちます。デスクトップでは `sidebar_width`（デフォルト `224px`）の `<aside>` として描画され、`sidebar_collapsed` が設定されていると完全に隠れます。モバイル（`mobile_breakpoint` 未満、デフォルト `1024`）では `Drawer` の中へ移り、ホストは `mobile_open` で開き、`on_mobile_open_change` で結果を受け取ります。`nav_title` がドロワーにラベルを付け、`drawer_panel_class` がそのパネルにスコープ用フックを加え、`user_panel` はドロワーのフッターです。

`sidebar_collapsible` はアイコンレール機能へのオプトインです。レールパネル、クロスフェードの世代、トグルを持つ `aside.hk-sidebar-rail-host` になり、`sidebar_collapsed_width`（デフォルト `56px`）がレールの幅です。Vue はそのジオメトリを `useSidebarRail`（ホバー滞在、猶予、Escape、ピン留め）で動かします。ミラーはジオメトリを写し、仕組みの入力値をプロップとコールバックとして表に出します（`rail_style`、`peeking`、`pinning`、そしてポインター / キーのエッジ）。

```hikari tsx
import { HkFaceShell } from "@celestia-island/hikari";
import { ref } from "vue";

const width = ref(1280);

export default () => (
  <HkFaceShell
    sidebarCollapsible
    sidebarWidth="224px"
    sidebarCollapsedWidth="56px"
    mobileBreakpoint={1024}
    footerHeight="var(--s-footer-height)"
    v-slots={{
      header: ({ showHamburger, onHamburger }: { showHamburger: boolean; onHamburger: () => void }) =>
        showHamburger ? <button type="button" onClick={onHamburger}>Menu</button> : <h1>{width.value}px</h1>,
      sidebar: ({ collapsed, peeking }: { collapsed: boolean; onNavigate: () => void; peeking?: boolean }) =>
        <nav>{peeking ? "peek" : collapsed ? "rail" : "Providers"}</nav>,
      userPanel: () => <p>ada</p>,
      content: () => <p>Nine providers.</p>,
      footer: () => <p>Build 0.12.3</p>,
    }}
  />
);
```

```hikari rust
fn rail_face() -> VNode {
    let content = tairitsu_vdom::VElement::new("p").child(VNode::Text(VText::new("Nine providers.")));
    let frame = FaceShell(FaceShellProps {
        sidebar_collapsible: true,
        rail_style: FaceShellRailStyle::Rail,
        sidebar_width: "224px".to_string(),
        sidebar_collapsed_width: "56px".to_string(),
        mobile_breakpoint: 1024.0,
        viewport_width: 1280.0,
        footer_height: Some("var(--s-footer-height)".to_string()),
        content: VNode::Element(Box::new(content)),
        ..Default::default()
    });
    tairitsu_vdom::VNode::Fragment(vec![frame])
}
rsx! { div { {rail_face()} } }
```

Vue のカードは密度をスロットペイロード（`collapsed`、`peeking`、`inDrawer`）から読みます。Rust のカードは同じ値を自分の側（`rail_style`、`peeking`、そして自分が渡した幅）に持っています。ミラーのスロットは要素で引数を運べないからです。

## 状態、ビューポート、文書化された差分

`viewport_width` は Vue のライブ計測に対するミラーの答えです。`0.0` は「まだ計測していない」の意味でデスクトップとして読まれるため、初回描画でモバイルドロワーがちらつくことはなく、ホストは計測した幅を後から渡します。Vue は代わりに生きているウィンドウを計測し、初回描画をデスクトップに固定して SSR とクライアントを一致させ、マウント前の期間を `data-shell-booting` で印付けします。これにより、CSS で潰れたサイドバーをスマートフォンの画面から外しておけます。

**[D]** 残りの差分は、ミラー自身のファイルヘッダーが述べるとおりです。レールの仕組みはホストのものです（滞在、猶予、Escape、ピン留めは制御プロップとコールバックになります）。レールの入れ替えとトグルは兄弟ミラーから合成され、入れ替えは世代を素の `Element` として受け取るため、スコープ付きの `{ rail }` 引数はなくなります。スコープ付きスロットは制御状態になります（`sidebar` / `user_panel` は要素で、密度はプロップから）。`contentKey` は Vue では数値を受け取りますがここでは `String` です（整形はホストが行い、値は同一性のためだけに使われます）。モバイルドロワーのテレポートはありません（パネルはそのシートで `position: fixed` です）。そして `transitions` の `onTransitionend` フックには移植可能な対応物がないため、パネルをピン留めするホストはピンの期間を自分で終わらせます。

```hikari rust
fn mobile_face() -> VNode {
    let content = tairitsu_vdom::VElement::new("p").child(VNode::Text(VText::new("Members.")));
    let frame = FaceShell(FaceShellProps {
        viewport_width: 390.0,
        mobile_open: true,
        nav_title: Some("Navigation".to_string()),
        content: VNode::Element(Box::new(content)),
        ..Default::default()
    });
    tairitsu_vdom::VNode::Fragment(vec![frame])
}
rsx! { div { {mobile_face()} } }
```

`mobile_open` を設定した 390px のビューポートがスマートフォンの形です。デスクトップのサイドバーは消え、ドロワー（タイトル「Navigation」）がナビゲーションを担います。フラグは制御されているので、ドロワー内の押下で閉じたいときは `on_mobile_open_change(false)` として返ってきます。

## レスポンシブなコンテンツ余白

`contentPadding` を渡さないシェルは独自のレスポンシブ幾何を描きます: 上下の余白は `1.5rem`、左右のコンテンツ余白はビューポートに追従 —— `clamp(16px, 4vw, 128px)`、スマートフォンの 16px 下限から大型スクリーンの 128px まで。各コンテンツ端にはドラッグレールが付きます: どちらのレールをドラッグしてもこのデバイス専用の単一の手動幅を設定し、左右の余白は一緒に動いて等しく保たれ、`[16px, min(128px, 10vw)]` にライブでクランプされ（広い画面で保存した値はビューポートが狭くなるほど縮む）、その単一値としてテーマストレージに永続化され、どちらかのレールのダブルクリック、またはレールにフォーカスして Delete/Backspace で公式に戻ります。レールは本物の separator です: 矢印キーで動き（Shift は大きく一歩）、共有の現在幅が separator の値になります。レールは支援技術向けに側ごとに名前を持ち、separator の値には px 単位が付き、フォーカスしたレールで Delete/Backspace を押すと共有の余白がリセットされます。

いずれかのレールにカーソルを重ねる・キーボードでフォーカス（focus-visible）する・ドラッグするのいずれかを行うと、ミラー対の両側が同時に灯ります：両レールのハンドルと共有の [EdgeGlow](./edge-glow.md) ペインターが一緒に明るくなり、両側のコンテンツ縁の内側に淡い内発光を描きます（片側だけが点灯することはありません）。ドラッグすると両方のコンテンツ縁が歩調を合わせて動きます。レールと光はデスクトップのドキュメントレイアウトにのみ存在します: スマートフォンは公式の 16px 下限を保ち chrome は一切なし、ステージ顔は完全に独自の幾何を持ち、明示的な `contentPadding` を渡したシェルはそれを字義どおり採用しレールを決して描きません —— 明示的な padding はホストの判断です。`contentPaddingAdjustable`（既定オン）は、レスポンシブ padding は欲しいがドラッグ chrome は不要なホスト向けのオプトアウトです。Delta [D]: Rust ミラーは同じレスポンシブ padding 公式を描きますが、ドラッグレール・手動幅・内発光は Vue ランタイムの chrome で、ミラーは再現しません。

<!-- api:start -->
## API

### Vue

**プロップ**

| 名前 | 型 | デフォルト | 必須 |
| --- | --- | --- | --- |
| `sidebarCollapsed` | `Boolean` | `false` | — |
| `sidebarWidth` | `String` | `"224px"` | — |
| `sidebarCollapsible` | `Boolean` | `false` | — |
| `sidebarCollapsedWidth` | `String` | `"56px"` | — |
| `sidebarRailStyle` | <code>String as PropType&lt;"expanded" &#124; "rail"&gt;</code> | `"expanded"` | — |
| `sidebarPeekDelay` | `Number` | `400` | — |
| `sidebarPeekGrace` | `Number` | `150` | — |
| `mobileBreakpoint` | `Number` | `1024` | — |
| `footerHeight` | `String` | `undefined` | — |
| `navTitle` | `String` | `undefined` | — |
| `drawerPanelClass` | `String` | `undefined` | — |
| `contentMode` | <code>String as PropType&lt;"document" &#124; "stage"&gt;</code> | `"document"` | — |
| `scrollProgress` | `Boolean` | `true` | — |
| `contentPadding` | `String` | `undefined` | — |
| `contentPaddingAdjustable` | `Boolean` | `true` | — |
| `contentKey` | <code>[String, Number] as PropType&lt;string &#124; number &#124; null&gt;</code> | `null` | — |
| `contentBleedOnMobile` | `Boolean` | `false` | — |

**イベント**

| イベント | ペイロード |
| --- | --- |
| `update:sidebarRailStyle` | `string` |

### Rust

**プロップ** — `FaceShell`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `sidebar_collapsed` | `bool` | `false` | Hide the desktop sidebar entirely (Vue: `sidebarCollapsed`). |
| `sidebar_width` | `String` | `"224px".to_string()` | Full sidebar width (Vue default `"224px"`). |
| `sidebar_collapsible` | `bool` | `false` | Opt into the desktop icon-rail capability. |
| `sidebar_collapsed_width` | `String` | `"56px".to_string()` | Layout width of the icon rail (Vue default `"56px"`). |
| `rail_style` | `FaceShellRailStyle` | `FaceShellRailStyle::Expanded` | CONTROLLED rail state (Vue: semi-controlled `v-model:sidebar-rail-style`; delta 1 in the header — the machine that flips it is the host's). |
| `on_rail_style_change` | `Option<EventHandler<FaceShellRailStyle>>` | `None` | Fires with the style the rail toggle asks for (Vue: `update:sidebarRailStyle`, emitted by `rail.toggle`). |
| `peeking` | `bool` | `false` | CONTROLLED peek state (`data-peeking`): the slide-out drawer is open over the content while the LAYOUT keeps the rail width. |
| `pinning` | `bool` | `false` | CONTROLLED pin window (`data-pinning`): a rail → expanded flip snaps the panel to its final width while only the host width animates. |
| `mobile_breakpoint` | `f64` | `1024.0` | Viewport width at which the desktop layout takes over (Vue default 1024, the shared `lg` breakpoint). |
| `viewport_width` | `f64` | `0.0` | Live viewport width, fed by the host (`0.0` = not measured yet → the desktop frame; see `face_shell_is_desktop`). |
| `footer_height` | `Option<String>` | `None` | Height reserved under the scroll body for a fixed status-bar band. |
| `nav_title` | `Option<String>` | `None` | Accessible name for the mobile nav drawer — NOT a visible title; `None` falls back to the i18n default label. |
| `drawer_panel_class` | `Option<String>` | `None` | Extra class for the mobile nav drawer's panel. |
| `content_mode` | `FaceShellContentMode` | `FaceShellContentMode::Document` | Content host mode (document &#124;&#124; stage). |
| `content_padding` | `Option<String>` | `None` | Content-area padding, applied INSIDE the scroll viewport. |
| `content_padding_adjustable` | `bool` | `true` | The responsive gutter is drag-adjustable in the Vue runtime (the drag rails, the manual shared width and the inner glow are runtime chrome the mirror does not render — delta &#91;D&#93; in the component doc). |
| `content_key` | `Option<String>` | `None` | Identity of the content page on stage: `Some(key)` swaps pages through the family crossfade, `None` renders the slot bare. |
| `content_bleed_on_mobile` | `bool` | `false` | Whether the content on screen is a CANVAS that must span the full phone width (opt-in, per page — never a shell-wide rule). |
| `scroll_scope` | `bool` | `true` | Whether to render the composed view's scroll-scope MARKERS: `data-hk-scroll-scope="true"` on the shell root (`div.s-admin-shell`) and `data-hk-scroll-role="primary"` on the content viewport (`div.s-admin-shell-scroll`). |
| `mobile_open` | `bool` | `false` | CONTROLLED mobile drawer state (Vue: `sidebarOpen`). |
| `header` | `Option<Element>` | `None` | Header region (Vue: the scoped `header` slot — see the header delta for the params it loses). |
| `sidebar` | `Option<Element>` | `None` | Nav content: the desktop sidebar and the mobile drawer body. |
| `user_panel` | `Option<Element>` | `None` | Drawer footer content (Vue: `userPanel`, identity + account actions). |
| `content` | `Element` | `(empty)` | The content slot. |
| `footer` | `Option<Element>` | `None` | Fixed status-bar band (Vue: `footer`, the shell's own `.s-status-bar`). |
| `overlays` | `Option<Element>` | `None` | Floating layers rendered last, inside the shell root. |
| `on_mobile_open_change` | `Option<EventHandler<bool>>` | `None` | Fires with the desired mobile drawer state (Vue: the drawer's `update:modelValue`, plus the `onNavigate` / `onOpenDrawer` channels the scoped slots used to carry). |
| `on_rail_pointer_enter` | `Option<EventHandler<PointerEvent>>` | `None` | Pointer entered the rail host (Vue: `onPointerenter` → `useSidebarRail`). |
| `on_rail_pointer_leave` | `Option<EventHandler<PointerEvent>>` | `None` | Pointer left the rail host (Vue: `onPointerleave` → grace timer). |
| `on_rail_pointer_move` | `Option<EventHandler<PointerEvent>>` | `None` | Pointer moved over the rail host (Vue: toggle-containment test). |
| `on_rail_keydown` | `Option<EventHandler<KeyboardEvent>>` | `None` | Key pressed on the rail host (Vue: Escape closes the peek). |

<!-- api:end -->

## アクセシビリティ

- フレームは実際の `header`、`main`、`footer` 要素を描画するので、フレームがページの最上位レイアウトのとき、各バンドは `banner` / `main` / `contentinfo` ランドマークになります。記事やセクションの中に入れ子にすればスコープが限定されます。
- サイドバーは `<aside>` で、名前が付いてはじめて `complementary` ランドマークになるため、中のナビゲーションは見出しを持つか、nav にラベルを付けるべきです。レールホストも同じ `aside` 要素を保ちます。
- モバイルドロワーはミラー側の `Drawer` です。パネルのモーダル挙動を持ち、このフレームはいつマウントするかだけを持ちます。`mobile_open` が制御されているので、フラグの書き戻しを忘れるとコンテンツの上にドロワーが開いたままになります。
- ハンバーガーはフレームが描画しません。`header` スロットは `showHamburger` / `onHamburger` を受け取り、そこでホストが描くコントロールがアクセシブル名を持ちます（Vue では `Header` のトグルに自前のラベルがあります）。
- フッターバンドはツールバーの z-index で固定されます。その高さを確保すること（`footer` スロットを埋めるか、`footer_height` を明示する）が、最後のコンテンツ行をその上で到達可能に保つ唯一の方法です。
- フレームは独自のフォーカス管理を持ちません。フォーカス順は DOM に従い（ヘッダー、サイドバー / ドロワー、コンテンツ、フッター）、存在するモーダル挙動はドロワー自身のトラップだけです。

## 関連コンポーネント

- [AdminShell](./admin-shell.md) — このフレームを document モードに固定し、管理用アクションバーのチャネルを加えたもので、ステージモードはありません。
