---
title: PlaceholderMarquee Bandeau substitut défilant
icon: type-outline
component:
  layer: layer1
  group: text-inputs
  order: 120
  vue: HkPlaceholderMarquee
---

# PlaceholderMarquee Bandeau substitut défilant

`HkPlaceholderMarquee` est la stratégie de débordement d'un substitut qui ne tient pas dans son champ. En mode `marquee`, la surcouche reste dans le DOM comme sonde de mesure invisible tant que le texte tient, et l'input de l'hôte montre son substitut natif ; dès que le texte déborde, la surcouche devient visible, rend le texte trois fois côte à côte dans une fenêtre qui rogne et translate le bandeau en boucle. Le mode `truncate` coupe net le texte au bord du conteneur à la place.

Il n'y a pas de miroir Rust de ce composant ; il n'existe qu'en Vue.

- Un budget de jetons avec un sélecteur d'unité est [HkTokenInput](./token-input.md) ; un champ d'étiquettes est [HkTagInput](./tag-input.md).
- Un montant en devise est [HkMoneyInput](./money-input.md).

## Importation

```tsx
import { HkPlaceholderMarquee, type PlaceholderVariant } from "@celestia-island/hikari";
```

Le composant ne rend que la surcouche ; c'est l'hôte qui possède l'input, écoute `overflowChange` et échange son substitut natif contre cette surcouche à ce seuil.

## Bandeau défilant et troncature

`variant="marquee"` (par défaut) fait défiler le débordement ; `variant="truncate"` le tronque avec des points de suspension. `text` est la chaîne de substitut, et un `text` vide ne rend rien du tout.

```hikari tsx
import { type CSSProperties } from "vue";
import { HkPlaceholderMarquee } from "@celestia-island/hikari";

const stage: CSSProperties = {
  display: "grid",
  gap: "8px",
  padding: "12px 0",
  maxWidth: "240px",
  border: "1px solid #d4d4d8",
  borderRadius: "8px",
  color: "#71717a",
  overflow: "hidden",
};

export default () => (
  <div style={stage}>
    <HkPlaceholderMarquee text="Search across every indexed document" />
    <HkPlaceholderMarquee text="Search across every indexed document" variant="truncate" />
  </div>
);
```

## Vitesse et direction

`speed` est le déplacement du bandeau en pixels par seconde et vaut 24 par défaut. Une vitesse négative fait défiler vers la droite (la boucle joue à l'envers), et une vitesse nulle immobilise le bandeau en texte statique — comme le fait une vitesse non finie, qui retombe sur le rythme par défaut. Le mouvement est du pur CSS : une seule animation d'images clés infinie enregistrée, dont la distance de boucle et la durée vivent dans des propriétés personnalisées en ligne, mesurées une fois par changement de géométrie plutôt qu'à chaque image.

```hikari tsx
import { type CSSProperties } from "vue";
import { HkPlaceholderMarquee } from "@celestia-island/hikari";

const stage: CSSProperties = {
  display: "grid",
  gap: "6px",
  padding: "12px 0",
  maxWidth: "200px",
  border: "1px solid #d4d4d8",
  borderRadius: "8px",
  color: "#71717a",
  overflow: "hidden",
};

export default () => (
  <div style={stage}>
    <HkPlaceholderMarquee text="Slow, left to right" speed={8} />
    <HkPlaceholderMarquee text="Fast, right to left" speed={-64} />
    <HkPlaceholderMarquee text="Parked in place" speed={0} />
  </div>
);
```

## L'héberger dans un input

La surcouche réagit à la géométrie, pas à la frappe : un `ResizeObserver` sur l'élément hôte remesure à chaque changement de taille, et les changements de `text` remesurent après la peinture suivante. Le bord propre à la surcouche se place un demi-pixel au-delà de l'hôte — l'epsilon garde statique un ajustement exact — et elle expose `setActive(active)` pour que l'hôte immobilise le bandeau pendant que son input a le focus, et `measure()` pour forcer une passe. La surcouche est `aria-hidden`, donc elle ne concurrence jamais le nom accessible propre à l'input.

<!-- api:start -->
## API

### Vue

**Propriétés**

| Nom | Type | Défaut | Obligatoire |
| --- | --- | --- | --- |
| `text` | `String` | `""` | — |
| `variant` | `String as PropType<PlaceholderVariant>` | `"marquee"` | — |
| `speed` | `Number` | `24` | — |

**Événements**

| Événement | Argument |
| --- | --- |
| `overflowChange` | `boolean` |

<!-- api:end -->

## Accessibilité

- La surcouche est `aria-hidden="true"` : elle superpose du texte de substitut, elle ne devient jamais le nom ni la description du champ.
- Le bandeau défilant n'est qu'une affordance visuelle ; un utilisateur au pointeur ou au clavier lit le `placeholder` / l'`aria-label` du champ exactement comme avant.
- L'animation vit sur le compositeur et le composant l'immobilise pendant que l'input de l'hôte a le focus, pour qu'elle ne tourne pas sous un curseur actif ; le commutateur de contexte d'animation (`html[data-css-animations="0"]` et le mouvement réduit) l'immobilise aussi.

## Composants associés

- [HkMoneyInput](./money-input.md) — un montant en devise sur du texte décimal canonique.
- [HkTokenInput](./token-input.md) — un budget de jetons avec un sélecteur d'unité.
- [HkTagInput](./tag-input.md) — un champ ordonné d'étiquettes avec un catalogue consultable.
- [HkTemplateField](./template-field.md) — l'éditeur de gabarits à trous `{{ token }}`.
