---
title: AmbientLayer Couche ambiante
icon: scan
component:
  layer: layer2
  group: popovers
  order: 150
  vue: HkAmbientLayer
  rust: AmbientLayer
---

# AmbientLayer Couche ambiante

`HkAmbientLayer` est l'hôte partagé des **annotations** toujours visibles qui doivent se peindre au-dessus de chaque popup — l'arrière-plan de dialogue modal compris. C'est le plus petit composant de ce groupe et le plus strict sur son travail : une enveloppe couvrant la fenêtre, une bande de document fixe, les événements de pointeur coupés par défaut, et tout ce qui est visible vient du slot de l'hôte.

- Recourez-y quand quelque chose doit rester lisible *pendant que des fenêtres sont ouvertes* : un numéro d'identification d'écran au-dessus d'un plateau, une marque d'enregistrement, une lecture de borne. C'est une annotation, pas une interaction.
- N'y recourez pas pour quoi que ce soit de cliquable par défaut, ni pour quoi que ce soit qu'une fenêtre possède. L'habillage interactif qui doit survivre à un dialogue est [FloatingLayer](./floating-layer.md) ; un menu ou un panneau ancré est [Popover](./popover.md) ou [SelectPanel](./select-panel.md).
- Le composant existe à cause d'un défaut concret (Vue, 2026-11-05) : la carte d'identification d'écran était téléportée dans `<body>` avec un `z-index: 5000` écrit à la main, si bien que l'arbre de dialogues modaux l'enterrait et que la carte transparaissait à travers le voile comme un arrière-plan assombri. Le choix de couche est une décision de la **bibliothèque** — une racine HUD, une bande — pas un nombre par consommateur.

## Importation

```tsx
import { HkAmbientLayer } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // AmbientLayer, AmbientLayerPointerEvents, AMBIENT_LAYER_DOCUMENT_Z,
                                   // ambient_layer_style, ambient_layer_landmark
use hikari_components::prelude::*; // AmbientLayerProps, VNode, Element, rsx!
```

La forme Rust est `AmbientLayer(AmbientLayerProps { … })`. Son contenu est `children: Element` — le slot par défaut — et, contrairement aux autres couches de ce groupe, les événements de pointeur sont *typés* : `pointer_events: AmbientLayerPointerEvents` (`None` / `Auto`), qui se projette sur le jeton `data-pointer-events` de la feuille.

## La bande, énoncée en nombres

Les deux moteurs d'exécution livrent la même bande de document, et le module Vue la documente comme un tableau (valeurs de `overlay/hudRoot.ts`) :

| z-index | Surface |
| --- | --- |
| 90000 | `#hk-overlay-root` — chaque popup, l'arrière-plan de dialogue modal compris |
| 90050 | `#hk-hud-root` — le HUD ambiant (cette couche) |
| 95000 | page d'erreur |
| 96000 | prise en main de l'alerte d'urgence |
| 100001 | la barre de titre de fenêtre de la coquille |
| 100002 | `#hk-top-root` — attachements de bande de légende |

La bande est une propriété personnalisée (`--hk-z-hud`, repli `90050`) pour qu'une feuille d'échelle thémée puisse la déplacer sans toucher au code du composant. `AMBIENT_LAYER_DOCUMENT_Z` est la constante Rust qui porte le même repli.

Vue téléporte la couche dans `#hk-hud-root` et ne donne à l'enveloppe que l'ordre *local* — `style={{ zIndex: String(props.zIndex) }}`, `1` par défaut — parce que la racine repose déjà sur la bande de document. C'est aussi pourquoi la racine HUD existe : `#hk-overlay-root` est la demeure close de chaque couche flottante *interactive*, et un HUD n'a rien à faire dans l'arithmétique z du gestionnaire de popups.

```hikari tsx
import { HkAmbientLayer } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stage: CSSProperties = {
  position: "relative",
  height: "200px",
  border: "1px solid #27272a",
  borderRadius: "8px",
  background: "#18181b",
  color: "#fafafa",
};

export default () => (
  <div style={stage}>
    <HkAmbientLayer label="Screen 12">
      <div>Screen 12</div>
    </HkAmbientLayer>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "position:relative;height:200px;border:1px solid #27272a;border-radius:8px;background:#18181b;color:#fafafa",
        AmbientLayer {
            label: Some("Screen 12".to_string()),
            z_index: 1,
            children: rsx! {
                div { "Screen 12" }
            },
        }
    }
}
```

Les deux cartes bâtissent les deux mêmes éléments : `div.hk-ambient-layer[data-pointer-events="none"][role="region"][aria-label="Screen 12"]` avec l'annotation dedans. Ce qui diffère est *d'où vient la bande*. La carte TSX écrit un ordre local nu et compte sur `#hk-hud-root` pour le siège à 90050. La carte Rust n'a pas de racine HUD dans laquelle se téléporter, donc l'enveloppe elle-même porte l'arithmétique : `z-index:calc(var(--hk-z-hud, 90050) + 0)` pour le siège par défaut — c'est-à-dire `band + z_index - 1`, pour que `z_index: 1` soit le plancher de bande et que les nombres plus grands s'empilent plus près de l'utilisateur.

> **Manque Rust — pas de racine HUD.** Il n'y a ni `<Teleport>` ni `#hk-hud-root` : la couche se rend sur place, et le `position: fixed` de la feuille plus le calcul de `z-index` en ligne la mettent sur la même bande de document qu'occupe la racine HUD de Vue. Les hôtes doivent la tenir hors des ancêtres transformés ou `contain`és — le même écart que documentent [FloatingLayer](./floating-layer.md) et les miroirs `Modal` / `Drawer`.

## Événements de pointeur : l'opt-in ne vise que les enfants

L'enveloppe couvre la fenêtre. C'est donc un fantôme : `pointer-events: none` par défaut, et `pointerEvents="auto"` rétablit les événements de pointeur sur les **enfants du slot seulement**. Le réactiver sur l'enveloppe elle-même avalerait chaque clic derrière un HUD « interactif » — le correctif R2 S2 de la bibliothèque Vue. Gardez l'empreinte d'un HUD interactif petite pour qu'il ne couvre jamais ce qu'il annote.

```hikari tsx
import { HkAmbientLayer } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stage: CSSProperties = {
  position: "relative",
  height: "220px",
  border: "1px solid #27272a",
  borderRadius: "8px",
  background: "#18181b",
  color: "#fafafa",
};

export default () => (
  <div style={stage}>
    <HkAmbientLayer label="Recording" pointerEvents="auto">
      <button type="button">Stop recording</button>
    </HkAmbientLayer>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "position:relative;height:220px;border:1px solid #27272a;border-radius:8px;background:#18181b;color:#fafafa",
        AmbientLayer {
            label: Some("Recording".to_string()),
            pointer_events: AmbientLayerPointerEvents::Auto,
            z_index: 2,
            children: rsx! {
                button { "type": "button", "Stop recording" }
            },
        }
    }
}
```

La carte TSX est une puce d'annotation avec un vrai verbe — le seul cas pour lequel l'opt-in existe. La carte Rust dit la même chose avec l'énumération typée : `data-pointer-events="auto"` sur l'enveloppe, dont la zone de clic propre reste transparente, avec le bouton dedans qui attrape la pression. `z_index: 2` le met un cran au-dessus du siège du premier exemple, ce qui est le seul ordonnancement que ce composant comprenne — il ne se compare jamais à des fenêtres.

`[D]` **Le libellé vide n'est pas symétrique d'`aria_label` dans les autres couches.** Vue lie `aria-label={props.label}` sans condition et n'ajoute `role="region"` que quand le libellé n'est pas vide, si bien que `label: ""` et « pas de libellé » diffèrent : une chaîne vide émet encore `aria-label=""`. Le miroir Rust reproduit cela exactement — `Option<String>` = `None` abandonne les deux attributs, `Some("")` émet `aria-label=""` sans rôle — et `ambient_layer_landmark(label)` est le prédicat exporté qui décide du rôle.

<!-- api:start -->
## API

### Vue

**Propriétés**

| Nom | Type | Défaut | Obligatoire |
| --- | --- | --- | --- |
| `pointerEvents` | <code>String as PropType&lt;"none" &#124; "auto"&gt;</code> | `"none"` | — |
| `zIndex` | `Number` | `1` | — |
| `label` | `String` | `undefined` | — |

### Rust

**Propriétés** — `AmbientLayer`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `pointer_events` | `AmbientLayerPointerEvents` | `AmbientLayerPointerEvents::None` | Whether the layer's CONTENT accepts pointer input (default `none`). |
| `z_index` | `i32` | `1` | Stacking order among ambient layers (Vue: `zIndex`, default 1). |
| `label` | `Option<String>` | `None` | Accessible name for the layer as a landmark (Vue: `ariaLabel`); an empty value drops `role` but still emits `aria-label=""` (Vue binds the attribute unconditionally). |
| `children` | `Element` | `(empty)` | The annotation widgets (Vue: the default slot). |

<!-- api:end -->

## Accessibilité

- `label` est le nom de repère de la couche : une valeur non vide donne `role="region"` **et** `aria-label`. Nommez une annotation qui porte de l'information (« Screen 12 », « Recording ») ; un hôte purement décoratif ne devrait porter aucun libellé.
- Ne **réannoncez** pas. La carte dedans porte en général son propre rôle d'état (la carte d'identification d'écran est `role="status"` des deux côtés), et cette enveloppe ajoute un repère autour d'elle ; une seconde région live ici produit une double annonce.
- Avec `pointerEvents="auto"`, le contenu interactif est focalisable, mais l'enveloppe dans laquelle il repose reste un fantôme de la taille d'une fenêtre : gardez le compte des étapes de tabulation dans le HUD à une ou deux, et n'imbriquez jamais un conteneur qui suppose posséder le clavier.
- Une annotation toujours visible est aussi toujours dans l'arbre d'accessibilité. Tout ce qui est assez long pour être lu à la demande appartient à un popover, pas ici.
- `[D]` La racine Vue est `#hk-hud-root` (`pointer-events: none`, `isolation: isolate`) ; le miroir Rust n'a pas de racine et met la bande sur l'enveloppe. Aucune des deux racines n'est `aria-hidden`, à dessein : la revue Vue du 2026-11-10 (#1206) a retiré une racine de surcouche entièrement cachée parce qu'elle enterrait chaque popup aux technologies d'assistance. La règle qui l'a remplacée tient des deux côtés — les *couches* décoratives se marquent `aria-hidden`, les *racines* partagées jamais.

## Composants associés

- [FloatingLayer](./floating-layer.md) — l'autre bande toujours active : de l'habillage, transparent au pointeur par construction, pour les outils de page plutôt que pour les annotations.
- [Modal](./modal.md) — la fenêtre dont cette couche doit surpeindre l'arrière-plan.
- `HkScreenIdentifyCard` / `ScreenIdentify` — la carte d'état dont le défaut du 2026-11-05 est la raison d'être de cette couche ; elle porte l'annonce `role="status"` que cette enveloppe n'ajoute délibérément pas.
- [Popover](./popover.md) — pour un contenu qui appartient à un déclencheur et peut être écarté.
