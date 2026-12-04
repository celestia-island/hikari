---
title: AuthSsoButton Bouton SSO
icon: key-round
component:
  layer: layer1
  group: buttons
  order: 80
  vue: HkAuthSsoButton
---

# AuthSsoButton Bouton SSO

`HkAuthSsoButton` est le bouton de connexion à fournisseur unique pour un écran d'authentification dont tout le canal est une redirection : une grande tuile carrée avec la marque du fournisseur, et le nom du fournisseur bien visible en dessous. La tuile est la cible de clic ; le libellé vit en dehors d'elle pour que la cible reste un carré net et que le nom reste lisible au repos.

- Un formulaire de connexion qui soumet à son propre backend utilise [HkAuthSubmitButton](./auth-submit-button.md).
- Quand plusieurs fournisseurs sont proposés, rendez un bouton par fournisseur côte à côte — ils sont indépendants, pas un groupe.

## Importation

```tsx
import { HkAuthSsoButton } from "@celestia-island/hikari";
```

Ce composant est livré uniquement dans la bibliothèque Vue ; il n'a pas de miroir Rust.

## Une marque de fabrique

`label` est obligatoire : c'est à la fois la légende et le nom accessible du bouton. `icon` est n'importe quel nœud affichable — un SVG de marque, un `<img>`, un composant d'icône. En JSX Vue, les attributs d'un SVG s'écrivent en kebab case (`stroke-width`, pas `strokeWidth`). Le bouton ne parle jamais à un backend et ne bâtit jamais d'URL OAuth : le consommateur possède la redirection et gère `click`.

```hikari tsx
import { HkAuthSsoButton } from "@celestia-island/hikari";

const mark = (
  <svg viewBox="0 0 24 24" width="28" height="28" aria-hidden="true">
    <circle cx="12" cy="12" r="10" fill="#4f46e5" />
    <path
      d="M8 12.5l2.5 2.5L16 9.5"
      fill="none"
      stroke="#ffffff"
      stroke-width="2"
      stroke-linecap="round"
      stroke-linejoin="round"
    />
  </svg>
);

export default () => <HkAuthSsoButton label="Continue with Celestia" icon={mark} />;
```

## Repli et états

Sans `icon`, la tuile montre la première lettre du libellé. `loading` est l'état en vol externe — la redirection a été lancée et la page attend que la navigation arrive — et `disabled` est une garde supplémentaire ; l'un ou l'autre désactive la tuile.

```hikari tsx
import { HkAuthSsoButton } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "24px", alignItems: "flex-start" };

export default () => (
  <div style={row}>
    <HkAuthSsoButton label="Workspace" />
    <HkAuthSsoButton label="Passkey" loading />
    <HkAuthSsoButton label="Recovery code" disabled />
  </div>
);
```

## Interaction

`click` se déclenche sur une pression ou sur Entrée / Espace. L'exemple bascule la tuile dans son état en vol ; un vrai hôte lance la redirection dans le même gestionnaire.

```hikari tsx
import { ref } from "vue";
import { HkAuthSsoButton } from "@celestia-island/hikari";

const mark = (
  <svg viewBox="0 0 24 24" width="28" height="28" aria-hidden="true">
    <circle cx="12" cy="12" r="10" fill="#4f46e5" />
    <path
      d="M8 12.5l2.5 2.5L16 9.5"
      fill="none"
      stroke="#ffffff"
      stroke-width="2"
      stroke-linecap="round"
      stroke-linejoin="round"
    />
  </svg>
);

export default () => {
  const leaving = ref(false);
  return (
    <HkAuthSsoButton
      label="Continue with Celestia"
      icon={mark}
      loading={leaving.value}
      onClick={() => {
        leaving.value = true;
      }}
    />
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
| `icon` | `null` | `undefined` | — |
| `disabled` | `Boolean` | `false` | — |
| `loading` | `Boolean` | `false` | — |

**Événements**

| Événement | Argument |
| --- | --- |
| `click` | — |

<!-- api:end -->

## Accessibilité

- La tuile est un `<button type="button">` dont le nom accessible est `label` ; l'icône est une décoration et devrait porter `aria-hidden`.
- La légende sous la tuile est un nœud de texte séparé, pas une partie du bouton, si bien que le nom n'est pas annoncé deux fois.
- Pendant `loading` ou `disabled`, l'attribut natif `disabled` est posé.

## Composants associés

- [HkAuthSubmitButton](./auth-submit-button.md) — le contrôle de soumission d'un formulaire d'identifiants.
