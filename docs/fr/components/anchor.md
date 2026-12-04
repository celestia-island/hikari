---
title: Anchor Ancrage
icon: anchor
component:
  layer: layer2
  group: navigation
  order: 110
  rust: Anchor
---

# Anchor Ancrage

`Anchor` est le rail de navigation dans la page réservé à Rust : une liste d'`AnchorItem` rendus en boutons, suivie des enfants de l'hôte — les sections qu'ils désignent. Une pression marque cet élément comme actif et, sur une cible navigateur, fait défiler la page jusqu'à la section qu'il nomme.

Cette page documente une **surface de migration héritée**. `Anchor` s'est installé dans la crate Rust avant l'existence des pages de composants, et `packages/vue/src` ne fournit aucun `HkAnchor`, donc il n'y a ni jumeau Vue ni miroir de feuille de style partagé. Sa forme est étroite — un rail latéral fixe de boutons en texte nu plus le contenu de l'hôte — et le comportement de défilement fluide n'existe que lorsque la crate est compilée pour `wasm32` : sur toute autre cible, le gestionnaire de pression ne déplace que le marqueur actif. Pour les nouveaux travaux, le balisage de table des matières propre à l'hôte est le remplacement ; une liste de titres dans une carte, avec `scroll-behavior: smooth` sur le conteneur de défilement, couvre le même terrain sans le positionnement fixe ni le défilement conditionné par la cible.

- Le rail est fait pour un document long : chaque `href` est un fragment (`"#section-id"`) et chaque cible doit être un élément portant cet `id` quelque part dans le même document.
- Un menu qui navigue entre des pages plutôt qu'à l'intérieur d'une page est `Menu` ou [Sidebar (ancien)](./sidebar-legacy.md).
- Une barre d'étapes qui montre la position dans une séquence, sans liens, est [Stepper](./stepper.md).

## Importation

```rust
use hikari_components::*;          // Anchor, AnchorItem
use hikari_components::prelude::*; // AnchorProps, rsx!, VNode
```

`Anchor` déclare ses props comme paramètres de fonction plutôt que comme une liste de champs de structure, et `#[component]` construit la structure à partir d'eux : un paramètre sans `#[props(default = …)]` devient un champ `Option<T>` que le constructeur remplit avec `Some`. Ainsi `items` et `children` sont obligatoires sur la structure et un bloc doit les écrire `Some(…)` — `items: Some(vec![…])` et `children: Some(rsx! { … })` — tandis que `items` ne s'écrit nu que dans les autres documents qui appellent la fonction directement. `position`, `offset` et `class` portent des valeurs par défaut et s'écrivent nus. `AnchorItem` est la structure à deux champs de la crate elle-même — `{ href: String, title: String }` — et elle vit dans `hikari_components`, pas dans le prelude.

## Le rail et ses éléments

Chaque élément devient un `<button class="hk-anchor-link">`. Les classes du rail viennent du constructeur d'utilitaires de la palette — une colonne flex, un espace de 0,5 rem, une marge de 0,75 rem — si bien que les règles propres à chaque bouton (marge de 8 px / 12 px, nowrap, une teinte au survol) se posent par-dessus. L'élément actif est celui dont le `href` a été pressé, et il porte `hk-anchor-active`.

`position` vaut `"right"` par défaut et choisit `hk-anchor-right` ; toute autre valeur retombe sur `hk-anchor-left` — la chaîne `"left"` est la seule qui ne soit pas la valeur par défaut. Les deux classes sont en `position: fixed` et centrées verticalement, si bien que le rail est détaché du flux et flotte au-dessus de la page à 20 px de ce bord.

```hikari rust
rsx! {
    div { style: "max-width:420px;text-align:left;display:grid;gap:8px",
        Anchor {
            items: Some(vec![
                AnchorItem { href: "#overview".to_string(), title: "Overview".to_string() },
                AnchorItem { href: "#access".to_string(), title: "Access".to_string() },
                AnchorItem { href: "#billing".to_string(), title: "Billing".to_string() },
            ]),
            children: Some(rsx! {
                h2 { id: "overview", "Overview" }
                p { "What the workspace contains." }
                h2 { id: "access", "Access" }
                p { "Who may open the workspace." }
                h2 { id: "billing", "Billing" }
                p { "What the workspace costs." }
            }),
        }
    }
}
```

## Le slot d'enfants et le décalage

Les enfants sont les sections, et `Anchor` les rend tels quels dans la même enveloppe que le rail — il ne les regarde pas au-delà des `href`. Le rail est fixe, donc il n'occupe aucune largeur dans cette enveloppe : l'hôte garde sa colonne de sections dans le flux pendant que les boutons flottent à côté.

`offset` est un `i32` mesuré en pixels et vaut `20` par défaut. Sur une cible navigateur, une pression calcule `rect.y - offset - scrollY` pour l'élément cible et demande à la couche de plateforme de défiler de cette quantité avec un comportement `smooth`, si bien que le haut de la section s'installe `offset` pixels sous l'origine de la fenêtre. La place réservée pour un en-tête de page collant est exactement ce à quoi sert ce nombre ; la constante elle-même n'est ajoutée à rien d'autre.

```hikari rust
rsx! {
    div { style: "max-width:420px;text-align:left;display:grid;gap:8px",
        Anchor {
            items: Some(vec![
                AnchorItem { href: "#install".to_string(), title: "Install".to_string() },
                AnchorItem { href: "#upgrade".to_string(), title: "Upgrade".to_string() },
            ]),
            offset: 64,
            class: "host-anchor".to_string(),
            children: Some(rsx! {
                h2 { id: "install", "Install" }
                p { "Add the crate to the manifest." }
                h2 { id: "upgrade", "Upgrade" }
                p { "Change the version and rebuild." }
            }),
        }
    }
}
```

## D'où vient le défilement

Seul le gestionnaire de pression est conditionné par la cible. L'aide `use_scrollspy` du composant — le hook qui maintiendrait le marqueur actif à la suite de la position de défilement — est elle aussi déclarée sous `#[cfg(target_arch = "wasm32")]`, si bien qu'une compilation hors navigateur ne la compile ni ne l'exporte. Les aides de défilement exportées derrière la pression (`get_element_rect_by_id`, `get_scroll_y`, `scroll_to_with_options`) sont des fonctions ordinaires du module de plateforme avec un bouchon inerte, donc l'exemple ci-dessus se rend et se compile sur toute cible ; ce qu'une cible hors navigateur perd, c'est seulement le mouvement réel.

Cette séparation vaut la peine d'être connue quand le rail est rendu par une compilation statique : la capture montre tous les éléments, marqueur sur aucun d'entre eux, parce qu'un marqueur démarre vide et qu'une pression seule le remplit.

```hikari rust
rsx! {
    Anchor {
        items: Some(vec![
            AnchorItem { href: "#one".to_string(), title: "One".to_string() },
            AnchorItem { href: "#two".to_string(), title: "Two".to_string() },
        ]),
        children: Some(rsx! {
            h2 { id: "one", "One" }
            p { "The first section." }
            h2 { id: "two", "Two" }
            p { "The second section." }
        }),
    }
}
```

<!-- api:start -->
## API

### Rust

**Propriétés** — `Anchor`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `items` | `Vec<AnchorItem>` | — | — |
| `position` | `String` | `"right".to_string()` | — |
| `offset` | `i32` | `20` | — |
| `class` | `String` | `""` | — |
| `children` | `Element` | — | — |

<!-- api:end -->

## Accessibilité

- Le rail est un `div` de `<button>` sans sémantique de liste et sans nom de groupe : un lecteur d'écran rencontre des boutons isolés, pas « dans cette page ». Enveloppez l'ensemble dans un `nav` avec un `aria-label` dans le balisage de l'hôte quand le rail est un vrai repère.
- `title` est le seul contenu du bouton, donc le nom accessible est le texte de l'élément ; `href` n'est jamais rendu comme lien et n'est jamais décrit, ce qui va bien tant que les titres se lisent comme des titres, et trompe quand ce n'est pas le cas.
- Rien n'expose quel élément est actif. `hk-anchor-active` est une classe avec un simple changement d'arrière-plan — ni `aria-current` ni état pressé — si bien qu'un utilisateur de lecteur d'écran ne peut pas savoir où il est depuis le rail.
- Les boutons sont de vrais boutons : la tabulation les atteint dans l'ordre et Entrée / Espace les activent. Le défilement de page qu'ils déclenchent est un défilement `smooth`, que les règles de mouvement du navigateur peuvent supprimer.
- Le rail est en `position: fixed` et centré verticalement : sur une fenêtre courte, une longue liste `items` peut déborder au-delà des deux bords, parce que la feuille ne fixe ni hauteur maximale ni défilement propre.

## Composants associés

- [Sidebar (ancien)](./sidebar-legacy.md) — l'arbre de navigation Rust, quand les liens mènent à d'autres pages plutôt qu'à d'autres titres.
- [Stepper](./stepper.md) — la barre de séquence, quand la position compte et qu'aucun lien ne compte.
- [Layout](./layout.md) — le cadre hérité qui contient habituellement les sections d'un document.
