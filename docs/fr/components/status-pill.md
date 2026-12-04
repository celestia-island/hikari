---
title: StatusPill Pastille d'état
icon: activity
component:
  layer: layer1
  group: data-display
  order: 90
  vue: HkStatusPill
  rust: StatusPill
---

# StatusPill Pastille d'état

`HkStatusPill` est l'indicateur de santé compact pour tout ce qui a une vivacité : une connexion au concentrateur, un nœud de bord, une station. Une pastille porte un point coloré, un mot facultatif à côté, une latence aller-retour facultative et une version facultative — et rien d'autre, pour qu'elle puisse tenir en ligne dans un en-tête, une cellule de tableau ou une liste de nœuds.

- La pastille répond à « est-ce actif, et à quelle distance » ; quand la santé a besoin d'un titre, d'une ligne d'état et d'une action de queue, cette ligne est [HkStatusRow](./status-row.md).
- Un état qui doit être annoncé poliment appartient au `role="status"` de la pastille ; un état qui est en réalité un compte ou une pastille appartient à un libellé, pas ici.
- Le point seul ne dit rien à un lecteur d'écran : donnez un `label` à la pastille dès que l'état compte.

## Importation

```tsx
import { HkStatusPill } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // StatusPill, StatusPillState
use hikari_components::prelude::*; // rsx!, VNode
```

## États

Quatre états, `unknown` par défaut : `ok` (le point vivant pulse), `warn`, `error` et `unknown`. L'état est un simple modificateur CSS sur la racine — la pastille ne détient aucun état propre — si bien que la couleur du point, le pulsement et son renoncement au mouvement réduit découlent tous de la classe.

```hikari tsx
import { HkStatusPill } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", flexWrap: "wrap", gap: "12px", alignItems: "center" };

export default () => (
  <div style={row}>
    <HkStatusPill state="ok" label="hub" />
    <HkStatusPill state="warn" label="edge-2" />
    <HkStatusPill state="error" label="edge-3" />
    <HkStatusPill state="unknown" label="station-7" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;flex-wrap:wrap;gap:12px;align-items:center",
        StatusPill { state: StatusPillState::Ok, label: "hub".to_string() }
        StatusPill { state: StatusPillState::Warn, label: "edge-2".to_string() }
        StatusPill { state: StatusPillState::Error, label: "edge-3".to_string() }
        StatusPill { state: StatusPillState::Unknown, label: "station-7".to_string() }
    }
}
```

## Lectures de latence et de version

`latencyMs` ajoute le chiffre aller-retour avec l'unité `ms` ; `version` ajoute la version du service. Les deux sont conditionnés à leur présence : une latence de `0` est une mesure réelle et se rend, tandis qu'une latence absente ne rend rien du tout. Un `label` ou une `version` vide ne rend non plus aucun span.

L'unité vient de la table i18n (clé Vue `hikari::statusPill.ms`, clé Rust `components.hk.statusPill.ms`), les deux valant par défaut une espace de tête pour que le nombre et l'unité partagent un même span.

```hikari tsx
import { HkStatusPill } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", flexWrap: "wrap", gap: "12px", alignItems: "center" };

export default () => (
  <div style={row}>
    <HkStatusPill state="ok" label="online" latencyMs={34} version="0.2.0" />
    <HkStatusPill state="warn" label="degraded" latencyMs={180} />
    <HkStatusPill state="error" label="offline" />
    <HkStatusPill state="unknown" latencyMs={0} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;flex-wrap:wrap;gap:12px;align-items:center",
        StatusPill {
            state: StatusPillState::Ok,
            label: "online".to_string(),
            latency_ms: Some(34.0),
            version: "0.2.0".to_string(),
        }
        StatusPill {
            state: StatusPillState::Warn,
            label: "degraded".to_string(),
            latency_ms: Some(180.0),
        }
        StatusPill { state: StatusPillState::Error, label: "offline".to_string() }
        StatusPill { latency_ms: Some(0.0) }
    }
}
```

<!-- api:start -->
## API

### Vue

**Propriétés**

| Nom | Type | Défaut | Obligatoire |
| --- | --- | --- | --- |
| `state` | `String as PropType<PillState>` | `"unknown"` | — |
| `label` | `String` | `""` | — |
| `latencyMs` | `Number` | `undefined` | — |
| `version` | `String` | `undefined` | — |

### Rust

**Propriétés** — `StatusPill`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `state` | `StatusPillState` | `StatusPillState::Unknown` | The health state (Vue default `unknown`). |
| `label` | `String` | `""` | Text beside the dot (Vue default `""`; empty renders no label span). |
| `latency_ms` | `Option<f64>` | `None` | Round-trip latency in milliseconds; `None` = unknown (Vue: `undefined`). |
| `version` | `String` | `""` | Service version string; empty = unknown (Vue: `undefined`). |

<!-- api:end -->

## Accessibilité

- La racine est un `span` avec `role="status"`, si bien qu'un changement d'état est annoncé comme mise à jour de région live plutôt que comme décoration.
- Le point est `aria-hidden="true"` ; le contenu accessible est le libellé, la latence et le texte de version, dans cet ordre.
- Une pastille sans libellé n'annonce encore quelque chose que par ces lectures. Quand l'état lui-même compte pour un utilisateur de lecteur d'écran, passez `label` — la couleur du point ne lui est pas disponible.
- Le pulsement `ok` n'est qu'animation : la requête média de mouvement réduit l'arrête, et l'état reste lisible comme point et libellé statiques.

## Composants associés

- [HkStatusRow](./status-row.md) — la ligne de statut complète : rail, puce, titre plus ligne d'état et action facultative.
- [HkIconChip](./icon-chip.md) — le glyphe de tête décoratif utilisé dans les lignes et les cartes.
- [HkTagDotRow](./tag-dot-row.md) — la même idée compacte et en ligne, mais en contrôle de bascule plutôt qu'en lecture.
