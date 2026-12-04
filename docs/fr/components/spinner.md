---
title: Spinner Indicateur de chargement
icon: loader
component:
  layer: layer1
  group: feedback
  order: 40
  vue: HkSpinner
  rust: Spinner
---

# Spinner Indicateur de chargement

`HkSpinner` est le petit indicateur d'occupation tournant : cinq tailles nommées ou un diamètre explicite en pixels, une légende facultative à côté du cercle, et un mode de centrage qui en fait le bloc standard « cette région charge ».

- Quand l'attente a une fraction mesurable, montrez-la : un [HkProgressBar](./progress-bar.md) ou un [HkProgressRing](./progress-ring.md) indique le temps restant au lieu de seulement que quelque chose tourne.
- Quand l'attente bloque toute la surface plutôt qu'une région, le [HkLoadingVeil](./loading-veil.md) peint un arrière-plan assombri et non interactif avec son propre indicateur.
- Quand la forme du contenu est déjà connue, un [HkSkeleton](./skeleton.md) substitue cette forme au lieu de tourner.

## Importation

```tsx
import { HkSpinner, type SpinnerSize } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Spinner, SpinnerSize, SpinnerTone
use hikari_components::prelude::*; // rsx!, VNode
```

## Tailles

Les cinq paliers nommés sont `xs`, `sm`, `md` (par défaut), `lg` et `xl`. Un nombre est lu comme un diamètre en pixels et supplante la classe nommée — pratique pour correspondre à un glyphe dans une ligne — et le nombre l'emporte sur la classe parce que l'une des deux seulement est émise.

```hikari tsx
import { HkSpinner } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "20px", alignItems: "center" };

export default () => (
  <div style={row}>
    <HkSpinner size="xs" />
    <HkSpinner size="sm" />
    <HkSpinner />
    <HkSpinner size="lg" />
    <HkSpinner size="xl" />
    <HkSpinner size={28} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:20px;align-items:center",
        Spinner { size: SpinnerSize::Xs }
        Spinner { size: SpinnerSize::Sm }
        Spinner {}
        Spinner { size: SpinnerSize::Lg }
        Spinner { size: SpinnerSize::Xl }
        Spinner { size_px: Some(28.0) }
    }
}
```

## Légende et teinte

`text` place une courte légende à côté du cercle — le verbe de ce qui se passe, déjà localisé par l'appelant. `tone="current"` peint l'indicateur avec `currentcolor`, ce que vous voulez dans un bouton plein, une bannière colorée ou toute surface dont l'indicateur doit reprendre l'encre du texte ; la valeur par défaut `primary` garde la couleur primaire du thème.

```hikari tsx
import { HkSpinner, HkButton } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "20px", alignItems: "center" };

export default () => (
  <div style={row}>
    <HkSpinner text="Loading reports" />
    <HkSpinner size="sm" text="Syncing" tone="current" />
    <HkButton variant="primary" loading>
      Saving
    </HkButton>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:20px;align-items:center",
        Spinner { text: Some("Loading reports".to_string()) }
        Spinner { size: SpinnerSize::Sm, text: Some("Syncing".to_string()), tone: SpinnerTone::Current }
    }
}
```

## Centrage dans une région

`center` fait passer l'enveloppe au placement partagé des états de chargement : une disposition en colonne avec une hauteur minimale plancher, pour qu'une liste ou un panneau qui remplace son corps par un indicateur ne s'effondre pas. `minHeight` supplante ce plancher pour les conteneurs serrés — une chaîne est transmise telle quelle, un nombre est lu comme des pixels — et il ne compte qu'avec `center`.

```hikari tsx
import { HkSpinner } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px" };

export default () => (
  <div style={column}>
    <HkSpinner center text="Loading invoices" />
    <HkSpinner center minHeight="120px" text="Reloading the chart" />
    <HkSpinner center minHeight={64} size="sm" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px",
        Spinner { center: true, text: Some("Loading invoices".to_string()) }
        Spinner { center: true, min_height: Some("120px".to_string()), text: Some("Reloading the chart".to_string()) }
        Spinner { center: true, min_height: Some("64px".to_string()), size: SpinnerSize::Sm }
    }
}
```

## Accessibilité

- L'indicateur est décoratif : le cercle lui-même ne porte ni texte, ni rôle, ni libellé, si bien qu'il n'annonce jamais « occupé » de lui-même.
- Nommez le travail à côté — passez `text`, ou placez l'indicateur dans un conteneur déjà annoncé comme région occupée, et posez `aria-busy` sur la région pendant la requête.
- Associez un indicateur lent à une légende qui dit ce qui se passe plutôt qu'à une animation nue, car le mouvement seul ne transmet aucune cause.
- Sous préférence de mouvement réduit, l'animation relève de la feuille de style CSS, pas de l'appelant : ne construisez pas un second indicateur à vous pour la contrôler.

<!-- api:start -->
## API

### Vue

**Propriétés**

| Nom | Type | Défaut | Obligatoire |
| --- | --- | --- | --- |
| `size` | <code>[String, Number] as PropType&lt;SpinnerSize &#124; number&gt;</code> | `"md"` | — |
| `text` | `String` | `undefined` | — |
| `center` | `Boolean` | `false` | — |
| `tone` | <code>String as PropType&lt;"primary" &#124; "current"&gt;</code> | `"primary"` | — |
| `minHeight` | <code>[String, Number] as PropType&lt;string &#124; number&gt;</code> | `undefined` | — |

### Rust

**Propriétés** — `Spinner`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `size` | `SpinnerSize` | `SpinnerSize::Md` | Named size; emits the `hk-spinner-<size>` modifier class. |
| `size_px` | `Option<f64>` | `None` | Vue's numeric `size`: a px diameter override emitted as an inline `width`/`height` style (takes precedence over the named class). |
| `text` | `Option<String>` | `None` | Optional label rendered next to the circle (`hk-spinner-text`). |
| `center` | `bool` | `false` | Center the spinner on both axes inside its container (the shared loading-state placement contract: column layout, min-height floor). |
| `tone` | `SpinnerTone` | `SpinnerTone::Primary` | Ink: theme primary (default) or `currentcolor`. |
| `min_height` | `Option<String>` | `None` | The `--hk-loading-min-height` override; only meaningful with `center` (Vue: `minHeight`, string or px number). |
| `class` | `String` | `""` | — |
| `style` | `String` | `""` | — |

<!-- api:end -->

## Composants associés

- [HkLoadingVeil](./loading-veil.md) — une attente bloquante plein écran avec son propre indicateur.
- [HkProgressBar](./progress-bar.md) — une attente dont la fraction est connue.
- [HkProgressRing](./progress-ring.md) — la même fraction sous forme d'arc circulaire.
- [HkSkeleton](./skeleton.md) — des formes substituts pour une mise en page connue.
- [HkEmptyState](./empty-state.md) — le panneau qu'affiche une région une fois le chargement terminé sans rien.
- [Button](./button.md) — un bouton textuel qui porte un indicateur pendant qu'il valide.
