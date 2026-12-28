# Thème : le contexte du document et ses polices

Le thème du navigateur est un seul contexte au niveau du document : `initTheme` applique la
palette active à l'élément `<html>`, `useTheme` lit et écrit cet état partagé, et
`initFontContext` écrit les trois piles de polices comme variables en ligne à côté. Chaque
surface de thème, couche de fond d'écran et consommateur de polices lit les mêmes singletons
de module ; aucun n'en possède une copie privée.

## Le contexte

`initTheme()` est l'appel de démarrage : un verrou à portée de module qui enregistre les
groupes de jetons standard et les décors par défaut, lit le mode et le thème stockés, applique
les variables du thème et démarre l'horloge solaire sensible à la visibilité. `useTheme()`
renvoie les refs et actions partagées : `currentTheme`, `currentMode`, `effectiveMode`
(`system` se résout par la `period` solaire), `geo`, `period`, `setTheme`, `setMode`,
`toggleMode`, `presets`, `allThemeList`, `customThemes`, `addCustomTheme` et
`removeCustomTheme`. L'état persiste sous `hikari-theme` et `hikari-theme-mode`
(`THEME_MODE_STORAGE_KEY`) ; les valeurs appliquées atterrissent comme `<html data-theme>` et
`<html data-mode>` plus un bloc de feuille de style géré de variables CSS.

`initFontContext(options?)` est la moitié des polices : `useFontContext()` renvoie les trois
refs partagées (`sans`, `mono`, `reading`) avec des setters et une
réinitialisation, et les valeurs par défaut sont les piles exportées `HIKARI_FONT_SANS`,
`HIKARI_FONT_MONO` et `HIKARI_FONT_READING`. Les surcharges persistent sous
`hikari-font-context` et s'appliquent comme `--font-sans`, `--font-mono` et
`--font-reading` en ligne sur `<html>` avec `data-font-context="on"`. Les rôles des jetons et
les règles CJK appartiennent à [Font Stacks](../guides/fonts.md) ; cette page ne possède que
la forme d'exécution.

L'état de fond d'écran est la troisième jambe de la famille thème : `initWallpaper(config)`
amorce les refs de module (`useWallpaper`, `ensureWallpaperState`, `configureWallpaper`), le
registre de fonds d'écran de thème serveur (`registerServerThemeWallpaper`), le registre de
préréglages de shader (`registerShaderPresets`) et les registres de groupes de jetons et de
décors (`registerTokenGroup`, `registerThemeDecor`, `registerStandardThemeDecor`). Les pages de
composants possèdent les surfaces ; le contexte est l'état partagé qu'elles lisent.

## Un exemple en marche : lire le thème du document

La carte lit l'état vivant du thème sans le changer : `currentTheme`, `currentMode`,
`effectiveMode` et `period` viennent des refs partagées, et la liste des préréglages est le
même objet dont `setTheme` accepte les ids. Un `currentTheme` périmé dans un sélecteur de
thème apparaîtrait ici immédiatement, parce que la carte ne garde aucune copie locale.

```hikari tsx
import { useTheme } from "@celestia-island/hikari";

export default {
  setup() {
    const theme = useTheme();
    return () => (
      <div style={{ display: "grid", gap: "8px" }}>
        <p>{`theme=${theme.currentTheme.value} mode=${theme.currentMode.value} effective=${theme.effectiveMode.value}`}</p>
        <p>{`solar period=${theme.period.value} at ${theme.geo.value.lat}, ${theme.geo.value.lng}`}</p>
        <p>{`presets: ${Object.keys(theme.presets).join(", ")}`}</p>
        <p>{`custom themes: ${theme.customThemes.value.length}`}</p>
      </div>
    );
  },
};
```

La carte montre le thème propre de la coquille de documentation, pas un échantillon : changer
le thème du site depuis son commutateur réaffiche la ligne avec le nouveau `currentTheme` et
le nouvel `effectiveMode`. Elle n'appelle jamais `setTheme` ni `setMode` ; ces écritures
persistent dans le stockage et changent chaque surface de la page.

## Un exemple en marche : lire le contexte de police

La carte de polices lit les mêmes refs partagées que `initFontContext` a amorcées, plus les
trois constantes intégrées, si bien qu'un hôte peut voir si la page reste sur les valeurs par
défaut ou sur une surcharge. Changer une pile appartient au démarrage d'un hôte ou à une
surface de réglages explicite ; la carte n'appelle pas les setters.

```hikari tsx
import {
  HIKARI_FONT_MONO,
  HIKARI_FONT_READING,
  HIKARI_FONT_SANS,
  useFontContext,
} from "@celestia-island/hikari";

export default {
  setup() {
    const fonts = useFontContext();
    const onDefaults = () =>
      fonts.sans.value === HIKARI_FONT_SANS &&
      fonts.mono.value === HIKARI_FONT_MONO &&
      fonts.reading.value === HIKARI_FONT_READING;
    return () => (
      <div style={{ display: "grid", gap: "8px" }}>
        <p style={{ fontFamily: fonts.sans.value }}>{`sans: ${fonts.sans.value.slice(0, 48)}…`}</p>
        <p style={{ fontFamily: fonts.mono.value }}>{`mono: ${fonts.mono.value.slice(0, 48)}…`}</p>
        <p style={{ fontFamily: fonts.reading.value }}>{`reading: ${fonts.reading.value.slice(0, 48)}…`}</p>
        <p>{`Built-in stacks: ${String(onDefaults())}`}</p>
      </div>
    );
  },
};
```

Chaque ligne dessine sa propre famille depuis la ref partagée, si bien qu'une surcharge
appliquée par la surface de réglages de polices apparaît dans l'échantillon rendu sans
rechargement.

## Le côté Rust : ThemeProvider et la lacune use_theme

Le miroir Rust est `hikari_components::theme::{ThemeProvider, use_theme, use_layout_direction}`,
réexporté depuis la racine de la crate. `ThemeProviderProps` est exporté seulement depuis
`hikari_components::theme`, donc une barrière doit l'importer pour écrire le littéral de
struct : la prop `palette` (défaut `"hikari"`) est rejointe par des surcharges facultatives
par jeton (`primary` à `text_secondary`), `component_overrides` et `direction`. Le provider
rend une enveloppe `div.hk-theme-provider` portant `data-theme` et `dir` autour de son
sous-arbre. Une seconde crate, `hikari-theme`, livre `ThemeProvider { initial_palette }` —
c'est le provider autonome plus ancien documenté dans [Système de Thèmes](../system/theme.md),
pas le provider de la crate de composants montré ici.

```hikari rust
use hikari_components::theme::{ThemeProvider, ThemeProviderProps};

rsx! {
    ThemeProvider { palette: "tairitsu".to_string(),
        div { style: "display:grid;gap:8px;padding:12px",
            span { "ThemeProvider subtree" }
            span { "data-theme=tairitsu, dir=ltr" }
        }
    }
}
```

> **Lacune Rust.** `use_theme()` panique avec `ThemeContext not found` dans cette
> construction de crate : `ThemeProvider` enregistre son contexte via
> `use_context_provider(move || ThemeContext { ... })`, et le prelude alias
> `provide_context as use_context_provider`, ce qui stocke la fermeture sous son propre
> id de type plutôt que sous `ThemeContext`. `use_layout_direction()` se dégrade vers le
> `ltr` par défaut au lieu de paniquer, parce qu'il lit via `try_consume_context` et
> retombe sur `None`. La barrière rend donc le sous-arbre du provider et laisse la
> lecture de côté ; câbler une lecture réclame que le provider soit corrigé d'abord.

## Ce qui n'a pas sa place ici

Cette page est le contexte documentaire du runtime Vue. Le tutoriel de la crate Rust
`hikari-theme` (le plus ancien `ThemeProvider { initial_palette }`), ses tableaux de
variables CSS et sa forme `ThemeContext` vivent dans [Système de Thèmes](../system/theme.md),
où l'exemple `initial_palette` précède aussi la prop `palette` de la crate de composants ; les
règles des jetons de police, les queues CJK et les alias utilitaires vivent dans
[Font Stacks](../guides/fonts.md) ; chaque page de composant de palette et de sélecteur
possède ses props et ses slots. Un composant n'appelle pas `initTheme` (c'est un appel de
démarrage), n'écrit pas `data-theme` à la main et ne lit pas `hikari-theme` depuis le stockage
lui-même — un contexte, un chemin d'application.

## Pages associées

- [Système de Thèmes](../system/theme.md) — le provider de la crate Rust `hikari-theme` et
  ses jetons.
- [Font Stacks](../guides/fonts.md) — les trois rôles de jetons de police et les règles CJK.
- [ThemeDecor](../components/theme-decor.md) — la surface du registre de décors.
- [ColorSchemeEditor](../components/color-scheme-editor.md) — la surface d'édition du thème.
- [WallpaperBackdrop](../components/wallpaper-backdrop.md) — la surface de l'état de fond
  d'écran.
- [ThemeToggle](../components/theme-toggle.md) — le commutateur qui appelle `setTheme`.
