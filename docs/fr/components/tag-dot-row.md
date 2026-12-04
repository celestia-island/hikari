---
title: TagDotRow Ligne d'étiquettes à points
icon: rainbow
component:
  layer: layer1
  group: data-display
  order: 80
  vue: HkTagDotRow
  rust: TagDotRow
---

# TagDotRow Ligne d'étiquettes à points

`HkTagDotRow` est une bande horizontale de points colorés à basculer : un point par étiquette, la légende en dessous, une pression bascule — le sélecteur d'étiquettes du Finder en tant que contrôle. Les étiquettes sont des triplets `{ key, color, label }` sans domaine : l'hôte possède le vocabulaire et ses traductions, la rangée ne possède que la géométrie et les états. Elle parle la spécification unifiée des éléments de menu, si bien que la bande garde le rythme des menus dans les slots d'en-tête et de pied de `HkMenu`, dans `HkMenuPanel` ou dans un popover, et grandit avec les jetons de cette feuille dans une feuille mobile.

- Une pression n'émet que `toggle` avec la clé de l'étiquette — elle ne ferme jamais un menu environnant, si bien que plusieurs étiquettes peuvent être basculées en une seule visite. L'hôte décide de ce que signifie la bascule.
- Une étiquette *appliquée* porte `data-active`, `aria-pressed="true"` et un anneau doux de sa propre couleur ; une étiquette non appliquée s'efface à 40 % d'opacité plutôt que de disparaître.
- Quand la liste d'étiquettes est longue, consultable ou doit être créée en ligne, une bande de points est le mauvais contrôle — recourez à un sélecteur d'étiquettes avec son propre champ de recherche. Un libellé unique en lecture seule sur un contenu est un [Tag](./tag.md).

## Importation

```tsx
import { HkTagDotRow, type HkTagDot } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // TagDotRow, HkTagDot, EventHandler
use hikari_components::prelude::*; // rsx!, VNode
```

## Étiquettes et leurs états

Chaque entrée de `tags` porte une `key` stable (la valeur que `toggle` renvoie), une `color` (n'importe quelle couleur CSS — hex, `rgb()`, une référence `var()` ; elle est écrite telle quelle dans le `--hk-tag-color` du point), un `label` facultatif et les deux drapeaux `active` / `disabled`. Un point sans libellé rend le disque seul ; un point désactivé est atténué par l'attribut natif `disabled` et ne bascule jamais.

```hikari tsx
import { HkTagDotRow, type HkTagDot } from "@celestia-island/hikari";

const tags: HkTagDot[] = [
  { key: "red", color: "#ef4444", label: "Red", active: true },
  { key: "amber", color: "#f59e0b", label: "Amber" },
  { key: "green", color: "#22c55e", label: "Green" },
  { key: "blue", color: "#3b82f6", label: "Blue", disabled: true },
  { key: "violet", color: "var(--hk-color-primary, #8b5cf6)" },
];

export default () => <HkTagDotRow tags={tags} label="Tags" />;
```

```hikari rust
rsx! {
    TagDotRow {
        label: Some("Tags".to_string()),
        tags: vec![
            HkTagDot { key: "red".to_string(), color: "#ef4444".to_string(), label: Some("Red".to_string()), active: true, ..Default::default() },
            HkTagDot { key: "amber".to_string(), color: "#f59e0b".to_string(), label: Some("Amber".to_string()), ..Default::default() },
            HkTagDot { key: "green".to_string(), color: "#22c55e".to_string(), label: Some("Green".to_string()), ..Default::default() },
            HkTagDot { key: "blue".to_string(), color: "#3b82f6".to_string(), label: Some("Blue".to_string()), disabled: true, ..Default::default() },
            HkTagDot::new("violet", "var(--hk-color-primary, #8b5cf6)"),
        ],
    }
}
```

La bande Vue ci-dessous est active : presser un point bascule son drapeau `active` dans l'état local, si bien que l'anneau d'application et les disques effacés suivent vos pressions. La barrière Rust ci-dessus est la même bande en image fixe — la capture montre une étiquette appliquée, deux actives et une désactivée, et rien n'y bouge tant que l'hôte ne re-rend pas avec de nouveaux drapeaux `active`.

## Basculer

`toggle` se déclenche avec la `key` de l'étiquette — une fois par pression, sur les points actifs seulement. La rangée ne garde aucun état propre : elle se re-rend à partir des `tags` que vous renvoyez, si bien qu'un hôte qui abandonne l'événement rend une bande qui ne change jamais. Dans l'exemple Vue, la clé pressée est basculée dans un tableau local ; le miroir Rust prend un gestionnaire et rend la même bande figée, parce que la barrière s'exécute sans navigateur.

```hikari tsx
import { ref } from "vue";
import { HkTagDotRow, type HkTagDot } from "@celestia-island/hikari";

const palette: HkTagDot[] = [
  { key: "urgent", color: "#ef4444", label: "Urgent" },
  { key: "review", color: "#f59e0b", label: "Review" },
  { key: "shipped", color: "#22c55e", label: "Shipped" },
];
const applied = ref<string[]>([]);

const onToggle = (key: string) => {
  applied.value = applied.value.includes(key)
    ? applied.value.filter((entry) => entry !== key)
    : [...applied.value, key];
};

export default () => (
  <HkTagDotRow
    label="Tags"
    tags={palette.map((tag) => ({ ...tag, active: applied.value.includes(tag.key) }))}
    onToggle={onToggle}
  />
);
```

```hikari rust
rsx! {
    TagDotRow {
        label: Some("Tags".to_string()),
        tags: vec![
            HkTagDot { key: "urgent".to_string(), color: "#ef4444".to_string(), label: Some("Urgent".to_string()), active: true, ..Default::default() },
            HkTagDot { key: "review".to_string(), color: "#f59e0b".to_string(), label: Some("Review".to_string()), ..Default::default() },
            HkTagDot { key: "shipped".to_string(), color: "#22c55e".to_string(), label: Some("Shipped".to_string()), ..Default::default() },
        ],
        on_toggle: Some(EventHandler::new(|_key: String| {})),
    }
}
```

<!-- api:start -->
## API

### Vue

**Propriétés**

| Nom | Type | Défaut | Obligatoire |
| --- | --- | --- | --- |
| `tags` | `Array as PropType<HkTagDot[]>` | — | ✓ |
| `label` | `String` | `undefined` | — |

**Événements**

| Événement | Argument |
| --- | --- |
| `toggle` | — |

### Rust

**Propriétés** — `TagDotRow`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `tags` | `Vec<HkTagDot>` | `[]` | The tags in render order (Vue: `tags`, required there; the Rust default is the empty strip, which renders the group shell only). |
| `label` | `Option<String>` | `None` | Accessible name for the whole group (Vue: `label`; absent → no `aria-label` attribute, exactly like Vue's undefined). |
| `on_toggle` | `Option<EventHandler<String>>` | `None` | A dot was pressed; carries the tag `key` (Vue: the `toggle` emit). |

<!-- api:end -->

## Accessibilité

- La racine est un `div` avec `role="group"` ; `label` devient son `aria-label`. Sans lui, le groupe n'a pas de nom propre — les boutons individuels en ont encore un.
- Chaque point est un vrai `<button type="button">` dont le nom accessible est son `label`, ou sa `key` quand l'étiquette n'a pas de légende. La couleur n'est jamais le seul canal : un point appliqué est aussi `aria-pressed="true"`.
- `aria-pressed` est toujours présent (jamais omis), si bien qu'un lecteur d'écran annonce l'état actif comme l'état inactif, contrairement au marqueur `data-active` de présence seule que la feuille utilise pour l'anneau.
- Une étiquette désactivée porte l'attribut natif `disabled`, donc elle est sautée par l'ordre de tabulation et annoncée comme indisponible au lieu d'ignorer silencieusement la pression.
- Le `title` natif marque une séparation délibérée : Vue l'omet à dessein (le span de légende montre déjà le libellé, et `aria-label` couvre le cas du point seul), tandis que le miroir Rust émet `title={label}` dès qu'une légende est présente — l'infobulle du pointeur n'existe donc que là.

## Composants associés

- [Tag](./tag.md) — un libellé unique en lecture seule pour un contenu.
- [HkIconChip](./icon-chip.md) — un glyphe de tête décoratif, quand la marque est une icône plutôt qu'une couleur.
- [HkStatusPill](./status-pill.md) — une lecture d'état compacte qui n'est pas un contrôle.
