---
title: Stepper Pas à pas
icon: footprints
component:
  layer: layer2
  group: navigation
  order: 100
  rust: Stepper
  rust_parts: [Steps]
---

# Stepper Pas à pas

`Stepper` est la barre d'étapes réservée à Rust : `total` cercles numérotés joints par des lignes de liaison, l'état de chaque étape étant déduit de `current` — les étapes précédentes se lisent comme faites, celle à `current` comme active, les autres comme encore à venir. C'est un compte, pas une liste : la barre ne rend ni libellés, ni descriptions, ni boutons propres.

Cette page documente une **surface de migration héritée**. `Stepper` s'est installé dans la crate Rust avant l'existence des pages de composants, et `packages/vue/src` ne fournit aucun `HkStepper` — le composant Vue le plus proche est `HkStepFlow`, qui possède tout l'assistant (une liste d'étapes plus l'échange animé du corps) plutôt qu'une barre nue. Considérez la forme de `Stepper` comme figée ; une nouvelle surface qui n'a besoin que d'un indicateur de progression devrait dessiner sa propre rangée numérotée, ou utiliser le flux d'étapes Vue quand elle a besoin de l'assistant.

- Son frère déprécié `Steps` est documenté ici aussi : c'est un alias fin qui transmet `current`, la longueur de sa liste `steps` et la direction à `Stepper`, et écarte tout le reste ; il est documenté dans « Steps, l'alias déprécié » ci-dessous.
- `Stepper` est une lecture de progression ; le contenu de chaque étape est le balisage propre à l'hôte, habituellement une `Section` ou une carte à côté de la barre.
- Un ratio avec une piste remplie est `ProgressBar` ; l'état d'une seule étape qui n'est pas une position dans une séquence appartient à une `Badge`.

## Importation

```rust
use hikari_components::*;          // Stepper, StepperDirection
use hikari_components::prelude::*; // StepperProps, rsx!, VNode
```

`Stepper` est une fonction ordinaire, `Stepper(StepperProps { … })`. Dans `rsx!`, chaque prop peut être omise : `current` vaut `0` par défaut, `total` `5`, `direction` `StepperDirection::Horizontal` et `class` `""`. `StepperProps` est dans le prelude ; `StepperDirection` ne l'est pas, donc un hôte qui nomme l'énumération la prend dans `hikari_components` — bien qu'une valeur d'énumération écrite dans `rsx!` n'ait besoin d'aucune importation. La même séparation vaut pour l'alias : `StepsProps` est dans le prelude, `StepData` / `StepStatus` / `StepsDirection` ne le sont pas.

## Barre horizontale

La direction par défaut dispose les étapes en rangée flex ; chaque étape porte un `div.hk-step-number` contenant son index en base 1, et un connecteur est dessiné après chaque étape sauf la dernière. Avec `current: 0` et le `total` par défaut, le premier cercle est actif et les quatre autres en attente.

```hikari rust
rsx! {
    Stepper { current: 0, total: 5 }
}
```

## Étape courante et noms d'états

`current` est un index à base zéro dans `total` étapes. Les noms de classes du composant se lisent à rebours de l'écran : une étape avant `current` reçoit `hk-step-pending`, l'étape à `current` reçoit `hk-step-active`, et une étape après elle reçoit `hk-step-finished`. Le cercle actif est celui qui est mis en avant dans les deux formes (le paquet du constructeur `stepper.scss`, un cercle primaire bordé, et le registre de style compilé `stepper.rs`, un cercle primaire rempli) ; les deux autres tons sont plus discrets, donc le nom de la classe est la seule chose qui dise de quel côté de l'étape courante se trouve un cercle.

Un index égal ou supérieur à `total` ne correspond à aucune étape, donc une barre avec `current: 9` sur cinq ressemble à une barre avec `current: 5` — rien n'est actif et chaque cercle est dans l'état d'après ; bornez la valeur avant de la passer.

```hikari rust
rsx! {
    div { style: "display:grid;gap:8px;max-width:480px",
        Stepper { current: 2, total: 5 }
        Stepper { current: 4, total: 5 }
    }
}
```

## Barre verticale et classes de l'hôte

`direction: StepperDirection::Vertical` fait passer la barre en colonne, donne à chaque étape une rangée pleine largeur et dessine le connecteur comme une règle positionnelle descendant du cercle précédent au lieu d'une ligne entre eux. `class` est ajoutée après les classes propres au composant, pour qu'un hôte puisse recibler une instance sans forker la feuille ; il n'y a pas de prop `style`.

```hikari rust
rsx! {
    div { style: "display:flex;gap:24px;align-items:flex-start",
        Stepper { current: 1, total: 4 }
        Stepper {
            current: 1,
            total: 4,
            direction: StepperDirection::Vertical,
            class: "host-stepper".to_string(),
        }
    }
}
```

## Steps, l'alias déprécié

`Steps` était autrefois une seconde implémentation indépendante de barre d'étapes, avec ses propres données par étape (`StepData`), sa propre énumération de direction (`StepsDirection`) et son propre `StepStatus`. C'est désormais un alias fin : il construit un `Stepper` et transmet `current`, `total: steps.len()`, la direction et `class`, et **ignore tout ce que la barre fondée sur un compte ne peut pas exprimer** — le `title`, la `description`, l'`icon` et le `status` de chaque entrée, plus le `style` et l'`on_change` propres à `StepsProps`. Une barre dessinée avec `Steps` est donc le même dessin qu'un `Stepper` à la longueur de cette liste ; les libellés qu'une page veut appartiennent à côté de la barre.

L'alias comme ses deux types portent des notes `#[deprecated]`. La macro `#[component]` ne réémet que la signature de fonction, si bien que la note sur `Steps` lui-même n'atteint jamais rustc — l'avertissement qu'un consommateur voit vient des types dépréciés `StepsProps` / `StepData` / `StepsDirection`, que chaque appel doit construire. La condition de retrait écrite dans la source est que les quatre éléments s'en aillent dès que plus rien ne les référence.

```hikari rust
rsx! {
    div { style: "display:grid;gap:8px;max-width:480px",
        Stepper { current: 1, total: 3 }
        Steps {
            current: 1,
            steps: vec![
                StepData {
                    title: "Draft".to_string(),
                    description: None,
                    icon: None,
                    status: StepStatus::default(),
                    class: String::new(),
                },
                StepData {
                    title: "Review".to_string(),
                    description: None,
                    icon: None,
                    status: StepStatus::default(),
                    class: String::new(),
                },
                StepData {
                    title: "Publish".to_string(),
                    description: None,
                    icon: None,
                    status: StepStatus::default(),
                    class: String::new(),
                },
            ],
        }
    }
}
```

<!-- api:start -->
## API

### Rust

**Propriétés** — `Stepper`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `current` | `usize` | `0` | — |
| `total` | `usize` | `5` | — |
| `direction` | `StepperDirection` | `StepperDirection::Horizontal` | — |
| `class` | `String` | `""` | — |


**Propriétés** — `Steps`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `current` | `usize` | `0` | — |
| `direction` | `StepsDirection` | `StepsDirection::Horizontal` | — |
| `steps` | `Vec<StepData>` | `[]` | — |
| `class` | `String` | `""` | — |
| `style` | `String` | `""` | — |
| `on_change` | `Option<Callback<usize, ()>>` | `None` | — |

<!-- api:end -->

## Accessibilité

- La barre est une suite de `div` ordinaires : pas de liste, pas de rôle de groupe, pas de noms. Un lecteur d'écran lit les numéros d'étapes comme du texte libre (« 1 », « 2 », …) sans indication de laquelle est courante, donc la position doit être énoncée dans le texte propre à l'hôte — une ligne à côté de la barre comme « Step 2 of 5: Review » est la correction portable.
- Rien dans la barre n'est focalisable et rien n'est cliquable, donc elle n'ajoute aucune étape à l'ordre de tabulation et ne donne aucun chemin clavier vers une étape. Le déplacement entre les étapes relève du contenu de l'hôte et de ses préoccupations.
- L'état n'est porté que par les noms de classes `hk-step-*` et par le ton du cercle ; il n'y a ni icône ni libellé caché visuellement qui distingue le fait du à venir, donc la couleur est le seul canal — gardez la prose qui accompagne explicite plutôt que de compter sur la teinte.
- `Steps` rend exactement la barre que rend `Stepper`, donc il hérite de chacun des points ci-dessus ; le `title` / `status` par étape qu'il accepte n'est jamais montré, et ne peut donc pas non plus porter le sens.

## Composants associés

- `HkStepFlow` — l'assistant Vue : la liste d'étapes plus le corps qui change entre les étapes.
- `ProgressBar` — la lecture de ratio quand une seule piste remplie dit plus qu'une rangée numérotée.
- `Section` — le bloc qui contient habituellement le contenu d'une étape à côté de la barre.
- [Layout](./layout.md) — le cadre de page hérité, quand une barre d'étapes coiffe une page de formulaire.
