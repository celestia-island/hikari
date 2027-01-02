---
title: Champ date et heure
icon: calendar-clock
component:
  layer: layer2
  group: fields
  order: 150
  vue: HkDateTimeField
---

# DateTimeField

`HkDateTimeField` combine `HkDatePicker` et `HkTimePicker` dans une rangée étiquetée et stocke une seule chaîne en heure locale. Sa `modelValue` est `YYYY-MM-DDTHH:mm`, ou `""` quand rien n'est choisi ou que la valeur a été effacée.

Le champ cohabite avec `HkDateTimePicker` sans modifier son API Date obligatoire : les hôtes qui stockent une chaîne obtiennent ici un contrat de chaîne.

- Choisir seulement la date ou seulement l'heure garde un brouillon local et n'émet aucune valeur.
- La première paire date et heure complète émet une chaîne complète, et modifier ensuite l'une des moitiés conserve l'autre.
- Les assistants purs `parseLocalDateTime` et `formatLocalDateTime` séparent et reconstruisent la même chaîne sans toucher au DOM.

## Importation

```tsx
import {
  HkDateTimeField,
  HDateTimeField,
  formatLocalDateTime,
  parseLocalDateTime,
  type LocalDateTimeParts,
} from "@celestia-island/hikari";
```

Le composant est réservé à Vue (sans contrepartie Rust), et la même entrée du paquet exporte aussi l'alias `HDateTimeField`, les deux assistants purs et le type `LocalDateTimeParts`.

## Utilisation

```hikari tsx
import { HkDateTimeField } from "@celestia-island/hikari";

const value = "2026-05-06T14:07";

export default () => (
  <HkDateTimeField
    label="Start time"
    modelValue={value}
  />
);
```

Passer `""` affiche un champ vide, `clearable={false}` masque le bouton d'effacement du champ, et `disabled` bloque les deux moitiés.

<!-- api:start -->
## API

### Vue

**Propriétés**

| Nom | Type | Défaut | Obligatoire |
| --- | --- | --- | --- |
| `modelValue` | `String` | `""` | — |
| `label` | `String` | `undefined` | — |
| `disabled` | `Boolean` | `false` | — |
| `clearable` | `Boolean` | `true` | — |

**Événements**

| Événement | Argument |
| --- | --- |
| `update:modelValue` | `string` |

<!-- api:end -->

## Accessibilité

- La racine est un groupe étiqueté : avec `label` la légende visible le nomme via `aria-labelledby`, et sans `label` le groupe utilise un `aria-label` localisé.
- Chaque sélecteur nomme son déclencheur comme la moitié date ou heure du champ, et le bouton d'effacement utilise le nom localisé de `hikari::dateTimeField.clear`.
- Les deux sélecteurs internes masquent leurs propres boutons d'effacement, ainsi le champ expose une action d'effacement prévisible et l'état désactivé atteint les deux déclencheurs.

## Composants associés

- [File Field](./file-field.md) suit le même schéma de champ avec une légende au-dessus d'un contrôle bordé.
- [Input](./input.md) est le champ de texte simple pour les valeurs qui ne sont pas une date et heure locales.
