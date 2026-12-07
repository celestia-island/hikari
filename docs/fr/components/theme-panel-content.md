---
title: Contenu du panneau de thème
icon: palette
component:
  layer: layer3
  group: window-desktop
  order: 651
  parent: theme-toggle
  vue: HkThemePanelContent
  rust: ThemePanelContent
---

# ThemePanelContent Contenu du panneau de thème

`HkThemePanelContent` est le corps du menu de thème, sorti du popover de [ThemeToggle](./theme-toggle.md) : la bande de mode de couleur, les lignes de thème préréglé et personnalisé avec leurs slots d'hôte, l'entrée de personnalisation, et le slot supplémentaire après elle. Il appartient au composite theme-toggle parce que le popover de la bascule et chaque surface de réglages d'hôte rendent cette seule implémentation.

Il parle au moteur de thème lui-même en Vue — `useTheme()` est un singleton — donc la surface propriétaire ne fournit que des slots et réagit à deux événements : `request-close` (un thème a été appliqué ou l'entrée de personnalisation a été pressée ; un hôte popover ferme sa couche, un hôte en ligne l'ignore) et `open-customize` (pressé quand `externalCustomize` est posé).

### Quand l'utiliser

- Montez-le directement quand l'hôte possède sa propre page de réglages et veut les contrôles de thème en ligne plutôt que derrière un bouton ; montez [ThemeToggle](./theme-toggle.md) quand un bouton d'en-tête suffit.
- Les deux dialogues modaux qu'il pilote ont leurs pages : [ColorSchemeDialog](./color-scheme-dialog.md) (avec [ColorSchemeEditor](./color-scheme-editor.md) dedans) et [SolarLocationEditor](./solar-location-editor.md). La carte de lieu solaire qui vivait autrefois dans le panneau est [SolarLocationSetting](./solar-location-setting.md).
- Parce que les dialogues se téléportent, héberger ceci dans n'importe quelle surface — un tiroir, un onglet de réglages, un popover — est sûr.

## Importation

```tsx
import { HkThemePanelContent, type ThemeItemScope } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;                                     // (nothing from the crate root)
use hikari_components::prelude::*;                            // ThemePanelContentProps, rsx!, VNode, Element, EventHandler
use hikari_components::theme::{ThemePanelContent, ThemeListItem, ThemeMode};
```

Le composant Rust vit sous `hikari_components::theme`. La racine de la crate ne réexporte que les noms du fournisseur de thème, donc ni le glob de crate ni le prelude n'amènent le composant ni ses types de valeur dans la portée ; seule `ThemePanelContentProps` est dans le prelude. Le `use` au niveau du bloc ci-dessus est la **seule** graphie qui compile dans `rsx!` :

- `ThemePanelContent { … }` nu sous les importations par défaut du moteur donne `error[E0425]: cannot find function, tuple struct or tuple variant` `ThemePanelContent` `in this scope` ;
- `hikari_components::theme::ThemePanelContent { … }` et `theme::ThemePanelContent { … }` donnent tous deux `error: unexpected token`, parce qu'une balise de composant dans `rsx!` doit être un identifiant nu ;
- l'importation nommée marche, et elle doit aussi nommer les **types de valeur** : `current_mode: ThemeMode` sans `ThemeMode` dans la liste du `use` donne `error[E0425]: ... not found in this scope`.

## La bande de mode de couleur

Le groupe de mode est l'`HkTabs` de la bibliothèque en mode segmenté — un `radiogroup` de « Auto », « Light » et « Dark » — et une pression appelle `setMode`. En mode **auto**, les moitiés Light et Dark se replient dans la cellule fusionnée du groupe : une bande d'altitude solaire d'apparence passive montrant un glyphe de soleil ou de lune et l'altitude courante formatée comme `+32.5°`. Presser cette bande retombe en manuel du côté où auto se résout actuellement (jour → clair, nuit → sombre), si bien qu'il n'y a jamais d'étape de « résolution » séparée. Les options Light et Dark restent ACTIVES en mode auto à dessein : sur le chemin dégradé où la cellule fusionnée ne peut pas se rendre, une pression doit encore sortir de l'auto.

La lecture de queue est une fonction pure côté Rust. `altitude_deg` arrive comme prop et `format_solar_altitude` fait l'arrondi `toFixed(1)` d'ECMAScript — au dixième le plus proche, les égalités vers le dixième supérieur — ce qui n'est explicitement pas le `{:.1}` propre à Rust. Le minuteur de re-battement de 60 secondes et l'anti-rebond de pression de 700 ms relèvent du moteur d'exécution de l'hôte ; un miroir sans état ne possède ni l'un ni l'autre.

```hikari tsx
import { HkThemePanelContent } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const panel: CSSProperties = { width: "320px" };

export default () => (
  <div style={panel}>
    <HkThemePanelContent onRequest-close={() => {}} />
  </div>
);
```

```hikari rust
use hikari_components::theme::{ThemePanelContent, ThemeMode};
rsx! {
    div { style: "width:320px",
        ThemePanelContent { current_mode: ThemeMode::System, altitude_deg: 32.46 }
    }
}
```

## Lignes de thème, entrée de personnalisation et extras

Chaque thème est une ligne de liste standard (`role="listitem"`, `tabindex="0"`, `aria-current` sur l'active), pas un bouton : la sélection est le lavis de la ligne plus son contrat clic / Entrée. Une ligne personnalisée porte la suppression intégrée sur la voie d'actions standard ; la liste `rows` est enveloppée dans un conteneur `role="list"` pour que l'anatomie de ligne se lise correctement aux technologies d'assistance. L'entrée de personnalisation est la tuile d'ajout compacte standard en fin de liste, et `menu-extra` se rend après le panneau.

Trois slots à portée personnalisent l'anatomie d'une ligne : `item-leading` se rend dans la cellule d'icône fixe de chaque ligne, `item-name-suffix` se rend en ligne juste après le nom (résolu par le catalogue), et `item-trailing` se rend en contenu de queue discret. Les noms d'affichage se résolvent d'abord par la carte `nameI18n` propre au thème puis par `t()`, qui retombe sur la chaîne brute pour tout ce qui n'est pas une clé de message.

`[D]` La charge utile du slot diffère d'un champ : le `ThemeItemScope` de Vue porte `preset` (le préréglage ou le jeu personnalisé résolu) ; celui de Rust ne porte que `id` / `name` / `is_custom`, au motif que cloner tout un jeu par ligne et par rendu n'avait aucun consommateur. `itemActions` est un prop de fonction de rappel, pas un slot, des deux côtés — les retours de slot seraient normalisés en vnodes et les objets d'action plats détruits en transit.

```hikari tsx
import { HkThemePanelContent } from "@celestia-island/hikari";
import { Plus } from "lucide-vue-next";
import type { CSSProperties } from "vue";

const panel: CSSProperties = { width: "320px" };

export default () => (
  <div style={panel}>
    <HkThemePanelContent
      v-slots={{
        "item-name-suffix": () => <Plus size={12} />,
        "menu-extra": () => <p>Display scale lives here.</p>,
      }}
      onRequest-close={() => {}}
    />
  </div>
);
```

```hikari rust
use hikari_components::theme::{ThemeListItem, ThemePanelContent, ThemeMode};
rsx! {
    div { style: "width:320px",
        ThemePanelContent {
            current_mode: ThemeMode::System,
            themes: vec![
                ThemeListItem { id: "default".to_string(), name: "Default".to_string(), is_custom: false },
                ThemeListItem { id: "custom-1".to_string(), name: "Dusk".to_string(), is_custom: true },
            ],
            current_theme: "default".to_string(),
            altitude_deg: 32.46,
        }
    }
}
```

## Les deux dialogues modaux qu'il pilote

`externalCustomize` bascule l'entrée de personnalisation entre le [ColorSchemeDialog](./color-scheme-dialog.md) intégré et la surface propre à l'hôte : posé, l'entrée émet `request-close` puis `open-customize`, et le dialogue interne n'est pas rendu du tout. Déposé, presser l'entrée ouvre le dialogue ; le confirmer appelle `addCustomTheme` et `setTheme` en Vue et émet `update:scheme` (Rust : `on_scheme_update`) — appliquer le thème reste à l'hôte.

`solarEditor` est la forme tout-compris de l'entrée d'horloge solaire : l'option **auto** gagne une action « ⋯ » révélée au survol plus un élément de menu au clic droit, les deux ouvrant [SolarLocationEditor](./solar-location-editor.md), et le panneau émet `solar-applied` après que l'éditeur a appliqué une stratégie. Hors mode auto, l'entrée est carrément cachée plutôt que grisée — l'horloge solaire ne pilote le thème qu'en auto, donc une affordance définitivement morte serait pire que rien.

`[D]` Vue garde les deux drapeaux d'ouverture comme refs locales (`schemeDialogOpen`, `solarEditorOpen`) et réamorce un brouillon depuis le moteur à chaque ouverture ; le miroir est contrôlé, donc l'état ouvert du dialogue, son brouillon, le mode édité, les tables de jetons sombre et clair, le nom et le sélecteur divulgué arrivent tous comme props `scheme_*` et repartent par les canaux `on_scheme_*` correspondants. Le réamorçage appartient donc à l'hôte qui possède ces props.

```hikari tsx
import { HkThemePanelContent } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const panel: CSSProperties = { width: "320px" };

export default () => (
  <div style={panel}>
    <HkThemePanelContent
      solarEditor
      externalCustomize
      onOpen-customize={() => {}}
      onSolar-applied={() => {}}
      onRequest-close={() => {}}
    />
  </div>
);
```

```hikari rust
use hikari_components::theme::{ThemePanelContent, ThemeMode};
rsx! {
    div { style: "width:320px",
        ThemePanelContent { current_mode: ThemeMode::Light, altitude_deg: -12.0 }
    }
}
```

<!-- api:start -->
## API

### Vue

**Propriétés**

| Nom | Type | Défaut | Obligatoire |
| --- | --- | --- | --- |
| `externalCustomize` | `Boolean` | `false` | — |
| `itemActions` | <code>Function as PropType&lt;(scope: ThemeItemScope) =&gt; HkListRowAction[] &#124; undefined&gt;</code> | `undefined` | — |
| `solarEditor` | `Boolean` | `false` | — |

**Événements**

| Événement | Argument |
| --- | --- |
| `update:scheme` | `HCustomTheme` |
| `open-customize` | — |
| `request-close` | — |
| `solar-applied` | — |

### Rust

**Propriétés** — `ThemePanelContent`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `current_mode` | `ThemeMode` | `ThemeMode::System` | The stored color mode (Vue: `useTheme().currentMode`). |
| `effective_mode` | `SchemeMode` | `SchemeMode::Dark` | The side auto currently resolves to (Vue: `effectiveMode`). |
| `altitude_deg` | `f64` | `0.0` | The solar altitude in degrees, live from the host clock (the readout itself is pure — see `format_solar_altitude`). |
| `themes` | `Vec<ThemeListItem>` | `Vec::new()` | The full theme list (Vue: `allThemeList`). |
| `current_theme` | `String` | `""` | The applied theme id (Vue: `currentTheme`). |
| `external_customize` | `bool` | `false` | The host owns the customization surface (Vue: `externalCustomize`). |
| `scheme_dialog_open` | `bool` | `false` | The built-in dialog's open state (Vue: the internal `schemeDialogOpen` ref, externalized — see the header delta). |
| `scheme_draft` | `CustomTheme` | `CustomTheme::default()` | The Save payload the dialog confirms with. |
| `scheme_mode` | `SchemeMode` | `SchemeMode::Dark` | The dialog's editor pass-through (see the dialog file). |
| `scheme_dark` | `SchemeTokens` | `SchemeTokens::default()` | — |
| `scheme_light` | `SchemeTokens` | `SchemeTokens::default()` | — |
| `scheme_name` | `String` | `""` | — |
| `scheme_open_picker` | `Option<SchemeEditKey>` | `None` | — |
| `mode_extra` | `Option<Element>` | `None` | Host strip directly under the mode group (Vue: `mode-extra`). |
| `item_leading` | `Option<Callback<ThemeItemScope, Element>>` | `None` | Per-row leading cell (Vue: `item-leading`); renders for EVERY row. |
| `item_name_suffix` | `Option<Callback<ThemeItemScope, Element>>` | `None` | Per-row inline mark right after the name (Vue: `item-name-suffix`). |
| `item_trailing` | `Option<Callback<ThemeItemScope, Element>>` | `None` | Per-row trailing column (Vue: `item-trailing`); quiet CONTENT — suppresses the built-in delete lane, and clicks inside stop at the column. |
| `item_actions` | `Option<Callback<ThemeItemScope, Vec<ThemeRowAction>>>` | `None` | Per-row option-control builder (Vue: the `itemActions` callback prop — 2026-11-13 the rows ride the standard list row and the host owns the affordances on its lane). |
| `menu_extra` | `Option<Element>` | `None` | Extra menu content after the panel (Vue: `menu-extra`). |
| `solar_editor` | `Option<SolarLocationEditorProps>` | `None` | The solar editor's props (Vue: the `solarEditor` Boolean prop plus the built-in `solarEditorOpen` ref — externalized, see the header). |
| `on_open_solar` | `Option<EventHandler<()>>` | `None` | The auto option's solar entry was pressed (Vue: `solarEditorOpen = true` — the host flips `ThemePanelContentProps::solar_editor`'s `open`). |
| `on_solar_strategy_change` | `Option<EventHandler<SolarLocationStrategy>>` | `None` | A strategy tab was picked in the editor. |
| `on_solar_time_zone_change` | `Option<EventHandler<String>>` | `None` | The globe picker moved the drafted zone. |
| `on_solar_hemisphere_change` | `Option<EventHandler<SolarHemisphere>>` | `None` | The hemisphere strip picked a side. |
| `on_solar_retry_probe` | `Option<EventHandler<()>>` | `None` | The readout's retry affordance was pressed. |
| `on_solar_applied` | `Option<EventHandler<SolarLocationStrategy>>` | `None` | The editor applied a strategy (Vue: the `solar-applied` emit). |
| `on_solar_open_change` | `Option<EventHandler<bool>>` | `None` | The editor's own close channel, forwarded (Vue: the editor's `update:modelValue(false)` — the host rewrites its `solar_editor`). |
| `children` | `Element` | `(empty)` | Extension-group panels forwarded into the dialog's editor. |
| `on_mode_change` | `Option<EventHandler<ThemeMode>>` | `None` | A mode option was pressed (Vue: `setMode`). |
| `on_select_theme` | `Option<EventHandler<String>>` | `None` | A theme row was pressed (Vue: `setTheme` + `request-close` — the mirror fires `ThemePanelContentProps::on_request_close` right after this channel). |
| `on_delete_theme` | `Option<EventHandler<String>>` | `None` | A custom theme's delete was pressed (Vue: `removeCustomTheme`). |
| `on_row_action` | `Option<EventHandler<(String, String)>>` | `None` | A host action from `ThemePanelContentProps::item_actions` was pressed — `(theme_id, action_name)` (names are unique per row). |
| `on_request_close` | `Option<EventHandler<()>>` | `None` | The panel asks its surface to close (theme applied or customize pressed; a popover host closes, an inline host ignores it). |
| `on_open_customize` | `Option<EventHandler<()>>` | `None` | Customize pressed while `external_customize` (Vue: `open-customize`). |
| `on_scheme_update` | `Option<EventHandler<CustomTheme>>` | `None` | The dialog confirmed a scheme (Vue: `update:scheme` — applying it stays with the host). |
| `on_scheme_dialog_open_change` | `Option<EventHandler<bool>>` | `None` | The dialog's desired open state (Vue: the internal ref writer). |
| `on_scheme_token_change` | `Option<EventHandler<SchemeTokenEdit>>` | `None` | The dialog editor's picker-edit channel, forwarded. |
| `on_scheme_mode_change` | `Option<EventHandler<SchemeMode>>` | `None` | The dialog editor's mode channel, forwarded. |
| `on_scheme_name_change` | `Option<EventHandler<String>>` | `None` | The dialog editor's name channel, forwarded. |
| `on_scheme_picker_open_change` | `Option<EventHandler<Option<SchemeEditKey>>>` | `None` | The dialog editor's disclosure channel, forwarded. |

<!-- api:end -->

## Accessibilité

- Le groupe de mode est un `radiogroup` avec des déclencheurs `role="radio"` portant `aria-checked` ; le miroir Rust ajoute un nom accessible (**« Color mode »**) que Vue laisse de côté, au motif qu'un radiogroup sans nom est exactement ce que le contrat des onglets est censé empêcher. Un hôte qui a besoin du DOM de Vue octet pour octet perd ce nom.
- La bande porte un tabindex mobile : le déclencheur actif est la seule étape de tabulation du groupe et les autres valent `-1`, atteignables aux flèches. La cellule fusionnée d'altitude est un vrai `<button>` avec un `aria-label` et un `title` (« Auto follows the sun altitude. Press to switch to manual »), si bien qu'elle est atteignable et se décrit, même si elle n'a aucun libellé visible au-delà du nombre.
- Les lignes de thème sont `role="listitem"` dans un `role="list"`, avec `aria-current="true"` sur le thème appliqué et une étape de tabulation sur chaque ligne. Ce ne sont **pas** des boutons : la parité Entrée / Espace vit dans le gestionnaire de keydown de ligne de liste de Vue, et `[D]` le miroir Rust rend le div cliquable sans ce pont clavier, donc un hôte purement Rust doit câbler Entrée lui-même.
- La voie d'actions est une barre d'outils nommée (Vue : `hikari::theme.rowActionsLabel` ; Rust : « Row actions ») et chaque bouton porte son propre `aria-label` et `title`. La voie est révélée au survol ou au focus-within ; `[D]` le miroir Rust n'a pas de `matchMedia`, donc le menu tactile « ⋯ » de la version Vue n'est pas miré et une coquille tactile révèle la voie par son propre pont de focus.
- La suppression d'un thème personnalisé est marquée `data-danger` ; les actions d'hôte du miroir Rust se rendent comme des boutons à titre / aria seuls parce que la crate n'a pas encore de miroir d'infobulle, et le bouton de suppression intégré est rendu vide de ce côté.
- L'entrée de personnalisation est un vrai `<button>` (la tuile d'ajout) dont le texte est le nom accessible, et les deux dialogues modaux qu'elle ouvre sont des dialogues nommés — voir [ColorSchemeDialog](./color-scheme-dialog.md) et [SolarLocationEditor](./solar-location-editor.md).

## Composants associés

- [ThemeToggle](./theme-toggle.md) — le déclencheur d'en-tête et l'habillage popover qui montent ce contenu par défaut.
