---
title: Écran de démarrage
icon: rocket
component:
  layer: layer3
  group: onboarding-system
  order: 380
  vue: HkSplash
  rust: Splash
---

# Splash Écran de démarrage

`HkSplash` est l'écran d'accueil de marque plein cadre : un logo, un titre, un sous-titre et une description facultatifs, une pastille de statut, une rangée d'actions et une bande de pied. C'est la surface qu'un produit montre quand l'application est elle-même le message — un avis de maintenance, une page « bientôt disponible », un écran hors ligne, une annonce de version.

- Le composant est une **composition statique** : la feuille de style ne porte aucun `@keyframes` et aucune `transition`, donc rien ne s'anime et rien ne se cache derrière une chronologie JS. Ce que vous rendez est ce que montre une capture.
- La pastille de statut est la seule pièce d'état : `status` vaut `online` / `offline` / `loading` / `coming-soon` (`coming-soon` par défaut) et se projette sur une variante de pastille fixe.
- Une page d'erreur avec chemin de nouvelle tentative est `HkErrorLanding` ; un widget de thème décoratif est [ThemeDecor](./theme-decor.md).

## Importation

```tsx
import { HkSplash } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;
use hikari_components::prelude::*; // SplashProps, rsx!, VNode
use hikari_components::theme::{Splash, SplashStatus};
```

Le `Splash` de Rust vit dans **`theme::`**, donc le nom nu n'est pas dans le glob de crate. L'arbre a été compilé de quatre façons pour le figer :

| Graphie | Résultat |
| --- | --- |
| `rsx! { Splash { … } }` avec seulement les globs de crate / prelude | **échoue** — `E0425: cannot find function, tuple struct or tuple variant \`Splash\` in this scope` |
| `rsx! { theme::Splash { … } }` | **échoue** — `error: unexpected token` |
| `use hikari_components::theme::Splash;` puis `rsx! { Splash { … } }` | **compile** |
| `use hikari_components::theme::splash::{Splash, SplashStatus};` puis la balise nue | **compile** |

`SplashProps` **est** dans le prelude (les structures de props de thème y sont réexportées), donc seules la fonction et l'énumération de statut demandent une importation nommée.

## Logo, titre, sous-titre et le slot de description

`logo` est une URL d'image ; `title` est le titre et aussi l'`alt` du logo. Le titre est le seul élément qui se rend **toujours** — avec `title` non posé il retombe sur le slot `title`, et sans ni l'un ni l'autre c'est un `h1` vide, et c'est pourquoi un écran d'accueil sans titre a quand même une structure de titre correcte (et un titre vide à remplir).

`subtitle` est une ligne sous le titre. Tout ce qui est plus long appartient au slot `description`, qui se rend sous le sous-titre comme contenu libre. `logo`, `subtitle` et `title` sont testés sur la véracité **des deux côtés** : une chaîne vide ne rend rien, si bien qu'un écran d'accueil piloté par données peut passer `""` pour « pas de logo » sans brancher chez l'hôte.

```hikari tsx
import { HkSplash } from "@celestia-island/hikari";

export default () => (
  <HkSplash
    logo="/logos/hikari.webp"
    title="Hikari"
    subtitle="Console for the island"
    status="coming-soon"
    statusLabel="Preview"
    v-slots={{
      description: () => <p>The console is in preview. Everything you see is live, and nothing is final.</p>,
      actions: () => (
        <a href="#signup">Join the preview</a>
      ),
      footer: () => <span>Build 41 · 2026</span>,
    }}
  />
);
```

```hikari rust
use hikari_components::theme::splash::{Splash, SplashStatus};
rsx! {
    Splash {
        logo: Some("/logos/hikari.webp".to_string()),
        title: Some("Hikari".to_string()),
        subtitle: Some("Console for the island".to_string()),
        status: SplashStatus::ComingSoon,
        status_label: "Preview".to_string(),
        description: Some(rsx! {
            p { "The console is in preview. Everything you see is live, and nothing is final." }
        }),
        actions: Some(rsx! {
            Button { variant: ButtonVariant::Primary, "Join the preview" }
        }),
        footer: Some(rsx! { span { "Build 41 · 2026" } }),
    }
}
```

## La pastille de statut et les deux canaux de libellé

`status` choisit la variante de pastille par une table fixe : `online` → succès, `offline` → erreur, `loading` → avertissement, `coming-soon` → primaire. Tout ce qui n'est pas reconnu atterrit aussi sur le primaire, parce que la table est consultée avec une garde `|| "primary"` — une faute de frappe dans une chaîne `status` de Vue montre une pastille primaire au lieu de lever. L'énumération `SplashStatus` de Rust n'a que les quatre jetons réels, donc cette garde s'exerce par `splash_badge_variant(raw)` plutôt que par le prop.

Le **texte visible** est `statusLabel` quand il est posé, et le jeton brut sinon (`online`, `offline`, `loading`, `coming-soon`). C'est le seul endroit où l'API fait face à l'utilisateur des deux côtés : un produit qui montre « coming-soon » avec un trait d'union au lieu de « Coming soon » montre le jeton, pas une faute.

`statusLabel` est des deux côtés ; `status` est l'énumération côté Rust (`SplashStatus::Offline`) et l'union de chaînes côté Vue.

```hikari tsx
import { HkSplash } from "@celestia-island/hikari";

const statuses = ["online", "offline", "loading", "coming-soon"] as const;

export default () => (
  <div style={{ display: "grid", gap: "24px" }}>
    {statuses.map((status) => (
      <HkSplash key={status} title={`Status: ${status}`} status={status} />
    ))}
  </div>
);
```

```hikari rust
use hikari_components::theme::splash::{Splash, SplashStatus};
rsx! {
    div { style: "display:grid;gap:24px",
        Splash { title: Some("Status: online".to_string()), status: SplashStatus::Online }
        Splash { title: Some("Status: offline".to_string()), status: SplashStatus::Offline }
        Splash { title: Some("Status: loading".to_string()), status: SplashStatus::Loading }
        Splash { title: Some("Status: coming-soon".to_string()), status: SplashStatus::ComingSoon }
    }
}
```

Chacun de ces quatre écrans d'accueil réclame tout le cadre, parce que la racine est une composition de page pleine hauteur plutôt qu'une boîte. Empiler deux d'entre eux dans un exemple est donc une forme réservée à la documentation — sur une vraie page il y a exactement un écran d'accueil.

## La bande de pied et les replis de titre

`footer` est un slot qui rend une bande `<footer>` en bas de la composition, hors du `<main>` centré. C'est la place du numéro de build, d'une ligne légale ou d'une rangée de liens — du contenu qui appartient au mobilier de la page plutôt qu'au message. `actions` est une rangée dans `<main>`, sous la pastille de statut, et prend n'importe quel nœud : un bouton, un lien, un petit formulaire.

`title` (le prop) bat le slot `title`. Le slot existe pour qu'un hôte puisse rendre un logotype stylé sans renoncer au comportement d'`alt` du prop sur le logo ; quand le prop est posé, le slot est entièrement ignoré, des deux côtés.

```hikari tsx
import { HkSplash } from "@celestia-island/hikari";

export default () => (
  <HkSplash
    subtitle="Scheduled maintenance ends at 04:00 UTC"
    status="loading"
    statusLabel="Maintenance"
    v-slots={{
      title: () => <span>Back in an hour</span>,
      actions: () => (
        <div style={{ display: "flex", gap: "8px" }}>
          <button type="button">Check status</button>
          <button type="button">Notify me</button>
        </div>
      ),
      footer: () => <span>hikari.island · status page</span>,
    }}
  />
);
```

```hikari rust
use hikari_components::theme::splash::{Splash, SplashStatus};
rsx! {
    Splash {
        subtitle: Some("Scheduled maintenance ends at 04:00 UTC".to_string()),
        status: SplashStatus::Loading,
        status_label: "Maintenance".to_string(),
        title_slot: Some(rsx! {
            span { "Back in an hour" }
        }),
        actions: Some(rsx! {
            div { style: "display:flex;gap:8px",
                Button { "Check status" }
                Button { "Notify me" }
            }
        }),
        footer: Some(rsx! { span { "hikari.island · status page" } }),
    }
}
```

<!-- api:start -->
## API

### Vue

**Propriétés**

| Nom | Type | Défaut | Obligatoire |
| --- | --- | --- | --- |
| `logo` | `String` | `""` | — |
| `title` | `String` | `""` | — |
| `subtitle` | `String` | `""` | — |
| `status` | <code>String as PropType&lt;"online" &#124; "offline" &#124; "loading" &#124; "coming-soon"&gt;</code> | `"coming-soon"` | — |
| `statusLabel` | `String` | `""` | — |

### Rust

**Propriétés** — `Splash`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `logo` | `Option<String>` | `None` | Logo image source; `None`/empty skips the `img` entirely. |
| `title` | `Option<String>` | `None` | Heading text; wins over the `title` slot (Vue: <code>props.title &#124;&#124;</code>). |
| `subtitle` | `Option<String>` | `None` | Subtitle line; `None`/empty skips the `p`. |
| `status` | `SplashStatus` | `SplashStatus::ComingSoon` | — |
| `status_label` | `String` | `""` | Badge text override (Vue default `""` → falls back to the token). |
| `title_slot` | `Option<Element>` | `None` | Heading fallback (Vue: the `title` slot). |
| `description` | `Option<Element>` | `None` | Extra copy under the subtitle (Vue: the `description` slot). |
| `actions` | `Option<Element>` | `None` | Action row under the status badge (Vue: the `actions` slot). |
| `footer` | `Option<Element>` | `None` | Bottom band content (Vue: the `footer` slot). |

<!-- api:end -->

## Accessibilité

- Le titre est un vrai `h1` et c'est le seul élément qui existe toujours, donc la page a toujours un titre de premier niveau — vide quand ni `title` ni le slot ne sont remplis. Ne le laissez jamais vide sur une vraie page.
- L'`alt` du logo est le titre, avec le « Logo » localisé en repli (`hikari::logo.fallbackAlt` / `components.hk.logo.fallbackAlt`) quand il n'y a pas de titre. Une image de logo qui répète le texte du `h1` adjacent est annoncée deux fois ; passez un titre et laissez l'alt le répéter, ou acceptez la duplication — le composant ne marque pas l'image comme décorative.
- La pastille de statut est visuelle : la variante de pastille porte la couleur, et le texte est `statusLabel` ou le jeton brut. Il n'y a ni `role="status"` ni région live, donc un changement de statut n'est pas annoncé — un écran d'accueil qui passe de « loading » à « online » a besoin que l'hôte déplace le focus ou l'annonce.
- Le pied se rend comme un élément `<footer>`, qui n'est `contentinfo` que quand l'écran d'accueil est le premier niveau de la page. Niché dans un autre article ou une section, il devient un pied délimité.
- Rien dans la composition ne prend le focus au montage, et la rangée d'actions est du contenu ordinaire : mettez-y un vrai contrôle plutôt que de compter sur l'écran d'accueil pour être navigable au clavier de lui-même.

## Composants associés

- [ThemeDecor](./theme-decor.md) — pour les thèmes qui veulent placer un widget décoratif sur une page, plutôt que remplacer la page par un message.
