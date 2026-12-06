---
title: Carte de vérification MFA
icon: shield-user
component:
  layer: layer3
  group: auth-identity
  order: 602
  vue: HkMfaVerifyCard
  rust: MfaVerifyCard
  parent: login-flow
---

# MfaVerifyCard Carte de vérification MFA

- Montez-la seule quand la surface possède son propre cadre, ou passez `bare` quand un cadre d'hôte existe déjà ; [LoginFlow](./login-flow.md) utilise la forme nue pour que la carte autour ne se dissolve jamais.
- La carte pilote les seconds facteurs qu'un backend annonce ; le premier relève de [SignInCard](./sign-in-card.md), et une liste de destinations de connexion alternatives est [AuthChannelList](./auth-channel-list.md).
- Distincte de la carte de compte : elle prouve un facteur, jamais un nom et un mot de passe, et elle ne garde aucune connaissance du backend.

## Importation

```tsx
import { HkMfaVerifyCard, type HkMfaFactor } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // MfaVerifyCard, MfaProof, MfaStep
use hikari_components::prelude::*; // MfaVerifyCardProps, rsx!, VNode
```

La forme Rust est une fonction ordinaire, `MfaVerifyCard(MfaVerifyCardProps { … })`. `factors` est une liste de genres annoncés ; `HkMfaFactor` est l'union `"passkey" | "totp" | "sms" | "password"`, et côté Rust les mêmes slots sont `MfaStep::{Otp, Recovery}`.

## Le sélecteur de facteurs et le champ de preuve

`factors` est l'échelle annoncée. Les genres inconnus sont filtrés, et la carte choisit son facteur de départ dans l'ordre de l'échelle — passkey, puis TOTP, puis SMS, puis mot de passe — pour qu'un facteur résistant au hameçonnage mène toujours quand il en existe un. Une liste vide rend une carte sans sélecteur plutôt qu'une carte morte, et `showFactorPicker={false}` est le bon choix quand le déploiement n'annonce qu'un seul facteur : un sélecteur à une option au-dessus du champ est de la décoration.

`passkey` prouve avec une chaîne vide (la cérémonie WebAuthn est celle de l'hôte, et elle reste côté consommateur) ; `totp` et `sms` sont des rangées de code à six cellules, et `sms` reçoit en plus la forme séparée 3+3 et l'action de renvoi ; `password` est un champ texte, délibérément en dernier — le choix de repli, jamais le défaut surligné quand quelque chose de plus fort existe. La soumission est bloquée tant que la preuve rognée n'atteint pas six caractères, et la garde bloque aussi pendant `loading` ou `disabled`.

```hikari tsx
import { HkMfaVerifyCard } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "24px", width: "380px" };

export default () => (
  <div style={frame}>
    <HkMfaVerifyCard factors={["passkey", "totp", "sms", "password"]} accountName="ada" />
    <HkMfaVerifyCard factors={["sms"]} accountName="ada" showFactorPicker={false} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:24px;width:380px",
        MfaVerifyCard {
            step: MfaStep::Otp,
            account_name: "ada".to_string(),
        }
        MfaVerifyCard {
            step: MfaStep::Otp,
            sms: true,
            account_name: "ada".to_string(),
            code: "123456".to_string(),
        }
    }
}
```

Le sélecteur du miroir offre ses deux étapes sous leurs propres libellés localisés (`Verification code` / `Recovery code`), avec les glyphes `ClockOutline` et `FileEdit` tenant lieu de `KeyRound` et `FilePenLine` de Vue ; `sms` sur la carte Rust porte le séparateur et la rangée de renvoi exactement comme la branche `sms` de Vue. Le squelette ci-dessous montre comment la carte Vue dérive son propre texte d'en-tête — et pourquoi la formulation du sélecteur de facteurs fait partie du contrat :

```hikari tsx
import { HkMfaVerifyCard } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "380px" };

export default () => (
  <div style={frame}>
    <HkMfaVerifyCard
      factors={["totp"]}
      accountName="ada"
      title="One more step"
      subtitle="Open your authenticator app and enter the code"
    />
  </div>
);
```

```hikari rust
rsx! {
    MfaVerifyCard {
        step: MfaStep::Otp,
        account_name: "ada".to_string(),
        title: Some("One more step".to_string()),
        subtitle: Some("Open your authenticator app and enter the code".to_string()),
    }
}
```

Les surcharges `title` / `subtitle` l'emportent telles quelles sur la copie dérivée, et côté Rust une surcharge présente est utilisée telle quelle même quand c'est une chaîne vide. La rangée d'en-tête du miroir est celle d'`AuthCard`, la même que rend [SignInCard](./sign-in-card.md).

## Erreurs, renvoi et le flux à deux preuves

La carte n'a **aucun prop d'erreur propre** : côté Vue la seule surface d'avis est `passkeyRetryHint`, une alerte d'avertissement sous l'action de clé d'accès (une cérémonie échouée qui suggère les autres entrées du sélecteur). Un code rejeté est à rendre par l'hôte — écrivez le message au-dessus de la carte ou dans la bannière propre à l'hôte, puis appelez le `clearProof()` exposé par la carte pour que la tentative suivante parte d'un champ vide. `resending` échange le libellé de renvoi (branche SMS seulement) contre le verbe d'occupation.

Les comptes à deux preuves passent `proven` : le genre prouvé porte la marque de succès, ne peut pas être re-sélectionné, et le titre et le sous-titre dérivés de la carte passent à la formulation « one more verification ».

```hikari tsx
import { HkMfaVerifyCard } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "24px", width: "380px" };

export default () => (
  <div style={frame}>
    <HkMfaVerifyCard factors={["totp", "sms"]} accountName="ada" passkeyRetryHint="Your authenticator did not respond — try another method" />
    <HkMfaVerifyCard factors={["totp", "sms"]} proven="totp" accountName="ada" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:24px;width:380px",
        MfaVerifyCard {
            step: MfaStep::Otp,
            account_name: "ada".to_string(),
            error_code: Some("invalid_code".to_string()),
        }
        MfaVerifyCard {
            step: MfaStep::Otp,
            account_name: "ada".to_string(),
            resending: true,
            resend_remaining: Some(30),
        }
    }
}
```

`[D]` Les deux formes diffèrent sur l'endroit où un rejet est rendu. Le miroir possède une bande d'erreur : texte d'hôte par `error` (qui l'emporte) ou code serveur par `error_code`, projeté avec indulgence — `invalid_code`, `invalid-code` et `INVALID_CODE` nomment tous le même échec — sur code invalide, expiré, limité en débit, verrouillé, réseau et un fourre-tout, pour qu'un rejet ne soit jamais muet. Vue n'a aucune telle bande ; son seul avis est l'avertissement de clé d'accès ci-dessus.

`[D]` Elles diffèrent aussi sur ce que la seconde carte peut dire. Vue fixe le facteur déjà prouvé avec `proven` ; le miroir modélise la même idée comme une machine à deux étapes — le code de récupération *est* la preuve de repli — donc il n'a ni prop `proven`, ni formulation d'étape deux, ni marque de succès. Le refroidissement de renvoi est piloté par l'hôte côté Rust : il n'y a aucun minuteur dans un composant sans état, donc la carte prend `resend_remaining` comme nombre contrôlé et ne fait que le mettre en forme (`Resend in 30s`), et c'est l'hôte qui le décrémente.

La carte ne garde **aucun** état interne côté Rust, ce qui est l'autre moitié du compromis. Vue possède le facteur sélectionné et les deux champs de preuve et expose `clearProof()` / `focusPassword()` / `selectedFactor()` par la ref du composant ; le miroir prend `step`, `code` et `recovery_code` comme props et rapporte chaque changement (`on_step_change`, `on_code_change`, `on_recovery_change`), si bien que vider une preuve rejetée est une écriture de prop plutôt qu'un appel de ref, et `autofocus` est abandonné faute d'opération de focus.

## Un corps nu dans un cadre d'hôte

`bare` ne rend que le corps du second facteur — sélecteur, bande d'erreur, champ de preuve, soumission et retour — sans cadre de carte ni en-tête. [LoginFlow](./login-flow.md) est le consommateur qui en a besoin : son passage compte → vérification est un échange dans une seule carte, donc le texte d'en-tête vient de l'hôte et le cadre reste en place. Le corps se rend comme un fragment pour que le bloc `.s-auth-form` de l'hôte garde la main sur le rythme de colonne, et `bare` est lu une fois à la mise en place — basculez-le en remontant.

```hikari tsx
import { HkMfaVerifyCard } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const shell: CSSProperties = {
  width: "380px",
  padding: "24px",
  borderRadius: "16px",
  border: "1px solid rgba(127,127,127,0.25)",
  display: "grid",
  gap: "16px",
};

export default () => (
  <div style={shell}>
    <h2 style={{ margin: 0, fontSize: "18px" }}>Verify account</h2>
    <HkMfaVerifyCard bare factors={["totp", "password"]} accountName="ada" autofocus />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:380px;padding:24px;border-radius:16px;border:1px solid rgba(127,127,127,0.25);display:grid;gap:16px",
        h2 { style: "margin:0;font-size:18px", "Verify account" }
        MfaVerifyCard {
            step: MfaStep::Otp,
            account_name: "ada".to_string(),
            code: "123456".to_string(),
            on_back: Some(event_handler(move |_unit: ()| {})),
        }
    }
}
```

`[D]` Il n'y a pas de commutateur `bare` dans le miroir : il compose toujours `AuthCard`, donc la carte Rust de cette paire apporte son propre en-tête dans la boîte de l'hôte tandis que le corps Vue ne le fait pas. Le rappel Rust ci-dessus est attaché pour montrer la forme du câblage — `on_back` reçoit un événement unité — et la capture qu'il produit ne l'exécute jamais.

`autofocus` focalise le facteur **sur scène** au montage de la carte et à chaque changement de sélection : le champ de preuve pour les branches code et mot de passe, l'action de clé d'accès pour une branche sans aucun champ. Cela existe parce qu'une carte qui ne focalisait que ses champs texte laissait le curseur sur `<body>` pour un compte à clé d'accès seule, et qu'un hôte qui échangeait cette carte contre un autre corps n'avait alors nulle part où remettre le focus.

<!-- api:start -->
## API

### Vue

**Propriétés**

| Nom | Type | Défaut | Obligatoire |
| --- | --- | --- | --- |
| `factors` | `Array as PropType<readonly string[]>` | `() => []` | — |
| `proven` | `String` | `undefined` | — |
| `accountName` | `String` | `""` | — |
| `title` | `String` | `undefined` | — |
| `subtitle` | `String` | `undefined` | — |
| `logoSrc` | `String` | `undefined` | — |
| `loading` | `Boolean` | `false` | — |
| `disabled` | `Boolean` | `false` | — |
| `resending` | `Boolean` | `false` | — |
| `passkeyRetryHint` | `String` | `undefined` | — |
| `autofocus` | `Boolean` | `false` | — |
| `showFactorPicker` | `Boolean` | `true` | — |
| `bare` | `Boolean` | `false` | — |

**Événements**

| Événement | Argument |
| --- | --- |
| `verify` | `HkMfaFactor, string` |
| `resend` | — |
| `back` | — |

### Rust

**Propriétés** — `MfaVerifyCard`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `step` | `MfaStep` | `MfaStep::Otp` | The proof on stage (Vue: the local `selected` ref, controlled here). |
| `code` | `String` | `""` | The OTP code (Vue: `code`). |
| `recovery_code` | `String` | `""` | The recovery code (Vue owns this in `password` for its non-code arm). |
| `account_name` | `String` | `""` | The account being verified — drives the "verifying {name}" subtitle (Vue: `accountName`). |
| `title` | `Option<String>` | `None` | Title override; unset keeps the bundle's verify wording. |
| `subtitle` | `Option<String>` | `None` | Subtitle override; unset keeps the account-aware derivation. |
| `logo` | `Option<Element>` | `None` | Card header logo (Vue: the `logo` slot — see the `logoSrc` delta). |
| `sms` | `bool` | `false` | The SMS arm of the OTP step: the separated 3+3 cell shape, the SMS hint and the resend row (Vue: `selected === "sms"`). |
| `loading` | `bool` | `false` | External in-flight state; disables the actions and the proof field. |
| `disabled` | `bool` | `false` | Extra guard on top of the in-flight checks. |
| `resending` | `bool` | `false` | In-flight state of the resend action (swaps its label for the busy verb, exactly like Vue). |
| `resend_remaining` | `Option<u32>` | `None` | Seconds left on the resend cooldown (the wave's controlled countdown: `Some(0)` / `None` mean "ready", any `> 0` blocks the press). |
| `error` | `Option<String>` | `None` | Host-localized error text; wins over `MfaVerifyCardProps::error_code`. |
| `error_code` | `Option<String>` | `None` | The server's rejection code, mapped through `mfa_error_from_code`. |
| `on_verify` | `Option<EventHandler<MfaProof>>` | `None` | The user asks to prove the active step (Vue: the `verify` emit). |
| `on_step_change` | `Option<EventHandler<MfaStep>>` | `None` | The picker moved to another step (Vue: `update:modelValue`). |
| `on_code_change` | `Option<EventHandler<String>>` | `None` | The OTP code changed (Vue: `update:modelValue` on the OtpInput). |
| `on_recovery_change` | `Option<EventHandler<String>>` | `None` | The recovery code changed. |
| `on_resend` | `Option<EventHandler<()>>` | `None` | SMS resend requested (only wired on the `sms` arm). |
| `on_back` | `Option<EventHandler<()>>` | `None` | Abandon the step-up (Vue: the `back` emit). |

<!-- api:end -->

## Accessibilité

- Le sélecteur est un groupe d'icônes en mode curseur : `role="radiogroup"` avec un `aria-label` pris du titre de la carte, et chaque entrée est un bouton `role="radio"` portant `aria-checked`, `data-key` et son `aria-label` localisé — le glyphe est de la décoration en `aria-hidden`, donc le libellé est tout le nom.
- La rangée de code est un `role="group"` nommé « Verification code » dont les cellules sont individuellement libellées « Digit 1 » … « Digit 6 », et l'indication sous la rangée est câblée par `aria-describedby` — un lecteur d'écran entend la rangée, la position et l'instruction, dans cet ordre.
- La bande d'erreur est `role="alert"`, donc une preuve rejetée est annoncée sans déplacer le focus ; le glyphe dedans est décoratif.
- `disabled` et l'état en vol atteignent le champ de preuve et la soumission ; le sélecteur reste vivant pendant le chargement, dans les deux formes, pour qu'un utilisateur qui a choisi le mauvais facteur puisse encore changer.
- `autofocus` existe pour le chemin clavier : après un échange d'étape, le corps entrant réclame le curseur (champ, ou action de clé d'accès) au lieu de le laisser sur `<body>`.
- La branche clé d'accès rend l'action sans champ texte ; son nom accessible vient du libellé de facteur localisé, pas du glyphe.

## Composants associés

- [LoginFlow](./login-flow.md) — le panneau dont cette carte est le corps du second facteur ; il dérive le texte d'en-tête et descend l'échelle.
