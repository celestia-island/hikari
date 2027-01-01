---
title: Repli
icon: fold-vertical
component:
  layer: layer2
  group: trees
  order: 40
  vue: HkCollapse
  rust: Collapse
---

# Collapse

`HkCollapse` en Vue et `Collapse` en Rust sont un seul composant à deux moitiés : un révélateur qui replie un bloc de contenu d'hôte derrière un en-tête cliquable. Un appel rend `div.hk-collapse` → un `div.hk-collapse-header` (un chevron de texte plus le contenu) → un `div.hk-collapse-content` dont le `max-height` et l'`opacity` s'animent entre `0` / `1000px` et `0` / `1`. Les deux moitiés prennent la même surface à cinq champs (`expanded`, `duration`, `animated`, `class`, `onExpand` / `on_expand`) autour du même contenu enfant, et les deux font avec elle les mêmes deux choses surprenantes — les enfants sont rendus deux fois, et le drapeau d'ouverture est privé. C'est un miroir de parité héritée : il existe pour qu'une page Rust et une page Vue puissent dessiner le même repli, pas pour que les nouvelles surfaces le choisissent.

- Un révélateur que les nouvelles surfaces devraient prendre est [HkExpansionPanel](./expansion-panel.md) : un vrai en-tête de bouton avec `aria-expanded`, un état ouvert contrôlé ou amorcé, et une animation `grid-template-rows` qui ne rogne jamais.
- Replier une charge utile JSON est [HkJsonTree](./json-tree.md), qui possède son propre dépliage / repli par ligne au lieu de vous remettre un bloc replié.
- Une arborescence dont les lignes s'ouvrent individuellement est [TreeNode](./tree-node.md) — le révélateur au niveau de la ligne de la même époque, avec sa propre flèche.

## Importation

```tsx
import { HkCollapse } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Collapse, CollapseComponent
use hikari_components::prelude::*; // CollapseProps, rsx!, VNode, EventHandler
```

## L'en-tête, le chevron et le drapeau d'ouverture

L'en-tête est un `div` dont le style en ligne le fait paraître cliquable (`cursor: pointer`, une rangée flex, un écart de 8 px) et dont la pression bascule le signal d'ouverture interne, puis rapporte la **nouvelle** valeur par `onExpand` / `on_expand`. Le chevron est le texte littéral `"›"` dans `span.hk-collapse-arrow`, tourné de `0deg` quand c'est fermé et de `90deg` quand c'est ouvert, la rotation prenant sa durée de `duration`.

Le drapeau d'ouverture est privé dans les deux moitiés : `expanded` l'**amorce** une fois (`use_signal(|| props.expanded)` en Rust, `ref(props.expanded)` en Vue) et rien ne relit le prop ensuite. Un hôte peut donc poser l'état initial mais ne peut pas fermer un groupe de l'extérieur, ne peut pas apprendre ce que l'utilisateur a fait autrement que par la fonction de rappel, et ne peut pas garder plusieurs groupes en phase. Un parent qui veut un accordéon possède l'état et n'utilise pas ce composant.

`animated: false` retire les chaînes de transition mais **pas** la différence ouvert / fermé : la hauteur et l'opacité changent encore, elles changent simplement instantanément.

```hikari tsx
import { HkCollapse } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px", maxWidth: "420px" };

export default () => (
  <div style={column}>
    <HkCollapse expanded>Deployment settings</HkCollapse>
    <HkCollapse>Worker pool</HkCollapse>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;max-width:420px",
        Collapse { expanded: true, "Deployment settings" }
        Collapse { "Worker pool" }
    }
}
```

Les deux groupes sont encore des images fixes : `expanded: true` amorce l'état ouvert, et aucune pression ne s'exécute dans une capture.

## Les enfants, deux fois

`children` — le slot par défaut en Vue — est rendu dans le slot d'en-tête (`span.hk-collapse-header-content`) **et** dans le corps (`div.hk-collapse-inner`). Avec un seul enfant textuel, cela se lit de façon acceptable par accident : les mêmes mots apparaissent comme titre d'en-tête et de nouveau comme corps. Avec du contenu structuré, le bloc est dupliqué — deux copies de chaque contrôle, deux de chaque titre, deux jeux d'identifiants — et l'en-tête grandit et rétrécit avec le corps, si bien qu'un groupe fermé annonce le texte de son propre corps comme son titre.

Il n'y a aucun prop d'en-tête séparé sur l'une ou l'autre moitié, donc un hôte ne peut pas passer « un titre ici, un corps là ». Le miroir garde la forme délibérément : la changer ferait de `HkCollapse` un composant différent de `Collapse`, et la parité est le point de cette surface.

```hikari tsx
import { HkCollapse } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px", maxWidth: "420px" };
const rows: CSSProperties = { display: "grid", gap: "4px" };

export default () => (
  <div style={column}>
    <HkCollapse class="host-collapse" expanded>
      <div style={rows}>
        <span>Replicas</span>
        <span>3</span>
      </div>
    </HkCollapse>
  </div>
);
```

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

La carte montre clairement la duplication : le bloc de deux lignes apparaît une fois comme en-tête et une fois comme corps.

## Minutage, le plafond et les deux feuilles

`max-height` est le canal d'animation et il est codé en dur à `1000px` à l'ouverture, dans les deux moitiés. Un contenu plus haut que cela est rogné, et un contenu bien plus court passe la plupart de la transition invisible, parce que la hauteur s'anime sur la totalité des `1000px` tandis que la rampe d'opacité fait le travail visible. `duration` déplace ensemble la transition de hauteur, la transition d'opacité et la rotation du chevron ; il n'y a aucun prop d'assouplissement, les deux moitiés codent `ease-in-out` en dur.
Depuis le 2027-01-01 (W289/W299), le miroir rend le divulgateur comme un `<details>/<summary>` natif : la page statique construite se replie et se déplie sans aucun runtime (clavier inclus), et le contenu se cache nativement avec le details fermé. Dans les hôtes d'exécution, le gestionnaire de clic du summary signale `on_expand` avec le nouvel état ouvert.

Les deux moitiés compilent la même feuille : le `styles()` de Rust consomme le miroir vendu de `HkCollapse.scss` — précisément la feuille que la moitié Vue importe — si bien que la marge intérieure d'en-tête, la taille du chevron et tous les autres nombres sont identiques par construction. Une feuille statique historique, `styles/components/collapse.scss`, peignait autrefois une troisième copie aux nombres différents (marge de `8px 12px`, voile au survol et à l'état actif, chevron de 16 px) ; elle est retirée avec ce câblage. Aucune des deux feuilles n'a de règle pour la classe repliée — l'aspect fermé vient entièrement de la règle de base partagée `.hk-collapse-content { opacity: 0 }` plus le `max-height: 0` en ligne, donc les deux classes d'état ne sont pas symétriques et seule celle d'ouverture change quelque chose.

`class` atterrit sur la racine extérieure `hk-collapse` : Vue l'ajoute quand elle n'est pas vide, Rust la formate avec une espace littérale même vide, donc un habillage d'hôte doit encore entrer par un sélecteur descendant des deux côtés.

```hikari tsx
import { HkCollapse } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px", maxWidth: "420px" };

export default () => (
  <div style={column}>
    <HkCollapse expanded>Default fold</HkCollapse>
    <HkCollapse expanded duration={600}>Slow fold</HkCollapse>
    <HkCollapse expanded animated={false}>No transition</HkCollapse>
    <HkCollapse expanded duration={0}>Instant fold</HkCollapse>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;max-width:420px",
        Collapse { expanded: true, "Default fold" }
        Collapse { expanded: true, duration: 600, "Slow fold" }
        Collapse { expanded: true, animated: false, "No transition" }
        Collapse { expanded: true, duration: 0, "Instant fold" }
    }
}
```

`animated: false` et `duration: 0` se ressemblent dans une image fixe et se comportent différemment dans un navigateur : le premier retire la transition entièrement, le second anime à travers une transition de longueur nulle.

## Un miroir, pas le nouveau révélateur

La bibliothèque Vue a eu un `HCollapse` autrefois et l'a retiré : sa feuille et son animation de `max-height` n'ont jamais atteint la barre, et le barillet porte encore le commentaire tombstone qui le dit — avec la décision que l'ancienne graphie ne reviendra pas. `HkCollapse` n'est donc pas une renaissance de ce composant : c'est le `Collapse` de Rust miré champ pour champ, une surface de parité héritée **sans aucun alias `HCollapse`**. Une page qui veut un révélateur devrait ouvrir [HkExpansionPanel](./expansion-panel.md) : un en-tête `<button>` avec `aria-expanded`, un corps qui s'anime sur une piste de grille au lieu d'un `max-height` deviné, un slot d'action de queue et une ligne de sous-titre.

L'exemple met les deux côte à côte. Tous deux sont des groupes repliés ; seul le second est annoncé, opérable au clavier et sûr avec du contenu haut.

```hikari tsx
import { HkCollapse, HkExpansionPanel } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px", maxWidth: "420px" };

export default () => (
  <div style={column}>
    <HkCollapse expanded>Worker pool</HkCollapse>
    <HkExpansionPanel title="Worker pool" subtitle="Four workers, two spare" defaultOpen>
      <p style="margin:0">Scaling is capped at six workers per queue.</p>
    </HkExpansionPanel>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;max-width:420px",
        Collapse { expanded: true, "Worker pool" }
        ExpansionPanel {
            open: true,
            title: "Worker pool".to_string(),
            subtitle: Some("Four workers, two spare".to_string()),
            p { style: "margin:0", "Scaling is capped at six workers per queue." }
        }
    }
}
```

## Accessibilité

- **L'en-tête est un `div`** dans les deux moitiés, pas un `<button>` et pas un `<summary>` : non focalisable, sans rôle, et pas opérable au clavier du tout. Une pression de pointeur est le seul moyen de replier un groupe.
- Rien n'annonce l'état ouvert : ni `aria-expanded`, ni `aria-controls`. Le chevron est un `›` textuel dans un span ordinaire sans libellé, donc un lecteur d'écran ne peut pas dire quels groupes sont ouverts et lit le glyphe comme une ponctuation parasite.
- Le contenu du groupe fermé quitte l'arbre d'accessibilité en bloc avec le `<details>` natif (l'ancien max-height: 0 et opacity: 0 ne le cachait que visuellement — c'était vraiment un défaut) ; la visibilité ne dépend plus de l'opacité, et le problème de l'"annoncé mais invisible" a disparu.
- Parce que les enfants se rendent aussi dans l'en-tête, un groupe fermé annonce le texte de son corps comme libellé d'en-tête.
- `duration: 0` et `animated: false` ne changent rien à cela : le chemin clavier manquant n'est pas une question de minutage.

<!-- api:start -->
## API

### Vue

**Propriétés**

| Nom | Type | Défaut | Obligatoire |
| --- | --- | --- | --- |
| `expanded` | `Boolean` | `false` | — |
| `duration` | `Number` | `200` | — |
| `animated` | `Boolean` | `true` | — |
| `class` | `String` | `""` | — |
| `onExpand` | `Function as PropType<(expanded: boolean) => void>` | `undefined` | — |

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

## Composants associés

- [HkExpansionPanel](./expansion-panel.md) — le révélateur que les nouvelles surfaces devraient utiliser.
- [HkJsonTree](./json-tree.md) — la visionneuse de repli prise en charge, avec une vraie racine `role="tree"`.
- [TreeNode](./tree-node.md) — le révélateur de ligne hérité avec sa propre flèche.
- [HkTree](./tree.md) — l'arborescence prise en charge, qui possède l'ouverture et la fermeture sans composant de révélation séparé.
- [HkSectionCard](./section-card.md) — une section titrée qui ne se replie pas.
