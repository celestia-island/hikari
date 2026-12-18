---
title: Dialogue de confirmation
icon: circle-question-mark
component:
  layer: layer2
  group: dialogs
  order: 30
  vue: HkConfirmDialog
  rust: ConfirmDialog
---

# ConfirmDialog Dialogue de confirmation

`HkConfirmDialog` est la confirmation courte : un message, un verbe principal et un verbe de fermeture, dans le cadre compact de 24 rem plutôt que dans un dialogue à moitié vide. C'est une composition fine au-dessus de [HkModal](./modal.md) — le cadre, l'arrière-plan assombri, le piège de focus, les chemins Échap et surcouche appartiennent tous au dialogue modal — et son contrat propre porte sur ce que signifie une *décision* : quel chemin prend l'habillage, et laquelle des deux émissions reçoit l'appelant.

- Recourez-y quand la réponse est binaire et la phrase courte : « Supprimer ces 3 règles ? » — un verbe et une fermeture.
- Recourez à [Modal](./modal.md) quand la surface a un formulaire, plusieurs champs, ou un corps que l'utilisateur doit lire avant d'agir ; pour une décision plus longue avec une case à cocher ou une confirmation tapée, le dialogue modal est aussi le bon hôte.
- Pour une confirmation levée impérativement depuis un site d'appel qui ne rend pas de composants, utilisez [MessageBox](./message-box.md), le frère façon commande qui héberge la même paire de boutons.

## Importation

```tsx
import { HkConfirmDialog } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // ConfirmDialog, ConfirmVariant
use hikari_components::prelude::*; // ConfirmDialogProps, rsx!, VNode, EventHandler, MouseEvent
```

La forme Rust est une fonction ordinaire, `ConfirmDialog(ConfirmDialogProps { … })`. Dans `rsx!`, chaque prop peut être omise, et fermé ne rend rien. Notez le nom du drapeau d'ouverture côté Vue : ce composant utilise `open` / `update:open`, **pas** `modelValue`.

## Une décision, deux boutons, et un seul chemin de fermeture

La paire vit dans la bande de pied du dialogue modal : **l'action principale d'abord**, la fermeture ensuite — l'ordre de la boîte de message partagé avec le reste de la famille. La rangée est une rangée purement visuelle, donc elle se reflète sous `dir="rtl"` sans logique de réordonnancement. Le message se place au-dessus, dans le corps, centré verticalement sur un plancher de 4 rem pour qu'une confirmation d'une ligne ne paraisse pas à l'étroit.

`confirmVariant` choisit l'encre de confirmation : `danger` (par défaut — une confirmation porte en général sur quelque chose d'irréversible) ou `primary`. Le bouton de fermeture est toujours `secondary`. Les deux libellés retombent sur les `hikari::confirmDialog.confirm` (« Confirm ») et `hikari::confirmDialog.cancel` (« Cancel ») localisés quand le prop est vide, si bien qu'une page ne livre jamais un bouton blanc non traduit.

`loading` verrouille la décision : le ✕ disparaît (le dialogue modal est rendu avec `closable: false`), le bouton de fermeture est `disabled`, et le bouton de confirmation montre son état occupé. C'est la forme qu'un appelant veut pendant qu'il attend l'action derrière la confirmation — rien ne peut être répondu deux fois.

```hikari tsx
import { HkConfirmDialog } from "@celestia-island/hikari";

export default () => (
  <HkConfirmDialog
    open
    title="Delete rules"
    message="Three rules will stop running immediately. This cannot be undone."
    confirmLabel="Delete"
    cancelLabel="Keep"
    onConfirm={() => {}}
    onCancel={() => {}}
    onUpdate:open={() => {}}
  />
);
```

```hikari rust
rsx! {
    ConfirmDialog {
        open: true,
        title: "Delete rules".to_string(),
        message: "Three rules will stop running immediately. This cannot be undone.".to_string(),
        confirm_label: "Delete".to_string(),
        cancel_label: "Keep".to_string(),
    }
}
```

Les deux cartes peignent le même cadre de 24 rem avec sa barre de titre et la paire de pied. Dans une capture, aucun bouton ne fait rien ; câblez les trois émissions côté Vue et les deux gestionnaires `on_*` côté Rust.

## Ce que fait l'habillage — et pourquoi ce n'est jamais une inaction

`open` est **possédé par l'appelant** dans les deux formes, si bien qu'une fermeture n'est qu'une demande : le composant dit à l'appelant de fermer et continue de rendre jusqu'à ce qu'il réécrive le drapeau. L'essentiel est *par quel* canal voyage une fermeture.

**[D]** Vue et Rust ne s'accordent pas sur ce que signifie l'habillage de fenêtre, et c'est le comportement de Vue dont le produit a besoin :

- **Vue** — `onModalUpdate` inspecte la demande du dialogue modal. `true` est relayé comme `update:open` ; `false` passe par `onCancel()`, qui émet `cancel` **et** `update:open(false)`. Ainsi le ✕, une pression sur la surcouche et Échap sont tous une **annulation** : un appelant en attente de la réponse est résolu, et la fenêtre descend. C'est délibéré — le comportement antérieur relayait la fermeture comme `update:open` seul, ce qui laissait le dialogue à l'écran et la promesse de l'appelant en attente jusqu'au démontage (incident du 2026-09-11).
- **Rust** — la fermeture de l'habillage est routée **en interne vers l'`on_close` du dialogue modal, que le miroir câble au même gestionnaire que `on_cancel`**. Ainsi `on_cancel` se déclenche, et `on_open_change` ne reçoit *pas* `false`. `ConfirmDialogProps` n'expose pas d'`on_close` propre ; un hôte qui n'écoute que `on_open_change` voit un ✕ qui ressemble à une inaction tant qu'il ne traite pas aussi `on_cancel`.

`loading` est miré honnêtement des deux côtés : `closable: false` sur le dialogue modal, un bouton de fermeture désactivé, un bouton de confirmation occupé. En Vue, le ✕ disparaît dans cet état, si bien que le chemin de l'habillage est entièrement fermé.

```hikari tsx
import { HkConfirmDialog } from "@celestia-island/hikari";

export default () => (
  <HkConfirmDialog
    open
    title="Archive project"
    message="The project is removed from every dashboard. History is kept."
    confirmVariant="primary"
    confirmLabel="Archive"
    cancelLabel="Not now"
    loading
    onConfirm={() => {}}
    onCancel={() => {}}
    onUpdate:open={() => {}}
  />
);
```

```hikari rust
rsx! {
    ConfirmDialog {
        open: true,
        title: "Archive project".to_string(),
        message: "The project is removed from every dashboard. History is kept.".to_string(),
        confirm_variant: ConfirmVariant::Primary,
        confirm_label: "Archive".to_string(),
        cancel_label: "Not now".to_string(),
        loading: true,
    }
}
```

Le cadre occupé : pas de ✕ dans la barre de titre (le dialogue modal est rendu non fermable), un bouton de fermeture atténué et une confirmation qui tourne. Les deux cartes sont le même état, et ni l'une ni l'autre ne le mute — `loading` est un prop, pas quelque chose sur quoi le composant s'arrête de lui-même.

## Plus étroit qu'il n'y paraît : ce qui n'est pas transmis

L'enveloppe rend un sous-ensemble fixe de la surface du dialogue modal, et ce sous-ensemble est tout le contrat : `title`, `closable` et le préréglage de largeur `24rem`, plus le message et la paire. Tout le reste de HkModal est hors d'atteinte — et les deux implémentations cessent aussi de s'accorder sur *où* va la paire :

- **[D] où la paire se rend.** Vue héberge la paire de confirmation dans le slot `footer` de HkModal (un déplacement du 2026-11-05, le même slot qu'utilise [MessageBox](./message-box.md)), si bien que les boutons se placent dans la bande de pied bordée. Le miroir Rust passe le message *et* la rangée `hk-confirm-dialog-actions` comme enfant de corps du `Modal`, si bien que la paire se rend **dans le corps**, au-dessus de la marge basse du cadre et sans bande séparatrice. Les classes sont identiques (`hk-confirm-dialog`, `hk-confirm-dialog-message`, `hk-confirm-dialog-actions`, `hk-confirm-dialog-btn`) et la feuille partagée dimensionne la rangée dans les deux cas ; c'est la bande qui diffère.
- **Moteur de rendu des boutons.** Vue utilise `HButton` (`size="md"`) ; le miroir Rust utilise le `Button` propre à la crate en `ButtonSize::Md`. Les deux émettent le même contrat de classes (`.hk-btn` + `.hk-btn-<variant>` + `.hk-btn-md`), si bien que la rangée a le même aspect ; traitez-le comme le même bouton, pas comme une seconde fonctionnalité.
- Aucune des deux formes n'expose `width`, `padding`, `surfaceTitle` ni aucun des props d'exécution du dialogue modal : ces décisions sont closes. Si la confirmation a besoin de l'un d'eux, ce n'est plus une confirmation — construisez-la avec [HkModal](./modal.md).
- `title` est facultatif, et l'omettre a un coût. La bande d'en-tête du dialogue modal se rend quand il y a un titre, un slot d'en-tête **ou** `closable`, donc l'en-tête existe toujours ici — une confirmation sans titre rend une barre contenant un **`h2` vide** et le ✕, et son nom accessible est vide aussi. Passez un titre pour tout ce qu'un lecteur d'écran rencontrera.

```hikari tsx
import { HkConfirmDialog } from "@celestia-island/hikari";

export default () => (
  <HkConfirmDialog
    open
    message="Discard the unsaved draft?"
    onConfirm={() => {}}
    onCancel={() => {}}
    onUpdate:open={() => {}}
  />
);
```

```hikari rust
rsx! {
    ConfirmDialog {
        open: true,
        message: "Discard the unsaved draft?".to_string(),
    }
}
```

Une confirmation sans message autre que lui-même et avec la paire de libellés par défaut : « Confirm » et « Cancel » viennent du paquet i18n des deux côtés, si bien que la même barrière rend des boutons localisés sur n'importe quelle page. Le balisage Rust rendu pour cette barrière est `aria-label=""` sur le cadre, un `<h2 class="hk-modal-title"></h2>` vide dans l'en-tête, et la paire dans le corps — ce qui est exactement pourquoi cette forme a besoin d'un `title` avant d'être livrée.

<!-- api:start -->
## API

### Vue

**Propriétés**

| Nom | Type | Défaut | Obligatoire |
| --- | --- | --- | --- |
| `open` | `Boolean` | — | ✓ |
| `title` | `String` | `""` | — |
| `message` | `String` | `""` | — |
| `confirmLabel` | `String` | `""` | — |
| `confirmVariant` | <code>String as () =&gt; "primary" &#124; "danger"</code> | `"danger"` | — |
| `cancelLabel` | `String` | `""` | — |
| `loading` | `Boolean` | `false` | — |

**Événements**

| Événement | Argument |
| --- | --- |
| `confirm` | — |
| `cancel` | — |
| `update:open` | `boolean` |

### Rust

**Propriétés** — `ConfirmDialog`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `open` | `bool` | `false` | Controlled open state (Vue: `open`, required). |
| `title` | `String` | `""` | — |
| `message` | `String` | `""` | — |
| `confirm_label` | `String` | `""` | Confirm button label; falls back to the localized default. |
| `confirm_variant` | `ConfirmVariant` | `ConfirmVariant::Danger` | Confirm ink: danger (default) or primary. |
| `cancel_label` | `String` | `""` | Cancel button label; falls back to the localized default. |
| `loading` | `bool` | `false` | Busy state: disables the cancel path and the ✕. |
| `on_confirm` | `Option<EventHandler<MouseEvent>>` | `None` | Fired when the user confirms (before the close request). |
| `on_cancel` | `Option<EventHandler<MouseEvent>>` | `None` | Fired when the user cancels — including ✕ / overlay / Esc dismissals, so callers can settle their pending decision. |
| `on_open_change` | `Option<EventHandler<bool>>` | `None` | Fired with the desired open state after either path. |

<!-- api:end -->

## Accessibilité

- La surface est celle du dialogue modal : `role="dialog"`, `aria-modal="true"`, un cycle de tabulation piégé et le focus restauré sur l'ouvreur à la fermeture. Le cadre de confirmation fait `24rem` de large ; aux largeurs tactiles, les deux boutons passent à une cible minimale de 44 px, et chacun se dimensionne d'après son propre libellé — un libellé de confirmation long conserve son retrait intérieur au lieu d'être collé aux bords.
- Le **nom** accessible vient de l'`aria-label` du dialogue modal, qui est `title`. Une confirmation sans titre est un dialogue sans nom, et le texte du message est du *contenu*, pas un nom — passez toujours `title`.
- Le verbe principal vient en premier dans le DOM, comme dans la famille des boîtes de message. `confirmVariant="danger"` est le seul signal que le composant porte de lui-même — et il n'est que de couleur ; la formulation (« Delete » plutôt que « OK ») est le travail de l'appelant, et c'est ce qu'un lecteur d'écran dit réellement.
- Les libellés par défaut sont localisés par `hikari::confirmDialog.confirm` / `hikari::confirmDialog.cancel`, si bien qu'une confirmation qui ne passe aucun libellé est encore annoncée dans la langue de la page ; un libellé personnalisé remplace ce repli en silence, donc traduisez-le de votre côté.
- **[D]** Le cadre Rust écrit `aria-label` sans condition, si bien qu'une confirmation sans titre rend `aria-label=""` au lieu d'omettre l'attribut comme le fait Vue. Dans les deux cas le dialogue est sans nom — la différence ne porte que sur la présence de l'attribut.
- Pendant `loading`, le bouton de fermeture est `disabled` et le ✕ n'est pas rendu du tout — donc le dialogue est un vrai cul-de-sac tant que l'appelant ne lève pas le drapeau. Assurez-vous que le travail attendu résout toujours l'état (`loading: false` même en cas d'échec, ou fermez le dialogue), sinon l'utilisateur reste coincé avec une touche Échap qui ne ferme plus.
- **[D]** L'habillage Rust atteint `on_cancel` pour une fermeture au clavier ou par la surcouche mais n'appelle jamais `on_open_change(false)`, si bien qu'un hôte qui traite `on_open_change` comme le canal unique de fermeture ne le verra pas se fermer. Traitez `on_cancel` pour la fermeture ; un hôte qui a aussi besoin que le drapeau d'ouverture soit basculé ne peut pas l'obtenir de ce composant — construisez le dialogue à partir de `Modal` lui-même si le drapeau doit faire autorité.

## Composants associés

- [Modal](./modal.md) — le cadre sur lequel ce composant est bâti, et l'hôte des décisions plus longues.
- [MessageBox](./message-box.md) — le frère impératif qui héberge la même paire de pied.
- [AdaptiveDialog](./adaptive-dialog.md) — un dialogue qui adapte sa coquille, quand le flux diffère sur téléphone.
- [Drawer](./drawer.md) — une surface amarrée au bord au lieu d'une interruption centrée.
- [ProgressDialog](./progress-dialog.md) — la fenêtre occupée non fermable, quand la réponse est « attendre » plutôt que « choisir ».
