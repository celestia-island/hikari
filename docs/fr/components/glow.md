---
title: Lueur
icon: sun-dim
component:
  layer: layer2
  group: motion
  order: 200
  rust: Glow
---

# Glow Lueur

`Glow` est l'enveloppe de projecteur de la crate Rust : un `div.hk-glow-wrapper` qui peint un projecteur radial derrière et autour de ses enfants, suit le pointeur à l'intérieur de lui-même et augmente son intensité au survol, à la pression et au focus. Dans le navigateur, il est piloté par une machine à états d'interaction par cible ; hors d'un navigateur, il rend l'enveloppe et rien d'autre.

Cette page documente un **composant natif de la crate Rust (l'original d'avant le miroir)**. `Glow` est né dans la crate Rust avant l'existence des pages de composants, et il se compose encore aujourd'hui à l'intérieur de composants vivants : le `Menu` vivant enveloppe dans lui les titres de ses éléments et de ses sous-menus, et la `Sidebar` vivante peint avec lui les en-têtes de ses sections et de ses éléments. Le système de design n'a pas de jumeau Vue pour lui — `packages/vue/src` ne fournit aucun `HkGlow`, donc rien dans le barillet Vue n'en exporte un, et le miroir de feuille de style partagé que décrivent les autres pages de cette étagère n'a ici aucun équivalent. Il est documenté pour que ces appelants et un hôte Rust qui enveloppe déjà des boutons et des champs dedans continuent de fonctionner ; considérez sa forme comme figée, et que les nouvelles surfaces ne la prennent pas pour le patron maison des nouvelles mises en avant.

- Pour les nouveaux travaux, exprimez la mise en avant avec les composants qui possèdent directement l'état et la couleur : une variante de `Button`, une `Badge`, une bordure de `Card`. Une lueur qui suit le pointeur est une décoration **par-dessus** un contrôle qui doit déjà être lisible sans elle.
- L'enveloppe n'est pas un bouton : elle en enveloppe un. La sémantique clavier et pointeur reste entièrement à l'enfant, et le retour visuel que ce composant ajoute au survol n'a pas d'équivalent clavier propre au-delà de l'état de focus décrit plus bas.
- Une lueur qui tourne d'elle-même (une marque « en direct » ou « attention ») est ce à quoi sert `preset` ; une mise en avant statique qui n'anime jamais n'a pas du tout besoin de ce composant.

## Importation

```rust
use hikari_components::*;          // Glow, GlowBlur, GlowColor, GlowIntensity, GlowPreset
use hikari_components::prelude::*; // GlowProps, rsx!, VNode
```

`Glow` est une fonction ordinaire, `Glow(GlowProps { … })` ; dans `rsx!`, chaque prop peut être omise — `blur` vaut `GlowBlur::Medium` par défaut, `color` `GlowColor::Ghost`, `intensity` `GlowIntensity::Soft`, `preset` `GlowPreset::None`, `transition_duration` `"100"` et `class` `""`. `GlowProps` est dans le prelude ; les quatre énumérations n'y sont pas, mais une valeur d'énumération écrite dans `rsx!` n'a besoin d'aucune importation.

La crate réexporte aussi ce composant sous trois alias pour le code plus ancien : `Acrylic` (le composant), `AcrylicBlur` (`GlowBlur`) et `AcrylicMode` (`GlowColor`). Ce sont les mêmes éléments, si bien qu'une page peut voir l'une ou l'autre graphie.

## Flou, couleur et intensité

Trois axes de classes et une couleur en ligne :

- `blur` — `None` / `Light` / `Medium` / `Heavy`, écrits comme `hk-glow-blur-none` … `hk-glow-blur-heavy`. Aucune règle de `glow.scss` ne vise ces quatre classes : elles ne peignent rien aujourd'hui ; l'étalement vient des classes d'intensité.
- `intensity` — `Dim` / `Soft` / `Bright`, écrits comme `hk-glow-dim` / `-soft` / `-bright` ; ils règlent l'opacité de base et l'étalement du projecteur (`0.15` / `0.30` / `0.50` avec des étalements de `2.4` / `1.6` / `1.3`).
- `color` — l'encre du projecteur, résolue en propriété personnalisée, sous forme de références de variables CSS (`--hi-glow-button-primary`, … ; `Ghost` retombe sur `--hi-ghost-glow`). La valeur est consommée par la feuille comme `--hi-glow-color` et n'existe **que** dans la version navigateur.

`block` fait passer l'enveloppe de la forme inline-flex à `hk-glow-wrapper-block` (une colonne pleine largeur, pour les cartes et les panneaux), `class` est ajoutée brute après les classes de palette, et `transition_duration` est une chaîne rendue telle quelle.

```hikari rust
rsx! {
    div { style: "display:flex;gap:16px;align-items:center",
        Glow {
            blur: GlowBlur::Medium,
            intensity: GlowIntensity::Soft,
            children: rsx! { button { "Save" } },
        }
        Glow {
            blur: GlowBlur::Heavy,
            color: GlowColor::Primary,
            intensity: GlowIntensity::Bright,
            children: rsx! { button { "Publish" } },
        }
        Glow {
            blur: GlowBlur::None,
            color: GlowColor::Danger,
            intensity: GlowIntensity::Dim,
            children: rsx! { button { "Delete" } },
        }
    }
}
```

Ces trois captures ne diffèrent que par leurs listes de classes ; le projecteur lui-même est invisible dans les trois. L'enveloppe peint sa lueur par un pseudo-élément `::before` dont l'opacité vaut `calc(var(--glow-base-opacity, 1) * var(--glow-intensity-scale))`, et **aucune règle de la feuille ne donne à `--glow-intensity-scale` de valeur par défaut non nulle** — l'enveloppe déclare `0`, et seul le code d'interaction (ou une classe de preset avec ses propres images clés) le relève. Les classes de couleur, de flou et d'intensité sont bien dans l'image fixe, mais rien n'est éclairé tant que quelque chose n'anime pas : rendues dans un Chrome sans interface et sans interaction, les trois enveloppes ci-dessus montrent chacune un simple bouton (`Save`, `Publish`, `Delete`) et aucun projecteur.

## La moitié réservée au navigateur : suivi du pointeur et presets

L'enveloppe se rend différemment selon la cible de compilation. Dans le navigateur (`wasm32`), elle écrit un style en ligne initial — `--glow-x: 50%`, `--glow-y: 50%`, la couleur, `--glow-intensity-scale: 0`, `--glow-spread-scale: 1.0` — et attache cinq gestionnaires de souris qui déplacent le projecteur vers la position du pointeur et pilotent l'intensité : `0.5` à l'entrée, `1.0` à la pression, `0` à la sortie, et une restauration à partir de l'état d'interaction au relâchement. Sur toute autre cible (rendu serveur, coquille native, capture des docs), elle rend le simple `div.hk-glow-wrapper`, sans style en ligne ni gestionnaire.

`active_intensity` est déclaré sur la structure de props mais **jamais lu par le composant** — les cibles par état de la machine à états sont câblées en dur dans la version navigateur. Un hôte qui a besoin d'une autre intensité active n'a aujourd'hui aucun prop pour cela.

`preset` ajoute une animation continue sous forme de classe sur l'enveloppe :

- `Pulse` — un battement de 2 s entre une intensité de `0.5` et `1.0` ;
- `Breathe` — une lente variation de 4 s entre `0.3` et `1.0` ;
- `Shimmer` — une tache lumineuse de 3 s qui parcourt l'élément.

Les trois **se mettent en pause pendant que le pointeur est sur l'élément** (`:has(:hover)` / `:has(:active)` sur l'enveloppe), si bien que le preset n'entre jamais en concurrence avec l'intensité pilotée par le pointeur. `GlowPreset::None` est la valeur par défaut et n'écrit aucune classe.

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;max-width:360px",
        Glow {
            preset: GlowPreset::Pulse,
            color: GlowColor::Success,
            children: rsx! { button { "Sync now" } },
        }
        Glow {
            preset: GlowPreset::Shimmer,
            blur: GlowBlur::Light,
            children: rsx! { span { "Rendering…" } },
        }
    }
}
```

La classe de preset est dans la liste de classes (`pulse` / `shimmer`, écrites brutes par le composant) et les images clés sont dans la feuille, si bien que l'image fixe est l'animation figée sur sa première image — l'image clé `0%`, où `pulse` est à demi-intensité et `breathe` à moins d'un tiers. C'est l'image honnête d'une capture : les classes et les images clés y sont toutes, et le balayage entre les images clés n'y est pas.

## Pourquoi ça reste natif de la crate Rust, et quoi faire à la place

Ce que signifie rester natif de la crate Rust, en une liste :

- **Le visuel est réparti sur un chemin de code réservé à wasm.** La couleur du projecteur (un `--hi-glow-color` en ligne), sa position de pointeur et son intensité sont toutes écrites par la compilation `wasm32`. Toute autre cible rend la liste de classes de l'enveloppe et rien d'autre, si bien qu'une page rendue côté serveur, une intégration native ou une capture des docs obtient la coquille de l'effet plutôt que l'effet. Tout remplacement doit garder la mise en avant en CSS.
- **L'état est celui de l'enfant, pas de l'enveloppe.** L'intensité est pilotée par les événements de souris sur l'enveloppe. La feuille contournait l'enfant à dessein : dans une enveloppe de lueur, elle retirait le `translateY` de survol du bouton et son ombre portée `focus-visible` / `active` — mais ces règles visaient `.hk-button`, un préfixe que le bouton n'émet plus (`hk-btn` est celui qui vit), elles ne correspondaient donc à rien et ont été supprimées. Une mise en avant implémentée en neutralisant le retour propre de l'enfant appartient plutôt aux variantes de l'enfant.
- **`transition_duration` n'a aucun équivalent CSS.** Il est porté par la structure de props mais consommé par rien dans la feuille, dont les transitions sont fixées à `100ms` ; un hôte qui passe une valeur plus longue obtient quand même `100ms`.
- **Pour une mise en avant permanente**, utilisez la variante de `Button` ou la surface de la carte elle-même. **Pour une marque en direct** (une synchronisation en cours, une socket connectée), utilisez le point pulsant propre à un composant de statut plutôt qu'une lueur autour d'un contrôle, pour que l'état soit aussi dans le DOM pour les technologies d'assistance.

<!-- api:start -->
## API

### Rust

**Propriétés** — `Glow`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `children` | `Element` | `(empty)` | — |
| `blur` | `GlowBlur` | `GlowBlur::Medium` | — |
| `color` | `GlowColor` | `GlowColor::Ghost` | — |
| `intensity` | `GlowIntensity` | `GlowIntensity::Soft` | — |
| `active_intensity` | `Option<GlowIntensity>` | `None` | — |
| `preset` | `GlowPreset` | `GlowPreset::None` | — |
| `class` | `String` | `""` | — |
| `block` | `bool` | `false` | — |
| `transition_duration` | `String` | `"100".to_string()` | — |

<!-- api:end -->

## Accessibilité

- La lueur est **une décoration et rien d'autre** : un `::before` avec `pointer-events: none`, sans texte, sans rôle, sans attribut d'état, sans `aria-*`. Rien n'est annoncé, et rien n'en dépend — un lecteur qui ne voit pas le projecteur ne perd aucune information.
- Le focus est géré par l'**enfant**, pas par l'enveloppe : la feuille n'a jamais supprimé l'ombre portée `focus-visible` du bouton enfant -- la règle visait le préfixe retiré `.hk-button` et ne correspondait à rien --, si bien que le bouton garde son propre anneau de focus. Vérifiez la visibilité du focus sur tout contrôle que vous enveloppez ; un contour `focus-visible` que l'`overflow: visible` de la lueur recouvre par accident est une vraie régression.
- Le survol et la pression augmentent l'intensité, et ni l'un ni l'autre n'a d'équivalent clavier — l'interaction est réservée au pointeur par construction. Ne faites jamais de « survoler la lueur » le seul moyen de révéler une information.
- Les presets animent en continu et ne se mettent en pause qu'au survol / à la pression : **il n'y a pas de règle `prefers-reduced-motion` dans la feuille pour les presets**. Un hôte qui livre `Pulse` / `Breathe` / `Shimmer` dans un environnement de mouvement réduit doit supprimer la classe lui-même.
- Les trois presets sont des animations permanentes sur une enveloppe autour d'un contrôle ; un utilisateur de lecteur d'écran n'est pas affecté, mais un lecteur sensible au mouvement vestibulaire l'est, et c'est pourquoi le renoncement ci-dessus compte.

## Composants associés

- [Crossfade](./crossfade.md) — l'échange d'opacité miré en Rust, si un fondu à la lueur porte en fait sur l'échange de contenu.
- [PaneHolder](./pane-holder.md) — l'animation de révélation mirée sur un conteneur dont l'instance persiste.
- [ListTransition](./list-transition.md) — la chorégraphie de liste mirée, pour des lignes plutôt que pour un contrôle mis en avant.
