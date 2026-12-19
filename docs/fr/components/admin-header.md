---
title: En-tête d'administration
icon: panel-top
component:
  layer: layer3
  group: page-scaffold
  order: 702
  parent: admin-shell
  vue: HkAdminHeader
  rust: AdminHeader
---

# AdminHeader En-tête d'administration

`HkAdminHeader` est la barre supérieure à trois zones de la console : une aile de tête tenant le hamburger et l'identité connectée (avec le déclencheur d'avatar et le menu d'utilisateur), une aile centrale pour les contrôles propres à la page, et une aile de queue pour le groupe d'actions, l'arrêt d'urgence facultatif et la bascule de thème. Elle libelle *où* vous êtes, jamais *qui* vous êtes — le nom connecté vit dans le bloc d'identité du menu, et le texte propre à la barre est le titre de la vue courante.

- C'est le slot `header` de [AdminShell](./admin-shell.md) / [FaceShell](./face-shell.md) : la coquille remet à la barre ses entrées de hamburger mobile et de groupe central, et la barre rend à la coquille les événements de tiroir dont elle a besoin.
- Sur téléphone, la barre bascule en mode `avatarAction="drawer"`, où l'avatar devient l'ouvreur du tiroir de navigation au lieu d'un menu.
- Le groupe d'arrêt d'urgence est le seul contrôle destructeur que possède la barre ; il est optionnel par hôte et désactivé par défaut.

## Importation

```tsx
import { HkAdminHeader } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // AdminHeader, AdminHeaderProps, AdminHeaderAvatarAction, AdminHeaderGroup, LocaleOption
use hikari_components::prelude::*; // rsx!, VNode, Element, event_handler
```

`HkAdminHeader` est dans le barillet Vue sous son propre nom et sous `HAdminHeader`, avec les types de charge utile de slot contre lesquels un wrapper d'hôte peut typer. Côté Rust, `AdminHeader` est un composant **de racine de crate** avec ses props préludés, donc la forme bloc `rsx!` fonctionne ; les types de données de support (`AdminHeaderGroup`, `AdminHeaderAvatarAction`, `LocaleOption`, `PopoverAnchorRect`) sont aussi de racine de crate. La barre ne porte **aucune feuille de style dans aucun des deux langages** — chaque classe qu'elle écrit est une classe utilitaire d'hôte de la feuille de jetons d'administration — si bien qu'un hôte qui ne livre pas cet habillage obtient le balisage et pas l'aspect.

## Les trois ailes et l'identité

L'aile de tête tient, dans l'ordre : le hamburger (quand `show_hamburger` est actif), le déclencheur d'avatar (quand une identité est montée), l'espaceur du mode tiroir, et le titre (mode menu seulement). Dans la surface du menu, la barre rend le bloc d'identité — indicateur en attente ou carte de profil avec nom, e-mail et pastilles de groupe — puis les lignes de menu dans l'ordre des éléments, puis les lignes de l'hôte avant `logout`, puis l'aile centrale, puis l'aile de queue. Sur un menu qui porte une identité (un nom ou un e-mail), la ligne « Avatar » suit la PRÉSENCE du slot `avatar-modal` : un hôte sans éditeur ne fournit pas le slot et n'affiche pas cette ligne, tandis qu'un slot fourni garde la ligne quoi que rende son corps. Cette règle ne régit que la ligne « Avatar » : la cascade de langue, le lien externe, les lignes `user-menu-items` / `user-menu-extra` de l'hôte et la déconnexion suivent leurs propres props et slots. Deux formes de menu n'ont par construction aucune ligne « Avatar » : tant que l'identité n'est pas encore chargée, le menu n'affiche que la ligne de déconnexion forcée, quels que soient les slots fournis par l'hôte ; et la face de bureau avec marque (`brand` / `brandSrc` en mode menu) ne monte aucun menu déroulant.

`manage-identity-mounting` est une vraie règle, pas un défaut : le déclencheur ne se rend que quand l'hôte a fourni l'un de `username`, `user_email`, `avatar_url`, `signing_in_label`, ou une déconnexion forcée — ce qui correspond au computed `identityMounted` de Vue. La lettre de l'avatar retombe sur `?` pour un nom vide dans les deux implémentations, et `avatar_url` rend une image avec un verrou d'échec contrôlé (`avatar_failed`), parce qu'une image cassée est un état que l'hôte possède.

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

Le titre repose à côté de l'avatar et c'est la vue courante, pas l'utilisateur ; la puce de groupe se rend comme une petite pastille dans le menu. Rien du menu n'est dans ce cadre statique — c'est `user_menu_open` qui le décide, plus bas.

## Le menu, son ancre et son état contrôlé

`user_menu_open` est un drapeau contrôlé **dans le miroir** ; en Vue, la barre possède l'état d'ouverture en interne et il n'y a aucun prop pour l'amorcer ni le lire. Une pression sur l'avatar le bascule en mode `avatarAction="menu"` et émet `avatarClick` en mode `"drawer"` (la coquille ouvre alors le tiroir de navigation, qui porte le même contenu utilisateur dans son pied `userPanel`). Les lignes rapportent par `on_menu_select` avec une clé — `avatar`, `locale:<code>`, `go-to-frontend`, `logout`, `force-signout` — et la barre ferme le menu sur une pression de ligne, sur Échap, ou quand l'hôte réécrit le drapeau ; le miroir expose cette répartition comme le pur `admin_header_menu_action`.

La surface est ancrée à un rect : `menu_anchor` est un `PopoverAnchorRect` facultatif (le miroir en mesure un depuis un identifiant d'élément par `feedback::popover::anchor_rect_from_element_id`), et sans lui le panneau s'épingle à l'ancêtre positionné le plus proche. `menu_offset` est l'écart, valant 6 par défaut comme celui de `HkMenu`.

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

La carte Vue configure le contenu du menu (groupes, locales, libellés de ligne) mais laisse son état d'ouverture interne — en Vue, la barre possède `userMenuOpen` et il n'y a aucun prop pour le pré-ouvrir. La carte Rust passe `user_menu_open: true`, ce que le miroir accepte parce que c'est un prop contrôlé là-bas, si bien que cette carte peint la surface ouverte : bloc d'identité d'abord, puis les lignes avec l'encre danger sur la déconnexion et la coche sur la locale courante. Mettez les deux côte à côte et c'est le seul endroit où les deux API divergent en forme : Vue cache le moteur de menu (un `HkMenu` dedans), le miroir expose son état.

## Le groupe d'actions, l'arrêt d'urgence et les écarts

`actions` (Vue) / `header_actions` (miroir) est une liste plate de vnodes rendus comme le groupe de l'aile de queue, dans l'ordre. Dans `AdminShell`, le wrapper Vue nourrit cette liste depuis la barre d'actions qu'il fournit, si bien que la plupart des hôtes ne la passent jamais ; une face qui consomme `FaceShell` directement passe la sienne.

L'arrêt d'urgence est optionnel par `show_emergency_stop`, avec un couple libellé/infobulle au repos et engagé (`emergency_stop_label` / `.._title` et les variantes `.._active_label` / `.._active_title`), une encre `emergency_stop_active` (`is-active`), et `emergency_stop_loading` pour la pression en vol. `emergency_stop_extra` se rend après lui, `theme_toggle` après cela. `center` est le groupe central propre à la page (une bande de filtres, un sélecteur segmenté) — il arrive du canal central de la coquille en Vue et c'est un simple prop dans le miroir.

**[D]** Les écarts documentés : `avatar_failed` et `menu_avatar_failed` sont des props contrôlés plutôt que des verrous d'image internes (l'hôte les remet à zéro sur un changement d'URL) ; le *moteur* de menu n'est pas miré — le `HkMenu` de Vue possède le chemin de niveaux et la fenêtre de sortie au survol, tandis que le miroir rend un seul `hk-menu-level` sur la surface du panneau de sélecteur et ferme sur une pression de ligne, Échap ou le drapeau de l'hôte ; `chrome` ne choisit que la classe de retrait `--chrome`, et les contrôles de fenêtre eux-mêmes arrivent par les slots propres à l'hôte ; le groupe d'identité en attente se monte sur `on_force_sign_out.is_some()`, donc un gestionnaire sans libellé produit quand même le déclencheur ; et la bande de queue `user-menu-extra` de Vue n'a pas de miroir ;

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

La première carte est l'arrêt d'urgence engagé avec un groupe central propre à la page ; la seconde est le mode tiroir à identité en attente, où l'avatar devient l'ouvreur du tiroir et où le titre comme l'identité restent hors de la barre. Le `signing_in_label` du miroir est le même opt-in : le passer monte le groupe même sans nom d'utilisateur encore.

<!-- api:start -->
## API

### Vue

**Propriétés**

| Nom | Type | Défaut | Obligatoire |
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

**Événements**

| Événement | Argument |
| --- | --- |
| `logout` | — |
| `goToFrontend` | — |
| `hamburger` | — |
| `avatarClick` | — |
| `emergencyStop` | — |
| `localeSelect` | `string` |
| `select` | `string, HkMenuItem` |

### Rust

**Propriétés** — `AdminHeader`

| Propriété | Type | Défaut | Description |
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

## Accessibilité

- La barre est un `<header>` ; dans le cadre de la coquille, il est délimité à la coquille plutôt que de devenir le `banner` de la page, ce qui est le bon repère pour une bande d'habillage qui repose sous un titre de fenêtre.
- Le déclencheur d'avatar est un `<button>` avec `aria-haspopup` et un `aria-expanded` reflétant `user_menu_open` ; son nom accessible est le prop `avatar_trigger_label` (ou l'`avatarTriggerLabel` de Vue), donc un hôte qui rend un déclencheur à avatar seul doit en passer un, puisqu'une image à alt vide et un span à lettre ne lui donnent aucun nom.
- Le hamburger est un vrai bouton avec le glyphe de hamburger dans un span de libellé, si bien que son nom accessible vient du texte rendu que fournit l'hôte ; la coquille ne décide que de son affichage.
- La surface du menu porte un niveau `role="menu"`, un bouton `hk-menu-row` par élément, une colonne de coche réservée (`data-on` / `data-checked`) et l'encre danger sur la ligne de déconnexion — la même grammaire que rend `HkMenu`, si bien qu'un utilisateur au clavier rencontre un menu plutôt qu'une liste de liens.
- L'arrêt d'urgence est un vrai bouton portant `disabled` pendant le chargement et `is-active` pendant qu'il est engagé ; son libellé visible est `emergency_stop_active_label` dans l'état engagé et `emergency_stop_label` sinon, et l'attribut `title` porte l'infobulle correspondante — les deux doivent être passés, parce que le composant rend les chaînes telles quelles plutôt que de les localiser.
- Le bloc d'identité en attente rend un indicateur et la phrase `signing_in_label` à la place des lignes de menu, si bien que les actions de ligne ne sont pas annoncées tant qu'il n'y a aucune identité sur laquelle agir — le mode est annoncé par ce qui est absent, pas par un message de statut séparé.

## Composants associés

- [AdminShell](./admin-shell.md) — le cadre pour lequel cette barre est faite : il fournit les entrées de hamburger mobile et le canal central, et monte la barre dans son slot `header`.
