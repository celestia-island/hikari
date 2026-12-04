---
title: TagInput Champ d'étiquettes
icon: tags
component:
  layer: layer1
  group: text-inputs
  order: 90
  vue: HkTagInput
  rust: TagInput
---

# TagInput Champ d'étiquettes

`HkTagInput` est le champ d'édition d'étiquettes : les étiquettes sélectionnées vivent dans le champ sous forme de puces refermables, et un panneau de catalogue consultable bascule l'appartenance. La valeur est un tableau ordonné de clés — l'ordre est de l'état d'hôte, les ajouts s'ajoutent à la fin, les retraits s'épissent sur place, et un réordonnancement réécrit le même ordre.

- Un montant unique en texte décimal canonique est [HkMoneyInput](./money-input.md) ; un budget de jetons avec une unité est [HkTokenInput](./token-input.md).
- Un gabarit à trous de placeholders `{{ token }}` est [HkTemplateField](./template-field.md) — là, les puces sont un rendu d'une chaîne, pas un tableau de clés.

## Importation

```tsx
import { HkTagInput, type HkTagOption } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // TagInput, TagOption, TagInputSize
use hikari_components::prelude::*; // rsx!, VNode, EventHandler
```

Le composant ne possède aucun état de sélection : `add` / `remove` se déclenchent avec la clé, `update:modelValue` avec le tableau complet suivant, et c'est l'hôte qui réécrit le prop.

## Catalogue et panneau

`options` est le catalogue que le panneau liste — chaque option reste listée avec un glyphe de coche quand elle est sélectionnée, pour que « cette étiquette est-elle utilisée » se lise d'une seule passe. Les lignes sont strictement groupées : d'abord les options sélectionnées, dans l'ordre du `modelValue` de l'hôte, puis les options non sélectionnées dans l'ordre du catalogue. Basculer ne ferme jamais le panneau, et une requête filtre à l'intérieur des deux groupes sans les retrier. Une clé que le catalogue ne porte pas rend sa clé brute comme libellé de la puce, pour que les étiquettes personnalisées survivent aux modifications du catalogue.

```hikari tsx
import { ref, type CSSProperties } from "vue";
import { HkTagInput, type HkTagOption } from "@celestia-island/hikari";

const catalog: HkTagOption[] = [
  { key: "eu-west", label: "Europe (West)", meta: "fra1", flag: "🇪🇺" },
  { key: "us-east", label: "United States (East)", meta: "iad1", flag: "🇺🇸" },
  { key: "ap-northeast", label: "Asia Pacific (North-East)", meta: "hnd1", flag: "🇯🇵" },
  { key: "legacy", label: "Legacy cluster", meta: "retired", disabled: true },
];
const column: CSSProperties = { maxWidth: "26rem" };
const regions = ref<readonly string[]>(["eu-west", "us-east"]);

export default () => (
  <div style={column}>
    <HkTagInput
      modelValue={regions.value}
      onUpdate:modelValue={(keys: string[]) => {
        regions.value = keys;
      }}
      options={catalog}
      label="Deployment regions"
      hint="The first region is the primary one."
    />
  </div>
);
```

```hikari rust
let catalog = vec![
    TagOption { key: "eu-west".to_string(), label: "Europe (West)".to_string(), meta: Some("fra1".to_string()), flag: Some("🇪🇺".to_string()), ..Default::default() },
    TagOption { key: "us-east".to_string(), label: "United States (East)".to_string(), meta: Some("iad1".to_string()), flag: Some("🇺🇸".to_string()), ..Default::default() },
    TagOption { key: "ap-northeast".to_string(), label: "Asia Pacific (North-East)".to_string(), meta: Some("hnd1".to_string()), flag: Some("🇯🇵".to_string()), ..Default::default() },
    TagOption { key: "legacy".to_string(), label: "Legacy cluster".to_string(), meta: Some("retired".to_string()), disabled: true, ..Default::default() },
];
rsx! {
    div { style: "max-width:26rem",
        TagInput {
            model_value: vec!["eu-west".to_string(), "us-east".to_string()],
            options: catalog,
            label: Some("Deployment regions".to_string()),
            hint: Some("The first region is the primary one.".to_string()),
            id: Some("regions".to_string()),
        }
    }
}
```

Le miroir Rust rend le panneau sur place comme dernier enfant du champ ; Vue le téléporte dans la surface de popup partagée (un panneau sur le bureau, une feuille basse sur un téléphone), et c'est l'hôte qui possède la fermeture au clic extérieur et l'empilement.

## Étiquettes libres et capacité

Avec `allowCustom`, la requête tapée offre une ligne « Use … » de queue, pour que le champ puisse aussi créer une valeur. `maxTags` est un plafond de capacité : au plafond, toute affordance d'ajout devient inerte tandis que le × des puces retire encore — un champ plein peut toujours être vidé.

```hikari tsx
import { ref, type CSSProperties } from "vue";
import { HkTagInput, type HkTagOption } from "@celestia-island/hikari";

const catalog: HkTagOption[] = [
  { key: "cors", label: "CORS origin", keywords: "http tls" },
  { key: "admin", label: "Admin keyword" },
  { key: "beta", label: "Beta flag" },
];
const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "26rem" };
const keywords = ref<readonly string[]>(["cors", "beta"]);

export default () => (
  <div style={column}>
    <HkTagInput
      modelValue={keywords.value}
      onUpdate:modelValue={(keys: string[]) => {
        keywords.value = keys;
      }}
      options={catalog}
      allowCustom
      maxTags={3}
      label="Request filters"
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:26rem",
        TagInput {
            model_value: vec!["cors".to_string(), "beta".to_string()],
            options: vec![
                TagOption { key: "cors".to_string(), label: "CORS origin".to_string(), keywords: Some("http tls".to_string()), ..Default::default() },
                TagOption { key: "admin".to_string(), label: "Admin keyword".to_string(), ..Default::default() },
                TagOption { key: "beta".to_string(), label: "Beta flag".to_string(), ..Default::default() },
            ],
            allow_custom: true,
            max_tags: 3,
            label: Some("Request filters".to_string()),
            id: Some("filters".to_string()),
        }
    }
}
```

## Tailles

`size` choisit la hauteur du champ — `sm`, `md` (par défaut), `lg` — et la puce grandit avec elle : `sm` garde la petite puce, tout autre palier utilise la puce moyenne. `disabled` retire entièrement l'input en ligne, parce qu'un contrôle désactivé ne doit pas être focalisable, et rend le substitut comme du texte statique ; la boîte porte alors la légende elle-même avec `role="group"`.

```hikari tsx
import { type CSSProperties } from "vue";
import { HkTagInput, type HkTagOption } from "@celestia-island/hikari";

const catalog: HkTagOption[] = [
  { key: "ops", label: "Ops" },
  { key: "billing", label: "Billing" },
];
const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "24rem" };

export default () => (
  <div style={column}>
    <HkTagInput modelValue={["ops"]} options={catalog} size="sm" label="Small" />
    <HkTagInput modelValue={["ops", "billing"]} options={catalog} size="md" label="Medium" />
    <HkTagInput modelValue={["ops"]} options={catalog} size="lg" label="Large" />
    <HkTagInput modelValue={["ops"]} options={catalog} disabled label="Disabled" placeholder="No tags" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:24rem",
        TagInput {
            model_value: vec!["ops".to_string()],
            options: vec![
                TagOption { key: "ops".to_string(), label: "Ops".to_string(), ..Default::default() },
                TagOption { key: "billing".to_string(), label: "Billing".to_string(), ..Default::default() },
            ],
            size: TagInputSize::Sm,
            label: Some("Small".to_string()),
            id: Some("tags-sm".to_string()),
        }
        TagInput {
            model_value: vec!["ops".to_string(), "billing".to_string()],
            options: vec![
                TagOption { key: "ops".to_string(), label: "Ops".to_string(), ..Default::default() },
                TagOption { key: "billing".to_string(), label: "Billing".to_string(), ..Default::default() },
            ],
            size: TagInputSize::Md,
            label: Some("Medium".to_string()),
            id: Some("tags-md".to_string()),
        }
        TagInput {
            model_value: vec!["ops".to_string()],
            options: vec![
                TagOption { key: "ops".to_string(), label: "Ops".to_string(), ..Default::default() },
                TagOption { key: "billing".to_string(), label: "Billing".to_string(), ..Default::default() },
            ],
            size: TagInputSize::Lg,
            label: Some("Large".to_string()),
            id: Some("tags-lg".to_string()),
        }
        TagInput {
            model_value: vec!["ops".to_string()],
            options: vec![
                TagOption { key: "ops".to_string(), label: "Ops".to_string(), ..Default::default() },
                TagOption { key: "billing".to_string(), label: "Billing".to_string(), ..Default::default() },
            ],
            disabled: true,
            label: Some("Disabled".to_string()),
            placeholder: Some("No tags".to_string()),
            id: Some("tags-off".to_string()),
        }
    }
}
```

<!-- api:start -->
## API

### Vue

**Propriétés**

| Nom | Type | Défaut | Obligatoire |
| --- | --- | --- | --- |
| `modelValue` | `Array as PropType<readonly string[]>` | `() => [] as readonly string[]` | — |
| `options` | `Array as PropType<readonly HkTagOption[]>` | `() => [] as readonly HkTagOption[]` | — |
| `allowCustom` | `Boolean` | `false` | — |
| `label` | `String` | `undefined` | — |
| `placeholder` | `String` | `undefined` | — |
| `hint` | `String` | `undefined` | — |
| `disabled` | `Boolean` | `false` | — |
| `size` | <code>String as PropType&lt;"sm" &#124; "md" &#124; "lg"&gt;</code> | `"md"` | — |
| `maxTags` | `Number` | `undefined` | — |
| `searchPlaceholder` | `String` | `undefined` | — |
| `emptyText` | `String` | `undefined` | — |

**Événements**

| Événement | Argument |
| --- | --- |
| `update:modelValue` | `string[]` |
| `add` | `string` |
| `remove` | `string` |
| `update:open` | `boolean` |

### Rust

**Propriétés** — `TagInput`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `model_value` | `Vec<String>` | `[]` | Selected keys, IN HOST ORDER (order is meaningful to hosts; add appends, remove splices). |
| `options` | `Vec<TagOption>` | `[]` | The catalog the panel lists. |
| `allow_custom` | `bool` | `false` | Offer the trailing "Use “&lt;query&gt;”" row (free-text tags). |
| `label` | `Option<String>` | `None` | Field caption; also names the panel and the control. |
| `placeholder` | `Option<String>` | `None` | Shown inside the field while no tag &amp; query — the inline input's placeholder. |
| `hint` | `Option<String>` | `None` | Muted helper line under the field. |
| `disabled` | `bool` | `false` | — |
| `size` | `TagInputSize` | `TagInputSize::Md` | — |
| `max_tags` | `u32` | `0` | Capacity cap; 0 means unlimited. |
| `search_placeholder` | `Option<String>` | `None` | Search field placeholder; falls back to `t("hikari::tagInput.search", "Search")`. |
| `empty_text` | `Option<String>` | `None` | "No matches" row text; falls back to `t("hikari::tagInput.empty", "No matches")`. |
| `id` | `Option<String>` | `None` | Element id the caption's `for` points at, and the seed of the listbox / row / custom stop ids (Vue generates one with `useId`; tairitsu has no analogue, so nothing is emitted when this is `None`). |
| `listbox_id` | `Option<String>` | `None` | Explicit listbox id; derived as `{id}-listbox` when omitted. |
| `open` | `bool` | `false` | Panel visibility (Vue: the local `open`). |
| `query` | `String` | `""` | The inline query (Vue: the local `query`). |
| `active_index` | `i32` | `-1` | The keyboard cursor: an index into the stops, `-1` = nothing active (Vue: the local `activeIndex`). |
| `onupdate_model_value` | `Option<EventHandler<Vec<String>>>` | `None` | Vue: `update:modelValue` — the full next array. |
| `onadd` | `Option<EventHandler<String>>` | `None` | Vue: the `add` emit (fires before `update:modelValue`). |
| `onremove` | `Option<EventHandler<String>>` | `None` | Vue: the `remove` emit (fires before `update:modelValue`). |
| `onupdate_open` | `Option<EventHandler<bool>>` | `None` | Vue: the `open` emit (every open/close edge). |
| `onquery` | `Option<EventHandler<String>>` | `None` | The inline query's writer — the Rust-side stand-in for Vue's local `query` ref writes (row filtering, "Use …" consumption). |
| `onactive` | `Option<EventHandler<i32>>` | `None` | The cursor's writer — the Rust-side stand-in for Vue's local `activeIndex` writes. |

<!-- api:end -->

## Accessibilité

- L'input en ligne est une zone de saisie combinée : `role="combobox"`, `aria-expanded`, `aria-controls` (l'identifiant de la liste) et `aria-autocomplete="list"` ; les lignes sont `role="option"` avec `aria-selected`, et la ligne active est publiée comme `aria-activedescendant` pour que le focus ne quitte jamais le champ.
- Flèche bas / Flèche haut parcourent les lignes visibles et la ligne personnalisée (toujours la dernière étape), en bouclant aux deux extrémités ; Entrée active la ligne active, et sans ligne active elle ajoute la première ligne que la requête peut encore ajouter — une ligne sélectionnée n'est jamais une cible aveugle d'Entrée, donc Entrée ne peut pas retirer l'étiquette que l'utilisateur regarde.
- Retour arrière sur une requête vide retire la dernière étiquette ; Échap replie le panneau une fois et ne rejette jamais une étiquette validée.
- Alt+Flèche haut / Alt+Flèche bas déplace la ligne active sélectionnée d'un cran dans le groupe sélectionné — la moitié clavier du réordonnancement, avec des butées fermes aux bords du groupe.
- Le chevron est un vrai bouton nommé par le titre du champ (le `label`, sinon « Tags » localisé), et le × de chaque puce nomme l'étiquette qu'il retire.

## Composants associés

- [HkMoneyInput](./money-input.md) — un montant en devise sur du texte décimal canonique.
- [HkTokenInput](./token-input.md) — un budget de jetons avec un sélecteur d'unité.
- [HkTemplateField](./template-field.md) — l'éditeur de gabarits à trous `{{ token }}`.
- [HkPlaceholderMarquee](./placeholder-marquee.md) — la stratégie de débordement pour un substitut qui ne tient pas.
