---
title: Button Bouton
icon: rectangle-horizontal
component:
  layer: layer1
  group: buttons
  order: 10
  vue: HkButton
  rust: Button
---

# Button Bouton

`HkButton` est le bouton canonique du système de design : un élément `<button>` natif avec cinq variantes sémantiques, quatre paliers de taille, un glyphe de tête ou de queue facultatif, une puce de raccourci clavier, un état occupé et un nom accessible. Recourez-y chaque fois que l'utilisateur déclenche une action — la soumission d'un formulaire, le pied d'un dialogue, une commande de barre d'outils.

- Pour un déclencheur à icône seule dans une rangée d'habillage dense, utilisez [HkIconButton](./icon-button.md) : la même famille dans une empreinte carrée.
- Pour l'action primaire flottante unique d'une page, utilisez [HkFab](./fab.md).
- Pour un « en ajouter un » en pointillés, utilisez [HkAddTile](./add-tile.md).

## Importation

```tsx
import { HkButton } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Button, ButtonVariant, ButtonSize
use hikari_components::prelude::*; // rsx!, VNode, Icon, MdiIcon
```

La forme Rust est une fonction ordinaire, `Button(ButtonProps { … })`. Dans `rsx!`, chaque prop peut être omise — une prop omise prend sa valeur par défaut — et les enfants du composant remplissent son slot par défaut. Les exemples ci-dessous omettent les importations que la page vient de montrer.

## Variantes

La variante choisit l'encre et le remplissage : `primary` (par défaut) pour l'action principale unique d'une surface, `secondary` pour les compagnes d'une action primaire, `outline` pour une action encadrée plus discrète, `ghost` pour une action qui vit à l'intérieur d'un autre contenu, et `danger` pour une action destructrice.

```hikari tsx
import { HkButton } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "12px", alignItems: "center", flexWrap: "wrap" };

export default () => (
  <div style={row}>
    <HkButton variant="primary">Primary</HkButton>
    <HkButton variant="secondary">Secondary</HkButton>
    <HkButton variant="outline">Outline</HkButton>
    <HkButton variant="ghost">Ghost</HkButton>
    <HkButton variant="danger">Danger</HkButton>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:12px;align-items:center;flex-wrap:wrap",
        Button { variant: ButtonVariant::Primary, "Primary" }
        Button { variant: ButtonVariant::Secondary, "Secondary" }
        Button { variant: ButtonVariant::Outline, "Outline" }
        Button { variant: ButtonVariant::Ghost, "Ghost" }
        Button { variant: ButtonVariant::Danger, "Danger" }
    }
}
```

## Tailles

Quatre paliers, `xs` / `sm` / `md` / `lg` ; `md` est la valeur par défaut. Le palier règle la marge intérieure, la hauteur minimale et la taille de police ; le glyphe reste à 16 px à chaque palier.

```hikari tsx
import { HkButton } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "12px", alignItems: "center", flexWrap: "wrap" };

export default () => (
  <div style={row}>
    <HkButton size="xs">Extra small</HkButton>
    <HkButton size="sm">Small</HkButton>
    <HkButton size="md">Medium</HkButton>
    <HkButton size="lg">Large</HkButton>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:12px;align-items:center;flex-wrap:wrap",
        Button { size: ButtonSize::Xs, "Extra small" }
        Button { size: ButtonSize::Sm, "Small" }
        Button { size: ButtonSize::Md, "Medium" }
        Button { size: ButtonSize::Lg, "Large" }
    }
}
```

## Glyphes, libellés et raccourcis

`icon` et `suffix` placent un glyphe de 16 px avant et après le libellé, et `shortcut` rend une puce `kbd` à la fin. Un bouton qui porte un glyphe sans texte se réduit au même carré qu'un bouton à icône. Passez `label` plutôt qu'un slot par défaut quand le libellé doit aussi servir de nom accessible — ce qu'il doit faire avec `collapseLabel`, le point de rupture sous lequel le libellé visible disparaît.

Dans la forme Vue, `icon` et `suffix` sont des noms de registre (des noms d'export lucide comme `"Plus"`) ; dans la forme Rust, ce sont des slots d'éléments, donc l'exemple passe l'`Icon` de la crate elle-même.

```hikari tsx
import { HkButton } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "12px", alignItems: "center", flexWrap: "wrap" };

export default () => (
  <div style={row}>
    <HkButton icon="Plus" label="New document" />
    <HkButton label="Continue" suffix="ArrowRight" />
    <HkButton shortcut="Ctrl+K" label="Search" />
    <HkButton icon="Check" label="Done" variant="outline" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:12px;align-items:center;flex-wrap:wrap",
        Button {
            icon: Some(rsx! { Icon { icon: MdiIcon::Plus, size: 16 } }),
            label: Some("New document".to_string()),
        }
        Button {
            label: Some("Continue".to_string()),
            suffix: Some(rsx! { Icon { icon: MdiIcon::ArrowRight, size: 16 } }),
        }
        Button { shortcut: Some("Ctrl+K".to_string()), label: Some("Search".to_string()) }
        Button {
            variant: ButtonVariant::Outline,
            icon: Some(rsx! { Icon { icon: MdiIcon::Check, size: 16 } }),
            label: Some("Done".to_string()),
        }
    }
}
```

## États

`loading` remplace le glyphe par un anneau, pose `aria-busy` et désactive le bouton tout en le gardant monté ; `disabled` est l'état désactivé natif ; `block` étire le bouton à toute la largeur de son conteneur.

```hikari tsx
import { HkButton } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "12px", alignItems: "center", flexWrap: "wrap" };
const full: CSSProperties = { width: "100%" };

export default () => (
  <div style={row}>
    <HkButton loading label="Saving" />
    <HkButton disabled label="Disabled" />
    <HkButton variant="outline" disabled label="Unavailable" />
    <div style={full}>
      <HkButton block label="Full width" />
    </div>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:12px;align-items:center;flex-wrap:wrap",
        Button { loading: true, label: Some("Saving".to_string()) }
        Button { disabled: true, label: Some("Disabled".to_string()) }
        Button { variant: ButtonVariant::Outline, disabled: true, label: Some("Unavailable".to_string()) }
        div { style: "width:100%",
            Button { block: true, label: Some("Full width".to_string()) }
        }
    }
}
```

## Interaction

L'événement `click` porte le `MouseEvent` natif. L'exemple compte les pressions ; la forme Rust n'a pas de capture ici parce qu'une capture est une image fixe — elle n'exécute jamais de gestionnaire d'événement. `onclick` est le prop Rust qui reçoit le même événement.

```hikari tsx
import { ref } from "vue";
import { HkButton } from "@celestia-island/hikari";

export default () => {
  const count = ref(0);
  return (
    <HkButton
      onClick={() => {
        count.value += 1;
      }}
    >
      Clicked {count.value} {count.value === 1 ? "time" : "times"}
    </HkButton>
  );
};
```

<!-- api:start -->
## API

### Vue

**Propriétés**

| Nom | Type | Défaut | Obligatoire |
| --- | --- | --- | --- |
| `variant` | `String as PropType<ButtonVariant>` | `"primary"` | — |
| `size` | `String as PropType<ButtonSize>` | `"md"` | — |
| `loading` | `Boolean` | `false` | — |
| `disabled` | `Boolean` | `false` | — |
| `block` | `Boolean` | `false` | — |
| `ariaLabel` | `String` | `undefined` | — |
| `shortcut` | `String` | `undefined` | — |
| `icon` | `String` | `undefined` | — |
| `suffix` | `String` | `undefined` | — |
| `label` | `String` | `undefined` | — |
| `collapseLabel` | `String as PropType<ButtonLabelCollapse>` | `undefined` | — |

**Événements**

| Événement | Argument |
| --- | --- |
| `click` | `MouseEvent` |

### Rust

**Propriétés** — `Button`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `variant` | `ButtonVariant` | `ButtonVariant::Primary` | Semantic variant (`hk-btn-{variant}`); also the ink/fill pair. |
| `size` | `ButtonSize` | `ButtonSize::Md` | Size step (`hk-btn-{size}`). |
| `loading` | `bool` | `false` | Busy state: renders the SMIL ring, hides the prefix glyph and forces `disabled` (Vue: <code>disabled &#124;&#124; loading</code>) while keeping the button mounted and `aria-busy`. |
| `disabled` | `bool` | `false` | Native `disabled` (plus `loading`, which disables as well). |
| `block` | `bool` | `false` | Full-width presentation (`hk-btn-block`); also suppresses the label-collapse class (a full-width button has nothing to collapse into). |
| `aria_label` | `Option<String>` | `None` | Accessible name override; when unset the `label` text is used (Vue: `ariaLabel ?? label`). |
| `label` | `Option<String>` | `None` | Plain-text label rendered in `.hk-btn-label` after the glyph. |
| `collapse_label` | `Option<ButtonLabelCollapse>` | `None` | Breakpoint below which the label hides and the button collapses to the icon-only square. |
| `shortcut` | `Option<String>` | `None` | Keyboard shortcut hint, rendered as `HKbd` (`size: sm`) in a trailing chip. |
| `icon` | `Option<Element>` | `None` | Prefix glyph slot, rendered inside `.hk-btn-icon` and hidden while `loading` (Vue: the `icon` name prop through `HIcon`; see the file header delta). |
| `suffix` | `Option<Element>` | `None` | Suffix glyph slot, rendered inside `.hk-btn-suffix` (stays visible while loading, like Vue). |
| `children` | `Element` | `(empty)` | Default slot: the button body when no `label` text is given. |
| `onclick` | `Option<EventHandler<MouseEvent>>` | `None` | Click handler (Vue: the `click` emit). |
| `onmouseenter` | `Option<EventHandler<MouseEvent>>` | `None` | Pointer-enter handler on the root `<button>` (Vue: an `onMouseenter` listener reaches the root through the `$attrs` fallthrough). |
| `onmouseleave` | `Option<EventHandler<MouseEvent>>` | `None` | Pointer-leave handler on the root `<button>` (Vue: `onMouseleave` through the fallthrough). |
| `attrs` | `Vec<(String, String)>` | `[]` | Attributes set on the root `<button>` by name, after the component's own: `title`, `id`, `form`, `data-*`, `aria-*`, test hooks (Vue: the `$attrs` fallthrough). |
| `class` | `String` | `""` | Extra class appended after the whole `.hk-btn*` family (Vue merges `attrs.class` last). |
| `style` | `String` | `""` | Host `style` attribute (Vue: <code>attrs.style &#124;&#124; undefined</code> — omitted when empty). |
| `button_type` | `String` | `"button".to_string()` | `type` attribute (Vue: <code>attrs.type &#124;&#124; "button"</code>). |
| `autofocus` | `bool` | `false` | Autofocus attribute (Vue: attrs passthrough). |

<!-- api:end -->

## Accessibilité

- Le bouton est un vrai `<button>` : il est focalisable et réagit à Entrée et à Espace. Son nom accessible est le prop `ariaLabel`, sinon le prop `label`, sinon le texte du slot par défaut.
- Un bouton à icône seule a besoin d'un `ariaLabel` explicite — un glyphe seul ne nomme rien.
- Pendant `loading`, le bouton publie `aria-busy="true"` et l'attribut natif `disabled`, si bien que les technologies d'assistance annoncent l'état occupé plutôt qu'un contrôle qui disparaît.
- Avec `collapseLabel`, le libellé visible disparaît sous le point de rupture mais `label` reste le nom accessible.

## Composants associés

- [HkIconButton](./icon-button.md) — le membre carré et à icône seule de la famille.
- [HkFab](./fab.md) — le bouton d'action flottant, avec un cadran rapide facultatif.
- [HkAuthSubmitButton](./auth-submit-button.md) — un bouton pleine largeur qui déroule le cycle de vie du défi de connexion.
- [HkSupplementInset](./supplement-inset.md) — une surface de bouton avec un contrôle secondaire révélé au survol.
