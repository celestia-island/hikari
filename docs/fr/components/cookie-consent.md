---
title: Consentement aux cookies
icon: cookie
component:
  layer: layer3
  group: onboarding-system
  order: 70
  vue: HkCookieConsent
  rust: CookieConsent
---

# CookieConsent Consentement aux cookies

`HkCookieConsent` est l'avis de cookies RGPD minimal : une petite ligne de texte avec un verbe d'acceptation, montrée une fois jusqu'à ce que le visiteur accepte, après quoi seul demeure un minuscule glyphe de cookie comme marque d'accusé de réception. C'est toute la bannière — il n'y a ni dialogue de préférences, ni liste de catégories, ni éditeur de politique.

`CookieConsent` est le miroir Rust de cet avis, mais **contrôlé** : là où Vue lit `localStorage` et devine un fuseau horaire, la forme Rust prend `visible` / `accepted` comme props et rapporte chaque choix par une fonction de rappel.

- Recourez-y quand le déploiement a besoin d'une ligne de consentement et rien de plus. Une véritable surface de gestion du consentement — catégories, bascules, document de politique persistant — est le dialogue propre à l'hôte ; la forme Rust réserve même un verbe `customize` pour elle.
- L'avis n'est ni une notification, ni un dialogue, ni une région de bannière dans la mise en page : c'est un `span` en ligne, et c'est l'hôte qui décide où il se trouve.
- La visibilité de l'avis dépend réellement du temps côté Vue — elle est décidée au montage, à partir du stockage et du fuseau horaire — donc lisez « La barrière Europe » ci-dessous avant de le câbler dans un pied de page.

## Importation

```tsx
import { HkCookieConsent } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // CookieConsent
use hikari_components::prelude::*; // CookieConsentProps, rsx!, VNode
```

`HkCookieConsent` ne prend **aucun prop du tout** et rend depuis son propre état. La forme Rust prend le même état comme props — `visible`, `accepted`, `text` et les trois surcharges de libellé — plus trois fonctions de rappel : `on_accept`, `on_reject` et `on_customize`.

## La barrière Europe, et la clé de stockage

Vue décide de tout au montage :

1. il lit `localStorage["hikari-cookies-accepted"]` et traite la chaîne exacte `"1"` comme déjà acceptée ;
2. s'il n'est pas accepté, il lit `Intl.DateTimeFormat().resolvedOptions().timeZone` et ne montre l'avis que quand le nom de zone commence par `"Europe/"` ;
3. à l'acceptation, il réécrit `"1"` dans la même clé, bascule le drapeau local d'acceptation et cache l'avis.

Hors `Europe/*`, rien ne se rend du tout, et rien n'est écrit. La clé est de l'espace de noms propre à hikari (`hikari-cookies-accepted`) ; l'original plana-legacy en amont utilisait `plana-cookies-accepted`, si bien qu'un hôte qui migre depuis la couche héritée repart non accepté.

`[D]` La forme Rust ne fait rien de tout cela : `visible` et `accepted` arrivent comme props, et c'est l'hôte qui possède le stockage, le test Europe et la décision de politique. C'est ce qui rend l'avis rendable sans navigateur. La barrière de rendu a une règle d'ordre à intérioriser — **l'acceptation l'emporte sur la visibilité** : un hôte qui laisse `visible: true` après acceptation se replie quand même sur la marque.

```hikari tsx
import { HkCookieConsent } from "@celestia-island/hikari";

export default () => (
  <div style={{ display: "grid", gap: "8px" }}>
    <HkCookieConsent />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:8px",
        CookieConsent { visible: true }
        CookieConsent {
            visible: false,
            accepted: true,
        }
    }
}
```

La carte TSX est honnête sur la barrière : sur une machine dont le fuseau horaire n'est pas une zone `Europe/*`, et avec la clé de stockage non posée, le composant monté ne peint rien. La carte Rust peint toujours — l'avis puis le glyphe d'acquiescement — parce que les deux états ont été passés.

## Les trois modes de rendu

Le composant a exactement trois sorties, choisies parmi les deux drapeaux :

| Mode | Drapeaux | Sortie |
| --- | --- | --- |
| Caché | `visible: false`, `accepted: false` | rien du tout |
| Avis | `visible: true`, `accepted: false` | `span.s-cookie-consent` avec le texte et les verbes |
| Accepté | `accepted: true` | le glyphe de cookie seul, en 12 px, atténué |

Le mode Avis en Vue, c'est un enfant de texte plus un bouton : le texte du paquet « This site uses cookies » et un bouton d'acceptation libellé « OK ». Les deux sont dans un seul `<span>`, si bien que l'avis peut tenir dans une ligne de pied ou une barre d'état sans casser le flux — ce n'est pas une bannière positionnée.

La marque d'acceptation est `svg.s-cookie-consent-icon`, peinte en `opacity: 0.5` dans la couleur de succès avec `cursor: default`. Elle marque l'acquiescement et ne fait rien au clic.

```hikari tsx
import { HkCookieConsent } from "@celestia-island/hikari";

export default () => (
  <div style={{ display: "grid", gap: "12px" }}>
    <p>Footer line above the notice:</p>
    <HkCookieConsent />
    <p>Footer line below the notice.</p>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px",
        p { "Footer line above the notice:" }
        CookieConsent { visible: true, text: Some("This site uses cookies".to_string()) }
        p { "Footer line below the notice." }
    }
}
```

## Accepter, refuser et personnaliser

Vue livre **un seul verbe** : accepter. La forme Rust en livre trois, parce qu'une bannière de consentement sans chemin de refus n'est sans doute pas une bannière de consentement :

- `accept` se rend toujours ;
- `reject` se rend toujours ;
- `customize` ne se rend **que** quand `on_customize` est câblé — un bouton non câblé serait mort.

Les trois portent la même classe, `.s-cookie-consent-ok` (la feuille définit exactement une voix d'action textuelle : fond transparent, encre primaire, semi-gras), et se distinguent par leur jeton `data-action` (`accept` / `reject` / `customize`). Aucune nouvelle classe n'est inventée pour les verbes supplémentaires — un bouton de refus non stylé serait un contrôle invisible. L'ordre de rendu est refuser, accepter, puis personnaliser.

Chaque libellé et le texte de l'avis valent par défaut ceux du paquet de la crate et peuvent être surchargés prop par prop. Un hôte Rust qui veut un flux de *préférences* câble `on_customize`, ouvre son propre dialogue, et — puisque le miroir ne tient aucun état — écrit lui-même le résultat dans `accepted` / `visible`.

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;max-width:32rem",
        CookieConsent {
            visible: true,
            accept_label: Some("Accept all".to_string()),
            reject_label: Some("Reject all".to_string()),
        }
        CookieConsent {
            visible: true,
            customize_label: Some("Preferences".to_string()),
            on_customize: Some(event_handler(move |()| {})),
        }
        CookieConsent {
            visible: true,
            accepted: true,
        }
    }
}
```

Les deux premiers avis ne diffèrent que par le verbe de personnalisation ; le troisième est la même carte en mode Accepté, ce qui est exactement à quoi ressemble le chemin plantage-puis-retour (l'acceptation l'emportant sur un `visible: true` périmé).

<!-- api:start -->
## API

### Vue

### Rust

**Propriétés** — `CookieConsent`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `visible` | `bool` | `false` | The notice is on stage (Vue: the local `show` ref, promoted to a prop). |
| `accepted` | `bool` | `false` | The visitor already chose (Vue: the local `accepted` ref; the host persists it). |
| `text` | `Option<String>` | `None` | Notice copy override; unset keeps the bundle's text. |
| `accept_label` | `Option<String>` | `None` | Accept verb label override (Vue's default is "OK"). |
| `reject_label` | `Option<String>` | `None` | Reject verb label override (wave addition, see the header). |
| `customize_label` | `Option<String>` | `None` | Customize verb label override (rendered only when `on_customize` is wired). |
| `on_accept` | `Option<EventHandler<()>>` | `None` | The visitor consented. |
| `on_reject` | `Option<EventHandler<()>>` | `None` | The visitor refused the optional categories. |
| `on_customize` | `Option<EventHandler<()>>` | `None` | The visitor asked for the preferences surface (host-side dialog). |

<!-- api:end -->

## Accessibilité

- Le mode Avis est du texte suivi de vrais éléments `<button type="button">` : les verbes sont atteignables au clavier dans l'ordre de lecture et portent leur libellé visible comme nom accessible. Les boutons Rust posent explicitement `type="button"`, pour qu'un avis monté dans un `<form>` ne devienne jamais un bouton de soumission accidentel.
- Il n'y a **ni région live ni rôle de bannière**. L'avis apparaît quand l'hôte le monte, et un lecteur d'écran ne l'atteint qu'en y naviguant. Un hôte qui doit l'annoncer devrait le monter dans sa propre région live polie.
- La marque d'acceptation est un glyphe SVG avec `aria-hidden="true"`, si bien qu'un utilisateur de lecteur d'écran perd entièrement l'avis une fois accepté — il n'y a nulle part de texte « cookies accepted ».
- La couleur de l'avis est `rgb(var(--color-muted))` en `--text-2xs` (0,625 rem) : le plus petit palier de l'échelle typographique, en encre atténuée. C'est une note de bas de page légale, pas quelque chose qu'un visiteur est censé lire d'un coup d'œil.
- L'anneau de focus du bouton d'acceptation est explicite (`outline: 2px solid`, décalage de 2 px) ; les verbes de refus et de personnalisation partagent la classe et donc l'anneau.
- Rien ne piège le focus et rien de modal n'est créé, si bien que l'avis ne bloque jamais la page — un visiteur peut l'ignorer et continuer à travailler.

## Composants associés

- [AuthScreen](./auth-screen.md) — la coquille de page d'authentification, dont le pied porte les lignes de conformité du déploiement de la même façon.
- [Alert](./alert.md) — le composant de message en ligne, quand un avis a besoin d'une icône et d'une teinte.
