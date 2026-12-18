---
title: 管理頁頭
icon: panel-top
component:
  layer: layer3
  group: page-scaffold
  order: 702
  parent: admin-shell
  vue: HkAdminHeader
  rust: AdminHeader
---

# AdminHeader 管理頁頭

`HkAdminHeader` 是主控台的三區頂列：起點翼放漢堡選單與登入身分（含頭像觸發器與使用者下拉層），中央翼放頁面自有的控制項，終點翼放動作簇、選填的緊急停止與主題切換。它標示的是你*在哪*，從不是你*是誰*——登入名稱住在下拉層的身分區塊裡，而頂列自己的文字是當前檢視的標題。

- 它是 [AdminShell](./admin-shell.md) / [FaceShell](./face-shell.md) 的 `header` 插槽：外殼把行動端漢堡選單與中央群組的輸入交給它，它再把外殼需要的抽屜事件交回去。
- 在手機上這個頂列切到 `avatarAction="drawer"` 模式，頭像變成導覽抽屜的開啟者，而不再是下拉層。
- 緊急停止簇是這個頂列擁有的唯一破壞性控制項；它由宿主選擇啟用，預設關閉。

## 匯入

```tsx
import { HkAdminHeader } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // AdminHeader, AdminHeaderProps, AdminHeaderAvatarAction, AdminHeaderGroup, LocaleOption
use hikari_components::prelude::*; // rsx!, VNode, Element, event_handler
```

`HkAdminHeader` 以自己的名字與 `HAdminHeader` 出現在 Vue barrel 中，並附上宿主包裝器可以據以標註型別的插槽負載型別。在 Rust 一側，`AdminHeader` 是 **crate 根**元件、props 在 prelude 裡，所以 `rsx!` 區塊寫法可用；輔助資料型別（`AdminHeaderGroup`、`AdminHeaderAvatarAction`、`LocaleOption`、`PopoverAnchorRect`）也在 crate 根。這個頂列在兩種語言裡都**沒有樣式表**——它寫的每個類別都是來自管理端 token 樣式表的宿主工具類別——所以沒帶那套外觀的宿主只會得到標記，得不到外觀。

## 三個翼與身分

起點翼依序放著：漢堡選單（`show_hamburger` 為真時）、頭像觸發器（有身分掛載時）、抽屜模式的間隔，以及標題（僅選單模式）。在下拉層表面內，這個頂列渲染身分區塊——等待中的轉圈或含名稱、電子郵件與群組徽章的個人檔案卡——接著是依項目順序排的選單列、`logout` 之前的宿主列、中央翼，然後是終點翼。在帶身分（名稱或電子郵件）的選單上，「頭像」行跟著 `avatar-modal` 槽是否存在走：沒接編輯器的宿主不提供該槽，也就沒有這一行；只要提供了槽，無論槽體渲染什麼，這一行都在。這條規則只管「頭像」行——語言級聯、外鏈、宿主自己的 `user-menu-items` / `user-menu-extra` 行與登出，各隨自己的 props 與插槽。有兩種選單形態天生沒有「頭像」行：身分尚未載入時，選單只列強制登出一列，宿主提供什麼插槽都一樣；帶品牌標誌的桌面形態（選單模式下提供了 `brand` / `brandSrc`）則根本不掛下拉。

`manage-identity-mounting` 是一條實際規則，不是預設值：只有當宿主提供 `username`、`user_email`、`avatar_url`、`signing_in_label` 之一或強制登出時，觸發器才渲染——與 Vue 的 `identityMounted` computed 一致。名稱若為空，兩種實作都把頭像字母回落到 `?`；`avatar_url` 會渲染圖片並帶受控的失敗鎖存（`avatar_failed`），因為壞掉的圖片是宿主擁有的狀態。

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

標題就坐在頭像旁邊，代表當前檢視而不是使用者；群組晶片在下拉層裡渲染成小徽章。這張靜態框架裡沒有任何下拉層相關的東西——那由下面的 `user_menu_open` 決定。

## 下拉層、它的錨點與受控狀態

`user_menu_open` 在**鏡像裡**是受控旗標；在 Vue 裡這個頂列自己握有開啟狀態，沒有 prop 可以預先種或讀取。按頭像在 `avatarAction="menu"` 模式下切換它，在 `"drawer"` 模式下發出 `avatarClick`（外殼接著開啟導覽抽屜，抽屜的 `userPanel` 頁腳帶同樣的使用者內容）。列透過 `on_menu_select` 帶 key 回報——`avatar`、`locale:<code>`、`go-to-frontend`、`logout`、`force-signout`——而頂列會在列被按壓、Escape、或宿主把旗標寫回去時關閉下拉層；鏡像把這個分派匯出為純函式 `admin_header_menu_action`。

這個表面錨定在一個矩形上：`menu_anchor` 是選填的 `PopoverAnchorRect`（鏡像會經由 `feedback::popover::anchor_rect_from_element_id`，從元素 id 量出一個），沒有它時面板釘在最近的定位祖先上。`menu_offset` 是間隙，預設 6，與 `HkMenu` 相同。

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

Vue 卡片設定了下拉層的內容（群組、語言、列標籤），但讓它的開啟狀態留在內部——在 Vue 裡頂列擁有 `userMenuOpen`，沒有 prop 可以預先開啟它。Rust 卡片傳 `user_menu_open: true`，鏡像接受它，因為在鏡像裡它是受控 prop，所以那張卡片畫出開啟的表面：先身分區塊，然後是各列，登出列帶危險墨色，當前語言帶勾選。把兩者並排看，這是兩個 API 在形狀上分岔的唯一地方：Vue 把下拉層引擎藏起來（內部是一個 `HkMenu`），鏡像把它的狀態攤開。

## 動作簇、緊急停止與差異

`actions`（Vue）／`header_actions`（鏡像）是 vnode 的扁平清單，依序渲染為終點翼的動作簇。在 `AdminShell` 內，Vue 包裝器用它所提供的動作列來餵這份清單，所以大多數宿主從不傳它；直接消費 `FaceShell` 的面則傳自己的。

緊急停止經由 `show_emergency_stop` 選擇啟用，帶一組靜止與啟動的標籤／提示對（`emergency_stop_label` / `.._title` 與 `.._active_label` / `.._active_title` 變體）、一個 `emergency_stop_active` 墨色（`is-active`），以及為按壓進行中的 `emergency_stop_loading`。`emergency_stop_extra` 接在它之後渲染，`theme_toggle` 再之後。`center` 是頁面自有的中央群組（一條篩選條、一個分段選擇器）——在 Vue 裡它來自外殼的中央通道，在鏡像裡則是單純的 prop。

**[D]** 已記載的差異：`avatar_failed` 與 `menu_avatar_failed` 是受控 props 而非內部的圖片鎖存（宿主在 URL 變更時重置它們）；下拉層*引擎*沒有被鏡像——Vue 的 `HkMenu` 擁有層級路徑與懸停離開的時間窗，而鏡像只在選取面板的表面上渲染一個 `hk-menu-level`，並在列被按壓、Escape 或宿主旗標時關閉；`chrome` 只選擇 `--chrome` 內距類別，視窗控制項本身經由宿主自己的插槽傳入；等待身分的動作簇在 `on_force_sign_out.is_some()` 時掛載，所以一個沒有標籤的處理器仍會產生觸發器；而 Vue 的 `user-menu-extra` 尾帶還沒有鏡像。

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

第一張卡片是啟動的緊急停止配上頁面自有的中央群組；第二張是等待身分的抽屜模式，頭像變成抽屜的開啟者，標題與身分都留在頂列之外。鏡像的 `signing_in_label` 是同樣的選擇啟用：傳了它就會掛載動作簇，即使還沒有使用者名稱。

<!-- api:start -->
## API

### Vue

**屬性**

| 名稱 | 類型 | 預設值 | 必填 |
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

**事件**

| 事件 | 負載 |
| --- | --- |
| `logout` | — |
| `goToFrontend` | — |
| `hamburger` | — |
| `avatarClick` | — |
| `emergencyStop` | — |
| `localeSelect` | `string` |
| `select` | `string, HkMenuItem` |

### Rust

**屬性** — `AdminHeader`

| 屬性 | 類型 | 預設值 | 說明 |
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

## 無障礙

- 這個頂列是 `<header>`；在外殼框架內，它的作用域限於外殼，而不會變成頁面的 `banner`——對位於視窗標題底下的外觀帶而言，這才是正確的地標。
- 頭像觸發器是 `<button>`，帶 `aria-haspopup` 與反映 `user_menu_open` 的 `aria-expanded`；它的無障礙名稱是 `avatar_trigger_label` prop（或 Vue 的 `avatarTriggerLabel`），所以只渲染頭像的觸發器必須傳一個，因為空 alt 的圖片加上字母 span 不會給它名字。
- 漢堡選單是真正的按鈕，漢堡字形放在一個標籤 span 裡，所以它的無障礙名稱來自宿主提供的渲染文字；外殼只決定它是否顯示。
- 下拉層表面承載一個 `role="menu"` 層級，每個項目一個 `hk-menu-row` 按鈕、一個保留的勾選欄（`data-on` / `data-checked`），登出列帶危險墨色——與 `HkMenu` 渲染的文法相同，所以鍵盤使用者遇到的是選單，而不是一串連結。
- 緊急停止是真正的按鈕，載入中帶 `disabled`，啟動中帶 `is-active`；啟動狀態的可見標籤是 `emergency_stop_active_label`，否則為 `emergency_stop_label`，而 `title` 屬性帶對應的提示——兩者都必須傳，因為元件逐字渲染這些字串，而不是做本地化。
- 等待身分的區塊以轉圈與 `signing_in_label` 句子取代選單列，所以在還沒有身分可作用時，列動作不會被播報——這個模式是靠「少了什麼」被宣告的，而不是靠另一條狀態訊息。

## 相關元件

- [AdminShell](./admin-shell.md) —— 這個頂列所屬的框架：它提供行動端漢堡選單的輸入與中央通道，並把頂列掛在它的 `header` 插槽裡。
