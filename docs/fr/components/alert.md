---
title: Alert Alerte
icon: triangle-alert
component:
  layer: layer1
  group: feedback
  order: 10
  vue: HkAlert
  rust: Alert
---

# Alert Alerte

`HkAlert` est la bande de message statique : un glyphe, un titre en gras facultatif et une ligne de texte, peints dans l'encre de l'une de quatre variantes sémantiques. Il vit dans le flux d'une page, d'une carte ou d'un formulaire — il ne flotte pas, n'expire pas et ne prend pas le focus.

- Tout ce qui apparaît de lui-même, glisse depuis un coin et s'en va seul est une notification transitoire, pas une alerte.
- Une action qui demande une décision avant que la page puisse continuer relève d'un [HkConfirmDialog](./confirm-dialog.md) ou d'un [HkModal](./modal.md), pas d'une bande de message.

## Importation

```tsx
import { HkAlert, type AlertVariant, type AlertSize } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Alert, AlertVariant, AlertSize
use hikari_components::prelude::*; // rsx!, VNode, Icon, MdiIcon
```

## Variantes

`variant` est à la fois l'encre et le ton d'annonce : `error` (par défaut), `warning`, `info` et `success`. Chaque variante choisit aussi son glyphe — un triangle pour `error` et `warning`, un repère d'information pour `info`, une coche pour `success` — si bien qu'un message se lit correctement avant même que la couleur ne soit enregistrée.

```hikari tsx
import { HkAlert } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px" };

export default () => (
  <div style={column}>
    <HkAlert variant="error" message="The card was declined by the bank." />
    <HkAlert variant="warning" message="Your session expires in 5 minutes." />
    <HkAlert variant="info" message="Nightly backups run at 02:00 UTC." />
    <HkAlert variant="success" message="Your changes have been saved." />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px",
        Alert { variant: AlertVariant::Error, message: "The card was declined by the bank.".to_string() }
        Alert { variant: AlertVariant::Warning, message: "Your session expires in 5 minutes.".to_string() }
        Alert { variant: AlertVariant::Info, message: "Nightly backups run at 02:00 UTC.".to_string() }
        Alert { variant: AlertVariant::Success, message: "Your changes have been saved.".to_string() }
    }
}
```

## Titre, tailles et bannière

`title` ajoute un titre en gras au-dessus du corps. `size` fait monter le texte de `sm` à `md` (par défaut) puis `lg`, et `banner` transforme la bande en présentation pleine largeur posée à ras sous un en-tête de page. `padding` supplante l'espacement propre à la boîte par l'un des paliers de conteneur partagés — `none`, `xs`, `sm`, `md`, `lg` — écrits dans la même propriété personnalisée `--hk-pad` que consomme chaque conteneur, si bien qu'une seule feuille de style sert les deux moteurs de rendu. L'exemple Rust ci-dessous ne montre que le palier de taille : le champ `padding` existe sur le miroir (`Option<HkPad>`), mais le type `HkPad` n'est pas accessible par les importations documentées `use hikari_components::*` plus prelude, donc l'exemple ne peut pas l'écrire — un manque de réexport à corriger en amont, pas dans ces pages.

```hikari tsx
import { HkAlert } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px" };

export default () => (
  <div style={column}>
    <HkAlert
      variant="error"
      title="We could not reach the server"
      message="Your draft is kept locally. Retry once the network is back."
    />
    <HkAlert variant="info" message="Compact step" size="sm" padding="xs" />
    <HkAlert variant="warning" message="The database is read-only for maintenance." banner />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px",
        Alert {
            variant: AlertVariant::Error,
            title: Some("We could not reach the server".to_string()),
            message: "Your draft is kept locally. Retry once the network is back.".to_string(),
        }
        Alert {
            variant: AlertVariant::Info,
            message: "Compact step".to_string(),
            size: AlertSize::Sm,
        }
        Alert {
            variant: AlertVariant::Warning,
            message: "The database is read-only for maintenance.".to_string(),
            banner: true,
        }
    }
}
```

## Fermeture et contenu personnalisé

Avec `closable`, la bande porte un ✕ sur son bord de queue, qui émet `close`. Vue écarte l'instance elle-même à la pression — il n'y a pas de `v-model`, donc la réafficher signifie la remonter sur le site d'appel. Le miroir Rust n'a pas d'état local derrière lequel se cacher : il continue de rendre tant que `visible` vaut `true`, émet `on_close`, et l'hôte bascule `visible` (ou démonte l'alerte) — c'est la forme que montre le second palier ci-dessous.

Le slot `icon` (Rust : le prop d'élément `icon`) remplace le glyphe de la variante, et le slot par défaut (Rust : `body`) remplace le texte de `message`.

```hikari tsx
import { HkAlert } from "@celestia-island/hikari";
import { HkIcon } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px" };

export default () => (
  <div style={column}>
    <HkAlert
      variant="info"
      closable
      message="A new version is available."
      onClose={() => {}}
      v-slots={{ icon: () => <HkIcon name="Package" size={20} /> }}
    />
    <HkAlert variant="success" title="Import finished" message="312 rows added, 4 skipped." />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px",
        Alert {
            variant: AlertVariant::Info,
            message: "A new version is available.".to_string(),
            closable: true,
            icon: Some(rsx! { Icon { icon: MdiIcon::Package, size: 18 } }),
        }
        Alert {
            variant: AlertVariant::Success,
            title: Some("Import finished".to_string()),
            message: String::new(),
            body: Some(rsx! { span { "312 rows added, 4 skipped." } }),
        }
    }
}
```

## Accessibilité

- La racine porte une région live sauf si vous y renoncez : `error` et `warning` publient `role="alert"` avec `aria-live="assertive"`, `info` et `success` publient `role="status"` avec `aria-live="polite"`. Comme toute la bande forme une seule région, le titre et le corps sont annoncés ensemble.
- Une région live n'annonce que le contenu inséré ou modifié après son enregistrement ; une alerte déjà présente au montage est lue dans l'ordre du document comme du texte statique. Montez l'alerte quand la condition apparaît, ce qui est aussi l'usage des consommateurs du dépôt.
- `ownsLiveRegion={false}` retire le couple `role` / `aria-live` tout en gardant le visuel — pour une alerte imbriquée dans un conteneur qui possède déjà la région. Sans ce renoncement, une alerte imbriquée annoncerait deux fois.
- Ne vous fiez jamais à la seule couleur : le glyphe de la variante porte le même sens que l'encre.
- Le ✕ est un bouton à icône standard avec un nom accessible (`hikari::alert.close`, avec « Close » en repli), et c'est la seule partie focalisable de la bande.

<!-- api:start -->
## API

### Vue

**Propriétés**

| Nom | Type | Défaut | Obligatoire |
| --- | --- | --- | --- |
| `variant` | `String as PropType<AlertVariant>` | `"error"` | — |
| `message` | `String` | — | ✓ |
| `title` | `String` | `undefined` | — |
| `closable` | `Boolean` | `false` | — |
| `banner` | `Boolean` | `false` | — |
| `size` | `String as PropType<AlertSize>` | `"md"` | — |
| `padding` | `String as PropType<HkPad>` | `undefined` | — |
| `ownsLiveRegion` | `Boolean` | `true` | — |

**Événements**

| Événement | Argument |
| --- | --- |
| `close` | — |

### Rust

**Propriétés** — `Alert`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `variant` | `AlertVariant` | `AlertVariant::Error` | Semantic variant; also picks the default icon and the ink color. |
| `message` | `String` | `""` | Body text (Vue: `message`, required). |
| `title` | `Option<String>` | `None` | Optional bold heading above the body (`hk-alert-title`). |
| `closable` | `bool` | `false` | Render the ✕ button; clicking hides this instance and fires `AlertProps::on_close`. |
| `banner` | `bool` | `false` | Full-width banner presentation (`hk-alert-banner`). |
| `size` | `AlertSize` | `AlertSize::Md` | Size step (`hk-alert-{size}`). |
| `padding` | `Option<HkPad>` | `None` | Shared container-padding override (`--hk-pad`; see `utils::pad`). |
| `owns_live_region` | `bool` | `true` | Mirror of the Vue `ownsLiveRegion` prop (default `true`): `false` drops the root's `role`/`aria-live` pair while keeping the visuals, for an alert nested inside a container that already owns the live region (the failed `HkAuthHandoff` card). |
| `icon` | `Option<Element>` | `None` | Icon slot: replaces the per-variant default icon. |
| `body` | `Option<Element>` | `None` | Body slot (Vue: the default slot). |
| `visible` | `bool` | `true` | Keep rendering the alert (Vue: the uncontrolled local dismissal flag; see the file-header delta — the host owns this on the Rust side). |
| `on_close` | `Option<EventHandler<MouseEvent>>` | `None` | Fired when the ✕ button is clicked; the host flips `visible`. |
| `class` | `String` | `""` | — |

<!-- api:end -->

## Composants associés

- [HkSpinner](./spinner.md) — un indicateur d'occupation en ligne, sans message.
- [HkEmptyState](./empty-state.md) — le substitut d'une région encore sans contenu, variante de chargement comprise.
- [HkLoadingVeil](./loading-veil.md) — la surcouche bloquante pour une attente qui couvre une navigation.
- [Button](./button.md) — l'action textuelle vers laquelle une alerte renvoie souvent.
- [HkConfirmDialog](./confirm-dialog.md) — demander avant une étape irréversible.
