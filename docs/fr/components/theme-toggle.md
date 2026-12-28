---
title: Bascule de thème
icon: palette
component:
  layer: layer3
  group: window-desktop
  order: 650
  vue: HkThemeToggle
  rust: ThemeToggle
---

# ThemeToggle Bascule de thème

`HkThemeToggle` est le contrôle de thème de l'en-tête : un bouton palette qui ouvre le menu de thème. Le corps du menu est le [ThemePanelContent](./theme-panel-content.md) partagé — le même composant qu'un hôte rend en ligne dans sa propre surface de réglages — et cette page ne possède que le déclencheur et l'habillage popover autour.

La bascule est un **composite**. Ses cinq enfants ont chacun leur page :

- [ThemePanelContent](./theme-panel-content.md) — le corps du menu : la bande de mode de couleur, les lignes de thème et l'entrée de personnalisation.
- [ColorSchemeDialog](./color-scheme-dialog.md) — le dialogue modal « nouveau jeu personnalisé » que le panneau ouvre.
- [ColorSchemeEditor](./color-scheme-editor.md) — le formulaire de jetons dans ce dialogue modal.
- [SolarLocationSetting](./solar-location-setting.md) — la carte de lieu solaire pour le mode auto.
- [SolarLocationEditor](./solar-location-editor.md) — le dialogue modal de stratégie que la carte et l'option auto du panneau ouvrent.

### Quand l'utiliser

- Recourez-y quand la page a besoin d'un bouton qui atteint chaque décision de thème : le mode clair / sombre / auto, les thèmes préréglés et personnalisés, et la création d'un nouveau jeu.
- Un hôte qui possède déjà une page de réglages prend [ThemePanelContent](./theme-panel-content.md) directement et saute cet habillage ; le panneau est le même composant aux deux endroits, si bien qu'un popover et un montage en ligne ne dérivent jamais l'un de l'autre.
- Une simple bascule clair / sombre sans liste de thèmes n'est pas ce composant — il porte tout un moteur de thème derrière lui.

## Importation

```tsx
import { HkThemeToggle } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;                       // ThemeToggle
use hikari_components::prelude::*;              // ThemeToggleProps, rsx!, VNode
use hikari_components::theme::ThemeToggle;      // needed inside `rsx!` — see below
```

Le composant Rust est une fonction ordinaire, `ThemeToggle(ThemeToggleProps { … })`, et son type de props `ThemeToggleProps` **est** dans le prelude. Ce qui n'est pas atteignable, c'est le composant lui-même : `ThemeToggle` est déclaré dans `hikari_components::theme`, et la racine de la crate ne réexporte que les noms du *fournisseur* de thème (`ThemeProvider`, `use_theme`, …) — pas les composants de thème. Ni le glob de crate ni le prelude ne l'amenent dans la portée. Deux graphies ne marchent pas là-bas et les deux sont des erreurs, pas des avertissements :

```text
error[E0425]: cannot find function, tuple struct or tuple variant `ThemeToggle` in this scope
```

pour `ThemeToggle { … }` nu sous les importations propres au moteur, et

```text
error: unexpected token
```

pour `hikari_components::theme::ThemeToggle { … }` et pour `theme::ThemeToggle { … }` — la macro `rsx!` accepte un identifiant nu comme balise de composant, jamais un chemin. La seule graphie qui compile est un **`use` au niveau du bloc dans la barrière**, ce que porte chacun des exemples Rust ci-dessous.

## Un déclencheur, et ce qu'il ouvre

Le déclencheur est un bouton à icône ghost standard (`HkIconButton`, taille de l'échelle d'habillage) avec un glyphe de palette ; son seul travail est d'ouvrir le menu — le changement de mode vit dans le menu. Il porte `aria-haspopup="menu"`, un `aria-expanded` reflétant l'état du menu, le nom accessible de la clé i18n `hikari::theme.themes` (« Themes »), et la même chaîne comme `title` natif. La classe `s-theme-toggle-btn` est une accroche stable pour consommateurs et tests et ne porte aucun CSS propre.

Le menu est un `HPopover` ancré au déclencheur : `popoverPlacement` vaut `bottom-end` par défaut, et `sheetOnMobile` le transforme en feuille basse sous le point de rupture mobile avec le même titre. Dedans repose `HkThemePanelContent`, avec `externalCustomize` et `itemActions` transmis et les slots `mode-extra`, `item-leading`, `item-name-suffix`, `item-trailing` et `menu-extra` du panneau passés tels quels — la bascule ne rend aucune ligne de thème propre.

`[D]` Les deux côtés diffèrent sur l'endroit où vit l'état ouvert. Vue garde une ref privée `menuOpen` et expose `closeMenu()` ; le miroir Rust est **contrôlé** : `open` est un prop et chaque intention — la pression du déclencheur, la fermeture par l'arrière-plan ou Échap du popover lui-même, et le `request-close` du panneau (un thème a été appliqué, ou Personnaliser a été pressé) — se rejoint dans `on_open_change(bool)`. Les neuf de Rust abandonnent aussi `aria-haspopup` / `aria-expanded` / `title` sur le déclencheur, parce que l'`IconButton` miré n'a pas de passthrough d'attributs ; seul son `aria-label` survit. C'est un défaut contre le contrat d'accessibilité de Vue, pas un choix de conception, et il est listé de nouveau sous Accessibilité.

```hikari tsx
import { HkThemeToggle } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", alignItems: "center", gap: "12px", width: "320px" };

export default () => (
  <div style={row}>
    <HkThemeToggle />
    <span>A single palette trigger; the menu holds the mode strip and the theme list.</span>
  </div>
);
```

```hikari rust
use hikari_components::theme::ThemeToggle;
rsx! {
    div { style: "display:flex;align-items:center;gap:12px;width:320px",
        ThemeToggle { open: false, is_desktop: true }
        span { "A single palette trigger; the menu holds the mode strip and the theme list." }
    }
}
```

## Le menu contrôlé, et les canaux de l'hôte

Parce que l'état ouvert de Rust est un prop, la capture est honnête dans les deux sens : avec `open: false`, le déclencheur se rend seul et le corps du menu est hors de l'arbre ; avec `open: true`, le popover, le panneau et le dialogue de jeu intégré se rendent tous. `is_desktop` choisit le barreau d'échelle d'habillage du déclencheur (`ghost/32` sur les écrans larges, `ghost/28` en dessous) — la crate n'a pas de point de rupture vivant, donc c'est l'hôte qui décide quelle valeur passer.

`anchor` est le rectangle mesuré du déclencheur comme `PopoverAnchorRect`. Vue remet à `HPopover` la ref d'élément vivante ; le miroir ne peut pas, parce que l'`IconButton` miré ne porte aucun canal d'id d'élément, donc l'hôte mesure et le passe par `feedback::popover::anchor_rect_from_element_id`. Sans ancre, le popover n'a nulle part où pointer.

Chaque intention du panneau est réémise sous un nom plus plat : `on_mode_change`, `on_select_theme`, `on_delete_theme`, `on_scheme_update` (l'`update:scheme` de Vue, déclenché après que l'Enregistrer propre au dialogue a déjà demandé la fermeture), `on_open_customize` et les cinq canaux du dialogue éditeur (`on_scheme_dialog_open_change`, `on_scheme_token_change`, `on_scheme_mode_change`, `on_scheme_name_change`, `on_scheme_picker_open_change`). Appliquer un thème — `addCustomTheme` + `setTheme` en Vue — est l'étape de l'hôte des deux côtés.

```hikari tsx
import { HkThemeToggle } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", alignItems: "center", gap: "12px", width: "320px" };

export default () => (
  <div style={row}>
    <HkThemeToggle popoverPlacement="bottom-start" />
  </div>
);
```

```hikari rust
use hikari_components::theme::ThemeToggle;
rsx! {
    div { style: "display:flex;align-items:center;gap:12px;width:320px",
        ThemeToggle { open: false, is_desktop: true, popover_placement: PopoverPlacement::BottomStart }
    }
}
```

## Héberger sa propre surface de personnalisation

`externalCustomize` est la soupape d'échappement : avec lui, l'entrée « Customize » émet `open-customize` et ferme le menu (dans cet ordre) au lieu d'ouvrir le [ColorSchemeDialog](./color-scheme-dialog.md) intégré, et le dialogue interne n'est pas rendu du tout. Le composant Vue expose en plus `closeMenu()` pour que le contenu d'hôte vivant *dans* le menu — une affordance de ligne qui ouvre une fenêtre de second niveau — puisse écarter la forme que prend le menu, popover de bureau ou feuille mobile.

Les trois slots par ligne restent personnalisables par l'hôte : `item-leading` se rend dans la cellule d'icône fixe de chaque ligne pour que les noms restent alignés, `item-name-suffix` se rend en ligne juste après le nom résolu, et `item-trailing` se rend en contenu de queue discret (pastilles, marques). Les affordances de ligne elles-mêmes vivent sur la voie d'actions standard ; `itemActions` est un **prop** de fonction de rappel, pas un slot, parce que Vue normaliserait les retours de slot en vnodes et détruirait les objets d'action plats.

```hikari tsx
import { HkThemeToggle } from "@celestia-island/hikari";
import { Sun, Palette } from "lucide-vue-next";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", alignItems: "center", gap: "12px", width: "320px" };

export default () => (
  <div style={row}>
    <HkThemeToggle
      externalCustomize
      onOpen-customize={() => {}}
      v-slots={{
        "item-leading": () => <Palette size={14} />,
        "item-trailing": () => <Sun size={14} />,
      }}
    />
  </div>
);
```

```hikari rust
use hikari_components::theme::{ThemeItemScope, ThemeToggle};

rsx! {
    div { style: "display:flex;align-items:center;gap:12px;width:320px",
        ThemeToggle {
            external_customize: true,
            item_leading: Some(Callback::new(|_scope: ThemeItemScope| rsx! { span { "◆" } })),
            item_trailing: Some(Callback::new(|_scope: ThemeItemScope| rsx! { span { "☼" } })),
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
| `popoverPlacement` | `String as PropType<PopupPlacement>` | `"bottom-end"` | — |
| `externalCustomize` | `Boolean` | `false` | — |
| `itemActions` | <code>Function as PropType&lt;(scope: ThemeItemScope) =&gt; HkListRowAction[] &#124; undefined&gt;</code> | `undefined` | — |

**Événements**

| Événement | Argument |
| --- | --- |
| `update:scheme` | `HCustomTheme` |
| `open-customize` | — |

### Rust

**Propriétés** — `ThemeToggle`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `open` | `bool` | `false` | Controlled menu state (Vue: the internal `menuOpen` ref — see the header delta). |
| `popover_placement` | `PopoverPlacement` | `PopoverPlacement::BottomEnd` | Popover placement (Vue: `popoverPlacement`, default bottom-end). |
| `is_desktop` | `bool` | `false` | Wide-screen rung of the chrome size ladder (Vue: `useChromeActionSize`). |
| `anchor` | `Option<PopoverAnchorRect>` | `None` | The trigger's measured rect, host-supplied (see the header delta). |
| `current_mode` | `ThemeMode` | `ThemeMode::System` | — |
| `effective_mode` | `crate::theme::color_scheme_editor::SchemeMode` | `SchemeMode::Dark` | — |
| `altitude_deg` | `f64` | `0.0` | — |
| `themes` | `Vec<ThemeListItem>` | `Vec::new()` | — |
| `current_theme` | `String` | `""` | — |
| `external_customize` | `bool` | `false` | The host owns the customization surface (Vue: `externalCustomize`) — the toggle forwards it and re-emits `open-customize`. |
| `scheme_dialog_open` | `bool` | `false` | — |
| `scheme_draft` | `crate::theme::color_scheme_editor::CustomTheme` | `crate::theme::color_scheme_editor::CustomTheme::default()` | — |
| `scheme_mode` | `crate::theme::color_scheme_editor::SchemeMode` | `SchemeMode::Dark` | — |
| `scheme_dark` | `crate::theme::color_scheme_editor::SchemeTokens` | `crate::theme::color_scheme_editor::SchemeTokens::default()` | — |
| `scheme_light` | `crate::theme::color_scheme_editor::SchemeTokens` | `crate::theme::color_scheme_editor::SchemeTokens::default()` | — |
| `scheme_name` | `String` | `""` | — |
| `scheme_open_picker` | `Option<crate::theme::color_scheme_editor::SchemeEditKey>` | `None` | — |
| `mode_extra` | `Option<Element>` | `None` | — |
| `item_leading` | `Option<Callback<ThemeItemScope, Element>>` | `None` | — |
| `item_name_suffix` | `Option<Callback<ThemeItemScope, Element>>` | `None` | — |
| `item_trailing` | `Option<Callback<ThemeItemScope, Element>>` | `None` | — |
| `menu_extra` | `Option<Element>` | `None` | — |
| `children` | `Element` | `(empty)` | — |
| `solar_editor` | `Option<crate::layout::solar_location_setting::SolarLocationEditorProps>` | `None` | The solar editor, forwarded verbatim to the panel. |
| `on_open_change` | `Option<EventHandler<bool>>` | `None` | The menu asks to open/close (the trigger press, the popover's own backdrop/Esc close, and the panel's request-close all funnel here). |
| `on_scheme_update` | `Option<EventHandler<crate::theme::color_scheme_editor::CustomTheme>>` | `None` | A theme was applied (Vue: `update:scheme` — re-emitted from the panel's dialog confirm). |
| `on_open_customize` | `Option<EventHandler<()>>` | `None` | Customize pressed while `external_customize` (Vue: `open-customize`). |
| `on_mode_change` | `Option<EventHandler<ThemeMode>>` | `None` | Mode option pressed, forwarded to the panel. |
| `on_select_theme` | `Option<EventHandler<String>>` | `None` | Theme row pressed, forwarded. |
| `on_delete_theme` | `Option<EventHandler<String>>` | `None` | Custom theme delete pressed, forwarded. |
| `on_scheme_dialog_open_change` | `Option<EventHandler<bool>>` | `None` | The built-in dialog's desired open state, forwarded. |
| `on_scheme_token_change` | `Option<EventHandler<crate::theme::color_scheme_editor::SchemeTokenEdit>>` | `None` | The dialog editor's channels, forwarded. |
| `on_scheme_mode_change` | `Option<EventHandler<crate::theme::color_scheme_editor::SchemeMode>>` | `None` | — |
| `on_scheme_name_change` | `Option<EventHandler<String>>` | `None` | — |
| `on_scheme_picker_open_change` | `Option<EventHandler<Option<crate::theme::color_scheme_editor::SchemeEditKey>>>` | `None` | — |
| `on_open_solar` | `Option<EventHandler<()>>` | `None` | The auto option's solar entry was pressed (host flips `open`). |
| `on_solar_strategy_change` | `Option<EventHandler<crate::layout::solar_location_setting::SolarLocationStrategy>>` | `None` | — |
| `on_solar_time_zone_change` | `Option<EventHandler<String>>` | `None` | — |
| `on_solar_hemisphere_change` | `Option<EventHandler<crate::layout::solar_location_setting::SolarHemisphere>>` | `None` | — |
| `on_solar_retry_probe` | `Option<EventHandler<()>>` | `None` | — |
| `on_solar_applied` | `Option<EventHandler<crate::layout::solar_location_setting::SolarLocationStrategy>>` | `None` | — |
| `on_solar_open_change` | `Option<EventHandler<bool>>` | `None` | — |

<!-- api:end -->

## Accessibilité

- Le déclencheur prend son nom accessible de `hikari::theme.themes` (« Themes ») et c'est un vrai `<button>`, donc c'est une étape de tabulation unique qui s'active à Entrée et à Espace.
- Vue marque le déclencheur `aria-haspopup="menu"` et garde `aria-expanded` en phase avec l'état ouvert, et mire le nom dans un `title` natif. `[D]` Le miroir Rust abandonne ces trois attributs — l'`IconButton` miré n'expose aucun passthrough d'attributs, donc seul `aria-label` atteint le DOM. Côté Rust, le menu s'annonce comme un bouton ordinaire dont l'état ne change jamais ; l'en-tête de `theme_toggle.rs` consigne cela comme un écart à revoir quand `IconButton` gagnera un canal d'attributs.
- Le corps du menu relève du contrat du panneau, pas de la bascule : sa bande de mode est un radiogroup nommé, ses lignes de thème sont des éléments `role="listitem"` avec `aria-current` sur l'active, et sa voie d'actions est une barre d'outils nommée. Voir [ThemePanelContent](./theme-panel-content.md).
- Sur téléphone, le popover devient une feuille basse avec le même titre, pour que la surface garde un seul nom d'un facteur de forme à l'autre ; il n'y a aucun déclencheur mobile séparé à nommer.
- Le `closeMenu()` de Vue est une affordance programmatique, pas un contrôle annoncé : un hôte qui écarte le menu de l'intérieur déplace lui-même le focus, parce que la bascule ne câble aucun retour de focus.

## Composants associés

- [ThemePanelContent](./theme-panel-content.md) — le corps du menu que cet habillage enveloppe, et le composant à monter en ligne quand l'hôte possède sa propre surface de réglages.
