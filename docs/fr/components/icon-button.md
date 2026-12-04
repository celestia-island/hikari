---
title: IconButton Bouton à icône
icon: mouse-pointer
component:
  layer: layer1
  group: buttons
  order: 20
  vue: HkIconButton
  rust: IconButton
---

# IconButton Bouton à icône

`HkIconButton` est le déclencheur carré à icône seule que chaque rangée d'habillage utilise : barres d'outils, en-têtes de page, lignes de liste, en-têtes de dialogue. Il existe en six tailles de boîte de 16 px à 40 px et cinq encres, et il peut porter son propre point d'état.

- Plusieurs boutons à icône apparentés qui agissent comme un seul contrôle — un sélecteur de vue, un jeu de bascules, une barre d'outils serrée — relèvent d'un [HkIconButtonGroup](./icon-button-group.md), qui ajoute l'infobulle et la piste partagée.
- Un bouton textuel qui ne contient qu'un glyphe se réduit au même carré ; gardez-le en [Button](./button.md) quand un libellé est susceptible de revenir.

## Importation

```tsx
import { HkIconButton } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // IconButton, IconButtonVariant, IconButtonSize
use hikari_components::prelude::*; // rsx!, VNode, Icon, MdiIcon
```

## Variantes

La variante est l'encre : `ghost` (par défaut) ne dessine que le glyphe, `primary`, `secondary`, `danger` et `success` remplissent le carré. Un bouton à icône a toujours besoin d'un nom accessible — passez `aria-label`.

```hikari tsx
import { HkIconButton } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "12px", alignItems: "center" };

export default () => (
  <div style={row}>
    <HkIconButton icon="Plus" aria-label="Add" />
    <HkIconButton icon="Plus" variant="primary" aria-label="Add" />
    <HkIconButton icon="Plus" variant="secondary" aria-label="Add" />
    <HkIconButton icon="Plus" variant="danger" aria-label="Remove" />
    <HkIconButton icon="Plus" variant="success" aria-label="Approve" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:12px;align-items:center",
        IconButton { icon: Some(MdiIcon::Plus), aria_label: Some("Add".to_string()) }
        IconButton { icon: Some(MdiIcon::Plus), variant: IconButtonVariant::Primary, aria_label: Some("Add".to_string()) }
        IconButton { icon: Some(MdiIcon::Plus), variant: IconButtonVariant::Secondary, aria_label: Some("Add".to_string()) }
        IconButton { icon: Some(MdiIcon::Plus), variant: IconButtonVariant::Danger, aria_label: Some("Remove".to_string()) }
        IconButton { icon: Some(MdiIcon::Plus), variant: IconButtonVariant::Success, aria_label: Some("Approve".to_string()) }
    }
}
```

## Tailles

Six paliers de boîte en pixels : 16, 24, 28, 32 (par défaut), 36 et 40. Le palier de 28 px correspond à l'habillage d'en-tête ; le glyphe grandit avec la boîte. Dans la forme Vue, `icon` est un nom de registre (un nom d'export lucide comme `"Search"`) ; dans la forme Rust, c'est un `MdiIcon` typé.

```hikari tsx
import { HkIconButton } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "12px", alignItems: "center" };

export default () => (
  <div style={row}>
    <HkIconButton icon="Search" size={16} aria-label="Search" />
    <HkIconButton icon="Search" size={24} aria-label="Search" />
    <HkIconButton icon="Search" size={28} aria-label="Search" />
    <HkIconButton icon="Search" size={32} aria-label="Search" />
    <HkIconButton icon="Search" size={36} aria-label="Search" />
    <HkIconButton icon="Search" size={40} aria-label="Search" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:12px;align-items:center",
        IconButton { icon: Some(MdiIcon::Magnify), size: IconButtonSize::S16, aria_label: Some("Search".to_string()) }
        IconButton { icon: Some(MdiIcon::Magnify), size: IconButtonSize::S24, aria_label: Some("Search".to_string()) }
        IconButton { icon: Some(MdiIcon::Magnify), size: IconButtonSize::S28, aria_label: Some("Search".to_string()) }
        IconButton { icon: Some(MdiIcon::Magnify), size: IconButtonSize::S32, aria_label: Some("Search".to_string()) }
        IconButton { icon: Some(MdiIcon::Magnify), size: IconButtonSize::S36, aria_label: Some("Search".to_string()) }
        IconButton { icon: Some(MdiIcon::Magnify), size: IconButtonSize::S40, aria_label: Some("Search".to_string()) }
    }
}
```

## Point d'état, title et état désactivé

`dot` dessine une petite marque d'état dans la boîte même du bouton, dans le coin inférieur droit ; `dotVariant` choisit sa teinte. Le point est une décoration sauf si `dotLabel` le nomme. Un `title` natif ajoute une infobulle au survol — ce n'est pas un nom accessible, donc il complète `aria-label` plutôt que de le remplacer. Dans la forme Rust, `title` est un prop explicite ; dans la forme Vue, les props déclarés du composant ne le listent pas, et c'est pourquoi l'exemple TSX l'omet.

```hikari tsx
import { HkIconButton } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "12px", alignItems: "center" };

export default () => (
  <div style={row}>
    <HkIconButton icon="Bell" aria-label="Notifications" dot dotLabel="3 unread" />
    <HkIconButton icon="Bell" aria-label="Alerts" dot dotVariant="error" />
    <HkIconButton icon="Pencil" aria-label="Rename" disabled />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:12px;align-items:center",
        IconButton {
            icon: Some(MdiIcon::Bell),
            aria_label: Some("Notifications".to_string()),
            dot: true,
            dot_label: Some("3 unread".to_string()),
        }
        IconButton {
            icon: Some(MdiIcon::Bell),
            aria_label: Some("Alerts".to_string()),
            dot: true,
            dot_variant: IconButtonDotVariant::Error,
        }
        IconButton { icon: Some(MdiIcon::Pencil), aria_label: Some("Rename".to_string()), disabled: true }
    }
}
```

## Un glyphe à vous

Le slot par défaut l'emporte sur le prop `icon`, si bien que n'importe quel glyphe affichable peut occuper le carré — un SVG personnalisé, un composant d'image, une icône d'un autre jeu.

```hikari tsx
import { HkIcon, HkIconButton } from "@celestia-island/hikari";

export default () => (
  <HkIconButton aria-label="Information">
    <HkIcon name="Info" size={20} />
  </HkIconButton>
);
```

```hikari rust
rsx! {
    IconButton {
        aria_label: Some("Information".to_string()),
        children: rsx! { Icon { icon: MdiIcon::Information, size: 20 } },
    }
}
```

## Interaction

`click` porte le `MouseEvent` natif. L'exemple est une bascule de sourdine : le glyphe, l'encre et le nom accessible suivent tous un seul morceau d'état.

```hikari tsx
import { ref } from "vue";
import { HkIconButton } from "@celestia-island/hikari";

export default () => {
  const muted = ref(false);
  return (
    <HkIconButton
      icon={muted.value ? "VolumeX" : "Volume2"}
      variant={muted.value ? "primary" : "ghost"}
      aria-label={muted.value ? "Unmute" : "Mute"}
      onClick={() => {
        muted.value = !muted.value;
      }}
    />
  );
};
```

<!-- api:start -->
## API

### Vue

**Propriétés**

| Nom | Type | Défaut | Obligatoire |
| --- | --- | --- | --- |
| `icon` | `String` | `""` | — |
| `variant` | <code>String as PropType&lt;"ghost" &#124; "primary" &#124; "secondary" &#124; "danger" &#124; "success"&gt;</code> | `"ghost"` | — |
| `size` | <code>Number as PropType&lt;16 &#124; 24 &#124; 28 &#124; 32 &#124; 36 &#124; 40&gt;</code> | `32` | — |
| `disabled` | `Boolean` | `false` | — |
| `dot` | `Boolean` | `false` | — |
| `dotVariant` | `String as PropType<CornerBadgeVariant>` | `"success"` | — |
| `dotLabel` | `String` | `undefined` | — |

**Événements**

| Événement | Argument |
| --- | --- |
| `click` | `MouseEvent` |

### Rust

**Propriétés** — `IconButton`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `icon` | `Option<MdiIcon>` | `None` | The glyph (Rust: a typed MDI icon — Vue passes a name string through `HIcon`). |
| `variant` | `IconButtonVariant` | `IconButtonVariant::Ghost` | Ink (`hk-icon-button-{variant}`). |
| `size` | `IconButtonSize` | `IconButtonSize::S32` | Box step (`hk-icon-button-{size}`). |
| `disabled` | `bool` | `false` | Native `disabled`. |
| `dot` | `bool` | `false` | Button-owned status dot (`.hk-icon-button-dot`), laid out INSIDE the button's own box so the mark and the control read as one silhouette. |
| `dot_variant` | `IconButtonDotVariant` | `IconButtonDotVariant::Success` | Tone of the status dot. |
| `dot_label` | `Option<String>` | `None` | Accessible name for the dot. |
| `aria_label` | `Option<String>` | `None` | Accessible name for the button itself (Vue: `attrs['aria-label']`). |
| `title` | `Option<String>` | `None` | Native `title` (Vue: `attrs.title`). |
| `aria_expanded` | `Option<bool>` | `None` | Disclosure state (Vue: `attrs['aria-expanded']`). |
| `aria_describedby` | `Option<String>` | `None` | id of the element describing this button (Vue: `attrs['aria-describedby']`). |
| `icon_slot` | `Option<Element>` | `None` | Named `icon` slot: wins over the default slot and the `icon` prop (Vue: `slots.icon`). |
| `children` | `Element` | `(empty)` | Default slot: a natural `<HIconButton><Icon/></HIconButton>` composition. |
| `onclick` | `Option<EventHandler<MouseEvent>>` | `None` | Click handler (Vue: the `click` emit). |
| `class` | `String` | `""` | Extra class appended after the size/variant classes. |
| `style` | `String` | `""` | Host `style` attribute; omitted when empty. |
| `button_type` | `Option<String>` | `None` | `type` attribute passthrough. |
| `autofocus` | `bool` | `false` | Autofocus attribute (Vue: attrs passthrough). |

<!-- api:end -->

## Accessibilité

- Passez toujours `aria-label` : un glyphe seul ne nomme rien, et une infobulle `title` ne compte pas comme nom accessible.
- Le bouton est un vrai `<button>` avec `type="button"` par défaut, donc il ne soumet jamais par accident un formulaire environnant.
- Le point d'état est une décoration `aria-hidden` sauf si `dotLabel` lui donne un nom ; décrivez dans ce libellé l'état que le point représente.
- Des attributs comme `aria-expanded` et `aria-describedby` passent à l'élément bouton ; dans la forme Rust, ce sont des props explicites.

## Composants associés

- [HkIconButtonGroup](./icon-button-group.md) — un sélecteur ou une bande d'actions de boutons à icône.
- [Button](./button.md) — le bouton textuel de la même famille.
- [HkHoverRevealAction](./hover-reveal-action.md) — garde les boutons à icône d'une ligne cachés jusqu'au survol de la ligne.
