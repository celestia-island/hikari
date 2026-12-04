---
title: RollingNumber Nombre roulant
icon: binary
component:
  layer: layer1
  group: data-display
  order: 130
  vue: HkRollingNumber
  rust: RollingNumber
---

# RollingNumber Nombre roulant

`HkRollingNumber` rend une valeur comme une cellule par caractère, et quand un chiffre change, l'ancien glisse vers le haut hors de vue tandis que le nouveau glisse dedans — une pure image clé CSS, sans compteurs, sans dépendances. C'est la lecture des chiffres qui bougent pendant que l'utilisateur les regarde : un compte de jetons vivant, un minuteur, un solde de crédit. Tout ce qui n'est pas un chiffre ASCII changé reste un caractère ordinaire en place, si bien que `1,234.56` garde ses séparateurs et que seuls les chiffres qui ont réellement bougé roulent.

- La valeur est découpée en caractères, pas en chiffres : un changement de longueur reconstruit la liste de cellules et rien ne s'anime, et une `,`, un `.` ou un `-` changé s'échange en place. Seul `/^[0-9]$/` roule.
- Un chiffre qui ne change jamais est du texte ordinaire ; un chiffre qui doit s'aligner chiffre par chiffre dans une colonne relève de `tabular-nums` de [HkPrice](./price.md).
- L'animation est une décoration : sous `prefers-reduced-motion`, le roulement est coupé et le nouveau chiffre apparaît au repos, ce qui est le même état final.

## Importation

```tsx
import { HkRollingNumber } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // RollingNumber
use hikari_components::prelude::*; // rsx!, VNode
```

La forme Vue est contrôlée : passez `value` (`number | string`, obligatoire) et re-rendez quand le chiffre change. La forme Rust est la même machine à états caractère par caractère dans une image fixe — elle rend la valeur qu'on lui remet, donc l'exemple ci-dessous montre une lecture statique.

## Caractères et cellules

Chaque caractère est sa propre cellule, si bien que le composant ne devine jamais où sont les chiffres. Un montant garde sa virgule de groupement et son point décimal comme cellules ordinaires ; une horloge garde ses deux-points ; un pourcentage garde son signe. Les chiffres sont les seules cellules qui peuvent rouler.

```hikari tsx
import { HkRollingNumber } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px", fontSize: "28px", fontWeight: "600" };

export default () => (
  <div style={column}>
    <HkRollingNumber value="1,234.56" />
    <HkRollingNumber value="99.9%" />
    <HkRollingNumber value="04:59" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;font-size:28px;font-weight:600",
        RollingNumber { value: "1,234.56".to_string() }
        RollingNumber { value: "99.9%".to_string() }
        RollingNumber { value: "04:59".to_string() }
    }
}
```

## Ce qui roule

Deux règles décident de l'animation, et les deux viennent du découpage en caractères. Si le nombre de caractères a changé — `9` à `10`, `99` à `100` — la liste de cellules est reconstruite et rien ne s'anime, parce qu'aucune position ne peut être dite tenir « le même » chiffre. Si le compte est resté, chaque position dont le caractère a changé devient un emplacement roulant portant l'ancien et le nouveau chiffre, et les positions intactes restent au repos.

Le roulement se valide ensuite : l'image clé est déclarée `forwards`, si bien que le DOM au repos montre déjà le nouveau chiffre là où la cellule validée le placerait, et le rendu suivant émet la cellule de caractère ordinaire. Un secours de 350 ms valide un roulement dont l'`animationend` ne se déclenche jamais — le commutateur global d'animation parque l'image clé à 0 %, et sans lui l'ancien chiffre resterait visible pour toujours.

L'animation ne peut pas atteindre une capture fixe, donc l'exemple Rust ci-dessous rend des lectures validées ; dans un navigateur, les deux mêmes chiffres rouleraient là où ils diffèrent.

```hikari tsx
import { HkRollingNumber } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "32px", alignItems: "baseline", fontSize: "24px" };

export default () => (
  <div style={row}>
    <HkRollingNumber value="128" />
    <HkRollingNumber value="129" />
    <HkRollingNumber value="1,000" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:32px;align-items:baseline;font-size:24px",
        RollingNumber { value: "128".to_string() }
        RollingNumber { value: "129".to_string() }
        RollingNumber { value: "1,000".to_string() }
    }
}
```

## Clés d'instance

Le miroir Rust suit le caractère précédent de chaque cellule hors du rendu, indexé par `instance_key` ; sans clé, chaque instance non clée partage un seul emplacement, si bien que deux nombres roulants rendant des valeurs différentes peuvent brièvement montrer le chiffre précédent de l'autre pendant un roulement. Passez une clé distincte par chiffre quand cela peut arriver. La clé n'existe que dans le miroir : l'état de Vue est par instance de composant et ne demande aucun prop.

```hikari tsx
import { HkRollingNumber } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px", fontSize: "20px" };

export default () => (
  <div style={column}>
    <HkRollingNumber value="8,231" />
    <HkRollingNumber value="16,462" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;font-size:20px",
        RollingNumber {
            value: "8,231".to_string(),
            instance_key: Some("tokens-in".to_string()),
        }
        RollingNumber {
            value: "16,462".to_string(),
            instance_key: Some("tokens-out".to_string()),
        }
    }
}
```

<!-- api:start -->
## API

### Vue

**Propriétés**

| Nom | Type | Défaut | Obligatoire |
| --- | --- | --- | --- |
| `value` | <code>[Number, String] as PropType&lt;number &#124; string&gt;</code> | — | ✓ |

### Rust

**Propriétés** — `RollingNumber`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `value` | `String` | `""` | The rendered text (Vue: `value`, <code>number &#124; string</code>, required there; `""` here because Rust props need a `Default`). |
| `instance_key` | `Option<String>` | `None` | Registry slot for the previous-character tracking (mirror-only; see the header's state note). |
| `class` | `String` | `""` | Host class appended last (Vue attribute fallthrough). |

<!-- api:end -->

## Accessibilité

- La racine est un simple `<span>` avec les chiffres comme texte, si bien que les technologies d'assistance lisent la valeur comme une seule chaîne (`1,234.56`), pas une annonce par caractère. Rien dans le DOM n'est focalisable et le composant n'émet aucun événement.
- Le roulement n'est qu'une décoration : aucun état ne vit dans le DOM que l'animation expose, et la cellule validée porte le même caractère que celui sur lequel le roulement se termine.
- `prefers-reduced-motion: reduce` coupe l'image clé ; le même chemin de validation s'applique, donc le nouveau chiffre est à l'écran dans les deux cas.
- Donnez au chiffre un libellé dans le texte environnant (une légende, un en-tête de tableau) — le composant ne nomme rien lui-même.

## Composants associés

- [HkPrice](./price.md) — l'atome d'affichage d'argent, avec chiffres tabulaires et conversion de référence facultative.
- [HkShareBar](./share-bar.md) — la barre de proportion pour une répartition « X sur Y ».
- [Comment](./comment.md) — le bloc de commentaire filé pour le texte autour d'un chiffre.
- [HkProgressBar](./progress-bar.md) — une proportion bornée dessinée comme barre plutôt qu'en chiffres.
- [HkSpinner](./spinner.md) — l'indicateur indéterminé « ça tourne encore », quand un nombre n'a encore rien à montrer.
