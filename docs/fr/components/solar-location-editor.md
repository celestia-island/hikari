---
title: Éditeur de lieu solaire
icon: sunrise
component:
  layer: layer3
  group: window-desktop
  order: 655
  parent: theme-toggle
  vue: HkSolarLocationEditor
  rust: SolarLocationEditor
---

# SolarLocationEditor Éditeur de lieu solaire

`HkSolarLocationEditor` est le dialogue modal de stratégie de lieu de la lumière du jour, extrait du corps de [SolarLocationSetting](./solar-location-setting.md) pour que tout hôte puisse l'ouvrir depuis sa propre affordance. Il appartient au composite theme-toggle : l'option auto du panneau et la carte de réglages aboutissent toutes deux ici.

Le dialogue modal ébauche une stratégie — une bande segmentée Horloge / Globe / Punaise de carte — énonce le principe de cette stratégie en une ligne sous la bande et, pour les deux échelons non manuels, la fait suivre d'une lecture de valeur détectée. OK applique l'ébauche, rafraîchit l'horloge de thème, ferme et émet `applied`.

Les deux moitiés sont livrées : le `SolarLocationEditor` de la crate Rust est une entrée autonome à côté du miroir [SolarLocationSetting](./solar-location-setting.md), et les deux enveloppent **un** seul corps d'éditeur — la carte le replie dans son propre dialogue modal, l'entrée monte elle-même le même dialogue modal `sm`. La moitié Rust est CONTRÔLÉE, comme tout miroir ici : l'ébauche (stratégie, zone, hémisphère), la lecture détectée et les coordonnées résolues arrivent en props, et les deux moments d'emit de Vue sortent en `on_close` (`update:modelValue(false)`) et `on_apply` (`applied`, portant la stratégie ébauchée). La lecture est nourrie par l'hôte plutôt que dérivée — la sonde d'IP et la correspondance zone→band sont des affaires de moteur que cette crate ne porte pas.

### Quand l'utiliser

- Ouvrez-le depuis l'option auto du panneau (`solarEditor` sur [ThemePanelContent](./theme-panel-content.md)) ou depuis le bouton Modifier de la carte ([SolarLocationSetting](./solar-location-setting.md)) ; montez-le directement quand aucun des deux points d'entrée ne convient.
- Contrairement à la carte, l'éditeur ne porte **aucune barrière de mode automatique** — conditionner l'affordance (grisée ou cachée) relève de l'hôte, parce que ce composant est la surface d'édition elle-même.

## Importation

```tsx
import { HkSolarLocationEditor } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;                        // SolarLocationEditor
use hikari_components::prelude::*;               // SolarLocationEditorProps, rsx!, VNode
use hikari_components::layout::SolarLocationEditor;
```

Le nom d'export visible est `HkSolarLocationEditor`, et le barillet l'épelle aussi `HSolarLocationEditor`. `modelValue` pilote l'état d'ouverture ; `update:modelValue` rapporte une fermeture par n'importe quel chemin, et `applied` porte la stratégie qui a été validée.

## La bande de stratégie et la ligne de principe

La bande est l'`HkTabs` segmenté en mode bloc, avec trois options : timezone (glyphe d'horloge), ip (glyphe de globe) et manual (glyphe de punaise de carte). En choisir une ne change que l'**ébauche** — rien n'est appliqué avant OK. La ligne de principe sous la bande permute avec l'ébauche, si bien que le dialogue modal dit toujours ce que la stratégie sélectionnée ferait plutôt que ce que la stratégie courante fait déjà.

Tout le dialogue modal est une fenêtre de largeur `sm` titrée « Position de l'horloge solaire », avec un pied Annuler / Appliquer. Annuler ferme sans appliquer et jette l'ébauche ; l'ouverture suivante la réamorce.

```hikari tsx
import { HkSolarLocationEditor } from "@celestia-island/hikari";

export default () => (
  <HkSolarLocationEditor modelValue onUpdate:modelValue={() => {}} onApplied={() => {}} />
);
```

## La lecture de valeur détectée

Pour l'échelon **timezone**, la lecture montre l'identifiant de zone de l'appareil plus, quand le décalage standard en heures entières de la zone est l'un des 24 secteurs de la roue, le nom de bande traduit et ses villes d'exemple ; les zones hors de cette roue — les zones à demi-heure comme `Asia/Kolkata`, ou les zones en heures entières comme `Pacific/Apia` à +13 — retombent sur le décalage UTC exact (`UTC+05:30`, `UTC`) au lieu d'être étiquetées comme la bande la plus proche. Ce repli est un choix de correction délibéré, pas une troncature.

Pour l'échelon **ip**, le dialogue modal sonde le moteur à l'entrée dans l'onglet et ne rapporte que les champs que la recherche a réellement renvoyés : IP, source, système autonome, organisation, une chaîne de régions et la zone horaire de l'IP. La ligne de source nomme **quelle source de recherche enregistrée a répondu** — l'identifiant de l'entrée de registre estampillé par le balayage, pas une chaîne de fournisseur issue du corps de la réponse — et elle accompagne chaque lecture que produit le balayage, puisque celui-ci estampille l'identifiant de l'entrée qui a répondu. Seul un hôte qui n'a **aucune** source de recherche enregistrée n'a pas cette ligne : la sonde court-circuite vers l'état non configuré au lieu de construire une lecture. Une **première** sonde échouée montre la ligne d'échec ; un **rafraîchissement** échoué garde les dernières valeurs connues et le dit, au lieu de les contredire. Pendant qu'une sonde est en vol, la ligne montre un indicateur compact et la phrase d'attente repose sur un nœud visuellement caché, si bien que la région annonce encore ce qui se passe sans que le texte clignote.

Chaque valeur est une pastille de copie : cliquez pour copier, le survol le dit. Les identifiants techniques (identifiants de zone, IP, ASN) utilisent la face monospace ; les longues valeurs en prose (listes de villes, chaînes de régions) se rendent comme une puce à retour à la ligne souple au lieu d'une pastille.

```hikari tsx
import { HkSolarLocationEditor } from "@celestia-island/hikari";

export default () => (
  <HkSolarLocationEditor modelValue={false} onUpdate:modelValue={() => {}} />
);
```

## L'entrée Rust

Le miroir Rust monte la même surface depuis les props : `open` est le `modelValue` de Vue, `draft_strategy` / `draft_time_zone` / `draft_hemisphere` sont les refs d'amorçage, et `detected` / `resolved_geo` portent les lectures. Annuler et la ✕ du dialogue modal déclenchent `on_close` ; Appliquer déclenche d'abord `on_close`, puis `on_apply` avec la stratégie ébauchée — l'ordre propre à Vue (`update:modelValue(false)` puis `applied`).

```hikari rust
use hikari_components::layout::{
    SolarDetectedBadge, SolarDetectedReadout, SolarDetectedRow, SolarDetectedStatus,
    SolarHemisphere, SolarLocationStrategy, SolarProbeStatus, SOLAR_DEFAULT_GEO,
};

let on_strategy = EventHandler::new(|_strategy: SolarLocationStrategy| {});
let on_zone = EventHandler::new(|_zone: String| {});
let on_hemisphere = EventHandler::new(|_hemisphere: SolarHemisphere| {});
let on_applied = EventHandler::new(|_strategy: SolarLocationStrategy| {});
let on_close = EventHandler::new(|()| {});

let detected = SolarDetectedReadout {
    rows: vec![
        SolarDetectedRow {
            label: "Detected zone".to_string(),
            badges: vec![SolarDetectedBadge {
                text: "Asia/Shanghai".to_string(),
                mono: true,
                wrap: false,
            }],
        },
        SolarDetectedRow {
            label: "IP geo".to_string(),
            badges: vec![SolarDetectedBadge {
                text: "31.23, 121.47".to_string(),
                mono: true,
                wrap: false,
            }],
        },
    ],
    status: Some(SolarDetectedStatus {
        status: SolarProbeStatus::Probing,
        message: "IP lookup in flight".to_string(),
        retry_label: None,
    }),
};

rsx! {
    SolarLocationEditor {
        open: true,
        draft_strategy: SolarLocationStrategy::Timezone,
        draft_time_zone: "Asia/Shanghai".to_string(),
        draft_hemisphere: SolarHemisphere::North,
        detected: Some(detected),
        resolved_geo: Some(SOLAR_DEFAULT_GEO),
        on_retry_probe: None,
        on_strategy_change: Some(on_strategy),
        on_time_zone_change: Some(on_zone),
        on_hemisphere_change: Some(on_hemisphere),
        on_apply: Some(on_applied),
        on_close: Some(on_close),
    }
}
```

## Le volet manuel : globe et hémisphère

L'échelon manuel remplace la lecture par le sélecteur de globe IANA — 24 quartiers de secteur horaire égaux sur une sphère de plaques mondiales sans bordure et en rotation, avec une lecture toujours active en haut au centre — plus un groupe segmenté d'hémisphère explicite. Le globe charge paresseusement : le globe Three.js et son plateau n'entrent dans le graphe de bundle qu'une fois qu'un hôte ouvre réellement le volet manuel.

**L'hémisphère n'est jamais déduit de la zone.** Choisir une zone ne déplace que la zone ; l'hémisphère reste le choix explicite de l'utilisateur, valant par défaut la valeur nord. Sous le couple se trouve une ligne de coordonnées résolues calculée par le même résolveur que le moteur nourrit à l'horloge solaire, si bien que la latitude et la longitude que l'utilisateur lit ici sont les nombres qui pilotent le thème.

Appliquer appelle le moteur dans un ordre fixe : le lieu manuel n'est stocké que pour l'échelon manuel, puis la stratégie est posée, puis `refreshThemeClock()` re-résout, puis le dialogue modal se ferme et `applied` se déclenche. Les setters abandonnent le mémo du moteur mais ne re-résolvent pas d'eux-mêmes, et c'est pourquoi le rafraîchissement explicite fait partie du composant plutôt que du travail de l'hôte.

```hikari tsx
import { HkSolarLocationEditor } from "@celestia-island/hikari";

export default () => (
  <HkSolarLocationEditor modelValue onUpdate:modelValue={() => {}} onApplied={() => {}} />
);
```

<!-- api:start -->
## API

### Vue

**Propriétés**

| Nom | Type | Défaut | Obligatoire |
| --- | --- | --- | --- |
| `modelValue` | `Boolean` | `false` | — |

**Événements**

| Événement | Argument |
| --- | --- |
| `update:modelValue` | `boolean` |
| `applied` | `SolarLocationStrategy` |

### Rust

**Propriétés** — `SolarLocationEditor`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `open` | `bool` | `false` | Editor visibility (Vue: `modelValue`; the setting passes `true` because its own modal already gates it). |
| `draft_strategy` | `SolarLocationStrategy` | `SolarLocationStrategy::Timezone` | The drafted strategy (Vue: `draftStrategy`). |
| `draft_time_zone` | `String` | `""` | The drafted IANA zone id (Vue: `draftTimeZone`). |
| `draft_hemisphere` | `SolarHemisphere` | `SolarHemisphere::North` | The drafted hemisphere (Vue: `draftHemisphere`) — NEVER re-derived from the zone; picking it is the point of the manual knob. |
| `detected` | `Option<SolarDetectedReadout>` | `None` | The detected-value readout (Vue derives it; see `SolarLocationSettingProps::detected`). |
| `resolved_geo` | `Option<SolarGeo>` | `None` | The manual pane's resolved readout. |
| `on_retry_probe` | `Option<EventHandler<()>>` | `None` | The readout's retry affordance was pressed. |
| `on_strategy_change` | `Option<EventHandler<SolarLocationStrategy>>` | `None` | A strategy option was picked in the editor. |
| `on_time_zone_change` | `Option<EventHandler<String>>` | `None` | A globe band was picked (the zone only, never the hemisphere). |
| `on_hemisphere_change` | `Option<EventHandler<SolarHemisphere>>` | `None` | A hemisphere option was picked. |
| `on_apply` | `Option<EventHandler<SolarLocationStrategy>>` | `None` | OK was pressed; carries the drafted strategy (Vue's `applied`). |
| `on_close` | `Option<EventHandler<()>>` | `None` | The modal asked to close (Vue emits `update:modelValue(false)` on ✕ / Cancel / after an apply; the standalone entry calls this). |

<!-- api:end -->

## Accessibilité

- Le dialogue modal est un dialogue nommé (« Position de l'horloge solaire ») ; la bande de stratégie dedans porte `ariaLabel` = le même titre, pour que le radiogroup ne soit jamais un groupe sans nom dans un popover nommé.
- La bande est un `radiogroup` de boutons `radio` avec `aria-checked` et un tabindex mobile, si bien que les trois stratégies sont une étape de tabulation atteignable aux flèches — le même contrat que toute autre bande segmentée de la bibliothèque.
- La ligne en vol de la sonde est `role="status"` avec `aria-live="polite"` : l'indicateur est décoratif et la phrase qui l'explique est visuellement cachée plutôt qu'absente, si bien qu'un utilisateur de lecteur d'écran est prévenu que la sonde tourne puis averti de son résultat.
- La ligne d'échec est du texte visible à côté d'un vrai bouton « Retry », si bien que le chemin de reprise est atteignable sans lire la région de statut.
- Les pastilles de copie annoncent une intention de copie par leur propre copie au survol et sont de vrais boutons ; les variantes monospace et retour à la ligne ne changent que la face, pas la sémantique.
- Le groupe d'hémisphère est une bande segmentée libellée (« Hemisphere »), et la ligne de coordonnées résolues est de la prose ordinaire — c'est une lecture, pas un contrôle, et elle ne porte aucun rôle.
- Le sélecteur de globe est une surface 3D interactive ; c'est un instrument de pointeur dans le volet manuel, et la zone qu'il écrit est la même valeur qu'écrirait une liste de zones internationalisée, donc un hôte qui a besoin d'un chemin clavier seul devrait offrir sa propre liste plutôt que compter sur le globe.

## Composants associés

- [SolarLocationSetting](./solar-location-setting.md) — la carte de réglages dont le bouton Modifier ouvre ce dialogue modal, et la seule entrée pour les hôtes qui ne rendent pas le panneau de thème.
