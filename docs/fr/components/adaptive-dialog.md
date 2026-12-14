---
title: Dialogue adaptatif
icon: panel-top-close
component:
  layer: layer2
  group: dialogs
  order: 20
  vue: HkAdaptiveDialog
  rust: AdaptiveDialog
---

# AdaptiveDialog Dialogue adaptatif

`HkAdaptiveDialog` est un seul contrat de dialogue avec deux coquilles : au-dessus de 768 px il rend [HkModal](./modal.md) — le cadre centré — et en dessous il rend [HkDrawer](./drawer.md) amarré au bord bas, la feuille téléphone. L'appelant passe un `modelValue`, un titre, un pied et un corps, et la surface s'adapte toute seule ; surcouche, bande z, verrouillage du défilement du corps, gestion du focus et Échap viennent tous du composant intérieur monté, jamais ré-implémentés dans l'enveloppe.

- Recourez-y quand le même formulaire ou résumé doit être utilisable sur un portable et sur un téléphone, et que la réponse téléphone est vraiment une feuille plutôt qu'une page entière.
- L'enveloppe est un **sélecteur de coquille plus quatre jointures**, pas un troisième dialogue : la chaîne de préréglages de largeur du dialogue modal, la poignée de glisser, le corps auto-suivant et la pile de fenêtres restent tous l'affaire des composants intérieurs.
- Si le dessein demande un panneau latéral, utilisez [Drawer](./drawer.md) directement ; si la surface est toujours le cadre centré, utilisez [HkModal](./modal.md) — le point de rupture supplémentaire ne vaut le coût que quand la mise en page téléphone diffère.

## Importation

```tsx
import { HkAdaptiveDialog, type ModalAction } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // AdaptiveDialog, adaptive_dialog_mode, adaptive_dialog_shell_class,
                                   // AdaptiveDialogMode, ADAPTIVE_DIALOG_BREAKPOINT
use hikari_components::prelude::*; // AdaptiveDialogProps, ModalAction, ModalActionVariant, rsx!, VNode
```

La forme Rust est une fonction ordinaire, `AdaptiveDialog(AdaptiveDialogProps { … })`. Dans `rsx!`, chaque prop peut être omise et un dialogue fermé ne rend rien. Le seul prop que Vue n'a pas est `viewport_width` — le substitut du miroir pour la lecture de point de rupture vivante de Vue (voir la troisième section).

## Un contrat, deux coquilles

La séparation est `useBreakpoint().isMobile`, c'est-à-dire `width < 768` : exactement 768 px est déjà le dialogue modal de bureau. Les quatre choses que l'enveloppe normalise sont :

- **le corps** — le slot par défaut alimente le corps du dialogue modal ou le corps du tiroir ;
- **l'en-tête** — sur le dialogue modal, c'est la bande de sous-en-tête sous la barre de titre ; sur le tiroir, la coquille compose elle-même `title + slot`, parce que le slot d'en-tête de HkDrawer *remplace* son span de titre ;
- **le pied** — le slot `footer` l'emporte sur `footerActions` dans les deux coquilles, la même préséance que HkModal applique de lui-même ; HkDrawer n'a pas de prop `footerActions`, donc l'enveloppe rend la rangée de petits boutons équivalente dans la bande de pied du tiroir ;
- **la fermeture** — `update:modelValue` et `afterLeave` sont transmis par la coquille montée.

`mobileSize` est la longueur sur l'axe amarré du tiroir, `70vh` par défaut — ce qui est aussi le plafond de HkDrawer pour un panneau bas, donc une feuille plus haute a besoin d'un `panelClass` avec son propre `max-height`. `panelClass` ne s'applique qu'au panneau mobile ; le dialogue modal de bureau n'a pas d'accroche équivalente (les attributs n'atteignent pas non plus un panneau téléporté).

```hikari tsx
import { HkAdaptiveDialog, type ModalAction } from "@celestia-island/hikari";

const actions: ModalAction[] = [
  { label: "Cancel", variant: "secondary" },
  { label: "Save", variant: "primary" },
];

export default () => (
  <HkAdaptiveDialog
    modelValue
    title="Notification settings"
    width="md"
    mobileSize="70vh"
    footerActions={actions}
    onUpdate:modelValue={() => {}}
    v-slots={{
      header: () => <span>Changes apply to this device only</span>,
      default: () => <p>Choose which events raise a banner while the app is in the background.</p>,
    }}
  />
);
```

```hikari rust
let actions = vec![
    ModalAction { label: "Cancel".to_string(), variant: ModalActionVariant::Secondary, ..Default::default() },
    ModalAction { label: "Save".to_string(), variant: ModalActionVariant::Primary, ..Default::default() },
];
rsx! {
    AdaptiveDialog {
        open: true,
        title: Some("Notification settings".to_string()),
        width: "md".to_string(),
        mobile_size: "70vh".to_string(),
        footer_actions: Some(actions),
        header: Some(rsx! { span { "Changes apply to this device only" } }),
        "Choose which events raise a banner while the app is in the background."
    }
}
```

L'aperçu TSX montre la coquille qui correspond à la fenêtre de lecture, choisie en direct. La barrière Rust ne passe aucun `viewport_width`, donc elle prend le défaut `1280.0` du prop et la carte ci-dessus peint la coquille **modal** — `div.hk-modal-root`, avec la rangée d'actions de pied que rend le `Modal` intérieur — quelle que soit la fenêtre réelle du terminal. C'est tout l'intérêt de la section suivante ; l'exemple qui suit demande la feuille explicitement.

`footerActions` se rend dans les deux coquilles. En Vue, ce sont des `HButton` dans la bande de pied montée. En Rust, ce sont les `Button` de la crate, et une pression est inerte (voir « Différences plus petites » ci-dessous).

## Le point de rupture est un prop côté Rust

**[D]** Vue lit la fenêtre en direct : le composant s'abonne à `useBreakpoint()` et se re-rend dans l'autre coquille à l'instant où la fenêtre franchit 768 px. La forme Rust prend `viewport_width: f64` à la place et le résout par la fonction pure `adaptive_dialog_mode` — `>= 768.0` est le dialogue modal, tout le reste (négatifs et `NaN` compris) est la feuille. Il n'y a aucun écouteur de redimensionnement : une fenêtre qui franchit le point de rupture pendant que le dialogue est ouvert ne le **re-coquille pas** — l'hôte mesure, re-rend avec la nouvelle largeur, et la peinture suivante prend l'autre coquille. Le défaut est `1280.0`, délibérément une largeur de bureau, pour qu'un hôte qui oublie le prop obtienne le cadre plutôt qu'une feuille surprise.

`adaptive_dialog_shell_class(mode)` renvoie la bande que peint chaque branche (`hk-modal-content` / `hk-drawer-panel`) et `AdaptiveDialogMode::token()` l'orthographe `"modal"` / `"sheet"` — les deux sont des aides pures qu'un hôte peut utiliser pour brancher sa propre copie sans redériver la règle.

`[D]` Sur la branche feuille, la rangée Rust projette la totalité des cinq variantes d'action de Vue sur `ButtonVariant`, `outline` compris. Le miroir `Modal` intérieur replie `outline` en `secondary` dans sa propre rangée de pied ; l'enveloppe ne le fait pas, si bien que le même `ModalAction` peut sortir d'apparence différente selon la coquille qui l'a dessiné.

```hikari tsx
import { HkAdaptiveDialog } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px" };

export default () => (
  <div style={column}>
    <HkAdaptiveDialog modelValue title="Desktop frame" onUpdate:modelValue={() => {}}>
      <p>This is a centred dialog above 768px and a bottom sheet below it.</p>
    </HkAdaptiveDialog>
  </div>
);
```

```hikari rust
let desktop = adaptive_dialog_mode(1280.0);
let phone = adaptive_dialog_mode(390.0);
rsx! {
    div { style: "display:flex;gap:12px;align-items:center;flex-wrap:wrap",
        span { {format!("{desktop:?} → {}", adaptive_dialog_shell_class(desktop))} }
        span { {format!("{phone:?} → {}", adaptive_dialog_shell_class(phone))} }
        AdaptiveDialog {
            open: true,
            title: Some("Phone sheet".to_string()),
            viewport_width: 390.0,
            "This is a centred dialog above 768px and a bottom sheet below it."
        }
    }
}
```

La carte Rust imprime les deux résolutions à côté d'un dialogue ouvert avec une largeur de téléphone, donc elle peint la feuille — `div.hk-drawer-panel.hk-drawer-bottom` — tandis que la carte TSX peint la coquille que sa fenêtre résout.

## Différences plus petites à connaître

`closable`, `footerActions` et le corps passent intacts. Ce qui ne passe **pas** vaut d'être listé, parce qu'une enveloppe qui laisse tomber un prop en silence est le bug de dialogue classique :

- `draggable` atteint le dialogue modal de bureau et est ignoré sur téléphone (HkDrawer n'a pas de glisser) ; la forme Rust ne le mire pas du tout — le miroir `Modal` n'a pas de poignée de glisser.
- Le `width` de Vue ne concerne que le dialogue modal : le tiroir prend toujours `mobileSize` sur son axe amarré avec `max-width: 85vw` pour un panneau latéral et `max-height: 70vh` pour un panneau bas.
- **`afterLeave` a une réserve Vue que l'enveloppe documente elle-même** : si la fenêtre franchit le point de rupture pendant qu'une transition de sortie est en vol, la transition intérieure se démonte sans déclencher son hook after-leave, si bien que cette fermeture ne transmet ni `afterLeave` ni la restauration du focus du dialogue modal. Côté ressources, c'est propre (le descripteur de popup et le verrou de défilement sont libérés au démontage), mais un appelant qui remet le focus sur `afterLeave` ne doit pas en dépendre pendant une bascule de coquille. La forme Rust n'a pas d'`afterLeave` du tout — aucun miroir de coquille n'a de bord de sortie.
- `footerActions` arrivent comme données côté Rust (`label` / `variant` / `loading` / `disabled`) ; une pression est inerte. Un dialogue Rust dont le pied doit agir passe le slot `footer`, qui l'emporte sur `footer_actions` dans les deux coquilles exactement comme en Vue.

```hikari tsx
import { HkAdaptiveDialog } from "@celestia-island/hikari";

export default () => (
  <HkAdaptiveDialog
    modelValue
    title="Custom footer"
    onUpdate:modelValue={() => {}}
    v-slots={{
      default: () => <p>The footer slot wins over footerActions in either shell.</p>,
      footer: () => <button type="button">Dismiss</button>,
    }}
  />
);
```

```hikari rust
rsx! {
    AdaptiveDialog {
        open: true,
        title: Some("Custom footer".to_string()),
        footer: Some(rsx! { Button { "Dismiss" } }),
        "The footer slot wins over footerActions in either shell."
    }
}
```

<!-- api:start -->
## API

### Vue

**Propriétés**

| Nom | Type | Défaut | Obligatoire |
| --- | --- | --- | --- |
| `modelValue` | `Boolean` | — | ✓ |
| `title` | `String` | `undefined` | — |
| `closable` | `Boolean` | `true` | — |
| `width` | `String as PropType<ModalWidth>` | `"32rem"` | — |
| `draggable` | `Boolean` | `false` | — |
| `mobileSize` | `String` | `"70vh"` | — |
| `footerActions` | `Array as PropType<ModalAction[]>` | `undefined` | — |
| `panelClass` | `String` | `undefined` | — |
| `backGuard` | `Boolean` | `true` | — |

**Événements**

| Événement | Argument |
| --- | --- |
| `update:modelValue` | `boolean` |
| `afterLeave` | — |

### Rust

**Propriétés** — `AdaptiveDialog`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `open` | `bool` | `false` | Controlled open state (Vue: `modelValue`); closed renders nothing. |
| `title` | `Option<String>` | `None` | Dialog title (both shells' title bar + the accessible name). |
| `closable` | `bool` | `true` | Render the ✕ and allow overlay/Escape dismissal (Vue default true). |
| `width` | `String` | `"32rem".to_string()` | Desktop modal width — a preset or any CSS max-width (Vue: `width`). |
| `mobile_size` | `String` | `"70vh".to_string()` | Mobile drawer height (Vue: `mobileSize`; HkDrawer clamps at 70vh). |
| `panel_class` | `String` | `""` | Extra classes for the mobile drawer panel (Vue: `panelClass`; the desktop modal has no equivalent hook, like Vue). |
| `viewport_width` | `f64` | `1280.0` | HOST-MEASURED viewport width in px — the mirror's stand-in for Vue's live `useBreakpoint()`. |
| `footer_actions` | `Option<Vec<ModalAction>>` | `None` | Footer buttons rendered when no `footer` slot is given (Vue: `footerActions`; see the header delta — the verbs are inert). |
| `children` | `Element` | `(empty)` | Body content (Vue: the default slot). |
| `header` | `Option<Element>` | `None` | Header slot (Vue: the `header` slot — the modal's sub-header, or the content stacked under the drawer title). |
| `footer` | `Option<Element>` | `None` | Footer slot (Vue: the `footer` slot; wins over `footer_actions`). |
| `on_close` | `Option<EventHandler<MouseEvent>>` | `None` | Fired when the user asks to close (✕ / overlay click / Esc). |

<!-- api:end -->

## Accessibilité

- Le contrat accessible est celui de la coquille montée. La branche bureau est le `role="dialog"` du dialogue modal plus `aria-modal="true"` et l'`aria-label` pris du titre ; la branche mobile est le panneau du tiroir, `role="dialog"` avec `aria-modal` suivant `overlay` et l'`aria-label` pris du titre. Parce que l'enveloppe ne pose jamais de prop `overlay`, le tiroir est toujours créé avec `overlay: true`, si bien qu'un dialogue téléphone est toujours annoncé comme modal. Un dialogue sans `title` a une surface **sans nom** dans les deux coquilles — passez-en un.
- Échap, le ✕, le masque et le cyclage de tabulation sont ce que fait le composant intérieur : le dialogue modal piège la tabulation et restaure le focus à la fermeture, le tiroir piège la tabulation dans son panneau. L'enveloppe n'ajoute aucune gestion de touche propre.
- **[D]** L'enveloppe ne passe pas de marge intérieure de corps indépendante de `panelClass`, d'accroche `padding` ni de `surfaceTitle` à l'une ou l'autre coquille : le seul canal de nommage est `title`, et l'`aria-label` du dialogue modal et l'étiquetage de pile valent donc toujours le titre visible.
- Une bascule de coquille en pleine interaction déplace tout le sous-arbre ; parce que l'enveloppe délègue le travail de focus aux coquilles, la réserve de sortie ci-dessus est le seul endroit où le focus peut être sauté. Ne bâtissez pas de flux d'accessibilité (une passation de focus à un champ, une annonce) sur `afterLeave` pendant que la fenêtre peut changer dessous.
- Côté Rust, aucune des deux coquilles ne livre de piège de focus, donc un hôte doit placer et restaurer le focus lui-même — l'enveloppe hérite exactement de ce manque.

## Composants associés

- [Modal](./modal.md) — la coquille de bureau, et le composant à utiliser quand la surface n'a pas besoin de s'adapter.
- [Drawer](./drawer.md) — la coquille mobile, et le composant à utiliser quand le panneau doit s'amarrer latéralement à dessein.
- [ConfirmDialog](./confirm-dialog.md) — une confirmation courte qui reste le cadre compact à toute largeur.
- [ProgressDialog](./progress-dialog.md) — une fenêtre de progression non fermable sur le même cadre.
- [Popover](./popover.md) — la couche ancrée qui bascule déjà d'elle-même en feuille téléphone.
