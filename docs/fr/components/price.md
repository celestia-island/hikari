---
title: Price Prix
icon: circle-dollar-sign
component:
  layer: layer1
  group: data-display
  order: 140
  vue: HkPrice
---

# Price Prix

`HkPrice` est l'atome d'affichage d'argent : les chiffres d'unité mineure d'un code de devise (ou une `precision` explicite), un suffixe d'unité facultatif comme `/1M`, une conversion de référence facultative, et `tabular-nums` pour qu'une colonne de chiffres s'aligne chiffre par chiffre. Il ne devine jamais : un montant non renseigné est un tiret cadratin calme avec un nom accessible « Not set », et une conversion de référence ne se rend que quand son taux est un nombre fini supérieur à zéro.

- Pour une valeur qui s'anime pendant que l'utilisateur regarde, utilisez [HkRollingNumber](./rolling-number.md) ; le prix est un chiffre fixe.
- Pour un montant modifiable, c'est le travail de HkMoneyInput, pas de ce composant : `HkPrice` n'a ni input, ni cible de focus, ni modèle.
- Une proportion d'un total (« 8 231 sur 20 000 ») relève de [HkShareBar](./share-bar.md) ; un prix est un montant, pas un ratio.

## Importation

```hikari tsx
import { HkPrice, type HkCurrency } from "@celestia-island/hikari";

const usd: HkCurrency = { code: "USD", symbol: "$", decimals: 2 };

export default () => <HkPrice amount={42} currency={usd} />;
```

`currency` est un objet ordinaire — `{ code, symbol?, name?, decimals }` — et non une chaîne de code : c'est le nombre de chiffres d'unité mineure qui décide de la précision par défaut, donc un hôte qui détient déjà une ligne de réglages la passe telle quelle. `normalizeCurrency` rogne et met en capitales le code, force `decimals` dans 0..8 et écarte un `symbol` vide, si bien qu'une ligne à moitié remplie se rend au lieu de lever.

## Montants et précision

`amount` est en unités majeures de `currency` et est mis en forme avec les chiffres d'unité mineure de la devise sauf si `precision` les supplante (borné à 0..8). Le groupement est `,` toutes les trois décimales entières et le séparateur décimal est `.` dans toutes les locales, si bien que le texte affiché fait l'aller-retour par un analyseur et ne peut jamais être lu comme un autre nombre. `unit` est un suffixe ordinaire rendu après le montant.

Le symbole est décoratif (`aria-hidden`) : le nom parlé est le code de devise, parce qu'un `$` nu est ambigu entre USD, CAD et AUD.

```hikari tsx
import { HkPrice } from "@celestia-island/hikari";
import type { HkCurrency } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const usd: HkCurrency = { code: "USD", symbol: "$", decimals: 2 };
const jpy: HkCurrency = { code: "JPY", symbol: "¥", decimals: 0 };
const kwd: HkCurrency = { code: "KWD", symbol: "KD", decimals: 3 };
const column: CSSProperties = { display: "grid", gap: "8px" };

export default () => (
  <div style={column}>
    <HkPrice amount={1234.5} currency={usd} />
    <HkPrice amount={1234.5} currency={jpy} />
    <HkPrice amount={1234.5} currency={kwd} />
    <HkPrice amount={0.00042} currency={usd} unit="/1M" precision={6} />
  </div>
);
```

## Un montant non défini

`null`, `undefined` et les montants non finis n'ont jamais été un prix de zéro : ils rendent un tiret cadratin avec le nom accessible « Not set », dans une encre discrète. Un montant nul est un vrai montant et rend `0.00`.

```hikari tsx
import { HkPrice } from "@celestia-island/hikari";
import type { HkCurrency } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const usd: HkCurrency = { code: "USD", symbol: "$", decimals: 2 };
const column: CSSProperties = { display: "grid", gap: "8px" };

export default () => (
  <div style={column}>
    <HkPrice amount={null} currency={usd} />
    <HkPrice amount={0} currency={usd} />
  </div>
);
```

## Conversion de référence

`reference` est `{ currency, rate, asOf? }`, où `rate` est combien d'unités de référence achète une unité primaire et `asOf` un horodatage opaque formaté par l'hôte que le composant n'analyse jamais. La conversion se rend comme un chiffre secondaire « ≈ » seulement quand le taux est un nombre fini supérieur à zéro ; un taux absent, nul, négatif ou `NaN` ne rend que le montant primaire, parce qu'un montant n'est jamais converti par un taux deviné. La ligne d'audit — « Approximate · 1 USD = 0.92 EUR · As of <date> » — est à la fois l'infobulle et le `title` natif, pour que le chiffre reste auditable sans survol.

Le span de référence est focalisable (`tabindex=0`) pour que l'infobulle s'ouvre au clavier autant qu'au pointeur.

```hikari tsx
import { HkPrice } from "@celestia-island/hikari";
import type { HkCurrency, HkPriceReference } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const usd: HkCurrency = { code: "USD", symbol: "$", decimals: 2 };
const eur: HkCurrency = { code: "EUR", symbol: "€", decimals: 2 };
const reference: HkPriceReference = { currency: eur, rate: 0.92, asOf: "2026-12-03" };
const withoutRate: HkPriceReference = { currency: eur, rate: 0 };
const column: CSSProperties = { display: "grid", gap: "8px" };

export default () => (
  <div style={column}>
    <HkPrice amount={42} currency={usd} reference={reference} />
    <HkPrice amount={42} currency={usd} reference={withoutRate} />
  </div>
);
```

## Forme et taille

`variant` choisit le squelette : `text` (par défaut) pour la prose et les lignes de détail, `chip` pour une pastille dans un tableau dense ; `size` vaut `md` (par défaut) ou `sm`. Les deux gardent les chiffres tabulaires et seule la typographie environnante change d'échelle.

```hikari tsx
import { HkPrice } from "@celestia-island/hikari";
import type { HkCurrency } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const usd: HkCurrency = { code: "USD", symbol: "$", decimals: 2 };
const row: CSSProperties = { display: "flex", gap: "12px", alignItems: "center" };

export default () => (
  <div style={row}>
    <HkPrice amount={12.5} currency={usd} variant="text" size="md" />
    <HkPrice amount={12.5} currency={usd} variant="chip" size="sm" />
  </div>
);
```

<!-- api:start -->
## API

### Vue

**Propriétés**

| Nom | Type | Défaut | Obligatoire |
| --- | --- | --- | --- |
| `amount` | <code>Number as PropType&lt;number &#124; null &#124; undefined&gt;</code> | `undefined` | — |
| `currency` | `Object as PropType<HkCurrency>` | — | ✓ |
| `precision` | `Number` | `undefined` | — |
| `unit` | `String` | `undefined` | — |
| `reference` | <code>Object as PropType&lt;HkPriceReference &#124; null&gt;</code> | `null` | — |
| `variant` | <code>String as PropType&lt;"text" &#124; "chip"&gt;</code> | `"text"` | — |
| `size` | <code>String as PropType&lt;"sm" &#124; "md"&gt;</code> | `"md"` | — |

<!-- api:end -->

## Accessibilité

- Le symbole est décoratif (`aria-hidden="true"`) ; le code de devise est rendu comme texte visuellement caché dans le span primaire, si bien que la lecture parlée est « USD 1,234.50 » plutôt qu'un « $1,234.50 » ambigu.
- Un montant non défini annonce « Not set » depuis un span visuellement caché ; le tiret cadratin lui-même est `aria-hidden`.
- Le chiffre de référence est précédé d'un « Approximate » visuellement caché et suivi du code de référence ; les preuves de la conversion (taux et horodatage) sont le `title` et le texte de l'infobulle, si bien qu'elles sont atteignables au survol, au focus et par copie.
- Le span de référence est une étape `tabindex="0"` avec un contour `focus-visible` ; un montant statique n'ajoute aucune étape propre.
- Les chiffres sont en `tabular-nums`, donc une colonne ne se décale pas quand les valeurs changent.

## Composants associés

- [HkRollingNumber](./rolling-number.md) — un chiffre qui roule quand il change, pour les lectures vivantes.
- [HkShareBar](./share-bar.md) — la barre de proportion pour une répartition « X sur Y ».
- [HkCopyBadge](./copy-badge.md) — l'étiquette interactive, quand le chiffre est un identifiant qui doit être copié.
- [Comment](./comment.md) — le bloc de commentaire, quand un prix fait partie d'une note filée.
- [HkTag](./tag.md) — la pastille de libellé statique, quand le texte est une catégorie plutôt qu'un chiffre.
