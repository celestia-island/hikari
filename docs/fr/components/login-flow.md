---
title: Parcours de connexion
icon: log-in
component:
  layer: layer3
  group: auth-identity
  order: 600
  vue: HkLoginFlow
---

# LoginFlow Parcours de connexion

- le corps des identifiants est [HkSignInCard](./sign-in-card.md), monté en mode `bare` pour que le cadre, l'en-tête et les onglets ne se dissolvent jamais quand seul le corps change ;
- le corps du second facteur est [HkMfaVerifyCard](./mfa-verify-card.md), aussi en mode `bare`, portant l'échelle de facteurs annoncée ;
- les canaux `sso` à fournisseur unique comme à plusieurs fournisseurs rendent [HkAuthChannelList](./auth-channel-list.md) — une rangée pleine largeur par destination, jamais des rangées empilées sous un formulaire.

- Recourez-y quand un déploiement connecte les utilisateurs par plus d'une entrée (un compte cloud, un tunnel d'organisation, un fournisseur OAuth) et veut la carte de la famille plutôt qu'un écran de connexion par application.
- Le composant possède **tout le visuel et rien du backend** : aucun endpoint, aucune construction d'URL, aucune politique de facteurs. L'hôte garde son propre client d'authentification et pilote le panneau par props et événements.
- Si la carte est seule — un dialogue de réglages qui redemande un mot de passe, un formulaire d'acceptation d'invitation — montez [HkSignInCard](./sign-in-card.md) toute seule ; la machinerie supplémentaire du flux ne se justifie que quand il y a des canaux ou un second facteur à séquencer.

## Importation

```tsx
import {
  HkLoginFlow,
  type HkLoginChannel,
  type HkLoginCredentialsChannel,
  type HkLoginSsoChannel,
  type HkLoginSsoProvider,
} from "@celestia-island/hikari";
```

`HkLoginFlow` est réservé à Vue : `packages/components/src` ne livre aucun miroir `LoginFlow`, donc le côté Rust n'a pas de pendant dans cette vague (voir la note en fin de page). `HkLoginChannel` est une union discriminée sur `mode` : `"credentials"` prend les champs en forme de carte, `"sso"` prend ceux en forme de rangée plus une liste `providers` facultative.

## Canaux et le groupe segmenté

Une liste de canaux à une seule entrée rend une carte ordinaire sans groupe segmenté — un segment seul se lit comme un commutateur cassé. Deux entrées ou plus rendent le groupe de pastilles au-dessus du corps, et ce groupe est le **seul** commutateur : chaque entrée non primaire est son propre canal, jamais une rangée sous le formulaire. La sélection est contrôlée par `modelValue` ; une pression émet `update:modelValue` avec la clé pressée et le flux ne la change jamais lui-même. Une clé qui ne correspond à aucun canal retombe sur le premier plutôt que de ne rien rendre.

Le libellé du segment vient toujours du vocabulaire propre au panneau, jamais d'un nom d'affichage fourni par le serveur : un `label` explicite, sinon la locale `hikari::loginFlow.channelCloud` / `channelOrg` pour les clés conventionnelles `cloud` / `org`, sinon la clé brute.

```hikari tsx
import { HkLoginFlow, type HkLoginChannel } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "420px" };
const channels: HkLoginChannel[] = [
  {
    key: "cloud",
    mode: "credentials",
    title: "Sign in",
    subtitle: "Continue with your Celestia account",
    usernamePlaceholder: "name@example.com",
    usernameType: "email",
    usernameAutocomplete: "email",
    initialUsername: "ada",
    passwordField: false,
    submitLabel: "Continue",
  },
  {
    key: "org",
    mode: "sso",
    title: "Organization login",
    icon: null,
    buttonLabel: "Continue to your organization",
    href: "https://example.com/oauth/org",
  },
];

export default () => (
  <div style={frame}>
    <HkLoginFlow channels={channels} modelValue="cloud" />
  </div>
);
```

Un canal `credentials` se projette champ par champ sur [HkSignInCard](./sign-in-card.md) : `usernameType`, `usernamePlaceholder`, `usernameAutocomplete`, `submitLabel`, `passwordField` et `disabled` sont transmis, et `account-submit` porte `(channel, username, password)`. `passwordField` vaut **false** par défaut — le compte d'abord est la posture de la famille, donc la carte d'ouverture collecte le nom de compte et le mot de passe se prouve au second facteur comme l'un des facteurs annoncés.

Un canal `sso` rend une rangée par [HkAuthChannelList](./auth-channel-list.md) et émet `sso-click(channel)` ; avec `providers`, il rend une rangée par fournisseur à la place et émet `provider-select(channel, provider)`. Une rangée avec `href` est un vrai lien : l'événement se déclenche d'abord et la navigation n'est pas empêchée.

## Étapes et le corps du second facteur

`step` est l'état d'échelle de l'hôte : `"account"` montre le corps du canal, `"verify"` échange le contenu propre de la carte contre [HkMfaVerifyCard](./mfa-verify-card.md). L'échange est indexé sur l'étape, donc tout le panneau — texte d'en-tête et corps — se fond enchaîné dans un cadre qui ne remonte jamais, et le texte d'en-tête passe au vocabulaire du second facteur (`hkMfaVerifyTitle` / `hkMfaVerifySubtitle`). `verifyTitle` / `verifySubtitle` rembrandent cet en-tête quand le `title` / `subtitle` de l'étape de compte se lirait comme une page de connexion bloquée.

Un canal `credentials` a toujours une seconde étape. Un canal `sso` n'en a par construction aucune — `step="verify"` rend le corps de compte comme filet de sécurité **sauf** si l'hôte passe une table de facteurs, ce qui est la façon dont un déploiement SSO seul gère une passation `mfa_pending`. Avant que l'échelle ne réponde, passez un `verifyFactors` vide ; dès qu'elle répond, la même carte rend le vrai second facteur sur n'importe quel canal.

`verifyFactors` est l'échelle annoncée, `verifyProven` fixe un facteur déjà prouvé pour un compte à deux preuves, `verifyLoading` / `verifyResending` sont les drapeaux en vol, et `passkeyRetryHint` / `verifyShowFactorPicker` sont transmis tels quels. Les événements remontent d'un niveau : `verify(kind, proof)`, `verify-resend`, `verify-back`. `logoSrc` alimente la boîte de logo de l'en-tête.

```hikari tsx
import { HkLoginFlow, type HkLoginChannel } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "420px" };
const channels: HkLoginChannel[] = [
  {
    key: "cloud",
    mode: "credentials",
    title: "Sign in",
    subtitle: "Continue with your Celestia account",
    usernameType: "email",
    initialUsername: "ada",
    passwordField: false,
  },
];

export default () => (
  <div style={frame}>
    <HkLoginFlow
      channels={channels}
      modelValue="cloud"
      step="verify"
      verifyFactors={["totp", "password"]}
      verifyAccountName="ada"
    />
  </div>
);
```

Les deux exemples ci-dessus sont les deux générations du flux. La seconde est ce que l'utilisateur voit après que son nom de compte a été accepté : le même cadre, la même carte, un autre en-tête (« Verify account ») et le sélecteur de facteurs là où reposait le formulaire d'identifiants.

## Une soumission en vol

`loading` est l'état en vol de la soumission des identifiants et il descend dans [HkSignInCard](./sign-in-card.md), qui désactive les deux champs et pilote l'apparence occupée du bouton de soumission — le flux lui-même ne rend aucun indicateur supplémentaire. `initialUsername` est l'amorce du corps des identifiants et elle survit à l'aller-retour compte → vérification → retour : le corps remonte quand l'utilisateur revient, donc le nom tapé voyage par un prop au lieu de mourir avec le corps. Un `initialUsername` par canal supplante l'amorce du flux, ce qui permet à un tunnel d'organisation de démarrer vide pendant que le canal cloud garde le nom mémorisé.

Pour des raisons de focus et de mise en page, le flux floute aussi la génération sortante avant l'un ou l'autre échange : un échange de canal ne floute que le corps échangé (l'onglet activé garde le focus), et un échange d'étape floute tout le panneau, parce que le corps entrant du second facteur réclame lui-même le curseur avec `autofocus`.

```hikari tsx
import { HkLoginFlow, type HkLoginChannel } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "420px" };
const channels: HkLoginChannel[] = [
  { key: "cloud", mode: "credentials", usernameType: "email", initialUsername: "ada", passwordField: false },
  { key: "sso", mode: "sso", icon: null, buttonLabel: "Continue with the central login" },
];

export default () => (
  <div style={frame}>
    <HkLoginFlow channels={channels} modelValue="cloud" loading />
  </div>
);
```

## Une connexion complète

L'exemple interactif est tout le contrat en un seul endroit : l'hôte garde le canal, l'étape et le drapeau en vol ; le panneau rapporte les intentions. `account-submit` est là où l'hôte appelle son propre endpoint d'authentification ; `verify` est là où il prouve le facteur et décide de continuer. Rien dans le flux ne sait ce qu'est un backend.

```hikari tsx
import { HkLoginFlow, type HkLoginChannel, type HkMfaFactor } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";
import { ref } from "vue";

const frame: CSSProperties = { width: "420px" };
const channels: HkLoginChannel[] = [
  { key: "cloud", mode: "credentials", title: "Sign in", initialUsername: "ada", passwordField: false },
  { key: "org", mode: "sso", title: "Organization login", icon: null, buttonLabel: "Continue to your organization" },
];

const channel = ref("cloud");
const step = ref<"account" | "verify">("account");
const pending = ref(false);
const account = ref("");
const factors = ref<string[]>([]);

function begin(_channel: string, username: string, _password: string): void {
  account.value = username;
  factors.value = ["totp"];
  step.value = "verify";
}

function verify(_kind: HkMfaFactor, _proof: string): void {
  pending.value = true;
  step.value = "account";
  pending.value = false;
}

export default () => (
  <div style={frame}>
    <HkLoginFlow
      channels={channels}
      modelValue={channel.value}
      onUpdate:modelValue={(key: string) => { channel.value = key; }}
      step={step.value}
      loading={pending.value}
      initialUsername={account.value}
      verifyFactors={factors.value}
      verifyAccountName={account.value}
      onAccount-submit={begin}
      onVerify={verify}
      onVerify-back={() => { step.value = "account"; }}
    />
  </div>
);
```

`logo` est un slot (la marque de l'en-tête), `top` et `below` se rendent hors du cadre propre à la carte — un avis au-dessus, une ligne légale dessous — et `usernameIcon` / `footer` sont transmis au corps des identifiants seulement quand l'hôte les passe, parce qu'une transmission inconditionnelle occulterait les replis propres au corps.

Une surface extérieure qui possède déjà le cadre — un dialogue hôte montant le flux comme son corps — passe `framed={false}` : la carte conserve sa largeur maximale, son centrage et ses marges intérieures, et ne retire que son propre fond, sa bordure, son rayon, son ombre et ses images clés d'entrée.

**Réservé à Vue.** `HkLoginFlow` n'a aucun jumeau Rust : `packages/components/src` ne porte ni `login_flow.rs` ni `pub fn LoginFlow`, donc un hôte Rust compose le même écran à partir de [SignInCard](./sign-in-card.md) et [MfaVerifyCard](./mfa-verify-card.md) lui-même — les deux miroirs qui existent. Chaque paire d'exemples Rust de cette page est donc absente par fait, pas par omission, et le comportement ci-dessus ne décrit que l'implémentation Vue.

<!-- api:start -->
## API

### Vue

**Propriétés**

| Nom | Type | Défaut | Obligatoire |
| --- | --- | --- | --- |
| `channels` | `asPropType<HkLoginChannel[]>(Array)` | — | ✓ |
| `modelValue` | `String` | — | ✓ |
| `step` | <code>String as PropType&lt;"account" &#124; "verify"&gt;</code> | `"account"` | — |
| `loading` | `Boolean` | `false` | — |
| `logoSrc` | `String` | `undefined` | — |
| `title` | `String` | `undefined` | — |
| `subtitle` | `String` | `undefined` | — |
| `verifyTitle` | `String` | `undefined` | — |
| `verifySubtitle` | `String` | `undefined` | — |
| `initialUsername` | `String` | `""` | — |
| `verifyFactors` | `Array as PropType<readonly string[]>` | `() => []` | — |
| `verifyProven` | `String` | `undefined` | — |
| `verifyAccountName` | `String` | `""` | — |
| `verifyLoading` | `Boolean` | `false` | — |
| `verifyResending` | `Boolean` | `false` | — |
| `passkeyRetryHint` | `String` | `undefined` | — |
| `verifyShowFactorPicker` | `Boolean` | `true` | — |
| `framed` | `Boolean` | `true` | — |

**Événements**

| Événement | Argument |
| --- | --- |
| `update:modelValue` | `string` |
| `account-submit` | `string, string, string` |
| `sso-click` | `string` |
| `provider-select` | `string, string` |
| `verify` | `HkMfaFactor, string` |
| `verify-resend` | — |
| `verify-back` | — |

<!-- api:end -->

## Accessibilité

- Le groupe segmenté est la bande de pastilles de HkTabs : un `tablist` avec navigation aux flèches, et l'onglet activé garde le focus à travers un échange de canal parce que l'échange ne floute que le corps.
- La carte est un seul cadre `<div>` sans `role` propre. Un lecteur d'écran rencontre l'en-tête (`h1.s-auth-title`) puis le formulaire ou l'échelle — aucun repère ne groupe le panneau, donc un hôte qui en a besoin enveloppe le flux dans sa propre région libellée.
- L'échange d'étape floute ce qui, dans le panneau, détenait le focus, puis le corps entrant du second facteur réclame le curseur. Un compte à clé d'accès seule n'a aucun champ de texte, donc le flux focalise l'action de clé d'accès au lieu de laisser le focus sur `<body>`.
- Le texte d'en-tête est dérivé, jamais hérité d'une étape à l'autre : un titre de connexion figé au-dessus d'un corps de second facteur est exactement ce que le vocabulaire de l'étape de vérification existe pour empêcher. Les hôtes qui brandent le panneau devraient passer aussi `verifyTitle` / `verifySubtitle`, pour que les deux générations se lisent comme un seul produit.
- Les rangées de canal sont de vrais éléments `<a>` quand le canal porte un `href`, donc le clic du milieu, le ctrl-clic et les robots fonctionnent ; une rangée désactivée perd son `href` et garde `aria-disabled="true"`, parce qu'une ancre ne peut pas être désactivée nativement.

## Composants associés

- [SignInCard](./sign-in-card.md) — le corps des identifiants derrière chaque canal `credentials`, et la carte que ce panneau monte en mode `bare`.
