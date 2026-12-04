---
title: IconButtonGroup Groupe de boutons à icône
icon: columns-3
component:
  layer: layer1
  group: buttons
  order: 30
  vue: HkIconButtonGroup
  rust: IconButtonGroup
---

# IconButtonGroup Groupe de boutons à icône

`HkIconButtonGroup` est le membre à icône seule de la famille des groupes de boutons : une rangée de boutons à icône qui forment UN seul contrôle. Il a trois modes qui décident de ce que le groupe signifie — `buttons`, une bande d'actions ; `single`, un groupe de boutons radio ; `multiple`, un jeu de bascules — et trois traitements visuels indépendants du sens : `track` (par défaut), `plain` et `slider`.

- Des actions indépendantes qui partagent simplement une rangée sont des [HkIconButton](./icon-button.md) séparés, chacun avec son propre cadre et son propre espacement. Un groupe est un sélecteur, ou une barre d'outils dont les commandes vont ensemble.
- Pour une version textuelle de la même bande, voir la famille des onglets ; ce composant est la même grammaire sans libellés.

## Importation

```tsx
import { HkIconButtonGroup, type HkIconButtonGroupOption } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // IconButtonGroup, IconButtonGroupMode, …
use hikari_components::prelude::*; // rsx!, VNode, Icon, MdiIcon, HkIconButtonGroupOption
```

## Bande d'actions

Dans le mode `buttons` par défaut, le groupe ne porte aucune sélection : chaque pression émet `select` avec la `key` de l'option. Chaque élément prend son infobulle dans son `label`, et ce libellé est aussi le nom accessible du bouton à icône seule — c'est pourquoi il est obligatoire.

```hikari tsx
import { HkIcon, HkIconButtonGroup, type HkIconButtonGroupOption } from "@celestia-island/hikari";

const actions: HkIconButtonGroupOption[] = [
  { key: "copy", label: "Copy", icon: <HkIcon name="Copy" size={20} /> },
  { key: "rename", label: "Rename", icon: <HkIcon name="Pencil" size={20} /> },
  { key: "star", label: "Favourite", icon: <HkIcon name="Star" size={20} /> },
];

export default () => <HkIconButtonGroup options={actions} aria-label="File actions" />;
```

```hikari rust
rsx! {
    IconButtonGroup {
        aria_label: Some("File actions".to_string()),
        options: vec![
            HkIconButtonGroupOption::new("copy", MdiIcon::ContentCopy, "Copy"),
            HkIconButtonGroupOption::new("rename", MdiIcon::Pencil, "Rename"),
            HkIconButtonGroupOption::new("star", MdiIcon::Star, "Favourite"),
        ],
    }
}
```

## Sélection unique

Avec `mode="single"`, le groupe est un groupe de boutons radio : une clé active, `v-model` la porte, et appuyer sur l'élément déjà actif ne fait rien. La variante `slider` place un curseur glissant derrière l'élément actif ; elle n'existe que dans ce mode.

```hikari tsx
import { HkIcon, HkIconButtonGroup, type HkIconButtonGroupOption } from "@celestia-island/hikari";

const views: HkIconButtonGroupOption[] = [
  { key: "table", label: "Table", icon: <HkIcon name="Table" size={20} /> },
  { key: "board", label: "Board", icon: <HkIcon name="Kanban" size={20} /> },
  { key: "timeline", label: "Timeline", icon: <HkIcon name="LayoutDashboard" size={20} /> },
];

export default () => (
  <HkIconButtonGroup options={views} mode="single" variant="slider" modelValue="table" aria-label="View" />
);
```

```hikari rust
rsx! {
    IconButtonGroup {
        aria_label: Some("View".to_string()),
        mode: IconButtonGroupMode::Single,
        variant: IconButtonGroupVariant::Slider,
        value: Some("table".to_string()),
        options: vec![
            HkIconButtonGroupOption::new("table", MdiIcon::Table, "Table"),
            HkIconButtonGroupOption::new("board", MdiIcon::ViewDashboard, "Board"),
            HkIconButtonGroupOption::new("timeline", MdiIcon::ViewColumn, "Timeline"),
        ],
    }
}
```

## Sélection multiple

Avec `mode="multiple"`, chaque élément bascule indépendamment et `v-model` est le tableau des clés actives ; chaque élément publie `aria-pressed`. Ici, deux des trois sont actifs.

```hikari tsx
import { HkIcon, HkIconButtonGroup, type HkIconButtonGroupOption } from "@celestia-island/hikari";

const marks: HkIconButtonGroupOption[] = [
  { key: "star", label: "Favourite", icon: <HkIcon name="Star" size={20} /> },
  { key: "watch", label: "Watch", icon: <HkIcon name="Bell" size={20} /> },
  { key: "tag", label: "Label", icon: <HkIcon name="Tag" size={20} /> },
];

export default () => (
  <HkIconButtonGroup options={marks} mode="multiple" modelValue={["star", "watch"]} aria-label="Marks" />
);
```

```hikari rust
rsx! {
    IconButtonGroup {
        aria_label: Some("Marks".to_string()),
        mode: IconButtonGroupMode::Multiple,
        values: vec!["star".to_string(), "watch".to_string()],
        options: vec![
            HkIconButtonGroupOption::new("star", MdiIcon::Star, "Favourite"),
            HkIconButtonGroupOption::new("watch", MdiIcon::Bell, "Watch"),
            HkIconButtonGroupOption::new("tag", MdiIcon::Tag, "Label"),
        ],
    }
}
```

## Traitements, tailles et éléments désactivés

`track` est la bande encadrée et en retrait, `plain` abandonne le cadre et laisse chaque élément teinter son propre état actif, `slider` ajoute le curseur. Les trois tailles — `sm`, `md` (par défaut), `lg` — font un palier de plus que celles du bouton à icône. Une seule option peut être `disabled` pendant que ses voisines restent actives ; le prop `disabled` du groupe verrouille tous les éléments.

```hikari tsx
import { HkIcon, HkIconButtonGroup, type HkIconButtonGroupOption } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "flex", flexDirection: "column", gap: "16px", alignItems: "flex-start" };
const views: HkIconButtonGroupOption[] = [
  { key: "table", label: "Table", icon: <HkIcon name="Table" size={20} /> },
  { key: "board", label: "Board", icon: <HkIcon name="Kanban" size={20} /> },
  {
    key: "timeline",
    label: "Timeline",
    icon: <HkIcon name="LayoutDashboard" size={20} />,
    disabled: true,
  },
];

export default () => (
  <div style={column}>
    <HkIconButtonGroup options={views} mode="single" variant="plain" modelValue="table" aria-label="View, plain" />
    <HkIconButtonGroup options={views} mode="single" variant="track" modelValue="board" aria-label="View, track" />
    <HkIconButtonGroup options={views} mode="single" variant="track" size="lg" modelValue="table" aria-label="View, large" />
    <HkIconButtonGroup options={views} mode="single" disabled aria-label="View, locked" />
  </div>
);
```

```hikari rust
let views = || {
    vec![
        HkIconButtonGroupOption::new("table", MdiIcon::Table, "Table"),
        HkIconButtonGroupOption::new("board", MdiIcon::ViewDashboard, "Board"),
        HkIconButtonGroupOption {
            key: "timeline".to_string(),
            icon: MdiIcon::ViewColumn,
            label: "Timeline".to_string(),
            tooltip: None,
            disabled: true,
        },
    ]
};
rsx! {
    div { style: "display:flex;flex-direction:column;gap:16px;align-items:flex-start",
        IconButtonGroup {
            aria_label: Some("View, plain".to_string()),
            mode: IconButtonGroupMode::Single,
            variant: IconButtonGroupVariant::Plain,
            value: Some("table".to_string()),
            options: views(),
        }
        IconButtonGroup {
            aria_label: Some("View, track".to_string()),
            mode: IconButtonGroupMode::Single,
            value: Some("board".to_string()),
            options: views(),
        }
        IconButtonGroup {
            aria_label: Some("View, large".to_string()),
            mode: IconButtonGroupMode::Single,
            size: IconButtonGroupSize::Lg,
            value: Some("table".to_string()),
            options: views(),
        }
        IconButtonGroup {
            aria_label: Some("View, locked".to_string()),
            mode: IconButtonGroupMode::Single,
            disabled: true,
            options: views(),
        }
    }
}
```

## Interaction

`update:modelValue` rapporte la valeur suivante — une chaîne en mode `single`, un tableau en mode `multiple` — et `select` se déclenche juste après, avec la clé qui a été pressée. Le groupe est contrôlé : l'hôte possède la valeur. L'exemple change la vue ; le miroir Rust est contrôlé de la même façon (`value` / `values` plus `on_value_change`), il n'a donc pas de capture séparée ici.

```hikari tsx
import { ref } from "vue";
import { HkIcon, HkIconButtonGroup, type HkIconButtonGroupOption } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const views: HkIconButtonGroupOption[] = [
  { key: "table", label: "Table", icon: <HkIcon name="Table" size={20} /> },
  { key: "board", label: "Board", icon: <HkIcon name="Kanban" size={20} /> },
  { key: "timeline", label: "Timeline", icon: <HkIcon name="LayoutDashboard" size={20} /> },
];
const row: CSSProperties = { display: "flex", gap: "16px", alignItems: "center" };

export default () => {
  const view = ref("table");
  return (
    <div style={row}>
      <HkIconButtonGroup
        options={views}
        mode="single"
        variant="slider"
        modelValue={view.value}
        onUpdate:modelValue={(value) => {
          view.value = String(value);
        }}
        aria-label="View"
      />
      <span>Current view: {view.value}</span>
    </div>
  );
};
```

<!-- api:start -->
## API

### Vue

**Propriétés**

| Nom | Type | Défaut | Obligatoire |
| --- | --- | --- | --- |
| `options` | `asPropType<HkIconButtonGroupOption[]>(Array)` | — | ✓ |
| `modelValue` | <code>[String, Array] as PropType&lt;string &#124; string[] &#124; null&gt;</code> | `null` | — |
| `mode` | <code>String as PropType&lt;"buttons" &#124; "single" &#124; "multiple"&gt;</code> | `"buttons"` | — |
| `variant` | <code>String as PropType&lt;"track" &#124; "plain" &#124; "slider"&gt;</code> | `"track"` | — |
| `size` | <code>String as PropType&lt;"sm" &#124; "md" &#124; "lg"&gt;</code> | `"md"` | — |
| `disabled` | `Boolean` | `false` | — |
| `tooltipPlacement` | `String as PropType<TooltipPlacement>` | `"top"` | — |
| `tooltipDelay` | `Number` | `300` | — |

**Événements**

| Événement | Argument |
| --- | --- |
| `update:modelValue` | <code>string &#124; string[]</code> |
| `select` | `string` |

### Rust

**Propriétés** — `IconButtonGroup`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `options` | `Vec<HkIconButtonGroupOption>` | `[]` | The items, in render order. |
| `value` | `Option<String>` | `None` | The active key — read in `single` mode only (`None` = nothing active). |
| `values` | `Vec<String>` | `[]` | The active keys — read in `multiple` mode only (empty = nothing active). |
| `mode` | `IconButtonGroupMode` | `IconButtonGroupMode::Buttons` | The semantic mode (radiogroup / toggle set / plain action strip). |
| `variant` | `IconButtonGroupVariant` | `IconButtonGroupVariant::Track` | The visual treatment, orthogonal to `mode`. |
| `size` | `IconButtonGroupSize` | `IconButtonGroupSize::Md` | The size step (also picks the glyph size). |
| `disabled` | `bool` | `false` | Kill the whole group: every item renders disabled and no click fires (Vue: `disabled`). |
| `tooltip_placement` | `TooltipPlacement` | `TooltipPlacement::Top` | Where the per-item tooltip is anchored (Vue: `tooltipPlacement`). |
| `tooltip_delay` | `u32` | `TOOLTIP_DEFAULT_DELAY_MS (300)` | Milliseconds before the tooltip appears (Vue: `tooltipDelay`, 300 — the same default the mirrored `Tooltip` carries). |
| `aria_label` | `Option<String>` | `None` | The group's accessible name. |
| `class` | `String` | `""` | Extra class appended to the root class list (Vue: class fallthrough). |
| `on_select` | `Option<EventHandler<String>>` | `None` | An item was activated (or toggled). |
| `on_value_change` | `Option<EventHandler<IconButtonGroupValue>>` | `None` | The v-model ring: fires BEFORE `on_select`, with the value Vue's `update:modelValue` would carry for this mode. |

<!-- api:end -->

## Accessibilité

- Chaque option a besoin d'un `label` : c'est le nom accessible d'un bouton à icône seule et le texte par défaut de son infobulle. Un `tooltip` vide sur une option supprime l'infobulle, jamais le nom.
- Le mode `single` publie `role="radiogroup"` et `aria-checked` sur les éléments ; `multiple` publie `aria-pressed`.
- Tous les éléments sont tabulables dans chaque mode — le clavier atteint chacun d'eux, mais le groupe n'implémente pas de tabindex mobile.

## Composants associés

- [HkIconButton](./icon-button.md) — le bouton à icône unique dont le groupe est fait.
- [Button](./button.md) — le bouton textuel de la même famille.
- [HkFab](./fab.md) — un bouton flottant dont le cadran rapide est une bande verticale d'actions libellées.
