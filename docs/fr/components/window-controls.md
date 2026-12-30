---
title: Contrôles de fenêtre
icon: app-window-mac
component:
  layer: layer3
  group: window-desktop
  order: 450
  vue: HkWindowControls
  rust: WindowControls
---

# WindowControls Contrôles de fenêtre

`HkWindowControls` est le groupe réduire / agrandir / fermer pour un hôte qui possède déjà l'habillage de sa fenêtre. Il rend trois boutons à icône sans bordure dans un même `.hk-window-controls` div, demande à la coquille d'exécuter l'action, et relit l'état agrandi de la coquille pour que le glyphe du milieu suive la vraie fenêtre au lieu d'une supposition locale.

Le mode est **délibérément explicite** : `variant` est un prop obligatoire sans défaut, et l'une de deux valeurs exactement. `standard` est trois boutons ghost au palier de taille de l'habillage d'en-tête, pour les en-têtes à hauteur de contenu — l'hôte garde le retrait canonique du bord droit. `flush` est des carrés à ras du bord qui remplissent la hauteur de l'hôte, pour les vraies légendes fines dont le bouton de fermeture doit toucher le cadre. Omettez la variante et rien ne se rend.

- Une **barre de légende** avec un titre, un sous-titre et ces boutons dans une seule bande est [TitleBar](./title-bar.md) ; les deux sont frères et aucune ne monte l'autre.
- Le groupe présuppose une coquille de bureau. `resolveWindowApi()` trouve l'API fenêtre `__TAURI__` de Tauri ou sa surface IPC `__TAURI_INTERNALS__` ; sans coquille, sur les plateformes Apple ou avec une variante invalide, le composant rend `null`.
- La forme Rust, `WindowControls`, garde deux de ces trois barrières comme prop et énonce la différence explicitement — voir « Écarts ».

## Importation

```tsx
import { HkWindowControls, isApplePlatform, type WindowControlsVariant } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // WindowControls, WindowControlsVariant, WindowControlAction, WindowControlWiring
use hikari_components::prelude::*; // WindowControlsProps, rsx!, VNode
```

`HkWindowControls` est l'export par défaut de son module et est aussi exporté du barillet, avec `isApplePlatform` (le test Apple sur lequel se fait la barrière du rendu) et l'alias de type `WindowControlsVariant`. La forme Rust est une fonction ordinaire, `WindowControls(WindowControlsProps { … })`, et `WindowControlsVariant` / `WindowControlAction` / `WindowControlWiring` sont des noms de racine de crate qui ne sont **pas** dans le prelude — importez-les depuis `hikari_components::*`.

## Les deux modes

`standard` rend trois `button.hk-window-controls__btn` avec des glyphes Lucide de 16 px (le glyphe de restauration est plus petit, 14 px), des écarts confortables et un petit voile rouge arrondi au survol du bouton de fermeture. `flush` ajoute le modificateur `hk-window-controls--flush`, abandonne le rayon, étire chaque bouton à la hauteur de l'hôte et ramène les glyphes à 14 / 12 / 14 px. Seul `flush` produit jamais une classe modificatrice — il n'y a pas de `--standard`. Le même voile de sortie est un modificateur standard que la barre de titre d'un hôte peut poser sur un `HkIconButton` : `hk-window-close--exit`, à côté de la classe partagée `hk-window-close`, peint le fond rouge et un glyphe blanc depuis la seule paire de jetons `--hk-window-close-exit-*`, que ce cluster et le bouton de fermeture de la barre de titre lisent aussi.

La racine porte `data-tauri-drag-region="false"`, ce qui empêche que les clics propres au groupe soient avalés comme des glissers de fenêtre par la barre de légende environnante.

```hikari tsx
import { HkWindowControls } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "flex", gap: "16px", alignItems: "center" };

export default () => (
  <div style={frame}>
    <span>Rendered only inside a desktop shell.</span>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:16px;align-items:center",
        WindowControls { variant: Some(WindowControlsVariant::Standard) }
        WindowControls { variant: Some(WindowControlsVariant::Flush), maximized: true }
        WindowControls { variant: None }
    }
}
```

C'est la seule carte de la page sans jumeau Rust visible, et la raison est un fait plutôt qu'un oubli : **le composant Vue ne peut pas se rendre dans un onglet de navigateur.** Sa barrière de rendu est `isApplePlatform()` → `resolveWindowApi()` → vérification de variante, et dans une page ordinaire `resolveWindowApi()` ne renvoie rien, donc l'exemple TSX monterait `null`. Le miroir Rust n'a pas une telle sonde — il rend ce que l'hôte décrit — si bien que sa carte montre les trois cas : standard, un groupe `flush` agrandi, et le `variant: None` explicite, qui ne peint rien (le troisième emplacement vide du cadre).

Cette asymétrie est la chose la plus importante de cette page : **le composant Vue est une intégration de coquille, le composant Rust est un rendu de l'état de la coquille.** Un hôte qui prévisualise des pages dans un navigateur n'obtient aucun contrôle de Vue et un groupe complet de Rust.

## État agrandi et le câblage

`maximized` est là où les deux implémentations prennent des routes opposées. Vue le possède : une `ref` locale est nourrie par `watchMaximizedState(win, …)` — l'aide d'exécution partagée qui lit la coquille une fois, relit à chaque événement de redimensionnement, et retombe sur une scrutation bornée seulement quand la coquille ne publie jamais d'événements. Cette observation est le seul chemin de lecture, et `toggleMaximize` relit `isMaximized()` après l'appel pour que le glyphe ne mente jamais même si la coquille émet un redimensionnement périmé. Le miroir prend `maximized` comme prop et rapporte les trois intentions par `on_minimize` / `on_toggle_maximize` / `on_close`, parce que tairitsu n'a ni API de fenêtre ni état de signal.

```hikari tsx
import { HkWindowControls } from "@celestia-island/hikari";

export default () => (
  <div>
    <HkWindowControls variant="flush" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:16px;align-items:center",
        WindowControls {
            variant: Some(WindowControlsVariant::Standard),
            on_minimize: Some(event_handler(|_event: MouseEvent| {})),
            on_toggle_maximize: Some(event_handler(|_event: MouseEvent| {})),
        }
        WindowControls {
            variant: Some(WindowControlsVariant::Standard),
            on_close: Some(event_handler(|_event: MouseEvent| {})),
        }
    }
}
```

Lisez les deux groupes Rust comme la règle de dérivation du désactivé rendue visible (vérifié en les rendant : le balisage capturé porte `disabled=""` sur exactement le bouton de fermeture du premier groupe et sur réduire plus agrandir du second). **[D]** le miroir désactive un bouton dont la fonction de rappel est `None` — le premier groupe a un réduire vivant et un agrandir vivant, et une **fermeture `disabled`** ; le second a une fermeture vivante et un réduire et un agrandir désactivés. C'est le seul ajout de comportement du miroir, et il existe parce que la source de Vue dit elle-même qu'un appel de coquille refusé « ne doit jamais ressembler à un bouton qui fonctionne » : un glyphe sans câblage garde sa forme mais ne doit pas se lire comme vivant. Vue, en revanche, déclare toujours trois gestionnaires vivants et avale un rejet dans `ignore(pending)` — un appel de coquille refusé laisse le bouton actif et le glyphe qu'il avait.

Un groupe entièrement câblé est identique octet pour octet des deux côtés : avec les trois fonctions de rappel présentes, le miroir n'émet aucun attribut `disabled` du tout, et les tailles de glyphe, les `aria-label` et les couples de classes sont le même balisage Lucide.

La carte TSX ci-dessus est la forme honnête la plus courte — un groupe `flush`, dans une coquille où il se rendra.

## Écarts

- **[D] la dérivation du désactivé** (ci-dessus) est la seule différence de comportement.
- **[D] les libellés se lisent dans l'i18n.** Vue code en dur les littéraux anglais `Minimize` / `Maximize` / `Restore` / `Close` ; le miroir résout `components.hk.windowControls.{minimize,maximize,restore,close}` avec ces mêmes mots anglais en repli, si bien que le DOM anglais est identique et qu'un paquet portant les quatre clés localise le groupe.
- **[D] `class`** est ajouté en dernier par le miroir ; Vue fusionne lui-même la classe de fallthrough.
- Les trois faits d'hôte — plateforme Apple, variante invalide, pas de coquille — se replient en un seul prop dans le miroir : `variant: Option<WindowControlsVariant>`, où `None` renvoie un nœud vide. Passez `None` sur macOS (l'OS possède les feux de circulation) et dans tout aperçu sans coquille.
- Le miroir expose les fonctions de décision pures qu'un hôte pourrait vouloir mirer : `window_controls_button_disabled`, `window_controls_label`, `window_controls_buttons` et `window_controls_root_classes`. Le côté Vue garde la même connaissance dans la fonction de rendu, sauf `isApplePlatform()`, qui est exporté.

<!-- api:start -->
## API

### Vue

**Propriétés**

| Nom | Type | Défaut | Obligatoire |
| --- | --- | --- | --- |
| `variant` | `String as PropType<WindowControlsVariant>` | — | ✓ |

### Rust

**Propriétés** — `WindowControls`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `variant` | `Option<WindowControlsVariant>` | `None` | REQUIRED — no default. |
| `maximized` | `bool` | `false` | Controlled maximized state (Vue: the local ref fed by `isMaximized` / `onResized`). |
| `class` | `String` | `""` | Extra class appended to the root. |
| `on_minimize` | `Option<EventHandler<MouseEvent>>` | `None` | Minimize intent (Vue: `win.minimize()`). |
| `on_toggle_maximize` | `Option<EventHandler<MouseEvent>>` | `None` | Maximize/restore intent (Vue: `win.toggleMaximize()` + an `isMaximized` re-read, which the host performs to keep `maximized` truthful). |
| `on_close` | `Option<EventHandler<MouseEvent>>` | `None` | Close intent (Vue: `win.close()`). |

<!-- api:end -->

## Accessibilité

- Chaque contrôle est un `<button type="button">` avec un `aria-label` — « Minimize », « Maximize » / « Restore », « Close » — et le glyphe dedans est `aria-hidden="true"`, si bien que le nom est le libellé et rien que lui. Dans un moteur d'exécution doté d'un paquet de locale, les noms du miroir sont les traductions de ce paquet, pas l'anglais.
- Le nom du bouton du milieu change avec l'état contrôlé : une fenêtre agrandie annonce « Restore », pas « Maximize ». Les deux implémentations épinglent cela au même prop, si bien qu'un hôte qui oublie de basculer `maximized` laisse aussi le libellé faux — le libellé est le rapport honnête de ce que dit le prop.
- Un contrôle `disabled` (l'état dérivé du miroir) est sauté par l'ordre de tabulation et annoncé comme `button` indisponible ; il garde son nom, si bien qu'un utilisateur de lecteur d'écran entend que la fermeture existe mais n'est pas disponible au lieu de ne rien trouver.
- Aucun glyphe n'est exposé : le groupe apporte trois noms et rien d'autre à l'arbre d'accessibilité. Il n'y a ni rôle de groupe ni `aria-label` sur la racine, donc les trois boutons ne sont pas annoncés comme un ensemble — c'est le contexte de la barre de légende environnante qui les fait lire comme de l'habillage de fenêtre.
- L'ordre de focus va de gauche à droite dans l'ordre de rendu (réduire, agrandir / restaurer, fermer), ce qui place la fermeture en dernier — la convention des systèmes. Le composant n'ajoute ni tabindex mobile ni piège clavier.
- La racine porte `data-tauri-drag-region="false"`, si bien qu'une pression n'importe où sur un bouton est une pression et jamais un glisser de fenêtre ; cela compte pour le tactile et pour les utilisateurs qui cliquent au bord même du cadre.

## Composants associés

- [TitleBar](./title-bar.md) — la barre de légende qui dessine ses propres trois boutons et un titre, quand l'hôte n'a pas déjà une rangée de légende.
