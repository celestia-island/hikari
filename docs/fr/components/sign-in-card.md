---
title: Carte de connexion
icon: user
component:
  layer: layer3
  group: auth-identity
  order: 601
  vue: HkSignInCard
  rust: SignInCard
  parent: login-flow
---

# SignInCard Carte de connexion

`HkSignInCard` appartient à [LoginFlow](./login-flow.md) : c'est le corps d'identifiants — un champ de nom d'utilisateur, un champ de mot de passe facultatif et une soumission pleine largeur — que le flux monte dans son propre cadre de carte pour chaque canal `credentials`. C'est aussi une carte complète en soi, si bien qu'un dialogue de réglages ou un formulaire d'invitation peut demander un nom et un mot de passe sans emporter la machinerie des canaux.

- Montez-la seule quand la surface possède son propre cadre ; passez `bare` quand un cadre d'hôte existe déjà et que seul le corps doit s'échanger — c'est exactement ainsi que [LoginFlow](./login-flow.md) l'utilise.
- La carte collecte des valeurs et émet une intention ; elle ne parle jamais à un backend, donc chaque application garde son propre client d'authentification pendant que le langage visuel reste identique.
- Un second facteur est [MfaVerifyCard](./mfa-verify-card.md) ; une liste d'un fournisseur par ligne est [AuthChannelList](./auth-channel-list.md).

## Importation

```tsx
import { HkSignInCard } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // SignInCard
use hikari_components::prelude::*; // SignInCardProps, SignInSubmit, rsx!, VNode
```

La forme Rust est une fonction ordinaire, `SignInCard(SignInCardProps { … })`. Les deux champs sont inconditionnellement présents dans la structure de props (`title` et `username_type` portent des défauts), donc un champ omis est un défaut plutôt qu'une erreur. La seule différence structurelle est énoncée à la seconde section : Vue garde les deux chaînes dans des refs, le miroir est entièrement contrôlé.

## La carte à deux champs et la carte compte d'abord

`passwordField` (`true` par défaut) décide si le champ de mot de passe existe du tout. Les flux compte d'abord passent `false` : le champ est **omis**, pas caché, pour qu'aucun gestionnaire d'identifiants ne propose d'enregistrer un mot de passe que la carte ne collecte jamais. `submit` se déclenche alors avec un mot de passe vide, et la vraie preuve a lieu à l'étape suivante de l'hôte.

La carte refuse de soumettre tant qu'elle est occupée (`loading` ou `disabled`), avec un nom d'utilisateur vide, ou — seulement tant que `passwordField` est actif — avec un mot de passe vide. Le nom d'utilisateur est rogné avant d'être émis ; le mot de passe voyage brut. Le bouton de soumission porte la même garde que son expression `disabled`, plus l'état en vol par son propre prop `loading`.

```hikari tsx
import { HkSignInCard } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "24px", width: "360px" };

export default () => (
  <div style={frame}>
    <HkSignInCard
      title="Sign in"
      subtitle="Continue with your account"
      initialUsername="ada"
      submitLabel="Sign in"
    />
    <HkSignInCard
      title="Continue"
      subtitle="We will ask for your password on the next step"
      usernameType="email"
      usernamePlaceholder="name@example.com"
      passwordField={false}
      submitLabel="Continue"
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:24px;width:360px",
        SignInCard {
            title: "Sign in".to_string(),
            subtitle: Some("Continue with your account".to_string()),
            username: "ada".to_string(),
            submit_label: Some("Sign in".to_string()),
        }
        SignInCard {
            title: "Continue".to_string(),
            subtitle: Some("We will ask for your password on the next step".to_string()),
            username_type: "email".to_string(),
            username_placeholder: Some("name@example.com".to_string()),
            password_field: false,
            submit_label: Some("Continue".to_string()),
        }
    }
}
```

`[D]` Les deux formes diffèrent sur l'endroit où vivent les chaînes. Vue garde `username` et `password` dans des refs locales, amorce la première depuis `initialUsername` et émet `submit(username, password)`. Le miroir est **entièrement contrôlé** : l'hôte possède les deux chaînes et reçoit chaque frappe par `on_username_change` / `on_password_change`, et l'intention arrive comme `SignInSubmit { username, password }` sur `on_submit`. `initialUsername` n'a donc aucun pendant Rust — passer la valeur *est* l'amorçage. Une carte dans laquelle on n'a jamais tapé rend donc une boîte de mot de passe vide dans les deux formes, ce que montre la paire ci-dessus.

## Autocomplétion, substituts et en-tête

`usernameAutocomplete` et `passwordAutocomplete` se résolvent de façon nullesque : un jeton explicite l'emporte, et un jeton absent passe par la politique d'identifiants à l'exécution de hikari — les jetons de navigateur standard (`username` / `current-password`) dans un navigateur, des jetons de suppression dans la coquille native. Un hôte qui en sait plus passe lui-même les jetons.

`usernamePlaceholder`, `submitLabel` et le substitut du mot de passe retombent sur les locales `hikari::signIn.*`, si bien qu'une carte sans texte se lit encore dans la langue courante. `usernameType` bascule le champ sur `"email"` pour les connexions par identifiant. `title`, `subtitle` et `logoSrc` bâtissent l'en-tête de coquille ; `logo` est le slot qui l'emporte sur `logoSrc`.

```hikari tsx
import { HkSignInCard } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "24px", width: "360px" };

export default () => (
  <div style={frame}>
    <HkSignInCard
      title="Sign in"
      usernameType="email"
      usernamePlaceholder="name@example.com"
      usernameAutocomplete="email"
      passwordAutocomplete="current-password"
      initialUsername="ada@example.com"
    />
    <HkSignInCard title="Sign in" loading initialUsername="ada" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:24px;width:360px",
        SignInCard {
            title: "Sign in".to_string(),
            username_type: "email".to_string(),
            username_placeholder: Some("name@example.com".to_string()),
            username_autocomplete: Some("email".to_string()),
            password_autocomplete: Some("current-password".to_string()),
            username: "ada@example.com".to_string(),
        }
        SignInCard {
            title: "Sign in".to_string(),
            loading: true,
            username: "ada".to_string(),
            password: "correct horse battery".to_string(),
        }
    }
}
```

`loading` est le drapeau en vol de l'hôte : il désactive **les deux** champs (pas seulement le bouton) et pilote l'aspect occupé du bouton de soumission. La seconde carte ci-dessus est cet état. `[D]` Le champ de mot de passe de Vue est `HkInput variant="password"` — la surface à points de hikari avec l'œil de révélation par maintien — tandis que le miroir rend l'`Input` ordinaire avec un `type="password"` natif, parce que cette surface n'a pas de miroir Rust ; le contrat `name` / `autocomplete` / `placeholder` est identique.

## Un corps nu dans un cadre d'hôte

`bare` ne rend que le fragment d'identifiants — le `<form>` plus le bloc de pied, avec les mêmes classes d'enveloppe — et ni coquille de carte, ni en-tête, ni slot `top`. C'est la forme que [LoginFlow](./login-flow.md) monte dans son cadre stable : changer de canal doit faire un fondu du corps, jamais dissoudre la coquille autour. `bare` est lu une fois au setup, comme une forme statique : basculez-le en remontant, pas en basculant une ref.

```hikari tsx
import { HkSignInCard } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const shell: CSSProperties = {
  width: "360px",
  padding: "24px",
  borderRadius: "16px",
  border: "1px solid rgba(127,127,127,0.25)",
  display: "grid",
  gap: "16px",
};

export default () => (
  <div style={shell}>
    <h2 style={{ margin: 0, fontSize: "18px" }}>Sign in</h2>
    <HkSignInCard
      bare
      initialUsername="ada"
      usernameType="email"
      passwordField={false}
      submitLabel="Continue"
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:360px;padding:24px;border-radius:16px;border:1px solid rgba(127,127,127,0.25);display:grid;gap:16px",
        h2 { style: "margin:0;font-size:18px", "Sign in" }
        SignInCard {
            title: "Sign in".to_string(),
            username: "ada".to_string(),
            username_type: "email".to_string(),
            password_field: false,
            submit_label: Some("Continue".to_string()),
        }
    }
}
```

`[D]` Le miroir n'a pas d'interrupteur `bare`, parce qu'il compose toujours la carte complète : un hôte Rust qui possède son propre cadre monte lui-même l'en-tête et laisse `SignInCard` dessiner la carte dedans, ou dessine directement le formulaire. La paire ci-dessus montre la comparaison honnête — le corps Vue repose dans l'en-tête de l'hôte, la carte Rust apporte le sien — plutôt que de prétendre que les deux formes de DOM correspondent.

Le slot `top` se rend entre l'en-tête de carte et le formulaire, **hors** du `<form>`, pour qu'un onglet ou une pression SSO dedans ne puisse jamais soumettre ; `usernameIcon` remplace le glyphe utilisateur dans le champ de nom, et `footer` se rend sous le bouton de soumission. Les deux ne sont transmis à la coquille que quand l'hôte les passe, pour qu'aucune bande margée vide n'apparaisse jamais.

```hikari tsx
import { HkSignInCard } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "360px" };

export default () => (
  <div style={frame}>
    <HkSignInCard
      title="Sign in"
      initialUsername="ada"
      v-slots={{
        top: () => <p style={{ margin: 0, fontSize: "13px" }}>Use the account your administrator gave you.</p>,
        footer: () => <p style={{ margin: 0, fontSize: "12px" }}>By continuing you accept the terms of use.</p>,
      }}
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:360px",
        SignInCard {
            title: "Sign in".to_string(),
            username: "ada".to_string(),
            top: Some(rsx! { p { style: "margin:0;font-size:13px", "Use the account your administrator gave you." } }),
            footer: Some(rsx! { p { style: "margin:0;font-size:12px", "By continuing you accept the terms of use." } }),
        }
    }
}
```

Les deux slots sont `Option<Element>` côté Rust, d'où l'enveloppe `Some(rsx! { … })` ; le miroir ne transmet chacun que quand l'hôte l'a passée, si bien qu'aucune bande margée vide n'est jamais rendue.

**Bizarrerie de source.** Le prop Vue documente `title` comme obligatoire (« Card title (shell mode). Unused in `bare` mode ») mais le déclare `default: ""`, et la carte autonome le passe toujours à `HkAuthCard` — donc une carte sans titre rend un `<h1 class="s-auth-title"></h1>` vide plutôt que d'échouer. C'est un défaut, pas un comportement pris en charge : passez toujours un `title` en mode coquille.

<!-- api:start -->
## API

### Vue

**Propriétés**

| Nom | Type | Défaut | Obligatoire |
| --- | --- | --- | --- |
| `title` | `String` | `""` | — |
| `subtitle` | `String` | `""` | — |
| `logoSrc` | `String` | `undefined` | — |
| `loading` | `Boolean` | `false` | — |
| `disabled` | `Boolean` | `false` | — |
| `usernameAutocomplete` | `String` | `undefined` | — |
| `passwordAutocomplete` | `String` | `undefined` | — |
| `submitLabel` | `String` | `undefined` | — |
| `usernameType` | `String` | `"text"` | — |
| `usernamePlaceholder` | `String` | `undefined` | — |
| `passwordField` | `Boolean` | `true` | — |
| `initialUsername` | `String` | `""` | — |
| `bare` | `Boolean` | `false` | — |

**Événements**

| Événement | Argument |
| --- | --- |
| `submit` | `string, string` |

### Rust

**Propriétés** — `SignInCard`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `title` | `String` | `""` | Card title (Vue: `title`, required). |
| `subtitle` | `Option<String>` | `None` | Card subtitle; empty/absent renders no line. |
| `logo_src` | `Option<String>` | `None` | Logo image URL (Vue: `logoSrc`); ignored when `logo` is set. |
| `logo` | `Option<Element>` | `None` | Logo slot (Vue: the `logo` slot) — wins over `logo_src`, like Vue. |
| `loading` | `bool` | `false` | External in-flight state; disables both fields and drives the submit button's loading look. |
| `disabled` | `bool` | `false` | Extra guard on top of the built-in empty-field gate (Vue: `disabled`). |
| `top` | `Option<Element>` | `None` | Content between the card header and the credential form (Vue: the `top` slot). |
| `username` | `String` | `""` | Controlled username value (Vue: the local `username` ref, seeded by `initialUsername`). |
| `password` | `String` | `""` | Controlled password value (Vue: the local `password` ref, always ""). |
| `username_placeholder` | `Option<String>` | `None` | Username placeholder; `None` falls back to the locale string. |
| `username_type` | `String` | `"text".to_string()` | Native username field type (Vue: `usernameType`, default `"text"`); switch to `"email"` for identifier logins. |
| `username_autocomplete` | `Option<String>` | `None` | Username autocomplete token; `None` uses the browser default (`username`). |
| `password_autocomplete` | `Option<String>` | `None` | Password autocomplete token; `None` uses the browser default (`current-password`). |
| `submit_label` | `Option<String>` | `None` | Submit caption; `None` falls back to the locale string. |
| `password_field` | `bool` | `true` | Render the password field at all (Vue: `passwordField`, default true). |
| `footer` | `Option<Element>` | `None` | Footer slot (remember-me, protocol links, …), forwarded to the card. |
| `on_username_change` | `Option<EventHandler<String>>` | `None` | Field updates (Vue: `update:modelValue` on each `HkInput`) — the host owns the values. |
| `on_password_change` | `Option<EventHandler<String>>` | `None` | Password field updates (Vue: `update:modelValue`). |
| `on_submit` | `Option<EventHandler<SignInSubmit>>` | `None` | The credential intent (Vue: the `submit` emit). |
| `class` | `String` | `""` | Host class, appended to the card's `.s-auth-card-height` wrapper (Vue falls `attrs.class` through to the root). |

<!-- api:end -->

## Accessibilité

- Les champs d'identifiants vivent dans un vrai `<form class="s-auth-credentials">` dont le gestionnaire de soumission annule le défaut et appelle la garde propre à la carte — presser Entrée dans l'un ou l'autre champ et presser le bouton exécutent le même contrôle, si bien que les deux chemins ne peuvent pas diverger.
- Les deux champs portent des attributs `name` (`signin-username` / `signin-password`) et des jetons `autocomplete` explicites, ce qui permet à un gestionnaire de mots de passe de les remplir correctement ; en mode compte d'abord, l'input de mot de passe n'existe pas du tout, donc un gestionnaire ne se voit jamais proposer un champ que la carte n'enverra pas.
- Le bouton de soumission est un `<button>` natif dont le nom accessible est son libellé visible ; il n'y a pas d'`aria-label` séparé qui pourrait diverger du texte. `disabled` est l'attribut natif, donc l'état occupé le retire de l'ordre de tabulation — l'état en vol arrive aussi par la présentation de chargement du bouton.
- L'en-tête est un `h1` (le titre de la carte) suivi d'un paragraphe facultatif ; les champs ont des substituts mais l'en-tête de coquille ne porte aucun lien `aria-labelledby` vers eux, donc un hôte qui rend plusieurs cartes d'authentification sur une page devrait donner à chacune un `title` distinguable.
- En mode `bare`, le fragment se rend sans aucun en-tête ; le nom accessible du formulaire dépend alors entièrement du balisage propre à l'hôte, et c'est pourquoi [LoginFlow](./login-flow.md) rend l'en-tête au-dessus du corps nu.

## Composants associés

- [LoginFlow](./login-flow.md) — le panneau dont cette carte est le corps d'identifiants ; il monte cette carte en mode `bare` et possède le changement de canal et l'échange d'élévation autour d'elle.
