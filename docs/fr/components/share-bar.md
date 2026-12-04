---
title: ShareBar Barre de partage
icon: chart-gantt
component:
  layer: layer1
  group: data-display
  order: 150
  vue: HkShareBar
  rust: ShareBar
---

# ShareBar Barre de partage

`HkShareBar` est une barre de proportion horizontale : un libellé de ligne, une piste avec un remplissage dont la largeur vaut `value / total`, et une légende qui est la valeur brute sauf si vous passez du texte préformaté. C'est la ligne « X sur Y » d'une table d'usage, d'un panneau de quota ou de toute liste de ventilation — la forme qui répond à « quelle part du tout représente cette ligne ».

- Le pourcentage est la seule chose que la barre dessine : `percentOverride` le pose directement (0–100) quand le nombre que détient l'hôte est déjà une part ; sinon c'est `value / total`, un `total` non positif se lisant 0.
- Une quantité bornée dessinée comme barre avec un libellé et un statut est un [HkProgressBar](./progress-bar.md) ; la barre de part est toujours une ligne d'une comparaison.
- Un chiffre seul sans total appartient à [HkRollingNumber](./rolling-number.md) ou [HkPrice](./price.md) ; la barre existe pour être lue par rapport à ses voisines.

## Importation

```tsx
import { HkShareBar } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // ShareBar, ShareBarProps
use hikari_components::prelude::*; // rsx!, VNode
```

La forme Vue n'est pas contrôlée et est sans état : chaque nombre se dérive des props à chaque rendu, si bien qu'une `value` changée re-rend simplement le remplissage. La forme Rust dérive la même géométrie des mêmes props.

## Part d'un total

`value` est le numérateur, `total` le dénominateur, et la largeur du remplissage est le pourcentage borné en gardant la fraction (`1 / 3` remplit `33.333…%`, pas `33%`) — la feuille anime la largeur, donc une valeur arrondie désynchroniserait visiblement le remplissage et la légende. La légende est la `value` brute passée par `toLocaleString()`, d'où le groupement dans `8,231`.

```hikari tsx
import { HkShareBar } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "10px", maxWidth: "420px" };

export default () => (
  <div style={column}>
    <HkShareBar label="glm-5.2" value={8231} total={20000} />
    <HkShareBar label="glm-5.3" value={5210} total={20000} />
    <HkShareBar label="other" value={6559} total={20000} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:10px;max-width:420px",
        ShareBar { label: "glm-5.2".to_string(), value: 8231.0, total: 20000.0 }
        ShareBar { label: "glm-5.3".to_string(), value: 5210.0, total: 20000.0 }
        ShareBar { label: "other".to_string(), value: 6559.0, total: 20000.0 }
    }
}
```

## Légendes et couleur

`caption` est du texte préformaté et l'emporte sur le nombre brut, ce que veut une table d'usage affichant `41%` au lieu de `8,231`. `color` peint le remplissage avec n'importe quelle couleur CSS à la place du primaire de la feuille ; omettez-la pour garder l'encre du thème. Les deux ne sont que de la présentation — l'annonce utilise toujours le libellé et la part à une décimale.

Le miroir Rust rend le nombre de repli de la légende dans la forme groupée en-US, parce que la crate n'a aucune table de locale à consulter ; un hôte Vue sans locale imprime les mêmes chiffres.

```hikari tsx
import { HkShareBar } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "10px", maxWidth: "420px" };

export default () => (
  <div style={column}>
    <HkShareBar label="used" value={8231} total={20000} caption="41%" />
    <HkShareBar label="cached" value={1200} total={20000} caption="1,200" color="#16a34a" />
    <HkShareBar label="free" value={0} total={20000} caption="0%" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:10px;max-width:420px",
        ShareBar {
            label: "used".to_string(),
            value: 8231.0,
            total: 20000.0,
            caption: Some("41%".to_string()),
        }
        ShareBar {
            label: "cached".to_string(),
            value: 1200.0,
            total: 20000.0,
            caption: Some("1,200".to_string()),
            color: Some("#16a34a".to_string()),
        }
        ShareBar { label: "free".to_string(), value: 0.0, total: 20000.0, caption: Some("0%".to_string()) }
    }
}
```

## Supplanter le pourcentage

`percentOverride` saute entièrement la division et est borné à 0–100 : utilisez-le quand l'hôte détient déjà une part (`41.2`) et que le couple brut `value` / `total` n'est pas le nombre que la barre devrait dessiner. Une surcharge négative ou au-dessus de 100 est bornée au lieu de dessiner hors de la piste.

Le miroir Rust étend la barre avec un chemin de copie opt-in (`on_copy`) : passer un gestionnaire transforme la ligne en surface d'activation qui se déclenche avec le texte accessible propre à la barre au clic, à Entrée ou à Espace. La barre de Vue ne possède aucune affordance de copie, donc le prop n'a pas de jumeau Vue.

```hikari tsx
import { HkShareBar } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "10px", maxWidth: "420px" };

export default () => (
  <div style={column}>
    <HkShareBar label="quota" value={1} total={4} percentOverride={80} caption="80%" />
    <HkShareBar label="clamped" value={1} total={4} percentOverride={250} caption="100%" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:10px;max-width:420px",
        ShareBar {
            label: "quota".to_string(),
            value: 1.0,
            total: 4.0,
            percent_override: Some(80.0),
            caption: Some("80%".to_string()),
        }
        ShareBar {
            label: "clamped".to_string(),
            value: 1.0,
            total: 4.0,
            percent_override: Some(250.0),
            caption: Some("100%".to_string()),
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
| `label` | `String` | — | ✓ |
| `value` | `Number` | — | ✓ |
| `total` | `Number` | — | ✓ |
| `caption` | `String` | `undefined` | — |
| `percentOverride` | `Number` | `undefined` | — |
| `color` | `String` | `undefined` | — |

### Rust

**Propriétés** — `ShareBar`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `label` | `String` | `""` | The row label (Vue: required `label`). |
| `value` | `f64` | `0.0` | The numerator (Vue: required `value`). |
| `total` | `f64` | `0.0` | The denominator (Vue: required `total`). |
| `caption` | `Option<String>` | `None` | Pre-formatted value text; defaults to the raw number. |
| `percent_override` | `Option<f64>` | `None` | 0–100 override for the bar width; defaults to `value / total`. |
| `color` | `Option<String>` | `None` | Bar fill colour (any CSS colour); defaults to the sheet's primary. |
| `on_copy` | `Option<EventHandler<String>>` | `None` | Clipboard path (see the file header): fires with the bar's accessible text. |
| `class` | `String` | `""` | Vue attribute fallthrough onto the root `<div>`. |

<!-- api:end -->

## Accessibilité

- La racine est un `role="img"` avec `aria-label="<label>: <share>%"`, à une décimale (`glm-5.2: 41.2%`), si bien que la barre s'annonce comme un seul chiffre plutôt que comme trois spans détachés.
- Le libellé de ligne est du texte ordinaire avec un `title`, donc un libellé tronqué reste lisible au survol ; la légende est du texte atténué en chiffres tabulaires.
- Rien dans le nœud canonique n'est focalisable et aucun événement n'est émis, donc la barre n'ajoute aucune étape à l'ordre de tabulation.
- L'extension `on_copy` de Rust échange le rôle contre `button` et ajoute `tabindex="0"` : la ligne répond alors à Entrée et à Espace, et la charge qu'elle émet est la même chaîne que son `aria-label`, si bien que le contrat de copie ne peut pas dériver de l'annonce. Ne l'utilisez que là où une ligne est censée être activable.
- La couleur est décorative : la part est dans le texte, jamais transmise par le seul remplissage.

## Composants associés

- [HkRollingNumber](./rolling-number.md) — une lecture vivante dont les chiffres roulent quand la valeur change.
- [HkPrice](./price.md) — un montant, mis en forme avec la précision de sa devise.
- [HkProgressBar](./progress-bar.md) — une quantité bornée libellée avec sa propre sémantique de statut.
- [Comment](./comment.md) — le bloc de commentaire pour le texte à côté d'une ligne de ventilation.
