---
title: StatusRow Ligne d'état
icon: badge-check
component:
  layer: layer1
  group: data-display
  order: 100
  vue: HkStatusRow
  rust: StatusRow
---

# StatusRow Ligne d'état

`HkStatusRow` est la ligne standard de la famille « une chose et son état » : un rail d'état de 3 px sur le bord gauche, une puce d'icône, un titre avec une ligne d'état facultative empilée dessous, et une action de queue facultative. Une seule anatomie sert chaque liste de membres, de services ou d'étapes d'installation, si bien que la liste des membres d'un assistant d'enregistrement et le panneau de services d'un poste se lisent de la même façon.

- `tone` est le seul axe d'état de la ligne — `neutral`, `info`, `success`, `warning`, `error`. L'hôte projette ses états métier sur une teinte ; la ligne n'en devine jamais une.
- `absent` est la variante discrète : un bord en pointillés et une opacité réduite pour une entrée attendue mais absente.
- Quand seule la vivacité d'un service est nécessaire, c'est [HkStatusPill](./status-pill.md) ; la ligne est pour le cas qui a aussi besoin d'un nom, de prose et peut-être d'un bouton.

## Importation

```tsx
import { HkStatusRow } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // StatusRow, StatusRowTone
use hikari_components::prelude::*; // rsx!, VNode, Icon, MdiIcon
```

## Teintes

Cinq teintes, `neutral` par défaut. Le rail, la bordure et le voile de la puce sont tous pilotés par sélecteur depuis la classe de teinte, si bien que les trois canaux ne se contredisent jamais. `HkStatusRow` en Vue valide la teinte contre exactement ces cinq chaînes ; l'énumération Rust rejette tout le reste au lieu de le contraindre.

```hikari tsx
import { HkStatusRow } from "@celestia-island/hikari";
import { HkIconChip } from "@celestia-island/hikari";
import { Server, CircleCheck, TriangleAlert, CircleAlert, CircleHelp } from "lucide-vue-next";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "10px" };

export default () => (
  <div style={column}>
    <HkStatusRow tone="neutral" title="gateway" status="Not classified yet" v-slots={{ icon: () => <HkIconChip icon={CircleHelp} tone="muted" /> }} />
    <HkStatusRow tone="info" title="hub" status="Running 0.2.0" v-slots={{ icon: () => <HkIconChip icon={Server} tone="info" /> }} />
    <HkStatusRow tone="success" title="edge-1" status="Online" v-slots={{ icon: () => <HkIconChip icon={CircleCheck} tone="success" /> }} />
    <HkStatusRow tone="warning" title="edge-2" status="High round-trip latency" v-slots={{ icon: () => <HkIconChip icon={TriangleAlert} tone="warning" /> }} />
    <HkStatusRow tone="error" title="edge-3" status="Unreachable" v-slots={{ icon: () => <HkIconChip icon={CircleAlert} tone="error" /> }} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:10px",
        StatusRow {
            tone: StatusRowTone::Neutral,
            title: "gateway".to_string(),
            status: "Not classified yet".to_string(),
            icon: Some(rsx! { IconChip { icon: MdiIcon::Help, tone: IconChipTone::Muted } }),
        }
        StatusRow {
            tone: StatusRowTone::Info,
            title: "hub".to_string(),
            status: "Running 0.2.0".to_string(),
            icon: Some(rsx! { IconChip { icon: MdiIcon::Cog, tone: IconChipTone::Info } }),
        }
        StatusRow {
            tone: StatusRowTone::Success,
            title: "edge-1".to_string(),
            status: "Online".to_string(),
            icon: Some(rsx! { IconChip { icon: MdiIcon::Check, tone: IconChipTone::Success } }),
        }
        StatusRow {
            tone: StatusRowTone::Warning,
            title: "edge-2".to_string(),
            status: "High round-trip latency".to_string(),
            icon: Some(rsx! { IconChip { icon: MdiIcon::AlertTriangle, tone: IconChipTone::Warning } }),
        }
        StatusRow {
            tone: StatusRowTone::Error,
            title: "edge-3".to_string(),
            status: "Unreachable".to_string(),
            icon: Some(rsx! { IconChip { icon: MdiIcon::Alert, tone: IconChipTone::Error } }),
        }
    }
}
```

## Le corps, le slot extra et l'action

`title` est la ligne d'en-tête et se rend toujours ; `status` est la ligne de prose en dessous et ne se rend que lorsqu'elle n'est pas vide (une chaîne d'espaces compte encore comme du contenu, exactement comme le test de véracité de Vue). Le slot `extra` atterrit dans le corps après la ligne d'état, et le slot `action` obtient sa propre boîte de queue — qui n'apparaît que si vous y passez réellement quelque chose.

Le miroir Rust prend les trois slots en props `Option<Element>` : Vue conditionne l'enveloppe d'action au fait que le slot `action` produise un nœud, le miroir le conditionne à la présence du prop — la même question posée à l'hôte.

```hikari tsx
import { HkStatusRow, HkIconChip, HkIconButton } from "@celestia-island/hikari";
import { Server } from "lucide-vue-next";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "10px" };

export default () => (
  <div style={column}>
    <HkStatusRow
      tone="info"
      title="hub"
      status="Running 0.2.0 · 34 ms"
      v-slots={{
        icon: () => <HkIconChip icon={Server} tone="info" />,
        extra: () => <span>4 peers connected</span>,
        action: () => <HkIconButton icon="Copy" size={28} aria-label="Copy the hub address" />,
      }}
    />
    <HkStatusRow tone="neutral" title="edge-4" absent status="Never registered" />
    <HkStatusRow tone="success" title="station-7" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:10px",
        StatusRow {
            tone: StatusRowTone::Info,
            title: "hub".to_string(),
            status: "Running 0.2.0 · 34 ms".to_string(),
            icon: Some(rsx! { IconChip { icon: MdiIcon::Cog, tone: IconChipTone::Info } }),
            extra: Some(rsx! { span { "4 peers connected" } }),
            action: Some(rsx! {
                IconButton { icon: Some(MdiIcon::ContentCopy), size: IconButtonSize::S28, aria_label: Some("Copy the hub address".to_string()) }
            }),
        }
        StatusRow {
            tone: StatusRowTone::Neutral,
            title: "edge-4".to_string(),
            status: "Never registered".to_string(),
            absent: true,
        }
        StatusRow {
            tone: StatusRowTone::Success,
            title: "station-7".to_string(),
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
| `tone` | `String as PropType<HkStatusRowTone>` | `"neutral"` | — |
| `title` | `String` | — | ✓ |
| `status` | `String` | `""` | — |
| `absent` | `Boolean` | `false` | — |

### Rust

**Propriétés** — `StatusRow`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `tone` | `StatusRowTone` | `StatusRowTone::Neutral` | The state axis (Vue default `neutral`). |
| `title` | `String` | `""` | Heading line — the member / service name (Vue: required `title`). |
| `status` | `String` | `""` | Status line under the title (Vue default `""`). |
| `absent` | `bool` | `false` | Quiet variant: dashed edge + reduced opacity for absent rows. |
| `icon` | `Option<Element>` | `None` | The icon slot (the chip's content). |
| `extra` | `Option<Element>` | `None` | The extra slot, rendered inside the body after the status line. |
| `action` | `Option<Element>` | `None` | The action slot; its wrapper only renders when this is `Some`. |
| `class` | `String` | `""` | Vue attribute fallthrough onto the root `<div>`. |

<!-- api:end -->

## Accessibilité

- La ligne est un `div` sans rôle de groupe : c'est une carte visuelle, et l'ordre de lecture est celui du DOM — icône, titre, état, extra, action. Rien n'y est annoncé comme titre de section, donc un hôte qui liste beaucoup de lignes devrait poser un vrai titre au-dessus de la liste.
- La puce d'icône est décorative (`aria-hidden`), donc c'est le titre qui nomme l'entrée. Le slot `action` est par défaut la seule partie focalisable de la ligne — passez un contrôle avec son propre nom accessible.
- Une teinte n'est que de la couleur : ce sont les mots de `status` qu'un utilisateur de lecteur d'écran lit pour apprendre l'état. Ne laissez jamais la teinte être le seul porteur de « échec » ou « avertissement ».
- `absent` est un adoucissement visuel (bord en pointillés, opacité réduite). Il ne cache pas la ligne aux technologies d'assistance, donc gardez la ligne `status` honnête sur les raisons de l'absence.

## Composants associés

- [HkStatusPill](./status-pill.md) — la lecture de santé sur une ligne pour un seul service.
- [HkIconChip](./icon-chip.md) — la puce montée dans le slot de tête de cette ligne.
- [HkIconButton](./icon-button.md) — le contenu habituel du slot `action` de queue.
