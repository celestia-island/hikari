---
title: 管理シェル
icon: layout-panel-left
component:
  layer: layer3
  group: page-scaffold
  order: 700
  vue: HkAdminShell
  rust: AdminShell
---

# AdminShell

`HkAdminShell` は、このライブラリの汎用シェルにおける管理用フェイスです。ヘッダーバンド、任意のデスクトップサイドバー（またはモバイルではドロワー）、独自のパディングを持つスクロール領域、ステータスストリップ用の固定フッターバンドを備えた全高フレームです。内側の `HkFaceShell` を**document** モードで包む薄いラッパーであり、構造に関わるものはすべて内側のシェルにあり、このコンポーネントが追加するのは、ヘッダースロットが読むアクションバーのチャネルただ 1 つだけです。

- コンソールページに文書化されたフレーム全体（上部のクローム、側面のナビゲーション、1 つのスクロールコンテンツ領域、下部のステータスバンド）が必要なときに使います。
- 独自のアクションバーを持つフェイスや、コンテンツのライフサイクルを自ら管理するキャンバス / 3D ステージは、`FaceShell` を直接使います。ステージモードがここにプロップとしてないのはそのためです。
- フレーム内のバンドはふつうのコンポーネントです。`header` スロットには通常 `AdminHeader`、`footer` スロットには通常 `StatusBar` が入り、サイドバーにはコンソールが使うナビゲーションが入ります。

## インポート

```tsx
import { HkAdminShell, HkAdminHeader, HkStatusBar } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // AdminShell, AdminShellProps, FaceShellRailStyle, ContentMode enum
use hikari_components::prelude::*; // rsx!, VNode, VElement, event_handler
```

`HkAdminShell` と `HkFaceShell` はどちらも Vue のバレルにあり、ホストのラッパーが型付けに使えるスロットペイロード型（`HkFaceShellSlots`、`HkFaceShellHeaderSlot` など）も同じ場所にあります。Rust 側では `AdminShell` が**クレートルート**のコンポーネントでプロップもプレリュードされているため、`rsx!` ブロックでの記法が使えます。そのモジュールは内側のシェル（`FaceShell`、`FaceShellProps`、`FaceShellContentMode`、`FaceShellRailStyle`）とパディングスキャンのヘルパーも再エクスポートしており、Vue モジュールが同じ場所からエクスポートしている内容と対応しています。

## フレーム、スロット、そしてラッパーが加える 1 つのもの

フレームは内側のシェルのものです。ヘッダーバンド、サイドバーとスクロールするメイン領域を持つボディ行、ホストが埋める固定フッターバンドからなります。スロットは `header`、`sidebar`、`user_panel`（ドロワーのフッター）、`content`、`footer`、`overlays` です。Vue では各スロットがスコープ付き関数で、`header` は `isDesktop`、`showHamburger`、`compact`、`onHamburger`、`onOpenDrawer`、そして（このラッパー経由で）`actions` を受け取ります。`sidebar` は `collapsed` / `onNavigate` を、ドロワー側のコピーでは `inDrawer` も受け取ります。ミラーではスロットは `Element` なので、ホストは密度を自分のプロップから読み、ドロワーは注入された `onNavigate` ではなく `on_mobile_open_change(false)` で閉じます。

Vue のラッパーが加えるのはアクションバーです。`provideActionBar()` を呼び、登録されたアクションをスロット順のフラットな vnode リストとしてヘッダースロットに渡します。**[D]** このチャネルはミラーできません。この tairitsu リリースでは provide/inject ストアがレンダースコープのフックだからです。したがってミラー側の `header` スロットは `actions` 引数を受け取らず、Rust ホストはアクションクラスターを自分のヘッダー要素に直接渡します。中央ゾーンも裏返しの同じ話です。Vue のシェルは上で提供されたバーを読んで `center` を中継しますが、ミラーは `AdminHeader` の `center` を受け取るだけです。

```hikari tsx
import { HkAdminShell, HkAdminHeader, HkStatusBar } from "@celestia-island/hikari";

export default () => (
  <HkAdminShell
    sidebarWidth="224px"
    contentPadding="1.5rem"
    contentKey="overview"
    v-slots={{
      header: () => <HkAdminHeader title="Overview" username="ada" userEmail="ada@example.com" />,
      sidebar: ({ collapsed }: { collapsed: boolean; onNavigate: () => void }) => (
        <nav>{collapsed ? <ul><li><a href="#overview">O</a></li></ul> : <ul><li><a href="#overview">Overview</a></li></ul>}</nav>
      ),
      content: () => <p>Nine providers, two degraded.</p>,
      footer: () => <HkStatusBar version="0.12.3" connectionStatus="connected" />,
    }}
  />
);
```

```hikari rust
fn console_shell() -> VNode {
    let header = tairitsu_vdom::VElement::new("h1").child(VNode::Text(VText::new("Overview")));
    let content = tairitsu_vdom::VElement::new("p").child(VNode::Text(VText::new("Nine providers, two degraded.")));
    let shell = AdminShell(AdminShellProps {
        header: Some(VNode::Element(Box::new(header))),
        content: VNode::Element(Box::new(content)),
        content_key: Some("overview".to_string()),
        sidebar_width: "224px".to_string(),
        ..Default::default()
    });
    tairitsu_vdom::VNode::Fragment(vec![shell])
}
rsx! { div { {console_shell()} } }
```

どちらのカードも同じフレームを説明しています。Vue のカードがヘッダーを `HkAdminHeader` に、フッターを `HkStatusBar` に渡すのは、その 2 つのバンドがそのコンポーネント宛てだからです。Rust のカードは同じスロット境界を素のマークアップで保ちます。ミラーではどのスロットも単なる要素だからです。

## 制御状態の契約

Vue のシェルはモバイルドロワーのフラグとレールの仕組み（ピーク滞在、猶予、ピン留め）をコンポーネント内部に保持します。ミラーはそれができません。この tairitsu リリースではインスタンスごとのシグナルがレンダーごとに再割り当てされるからです。そこで内側のシェルが保持していたものはすべて**制御プロップ**になります。`mobile_open` と `on_mobile_open_change`、`sidebar_rail_style` と `on_sidebar_rail_style_change`、`peeking`、`pinning`、そしてホストが渡す `viewport_width` です。レールのポインターとキーのエッジは `on_rail_pointer_enter` / `_leave` / `_move` と `on_rail_keydown` として現れるので、ホバーピークの挙動が欲しいホストはフレームを分岐させるのではなく自分でステートマシンを実装します。

すべてのホストに関わるサイズのプロップが 2 つあります。`viewport_width`（デフォルト `0.0`、「まだ計測していない」の意味で、デスクトップとして読まれるため初回描画でドロワーがちらつくことはありません）と `mobile_breakpoint`（デフォルト `1024`）です。内側のシェルはこの組からデスクトップかドロワーかを決めます。一方 Vue 側は生きているウィンドウを計測し、初回描画をデスクトップに固定して SSR とハイドレーションを一致させます。

```hikari tsx
import { HkAdminShell } from "@celestia-island/hikari";
import { ref } from "vue";

const drawerOpen = ref(false);
const rail = ref<"expanded" | "rail">("expanded");

export default () => (
  <HkAdminShell
    sidebarCollapsible
    sidebarCollapsedWidth="56px"
    sidebarRailStyle={rail.value}
    mobileBreakpoint={768}
    v-slots={{
      header: ({ showHamburger, onHamburger }: { showHamburger: boolean; onHamburger: () => void }) =>
        showHamburger ? <button type="button" onClick={onHamburger}>Menu</button> : <h1>Members</h1>,
      sidebar: ({ collapsed }: { collapsed: boolean }) => <nav>{collapsed ? "rail" : "Members"}</nav>,
      userPanel: () => <p>ada</p>,
      content: () => <p>1,204 members.</p>,
    }}
  />
);
```

```hikari rust
fn collapsible_shell() -> VNode {
    let content = tairitsu_vdom::VElement::new("p").child(VNode::Text(VText::new("1,204 members.")));
    let shell = AdminShell(AdminShellProps {
        sidebar_collapsible: true,
        sidebar_collapsed_width: "56px".to_string(),
        sidebar_rail_style: FaceShellRailStyle::Expanded,
        mobile_breakpoint: 768.0,
        viewport_width: 1280.0,
        content: VNode::Element(Box::new(content)),
        ..Default::default()
    });
    tairitsu_vdom::VNode::Fragment(vec![shell])
}
rsx! { div { {collapsible_shell()} } }
```

ホストが書き戻すのはレールスタイルとドロワーフラグで、フレーム内のどこもそれらを永続化しないため、再読み込みをまたいで折りたたみを覚えるコンソールは自分で値を保存します。Vue のカードは `sidebarRailStyle` を一方向のプロップとして束縛します。このチャネルを宣言し発火するのはこのラッパーではなく内側のシェルなので、`HkAdminShell` に書いたリスナーは型チェックを通りません（vue-tsc はそこで `onUpdate:sidebarRailStyle` を「存在しません」という型エラーで拒否します）。反転を聴きたいホストは内側のシェルとそのチャネルを使うか、ラッパーのままプロップを自分で設定する状態として扱います。ミラーは同じ分離をプロップと `on_sidebar_rail_style_change` として表します。

## コンテンツモード、パディング、フェイスの差分

管理フェイスは定義上 document モードですが、ラッパーは `contentMode` プロップを宣言します。この宣言は、紛れ込んだ `content-mode="stage"` 属性が内側のシェル（そこでは*本当に*プロップです）に落ちてフレームを黙って反転させるのを防ぐためです。ミラーにはそのプロップ自体がありません。プロジェクションが `content_mode` を document に固定しており、より強いやり方で同じ保証になります。

`contentPadding` はスクロールコンテナではなく内側のラッパーに適用されるので、カードの影がビューポート端で切れることはありません。`contentBleedOnMobile` はキャンバスページ向けのページ単位のオプトインです。ブレークポイント未満ではパディングの水平半分が落ち、垂直方向の余白は残ります。スキャナーが安全に書き換えられないパディング文字列（単独の CSS 全体キーワード、コメント、バックスラッシュエスケープ、`!important`、括弧や引用符の対応が取れていないもの）は、ブラウザが宣言ごと捨ててしまう危険を冒さず、そのままの値にフォールバックします。`contentKey` はコンテンツをファミリーのクロスフェードに通すので、ページの入れ替わりはハードカットではなく溶けるように遷移します。

**[D]** 文書化された差分を短くまとめると次のとおりです。`sidebarPeekDelay` と `sidebarPeekGrace` はピークの仕組みとともに退役しました（転送されたミリ秒値は何も設定しません。滞在タイマーは `useSidebarRail` にあり、それはミラーされていないからです）。アクションバーのチャネルは上で述べたとおり失われています。`onSidebarRailStyleChange` はラッパーを通して意味を保ちます。`contentMode` はプロップではありません。このフェイスは*そういうもの*として document モードだからです。フレームはシェル自身の `data-*` フックも引き継ぎます。`data-shell-booting` は Vue にマウント前のブレークポイント判定のために存在し、幅が最初の描画からプロップであるミラーでは意味を持ちません。

```hikari rust
fn document_shell() -> VNode {
    let body = tairitsu_vdom::VElement::new("p").child(VNode::Text(VText::new("Members list.")));
    let shell = AdminShell(AdminShellProps {
        content_padding: Some("2rem".to_string()),
        content_bleed_on_mobile: true,
        footer_height: Some("var(--s-footer-height)".to_string()),
        content: VNode::Element(Box::new(body)),
        ..Default::default()
    });
    tairitsu_vdom::VNode::Fragment(vec![shell])
}
rsx! { div { {document_shell()} } }
```

このカードは、キャンバス寄りのページをスマートフォンのブリードにオプトインさせ、フッターバンドの高さを明示的に確保します。プロップがあるのはこの「ホストがフレームの外に自分の固定バーを置く」ケースのためです。フッタースロットもこのプロップもなければ、何も確保されません。

`contentPadding` を渡さない場合、幾何は内側のシェルのレスポンシブなコンテンツ余白に委ねられます —— ビューポートに追従する左右の余白と、各コンテンツ端のドラッグレール。[FaceShell](./face-shell.md) を参照。明示的な `contentPadding` はホストの字義どおりの判断のままで、chrome は描かれません。上の各段落は明示形を説明しています。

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
| `contentPadding` | `String` | `undefined` | — |
| `contentPaddingAdjustable` | `Boolean` | `true` | — |
| `contentKey` | <code>[String, Number] as PropType&lt;string &#124; number &#124; null&gt;</code> | `null` | — |
| `contentBleedOnMobile` | `Boolean` | `false` | — |
| `contentMode` | <code>String as PropType&lt;"document" &#124; "stage"&gt;</code> | `"document"` | — |

### Rust

**プロップ** — `AdminShell`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `sidebar_collapsed` | `bool` | `false` | Hide the desktop sidebar entirely (forwarded). |
| `sidebar_width` | `String` | `"224px".to_string()` | Full sidebar width (Vue default `"224px"`). |
| `sidebar_collapsible` | `bool` | `false` | Opt into the desktop icon-rail capability (forwarded). |
| `sidebar_collapsed_width` | `String` | `"56px".to_string()` | Layout width of the icon rail (Vue default `"56px"`). |
| `sidebar_rail_style` | `FaceShellRailStyle` | `FaceShellRailStyle::Expanded` | CONTROLLED rail state channel (Vue: `v-model:sidebar-rail-style`). |
| `on_sidebar_rail_style_change` | `Option<EventHandler<FaceShellRailStyle>>` | `None` | Fires with the style the rail toggle asks for (Vue: `update:sidebarRailStyle`, forwarded straight through this wrapper). |
| `peeking` | `bool` | `false` | CONTROLLED peek state (forwarded). |
| `pinning` | `bool` | `false` | CONTROLLED pin window (forwarded). |
| `mobile_breakpoint` | `f64` | `1024.0` | Viewport width at which the desktop layout takes over (Vue default 1024). |
| `viewport_width` | `f64` | `0.0` | Live viewport width, fed by the host (`0.0` = not measured yet). |
| `footer_height` | `Option<String>` | `None` | Height reserved under the scroll body for a fixed status-bar band (injection-driven, see `FaceShellProps::footer_height`). |
| `nav_title` | `Option<String>` | `None` | Accessible name for the mobile nav drawer (NOT a visible title — the drawer renders headerless; this feeds `aria-label` and the back-stack breadcrumb, mirroring HkFaceShell's `nav_title`). |
| `drawer_panel_class` | `Option<String>` | `None` | Extra class for the mobile nav drawer's panel. |
| `content_padding` | `Option<String>` | `None` | Content-area padding inside the scroll viewport. |
| `content_padding_adjustable` | `bool` | `true` | The responsive gutter's drag rails (Vue-runtime chrome; declared for prop parity — see `FaceShellProps::content_padding_adjustable`). |
| `content_key` | `Option<String>` | `None` | Identity of the content page on stage (`Some` runs the crossfade). |
| `content_bleed_on_mobile` | `bool` | `false` | Canvas page opt-in: drop the phone side gutters (see FaceShell). |
| `scroll_scope` | `bool` | `true` | Render the composed view's scroll-scope markers (forwarded; see `FaceShellProps::scroll_scope`). |
| `mobile_open` | `bool` | `false` | CONTROLLED mobile drawer state. |
| `header` | `Option<Element>` | `None` | Header region (Vue: the `header` slot — no `actions` param, see the file header). |
| `sidebar` | `Option<Element>` | `None` | Nav content: desktop sidebar + mobile drawer body. |
| `user_panel` | `Option<Element>` | `None` | Drawer footer content (Vue: `userPanel`). |
| `content` | `Element` | `(empty)` | The content slot. |
| `footer` | `Option<Element>` | `None` | Fixed status-bar band. |
| `overlays` | `Option<Element>` | `None` | Floating layers rendered last. |
| `on_mobile_open_change` | `Option<EventHandler<bool>>` | `None` | Fires with the desired mobile drawer state (Vue: the drawer's `update:modelValue` and the slots' `onNavigate` / `onOpenDrawer`). |
| `on_rail_pointer_enter` | `Option<EventHandler<PointerEvent>>` | `None` | Pointer entered the rail host (Vue: the peek machine's enter edge). |
| `on_rail_pointer_leave` | `Option<EventHandler<PointerEvent>>` | `None` | Pointer left the rail host. |
| `on_rail_pointer_move` | `Option<EventHandler<PointerEvent>>` | `None` | Pointer moved over the rail host. |
| `on_rail_keydown` | `Option<EventHandler<KeyboardEvent>>` | `None` | Key pressed on the rail host (Vue: Escape closes the peek). |

<!-- api:end -->

## アクセシビリティ

- フレームは構成するリージョンの周りに実際の `header`、`main`、`footer` 要素を描画するので、シェルがページの最上位レイアウトのとき、各バンドは `banner` / `main` / `contentinfo` ランドマークになります。記事の中に入れ子にすればスコープが限定されます。
- サイドバーは `<aside>`（またはそれを囲むレールホストのラッパー）です。名前が付いてはじめて `complementary` ランドマークになるため、中のナビゲーションは見出しで始めるか、nav 自体にラベルを持たせるべきです。
- モバイルドロワーは独自のフォーカスと閉じる挙動を持つ本物の `Drawer` です。フレームはいつマウントするかだけを決めます。`mobile_open` はホスト制御なので、フラグを書き戻し忘れたホストはドロワースクリムの背後でドロワーを開いたままにします。
- ヘッダースロットが描画するハンバーガーはスロット自身のコントロール（`showHamburger`）から来ます。フレームは描かないので、トグルのアクセシブル名はヘッダーの責任です（`AdminHeader` は自前のボタンに名前を用意しています）。
- フッターバンドは `position: fixed` でツールバーの z-index を持つため、その下までスクロールしたコンテンツは視覚的に覆われます。最後の行まで到達できるようにするのは、バンドの高さを確保すること（`footer` スロットを埋めるか、`footer_height` を明示する）です。

## 関連コンポーネント

- [AdminHeader](./admin-header.md) — このシェルの `header` スロットに入る 3 ゾーンのトップバーで、モバイル用ハンバーガーとユーザードロップダウンを持ちます。
