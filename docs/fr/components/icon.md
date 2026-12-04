---
title: Icon Icône
icon: sparkle
component:
  layer: layer1
  group: typography
  order: 10
  vue: HkIcon
---

# Icon Icône

`HkIcon` dessine un glyphe du registre lucide propre à la bibliothèque à l'intérieur d'un `span.hk-icon`. Il existe pour que le reste du système de design puisse demander un glyphe **par nom** — une chaîne qu'un hôte peut transporter dans des données, de l'i18n ou un thème — sans importer un composant par icône. C'est la primitive de glyphe : boutons, puces, étiquettes, pastilles et états vides y recourent plutôt que de dessiner leur propre `<svg>`.

- Un glyphe dans une zone de clic en forme de bouton est un [HkIconButton](./icon-button.md), pas une icône avec un gestionnaire de clic.
- Un glyphe dans une petite capsule teintée qui se lit comme un jeton est un [HkIconChip](./icon-chip.md).
- La marque de marque est le [Logo](./logo.md) ; `HkIcon` n'a aucune ressource de marque.
- Un glyphe ne peut pas être décrit par des mots à lui seul : il a toujours besoin d'un libellé voisin, d'un bouton, ou d'un `aria-label` explicite sur son hôte.

## Importation

```tsx
import { HkIcon } from "@celestia-island/hikari";
```

Le nom Vue est exporté à la fois comme `HkIcon` et comme l'alias court `HIcon` ; les exemples utilisent `HkIcon`. Le composant rend un `<span>` qui enveloppe le composant lucide, si bien que le nom accessible d'un glyphe décoratif n'est le travail de personne — voir [Accessibilité](#accessibility).

## Tailles

`size` est un ensemble fermé de sept échelons — `16`, `20` (par défaut), `24`, `32`, `40`, `48`, `64` — et chacun est une règle de feuille de style (`hk-icon-16` … `hk-icon-64`) plutôt qu'une largeur en ligne. Le glyphe s'échelonne avec la boîte ; le dessin lui-même utilise `currentColor`, si bien que l'icône hérite son encre du texte environnant sauf si `color` dit le contraire.

```hikari tsx
import { HkIcon } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "16px", alignItems: "center", flexWrap: "wrap" };

export default () => (
  <div style={row}>
    <HkIcon name="Sparkles" size={16} />
    <HkIcon name="Sparkles" size={20} />
    <HkIcon name="Sparkles" size={24} />
    <HkIcon name="Sparkles" size={32} />
    <HkIcon name="Sparkles" size={40} />
    <HkIcon name="Sparkles" size={48} />
    <HkIcon name="Sparkles" size={64} />
  </div>
);
```

## Teintes de couleur

`color` nomme l'une des sept teintes du thème — `primary`, `secondary`, `accent`, `success`, `warning`, `danger`, `muted` — et ajoute `hk-icon-{tone}`, qui lit la variable de couleur de la palette. Laissez-la absente et le glyphe garde `currentColor` : la valeur par défaut d'un glyphe qui chevauche du texte ou un bouton coloré.

```hikari tsx
import { HkIcon } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "16px", alignItems: "center", flexWrap: "wrap" };
const column: CSSProperties = { display: "grid", gap: "8px", justifyItems: "center" };

export default () => (
  <div style={row}>
    <div style={column}>
      <HkIcon name="CheckCircle2" size={24} color="success" />
      <HkIcon name="AlertCircle" size={24} color="warning" />
      <HkIcon name="AlertTriangle" size={24} color="danger" />
    </div>
    <div style={column}>
      <HkIcon name="Info" size={24} color="primary" />
      <HkIcon name="Star" size={24} color="accent" />
      <HkIcon name="Clock" size={24} color="muted" />
    </div>
    <div style={column}>
      <HkIcon name="Sparkles" size={24} />
      <HkIcon name="Settings" size={24} color="secondary" />
    </div>
  </div>
);
```

## Noms, alias et paquets

`name` est une chaîne, pas un type : un nom hors du registre n'est une erreur de type nulle part dans la bibliothèque — `iconByName` répond `Info`, si bien qu'une faute de frappe dessine un « i » gris au lieu d'échouer. Trois graphies se résolvent :

1. Une clé de registre exactement telle qu'elle est orthographiée — le nom d'export lucide en PascalCase tel que le registre le clé (`"Sparkles"`, `"Trash2"`, `"Settings"`, et les alias `CheckCircle2` / `AlertTriangle` / `AlertCircle`).
2. Le même nom mis en capitales à partir d'une chaîne minuscule / kebab / snake : `iconByName` met en capitale le début de la chaîne et de chaque suite de `-` / `_` et supprime les séparateurs, si bien qu'un serveur ou un dictionnaire de thème peut livrer `"chevron-left"` ou `"trash-2"`. C'est une réorthographe d'une clé de registre, pas une seconde clé : `"chevronleft"` donne `Chevronleft`, qui n'est pas dans le registre et dessine donc `Info`.
3. Les deux clés sémantiques `close` et `back`, qui passent d'abord par le pipeline fonctionnel : un paquet material enregistré peut remplacer le glyphe par son propre SVG assaini (un thème qui échange la famille d'habillage de fenêtre), et sans paquet elles reviennent aux alias intégrés — `close` est le `X` de lucide, `back` est `ChevronLeft`.

```hikari tsx
import { HkIcon } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "16px", alignItems: "center", flexWrap: "wrap" };

export default () => (
  <div style={row}>
    <HkIcon name="Sparkles" size={24} />
    <HkIcon name="trash-2" size={24} />
    <HkIcon name="ChevronLeft" size={24} />
    <HkIcon name="close" size={24} />
    <HkIcon name="back" size={24} />
  </div>
);
```

Les deux premières dessinent le même glyphe par deux graphies — la clé de registre, puis la chaîne kebab mise en capitales dans cette clé. Les deux dernières sont les clés sémantiques. Rien ici n'est validé à la compilation : un nom qui ne se résout à rien rend le repli `Info` en silence, donc vérifiez un nouveau nom contre le registre (`packages/vue/src/composables/iconRegistry.ts`) avant de le livrer.

<!-- api:start -->
## API

### Vue

**Propriétés**

| Nom | Type | Défaut | Obligatoire |
| --- | --- | --- | --- |
| `name` | `String` | — | ✓ |
| `size` | <code>Number as PropType&lt;16 &#124; 20 &#124; 24 &#124; 32 &#124; 40 &#124; 48 &#124; 64&gt;</code> | `20` | — |
| `color` | <code>String as PropType&lt;"primary" &#124; "secondary" &#124; "accent" &#124; "success" &#124; "warning" &#124; "danger" &#124; "muted"&gt;</code> | — | — |

<!-- api:end -->

## Accessibilité

- L'enveloppe est un `<span class="hk-icon">` sans rôle et sans nom accessible. Un glyphe décoratif placé à côté de son propre texte est correctement silencieux ; c'est le cas courant et il n'exige rien de l'hôte.
- Un glyphe qui *est* le contenu du contrôle tient son nom du contrôle. Dans [HkIconButton](./icon-button.md), l'`aria-label` du bouton est le nom ; un `HkIcon` dans un `<button>` ordinaire en a besoin d'un écrit sur ce bouton.
- Quand un glyphe porte un sens que le texte environnant ne répète pas, posez `role="img"` et un `aria-label` sur l'élément hôte que possède l'hôte — `HkIcon` ne déclare ni l'un ni l'autre, et les typages JSX de Vue n'acceptent que les props que le composant déclare, donc enveloppez l'icône (ou utilisez un bouton) plutôt que de les lui passer.
- Les noms ne sont pas validés à la compilation. Un `name` mal orthographié passe le contrôle de type, rend le repli `Info`, et un utilisateur de lecteur d'écran entend ce que dit le libellé de l'hôte — qui ment désormais. Vérifiez le nom contre le registre au moment de l'écrire.
- La taille est une classe, pas un style : `16` est l'échelon standard en ligne avec du texte et `20` l'échelon de base du corps ; gardez 32 et au-delà pour des marques isolées plutôt que pour des lignes de texte.

## Composants associés

- [HkIconButton](./icon-button.md) — un glyphe en vrai bouton, avec l'anneau de focus et la plomberie de libellé du bouton à icône.
- [HkIconButtonGroup](./icon-button-group.md) — plusieurs boutons à icône dans une seule piste segmentée.
- [HkIconChip](./icon-chip.md) — un glyphe dans une capsule teintée, pour les jetons et les statuts.
- [Badge](./badge.md) — un libellé textuel qui porte souvent une icône.
- [Logo](./logo.md) — la marque de marque, une image ou un substitut plein de teinte.
