---
title: Réglage de lieu solaire
icon: sun
component:
  layer: layer3
  group: window-desktop
  order: 654
  parent: theme-toggle
  vue: HkSolarLocationSetting
  rust: SolarLocationSetting
---

# SolarLocationSetting Réglage de lieu solaire

`HkSolarLocationSetting` est la carte de lieu de la lumière du jour : une carte standard dont le corps nomme la stratégie que suit actuellement l'horloge solaire, avec un résumé vivant et un seul bouton Modifier à icône seule qui ouvre [SolarLocationEditor](./solar-location-editor.md). Elle appartient au composite theme-toggle parce que la thématisation pilotée par le soleil de hikari résout un point géographique par une stratégie que l'utilisateur peut voir et changer.

L'échelle des stratégies a trois échelons, et la carte nomme celui qui est en vigueur : **timezone** (par défaut, entièrement hors ligne — la longitude se déduit de la zone IANA de l'appareil, sans requête ni demande de permission), **ip** (la cascade web classique : géolocalisation du navigateur déjà accordée → recherche IP → une estimation par fuseau horaire), et **manual** (une zone IANA explicitement choisie plus un hémisphère).

### Quand l'utiliser

- Déposez-la en bas d'une page de réglages quand l'hôte veut que l'horloge solaire soit visible et modifiable ; la carte plus le dialogue modal de l'éditeur couvrent toute l'interaction.
- Quand l'hôte veut que l'entrée repose sur la bande de mode à la place — la forme qu'utilise le panneau de thème —, passez `solarEditor` à [ThemePanelContent](./theme-panel-content.md) et sautez cette carte.
- C'est une pièce métier générique, pas un contrôle de formulaire : elle lit elle-même l'état du thème en Vue, donc la déposer sous un commutateur de mode ne demande aucun câblage.

## Importation

```tsx
import { HkSolarLocationSetting } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // SolarLocationSetting, SolarLocationStrategy, SolarManualLocation, SolarHemisphere
use hikari_components::prelude::*; // SolarLocationSettingProps, rsx!, VNode, EventHandler
```

Le composant Rust est à la racine de la crate avec ses types de valeur — c'est la seule page du composite theme-toggle qui n'a besoin d'aucune importation `theme::`, parce que `SolarLocationSetting` vit dans `layout`, pas dans `theme`. `SolarLocationSettingProps` est aussi dans le prelude, donc les deux lignes ci-dessus sont les lignes ordinaires.

Les quatre énumérations qu'un hôte nomme directement sont `SolarLocationStrategy` (`Timezone` / `Ip` / `Manual`), `SolarHemisphere` (`North` / `South`), `SolarManualLocation` et `SolarGeo` ; chaque stratégie a aussi une `token()` renvoyant la chaîne d'union que stocke Vue (`"timezone"`, `"ip"`, `"manual"`), qui est aussi l'attribut `data-strategy` que la carte écrit.

## La ligne de résumé et les icônes de stratégie

Le corps est une rangée : un glyphe, le texte de résumé et l'action Modifier. Le glyphe suit la stratégie — une horloge pour timezone, un globe pour IP, une punaise de carte pour manual — et il est `aria-hidden`, parce que le texte du résumé dit déjà la même chose.

Le résumé a des formes fixes pour se lire de façon cohérente : `Auto · By time zone`, `Auto · IP location`, ou `Manual · {zone} · {hemisphere}`. Seul l'échelon manual épingle une zone concrète dans la ligne ; la zone de l'appareil de l'échelon timezone vit dans la lecture de valeur détectée de l'éditeur à la place, donc la carte ne la répète pas.

`title` supplante l'en-tête de la carte ; une **chaîne vide** cache entièrement l'en-tête, pour les hôtes qui posent leur propre libellé de section au-dessus de la carte.

```hikari tsx
import { HkSolarLocationSetting } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const card: CSSProperties = { width: "360px" };

export default () => (
  <div style={card}>
    <HkSolarLocationSetting onApplied={() => {}} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:360px",
        SolarLocationSetting {
            strategy: SolarLocationStrategy::Timezone,
            system_time_zone: "Asia/Shanghai".to_string(),
        }
    }
}
```

## L'affordance Modifier et la barrière du mode automatique

Modifier est un bouton à icône ghost standard de taille 28 portant un glyphe de crayon — pas une pastille textuelle. Il est conditionné au mode automatique : l'horloge solaire ne pilote le thème que quand le mode est `system`, donc dans un mode clair ou sombre manuel le bouton est désactivé et grisé.

La barrière est aussi expliquée deux fois, à dessein. L'enveloppe porte le `title` natif, parce qu'un bouton désactivé ne reçoit aucun événement de pointeur et ne montrerait jamais d'infobulle ; et la même phrase (« Switch to Auto mode to change the daylight location ») repose sur un span visuellement caché que le bouton référence par `aria-describedby`, parce qu'un contrôle nativement désactivé n'est pas focalisable et qu'un utilisateur au clavier n'apprendrait sinon jamais pourquoi.

`[D]` Vue dérive la barrière elle-même depuis `useTheme().currentMode`, donc la carte ne demande aucun câblage. Le miroir Rust n'a pas de moteur de thème et prend `editor_disabled` comme prop ; un hôte qui lui passe `current_mode != System` reproduit exactement le comportement de Vue.

`[D]` L'identifiant du span de raison est statique (`hk-solar-edit-reason`) côté Rust, tandis que Vue alloue un identifiant compteur par instance pour qu'une page à deux cartes n'entre pas en collision. Un hôte Rust qui monte plusieurs cartes doit délimiter ses propres identifiants.

```hikari tsx
import { HkSolarLocationSetting } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const card: CSSProperties = { width: "360px" };

export default () => (
  <div style={card}>
    <HkSolarLocationSetting title="Daylight location" onApplied={() => {}} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:360px",
        SolarLocationSetting {
            strategy: SolarLocationStrategy::Manual,
            manual_location: Some(SolarManualLocation {
                time_zone: "Europe/Berlin".to_string(),
                hemisphere: SolarHemisphere::North,
            }),
            editor_disabled: true,
        }
    }
}
```

## L'éditeur qu'elle ouvre, et la frontière du moteur

Presser Modifier ouvre [SolarLocationEditor](./solar-location-editor.md) comme un petit dialogue modal. Il réamorce un brouillon depuis le moteur à chaque ouverture, donc un hôte qui laisse les deux montés obtient un brouillon frais à chaque visite. À l'application, l'éditeur appelle les setters du moteur, rafraîchit l'horloge de thème, se ferme et émet `applied` — que cette carte réémet. L'éditeur autonome ne porte aucune barrière de mode automatique : conditionner l'*affordance* relève de l'hôte, et cette carte est l'hôte qui conditionne.

`[D]` Le moteur n'est pas miré du tout. La carte Rust prend la stratégie, le point manuel stocké et l'identifiant de zone système comme props, et la lecture de valeur détectée de l'éditeur arrive déjà faite comme prop `detected` ; c'est l'hôte qui possède la sonde IP et sa nouvelle tentative. Une conséquence vaut la peine d'être nommée : la crate rend le bloc de lecture pour **toute** stratégie de brouillon quand `detected` est `Some`, y compris manual — où Vue le cache toujours. Un hôte qui mire Vue devrait passer `None` pour un brouillon manuel.

`[D]` À l'application, Vue appelle aussi `refreshThemeClock()`. Il n'y a aucun tel appel à faire côté Rust ; l'hôte applique la stratégie brouillonnée par `on_apply` et rafraîchit sa propre horloge.

```hikari tsx
import { HkSolarLocationSetting } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const card: CSSProperties = { width: "360px" };

export default () => (
  <div style={card}>
    <HkSolarLocationSetting title="" onApplied={(_strategy) => {}} />
  </div>
);
```

<!-- api:start -->
## API

### Vue

**Propriétés**

| Nom | Type | Défaut | Obligatoire |
| --- | --- | --- | --- |
| `title` | `String` | `undefined` | — |

**Événements**

| Événement | Argument |
| --- | --- |
| `applied` | `SolarLocationStrategy` |

### Rust

**Propriétés** — `SolarLocationSetting`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `strategy` | `SolarLocationStrategy` | `SolarLocationStrategy::Timezone` | The live strategy (Vue: `solarLocationStrategy`). |
| `manual_location` | `Option<SolarManualLocation>` | `None` | The stored manual fix (Vue: `solarManualLocation`). |
| `system_time_zone` | `String` | `"UTC".to_string()` | The device's IANA zone id (Vue: `systemTimeZoneId()` — `Intl` is the host's job here; the default matches Vue's fallback). |
| `card_title` | `Option<String>` | `None` | The settings card's header title (Vue: the `title` prop). |
| `detected` | `Option<SolarDetectedReadout>` | `None` | The editor's detected-value readout (Vue renders it for the timezone / ip drafts from its engine). |
| `on_retry_probe` | `Option<EventHandler<()>>` | `None` | The readout's retry affordance was pressed (Vue: `probeSolarIpInsight(true)` — the host owns the probe). |
| `open` | `bool` | `false` | Editor visibility (Vue: the `open` ref — the host seeds the draft on every open, like `seedDraft()`). |
| `draft_strategy` | `SolarLocationStrategy` | `SolarLocationStrategy::Timezone` | The drafted strategy (Vue: `draftStrategy`). |
| `draft_time_zone` | `String` | `""` | The drafted IANA zone id (Vue: `draftTimeZone`). |
| `draft_hemisphere` | `SolarHemisphere` | `SolarHemisphere::North` | The drafted hemisphere (Vue: `draftHemisphere`) — NEVER re-derived from the zone; picking it is the point of the manual knob. |
| `resolved_geo` | `Option<SolarGeo>` | `None` | The manual pane's resolved readout. |
| `editor_disabled` | `bool` | `false` | Locks the Edit control (native `disabled`) and switches the wrapper's tooltip to the `editAutoOnly` string. |
| `on_open` | `Option<EventHandler<()>>` | `None` | The Edit button was pressed; the host seeds the draft and opens. |
| `on_close` | `Option<EventHandler<()>>` | `None` | The modal asked to close (✕ / overlay / Cancel). |
| `on_strategy_change` | `Option<EventHandler<SolarLocationStrategy>>` | `None` | A strategy option was picked in the editor. |
| `on_time_zone_change` | `Option<EventHandler<String>>` | `None` | A globe band was picked (Vue: `onSelectTimeZone` — the zone only, never the hemisphere). |
| `on_hemisphere_change` | `Option<EventHandler<SolarHemisphere>>` | `None` | A hemisphere option was picked. |
| `on_apply` | `Option<EventHandler<SolarLocationStrategy>>` | `None` | OK was pressed; carries the drafted strategy. |

<!-- api:end -->

## Accessibilité

- Le contrôle Modifier est un vrai `<button>` avec le nom accessible « Edit » ; son état désactivé est natif (`disabled`), si bien qu'il est aussi retiré de l'ordre de tabulation — ce qui est exactement pourquoi l'explication doit exister ailleurs.
- Cette explication est disponible sur deux canaux : un `title` sur le span d'enveloppe pour les utilisateurs au pointeur, et un nœud de texte visuellement caché référencé par `aria-describedby` pour les utilisateurs au clavier et de technologies d'assistance. Le second canal est le plus important ; un hôte qui re-habille la carte doit garder le nœud référencé dans le DOM.
- Le glyphe de résumé est `aria-hidden`, donc la rangée annonce les mots de la stratégie une fois plutôt qu'en plus comme une image sans nom.
- L'en-tête de carte est un vrai titre de carte (un `h3` dans l'en-tête de carte) quand il est montré ; avec `title=""` il n'y a aucun titre du tout, et le libellé propre à la section environnante devient le seul titre — ce qui est l'usage voulu de ce prop.
- Le dialogue modal qu'elle ouvre est un dialogue nommé avec un pied Annuler / Appliquer ; ses propres faits d'accessibilité (la bande segmentée de stratégie, les pastilles copiables de valeur détectée, la région de statut de la sonde) appartiennent à [SolarLocationEditor](./solar-location-editor.md). Cette page documente le côté purement Vue ; le miroir Rust de cette carte embarque un dialogue modal miré dont le comportement de focus est celui du cadre, sans piège.

## Composants associés

- [SolarLocationEditor](./solar-location-editor.md) — le dialogue modal de stratégie que cette carte ouvre, et la surface à monter directement quand l'hôte possède son propre point d'entrée.
