# Theme: The Document Context and Its Fonts

The browser theme is one document-level context: `initTheme` applies the active
palette to the `<html>` element, `useTheme` reads and writes that shared state,
and `initFontContext` writes the three font stacks as inline variables beside it.
Every theme surface, wallpaper layer and font consumer reads the same module
singletons; none owns a private copy.

## The context

`initTheme()` is the bootstrap call: a module-level latch that registers the
standard token groups and decor defaults, reads the stored mode and theme, applies
the theme variables and starts the visibility-aware solar clock. `useTheme()`
returns the shared refs and actions: `currentTheme`, `currentMode`, `effectiveMode`
(`system` resolves through the solar `period`), `geo`, `period`, `setTheme`,
`setMode`, `toggleMode`, `presets`, `allThemeList`, `customThemes`, `addCustomTheme`
and `removeCustomTheme`. State persists under `hikari-theme` and `hikari-theme-mode`
(`THEME_MODE_STORAGE_KEY`); applied values land as `<html data-theme>` and
`<html data-mode>` plus a managed stylesheet block of CSS variables.

`initFontContext(options?)` is the font half: `useFontContext()` returns the three
shared refs (`sans`, `mono`, `reading`) with setters and a reset, and the defaults
are the exported `HIKARI_FONT_SANS`, `HIKARI_FONT_MONO` and `HIKARI_FONT_READING`
stacks. Overrides persist under `hikari-font-context` and apply as inline
`--font-sans`, `--font-mono` and `--font-reading` on `<html>` with
`data-font-context="on"`. The token roles and the CJK rules belong to
[Font Stacks](../guides/fonts.md); this page owns the runtime shape only.

Wallpaper state is the third leg of the theme family: `initWallpaper(config)`
bootstraps the module refs (`useWallpaper`, `ensureWallpaperState`,
`configureWallpaper`), the server-theme wallpaper registry
(`registerServerThemeWallpaper`), the shader preset registry (`registerShaderPresets`)
and the token-group and decor registries (`registerTokenGroup`,
`registerThemeDecor`, `registerStandardThemeDecor`). The component pages own the
surfaces; the context is the shared state they read.

## A working example: reading the document theme

The card reads the live theme state without changing it: `currentTheme`,
`currentMode`, `effectiveMode` and `period` come from the shared refs, and the
preset list is the same object `setTheme` accepts ids from. A stale `currentTheme`
in a theme picker would show up here at once, because the card keeps no local copy.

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

The card shows the docs shell's own theme, not a sample: changing the site theme
from its switch re-renders the line with the new `currentTheme` and `effectiveMode`.
It never calls `setTheme` or `setMode`; those writes persist to storage and change
every surface on the page.

## A working example: reading the font context

The font card reads the same shared refs `initFontContext` seeded, plus the three
built-in constants, so a host can see whether the page is still on the defaults or
on an override. Changing a stack belongs to a host bootstrap or an explicit
settings surface; the card does not call the setters.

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

Each line draws its own family from the shared ref, so an override applied through
the font settings surface shows up in the rendered sample without a reload.

## The Rust side: ThemeProvider and the use_theme gap

The Rust mirror is
`hikari_components::theme::{ThemeProvider, use_theme, use_layout_direction}`, re-exported
from the crate root. `ThemeProviderProps` is
exported from `hikari_components::theme` only, so a fence must import it to spell
the struct literal: the `palette` prop (default `"hikari"`) is joined by optional
per-token overrides (`primary` through `text_secondary`), `component_overrides`
and `direction`. The provider renders a `div.hk-theme-provider` wrapper carrying
`data-theme` and `dir` around its subtree. A second crate, `hikari-theme`, ships
`ThemeProvider { initial_palette }` — that is the older standalone provider
documented in [Theme System](../system/theme.md), not the component crate provider
shown here.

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

> **Rust gap.** `use_theme()` panics with `ThemeContext not found` in this crate
> build: `ThemeProvider` registers its context through
> `use_context_provider(move || ThemeContext { ... })`, and the prelude aliases
> `provide_context as use_context_provider`, which stores the closure under its
> own type id rather than under `ThemeContext`. `use_layout_direction()` degrades
> to the default `ltr` instead of panicking, because it reads through
> `try_consume_context` and falls back on `None`. The fence therefore renders the
> provider subtree and leaves the read out; wiring a read needs the provider
> fixed first.

## What does not belong

This page is the Vue runtime document context. The Rust `hikari-theme` crate
tutorial (the older `ThemeProvider { initial_palette }`), its CSS variable tables
and its `ThemeContext` shape live in [Theme System](../system/theme.md), where the
`initial_palette` example also predates the component crate `palette` prop; the
font token rules, CJK tails and utility aliases live in [Font Stacks](../guides/fonts.md);
each palette and picker component page owns its props and slots. A component does
not call `initTheme` (it is a bootstrap call), does not write `data-theme` by hand
and does not read `hikari-theme` from storage itself — one context, one apply path.

## Related pages

- [Theme System](../system/theme.md) — the Rust `hikari-theme` crate provider and tokens.
- [Font Stacks](../guides/fonts.md) — the three font token roles and CJK rules.
- [ThemeDecor](../components/theme-decor.md) — the decor registry surface.
- [ColorSchemeEditor](../components/color-scheme-editor.md) — the theme editing surface.
- [WallpaperBackdrop](../components/wallpaper-backdrop.md) — the wallpaper state surface.
- [ThemeToggle](../components/theme-toggle.md) — the switch that calls `setTheme`.
