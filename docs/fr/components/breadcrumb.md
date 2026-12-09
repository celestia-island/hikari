---
title: Fil d'Ariane
icon: route
component:
  layer: layer2
  group: navigation
  order: 10
  vue: HkBreadcrumb
---

# Breadcrumb Fil d'Ariane

`HkBreadcrumb` est la trace en haut d'une page : une liste de libellés dont chaque élément sauf le dernier est un lien de retour dans la hiérarchie, et dont le dernier nomme la page sur laquelle se trouve le lecteur. Il rend un `<nav>` enveloppant une liste ordonnée, pour que la trace soit un repère et que la profondeur soit dans le balisage plutôt que seulement dans la mise en page.

- La trace décrit une position dans une hiérarchie — espace de travail, puis groupe, puis enregistrement. Pour la pile de surcouches ouvertes, la bande qui liste la chaîne des fenêtres est [ModalBreadcrumb](./modal-breadcrumb.md), pas ce composant.
- Dans une page qui a déjà plusieurs panneaux pairs, basculer entre eux est une bande d'onglets, pas une trace : une miette pointe vers un ancêtre, un onglet vers un pair.
- Cette page n'existe qu'en Vue. La crate Rust ne livre aucun miroir de `HkBreadcrumb` ; son propre `Breadcrumb` est un composant natif de la crate Rust (l'original d'avant le miroir), documenté sur [Breadcrumb (Rust)](./breadcrumb-rust.md), et ce n'est pas une traduction de celui-ci.

## Importation

```tsx
import { HkBreadcrumb } from "@celestia-island/hikari";
```

## Éléments

`items` est obligatoire : un tableau de `{ label, to? }`. Un élément sans `to` se rend comme un `<span>` au lieu d'un `<a>`, pour qu'une trace puisse nommer un niveau intermédiaire qui n'a pas de page propre sans prétendre qu'il est un lien — et la feuille de style ne donne le curseur pointeur, le remplissage au survol et le retour à la pression qu'aux miettes qui sont réellement des liens (`&[href]`), donc un span mort ne se lit jamais comme un lien cassé.

```hikari tsx
import { HkBreadcrumb } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px" };

export default () => (
  <div style={column}>
    <HkBreadcrumb
      items={[
        { label: "Workspace", to: "/w/acme" },
        { label: "Reports", to: "/w/acme/reports" },
        { label: "Nightly export" },
      ]}
    />
    <HkBreadcrumb
      items={[
        { label: "Workspace", to: "/w/acme" },
        { label: "Archive" },
        { label: "Nightly export" },
      ]}
    />
  </div>
);
```

## Tailles

`size` choisit l'un de trois paliers — `sm`, `md` (par défaut) et `lg` — qui règlent ensemble la taille de police, l'écart entre les miettes, la marge intérieure de la miette et la taille du chevron. La taille ne change que l'échelle ; la structure et l'ordre des éléments sont identiques dans les trois, et il n'y a pas de règle `md` séparée parce que `md` *est* le rythme de base.

```hikari tsx
import { HkBreadcrumb } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const trail = [
  { label: "Workspace", to: "/w/acme" },
  { label: "Settings", to: "/w/acme/settings" },
  { label: "Members" },
];
const column: CSSProperties = { display: "grid", gap: "16px" };

export default () => (
  <div style={column}>
    <HkBreadcrumb items={trail} size="sm" />
    <HkBreadcrumb items={trail} />
    <HkBreadcrumb items={trail} size="lg" />
  </div>
);
```

## La miette courante et le séparateur

Le dernier élément est le courant : la feuille de style le remonte à la couleur de texte primaire, lui donne une graisse moyenne et une lueur douce, et le rend non interactif (aucun événement de pointeur), même quand il porte un `to`. Une trace peut donc écrire sa dernière entrée exactement comme les autres ; elle se lit comme la page plutôt que comme un lien.

`separator` est déclaré comme prop de chaîne, mais le composant ne le lit jamais : le chevron entre les miettes est un balisage lucide fixe, dessiné entre chaque paire et miré sous `[dir="rtl"]`. Passer une chaîne ne change rien, donc un autre séparateur n'est simplement pas disponible par ce composant — enveloppez la trace, ou rendez votre propre liste, quand le séparateur doit différer.

```hikari tsx
import { HkBreadcrumb } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px" };

export default () => (
  <div style={column}>
    <HkBreadcrumb
      items={[
        { label: "Workspace", to: "/w/acme" },
        { label: "Billing", to: "/w/acme/billing" },
        { label: "Invoices" },
      ]}
      separator="›"
    />
    <HkBreadcrumb
      items={[
        { label: "Workspace", to: "/w/acme" },
        { label: "Billing", to: "/w/acme/billing" },
        { label: "Invoices" },
      ]}
    />
  </div>
);
```

Les deux traces ci-dessus rendent le même chevron : la valeur `separator` n'est pas utilisée.

<!-- api:start -->
## API

### Vue

**Propriétés**

| Nom | Type | Défaut | Obligatoire |
| --- | --- | --- | --- |
| `items` | `Array as PropType<{ label: string; to?: string }[]>` | — | ✓ |
| `separator` | `String` | — | — |
| `size` | <code>String as PropType&lt;"sm" &#124; "md" &#124; "lg"&gt;</code> | `"md"` | — |

<!-- api:end -->

## Accessibilité

- La racine est un `<nav>`, qui est un repère, nommé depuis la table de traduction de la bibliothèque (`hikari::breadcrumb.label`, en anglais « Breadcrumb »). Le nom n'est pas réglable par instance, si bien qu'un document à plusieurs traces obtient plusieurs repères du même nom.
- Les éléments forment une liste ordonnée, donc la profondeur est disponible aux technologies d'assistance au lieu d'être suggérée par les chevrons.
- La miette courante est un `<span>`, pas un lien, et elle ne porte aucun `aria-current`. Elle se lit comme un libellé ordinaire : rien n'indique à un utilisateur de lecteur d'écran que cette miette nomme la page où il se trouve. Quand cette distinction compte, nommez aussi la page dans le titre environnant.
- Seuls les liens de miette sont focalisables, et la feuille de style dessine le double anneau de focus de la bibliothèque pour `:focus-visible`. Les chevrons sont des glyphes décoratifs et n'ajoutent aucune étape de focus.
- La liste se coupe à la ligne (`flex-wrap`), pour qu'un long chemin reste lisible dans une colonne étroite au lieu de déborder ; une trace coupée se lit dans le même ordre, de haut en bas.

## Composants associés

- [NavItem](./nav-item.md) — une ligne de destination unique ; la navigation verticale au-dessus de laquelle une trace se place habituellement.
- [NavSidebar](./nav-sidebar.md) — une bande de navigation entière bâtie avec ces lignes.
- [ModalBreadcrumb](./modal-breadcrumb.md) — la bande centrée qui liste une pile de fenêtres ouvertes.
- [Sidebar](./sidebar.md) — le panneau défilant pour une longue hiérarchie, quand la trace doit montrer la profondeur plutôt qu'un seul chemin.
