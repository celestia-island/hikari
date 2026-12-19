---
title: Шапка административной панели
icon: panel-top
component:
  layer: layer3
  group: page-scaffold
  order: 702
  parent: admin-shell
  vue: HkAdminHeader
  rust: AdminHeader
---

# AdminHeader Шапка административной панели

`HkAdminHeader` — трёхзонная верхняя панель консоли: начальное крыло с гамбургером и идентичностью вошедшего пользователя (с триггером аватара и пользовательским выпадающим списком), центральное крыло для элементов управления, принадлежащих странице, и конечное крыло для кластера действий, необязательной аварийной остановки и переключателя темы. Она обозначает, *где* ты находишься, и никогда — *кто* ты: имя вошедшего пользователя живёт в блоке идентичности выпадающего списка, а собственный текст панели — это заголовок текущего представления.

- Это слот `header` у [AdminShell](./admin-shell.md) / [FaceShell](./face-shell.md): оболочка передаёт панели мобильный гамбургер и входные данные центральной группы, а панель возвращает оболочке нужные ей события выдвижной панели.
- На телефонах панель переключается в режим `avatarAction="drawer"`, где аватар становится открывашкой навигационной выдвижной панели, а не выпадающего списка.
- Кластер аварийной остановки — единственный деструктивный элемент управления, которым владеет панель; он включается хостом по желанию и по умолчанию выключен.

## Импорт

```tsx
import { HkAdminHeader } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // AdminHeader, AdminHeaderProps, AdminHeaderAvatarAction, AdminHeaderGroup, LocaleOption
use hikari_components::prelude::*; // rsx!, VNode, Element, event_handler
```

`HkAdminHeader` находится в barrel-файле Vue под собственным именем и под именем `HAdminHeader`, вместе с типами полезной нагрузки слотов, по которым обёртка хоста может типизироваться. На стороне Rust `AdminHeader` — это компонент **корня крейта** со свойствами в prelude, поэтому блочная форма `rsx!` работает; вспомогательные типы данных (`AdminHeaderGroup`, `AdminHeaderAvatarAction`, `LocaleOption`, `PopoverAnchorRect`) тоже находятся в корне крейта. Панель **не несёт стилей ни в одном из двух языков** — каждый класс, который она пишет, это служебный класс хоста из таблицы токенов административной панели, — поэтому хост, который не поставляет эту обвязку, получит разметку, но не внешний вид.

## Три крыла и идентичность

Начальное крыло держит по порядку: гамбургер (когда `show_hamburger`), триггер аватара (когда смонтирована идентичность), распорку режима выдвижной панели и заголовок (только в режиме меню). Внутри поверхности выпадающего списка панель отрисовывает блок идентичности (крутящийся индикатор ожидания или карточку профиля с именем, email и бейджами групп), затем строки меню в порядке пунктов, затем строки хоста перед `logout`, затем центральное крыло, затем конечное крыло. В меню с идентичностью (имя или email) строка «Аватар» следует НАЛИЧИЮ слота `avatar-modal`: у хоста без редактора слота нет и этой строки нет, а предоставленный слот сохраняет строку, что бы ни отображало его тело. Это правило относится только к строке «Аватар» — каскад языка, внешняя ссылка, строки `user-menu-items` / `user-menu-extra` самого хоста и выход следуют своим собственным props и слотам. У двух форм меню по построению нет строки «Аватар»: пока идентичность ещё не загружена, меню содержит только строку принудительного выхода, какие бы слоты ни передавал хост; а фирменная настольная грань (`brand` / `brandSrc` в режиме меню) вовсе не монтирует выпадающий список.

`manage-identity-mounting` — это настоящее правило, а не значение по умолчанию: триггер отрисовывается только тогда, когда хост передал один из `username`, `user_email`, `avatar_url`, `signing_in_label` или принудительный выход, — так же, как вычисляемое свойство `identityMounted` в Vue. Буква аватара откатывается к `?` при пустом имени в обеих реализациях, а `avatar_url` отрисовывает изображение с управляемой защёлкой отказа (`avatar_failed`), потому что сломанное изображение — это состояние, которым владеет хост.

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

Заголовок стоит рядом с аватаром и обозначает текущее представление, а не пользователя; чип группы отрисовывается как небольшой бейдж внутри выпадающего списка. Ничего, связанного с выпадающим списком, в этом статичном кадре нет — это решает `user_menu_open`, ниже.

## Выпадающий список, его привязка и его управляемое состояние

`user_menu_open` — управляемый флаг **в зеркале**; в Vue панель владеет открытым состоянием внутри себя, и свойства, чтобы его задать или прочитать, нет. Нажатие на аватар переключает его в режиме `avatarAction="menu"` и эмитит `avatarClick` в режиме `"drawer"` (тогда оболочка открывает навигационную выдвижную панель, которая несёт то же пользовательское содержимое в своём подвале `userPanel`). Строки сообщают о выборе через `on_menu_select` с ключом — `avatar`, `locale:<code>`, `go-to-frontend`, `logout`, `force-signout` — а панель закрывает выпадающий список при нажатии на строку, по Escape или когда хост записывает флаг обратно; зеркало предоставляет эту диспетчеризацию как чистую функцию `admin_header_menu_action`.

Поверхность привязана к прямоугольнику: `menu_anchor` — необязательный `PopoverAnchorRect` (зеркало измеряет его по id элемента через `feedback::popover::anchor_rect_from_element_id`), а без него панель прикрепляется к ближайшему позиционированному предку. `menu_offset` — это зазор, по умолчанию 6, как у `HkMenu`.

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

Карточка Vue настраивает содержимое выпадающего списка (группы, локали, подписи строк), но оставляет его открытое состояние внутренним — в Vue панель владеет `userMenuOpen`, и свойства, чтобы заранее его открыть, нет. Карточка Rust передаёт `user_menu_open: true`, и зеркало это принимает, потому что там это управляемое свойство, так что эта карточка рисует открытую поверхность: сначала блок идентичности, затем строки с опасными «чернилами» у выхода и галочкой у текущей локали. Положи две рядом — и это единственное место, где два API расходятся по форме: Vue прячет движок выпадающего списка (внутри — `HkMenu`), зеркало выставляет его состояние наружу.

## Кластер действий, аварийная остановка и отличия

`actions` (Vue) / `header_actions` (зеркало) — плоский список vnode, отрисовываемый как кластер конечного крыла, по порядку. Внутри `AdminShell` обёртка Vue наполняет этот список из панели действий, которую она предоставляет, поэтому большинство хостов никогда его не передаёт; интерфейс, который использует `FaceShell` напрямую, передаёт свой.

Аварийная остановка включается по желанию через `show_emergency_stop`, с парой подпись/подсказка для состояния покоя и для сработавшего состояния (`emergency_stop_label` / `.._title` и варианты `.._active_label` / `.._active_title`), «чернилами» `emergency_stop_active` (`is-active`) и `emergency_stop_loading` для нажатия в процессе. `emergency_stop_extra` отрисовывается после неё, `theme_toggle` — после него. `center` — это принадлежащая странице центральная группа (полоса фильтров, сегментированный выбор) — в Vue она приходит из центрального канала оболочки, а в зеркале это обычное свойство.

**[D]** Задокументированные отличия: `avatar_failed` и `menu_avatar_failed` — это управляемые свойства, а не внутренние защёлки изображения (хост сбрасывает их при смене URL); *движок* выпадающего списка не зеркалируется — `HkMenu` в Vue владеет путём уровней и окном ухода при наведении, а зеркало отрисовывает один `hk-menu-level` на поверхности панели выбора и закрывается при нажатии на строку, по Escape или по флагу хоста; `chrome` выбирает только класс отступа `--chrome`, а сами элементы управления окном приходят через собственные слоты хоста; кластер ожидания идентичности монтируется при `on_force_sign_out.is_some()`, поэтому обработчик без подписи всё равно порождает триггер; а у хвостовой полосы `user-menu-extra` в Vue зеркала пока нет.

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

Первая карточка — это сработавшая аварийная остановка с принадлежащей странице центральной группой; вторая — режим выдвижной панели с ожиданием идентичности, где аватар становится открывашкой выдвижной панели, а и заголовок, и идентичность остаются вне панели. `signing_in_label` в зеркале подчиняется тому же правилу включения по желанию: если его передать, кластер монтируется даже без имени пользователя.

<!-- api:start -->
## API

### Vue

**Свойства**

| Имя | Тип | По умолчанию | Обязательный |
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

**События**

| Событие | Полезная нагрузка |
| --- | --- |
| `logout` | — |
| `goToFrontend` | — |
| `hamburger` | — |
| `avatarClick` | — |
| `emergencyStop` | — |
| `localeSelect` | `string` |
| `select` | `string, HkMenuItem` |

### Rust

**Свойства** — `AdminHeader`

| Свойство | Тип | По умолчанию | Описание |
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

## Доступность

- Панель — это `<header>`; внутри рамки оболочки она ограничена оболочкой, а не становится `banner` страницы, и это правильный ориентир (landmark) для полосы обвязки, которая находится под заголовком окна.
- Триггер аватара — это `<button>` с `aria-haspopup` и `aria-expanded`, отражающим `user_menu_open`; его доступное имя — свойство `avatar_trigger_label` (или `avatarTriggerLabel` в Vue), поэтому хост, который отрисовывает триггер только из аватара, обязан его передать, поскольку изображение с пустым alt и span с буквой не дают ему имени.
- Гамбургер — настоящая кнопка с глифом гамбургера внутри span с подписью, поэтому его доступное имя приходит из отрисовываемого текста, который предоставляет хост; оболочка решает лишь, показывать ли его.
- Поверхность выпадающего списка несёт уровень с `role="menu"`, по одной кнопке `hk-menu-row` на пункт, зарезервированный столбец галочки (`data-on` / `data-checked`) и опасные «чернила» у строки выхода — та же грамматика, которую отрисовывает `HkMenu`, так что пользователь клавиатуры встречает меню, а не список ссылок.
- Аварийная остановка — настоящая кнопка с `disabled` во время загрузки и `is-active` в сработавшем состоянии; её видимая подпись — `emergency_stop_active_label` в сработавшем состоянии и `emergency_stop_label` в остальных случаях, а атрибут `title` несёт соответствующую подсказку — передавать нужно оба, потому что компонент отрисовывает строки дословно, а не локализует их.
- Блок ожидания идентичности отрисовывает спиннер и предложение из `signing_in_label` вместо строк меню, поэтому действия строк не объявляются, пока нет идентичности, над которой можно действовать, — режим объявляется тем, чего нет, а не отдельным сообщением о статусе.

## Связанные компоненты

- [AdminShell](./admin-shell.md) — рамка, для которой создана эта панель: она предоставляет входные данные мобильного гамбургера и центральный канал и монтирует панель в свой слот `header`.
