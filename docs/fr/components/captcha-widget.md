---
title: Composant CAPTCHA
icon: shield-question-mark
component:
  layer: layer3
  group: auth-identity
  order: 50
  vue: HkCaptchaWidget
  rust: CaptchaWidget
---

# CaptchaWidget Composant CAPTCHA

`HkCaptchaWidget` est la boîte de captcha silencieux agnostique au fournisseur : `provider` choisit le protocole (Cloudflare Turnstile ou Google reCAPTCHA), `siteKey` est la clé de site, et le composant charge paresseusement le script CDN du fournisseur — une fois par URL — rend le défi dans son propre élément hôte et émet le jeton de vérification quand le défi réussit.

`CaptchaWidget` est le miroir Rust de la même boîte, mais c'est un **rendu pur** : pas de script, pas d'iframe, pas de fournisseur. Le défi est fourni par l'hôte.

- Recourez-y chaque fois qu'un formulaire doit être gardé par un captcha, et préférez l'hôte modal [CaptchaModal](./captcha-modal.md) quand la vérification doit apparaître au moment de la soumission plutôt qu'en ligne dans le formulaire.
- Le mode `siteKey` vide (ou `disabled`) est une forme de déploiement réelle, pas un cas dégénéré : sans clé, le widget rend un substitut en pointillés qui dit que la vérification n'est pas configurée, et n'émet rien. Un déploiement peut donc partir sans fournisseur de captcha et en activer un plus tard.
- La forme Rust est celle à choisir quand la vérification doit tourner sans CDN de fournisseur — un hôte embarqué, une console hors ligne, ou un waku sans DOM.

## Importation

```tsx
import { HkCaptchaWidget, type HkCaptchaProvider } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // CaptchaWidget, CaptchaChallenge, CaptchaProvider, CaptchaState
use hikari_components::prelude::*; // CaptchaWidgetProps, rsx!, VNode
```

`CaptchaWidget` est une fonction ordinaire, `CaptchaWidget(CaptchaWidgetProps { … })` ; dans `rsx!`, la forme élément est `CaptchaWidget { … }` et chaque prop peut être omise. Le `site_key` par défaut de Rust est `""`, ce qui est le mode de substitution de Vue — donc un `CaptchaWidget {  }` vide rend l'avis, exactement comme `<HkCaptchaWidget siteKey="" />`.

## Mode de substitution, et les deux protocoles de fournisseur

En Vue, `siteKey: ""` **ou** `disabled: true` met le widget en mode de substitution inopérant : `div.s-captcha-widget.s-captcha-widget-placeholder` tenant un glyphe de bouclier d'alerte et l'avis « Verification is not configured for this deployment (no site key provided) ». Rien n'est chargé et rien n'est émis.

En mode fournisseur, le composant :

1. résout l'URL du script — `scriptUrl` quand il est donné, sinon l'URL CDN officielle du fournisseur (`turnstile` → `https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit`, `recaptcha` → `https://www.google.com/recaptcha/api.js?render=explicit`) ;
2. y ajoute un `<script async defer>`, en partageant une seule promesse par URL entre toutes les instances de la page ;
3. rend le widget dans `div.s-captcha-widget-host` et route la fonction de rappel de jeton du fournisseur vers `verify` ;
4. au démontage, retire le widget du fournisseur qu'il a rendu.

Une valeur `provider` inconnue — une faute de frappe en configuration — lève avant que le script ne soit touché, et le message atteint `error` (« no script URL for captcha provider "…" »). C'est délibéré : assigner une URL `undefined` ferait récupérer au navigateur `<origin>/undefined` et rapporter une fausse erreur de chargement.

La forme Rust porte `provider` comme **donnée seulement** : elle atterrit sur `data-provider` et ne sélectionne jamais rien, parce qu'aucun script n'est chargé du tout.

```hikari tsx
import { HkCaptchaWidget, type HkCaptchaProvider } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const provider = ref<HkCaptchaProvider>("turnstile");
const token = ref("");
const failure = ref("");
const stack: CSSProperties = { display: "grid", gap: "12px" };

export default () => (
  <div style={stack}>
    <HkCaptchaWidget
      siteKey=""
      provider={provider.value}
      onVerify={(value: string) => { token.value = value; }}
      onError={(message: string) => { failure.value = message; }}
    />
    <HkCaptchaWidget siteKey="1x00000000000000000000AA" disabled provider="turnstile" />
    <span>{token.value ? `token: ${token.value}` : failure.value || "no token yet"}</span>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px",
        CaptchaWidget { site_key: String::new() }
        CaptchaWidget { site_key: "1x00000000000000000000AA".to_string(), disabled: true }
    }
}
```

Les deux cartes peignent le même avis en pointillés — la première instance Vue parce qu'elle n'a pas de clé de site, la seconde parce qu'elle est désactivée — et la paire Rust parce que `disabled: true` supplante aussi la clé là-bas.

## La forme Rust : un défi fourni par l'hôte

Là où Vue monte l'iframe du fournisseur, le miroir Rust peint un défi que fournit l'hôte :

- `challenges` est une liste de `CaptchaChallenge { glyphs, seed, width, height }`. L'entrée sélectionnée par `attempt` (index `attempt % len`) est rendue comme un **SVG autonome** : un fond teinté, quatre traits de bruit amorcés, vingt-quatre taches amorcées, et un `<text>` par glyphe avec une position, une taille et une rotation amorcées. La même graine peint toujours la même image, si bien que le widget n'a pas besoin de DOM pour être testé.
- `challenge_content` est un slot qui l'emporte sur `challenges` quand l'hôte veut son propre balisage dans la boîte hôte.
- `attempt` **fait tourner** le défi au lieu d'appeler une réinitialisation du fournisseur. L'incrémenter avance l'index — la même intention « forcer un défi frais après une soumission échouée », exprimée comme donnée.
- `state` est l'état visuel contrôlé — `idle` / `loading` / `verified` / `error` — publié comme `data-state` sur la racine. `loading` peint en plus un `p.s-captcha-widget-loading`.

La boîte est bornée entre 32 et 4096 pixels CSS de chaque côté, pour qu'un `0` égaré ne réduise rien et qu'une valeur énorme ne fasse pas exploser la mise en page. Les défauts sont 200×60.

```hikari rust
let current = vec![
    CaptchaChallenge::new("7K2M", 11),
    CaptchaChallenge::new("Q4XR", 12),
];
rsx! {
    div { style: "display:grid;gap:12px",
        CaptchaWidget {
            site_key: "host-issued".to_string(),
            challenges: current.clone(),
            attempt: 0,
            state: CaptchaState::Idle,
        }
        CaptchaWidget {
            site_key: "host-issued".to_string(),
            challenges: current,
            attempt: 1,
            state: CaptchaState::Loading,
        }
    }
}
```

La seconde instance montre l'autre rotation et la ligne de chargement ; son `attempt: 1` sélectionne le second défi.

## Jetons, réinitialisations et ce que les deux côtés laissent à l'hôte

Les jetons de Vue sont à usage unique : après une soumission échouée, l'hôte incrémente `attempt`, ce qui appelle le `reset()` du fournisseur avec l'id du widget qu'il a rendu. Changer `attempt` alors qu'aucun widget n'existe ne fait rien — il n'y a rien à réinitialiser.

Le formulaire démarre quand même en mode de substitution, parce qu'un `site_key` vide est le test de substitution des deux côtés — un hôte Rust n'injecte un défi qu'avec une clé non vide (n'importe quelle chaîne stable ; le miroir ne l'envoie jamais nulle part).

La forme Rust n'a aucun jeton du tout. `[D]` Les événements `verify` et `error` n'ont en Rust aucune source dans le widget, parce que rien dedans ne peut exécuter un défi ; ils sont le chemin de soumission propre à l'hôte. En pratique, un hôte Rust demande la réponse à l'opérateur dans son propre champ, la vérifie contre `challenges[attempt % len]`, et republie le résultat par `state` (et sa propre messagerie) en incrémentant `attempt` pour une nouvelle tentative. `scriptUrl` ne fait pas partie de la surface Rust, et `disabled` côté Rust ne veut dire que « rendre le substitut » — le `disabled` de Vue arrête aussi le rendu du fournisseur quand une clé est présente.

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;max-width:22rem",
        CaptchaWidget {
            site_key: "host-issued".to_string(),
            challenges: vec![CaptchaChallenge::new("AB34", 7)],
            state: CaptchaState::Verified,
        }
        CaptchaWidget {
            site_key: "host-issued".to_string(),
            challenges: vec![CaptchaChallenge::new("AB34", 7)],
            state: CaptchaState::Error,
        }
        CaptchaWidget { site_key: String::new(), class: "host-slot".to_string() }
    }
}
```

L'instance de queue montre la classe d'hôte atterrissant sur la boîte de substitution elle-même, après le modificateur.

<!-- api:start -->
## API

### Vue

**Propriétés**

| Nom | Type | Défaut | Obligatoire |
| --- | --- | --- | --- |
| `siteKey` | `String` | — | ✓ |
| `provider` | `String as PropType<HkCaptchaProvider>` | `"turnstile"` | — |
| `scriptUrl` | `String` | `undefined` | — |
| `attempt` | `Number` | `0` | — |
| `disabled` | `Boolean` | `false` | — |

**Événements**

| Événement | Argument |
| --- | --- |
| `verify` | `string` |
| `error` | `string` |

### Rust

**Propriétés** — `CaptchaWidget`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `site_key` | `String` | `""` | Vue: `siteKey` (required there; the Rust default `""` is Vue's no-op placeholder mode). |
| `provider` | `CaptchaProvider` | `CaptchaProvider::Turnstile` | The provider protocol this deployment targets (data only, &#91;D1&#93;). |
| `attempt` | `u32` | `0` | Bump to force a fresh challenge (Vue: the provider `reset`, &#91;D3&#93;). |
| `disabled` | `bool` | `false` | Enter the no-op placeholder mode regardless of the site key. |
| `challenges` | `Vec<CaptchaChallenge>` | `[]` | The host's challenge list; `attempt` selects the current entry (&#91;D2&#93;). |
| `state` | `CaptchaState` | `CaptchaState::Idle` | The controlled visual state (Vue: `loading` + the provider callbacks). |
| `challenge_content` | `Option<Element>` | `None` | A host-painted challenge that wins over `challenges` (&#91;D2&#93;). |
| `class` | `String` | `""` | Host class, appended to the root. |

<!-- api:end -->

## Accessibilité

- La boîte de substitution est du texte ordinaire à côté d'un glyphe décoratif : l'avis dit pourquoi la vérification est absente, pour qu'un utilisateur de lecteur d'écran ne se demande pas si le formulaire est complet.
- Le SVG de défi Rust est `role="img"` avec un nom accessible générique (« Verification challenge »). La réponse n'est jamais écrite dans un attribut — les glyphes peints sont le défi — donc les technologies d'assistance ne peuvent pas lire la solution dans le balisage.
- La ligne de chargement est du texte statique dans le widget, pas une région live : un chargement de script lent n'annonce rien sauf si l'hôte rend son propre statut.
- Un widget de fournisseur rend dans sa propre iframe, si bien que son chemin clavier interne et son nom accessible appartiennent au fournisseur. La bibliothèque ne piège pas le focus dedans et ne le libelle pas.
- Le widget Rust n'ajoute aucun élément focalisable propre : le champ de réponse est celui de l'hôte, comme le contrôle de soumission et leur ordre de focus.
- `state` ne pilote que `data-state` — la teinte visuelle — et n'ajoute aucun état ARIA. Un hôte qui doit annoncer « verified » / « failed » le fait dans sa propre région live.

## Composants associés

- [CaptchaModal](./captcha-modal.md) — l'hôte modal de ce widget, ouvert au moment de la soumission.
- [AuthSubmitButton](./auth-submit-button.md) — le contrôle de soumission qui acquiert un jeton de captcha dans le cycle de vie du défi d'authentification.
