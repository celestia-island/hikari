---
title: MoneyInput Champ monétaire
icon: wallet
component:
  layer: layer1
  group: text-inputs
  order: 70
  vue: HkMoneyInput
---

# MoneyInput Champ monétaire

`HkMoneyInput` est un champ de montant sensible à la devise dont le modèle est du texte décimal canonique — `""`, `"12"`, `"1.5"`, `"-0.25"` : des chiffres ASCII, au plus un point, aucun séparateur de milliers, aucun symbole. C'est l'hôte qui possède cette chaîne ; le composant ne fait que convertir entre elle et le texte humain de la boîte. Les séparateurs de milliers et la précision fixe apparaissent à la perte de focus, le texte canonique revient au focus, et l'élément n'est jamais réécrit sous le curseur en pleine frappe.

Il n'y a pas de miroir Rust de ce composant ; il n'existe qu'en Vue.

- Une valeur simple et non monétaire est un `HkInput` — il n'a ni budget de précision, ni symbole, ni message d'intervalle.
- Un budget de jetons (« 128K », « 1.5M ») avec un sélecteur d'unité est [HkTokenInput](./token-input.md) ; il travaille sur un nombre absolu, pas sur du texte décimal.
- Un champ qui mêle du texte littéral à des placeholders `{{ token }}` est [HkTemplateField](./template-field.md).

## Importation

```tsx
import { HkMoneyInput, type HkCurrency } from "@celestia-island/hikari";
```

Le point d'intégration est `modelValue` + `@update:modelValue` : l'hôte stocke la chaîne canonique et la réécrit. `min` / `max` sont indicatifs — un montant hors intervalle est rapporté par le message d'intervalle localisé et n'est jamais borné dans le dos de l'utilisateur.

## Devise et précision

`currency` fournit le symbole du champ (le code quand la devise n'a pas de symbole), la précision par défaut (`currency.decimals`) et la mise en forme du message d'intervalle ; omettez-la et le champ est un nombre nu à deux décimales. `maxDecimals` élève le budget de fraction au-dessus de celui de la devise elle-même — le cas du tarif au million — et sert à la fois de précision à la perte de focus et de budget d'arrondi.

```hikari tsx
import { ref, type CSSProperties } from "vue";
import { HkMoneyInput, type HkCurrency } from "@celestia-island/hikari";

const usd: HkCurrency = { code: "USD", symbol: "$", decimals: 2 };
const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "18rem" };
const amount = ref("1234.5");
const rate = ref("0.0125");

export default () => (
  <div style={column}>
    <HkMoneyInput
      modelValue={amount.value}
      onUpdate:modelValue={(v: string) => {
        amount.value = v;
      }}
      currency={usd}
      label="Amount"
    />
    <HkMoneyInput
      modelValue={rate.value}
      onUpdate:modelValue={(v: string) => {
        rate.value = v;
      }}
      currency={usd}
      maxDecimals={4}
      label="Price per million"
    />
  </div>
);
```

Tapez `1234.5` et quittez le champ : il devient `$1,234.50`, tandis que le modèle reste `"1234.5"`. Donnez-lui de nouveau le focus et la boîte montre le texte canonique modifiable.

## Intervalle et erreur

Avec `min` / `max`, un montant hors intervalle reçoit le message d'intervalle localisé sous le champ, et `required` marque la légende. `error` remplace tout message interne par celui de l'hôte — la boîte prend sa face d'erreur, l'input publie `aria-invalid="true"` et la ligne de légende est liée par `aria-describedby`.

```hikari tsx
import { ref, type CSSProperties } from "vue";
import { HkMoneyInput, type HkCurrency } from "@celestia-island/hikari";

const jpy: HkCurrency = { code: "JPY", symbol: "¥", decimals: 0 };
const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "18rem" };
const amount = ref("150");

export default () => (
  <div style={column}>
    <HkMoneyInput
      modelValue={amount.value}
      onUpdate:modelValue={(v: string) => {
        amount.value = v;
      }}
      currency={jpy}
      min={0}
      max={100}
      label="Deposit"
      required
    />
    <HkMoneyInput modelValue="" currency={jpy} error="This account cannot hold a balance" label="Deposit" />
  </div>
);
```

## Tailles et désactivation

Trois hauteurs — `sm`, `md` (par défaut), `lg` — par le prop `size` ; `disabled` grise la boîte et sort l'input de l'ordre de tabulation. Une chaîne vide est une valeur de premier ordre (« non défini ») : elle n'est jamais contrainte à `0`.

```hikari tsx
import { type CSSProperties } from "vue";
import { HkMoneyInput } from "@celestia-island/hikari";

const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "18rem" };

export default () => (
  <div style={column}>
    <HkMoneyInput modelValue="12.5" size="sm" label="Small" />
    <HkMoneyInput modelValue="12.5" size="md" label="Medium" />
    <HkMoneyInput modelValue="12.5" size="lg" label="Large" />
    <HkMoneyInput modelValue="12.5" disabled label="Disabled" />
  </div>
);
```

<!-- api:start -->
## API

### Vue

**Propriétés**

| Nom | Type | Défaut | Obligatoire |
| --- | --- | --- | --- |
| `modelValue` | `String` | `""` | — |
| `currency` | `Object as PropType<HkCurrency>` | `undefined` | — |
| `maxDecimals` | `Number` | `undefined` | — |
| `min` | `Number` | `undefined` | — |
| `max` | `Number` | `undefined` | — |
| `label` | `String` | `undefined` | — |
| `error` | `String` | `undefined` | — |
| `disabled` | `Boolean` | `false` | — |
| `required` | `Boolean` | `false` | — |
| `placeholder` | `String` | `""` | — |
| `size` | <code>String as PropType&lt;"sm" &#124; "md" &#124; "lg"&gt;</code> | `"md"` | — |
| `id` | `String` | `undefined` | — |

**Événements**

| Événement | Argument |
| --- | --- |
| `update:modelValue` | `string` |

<!-- api:end -->

## Accessibilité

- Le `label` visible est câblé avec `for` / `id` (un identifiant est généré quand l'hôte n'en passe aucun), si bien qu'un clic sur la légende focalise le champ et que les lecteurs d'écran l'annoncent par son nom.
- `aria-invalid="true"` suit l'état d'erreur, et la ligne d'erreur rendue est liée par `aria-describedby` ; la ligne porte aussi `role="alert"`, si bien qu'un message qui apparaît après une perte de focus est annoncé.
- L'élément est un champ de texte ordinaire avec `inputmode="decimal"` — un pavé décimal sur les appareils tactiles —, tandis que `required` et `disabled` restent des attributs natifs.
- Le symbole de préfixe est `aria-hidden`, si bien que la valeur accessible est le nombre, pas le glyphe de devise.

## Composants associés

- [HkTokenInput](./token-input.md) — un budget de jetons avec un sélecteur d'unité, sur un nombre absolu.
- [HkTagInput](./tag-input.md) — un champ d'étiquettes dont la valeur est un tableau ordonné de clés.
- [HkTemplateField](./template-field.md) — l'éditeur de gabarits à trous `{{ token }}`.
- [HkTemplateText](./template-text.md) — le rendu en lecture seule d'un gabarit à trous.
