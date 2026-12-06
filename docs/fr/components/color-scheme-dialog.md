---
title: Dialogue de jeu de couleurs
icon: swatch-book
component:
  layer: layer3
  group: window-desktop
  order: 652
  parent: theme-toggle
  vue: HColorSchemeDialog
  rust: ColorSchemeDialog
---

# ColorSchemeDialog Dialogue de jeu de couleurs

`HColorSchemeDialog` est le dialogue modal « Edit scheme » : une enveloppe fine qui ne possède que l'habillage de fenêtre — le titre, le pied Refuser / Enregistrer et le cycle ouverture → réamorçage → enregistrement — autour de [ColorSchemeEditor](./color-scheme-editor.md), qui est le formulaire de jetons lui-même. Il appartient au composite theme-toggle parce que le panneau l'ouvre depuis son entrée de personnalisation.

Confirmer émet `confirm` avec un `HCustomTheme` (structurellement un `CustomThemePreset`) ; l'appelant le persiste avec `useTheme().addCustomTheme()` et l'applique avec `setTheme()`. Le dialogue n'applique jamais de thème lui-même.

### Quand l'utiliser

- L'entrée de personnalisation de [ThemePanelContent](./theme-panel-content.md) est le chemin d'entrée normal ; ne montez ceci directement que quand l'hôte a sa propre affordance « nouveau jeu ».
- Un hôte qui veut le formulaire dans son propre tiroir ou onglet saute cette enveloppe et monte [ColorSchemeEditor](./color-scheme-editor.md).
- Le cadre derrière la fenêtre est le dialogue modal partagé de la bibliothèque — [Modal](./modal.md) — donc le piège de focus, la gestion d'Échap et la pile de fenêtres sont son contrat, pas celui de cette page.

## Importation

```tsx
import { HColorSchemeDialog, type HCustomTheme } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;                        // (nothing from the crate root)
use hikari_components::prelude::*;               // ColorSchemeDialogProps, rsx!, VNode
use hikari_components::theme::ColorSchemeDialog; // the component lives under `theme`
```

Le composant Rust est `ColorSchemeDialog(ColorSchemeDialogProps { … })`, déclaré dans `hikari_components::theme`. La racine de la crate ne réexporte que les noms du fournisseur de thème et le prelude que les types de props, donc le `use` au niveau du bloc est encore la graphie qui compile dans `rsx!` : la balise nue donne `error[E0425]: cannot find function, tuple struct or tuple variant`, et `theme::ColorSchemeDialog { … }` comme `hikari_components::theme::ColorSchemeDialog { … }` donnent `error: unexpected token`, parce qu'une balise de composant doit être un identifiant nu. `ColorSchemeDialogProps` est dans le prelude, et le type de charge utile `CustomTheme` est réexporté par le dialogue exactement comme Vue réexporte `HCustomTheme`.

## Le cycle de vie : ouverture, réamorçage, enregistrement

L'ouverture est contrôlée par `modelValue` (obligatoire côté Vue). Chaque fois qu'il passe de fermé à ouvert, Vue appelle le `reset()` de l'éditeur, si bien que le formulaire reflète le mode effectif courant et les préremplissages courants — `initialDark`, `initialLight` et `initialGroups`, chacun valant par défaut le jeu du préréglage par défaut et les défauts de groupe du registre. La fermeture ne réinitialise **pas** ; la prochaine ouverture si.

Enregistrer demande son brouillon à l'éditeur (`getDraft()`), l'émet comme `confirm` puis se ferme lui-même (`update:modelValue(false)`), dans cet ordre. Si la ref de l'éditeur n'est pas là, `handleConfirm` revient sans émettre et sans fermer — un vrai cas limite seulement si l'éditeur a échoué à se monter.

`[D]` Le miroir Rust est contrôlé de bout en bout : il n'y a aucun brouillon interne à lire, donc la charge utile d'Enregistrer est le **prop** `draft` — la capture que l'hôte a assemblée depuis le flux de changement de l'éditeur — et chaque intention de l'éditeur (`on_token_change`, `on_mode_change`, `on_name_change`, `on_picker_open_change`) est transmise telle quelle. L'observateur de réamorçage à l'ouverture est celui de l'hôte ; la moitié pure est `color_scheme_editor::scheme_editor_reset`, et l'aide d'orthographe d'id est `color_scheme_editor::custom_theme_id`.

```hikari tsx
import { HColorSchemeDialog } from "@celestia-island/hikari";

export default () => (
  <HColorSchemeDialog modelValue onUpdate:modelValue={() => {}} onConfirm={() => {}} />
);
```

```hikari rust
use hikari_components::theme::ColorSchemeDialog;
rsx! {
    div { style: "width:420px",
        ColorSchemeDialog { open: true, theme_name: "Dusk".to_string() }
    }
}
```

## Le cadre, le titre et le pied

La fenêtre utilise le cadre de dialogue modal partagé avec le titre « Edit scheme » et une largeur de `36rem` ; sur téléphone, ce cadre s'amarre en feuille basse comme tout autre dialogue modal. Le pied est exactement deux actions — **Refuser** (secondaire) et **Enregistrer** (primaire), dans cet ordre. En Vue, les deux sont construites en ligne depuis les clés i18n `hikari::protocol.decline` et `hikari::theme.save` ; dans le miroir Rust, le couple vient de la fonction pure `color_scheme_dialog_footer_spec`, pour que les tests puissent épingler l'ordre et les variantes sans entrer dans l'arbre rendu.

`[D]` Deux changements de nom suivent le même schéma : le prop de Vue est `modelValue` là où Rust prend `open` ; et la fermeture est un seul canal côté Rust — `on_open_change(bool)` — où Refuser, Enregistrer, le ✕, une pression sur la surcouche et Échap se rejoignent tous, tandis que Vue émet `update:modelValue` depuis tous et un `confirm` séparé.

Le cadre Rust rend sur place plutôt que de téléporter, si bien qu'un hôte qui le monte dans un conteneur rogné rognera la fenêtre ; Vue téléporte dans le corps. C'est le même écart que documente [Modal](./modal.md).

```hikari tsx
import { HColorSchemeDialog } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "420px" };

export default () => (
  <div style={frame}>
    <HColorSchemeDialog
      modelValue
      onUpdate:modelValue={() => {}}
      onConfirm={() => {}}
    />
  </div>
);
```

```hikari rust
use hikari_components::theme::ColorSchemeDialog;
rsx! {
    div { style: "width:420px",
        ColorSchemeDialog {
            open: true,
            show_name: false,
            theme_name: "Dusk".to_string(),
        }
    }
}
```

## Préremplissages et ce que porte le brouillon

Les préremplissages sont des tables de jetons ordinaires (`ThemeSchemeTokens` en Vue, `SchemeTokens` en Rust) plus les tables de groupes d'extension. Deux genres de slot sont délibérément facultatifs et traités comme tels des deux côtés : les couleurs de contenu sur fond plein (`onSolidText`, `onSolidIcon`) et les encres par teinte (`onDanger`, `onSuccess`, `onWarning`, `onInfo`). Un préremplissage qui les omet retombe sur du blanc (contenu) ou sur le jugement du remplissage lui-même (encres) plutôt que de laisser une valeur périmée dans l'éditeur.

Le brouillon qu'un Enregistrer produit porte `id`, `name`, une table `nameI18n` facultative par locale, les tables de jetons sombre et clair, et — seulement quand des groupes d'extension sont enregistrés — une table `groups` avec les slots de chaque groupe. L'éditeur de Vue frappe l'id comme `custom-theme-${Date.now()}` ; un hôte qui a besoin d'un id stable devrait l'écraser après confirmation.

`[D]` Ces props `initial*` n'ont pas de pendant Rust : le miroir prend les `dark`, `light` et `theme_name` **vivants** à la place, plus `show_name` et le sélecteur divulgué. Un hôte qui veut le « canevas vierge à chaque ouverture » de Vue passe de frais props quand il bascule `open`.

```hikari tsx
import { HColorSchemeDialog } from "@celestia-island/hikari";

export default () => (
  <HColorSchemeDialog
    modelValue
    onUpdate:modelValue={() => {}}
    onConfirm={(theme) => { void theme.id; }}
  />
);
```

<!-- api:start -->
## API

### Vue

**Propriétés**

| Nom | Type | Défaut | Obligatoire |
| --- | --- | --- | --- |
| `modelValue` | `Boolean` | — | ✓ |
| `initialDark` | `Object as PropType<ThemeSchemeTokens>` | `undefined` | — |
| `initialLight` | `Object as PropType<ThemeSchemeTokens>` | `undefined` | — |
| `initialGroups` | `Object as PropType<ThemeTokenGroupModes>` | `undefined` | — |

**Événements**

| Événement | Argument |
| --- | --- |
| `update:modelValue` | `boolean` |
| `confirm` | `HCustomTheme` |

### Rust

**Propriétés** — `ColorSchemeDialog`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `open` | `bool` | `false` | Controlled open state (Vue: `modelValue`, required there). |
| `mode` | `SchemeMode` | `SchemeMode::Dark` | Which palette the nested editor edits. |
| `dark` | `SchemeTokens` | `SchemeTokens::default()` | The live dark draft. |
| `light` | `SchemeTokens` | `SchemeTokens::default()` | The live light draft. |
| `theme_name` | `String` | `""` | The scheme name field value. |
| `show_name` | `bool` | `true` | Render the editor's built-in name input (Vue: `showName`). |
| `open_picker` | `Option<SchemeEditKey>` | `None` | The editor's currently disclosed picker. |
| `draft` | `CustomTheme` | `CustomTheme::default()` | The Save payload — the host-assembled draft snapshot (Vue: `getDraft()`; see the header delta). |
| `children` | `Element` | `(empty)` | Host extension-group panels for the nested editor. |
| `on_confirm` | `Option<EventHandler<CustomTheme>>` | `None` | Fired with the draft on Save, then the dialog asks to close (Vue: `confirm` + `update:modelValue(false)`). |
| `on_open_change` | `Option<EventHandler<bool>>` | `None` | Fired with the desired open state (Vue: `update:modelValue`) — Decline, Save, ✕, overlay click and Esc all funnel here as `false` through the modal's own close channel. |
| `on_token_change` | `Option<EventHandler<SchemeTokenEdit>>` | `None` | Every picker edit, forwarded to the editor (host-held draft). |
| `on_mode_change` | `Option<EventHandler<SchemeMode>>` | `None` | Mode tab press, forwarded. |
| `on_name_change` | `Option<EventHandler<String>>` | `None` | Name field input, forwarded. |
| `on_picker_open_change` | `Option<EventHandler<Option<SchemeEditKey>>>` | `None` | Picker disclosure press, forwarded. |

<!-- api:end -->

## Accessibilité

- Le dialogue modal est un `role="dialog"` avec `aria-modal="true"` et le nom **« Edit scheme »**, pris du titre — si bien qu'un utilisateur de lecteur d'écran sait dans quelle surface il a atterri sans lire le formulaire.
- Le piège de focus, la touche Échap et le retour du focus à la fermeture sont le contrat du cadre de dialogue modal partagé (voir [Modal](./modal.md)) ; le cadre Rust livre les attributs et `tabindex="-1"` mais **aucun piège et aucune gestion du focus**, donc un hôte purement Rust place le focus et le restaure lui-même.
- Les deux actions du pied sont de vrais boutons avec du texte visible (« Decline », « Save »), donc aucune ne dépend d'un nom d'icône ; Enregistrer est la variante primaire, ce qui est aussi l'indice visuel de l'ordre.
- Le corps est une région défilante dans le cadre ; un long formulaire de groupes d'extension défile encore dans la fenêtre au lieu de déborder de la fenêtre. Le miroir Rust partage le cadre, donc il en va de même, mais les contrôles de divulgation dans l'éditeur sont ceux de l'hôte de ce côté.
- Les widgets de couleur dedans sont des sélecteurs libellés — chaque pastille porte un `aria-label` combinant le nom du jeton et sa valeur (par exemple « Primary #000000 »), et la bande de mode est un `radiogroup` nommé (« Editing palette »). Voir [ColorSchemeEditor](./color-scheme-editor.md) pour les faits par contrôle.

## Composants associés

- [ColorSchemeEditor](./color-scheme-editor.md) — le formulaire de jetons que ce dialogue encadre, et le composant à monter quand l'hôte possède la fenêtre.
