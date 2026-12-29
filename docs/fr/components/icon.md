---
title: Icône
icon: sparkle
component:
  layer: layer1
  group: typography
  order: 10
  vue: HkIcon
  rust: HkIcon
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

Le nom Vue est exporté à la fois comme `HkIcon` et comme l'alias court `HIcon` ; les exemples utilisent `HkIcon`. Le composant rend un `<span>` qui enveloppe le composant lucide, si bien que le nom accessible d'un glyphe décoratif n'est le travail de personne — voir [Accessibilité](#accessibilité).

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

```hikari rust
rsx! {
    div { style: "display:flex;gap:16px;align-items:center;flex-wrap:wrap",
        HkIcon { icon: MdiIcon::AutoFix, size: GlyphSize::Rung(IconSize::S16) }
        HkIcon { icon: MdiIcon::AutoFix, size: GlyphSize::Rung(IconSize::S20) }
        HkIcon { icon: MdiIcon::AutoFix, size: GlyphSize::Rung(IconSize::S24) }
        HkIcon { icon: MdiIcon::AutoFix, size: GlyphSize::Rung(IconSize::S32) }
        HkIcon { icon: MdiIcon::AutoFix, size: GlyphSize::Rung(IconSize::S40) }
        HkIcon { icon: MdiIcon::AutoFix, size: GlyphSize::Rung(IconSize::S48) }
        HkIcon { icon: MdiIcon::AutoFix, size: GlyphSize::Rung(IconSize::S64) }
    }
}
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

```hikari rust
rsx! {
    div { style: "display:flex;gap:16px;align-items:center;flex-wrap:wrap",
        HkIcon { icon: MdiIcon::CheckboxMarkedCircle, size: GlyphSize::Rung(IconSize::S24), tone: Some(IconTone::Success) }
        HkIcon { icon: MdiIcon::Alert, size: GlyphSize::Rung(IconSize::S24), tone: Some(IconTone::Warning) }
        HkIcon { icon: MdiIcon::AlertTriangle, size: GlyphSize::Rung(IconSize::S24), tone: Some(IconTone::Danger) }
        HkIcon { icon: MdiIcon::Information, size: GlyphSize::Rung(IconSize::S24), tone: Some(IconTone::Primary) }
        HkIcon { icon: MdiIcon::Star, size: GlyphSize::Rung(IconSize::S24), tone: Some(IconTone::Accent) }
        HkIcon { icon: MdiIcon::ClockOutline, size: GlyphSize::Rung(IconSize::S24), tone: Some(IconTone::Muted) }
        HkIcon { icon: MdiIcon::AutoFix, size: GlyphSize::Rung(IconSize::S24) }
        HkIcon { icon: MdiIcon::Cog, size: GlyphSize::Rung(IconSize::S24), tone: Some(IconTone::Secondary) }
    }
}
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

## Le miroir Rust

La crate embarque le miroir de ce composant sous le nom `HkIcon` (`packages/components/src/utils/icon.rs`) : le même enveloppeur `span.hk-icon`, les mêmes sept échelons de taille et sept teintes de couleur — compilés depuis l'unique feuille que la build Vue embarque — et le même cadre svg lucide autour du glyphe. Les écarts se trouvent exactement là où le contrat de Vue exige un runtime qu'un jeu d'icônes Rust typé n'a pas :

- Le glyphe est l'énumération typée `MdiIcon`, pas une chaîne. Vue résout `name` via le registre d'exécution — avec la re-graphie kebab-case et le repli silencieux sur `Info` décrits plus haut — tandis que le jeu Rust n'a pas de registre d'exécution : un nom inconnu ne peut tout simplement pas s'écrire, et le glyphe de repli est le `MdiIcon::Information` explicite.
- Les clés fonctionnelles `close` / `back` ne sont pas mirées : leur charge est une chaîne SVG brute qui arrive de la configuration de l'hôte à l'exécution, ce qu'une énumération fermée ne peut pas porter. `MdiIcon::Close` dessine le même glyphe que celui vers lequel l'alias intégré se résout.
- `color` devient `tone: Option<IconTone>` — les mêmes sept teintes, `None` tenant lieu de `color` non renseignée ; le glyphe garde `currentColor`.
- `size` devient `GlyphSize` : `GlyphSize::Rung(IconSize::…)` est le canal à échelons que les deux moitiés partagent, et `GlyphSize::Exact(px)` mime le canal lucide brut — attributs `width`/`height` sur le svg, sans échelon — pour un site dont le jumeau Vue place un lucide nu.
- La moitié Rust nomme explicitement ce qu'un site Vue exprime par le CSS de l'hôte et l'élément qui enveloppe l'icône : `svg_class` (un attribut class sur le svg lui-même), `mechanism` (`Intrinsic` garde les attributs de taille, `ParentCss` les retire pour que la règle de l'hôte seule possède la boîte), `glyph_box` et `svg_attr_host` (le balisage monte ou non dans le `span.hk-icon` et son hôte `display:contents` sans peinture), et `stroke_width` (un attribut stroke-width par glyphe).

<!-- api:start -->
## API

### Vue

**Propriétés**

| Nom | Type | Défaut | Obligatoire |
| --- | --- | --- | --- |
| `name` | `String` | — | ✓ |
| `size` | <code>Number as PropType&lt;16 &#124; 20 &#124; 24 &#124; 32 &#124; 40 &#124; 48 &#124; 64&gt;</code> | `20` | — |
| `color` | <code>String as PropType&lt;"primary" &#124; "secondary" &#124; "accent" &#124; "success" &#124; "warning" &#124; "danger" &#124; "muted"&gt;</code> | — | — |

### Rust

**Propriétés** — `HkIcon`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `icon` | `MdiIcon` | `MdiIcon::Help` | The glyph (Vue: the `name` string resolved through the lucide registry; here the typed member — see the file header delta). |
| `size` | `GlyphSize` | `GlyphSize::Rung(IconSize::S20)` | The size: a rung (`GlyphSize::Rung`, Vue's `HkIcon size`) or an exact pixel number (`GlyphSize::Exact`, a raw lucide icon's `size`). |
| `tone` | `Option<IconTone>` | `None` | The ink tone (Vue: `color`; unset keeps `currentColor`). |
| `svg_class` | `String` | `String::new()` | Extra classes for the glyph's `<svg>` — Vue's `class` ATTRIBUTE on the lucide component, which lands on the svg and nowhere else (`<ChevronRight size={14} class="hk-dtp-trigger-chev" />`). |
| `mechanism` | `GlyphMechanism` | `GlyphMechanism::Intrinsic` | WHO sizes the glyph — Vue's four mechanisms (see `GlyphMechanism`). |
| `glyph_box` | `GlyphBox` | `GlyphBox::Span` | Vue's `slot` prop: wrap the svg in `span.hk-icon` (see `GlyphBox`). |
| `svg_attr_host` | `bool` | `true` | Whether the `<svg>` is wrapped in the paint-inert `display:contents` host. |
| `stroke_width` | `Option<String>` | `None` | The svg's own `stroke-width` (Vue: a per-glyph `stroke-width` prop). |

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
