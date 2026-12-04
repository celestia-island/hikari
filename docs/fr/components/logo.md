---
title: Logo Logo
icon: gem
component:
  layer: layer1
  group: typography
  order: 20
  vue: HkLogo
  rust: Logo
---

# Logo Logo

`HkLogo` est la marque de fabrique : un slot carré et arrondi qui montre soit une image (`src`), soit une face de substitution — l'initiale de `alt`, ou une tuile teintée portant le glyphe de couches de la crate quand `alt` est vide. Sa taille est un palier nommé (`xs` … `xl`), jamais un nombre de pixels, pour qu'un en-tête, un écran de démarrage et un pied de page partagent une seule marque à trois échelles sans trois ressources d'image.

- Le cinquième glyphe d'une barre d'outils ou d'un menu est [HkIcon](./icon.md) ; le logo est la seule marque qui représente le produit lui-même.
- Un logo qui ramène à l'accueil, c'est `href` : la racine devient un `<a>` et garde la même boîte.
- Les pages Rust ont **deux** composants nommés `Logo`. Cette page est le miroir de la marque Vue, atteignable comme `theme::logo::Logo` — l'échantillon ci-dessous l'épelle avec une importation nommée. Le `Logo` de racine de crate est un composant d'image plus ancien et sans rapport, documenté sur [Logo (ancien)](./logo-legacy.md) ; les deux ne sont **pas** des miroirs l'un de l'autre.

## Importation

```tsx
import { HkLogo } from "@celestia-island/hikari";
```

```rust
use hikari_components::theme::logo::{Logo, LogoProps, LogoSize};
use hikari_components::prelude::*; // rsx!, VNode, EventHandler, MouseEvent
```

Le miroir Rust est `theme::logo::Logo`, et l'atteindre depuis l'enveloppe de documentation demande une importation nommée. La raison : l'enveloppe importe par glob la racine de la crate *et* le prelude, et les deux portent un `LogoProps` — celui de la racine de crate appartient à [Logo (ancien)](./logo-legacy.md) (`basic::image`), celui du prelude au miroir. Un `Logo { … }` nu sur ces globs rapporte donc `` error[E0659]: `LogoProps` is ambiguous ``; `theme::Logo { … }` inside rsx `theme::Logo { … }` dans rsx échoue autrement, parce que la macro n'accepte qu'un identifiant nu.

Le correctif est une importation nommée, qui tranche l'ambiguïté et satisfait la macro (elle compose `<Tag>Props` depuis l'orthographe de la balise — `Logo` → `LogoProps` — et trouve celle qui est nommée) :

```rust
use hikari_components::theme::logo::{Logo, LogoProps, LogoSize};
use hikari_components::prelude::*; // rsx!, VNode, EventHandler, MouseEvent
```

Chaque exemple Rust ci-dessous commence par cette ligne. Une application qui importe des noms au lieu de globs ne voit jamais la collision.

Pour une application qui n'importe pas la racine de crate par glob, le composant est :

```rust
use hikari_components::theme::logo::{Logo, LogoProps, LogoSize};
```

La forme Rust est une fonction ordinaire, `Logo(LogoProps { … })` ; `LogoSize` porte les cinq paliers et n'est pas dans le prelude.

## Tailles

Cinq paliers se projettent sur l'enregistrement `sizeMap` : `xs` = 1,25 rem, `sm` = 1,625 rem, `md` = 2 rem (le défaut), `lg` = 3,5 rem et `xl` = 5 rem. Le palier fixe la largeur *et* la hauteur de la boîte intérieure ; la face de substitution garde le même carré, donc un gabarit qui échange une image contre la face à initiales ne reflue jamais.

L'étape de résolution de Vue est `sizeMap[size] ?? sizeMap.md`, si bien qu'un jeton inconnu (chaîne vide comprise) se résout en `md` plutôt qu'en une longueur manquante. Le miroir Rust porte le même enregistrement comme `LOGO_SIZE_MAP` et la même garde `??` dans `logo_size_from_str`, plus une énumération typée `LogoSize` (`Xs`, `Sm`, `Md`, `Lg`, `Xl`) pour les appelants qui préfèrent la forme vérifiée à la compilation.

```hikari tsx
import { HkLogo } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "20px", alignItems: "center", flexWrap: "wrap" };

export default () => (
  <div style={row}>
    <HkLogo size="xs" alt="Celestia" />
    <HkLogo size="sm" alt="Celestia" />
    <HkLogo size="md" alt="Celestia" />
    <HkLogo size="lg" alt="Celestia" />
    <HkLogo size="xl" alt="Celestia" />
  </div>
);
```

```hikari rust
use hikari_components::theme::logo::{Logo, LogoProps, LogoSize};

rsx! {
    div { style: "display:flex;gap:20px;align-items:center;flex-wrap:wrap",
        Logo { alt: "Celestia".to_string(), size: LogoSize::Xs }
        Logo { alt: "Celestia".to_string(), size: LogoSize::Sm }
        Logo { alt: "Celestia".to_string(), size: LogoSize::Md }
        Logo { alt: "Celestia".to_string(), size: LogoSize::Lg }
        Logo { alt: "Celestia".to_string(), size: LogoSize::Xl }
    }
}
```

## Image ou substitut

Avec `src`, la marque est un `<img class="hk-logo-img">` dimensionné par `size`, avec `alt` écrit tel quel. Sans lui — et un `src` vide compte comme absent, exactement comme le test de véracité de Vue — la marque est un `<div class="hk-logo-placeholder">` rempli de la couleur primaire de la palette : il montre le premier caractère de `alt`, en majuscule, ou le glyphe de couches quand il n'y a pas d'`alt`.

Le miroir Rust reproduit cette branche octet pour octet (`has_src` est un `src` non vide, donc `None` et `Some("")` prennent tous deux la face de substitution), y compris le glyphe JSX en ligne, qu'il émet par `dangerous_inner_html` sur un hôte `display:contents` pour que le SVG n'obtienne aucune boîte supplémentaire.

```hikari tsx
import { HkLogo } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "20px", alignItems: "center", flexWrap: "wrap" };
const mark: CSSProperties = { width: "3.5rem", height: "3.5rem" };

export default () => (
  <div style={row}>
    <HkLogo size="lg" src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' rx='8' fill='%237aa2f7'/%3E%3C/svg%3E" alt="Celestia" />
    <HkLogo size="lg" alt="Celestia" />
    <HkLogo size="lg" />
    <HkLogo size="lg" alt="celestia" />
  </div>
);
```

```hikari rust
use hikari_components::theme::logo::{Logo, LogoProps, LogoSize};

rsx! {
    div { style: "display:flex;gap:20px;align-items:center;flex-wrap:wrap",
        Logo {
            size: LogoSize::Lg,
            src: Some("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' rx='8' fill='%237aa2f7'/%3E%3C/svg%3E".to_string()),
            alt: "Celestia".to_string(),
        }
        Logo { size: LogoSize::Lg, alt: "Celestia".to_string() }
        Logo { size: LogoSize::Lg }
        Logo { size: LogoSize::Lg, alt: "celestia".to_string() }
    }
}
```

L'échantillon utilise une image `data:` en ligne pour que la page n'ait besoin d'aucune ressource externe. Les deux derniers montrent la branche qui porte le nom : l'initiale est le premier caractère en majuscule (`"celestia"` → `C`), et sans aucun `alt`, le substitut retombe sur le mot localisé « Logo » comme nom accessible.

## Un lien

`href` fait de l'élément extérieur un `<a class="hk-logo">` au lieu d'un `<div class="hk-logo">` ; la boîte, la marque et l'événement de clic sont identiques dans les deux cas, ce qui garde un logo d'en-tête qui ramène à l'accueil à une modification d'une ligne. Le `href` passe par la même liste blanche de schémas que le reste de la bibliothèque (`safeHref`) : `http(s)`, `mailto`, `tel`, un chemin relatif à la racine, un fragment et `./` / `../` passent tels quels, et tout le reste — notamment `javascript:` — est neutralisé en `#`, pour que l'ancre reste cliquable mais inerte. Le miroir Rust réutilise le port audité de la même liste blanche (`layout::nav_item::safe_href`) plutôt qu'une seconde copie des règles.

```hikari tsx
import { HkLogo } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "20px", alignItems: "center", flexWrap: "wrap" };

export default () => (
  <div style={row}>
    <HkLogo size="md" alt="Celestia" href="https://celestia.world" />
    <HkLogo size="md" alt="Celestia" href="/" onClick={() => {}} />
    <HkLogo size="md" alt="Celestia" />
  </div>
);
```

```hikari rust
use hikari_components::theme::logo::{Logo, LogoProps, LogoSize};

rsx! {
    div { style: "display:flex;gap:20px;align-items:center;flex-wrap:wrap",
        Logo { size: LogoSize::Md, alt: "Celestia".to_string(), href: Some("https://celestia.world".to_string()) }
        Logo { size: LogoSize::Md, alt: "Celestia".to_string(), href: Some("/".to_string()) }
        Logo { size: LogoSize::Md, alt: "Celestia".to_string() }
    }
}
```

## Interaction

La marque émet `click` sur une pression n'importe où sur la boîte, qu'elle soit ou non un lien. Avec `href`, la pression suit aussi l'ancre, donc un hôte qui l'intercepte doit appeler `preventDefault` sur l'événement qu'il émet. Le miroir Rust rapporte la même pression par `onclick` et ne tient aucun état propre.

```hikari tsx
import { ref } from "vue";
import { HkLogo } from "@celestia-island/hikari";

export default () => {
  const presses = ref(0);
  return (
    <HkLogo
      size="lg"
      alt="Celestia"
      href="/"
      onClick={(event: MouseEvent) => {
        event.preventDefault();
        presses.value += 1;
      }}
    />
  );
};
```

L'échantillon supprime la navigation pour que le compte reste sur la page : presser la marque l'incrémente au lieu de quitter le document. Cette section n'a délibérément aucune barrière Rust — le compteur est une interaction, et une capture statique ne peut pas l'exécuter.

<!-- api:start -->
## API

### Vue

**Propriétés**

| Nom | Type | Défaut | Obligatoire |
| --- | --- | --- | --- |
| `src` | `String` | `undefined` | — |
| `alt` | `String` | `""` | — |
| `size` | <code>String as PropType&lt;"xs" &#124; "sm" &#124; "md" &#124; "lg" &#124; "xl"&gt;</code> | `"md"` | — |
| `href` | `String` | `undefined` | — |

**Événements**

| Événement | Argument |
| --- | --- |
| `click` | `MouseEvent` |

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

**Écart entre les deux formes.** Lisez ceci avant de faire confiance à la table Rust ci-dessus. `Logo` est le seul nom de la crate qui soit partagé, et `component_api` résout le `component.rust: Logo` de la page vers le composant de racine de crate dans `basic/image.rs` — le plus ancien [Logo (ancien)](./logo-legacy.md). La table liste donc les champs de ce composant (`src: String`, `alt`, `height`, `max_width`, `class`), pas ceux du miroir.

Le miroir `theme::logo` que documente cette page prend une structure différente :

| Prop | Type | Défaut |
| --- | --- | --- |
| `src` | `Option<String>` | `None` — `None` ou une chaîne vide rend la face de substitution |
| `alt` | `String` | `""` — `alt` de l'image, libellé du substitut et source de l'initiale |
| `size` | `LogoSize` | `LogoSize::Md` — `Xs`, `Sm`, `Md`, `Lg`, `Xl` |
| `href` | `Option<String>` | `None` — passe par `safeHref` |
| `onclick` | `Option<EventHandler<MouseEvent>>` | `None` — réémet la pression de l'hôte |

Ces cinq champs sont ceux que documente l'en-tête propre au miroir et ceux que bâtissent ses tests unitaires ; les barrières de cette page ne peuvent pas les exercer (voir [Importation](#import)), donc la table est citée depuis `packages/components/src/theme/logo.rs` plutôt que générée. C'est [Logo (ancien)](./logo-legacy.md) qui possède la liste de champs générée ci-dessus.

## Accessibilité

- Avec une image, le nom de la marque est son `alt`. Gardez-le court — le nom du produit ou du site, pas une phrase — parce que l'ancre autour hérite de ce texte comme nom de lien.
- Sans image, la face de substitution porte `role="img"` et un `aria-label` qui vaut `alt` quand il est donné et le « Logo » localisé en repli sinon. Un `alt` vide nomme donc encore la marque ; il ne la rend pas décorative. Pour cacher une marque de gabarit à l'arbre d'accessibilité, ne rendez pas le logo du tout.
- La face à initiale montre un caractère en majuscule tandis que le nom reste tout l'`alt` — un lecteur d'écran lit « Celestia », jamais « C ».
- La forme lien est un `<a>`, donc elle est dans l'ordre de tabulation et la feuille lui donne un contour `:focus-visible` à deux anneaux. La forme `<div>` n'est pas focalisable ; un logo non lié ne devrait pas être du mobilier cliquable, donc ne lui mettez pas de gestionnaire `click` comme s'il était un bouton. Si la marque doit être un bouton, enveloppez-la dans un vrai `<button>` et libellez ce bouton.
- Une valeur `href` échoue en se fermant sur `#` — un schéma hostile ou mal tapé transforme la marque en ancre inerte qui ne mène nulle part, ce qui est l'échec prévu pour une valeur à laquelle le composant ne peut pas se fier.

## Composants associés

- [Logo (ancien)](./logo-legacy.md) — le `Logo` de racine de crate : un composant d'image plus ancien qui partage le nom Rust de cette page et n'en est pas un miroir.
- [HkIcon](./icon.md) — la primitive de glyphe pour toute marque qui n'est pas la marque de fabrique.
- [HkAvatar](./avatar.md) — l'image d'identité avec la même idée de substitut, dimensionnée pour une personne.
- [EmptyState](./empty-state.md) — là où une marque repose habituellement au-dessus de l'invitation.
