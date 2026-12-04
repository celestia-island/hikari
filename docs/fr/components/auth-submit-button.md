---
title: AuthSubmitButton Bouton de soumission
icon: circle-arrow-right
component:
  layer: layer1
  group: buttons
  order: 70
  vue: HkAuthSubmitButton
  rust: AuthSubmitButton
---

# AuthSubmitButton Bouton de soumission

`HkAuthSubmitButton` est le contrôle de soumission d'un formulaire de connexion ou d'inscription : un [Button](./button.md) au niveau du bloc qui exécute le cycle de vie du défi d'authentification pour l'hôte et montre jusqu'où il est allé. Une pression demande au backend un défi de preuve de travail, le résout, obtient un jeton de captcha quand le flux en a besoin, et remet enfin le contexte assemblé à `doSubmit`. Pendant ce temps, le bouton montre son apparence de chargement — un indicateur à côté de la légende — et un échec s'affiche comme une ligne d'erreur sous le bouton.

- Une soumission de formulaire ordinaire qui n'a besoin de rien de tout cela est un [Button](./button.md) avec `type="submit"`.
- Une redirection à fournisseur unique a son propre contrôle, [HkAuthSsoButton](./auth-sso-button.md).

## Importation

```tsx
import { HkAuthSubmitButton } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // AuthSubmitButton, ButtonSize, ButtonVariant
use hikari_components::prelude::*; // rsx!, VNode
```

## États

`label` est obligatoire. `loading` est le drapeau en vol propre à l'hôte ; `disabled` verrouille le bouton en plus du verrou d'occupation intégré ; `error` rend la ligne sous le bouton. Le miroir Rust prend les trois mêmes props ; ce qu'il ne prend pas, c'est le cycle de vie — voir les notes ci-dessous.

```hikari tsx
import { HkAuthSubmitButton } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "flex", flexDirection: "column", gap: "16px", maxWidth: "320px" };
const noop = async () => {};

export default () => (
  <div style={column}>
    <HkAuthSubmitButton label="Sign in" block doSubmit={noop} />
    <HkAuthSubmitButton label="Sign in" block loading doSubmit={noop} />
    <HkAuthSubmitButton label="Sign in" block disabled doSubmit={noop} />
    <HkAuthSubmitButton label="Sign in" block error="Invalid credentials" doSubmit={noop} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;flex-direction:column;gap:16px;max-width:320px",
        AuthSubmitButton { label: Some("Sign in".to_string()), block: true }
        AuthSubmitButton { label: Some("Sign in".to_string()), block: true, loading: true }
        AuthSubmitButton { label: Some("Sign in".to_string()), block: true, disabled: true }
        AuthSubmitButton { label: Some("Sign in".to_string()), block: true, error: Some("Invalid credentials".to_string()) }
    }
}
```

## Taille et variante

Sans `block`, le bouton garde sa largeur naturelle. `size` et `variant` sont ceux du bouton sous-jacent ; la forme Rust accepte le jeu complet de variantes de bouton.

```hikari tsx
import { HkAuthSubmitButton } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "16px", alignItems: "center", flexWrap: "wrap" };
const noop = async () => {};

export default () => (
  <div style={row}>
    <HkAuthSubmitButton label="Continue" doSubmit={noop} />
    <HkAuthSubmitButton label="Continue" size="lg" doSubmit={noop} />
    <HkAuthSubmitButton label="Continue" variant="secondary" doSubmit={noop} />
    <HkAuthSubmitButton label="Continue" variant="ghost" size="sm" doSubmit={noop} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:16px;align-items:center;flex-wrap:wrap",
        AuthSubmitButton { label: Some("Continue".to_string()) }
        AuthSubmitButton { label: Some("Continue".to_string()), size: ButtonSize::Lg }
        AuthSubmitButton { label: Some("Continue".to_string()), variant: ButtonVariant::Secondary }
        AuthSubmitButton { label: Some("Continue".to_string()), variant: ButtonVariant::Ghost, size: ButtonSize::Sm }
    }
}
```

## Interaction

`doSubmit` est obligatoire et marque la fin du cycle de vie. `onGetChallenge` renvoie le défi de preuve de travail ou `null` pour le sauter ; `solver` remplace le solveur intégré ; `onCaptcha` renvoie un jeton ou `null`. `solvingLabel` remplace la légende pendant que le défi se résout — par défaut la légende reste et un indicateur apparaît à côté. Tout ce qui lève est rapporté par l'événement `error`. L'exemple exécute tout le cycle avec un petit défi ; une capture Rust ne peut pas y participer, parce qu'une capture n'exécute jamais de gestionnaire.

```hikari tsx
import { ref } from "vue";
import { HkAuthSubmitButton } from "@celestia-island/hikari";

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

export default () => {
  const error = ref<string>();
  const signedIn = ref(false);
  return (
    <div style={{ maxWidth: "320px" }}>
      <HkAuthSubmitButton
        label="Sign in"
        block
        solvingLabel="Solving the challenge…"
        error={error.value}
        onGetChallenge={async () => ({ seed: "docs-demo", bits: 8 })}
        doSubmit={async () => {
          await wait(400);
          signedIn.value = true;
        }}
        onError={(message) => {
          error.value = message;
        }}
      />
      <p>{signedIn.value ? "Signed in." : "Not signed in yet."}</p>
    </div>
  );
};
```

<!-- api:start -->
## API

### Vue

**Propriétés**

| Nom | Type | Défaut | Obligatoire |
| --- | --- | --- | --- |
| `label` | `String` | — | ✓ |
| `solvingLabel` | `String` | `undefined` | — |
| `loading` | `Boolean` | `false` | — |
| `disabled` | `Boolean` | `false` | — |
| `error` | `String` | `undefined` | — |
| `block` | `Boolean` | `false` | — |
| `size` | <code>String as () =&gt; "sm" &#124; "md" &#124; "lg"</code> | `"md"` | — |
| `variant` | <code>String as () =&gt; "primary" &#124; "secondary" &#124; "ghost"</code> | `"primary"` | — |
| `onGetChallenge` | <code>Function as PropType&lt;() =&gt; Promise&lt;PowChallenge &#124; null&gt;&gt;</code> | `undefined` | — |
| `solver` | `Function as PropType<(c: PowChallenge) => Promise<number>>` | `undefined` | — |
| `onCaptcha` | <code>Function as PropType&lt;() =&gt; Promise&lt;string &#124; null&gt;&gt;</code> | `undefined` | — |
| `doSubmit` | `Function as PropType<(ctx: AuthSubmitContext) => Promise<void>>` | — | ✓ |

**Événements**

| Événement | Argument |
| --- | --- |
| `error` | `string` |

### Rust

**Propriétés** — `AuthSubmitButton`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `label` | `Option<String>` | `None` | Submit caption (Vue: `label`, required); `None` uses the locale string. |
| `solving_label` | `Option<String>` | `None` | Caption shown while the challenge is being solved (Vue: `solvingLabel`). |
| `loading` | `bool` | `false` | External in-flight state (the consumer's request/in-flight flag). |
| `solving` | `bool` | `false` | In-component challenge state — Vue's local `solving` ref, promoted to a controlled prop (see the file header delta). |
| `disabled` | `bool` | `false` | Extra guard on top of the built-in busy lock. |
| `error` | `Option<String>` | `None` | Failure message rendered under the button (Vue: `error`). |
| `block` | `bool` | `false` | Full-width presentation (Vue: `block`). |
| `size` | `ButtonSize` | `ButtonSize::Md` | Button size step (Vue: <code>"sm" &#124; "md" &#124; "lg"</code>, default `md`). |
| `variant` | `ButtonVariant` | `ButtonVariant::Primary` | Button voice (Vue: <code>"primary" &#124; "secondary" &#124; "ghost"</code>, default `primary`). |
| `on_submit` | `Option<EventHandler<()>>` | `None` | The click intent — Vue's `doSubmit` entry point (the challenge lifecycle itself is host-owned; see the file header delta). |
| `class` | `String` | `""` | Host class, appended to the `.s-auth-submit` wrapper (Vue falls `attrs.class` through to the root element). |

<!-- api:end -->

## Notes

- Le miroir Rust ne tient aucun état (le contrat d'état du registre) : `solving` est un prop que l'hôte bascule pendant que son propre travail de défi tourne, et les quatre fonctions de rappel se replient en une seule intention de clic, `on_submit`. L'apparence d'occupation est identique — `loading || solving`.
- Dans la forme Rust, `label` est facultatif et retombe sur la chaîne de locale ; en Vue il est obligatoire.
- Une seconde pression pendant que le bouton est occupé est abandonnée ; elle ne met pas un autre tour en file.

## Accessibilité

- Le bouton hérite du comportement du bouton : un vrai `<button>`, `aria-busy` et l'attribut natif `disabled` pendant l'occupation.
- La ligne d'erreur est un paragraphe ordinaire sous le bouton. Faites-la lire par une région live ou associez-la explicitement (`aria-describedby`) dans le formulaire environnant quand le flux l'exige.

## Composants associés

- [Button](./button.md) — le bouton en dessous.
- [HkAuthSsoButton](./auth-sso-button.md) — un déclencheur de redirection à fournisseur unique.
