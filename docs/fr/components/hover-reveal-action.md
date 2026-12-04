---
title: HoverRevealAction Action révélée au survol
icon: eye-closed
component:
  layer: layer1
  group: buttons
  order: 90
  vue: HkHoverRevealAction
  rust: HoverRevealAction
---

# HoverRevealAction Action révélée au survol

`HkHoverRevealAction` garde les actions secondaires d'une ligne hors de vue jusqu'à ce qu'on en ait besoin : le contenu de l'hôte repose dans le slot par défaut comme toujours, et un slot d'extension — un groupe en ligne de boutons à icône — glisse à côté quand la ligne est survolée, pressée ou focalisée. Au repos, rien de l'extension n'est visible ni cliquable.

- Un second contrôle qui pousse le contrôle principal de côté dans une seule surface de bouton est [HkSupplementInset](./supplement-inset.md) ; ce composant superpose son extension sur ce qui suit l'hôte.
- Les actions toujours visibles sont de simples [HkIconButton](./icon-button.md).

## Importation

```tsx
import { HkHoverRevealAction } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // HoverRevealAction, HoverRevealPlacement, …
use hikari_components::prelude::*; // rsx!, VNode, Icon, MdiIcon
```

## Survol pour révéler

Le slot par défaut est l'hôte ; le slot `extension` est le groupe qui apparaît. L'élément racine est un `span` sauf si `as` nomme une autre balise. Survolez la ligne — ou tabulez dedans — et les deux actions glissent à droite ; éloignez le pointeur et elles partent après un court délai. La forme Rust rend une image fixe, donc les exemples qui montrent l'extension utilisent `forceRevealed` ci-dessous.

```hikari tsx
import { HkHoverRevealAction, HkIconButton } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = {
  display: "flex",
  gap: "12px",
  alignItems: "center",
  padding: "8px 12px",
  border: "1px solid #e4e4e7",
  borderRadius: "6px",
  maxWidth: "420px",
};

export default () => (
  <div style={row}>
    <HkHoverRevealAction
      v-slots={{
        default: () => <span>budget-2026.tsv · 24 KB</span>,
        extension: () => (
          <>
            <HkIconButton icon="Copy" size={24} aria-label="Copy name" />
            <HkIconButton icon="Pencil" size={24} aria-label="Rename" />
          </>
        ),
      }}
    />
  </div>
);
```

## Placement

`placement` choisit le côté d'où glisse l'extension : `right` (le défaut), `left`, `top` ou `bottom`. `forceRevealed` épingle l'extension : tant qu'il est posé, le minuteur de disparition ne tourne jamais, donc le groupe reste une fois apparu. La capture Rust l'applique au rendu et montre les quatre extensions ouvertes ; dans l'aperçu Vue, survolez une ligne pour voir sa direction. Dans la forme Vue, le slot `extension` reçoit aussi `{ revealed }`, au cas où le groupe aurait besoin de savoir s'il est à l'écran.

```hikari tsx
import { HkHoverRevealAction, HkIconButton } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "flex", flexDirection: "column", gap: "48px", alignItems: "flex-start" };
const row: CSSProperties = {
  display: "flex",
  gap: "12px",
  alignItems: "center",
  padding: "8px 12px",
  border: "1px solid #e4e4e7",
  borderRadius: "6px",
};
const placements = [
  { placement: "right", caption: "Expands to the right (the default)" },
  { placement: "left", caption: "Expands to the left" },
  { placement: "top", caption: "Expands upward" },
  { placement: "bottom", caption: "Expands downward" },
] as const;

export default () => (
  <div style={column}>
    {placements.map(({ placement, caption }) => (
      <div key={placement} style={row}>
        <HkHoverRevealAction
          placement={placement}
          forceRevealed
          v-slots={{
            default: () => <span>{caption}</span>,
            extension: () => <HkIconButton icon="Pencil" size={24} aria-label="Edit" />,
          }}
        />
      </div>
    ))}
  </div>
);
```

```hikari rust
let edit = || rsx! {
    IconButton { icon: Some(MdiIcon::Pencil), size: IconButtonSize::S24, aria_label: Some("Edit".to_string()) }
};
rsx! {
    div { style: "display:flex;flex-direction:column;gap:48px;align-items:flex-start",
        div { style: "display:flex;gap:12px;align-items:center;padding:8px 12px;border:1px solid #e4e4e7;border-radius:6px",
            HoverRevealAction {
                force_revealed: true,
                main: rsx! { span { "Expands to the right (the default)" } },
                extension: Some(edit()),
            }
        }
        div { style: "display:flex;gap:12px;align-items:center;padding:8px 12px;border:1px solid #e4e4e7;border-radius:6px",
            HoverRevealAction {
                placement: HoverRevealPlacement::Left,
                force_revealed: true,
                main: rsx! { span { "Expands to the left" } },
                extension: Some(edit()),
            }
        }
        div { style: "display:flex;gap:12px;align-items:center;padding:8px 12px;border:1px solid #e4e4e7;border-radius:6px",
            HoverRevealAction {
                placement: HoverRevealPlacement::Top,
                force_revealed: true,
                main: rsx! { span { "Expands upward" } },
                extension: Some(edit()),
            }
        }
        div { style: "display:flex;gap:12px;align-items:center;padding:8px 12px;border:1px solid #e4e4e7;border-radius:6px",
            HoverRevealAction {
                placement: HoverRevealPlacement::Bottom,
                force_revealed: true,
                main: rsx! { span { "Expands downward" } },
                extension: Some(edit()),
            }
        }
    }
}
```

## Minutage et tactile

`hideDelay` est le temps que l'extension reste après le départ du pointeur (140 ms par défaut). Sur un appareil tactile, il n'y a pas de survol : avec `touchRevealMode="tap"`, toute tape la révèle et elle traîne pendant `touchHideDelay` ; avec `"longpress"`, le doigt doit d'abord rester pendant `longPressDelay`, pour que les tapes ordinaires et les balayages ne fassent jamais clignoter les actions.

```hikari tsx
import { HkHoverRevealAction, HkIconButton } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = {
  display: "flex",
  gap: "12px",
  alignItems: "center",
  padding: "8px 12px",
  border: "1px solid #e4e4e7",
  borderRadius: "6px",
  maxWidth: "420px",
};

export default () => (
  <div style={row}>
    <HkHoverRevealAction
      hideDelay={400}
      touchRevealMode="longpress"
      longPressDelay={600}
      forceRevealed
      v-slots={{
        default: () => <span>Press and hold on a touch screen</span>,
        extension: () => <HkIconButton icon="Pencil" size={24} aria-label="Edit" />,
      }}
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:12px;align-items:center;padding:8px 12px;border:1px solid #e4e4e7;border-radius:6px;max-width:420px",
        HoverRevealAction {
            hide_delay: 400.0,
            touch_reveal_mode: HoverRevealTouchMode::LongPress,
            long_press_delay: 600.0,
            force_revealed: true,
            main: rsx! { span { "Press and hold on a touch screen" } },
            extension: Some(rsx! {
                IconButton { icon: Some(MdiIcon::Pencil), size: IconButtonSize::S24, aria_label: Some("Edit".to_string()) }
            }),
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
| `hideDelay` | `Number` | `140` | — |
| `touchHideDelay` | `Number` | `3000` | — |
| `touchRevealMode` | <code>String as PropType&lt;"tap" &#124; "longpress"&gt;</code> | `"tap"` | — |
| `longPressDelay` | `Number` | `500` | — |
| `as` | `String` | `"span"` | — |
| `placement` | `String as PropType<HoverRevealPlacement>` | `"right"` | — |
| `forceRevealed` | `Boolean` | `false` | — |

**Événements**

| Événement | Argument |
| --- | --- |
| `revealChange` | `boolean` |

### Rust

**Propriétés** — `HoverRevealAction`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `hide_delay` | `f64` | `140.0` | Mouse-leave hide delay in ms (Vue default 140). |
| `touch_hide_delay` | `f64` | `3000.0` | How long a touch-revealed extension lingers after the finger lifts (Vue default 3000). |
| `touch_reveal_mode` | `HoverRevealTouchMode` | `HoverRevealTouchMode::Tap` | When a touch reveals the extension (Vue default `tap`). |
| `long_press_delay` | `f64` | `500.0` | Rest duration before a `longpress` reveal fires (Vue default 500). |
| `as_tag` | `String` | `"span".to_string()` | The host tag (Vue prop `as`, default `"span"`). |
| `placement` | `HoverRevealPlacement` | `HoverRevealPlacement::Right` | Placement side of the extension (Vue default `right`). |
| `force_revealed` | `bool` | `false` | Pin the extension open (Vue default false). |
| `main` | `Element` | `(empty)` | The main slot. |
| `extension` | `Option<Element>` | `None` | The extension slot (the revealed action cluster). |
| `on_reveal_change` | `Option<EventHandler<bool>>` | `None` | Vue's `revealChange` emit. |

<!-- api:end -->

## Notes

- `revealChange` rapporte chaque transition avec le nouvel état, pour un hôte qui a besoin de savoir quand le groupe est à l'écran.
- Dans la forme Vue, `forceRevealed` s'applique quand il change, pas quand le composant est monté avec lui : une ligne montée épinglée est révélée par son premier survol et reste ouverte à partir de là.
- Le miroir Rust garde son état sur le nœud DOM plutôt que dans des props, et ne lie que la famille souris : les réglages tactiles sont lus par un hôte qui pilote lui-même la machine tactile exportée.
- L'extension est en `pointer-events: none` jusqu'à sa révélation, pour qu'un clic n'atterrisse jamais sur une action invisible.

## Accessibilité

- Les utilisateurs au clavier obtiennent l'extension par `:focus-within` : tabuler dans l'hôte la révèle avant que le focus n'y entre.
- Ne cachez pas le seul chemin vers une action derrière un survol : sur un écran tactile, il n'y a pas de survol, donc offrez les mêmes actions dans un menu aussi, ou gardez `touchRevealMode="tap"`.

## Composants associés

- [HkIconButton](./icon-button.md) — le contenu habituel du slot d'extension.
- [HkSupplementInset](./supplement-inset.md) — un contrôle supplémentaire dans une seule surface de bouton.
