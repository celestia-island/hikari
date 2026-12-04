---
title: Background Arrière-plan
icon: paintbrush-vertical
component:
  layer: layer2
  group: motion
  order: 210
  rust: Background
---

# Background Arrière-plan

`Background` est la couche de dégradé sur toute la fenêtre de la crate Rust : un `div.hk-background` fixé à la fenêtre derrière tout le contenu, peignant un dégradé radial dont le centre dérive et dont les deux couleurs respirent. Dans le navigateur, une boucle d'animation réécrit chaque image les propriétés personnalisées du dégradé ; hors d'un navigateur, il rend une couche fixe vide avec le dégradé de repli de la feuille.

Cette page documente une **surface de migration héritée**. `Background` s'est installé dans la crate Rust avant l'existence des pages de composants, et le système de design n'a pas de jumeau Vue pour lui — `packages/vue/src` ne fournit aucun `HkBackground`, donc rien dans le barillet Vue n'en exporte un. Il est documenté pour qu'un hôte qui le monte déjà continue de fonctionner et pour qu'un remplacement dispose d'un contrat énoncé ; considérez sa forme comme figée, et non comme le patron maison de l'habillage de page.

- Il ne prend **aucun prop visuel du tout** — le seul champ est `children`, et il les rend **dans** la couche fixe plutôt que derrière eux. Tout le visuel vient du thème et de la boucle d'animation du navigateur.
- C'est un arrière-plan ambiant, pas une carte ni un panneau : rien n'y est interactif, et il repose à `z-index: -1` avec `pointer-events: none` pour qu'il ne puisse jamais prendre un clic.
- L'autre effet ambiant réservé à Rust est [Glow](./glow.md) — un projecteur autour d'un enfant plutôt qu'un champ à l'échelle de la page.

## Importation

```rust
use hikari_components::*;          // Background, BackgroundComponent
use hikari_components::prelude::*; // BackgroundProps, rsx!, VNode
```

`Background` est une fonction ordinaire, `Background(BackgroundProps { … })` ; dans `rsx!`, le champ unique peut être omis (`children` vaut par défaut un élément vide). `BackgroundProps` est dans le prelude, donc le nom de la structure et la forme élément sont tout ce dont une page a besoin.

## La couche et ses enfants

Le composant bâtit un seul nœud : `div.hk-background` avec `children` dedans. C'est tout le rendu dans les deux compilations — la partie réservée au navigateur est un effet de bord, pas du balisage.

`children` mérite son propre avertissement. La feuille met la couche en `position: fixed` sur chaque bord, à `z-index: -1` et en `pointer-events: none`, donc tout ce qui est passé comme enfant est peint **dans une boîte clic-traversante et derrière tout** : un vrai contrôle y est non cliquable dans un navigateur même s'il se rend parfaitement dans une capture. En pratique, le champ s'emploie vide ou avec des décorations destinées à être inertes.

Le dégradé statique est le repli propre à la feuille — un dégradé radial centré sur `--bg-center-x` / `--bg-center-y` (`50%` / `50%` par défaut) entre `--bg-color-1` (par défaut un gris clair) et `--bg-color-2` (par défaut un rose pâle), avec une transition `ease-out` de `0.1s` sur `background`.

```hikari rust
rsx! {
    Background {
        children: rsx! {
            div { style: "position:relative;z-index:1;padding:24px",
                h1 { "Celestia" }
                p { "Content in front of the fixed gradient layer." }
            }
        },
    }
}
```

La capture est l'état de **repli** de la feuille : la couche fixe sans propriétés personnalisées en ligne, parce que la boucle d'animation qui les écrit n'existe que dans le navigateur. C'est l'image fixe honnête — le dégradé que voit un lecteur avant qu'aucune image ne se soit exécutée, et le même dégradé qu'un hôte voit sur une cible sans horloge.

## Ce que la compilation navigateur fait à chaque image

Sur `wasm32-unknown-unknown`, le composant enregistre un effet qui démarre une boucle `requestAnimationFrame`, et la boucle réécrit quatre propriétés personnalisées sur la couche à chaque image :

- `--bg-center-x` / `--bg-center-y` — le centre du dégradé, parcourant un cercle de rayon 20 % autour du milieu sur une **période de 60 secondes** ;
- `--bg-color-1` / `--bg-color-2` — deux couleurs dont la saturation et la luminosité sont modulées par un sinus sur un cycle de **4 secondes** (±5 %), la « respiration ».

Les deux couleurs sont choisies dans le thème de la page en lisant `data-theme` sur le `.hk-theme-provider` le plus proche ; sans fournisseur (ou sans attribut), la palette par défaut est utilisée — des tons clairs pour le thème par défaut et un couple ancre et indigo sombre pour `tairitsu`. Les couleurs du dégradé sont définies en ligne dans la boucle à dessein, pour que le composant ne dépende d'aucune collection de couleurs opt-in.

Deux propriétés de cette boucle comptent pour un hôte :

- **Elle trouve la couche par classe, pas par descripteur.** La boucle interroge le document pour `.<background class>` et anime la **première** correspondance. Deux instances de `Background` sur une page pilotent donc et animent le même élément, pas deux.
- **La boucle est par montage, et son nettoyage n'est pas retenu.** L'effet bâtit une fermeture d'arrêt que la fonction de rappel vérifie en tête de chaque image, mais rien ne l'appelle au démontage, si bien que la boucle continue de tourner jusqu'à ce que la couche trouvée quitte le document.
- **Les couleurs sautent le registre de thème.** `BackgroundComponent` implémente `StyledComponent` comme tout autre miroir, mais la boucle ne passe jamais par un contexte de thème — elle relit `data-theme` dans le DOM à chaque image et retombe sur la palette par défaut quand elle n'en trouve aucun.

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px",
        Background {}
        div { style: "position:relative;z-index:1;padding:16px",
            p { "The layer above carries no content; the loop paints it." }
        }
    }
}
```

Un `Background` **vide** est l'appel normal, et l'image fixe montre exactement ce qu'il apporte : la classe `hk-background`, la boîte fixe et le dégradé de repli. La dérive du centre et la respiration des couleurs sont des écritures image par image qu'une capture n'accomplit pas — une capture est une image fixe, et tout le comportement visible de ce composant est du mouvement.

## Pourquoi c'est hérité, et quoi faire à la place

- **Le visuel vit en JavaScript.** La couleur, la position et la respiration sont toutes des écritures en ligne par image d'une boucle réservée à wasm ; un rendu serveur, une cible native ou une capture n'obtient que le dégradé de repli. Un remplacement devrait obtenir le même effet en CSS seul (quelques `@keyframes` sur des propriétés personnalisées), pour que chaque cible s'accorde.
- **Il possède tout le document.** `position: fixed` à `z-index: -1` est une décision au niveau de la page, pas du composant, et elle est invisible à tout hôte qui peint déjà son propre arrière-plan. Si la coquille de page possède l'arrière-plan, n'ajoutez pas une seconde couche dessous.
- **Le mouvement n'a aucun renoncement.** Il n'y a ni règle `prefers-reduced-motion` ni règle de commutateur d'animation dans la feuille, et la boucle tourne sans condition dans le navigateur ; voir la section accessibilité.
- **Pour un arrière-plan statique**, utilisez la couleur de surface propre à la coquille de page ou un dégradé CSS dans la feuille de style de l'hôte. Ce composant n'achète rien que trois lignes de CSS n'apporteraient, et il coûte un minuteur par image.

<!-- api:start -->
## API

### Rust

**Propriétés** — `Background`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `children` | `Element` | `(empty)` | — |

<!-- api:end -->

## Accessibilité

- La couche n'est **pas** dans l'arbre d'accessibilité de façon signifiante : elle n'a pas de texte propre, ni rôle, ni nom, et son seul contenu est ce que l'hôte met dans `children`. Ne mettez aucune information dedans.
- `pointer-events: none` et `z-index: -1` la tiennent à l'écart de chaque contrôle, si bien qu'elle n'ajoute aucune cible de pointeur propre. Deux réserves vont avec : le contenu enfant hérite du clic-traversant sauf s'il réactive lui-même `pointer-events`, et les enfants gardent leurs étapes de tabulation même en reposant derrière la page — donc un contrôle placé dans `children` n'est cliquable nulle part et reste focalisable, ce qui est le pire des deux.
- **Le dégradé est un mouvement continu sans renoncement au mouvement réduit.** La feuille ne déclare aucune règle `prefers-reduced-motion` et la boucle tourne indépendamment de la préférence, si bien qu'un lecteur qui a demandé un mouvement réduit obtient encore le centre qui dérive et les couleurs qui respirent. Si cela compte sur la surface que vous livrez, mettez une règle `@media (prefers-reduced-motion: reduce)` dans la feuille de style de l'hôte qui épingle `--bg-center-x` / `--bg-center-y` (et acceptez que la boucle continuera de les écrire), ou ne montez pas le composant.
- La couleur est le seul canal que l'arrière-plan apporte, et elle ne porte aucun état — rien n'est annoncé ni impliqué par la teinte.

## Composants associés

- [Glow](./glow.md) — l'autre effet ambiant réservé à Rust, un projecteur autour d'un enfant.
- [Crossfade](./crossfade.md) — l'échange d'opacité miré en Rust, pour les changements de contenu plutôt que pour un arrière-plan.
- [PaneHolder](./pane-holder.md) — un volet gardé monté avec une révélation déclarée par la feuille, le patron miré d'un arrière-plan qui persiste.
- [ListTransition](./list-transition.md) — la chorégraphie de liste mirée, si ce qui ressemble à de l'ambiance est en réalité des lignes qui changent.
