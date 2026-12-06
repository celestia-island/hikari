---
title: Éditeur de jeu de couleurs
icon: paintbrush
component:
  layer: layer3
  group: window-desktop
  order: 653
  parent: theme-toggle
  vue: HkColorSchemeEditor
  rust: ColorSchemeEditor
---

# ColorSchemeEditor Éditeur de jeu de couleurs

`HkColorSchemeEditor` est le corps éditable du formulaire de jeu de couleurs personnalisé : un champ de nom avec des traductions par locale, une bande Sombre / Clair choisissant la palette en cours d'édition, les sept pastilles d'accent, et une section « Extended colors » tenant les couleurs de contenu qui portent la marque et tous les groupes de jetons d'extension que l'application a enregistrés. Il appartient au composite theme-toggle et c'est le formulaire à l'intérieur de [ColorSchemeDialog](./color-scheme-dialog.md).

L'éditeur modifie les sept jetons d'accent (`primary`, `secondary`, `accent`, `success`, `error`, `warning`, `info`) par mode ; tous les autres jetons de surface sont **dérivés** d'eux. Cette séparation est tout l'intérêt : un jeu se compose comme une palette, pas comme quarante couleurs indépendantes.

### Quand l'utiliser

- Montez-le dans [ColorSchemeDialog](./color-scheme-dialog.md) sauf si l'hôte possède sa propre fenêtre — un onglet de réglages, un tiroir, un panneau latéral — auquel cas ce composant est tout le formulaire.
- L'habillage de la fenêtre, le cycle ouverture → réamorçage → sauvegarde et la charge utile `confirm` appartiennent à ce dialogue, pas ici.
- Le contrôle de pastille lui-même est [ColorPicker](./color-picker.md) ; la bande de mode est l'`HkTabs` segmenté de la bibliothèque.

## Importation

```tsx
import { HkColorSchemeEditor, type HCustomTheme } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;                        // (nothing from the crate root)
use hikari_components::prelude::*;               // ColorSchemeEditorProps, rsx!, VNode
use hikari_components::theme::ColorSchemeEditor; // the component lives under `theme`
```

`ColorSchemeEditor(ColorSchemeEditorProps { … })` est déclaré dans `hikari_components::theme` ; la racine de la crate ne réexporte que les noms du fournisseur de thème, et le prelude n'apporte que le type de props. Dans `rsx!`, le `use` au niveau du bloc est la seule graphie qui fonctionne — la balise nue signale

```text
error[E0425]: cannot find function, tuple struct or tuple variant `ColorSchemeEditor` in this scope
```

et une forme de chemin comme `theme::ColorSchemeEditor { … }` signale `error: unexpected token`. Les types de valeur suivent la même règle : un hôte qui construit des tables de jetons a besoin de `SchemeTokens`, `SchemeRgb` et `SchemeMode` dans sa propre liste de `use`, parce qu'aucun ne vient du prelude — nommer `mode: SchemeMode::Light` sans l'importer donne `error[E0433]: cannot find type` `SchemeMode` `in this scope`.

## Nom, traductions de locale et la bande de mode

`showName` (vrai par défaut) rend le champ de nom intégré libellé « Theme name » avec le substitut « Custom theme ». Les hôtes qui possèdent le champ de nom ailleurs — un onglet « basic » au-dessus de l'éditeur — passent `showName: false` et poussent la valeur par le `setThemeName()` exposé ; le brouillon la porte quand même.

La table des noms par locale est un champ séparé : c'est un `Record<locale, string>` validé à mesure que l'utilisateur tape et reflété par le composant de champ localisé. Le nom de base reste le repli indépendant de la langue ; la table ne fait qu'ajouter des traductions, et les entrées vides sont élaguées avant que le brouillon ne sorte. La liste de langues vaut par défaut le catalogue propre à hikari (`HK_LOCALE_CATALOG`) ; un hôte doté d'un sélecteur de langue au niveau de l'application passe la même liste que celle qu'il y utilise.

La bande de mode est un `radiogroup` segmenté Sombre / Clair et elle ne bascule **pas** le thème de l'application : elle choisit la palette que ce formulaire modifie. C'est énoncé dans l'indication sous la bande, parce que la confusion s'invite facilement.

```hikari tsx
import { HkColorSchemeEditor } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const form: CSSProperties = { width: "420px" };

export default () => (
  <div style={form}>
    <HkColorSchemeEditor />
  </div>
);
```

```hikari rust
use hikari_components::theme::ColorSchemeEditor;
rsx! {
    div { style: "width:420px",
        ColorSchemeEditor { show_name: true }
    }
}
```

## Jetons d'accent et la surface dérivée

Les sept pastilles d'accent reposent dans une grille. En modifier une redérive les jetons de surface du mode courant : `background`, `surface`, `text`, `muted`, `border`, `focusedBorder`, `selectedBackground`, `selectedText` et `statusBarBackground`. La dérivation est déterministe et vit hors du composant, si bien que la même palette produit toujours le même jeu.

Les deux couleurs de contenu qui portent la marque — `onSolidText` (texte sur les remplissages de marque) et `onSolidIcon` (icônes et formes, comme le curseur d'un interrupteur) — sont choisissables par l'utilisateur et ne sont jamais dérivées. Elles se rendent comme le **premier groupe** de la section « Extended colors » plutôt que dans la rangée d'accents, ce qui est un placement délibéré : ce sont des couleurs de niche, rarement ajustées, qui appartiennent aux autres palettes d'extension.

Les encres par teinte (`onDanger`, `onSuccess`, `onWarning`, `onInfo`) suivent une règle maison : blanc par défaut, noir seulement quand le remplissage est assez clair pour l'exiger, décidé une fois par `solidInk` et jamais par « le côté qui gagne le ratio WCAG ». Une encre stockée survit tant qu'elle reste lisible sur son remplissage ; dès que le contraste tombe sous 4,5 elle est remplacée par l'encre de la règle maison, parce qu'un libellé illisible n'est pas un choix de conception.

`[D]` Les mathématiques de couleur diffèrent d'un côté à l'autre. Vue multiplie les canaux sans arrondir (`p.r * 0.27` reste fractionnaire jusqu'au texte cssvar) ; le miroir Rust garde des canaux `f64` pour la même raison et n'arrondit qu'à la frontière du sélecteur, dans `SchemeRgb::as_rgb8`.

```hikari tsx
import { HkColorSchemeEditor } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const form: CSSProperties = { width: "420px" };

export default () => (
  <div style={form}>
    <HkColorSchemeEditor showName={false} initialName="Dusk" />
  </div>
);
```

```hikari rust
use hikari_components::theme::ColorSchemeEditor;
rsx! {
    div { style: "width:420px",
        ColorSchemeEditor { show_name: false, theme_name: "Dusk".to_string() }
    }
}
```

## Groupes d'extension

Quand une application enregistre des groupes de jetons d'extension (`registerTokenGroup` / `registerTokenGroupConfig`), la section rend un panneau dépliant par groupe — un par section pour les groupes sous-sectionnés — avec les slots disposés sur une grille de 2 à 3 colonnes. Le contrôle suit le genre du slot : sélecteurs de couleur bornés en teinte montrant les noms de couleur localisés complets, curseurs à unité formatée pour les slots numériques, et bandes d'onglets segmentées pour les slots d'énumération. Le registre est réactif, si bien qu'un groupe enregistré après le premier rendu de l'éditeur apparaît sans remontage.

`[D]` Le miroir Rust ne rend pas les panneaux de groupe : les curseurs numériques, les bandes d'énumération et l'enveloppe de dépliant n'y ont pas encore de miroir, donc c'est l'hôte qui rend ses panneaux d'extension lui-même par le slot `children`, après la grille de marque. Les aides de calcul de couleur que Vue calcule dans le composant sont extraites comme fonctions pures côté Rust — `scheme_editor_reset` pour le réamorçage et `custom_theme_id` pour l'identifiant du brouillon — si bien qu'un hôte réutilise la dérivation exacte au lieu d'en écrire une seconde copie.

`[D]` La divulgation du sélecteur est à canal unique côté Rust : `open_picker` est un `Option<SchemeEditKey>` et les pressions sortent par `on_picker_open_change`, si bien qu'un seul panneau est ouvert à la fois. Le sélecteur de Vue possède un drapeau d'ouverture par instance, donc plusieurs peuvent rester ouverts en même temps.

```hikari tsx
import { HkColorSchemeEditor } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const form: CSSProperties = { width: "420px" };

export default () => (
  <div style={form}>
    <HkColorSchemeEditor
      initialName="Dusk"
      localeOptions={[{ code: "en", label: "English" }, { code: "zh-Hans", label: "简体中文" }]}
    />
  </div>
);
```

```hikari rust
use hikari_components::theme::{ColorSchemeEditor, SchemeMode};
rsx! {
    div { style: "width:420px",
        ColorSchemeEditor {
            mode: SchemeMode::Light,
            theme_name: "Dusk".to_string(),
            show_name: true,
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
| `initialDark` | `Object as PropType<ThemeSchemeTokens>` | `undefined` | — |
| `initialLight` | `Object as PropType<ThemeSchemeTokens>` | `undefined` | — |
| `initialGroups` | `Object as PropType<ThemeTokenGroupModes>` | `undefined` | — |
| `initialName` | `String` | `""` | — |
| `initialNameI18n` | `Object as PropType<Record<string, string>>` | `undefined` | — |
| `localeOptions` | `Array as PropType<HkLocaleOption[]>` | `() => HK_LOCALE_CATALOG.map((e) => ({ code: e.code, label: e.label }))` | — |
| `showName` | `Boolean` | `true` | — |

### Rust

**Propriétés** — `ColorSchemeEditor`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `mode` | `SchemeMode` | `SchemeMode::Dark` | Which palette the editor edits (Vue: `modeTab`, default dark) — controlled; see the header delta. |
| `dark` | `SchemeTokens` | `SchemeTokens::default()` | The live dark draft (host-held). |
| `light` | `SchemeTokens` | `SchemeTokens::default()` | The live light draft (host-held). |
| `theme_name` | `String` | `""` | The scheme name field value (Vue: `initialName` seeded `themeName`). |
| `show_name` | `bool` | `true` | Render the built-in name input (Vue: `showName`, default true). |
| `open_picker` | `Option<SchemeEditKey>` | `None` | The currently disclosed picker (single-channel disclosure; see the header delta). |
| `on_token_change` | `Option<EventHandler<SchemeTokenEdit>>` | `None` | Every picker edit (accent and on-solid alike). |
| `on_mode_change` | `Option<EventHandler<SchemeMode>>` | `None` | Mode tab press (Vue: `update:modelValue` on the segmented strip). |
| `on_name_change` | `Option<EventHandler<String>>` | `None` | Name field input (Vue: `update:modelValue` on `HInput`). |
| `on_picker_open_change` | `Option<EventHandler<Option<SchemeEditKey>>>` | `None` | Picker disclosure press (the trigger toggling a panel). |
| `children` | `Element` | `(empty)` | Host extension-group panels, rendered after the on-solid grid (Vue: one expansion panel per registered token group). |

<!-- api:end -->

## Accessibilité

- Chaque pastille est un bouton libellé : le nom accessible combine le nom localisé du jeton et sa valeur (par exemple « Primary #000000 »), et le bouton est `aria-haspopup="dialog"` avec un `aria-expanded` suivant le panneau du sélecteur. Un hôte qui rend sa propre grille de sélecteur (le slot `children` Rust) doit porter les mêmes noms.
- La bande Sombre / Clair est un `radiogroup` avec des déclencheurs `role="radio"` portant `aria-checked` et un tabindex mobile — l'échelon actif est l'étape de tabulation du groupe, les autres sont atteignables aux flèches. Le miroir Rust nomme le groupe **« Editing palette »** ; le nom énonce que cette bande modifie, pas qu'elle bascule l'application.
- Le champ de nom est un vrai couple `<label>` + `<input>`, si bien qu'il ne demande aucun `aria-label` supplémentaire. Le champ de nom localisé est de même un input libellé avec un menu de puces par langue.
- L'indication de mode sous la bande est de la prose visible, pas une infobulle, si bien que la clarification « ces onglets choisissent la palette que vous modifiez » est disponible à chaque utilisateur, pas seulement au survol.
- Les slots numériques et d'énumération dans les groupes d'extension sont libellés côté Rust par une enveloppe de champ autour du contrôle ; le `HSlider` de Vue prend le libellé du slot comme `ariaLabel`. Aucun ne se fie à la seule légende visible.
- Les panneaux du sélecteur en Vue se ferment sur une pression extérieure et sur Échap par leur propre gestion ; le miroir Rust prend `open_picker` comme prop et rapporte les pressions, donc la fermeture est à câbler par l'hôte (la même dégradation que documentent les miroirs de minimap et de notification persistante).

## Composants associés

- [ColorSchemeDialog](./color-scheme-dialog.md) — la fenêtre « Edit scheme » qui cadre ce formulaire et possède son cycle de sauvegarde.
