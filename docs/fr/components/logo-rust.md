---
title: Logo (Rust)
icon: gem
component:
  layer: layer1
  group: typography
  order: 30
  rust: Logo
---

# Logo (Rust) Logo (Rust)

`Logo` est un composant natif de la crate Rust (l'original d'avant le miroir) : le premier logo de la crate Rust, une simple `<img class="hk-logo">` avec une hauteur fixe, une largeur maximale et `object-fit: contain`. Il prend l'URL d'image comme unique prop obligatoire et place une boîte `contain` autour pour qu'un logotype large et une icône carrée tiennent tous deux dans le même slot. Il garde les pages Rust existantes compilables ; le nouveau code devrait préférer le miroir de la marque Vue, `theme::logo::Logo`, documenté sur [Logo](./logo.md).

- Les deux ne sont **pas** des miroirs l'un de l'autre, malgré le nom partagé. Ce composant possède le nom `Logo` de la racine de la crate et rend une `<img>` ; le logo instrumenté est `theme::logo::Logo`, qui rend une image *ou* une face de substitut dans une ancre ou un div, avec des tailles nommées, un événement de clic et un glyphe de substitut. Le même nom dans deux modules signifie deux composants différents — et, chose inhabituelle pour cette crate, c'est l'*ancien* qui a obtenu le nom court.
- Recourez-y pendant la migration d'une page Rust qui rend déjà cette forme, et passez à `theme::logo::Logo` quand cette page a besoin de la marque d'en-tête ou de splash : des tailles nommées, la face à initiales ou à glyphe, et le lien `href`.
- Un logo dans une face Vue est [HkLogo](./logo.md) — ce composant n'a pas de forme Vue propre.

## Importation

```rust
use hikari_components::*;          // the crate root: `Logo` here is THIS component
use hikari_components::prelude::*; // rsx!, VNode
use hikari_components::basic::image::{Logo as LegacyLogo, LogoProps as LegacyLogoProps};
```

La forme Rust est une fonction ordinaire, `Logo(LogoProps { … })`. Deux choses dans ce bloc d'importation sont porteuses, et les deux ont été établies en compilant les barrières :

- `use hikari_components::*;` amène déjà ce `Logo`. Mais une barrière importe aussi le prelude par glob, et le `LogoProps` du miroir *de thème* arrive par le réexport de thème du prelude, si bien qu'un bloc `Logo { … }` nu signale ` error[E0659]: `` is ambiguous ``. The explicit ``LogoProps as LegacyLogoProps` le tranche.
- La macro rsx compose le nom des props depuis l'orthographe de la balise du composant (`LegacyLogo` → `LegacyLogoProps`) et ne suit pas un alias jusqu'à l'original, donc les exemples aliassent les **deux** noms ensemble et écrivent `LegacyLogo { … }`.

## Hauteur et largeur maximale

`height` est la hauteur de la boîte en pixels (40 par défaut) et `max_width` son plafond (160 par défaut) ; l'image est réglée en `width: auto` avec `object-fit: contain`, si bien qu'un logotype large est plafonné par la largeur et une marque haute par la hauteur. Les deux sont des nombres, pas des longueurs CSS — un hôte qui a besoin d'une boîte de 2 rem demande `32`.

Les deux champs sont écrits dans le style en ligne sans condition, si bien qu'un bloc qui les omet obtient une boîte 40×0 (`max-width: 0`) qui ne peint rien, pas une image à sa taille naturelle. Dans l'exemple ci-dessous, chaque bloc nomme les deux valeurs dont il a besoin.

```hikari rust
use hikari_components::basic::image::{Logo as LegacyLogo, LogoProps as LegacyLogoProps};
rsx! {
    div { style: "display:flex;gap:20px;align-items:center;flex-wrap:wrap",
        LegacyLogo { src: Some("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' rx='8' fill='%237aa2f7'/%3E%3C/svg%3E".to_string()),
            height: 32,
            max_width: 32
        }
        LegacyLogo {
            src: Some("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 120 32'%3E%3Crect width='120' height='32' rx='8' fill='%237aa2f7'/%3E%3C/svg%3E".to_string()),
            height: 40
        }
        LegacyLogo {
            src: Some("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 120 32'%3E%3Crect width='120' height='32' rx='8' fill='%237aa2f7'/%3E%3C/svg%3E".to_string()),
            height: 48,
            max_width: 120
        }
    }
}
```

Les exemples utilisent des images `data:` en ligne, pour que la page n'ait besoin d'aucune ressource externe, ce qui est aussi pourquoi les barrières sont autodescriptives : le même littéral d'URL apparaît dans chaque bloc.

## Texte alternatif et classes de l'hôte

`alt` est écrit sur l'image tel quel. Son `#[props(default = "Logo")]` n'atteint jamais un site d'appel : la macro `#[component]` réécrit les paramètres `String` en champs `Option<String>`, si bien qu'un `alt` omis rend `alt=""` et que la marque n'est annoncée comme rien — une image à alt vide est décorative. Passez un nom explicitement chaque fois que la marque signifie quelque chose. `class` est ajoutée après la classe propre au composant, ce qui est la soupape d'échappement pour une marge ponctuelle ou une accroche d'hôte ; les styles sont en ligne, donc un hôte ne peut pas reteinter la boîte avec une classe à lui.

```hikari rust
use hikari_components::basic::image::{Logo as LegacyLogo, LogoProps as LegacyLogoProps};
rsx! {
    div { style: "display:flex;gap:20px;align-items:center;flex-wrap:wrap",
        LegacyLogo { src: Some("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 120 32'%3E%3Crect width='120' height='32' rx='8' fill='%237aa2f7'/%3E%3C/svg%3E".to_string()),
            alt: "Celestia".to_string(),
            height: 40
        }
        LegacyLogo {
            src: Some("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 120 32'%3E%3Crect width='120' height='32' rx='8' fill='%237aa2f7'/%3E%3C/svg%3E".to_string()),
            alt: "Celestia".to_string(),
            class: "host-logo".to_string(),
            height: 40,
            max_width: 120
        }
    }
}
```

<!-- api:start -->
## API

### Rust

**Propriétés** — `Logo`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `src` | `String` | — | — |
| `alt` | `String` | `"Logo".to_string()` | — |
| `height` | `u32` | `40` | — |
| `max_width` | `u32` | `160` | — |
| `class` | `String` | `""` | — |

<!-- api:end -->

**Écart entre les deux noms `Logo`.** Cette table est le composant de racine de crate, celui auquel le `component.rust: Logo` d'une page se résout. Le miroir de thème a un jeu de champs différent — `src: Option<String>`, `alt`, `size: LogoSize`, `href`, `onclick` — listé sur [Logo](./logo.md).

## Notes

- `height` et `max_width` sont des `u32` en pixels, pas des `Option`, donc il n'y a aucun moyen de dire « taille naturelle » : la plus petite valeur utile est celle qui tient dans la hauteur de ligne du contexte. Passer `0` est légal et effondre la boîte.
- `src` est obligatoire et n'est pas vérifié sur son schéma — contrairement au miroir de thème, qui fait passer son `href` par la liste blanche de la bibliothèque. Une valeur `src` issue d'une charge utile de serveur est à valider par l'hôte.
- La boîte est stylée en ligne (`height`, `max-width`, `width:auto`, `object-fit:contain`), donc une feuille de style d'hôte qui veut un autre mode d'ajustement doit surcharger des styles en ligne plutôt qu'une règle.
- La marque Vue [HkLogo](./logo.md) est la graphie préférée pour les nouvelles surfaces : des tailles nommées plutôt que des pixels, une face de substitut quand l'image manque, un lien `href` avec liste blanche et un événement `click`.
- Le miroir de thème est atteignable comme [`theme::logo::Logo`](./logo.md) ; c'est le composant à choisir quand la marque doit ressembler à celle de la bibliothèque Vue.

## Accessibilité

- La marque est une seule `<img>` dont le nom est `alt`. Le défaut déclaré `"Logo"` ne survit pas à la macro de composant (voir la note sur `alt` ci-dessus), donc un `alt` omis en rend un vide et la marque sort de l'arbre d'accessibilité. Passez le nom du produit chaque fois que le logo est la seule chose qui nomme ce que l'utilisateur regarde.
- Une image dont l'URL échoue à charger montre l'affordance d'image cassée du navigateur à la taille de la boîte ; rien ici ne fournit de face de repli, ce qui est l'une des raisons pour lesquelles le miroir de thème existe.
- L'élément n'est pas focalisable et ne porte aucun rôle au-delà de celui de l'image elle-même, ce qui est correct pour une marque décorative mais signifie qu'un logo cliquable doit être enveloppé par l'hôte dans un vrai lien ou bouton.

## Composants associés

- [Logo](./logo.md) — le miroir de la marque Vue ; le logo préféré pour les nouvelles pages, atteignable comme `theme::logo::Logo`.
- [HkIcon](./icon.md) — un glyphe unique par nom, pour les marques qui ne sont pas la marque de fabrique.
- [HkAvatar](./avatar.md) — le slot d'image qui a, lui, une face de substitut.
