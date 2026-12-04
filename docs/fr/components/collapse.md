---
title: Collapse (legacy) Repli
icon: fold-vertical
component:
  layer: layer2
  group: trees
  order: 40
  rust: Collapse
---

# Collapse (legacy) Repli

`Collapse` est une surface de migration héritée : un révélateur réservé à Rust qui replie un bloc de contenu d'hôte derrière un en-tête cliquable. Un appel rend `div.hk-collapse` → un `div.hk-collapse-header` (un chevron de texte et un slot d'en-tête) → un `div.hk-collapse-content` dont le `max-height` et l'`opacity` s'animent entre `0` et `1000px` / `0` et `1`. `packages/vue/src` ne livre rien sous ce nom.

- **Le contenu apparaît deux fois.** L'élément `children` est rendu dans l'en-tête *et* dans le corps — c'est ce que fait la source, et c'est la raison principale de ne pas bâtir une nouvelle surface sur ce composant. Lisez « Les mêmes enfants, deux fois » ci-dessous avant de l'utiliser.
- Les nouvelles surfaces se replient avec les replis propres à [JsonTree](./json-tree.md) (charges JSON), les lignes ouvertes de [TreeNode](./tree-node.md), ou un simple `v-if` / `if` dans l'hôte ; la bibliothèque Vue se replie avec une `<Transition>` que l'hôte écrit.
- Une suite de groupes repliables dans un même panneau est ici un patron d'hôte, pas un composant : c'est un groupe, sans coordination d'accordéon, sans icône et sans `aria-expanded`.

## Importation

```rust
use hikari_components::*;          // Collapse, CollapseComponent
use hikari_components::prelude::*; // CollapseProps, rsx!, VNode
```

`Collapse` est une fonction ordinaire, `Collapse(CollapseProps { … })`. Chaque prop a un défaut sauf `children`, donc dans `rsx!` les enfants sont la seule chose qui doit être passée : `expanded` vaut `false` par défaut, `duration` `200` (millisecondes), `animated` `true`, `class` `""` et `on_expand` `None`. `CollapseProps` est dans le prelude ; `CollapseComponent` (le descripteur de feuille de style) ne l'est pas, et une page n'en a presque jamais besoin.

## L'en-tête, le chevron et le drapeau d'ouverture

L'en-tête est un `div` avec un style en ligne codé en dur qui le fait paraître cliquable (`cursor: pointer`, une rangée flex, un écart de 8 px) et un `onclick` qui bascule le signal d'ouverture interne puis rapporte la **nouvelle** valeur par `on_expand: Option<EventHandler<bool>>`. Le chevron est le texte littéral `"›"` dans `span.hk-collapse-arrow`, tourné de `0deg` quand c'est fermé et de `90deg` quand c'est ouvert par un `transform` en ligne, la durée de rotation venant de `duration`.

Le drapeau d'ouverture est privé : `expanded` amorce un signal (`use_signal(() => props.expanded)`) et rien ne le relit. Un hôte peut donc poser l'état **initial** mais ne peut pas fermer un groupe de l'extérieur, ne peut pas savoir ce que l'utilisateur a fait autrement que par `on_expand`, et ne peut pas garder plusieurs groupes en phase.

`animated: false` retire la chaîne de transition mais **pas** la différence ouvert/fermé : la hauteur et l'opacité changent encore, elles changent simplement instantanément.

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;max-width:420px",
        Collapse { expanded: true, "Deployment settings" }
        Collapse { "Worker pool" }
    }
}
```

La capture est une image fixe : `expanded: true` dessine l'état ouvert et le gestionnaire de pression n'est jamais exécuté.

## Les mêmes enfants, deux fois

`props.children` est cloné dans le slot d'en-tête (`span.hk-collapse-header-content`) **et** dans le corps (`div.hk-collapse-inner`). Avec un seul enfant textuel, cela se lit de façon acceptable par accident — les mêmes mots apparaissent comme titre d'en-tête et de nouveau comme corps — mais avec tout contenu structuré le bloc est dupliqué : deux copies de chaque contrôle, deux de chaque titre, deux jeux d'identifiants. Le composant n'offre aucun prop d'en-tête séparé, donc un hôte ne peut pas passer « un titre ici, un corps là ».

Lu avec le repli, cela signifie aussi que l'en-tête grandit et rétrécit avec le corps — un groupe fermé montre son contenu comme son titre. Si vous héritez d'une page qui utilise `Collapse`, attendez-vous à la remplacer par un en-tête au niveau de l'hôte plus un corps conditionnel ordinaire plutôt qu'à rustiner autour.

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;max-width:420px",
        Collapse {
            expanded: true,
            class: "host-collapse".to_string(),
            div { style: "display:grid;gap:4px",
                span { "Replicas" }
                span { "3" }
            }
        }
    }
}
```

## Dimensionnement, minutage et feuille de style

`max-height` est le canal d'animation et il est **codé en dur à `1000px`** à l'ouverture — un contenu plus haut est rogné, et un contenu bien plus court passe la plupart de la transition invisible parce que la hauteur s'anime sur la totalité des `1000px` tandis que la rampe d'opacité fait le travail visible. `duration` déplace à la fois la transition de hauteur, celle d'opacité et la rotation du chevron ; il n'y a aucun prop d'assouplissement (les styles en ligne utilisent `ease-in-out`).

Deux feuilles de style existent et leurs nombres diffèrent : le `CollapseComponent::styles()` propre au composant écrit une marge de ligne de 0,5 rem et une petite flèche avec une rotation de `0.2s`, tandis que la feuille du registre que la crate importe réellement (`styles/components/collapse.scss`, via `styles/index.scss`) écrit une marge de `8px 12px`, une flèche de 16 px avec un voile au survol et la même `0.2s`. La liste de classes dit plus que les feuilles n'utilisent : le composant émet `hk-collapse-collapsed` pour l'état fermé et `hk-collapse-expanded` pour l'ouvert, mais **aucune des deux feuilles n'a de règle pour la classe repliée** — l'aspect fermé vient entièrement de la règle de base partagée `.hk-collapse-content { max-height: 0; opacity: 0 }`, si bien que les deux classes d'état ne sont pas symétriques et que seule celle d'ouverture change quelque chose. `class` est ajoutée au seul `hk-collapse` extérieur (elle se rend comme `hk-collapse <class>`, avec une espace littérale même vide), donc un habillage d'hôte doit entrer par un sélecteur descendant.

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;max-width:420px",
        Collapse { expanded: true, duration: 0, "Instant fold" }
        Collapse { expanded: true, animated: false, duration: 200, "No transition" }
        Collapse { expanded: true, duration: 600, "Slow fold" }
    }
}
```

<!-- api:start -->
## API

### Rust

**Propriétés** — `Collapse`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `expanded` | `bool` | `false` | — |
| `duration` | `u64` | `200` | — |
| `animated` | `bool` | `true` | — |
| `class` | `String` | `""` | — |
| `children` | `Element` | `(empty)` | — |
| `on_expand` | `Option<EventHandler<bool>>` | `None` | — |

<!-- api:end -->

## Accessibilité

- **L'en-tête est un `div`**, pas un `<button>` ni un `<summary>` : il n'est pas focalisable, il n'a pas de rôle, et il n'est pas opérable au clavier du tout. Le seul moyen de replier un groupe est une pression de pointeur.
- Rien n'annonce l'état ouvert. Il n'y a ni `aria-expanded`, ni `aria-controls`, et le chevron est un `›` textuel dans un span ordinaire sans libellé, donc un lecteur d'écran qui parcourt la page ne peut pas dire quels groupes sont ouverts, et le glyphe tourné se lit comme une ponctuation parasite.
- Le contenu n'est **pas caché** à l'arbre d'accessibilité quand il est fermé — le CSS ne lui donne que `max-height: 0` et `opacity: 0`, ce qui le garde dans le DOM et donc dans l'ordre de lecture. Le contenu d'un groupe fermé est encore annoncé (deux fois, comme indiqué ci-dessus), et tout contrôle focalisable dedans reste atteignable à la tabulation même s'il est invisible. C'est un vrai défaut, pas un compromis.
- Parce que les enfants se rendent aussi dans l'en-tête, un groupe fermé annonce le texte de son corps comme libellé d'en-tête.
- Un groupe à `duration: 0` ou `animated: false` reste un contrôle réservé au pointeur : le chemin clavier manquant n'est pas une question de minutage.

## Composants associés

- [TreeNode](./tree-node.md) — le nœud hérité avec sa propre flèche ; la même idée de révélateur, appliquée à des lignes.
- [JsonTree](./json-tree.md) — la visionneuse de repli prise en charge, avec une vraie racine `role="tree"`.
- [Tree](./tree.md) — l'arborescence prise en charge, qui possède l'ouverture et la fermeture sans composant de révélation séparé.
- [DragDropTree](./drag-drop-tree.md) — l'autre surface d'arborescence héritée de ce groupe.
