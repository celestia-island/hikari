---
title: Dialogue
icon: app-window
component:
  layer: layer2
  group: dialogs
  order: 10
  vue: HkModal
  rust: Modal
---

# Modal Dialogue

`HkModal` est le cadre de fenêtre de la bibliothèque : un dialogue centré sur un arrière-plan assombri et flouté, avec une barre de titre, un corps défilant, une bande de pied facultative, et toute la pile de couches de fenêtre derrière — piège de focus, fermeture par Échap et par la surcouche, une entrée d'historique que le geste retour consomme, un bandeau z contre les autres surfaces, et une morphose de hauteur pilotée par le contenu. Tout dialogue de la bibliothèque qui n'est pas une notification est bâti sur ce cadre.

- Recourez-y chaque fois qu'une tâche doit s'achever avant que la page reprenne sens : un formulaire, un volet de réglages, un choix destructeur. Tout ce qui peut être lu pendant que la page reste utilisable appartient à un popover, pas ici.
- Sur téléphone, le même cadre s'amarre en feuille basse (sous 768 px), si bien qu'un seul composant couvre les deux formats ; [Drawer](./drawer.md) est le panneau latéral assumé, et [AdaptiveDialog](./adaptive-dialog.md) l'enveloppe qui choisit entre ce cadre et un tiroir selon la largeur de la fenêtre.
- Le `Modal` Rust est le contrat à deux couches — masque plus cadre — rendu **sur place** plutôt que téléporté, et sans la machinerie de pile, de focus ou de mouvement. La troisième section liste exactement ce qu'il laisse à l'hôte.

## Importation

```tsx
import { HkModal, type ModalAction } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Modal, ModalAction, ModalActionVariant
use hikari_components::prelude::*; // ModalProps, rsx!, VNode, Element, EventHandler, KeyboardEvent, MouseEvent
use hikari_components::utils::HkPad; // the named padding step the `padding` prop takes
```

La forme Rust est une fonction ordinaire, `Modal(ModalProps { … })`. Dans `rsx!`, chaque prop peut être omise, et le défaut fermé ne rend rien du tout. `HkPad` est le seul type de prop qui vit hors du glob de la crate — il se trouve dans `hikari_components::utils`, pas dans le prelude, donc un hôte qui règle `padding: Some(HkPad::Lg)` a besoin de cette troisième ligne d'importation.

## Ouverture contrôlée, et ce que signifie la fermeture

`modelValue` est le seul état. Le composant ne se ferme jamais lui-même : le ✕ (caché quand `closable` est faux), une pression sur la surcouche et la touche Échap émettent toutes `update:modelValue` avec `false`, et le dialogue reste à l'écran jusqu'à ce que l'appelant réécrive le prop. Quelle que soit la surface qui a demandé, le canal unique est `update:modelValue` — il n'y a pas d'événement `close` séparé.

Une pression dans le cadre n'atteint jamais la surcouche (le cadre arrête la propagation), donc cliquer un champ de formulaire n'est pas une fermeture. Échap est lu à la racine, et un contrôle imbriqué qui a déjà consommé la touche (`event.defaultPrevented`) la garde : un sélecteur dans le dialogue peut posséder Échap sans que la fenêtre se ferme en dessous.

`surfaceTitle` est le nom accessible du dialogue (`aria-label`) et l'emporte sur `title` ; une fenêtre sans en-tête — une visionneuse plein écran, un diagramme — le passe pour que la surface ait encore un nom. `title` remplit aussi le `h2` visible. `[D]` Les deux noms ne sont pas identiques en effet : en Vue, `surfaceTitle` nomme aussi la couche du gestionnaire de popups que liste le fil d'Ariane de la pile de dialogues ; la forme Rust n'a pas de pile, donc là il n'atteint que `aria-label`.

```hikari tsx
import { HkModal } from "@celestia-island/hikari";

export default () => (
  <HkModal modelValue title="Rename project" surfaceTitle="Rename project" onUpdate:modelValue={() => {}}>
    <p>The name is shown in every list, mention and export.</p>
  </HkModal>
);
```

```hikari rust
rsx! {
    Modal {
        open: true,
        title: Some("Rename project".to_string()),
        surface_title: Some("Rename project".to_string()),
        "The name is shown in every list, mention and export."
    }
}
```

Les deux cartes montrent le cadre ouvert de façon statique — une capture n'exécute jamais les chemins de fermeture, donc le ✕ ne s'y peint que là. Dans la carte TSX, rien ne répond à la pression pendant que la capture est rendue ; câblez `onUpdate:modelValue` à une `ref` (voir l'exemple d'interaction ci-dessous) et le ✕, le masque et Échap le ferment tous.

## Largeurs, marge intérieure et bande de pied

`width` accepte un préréglage nommé — `xs` 20 rem, `sm` 32 rem (par défaut), `md` 40 rem, `lg` 56 rem, `xl` 72 rem — ou n'importe quelle valeur CSS de `max-width` (`"560px"`, `"50%"`). Les deux formes résolvent d'abord le préréglage puis plafonnent le résultat à `min(<value>, calc(100% - 2 * var(--viewport-gutter, 16px)))`, pour que le cadre ne coure jamais jusqu'aux bords ; la règle de feuille à ≤767 px supplante ce plafond en pleine largeur, ce qui est la disposition téléphone voulue. Une valeur qui n'est ni un préréglage ni une longueur (un `"wide"` égaré) passe telle quelle — le navigateur la rejette et le cadre occupe toute la fenêtre ; Vue l'avertit une fois en compilation de développement, la forme Rust reste silencieuse.

`padding` ne retune que le **corps** : il écrit le jeton partagé `--hk-pad` (`none` / `xs` / `sm` / `md` / `lg`), qui l'emporte sur la marge intérieure de 1,5 rem de la feuille pour le corps. Côté Rust, le prop est `Some(HkPad::Sm)` et le type est importé séparément (voir ci-dessus) ; l'exemple ci-dessous l'omet pour que la barrière reste dans le prelude. La barre de titre et le pied gardent leurs propres jetons de thème, si bien qu'un hôte ne peut pas effondrer l'en-tête par accident en resserrant le corps.

`bodyFill` change le sens de la hauteur du corps. Désactivé (par défaut), le corps se dimensionne à son contenu et défile au-delà de `max-height: 70vh`. Activé, la hauteur du corps est un **budget que le contenu se partage** : le conteneur de défilement et l'intérieur deviennent des colonnes flex, si bien qu'un enfant avec `flex: 1 1 auto; min-height: <floor>` prend toute la place que le corps a et la rend quand la fenêtre raccourcit — le corps ne défile qu'une fois que chaque enfant est à son plancher. C'est pour une fenêtre dont le contenu est une surface de la taille du viewport (une visionneuse d'images, un éditeur) qui ne doit pas défiler tant que la surface peut encore rétrécir ; toute autre fenêtre garde le corps dimensionné au contenu. `windowed` se compose avec lui — les enveloppes de rangée gardent leur propre hauteur et le corps défile. Un corps qui remplit est une colonne flex, où les marges ne fusionnent jamais : le rythme de pile nue (la règle de marge `> * + *`) s'applique toujours, et un consommateur qui pose ses propres marges entre frères les voit s'ajouter à celui-ci (le corps qui remplit habituel est une seule surface).

Le pied est l'une de quatre choses, par ordre de préséance : le slot `footer` se rend tel quel ; sinon `footerActions` se rend en petits boutons dans l'ordre donné ; un slot `footerLead` se place au début en ligne de cette même rangée, les actions étant épinglées à la fin en ligne ; sans aucun des trois, il n'y a pas de bande de pied du tout (pas de bande bordée vide). La `variant` d'une action de pied vaut `secondary` par défaut et accepte `primary` / `danger` / `ghost` / `outline`, plus ses propres `loading` et `disabled`.

```hikari tsx
import { HkModal, type ModalAction } from "@celestia-island/hikari";

const actions: ModalAction[] = [
  { label: "Cancel", variant: "ghost" },
  { label: "Delete", variant: "danger" },
  { label: "Move", variant: "primary" },
];

export default () => (
  <HkModal
    modelValue
    title="Move 3 files"
    width="md"
    footerActions={actions}
    v-slots={{ footerLead: () => <span>3 of 40 selected</span> }}
    onUpdate:modelValue={() => {}}
  >
    <p>The destination keeps the current folder structure.</p>
  </HkModal>
);
```

```hikari rust
let actions = vec![
    ModalAction { label: "Cancel".to_string(), variant: ModalActionVariant::Ghost, ..Default::default() },
    ModalAction { label: "Delete".to_string(), variant: ModalActionVariant::Danger, ..Default::default() },
    ModalAction { label: "Move".to_string(), variant: ModalActionVariant::Primary, ..Default::default() },
];
rsx! {
    Modal {
        open: true,
        title: Some("Move 3 files".to_string()),
        width: "md".to_string(),
        footer_actions: Some(actions),
        footer_lead: Some(rsx! { span { "3 of 40 selected" } }),
        "The destination keeps the current folder structure."
    }
}
```

## L'en-tête : un titre qui rétrécit, ses métadonnées et les actions

Le titre ne pousse jamais rien hors de l'en-tête : c'est un élément flex avec `min-width: 0`, donc un nom long rétrécit et finit en points de suspension tandis que les actions et le ✕ restent épinglés à la fin en ligne. `headerMeta` gare juste après le titre les puces qui le qualifient — le type et la taille d'un fichier — comme bord de fin en ligne du groupe de titre, si bien que le groupe se lit comme une seule unité (`title [image/png] [4.7 MiB] …… [actions] [✕]`). `headerActions` (boutons à icône, pastilles de statut) reste à la fin en ligne juste avant le bouton de fermeture, et `headerLead` se place avant le titre. L'en-tête ne se rend que lorsque quelque chose le remplit : un `title`, `closable`, ou l'un des slots d'en-tête sauf `headerActions` (qui décore un en-tête déjà affiché).

```hikari tsx
import { HkModal, HkTag } from "@celestia-island/hikari";

export default () => (
  <HkModal
    modelValue
    title="橘子洲头.png"
    v-slots={{
      headerMeta: () => (
        <>
          <HkTag variant="default" size="sm">image/png</HkTag>
          <HkTag variant="default" size="sm">4.7 MiB</HkTag>
        </>
      ),
    }}
    onUpdate:modelValue={() => {}}
  >
    <p>A window whose body sizes to this sentence.</p>
  </HkModal>
);
```

```hikari rust
rsx! {
    Modal {
        open: true,
        title: Some("橘子洲头.png".to_string()),
        header_meta: Some(rsx! {
            Tag { "image/png" }
            Tag { "4.7 MiB" }
        }),
        body_fill: true,
        div { style: "flex: 1 1 auto; min-height: 18rem", "A surface that fills the body" }
    }
}
```

## La machinerie que porte le cadre, et le sous-ensemble Rust

Au-delà du balisage, le cadre Vue exécute la machinerie de couche de fenêtre : un bandeau z du gestionnaire de popups (surcouche dessous, cadre dessus, les deux renumérotés à mesure que les surfaces s'empilent), un piège de focus sur la tabulation avec le premier élément focalisable focalisé à l'ouverture et le focus restauré sur l'ouvreur à la fermeture, une entrée d'historique `backGuard` pour que le geste retour du navigateur ferme la fenêtre au lieu de quitter la page, une rétention de contenu sur la transition de sortie, une morphose de taille qui fait grandir et rétrécir le cadre avec le contenu au lieu de le faire sauter, et `afterLeave` une fois l'animation de sortie terminée. `backGuard` vaut vrai par défaut et n'a de sens qu'avec `closable` : une fenêtre qui refuse Échap refuse aussi d'avaler le geste retour.

Deux options de contenu n'existent qu'en Vue. `draggable` transforme l'en-tête en poignée de préhension qui déplace le cadre de bureau (la feuille téléphone ne glisse jamais) ; `windowed` + `overscanScreens` ne rendent que les enfants proches de la fenêtre dans le corps défilant, et `autoFollow` garde un corps en flux épinglé au bas — affichant une étiquette « Auto » localisée tant qu'il suit et un bouton flottant de retour au bas dès que l'utilisateur s'écarte.

**[D]** Le `Modal` Rust reflète le contrat du cadre (mêmes classes `.hk-modal-*`, même feuille compilée depuis `HkModal.scss`) et n'a rien de cette machinerie. Il rend sur place avec `position: fixed` et sans `<Teleport>`, donc un hôte doit le tenir hors des ancêtres transformés ou `contain`és ; il ne porte aucun bandeau z, donc l'ordre du DOM et le contexte d'empilement de l'hôte décident de ce qui se peint au-dessus. Échap est lié sur `.hk-modal-root` exactement comme en Vue — mais sans piège de focus, le dialogue ne reçoit la touche que tant que quelque chose à l'intérieur détient le focus, donc un hôte Rust soit focalise le cadre (`tabindex="-1"`), soit câble Échap lui-même. Il n'y a ni `afterLeave` (pas de pilote de sortie), ni garde de retour, ni glisser, ni fenêtrage, ni suivi automatique.

Les `footerActions` côté Rust sont des données avec un `on_click` facultatif : le gestionnaire est câblé dans le `Button` miré, mais la capture ne l'exécute pas. `on_close` est partagé par le ✕, la pression sur la surcouche et Échap.

```hikari rust
// A controlled Rust window is a Signal<bool> the host owns: both closure
// channels get their own clone, and `open: opened.read()` is what the
// component renders from. Nothing inside Modal flips that flag.
let opened = use_signal(|| true);
let dismiss_sink = opened.clone();
let reopen_sink = opened.clone();
rsx! {
    Modal {
        open: opened.read(),
        title: Some("Release notes".to_string()),
        width: "lg".to_string(),
        on_close: Some(event_handler(move |_event: MouseEvent| dismiss_sink.set(false))),
        Button {
            onclick: Some(event_handler(move |_event: MouseEvent| reopen_sink.set(true))),
            "Reopen"
        }
    }
}
```

La pression passe le signal à `false` ; le cadre rouvert rend le vnode vide jusqu'à ce qu'un hôte réécrive `true`, ce qui est le même contrat possédé par l'appelant que le prop Vue. Dans une capture statique, rien ne s'exécute, donc la carte peint le cadre ouvert autour de son bouton « Reopen ».

## Interaction

L'exemple interactif garde `modelValue` dans une `ref` : le ✕, le masque et Échap émettent tous `false`, l'hôte le réécrit, et le cadre se démonte après sa sortie. Le côté Rust de cette carte est la forme déclarative ci-dessus ; une capture n'a aucun gestionnaire à exécuter.

```hikari tsx
import { HkModal, type ModalAction } from "@celestia-island/hikari";
import { ref } from "vue";

const open = ref(true);

const actions: ModalAction[] = [
  { label: "Later", variant: "ghost", onClick: () => { open.value = false; } },
  { label: "Save", variant: "primary", onClick: () => { open.value = false; } },
];

export default () => (
  <div>
    <button type="button" onClick={() => { open.value = true; }}>Open dialog</button>
    <HkModal
      modelValue={open.value}
      title="Publish changes"
      width="sm"
      footerActions={actions}
      onUpdate:modelValue={(value: boolean) => { open.value = value; }}
    >
      <p>Press the ✕, the backdrop or Escape to dismiss; focus returns to the opener.</p>
    </HkModal>
  </div>
);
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
| `padding` | `String as PropType<HkPad>` | `undefined` | — |
| `width` | `String as PropType<ModalWidth>` | `"32rem"` | — |
| `contentClass` | `String` | `undefined` | — |
| `surfaceTitle` | `String` | `undefined` | — |
| `closeLabel` | `String` | `undefined` | — |
| `footerActions` | `Array as PropType<ModalAction[]>` | `undefined` | — |
| `windowed` | `Boolean` | `false` | — |
| `overscanScreens` | `Number` | `1` | — |
| `autoFollow` | `Boolean` | `false` | — |
| `backGuard` | `Boolean` | `true` | — |
| `draggable` | `Boolean` | `false` | — |
| `bodyFill` | `Boolean` | `false` | — |

**Événements**

| Événement | Argument |
| --- | --- |
| `update:modelValue` | `boolean` |
| `afterLeave` | — |

### Rust

**Propriétés** — `Modal`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `open` | `bool` | `false` | Controlled open state (Vue: `modelValue`). |
| `title` | `Option<String>` | `None` | Header title (`hk-modal-title`). |
| `closable` | `bool` | `true` | Render the ✕ and allow overlay-click close (Vue default true). |
| `padding` | `Option<HkPad>` | `None` | Body container-padding override (`--hk-pad`); unset keeps the sheet's own body padding. |
| `width` | `String` | `"32rem".to_string()` | Named preset (`xs`…`xl`) or any CSS max-width value (default `"32rem"`). |
| `content_class` | `String` | `""` | Extra class appended to the `.hk-modal-content` frame so hosts can restyle the surface without forking the modal. |
| `surface_title` | `Option<String>` | `None` | Accessible name for header-less surfaces; takes precedence over `title` for `aria-label`. |
| `footer_actions` | `Option<Vec<ModalAction>>` | `None` | Footer buttons rendered when no `footer` slot is provided. |
| `children` | `Element` | `(empty)` | Body content (Vue: the default slot). |
| `header` | `Option<Element>` | `None` | Header slot body rendered inside `hk-modal-subheader`. |
| `header_lead` | `Option<Element>` | `None` | Header lead slot (inline-start of the title bar). |
| `header_actions` | `Option<Element>` | `None` | Header actions slot (inline-end, before the close button). |
| `header_meta` | `Option<Element>` | `None` | Header metadata slot (Vue `headerMeta`): chips that qualify the title (a file's type and size), rendered right after the title as the title cluster's inline-end edge; the header wears `hk-modal-header--meta` while it is present. |
| `body_fill` | `bool` | `false` | Let the body FILL its height instead of sizing to its content (Vue `bodyFill`, default false): the frame is marked `data-body-fill=""` and the mirrored sheet turns the body's scroller and inner into flex columns, so a child with `flex: 1 1 auto; min-height: <floor>` takes the room the body has. |
| `footer` | `Option<Element>` | `None` | Custom footer content (wins over `footer_actions`). |
| `footer_lead` | `Option<Element>` | `None` | Footer lead slot (inline-start of the footer row). |
| `on_close` | `Option<EventHandler<MouseEvent>>` | `None` | Fired when the user asks to close (✕ / overlay click / Esc). |
| `close_label` | `Option<String>` | `None` | Accessible name of the header's ✕ button (Vue `closeLabel`). |
| `backdrop` | `Option<Element>` | `None` | Window-level material layer (Vue: the `backdrop` slot). |
| `draggable` | `bool` | `false` | Make the header a grab handle that moves the frame (Vue `draggable`, default false). |
| `instance_key` | `String` | `""` | The per-instance identity the drag latch is keyed by (the `scene/node_canvas.rs` pattern). |
| `shift_x` | `Option<f64>` | `None` | Horizontal drag shift in px (Vue: `dragShift.value.x`), rendered as `--hk-modal-shift-x`. |
| `shift_y` | `Option<f64>` | `None` | Vertical drag shift in px (Vue: `dragShift.value.y`), rendered as `--hk-modal-shift-y`. |
| `on_drag_shift` | `Option<EventHandler<(f64, f64)>>` | `None` | Fired while a drag publishes a new shift: `(x, y)` in px, already resolved against the shift the press started from (Vue: `dragShift.value = { x, y }`). |
| `windowed` | `bool` | `false` | &#91;carrier&#93; Virtualize the scrolling body (Vue `windowed`). |
| `overscan_screens` | `i32` | `1` | &#91;carrier&#93; How many viewports of overscan the windowing above reads (Vue `overscanScreens`, default 1). |
| `auto_follow` | `bool` | `false` | &#91;carrier&#93; Keep a streaming body pinned to the bottom (Vue `autoFollow`). |
| `back_guard` | `bool` | `true` | &#91;carrier&#93; Consume the system back gesture while open (Vue `backGuard`, default true; only meaningful together with `closable`). |

<!-- api:end -->

## Accessibilité

- Le cadre est `role="dialog"` avec `aria-modal="true"` et tient son `aria-label` de `surfaceTitle` d'abord, de `title` ensuite. Un dialogue qui n'a ni l'un ni l'autre n'a **aucun nom accessible** — passez l'un des deux, même pour des fenêtres purement d'habillage.
- Vue piège la tabulation dans le cadre, y déplace le focus à l'ouverture et le rend à ce qui était focalisé à la fermeture ; cette restauration a lieu sur l'arête de finalisation, c'est-à-dire après l'animation de sortie. Le cadre Rust livre les attributs `role` / `aria-modal` / `aria-label` et `tabindex="-1"` mais ni piège ni gestion du focus : c'est à l'hôte de placer le focus et de le restaurer.
- Échap ne ferme que tant que `closable`. Vue lit la touche à la racine, l'avale quand il la traite (pour que les écouteurs Échap au niveau de la page ne voient pas une seconde action) et la cède à un contrôle imbriqué qui a déjà appelé `preventDefault` ; le cadre Rust reflète la gestion de pression sur la racine, mais sans piège il ne voit Échap que tant que le focus est dans le dialogue.
- Le ✕ est un vrai bouton nommé par la clé i18n `hikari::modal.close` (« Close ») ; Vue accepte en plus un `closeLabel` pour une formulation plus précise (« Dismiss message »). La forme Rust utilise toujours le défaut localisé.
- La surcouche est un `div` ordinaire, pas un élément focalisable : ce n'est qu'une fermeture au pointeur, et le chemin clavier vers le même résultat est Échap. Les pressions sur la surcouche sont conditionnées par `closable`, si bien qu'une fenêtre non fermable ne peut pas être écartée par un appui égaré.
- Tant qu'il est ouvert, Vue pousse une entrée d'historique (`backGuard`) pour que le geste retour du système ferme la fenêtre du sommet ; elle est relâchée à la fermeture et sautée pour les fenêtres non fermables, qui ne doivent pas avaler un geste qu'elles ne peuvent pas honorer.

## Composants associés

- [AdaptiveDialog](./adaptive-dialog.md) — le même contrat, mais il rend un tiroir au lieu de ce cadre sur téléphone.
- [ConfirmDialog](./confirm-dialog.md) — une confirmation de 24 rem bâtie sur ce cadre, avec le chemin de fermeture câblé à l'annulation.
- [Drawer](./drawer.md) — la fenêtre amarrée au bord, quand la surface doit venir d'un côté plutôt que du centre.
- [ProgressDialog](./progress-dialog.md) — une fenêtre de progression non fermable pilotée par un service singleton.
- [MessageBox](./message-box.md) — l'API de confirmation impérative pour les sites d'appel qui ne rendent pas de composant.
- [Popover](./popover.md) — la couche ancrée des surfaces derrière lesquelles la page reste utilisable.
