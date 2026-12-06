---
title: Liste de canaux d'authentification
icon: rows-2
component:
  layer: layer3
  group: auth-identity
  order: 603
  vue: HkAuthChannelList
  parent: login-flow
---

# AuthChannelList Liste de canaux d'authentification

- Recourez-y partout où une destination est nommée plutôt que devinée : la ligne énonce le nom du canal, là où les petites tuiles d'icônes carrées qu'il remplace cachaient ce nom derrière une infobulle de survol.
- Le contrat du contrôle est le même que le reste du kit d'authentification — la liste ne parle jamais à un backend. L'hôte injecte `methods` et gère `select(key)`, ou donne à une ligne un `href` et laisse la ligne naviguer elle-même.
- Les autres corps de son parent sont [SignInCard](./sign-in-card.md) pour les identifiants et [MfaVerifyCard](./mfa-verify-card.md) pour l'élévation.

## Importation

```tsx
import { HkAuthChannelList, type HkAuthChannelListEntry } from "@celestia-island/hikari";
```

`HkAuthChannelList` n'existe qu'en Vue : `packages/components/src` ne livre aucun miroir `AuthChannelList` ni `pub fn AuthChannelList`, donc le côté Rust de cette page n'a pas de pendant dans cette vague. Une entrée est `{ key, label, icon?, disabled?, href? }`.

## Lignes, noms et marques

Chaque entrée devient une ligne. La marque est un vnode préconstruit facultatif — un SVG de marque, un `<img>`, tout ce que l'hôte rend — et il est `aria-hidden`, si bien qu'une icône manquante laisse le slot vide et que le libellé porte encore la ligne. Le libellé est à la fois le nom visible et le nom accessible de la ligne.

Une ligne sans `href` est un `<button type="button">` : sa pression émet `select(key)` et l'hôte navigue lui-même. Une ligne avec un `href` est un vrai élément `<a>`, si bien que le clic milieu, le ctrl-clic et les robots fonctionnent ; `select(key)` se déclenche d'abord — de façon synchrone, avant que le navigateur ne suive le lien — et la navigation par défaut n'est **pas** empêchée.

```hikari tsx
import { HkAuthChannelList } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", width: "360px" };
const methods = [
  { key: "cloud", label: "Celestia Cloud", href: "https://example.com/oauth/cloud" },
  { key: "github", label: "GitHub", href: "https://example.com/oauth/github" },
  { key: "feishu", label: "Feishu", disabled: true },
];

export default () => (
  <div style={column}>
    <HkAuthChannelList methods={methods} />
  </div>
);
```

La liste est délibérément un habillage simple : une ligne bordée par canal, pilotée par jetons et compatible mode sombre, sans encadrement carré ni révélation au survol. Elle a remplacé les petites tuiles d'icônes comme forme des boutons de destination du parcours de connexion, parce qu'une tuile cache le nom du canal derrière une infobulle et qu'une ligne l'énonce.

## Destinations désactivées

`disabled` sur une entrée met la ligne hors jeu sans la mettre hors de vue — un déploiement peut vouloir montrer que Feishu existe pendant qu'il est encore en cours de câblage. Une ligne bouton désactivée porte l'attribut natif `disabled` ; une ligne *lien* désactivée ne le peut pas (une ancre n'a pas d'état désactivé natif), donc elle perd entièrement son `href` et garde `aria-disabled="true"` pour que l'état soit encore annoncé. Dans les deux cas, le gestionnaire de pression est inerte.

```hikari tsx
import { HkAuthChannelList } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { width: "360px" };
const methods = [
  { key: "passkey", label: "Passkey", disabled: true },
  { key: "totp", label: "Authenticator app", disabled: true },
  { key: "recovery", label: "Recovery code" },
];

export default () => (
  <div style={column}>
    <HkAuthChannelList methods={methods} />
  </div>
);
```

## Une ligne ou plusieurs

La liste est le même composant dans les deux formes, et c'est pourquoi [LoginFlow](./login-flow.md) n'en a pas besoin d'un second. Un canal `sso` à fournisseur unique passe exactement une entrée — la ligne nomme la destination et `sso-click` envoie l'hôte bâtir son URL OAuth. Un canal multi-fournisseurs correspond chaque fournisseur à une entrée et `provider-select` porte `(channel, provider)`.

```hikari tsx
import { HkAuthChannelList } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", width: "360px" };

export default () => (
  <div style={column}>
    <HkAuthChannelList methods={[{ key: "org", label: "Continue to your organization" }]} />
    <HkAuthChannelList
      methods={[
        { key: "github", label: "GitHub" },
        { key: "qq", label: "QQ" },
      ]}
    />
  </div>
);
```

**Vue seulement.** Il n'y a pas de jumeau Rust pour ce composant, donc chaque exemple de cette page est TSX uniquement ; un hôte Rust qui a besoin de la même liste bâtit les lignes lui-même et renvoie à [SignInCard](./sign-in-card.md) et [MfaVerifyCard](./mfa-verify-card.md), qui sont les deux miroirs d'authentification qui existent.

<!-- api:start -->
## API

### Vue

**Propriétés**

| Nom | Type | Défaut | Obligatoire |
| --- | --- | --- | --- |
| `methods` | `Array as () => HkAuthChannelListEntry[]` | — | ✓ |

**Événements**

| Événement | Argument |
| --- | --- |
| `select` | `string` |

<!-- api:end -->

## Accessibilité

- Le nom accessible de chaque ligne est son `label`, posé comme `aria-label` sur le contrôle lui-même, pour que le texte visible et le nom parlé ne puissent pas diverger.
- La marque du fournisseur est enveloppée dans un span `aria-hidden` : un glyphe de marque n'apporte rien au nom, et une ligne sans marque se lit exactement comme une ligne qui en a une.
- Une ligne est un contrôle natif — `<button type="button">` ou un `<a href>` — donc elle est dans l'ordre de tabulation, s'active sur Entrée et Espace (le bouton) ou Entrée (le lien), et s'ouvre dans un nouvel onglet par les gestes de lien propres au navigateur.
- Une ligne désactivée est soit nativement `disabled` (bouton), soit dépourvue de `href` avec `aria-disabled="true"` (lien) ; dans les deux formes la pression est inerte mais la ligne reste lisible, si bien que l'état est annoncé plutôt que de signifier que la ligne a disparu.
- La liste est une simple colonne de contrôles, pas un `role="list"` : il n'y a aucune sémantique de liste à annoncer, ce qui est correct ici — les lignes sont des alternatives, pas une séquence, et un utilisateur de lecteur d'écran qui les parcourt à la tabulation entend une destination après l'autre.

## Composants associés

- [LoginFlow](./login-flow.md) — le panneau qui rend cette liste pour chaque canal `sso`, à fournisseur unique comme multi-fournisseurs.
