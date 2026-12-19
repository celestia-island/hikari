---
title: 管理ヘッダー
icon: panel-top
component:
  layer: layer3
  group: page-scaffold
  order: 702
  parent: admin-shell
  vue: HkAdminHeader
  rust: AdminHeader
---

# AdminHeader

`HkAdminHeader` はコンソールの 3 ゾーンのトップバーです。ハンバーガーとサインイン済みのアイデンティティ（アバタートリガーとユーザードロップダウン付き）を持つ開始ウィング、ページ所有のコントロール用の中央ウィング、アクションクラスター、任意の緊急停止、テーマトグル用の終了ウィングからなります。このバーが示すのは*どこに*いるかであり、*誰*であるかは決して示しません。サインイン名はドロップダウンのアイデンティティブロックにあり、バー自身のテキストは現在のビューのタイトルです。

- [AdminShell](./admin-shell.md) / [FaceShell](./face-shell.md) の `header` スロットです。シェルはモバイル用ハンバーガーと中央グループの入力をバーに渡し、バーは必要なドロワーイベントをシェルに返します。
- スマートフォンではバーは `avatarAction="drawer"` モードに切り替わり、アバターはドロップダウンではなくナビゲーション用ドロワーの開閉ボタンになります。
- 緊急停止のクラスターはバーが持つ唯一の破壊的コントロールで、ホストごとのオプトインであり、デフォルトでは無効です。

## インポート

```tsx
import { HkAdminHeader } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // AdminHeader, AdminHeaderProps, AdminHeaderAvatarAction, AdminHeaderGroup, LocaleOption
use hikari_components::prelude::*; // rsx!, VNode, Element, event_handler
```

`HkAdminHeader` は自分自身として、また `HAdminHeader` として Vue のバレルにあり、ホストのラッパーが型付けできるスロットペイロード型も揃っています。Rust 側では `AdminHeader` がプロップをプレリュードした**クレートルート**のコンポーネントで、`rsx!` ブロック形式が使えます。補助的なデータ型（`AdminHeaderGroup`、`AdminHeaderAvatarAction`、`LocaleOption`、`PopoverAnchorRect`）もクレートルートです。バーは**どちらの言語でもスタイルシートを持ちません**。書くクラスはすべて管理用トークンシートのホストユーティリティクラスなので、そのクロームを同梱しないホストはマークアップを得ても見た目は得られません。

## 3 つのウィングとアイデンティティ

開始ウィングは順に、ハンバーガー（`show_hamburger` があるとき）、アバタートリガー（アイデンティティがマウントされているとき）、ドロワーモードのスペーサー、タイトル（メニューモードのみ）を持ちます。ドロップダウンのサーフェスの内側では、バーはアイデンティティブロック（処理中スピナー、または名前・メール・グループバッジ付きのプロフィールカード）を描画し、次にメニュー行を項目順に、次に `logout` より前のホスト行を、次に中央ウィングを、最後に終了ウィングを描画します。アイデンティティ（名前またはメール）のあるメニューでは、「アバター」行は `avatar-modal` スロットの有無に従います。エディターを持たないホストはスロットを渡さず、この行も出ません。スロットが渡されている限り、その中身が何を描いても行は残ります。この規則が管轄するのは「アバター」行だけです——言語のカスケード、外部リンク、ホスト独自の `user-menu-items` / `user-menu-extra` の行、ログアウトは、それぞれの props とスロットに従います。構造上「アバター」行を持たないメニュー形態が二つあります。アイデンティティがまだ読み込まれていない間、メニューにはホストがどのスロットを渡していても強制サインアウトの一行だけが並びます。また、ブランド付きのデスクトップ面（メニューモードで `brand` / `brandSrc` が渡された場合）はドロップダウン自体をマウントしません。

`manage-identity-mounting` はデフォルトではなく実際のルールです。トリガーは、ホストが `username`、`user_email`、`avatar_url`、`signing_in_label`、または強制サインアウトのいずれかを渡したときにだけ描画され、Vue の `identityMounted` computed と一致します。アバターの文字はどちらの実装でも空の名前に対して `?` にフォールバックし、`avatar_url` は制御された失敗ラッチ（`avatar_failed`）付きの画像として描画されます。壊れた画像はホストが所有する状態だからです。

```hikari tsx
import { HkAdminHeader } from "@celestia-island/hikari";

export default () => (
  <HkAdminHeader
    title="Providers"
    username="ada"
    userEmail="ada@example.com"
    avatarUrl="https://example.com/avatar.png"
    userGroups={[{ id: "admins", name: "Administrators" }]}
    onLogout={() => {}}
    onHamburger={() => {}}
    showHamburger
  />
);
```

```hikari rust
fn top_bar() -> VNode {
    let bar = AdminHeader(AdminHeaderProps {
        title: "Providers".to_string(),
        username: "ada".to_string(),
        user_email: "ada@example.com".to_string(),
        avatar_url: "https://example.com/avatar.png".to_string(),
        user_groups: vec![],
        signing_in_label: None,
        show_hamburger: true,
        ..Default::default()
    });
    tairitsu_vdom::VNode::Fragment(vec![bar])
}
rsx! { div { {top_bar()} } }
```

タイトルはアバターの隣にあり、ユーザーではなく現在のビューです。グループチップはドロップダウンの中の小さなバッジとして描画されます。ドロップダウンについてこの静的な描写に含まれるものは何もありません。それを決めるのは後述の `user_menu_open` です。

## ドロップダウン、そのアンカー、制御状態

`user_menu_open` は**ミラーでは**制御フラグです。Vue ではバーが開閉状態を内部で持ち、初期化や読み取りのためのプロップはありません。アバターの押下は `avatarAction="menu"` モードでこれをトグルし、`"drawer"` モードでは `avatarClick` を発火します（その後シェルがナビゲーション用ドロワーを開き、その `userPanel` フッターが同じユーザーコンテンツを運びます）。行はキー（`avatar`、`locale:<code>`、`go-to-frontend`、`logout`、`force-signout`）とともに `on_menu_select` で報告し、バーは行の押下、Escape、またはホストのフラグ書き戻しでドロップダウンを閉じます。ミラーはそのディスパッチを純粋な `admin_header_menu_action` として公開します。

サーフェスは矩形にアンカーされます。`menu_anchor` は任意の `PopoverAnchorRect` で（ミラーは要素 ID から `feedback::popover::anchor_rect_from_element_id` を使って測ります）、なければパネルは最も近い位置指定された祖先に固定されます。`menu_offset` は隙間で、`HkMenu` と同じくデフォルトは 6 です。

```hikari tsx
import { HkAdminHeader } from "@celestia-island/hikari";

export default () => (
  <HkAdminHeader
    title="Providers"
    username="ada"
    userEmail="ada@example.com"
    userGroups={[{ id: "admins", name: "Administrators" }, { id: "ops", name: "Operations" }]}
    localeOptions={[{ code: "en", label: "English" }, { code: "zh-Hans", label: "简体中文" }]}
    currentLocale="en"
    goToFrontendLabel="Go to frontend"
    logoutLabel="Sign out"
    onLocaleSelect={() => {}}
    onLogout={() => {}}
  />
);
```

```hikari rust
fn open_dropdown() -> VNode {
    let bar = AdminHeader(AdminHeaderProps {
        title: "Providers".to_string(),
        username: "ada".to_string(),
        user_email: "ada@example.com".to_string(),
        user_groups: vec![],
        locale_options: vec![LocaleOption {
            code: "en".to_string(),
            label: "English".to_string(),
        }],
        current_locale: Some("en".to_string()),
        go_to_frontend_label: Some("Go to frontend".to_string()),
        logout_label: Some("Sign out".to_string()),
        user_menu_open: true,
        ..Default::default()
    });
    tairitsu_vdom::VNode::Fragment(vec![bar])
}
rsx! { div { {open_dropdown()} } }
```

Vue のカードはドロップダウンの内容（グループ、ロケール、行のラベル）を設定しますが、開閉状態は内部のままにします。Vue ではバーが `userMenuOpen` を持ち、あらかじめ開くためのプロップはないからです。Rust のカードは `user_menu_open: true` を渡します。ミラーでは制御プロップなので受け入れられ、そのカードは開いたサーフェスを描画します。まずアイデンティティブロック、次に行、サインアウトには危険色のインク、現在のロケールにはチェックが付きます。2 つを並べてみると、2 つの API が形として分岐するのはここだけです。Vue はドロップダウンのエンジン（内部の `HkMenu`）を隠し、ミラーはその状態を公開します。

## アクションクラスター、緊急停止、差分

`actions`（Vue）/ `header_actions`（ミラー）は、終了ウィングのクラスターとして順に描画される vnode のフラットなリストです。`AdminShell` の内側では Vue のラッパーが提供するアクションバーからこのリストを供給するため、ほとんどのホストはこれを渡しません。`FaceShell` を直接使うフェイスは自分で渡します。

緊急停止は `show_emergency_stop` でオプトインし、待機時と作動時のラベル / ツールチップの組（`emergency_stop_label` / `.._title` と `.._active_label` / `.._active_title` の変種）、`emergency_stop_active` のインク（`is-active`）、押下中の `emergency_stop_loading` を伴います。`emergency_stop_extra` はその後に、`theme_toggle` はさらにその後に描画されます。`center` はページ所有の中央グループ（フィルターストリップ、セグメント化ピッカーなど）です。Vue ではシェルの中央チャネルから届き、ミラーでは素のプロップです。

**[D]** 文書化された差分は次のとおりです。`avatar_failed` と `menu_avatar_failed` は内部の画像ラッチではなく制御プロップです（ホストが URL の変更でリセットします）。ドロップダウンの*エンジン*はミラーされません。Vue の `HkMenu` がレベルパスとホバー退出の猶予を持つのに対し、ミラーは選択パネルのサーフェス上に 1 つの `hk-menu-level` を描画し、行の押下、Escape、またはホストのフラグで閉じます。`chrome` は `--chrome` のインセットクラスを選ぶだけで、ウィンドウコントロール自体はホスト自身のスロットから届きます。処理中のアイデンティティクラスターは `on_force_sign_out.is_some()` でマウントされるので、ラベルのないハンドラーでもトリガーが生成されます。そして Vue の `user-menu-extra` の末尾バンドにはまだミラーがありません。

```hikari tsx
import { HkAdminHeader, HkIconButton } from "@celestia-island/hikari";

export default () => (
  <div>
    <HkAdminHeader
      title="Providers"
      username="ada"
      userEmail="ada@example.com"
      actions={[<HkIconButton icon="Settings" aria-label="Settings" key="s" />]}
      showEmergencyStop
      emergencyStopActive
      emergencyStopActiveLabel="Stop engaged"
      emergencyStopLabel="Stop all jobs"
      emergencyStopLoading={false}
      onEmergencyStop={() => {}}
    />
    <HkAdminHeader avatarAction="drawer" signingInLabel="Signing in…" onAvatarClick={() => {}} />
  </div>
);
```

```hikari rust
fn action_wing() -> VNode {
    let bar = AdminHeader(AdminHeaderProps {
        title: "Providers".to_string(),
        username: "ada".to_string(),
        user_email: "ada@example.com".to_string(),
        show_emergency_stop: true,
        emergency_stop_active: true,
        emergency_stop_active_label: "Stop engaged".to_string(),
        emergency_stop_label: "Stop all jobs".to_string(),
        center: Some(tairitsu_vdom::VNode::Text(VText::new("Region: cn-east"))),
        ..Default::default()
    });
    tairitsu_vdom::VNode::Fragment(vec![bar])
}
rsx! { div { {action_wing()} } }
```

最初のカードはページ所有の中央グループを伴う作動中の緊急停止、2 つ目は処理中のアイデンティティのドロワーモードで、アバターがドロワーの開閉ボタンになり、タイトルもアイデンティティもバーの外に留まります。ミラーの `signing_in_label` も同じオプトインです。渡せばユーザー名がまだなくてもクラスターがマウントされます。

<!-- api:start -->
## API

### Vue

**プロップ**

| 名前 | 型 | デフォルト | 必須 |
| --- | --- | --- | --- |
| `title` | `String` | `""` | — |
| `showHamburger` | `Boolean` | `false` | — |
| `compact` | `Boolean` | `false` | — |
| `chrome` | `Boolean` | `false` | — |
| `actions` | `Array as PropType<VNode[]>` | `() => []` | — |
| `username` | `String` | `""` | — |
| `avatarUrl` | `String` | `""` | — |
| `userEmail` | `String` | `""` | — |
| `userGroups` | `Array as PropType<{ id: string; name: string }[]>` | `() => []` | — |
| `avatarAction` | <code>String as PropType&lt;"menu" &#124; "drawer"&gt;</code> | `"menu"` | — |
| `signingInLabel` | `String` | `undefined` | — |
| `onForceSignOut` | `Function` | `undefined` | — |
| `forceSignOutLabel` | `String` | `undefined` | — |
| `showEmergencyStop` | `Boolean` | `false` | — |
| `emergencyStopActive` | `Boolean` | `false` | — |
| `emergencyStopActiveLabel` | `String` | `""` | — |
| `emergencyStopActiveTitle` | `String` | `""` | — |
| `emergencyStopLabel` | `String` | `""` | — |
| `emergencyStopTitle` | `String` | `""` | — |
| `emergencyStopLoading` | `Boolean` | `false` | — |
| `avatarMenuLabel` | `String` | `undefined` | — |
| `avatarTriggerLabel` | `String` | `undefined` | — |
| `localeMenuLabel` | `String` | `undefined` | — |
| `localeOptions` | `Array as PropType<LocaleOption[]>` | `() => []` | — |
| `currentLocale` | `String` | `undefined` | — |
| `items` | `Array as PropType<HkMenuItem[]>` | `undefined` | — |
| `logoutLabel` | `String` | `undefined` | — |
| `adminGroupLabel` | `String` | `undefined` | — |
| `goToFrontendLabel` | `String` | `undefined` | — |
| `brandSrc` | `String` | `undefined` | — |
| `brandAlt` | `String` | `""` | — |

**イベント**

| イベント | ペイロード |
| --- | --- |
| `logout` | — |
| `goToFrontend` | — |
| `hamburger` | — |
| `avatarClick` | — |
| `emergencyStop` | — |
| `localeSelect` | `string` |
| `select` | `string, HkMenuItem` |

### Rust

**プロップ** — `AdminHeader`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `title` | `String` | `""` | The open view's title — the bar labels WHERE you are, never who you are (empty hides the node). |
| `show_hamburger` | `bool` | `false` | Show the hamburger (mobile: the shell's drawer trigger). |
| `compact` | `bool` | `false` | Compact bar (`s-glass-header--compact`). |
| `chrome` | `bool` | `false` | Chrome inset (`s-glass-header--chrome`): pass true iff the bar renders the window controls, so the right inset follows the window-controls contract instead of the content inset. |
| `header_actions` | `Vec<Element>` | `[]` | The action cluster (Vue: `actions`, the action-bar channel's rows). |
| `header_action_slots` | `Vec<(PageActionRegistration, Element)>` | `[]` | The header action cluster WITH slot identity (Vue: the ranked `provideActionBar` registrations, relayed as the header slot's `actions` VNodes). |
| `username` | `String` | `""` | Signed-in name: the avatar fallback letter, the dropdown identity block and the pending-state branch. |
| `avatar_url` | `String` | `""` | Avatar image URL (empty renders the letter fallback). |
| `user_email` | `String` | `""` | Signed-in email (the dropdown identity block's second line). |
| `user_groups` | `Vec<AdminHeaderGroup>` | `[]` | Permission groups (the dropdown's badge row). |
| `avatar_action` | `AdminHeaderAvatarAction` | `AdminHeaderAvatarAction::Menu` | What the avatar trigger does (Vue: `avatarAction`). |
| `signing_in_label` | `Option<String>` | `None` | Pending-identity label (also the opt-in that mounts the cluster while the identity is still loading). |
| `force_sign_out_label` | `Option<String>` | `None` | Pending-state escape hatch label (see `AdminHeaderProps::on_force_sign_out`). |
| `show_emergency_stop` | `bool` | `false` | Show the emergency-stop button. |
| `emergency_stop_active` | `bool` | `false` | The stop is currently engaged (`is-active`). |
| `emergency_stop_active_label` | `String` | `""` | Engaged label (Vue: `emergencyStopActiveLabel`). |
| `emergency_stop_active_title` | `String` | `""` | Engaged tooltip (Vue: `emergencyStopActiveTitle`). |
| `emergency_stop_label` | `String` | `""` | Resting label (Vue: `emergencyStopLabel`). |
| `emergency_stop_title` | `String` | `""` | Resting tooltip (Vue: `emergencyStopTitle`). |
| `emergency_stop_loading` | `bool` | `false` | Busy state: renders `is-loading` and disables the button. |
| `avatar_menu_label` | `Option<String>` | `None` | Dropdown label overrides (fall back to the i18n bundle). |
| `avatar_trigger_label` | `Option<String>` | `None` | Accessible label for the avatar trigger (`aria-label`). |
| `locale_menu_label` | `Option<String>` | `None` | Language row label override. |
| `locale_options` | `Vec<LocaleOption>` | `[]` | The offered locales (the Language cascade); empty hides the row. |
| `current_locale` | `Option<String>` | `None` | The active locale code (the cascade's check). |
| `logout_label` | `Option<String>` | `None` | Logout row label override. |
| `admin_group_label` | `Option<String>` | `None` | The "Administrators" chip label override. |
| `go_to_frontend_label` | `Option<String>` | `None` | "Go to frontend" row label: the row is hidden unless provided. |
| `avatar_failed` | `bool` | `false` | CONTROLLED trigger-image failure latch (Vue: `avatarFailed` inside HkAvatarButton). |
| `menu_avatar_failed` | `bool` | `false` | CONTROLLED dropdown-image failure latch (Vue: `menuAvatarFailed`). |
| `user_menu_open` | `bool` | `false` | CONTROLLED dropdown visibility (Vue: `userMenuOpen`). |
| `menu_anchor` | `Option<PopoverAnchorRect>` | `None` | The trigger rect to anchor the dropdown against (`feedback::popover::anchor_rect_from_element_id` measures one by id). |
| `menu_offset` | `f64` | `6.0` | Gap between the bar and the surface (Vue: HkMenu's `offset` default 6). |
| `center` | `Option<Element>` | `None` | Page-owned centre group (filter strips, segmented pickers). |
| `emergency_stop_extra` | `Option<Element>` | `None` | Extra controls appended after the emergency stop. |
| `theme_toggle` | `Option<Element>` | `None` | The right wing's trailing control (Vue: `slots['theme-toggle']`). |
| `avatar_modal` | `Option<Element>` | `None` | Host-owned avatar editor, rendered after the bar (Vue: the scoped `avatar-modal` slot — the host owns its open state, see the header). |
| `menu_identity` | `Option<Element>` | `None` | Host-owned identity block for the dropdown (Vue: the `identity` slot). |
| `user_menu` | `Option<Element>` | `None` | Host-owned dropdown body; wins over the built-in rows. |
| `user_menu_items` | `Option<Element>` | `None` | Host-owned account rows seated directly above the logout row (Vue: the `user-menu-items` slot, carried by HkMenu's `before-item` splice). |
| `items` | `Option<Vec<AdminHeaderMenuItem>>` | `None` | Host-owned dropdown rows (Vue: the `items` prop). |
| `on_hamburger` | `Option<EventHandler<()>>` | `None` | Hamburger pressed (Vue: the `hamburger` emit). |
| `on_avatar_click` | `Option<EventHandler<()>>` | `None` | Avatar trigger pressed in DRAWER mode (Vue: the `avatarClick` emit). |
| `on_user_menu_change` | `Option<EventHandler<bool>>` | `None` | Fires with the desired dropdown state (Vue: HkMenu's `update:open`). |
| `on_menu_select` | `Option<EventHandler<String>>` | `None` | Fires with the selected row key; see `admin_header_menu_action` for the dispatch Vue performs on the same key. |
| `on_force_sign_out` | `Option<EventHandler<()>>` | `None` | The pending-state escape hatch (Vue: the `onForceSignOut` function prop; its PRESENCE mounts the cluster). |
| `on_emergency_stop` | `Option<EventHandler<()>>` | `None` | Emergency stop pressed (Vue: the `emergencyStop` emit). |
| `on_locale_select` | `Option<EventHandler<String>>` | `None` | A language child was chosen (Vue: the `localeSelect` emit). |
| `on_go_to_frontend` | `Option<EventHandler<()>>` | `None` | The frontend row was chosen (Vue: the `goToFrontend` emit). |
| `on_logout` | `Option<EventHandler<()>>` | `None` | The logout row was chosen (Vue: the `logout` emit). |
| `on_avatar_error` | `Option<EventHandler<()>>` | `None` | The trigger image failed to load (sets the controlled `avatar_failed`). |
| `on_menu_avatar_error` | `Option<EventHandler<()>>` | `None` | The dropdown image failed to load (sets `menu_avatar_failed`). |

<!-- api:end -->

## アクセシビリティ

- バーは `<header>` です。シェルのフレーム内ではページの `banner` にはならずシェルにスコープされます。ウィンドウタイトルの下に置かれるクロームバンドには、それが正しいランドマークです。
- アバタートリガーは `<button>` で、`aria-haspopup` と `aria-expanded` が `user_menu_open` を反映します。アクセシブル名は `avatar_trigger_label` プロップ（Vue では `avatarTriggerLabel`）なので、アバターだけのトリガーを描画するホストは必ず渡さなければなりません。空の alt を持つ画像と文字の span だけでは名前が付かないからです。
- ハンバーガーはラベルの span の中にハンバーガーのグリフを入れた本物のボタンなので、アクセシブル名はホストが渡す描画テキストから来ます。シェルは表示するかどうかだけを決めます。
- ドロップダウンのサーフェスは `role="menu"` のレベルを持ち、項目ごとに 1 つの `hk-menu-row` ボタン、予約されたチェック列（`data-on` / `data-checked`）、ログアウト行には危険色のインクが付きます。`HkMenu` が描画するのと同じ文法なので、キーボードユーザーはリンクの羅列ではなくメニューに出会います。
- 緊急停止は本物のボタンで、読み込み中は `disabled`、作動中は `is-active` を持ちます。可視ラベルは作動時に `emergency_stop_active_label`、それ以外では `emergency_stop_label` で、`title` 属性が対応するツールチップを運びます。どちらも渡さなければなりません。コンポーネントは文字列をローカライズせずそのまま描画するからです。
- 処理中のアイデンティティブロックは、メニュー行の代わりにスピナーと `signing_in_label` の文を描画するので、アイデンティティがなく操作対象がない間は行のアクションはアナウンスされません。このモードは別のステータスメッセージではなく、*何がないか*によって告げられます。

## 関連コンポーネント

- [AdminShell](./admin-shell.md) — このバーが作られたフレームです。モバイル用ハンバーガーの入力と中央チャネルを供給し、バーを `header` スロットにマウントします。
