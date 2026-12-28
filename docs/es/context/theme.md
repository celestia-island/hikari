# Tema: el contexto del documento y sus fuentes

El tema del navegador es un solo contexto a nivel de documento: `initTheme` aplica la paleta
activa al elemento `<html>`, `useTheme` lee y escribe ese estado compartido, e `initFontContext`
escribe las tres pilas de fuentes como variables en línea al lado. Cada superficie de tema, capa
de fondo de pantalla y consumidor de fuentes lee los mismos singletons de módulo; ninguno posee
una copia privada.

## El contexto

`initTheme()` es la llamada de arranque: un pestillo a nivel de módulo que registra los grupos de
tokens estándar y la decoración predeterminada, lee el modo y el tema guardados, aplica las
variables del tema y arranca el reloj solar consciente de la visibilidad. `useTheme()` devuelve
los refs y acciones compartidos: `currentTheme`, `currentMode`, `effectiveMode` (`system` se
resuelve a través del `period` solar), `geo`, `period`, `setTheme`, `setMode`, `toggleMode`,
`presets`, `allThemeList`, `customThemes`, `addCustomTheme` y `removeCustomTheme`. El estado
persiste bajo `hikari-theme` y `hikari-theme-mode` (`THEME_MODE_STORAGE_KEY`); los valores
aplicados aterrizan como `<html data-theme>` y `<html data-mode>` más un bloque gestionado de hoja
de estilo con variables CSS.

`initFontContext(options?)` es la mitad de fuentes: `useFontContext()` devuelve los tres refs
compartidos (`sans`, `mono`, `reading`) con setters y un reinicio, y los valores predeterminados
son las pilas exportadas `HIKARI_FONT_SANS`, `HIKARI_FONT_MONO` y `HIKARI_FONT_READING`. Las
sobrescrituras persisten bajo `hikari-font-context` y se aplican como `--font-sans`,
`--font-mono` y `--font-reading` en línea sobre `<html>` con `data-font-context="on"`. Los roles
de tokens y las reglas CJK pertenecen a [Font Stacks](../guides/fonts.md); esta página solo posee
la forma del runtime.

El estado del fondo de pantalla es la tercera pata de la familia de tema:
`initWallpaper(config)` arranca los refs de módulo (`useWallpaper`, `ensureWallpaperState`,
`configureWallpaper`), el registro de fondos de pantalla de tema de servidor
(`registerServerThemeWallpaper`), el registro de presets de shader (`registerShaderPresets`) y los
registros de grupos de tokens y decoración (`registerTokenGroup`, `registerThemeDecor`,
`registerStandardThemeDecor`). Las páginas de componentes poseen las superficies; el contexto es el
estado compartido que leen.

## Un ejemplo en marcha: leer el tema del documento

La tarjeta lee el estado vivo del tema sin cambiarlo: `currentTheme`, `currentMode`,
`effectiveMode` y `period` vienen de los refs compartidos, y la lista de presets es el mismo
objeto del que `setTheme` acepta ids. Un `currentTheme` obsoleto en un selector de tema
aparecería aquí de inmediato, porque la tarjeta no guarda ninguna copia local.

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

La tarjeta muestra el tema propio del shell de documentación, no una muestra: cambiar el tema del
sitio desde su conmutador vuelve a renderizar la línea con el nuevo `currentTheme` y el nuevo
`effectiveMode`. Nunca llama a `setTheme` ni a `setMode`; esas escrituras persisten en el
almacenamiento y cambian cada superficie de la página.

## Un ejemplo en marcha: leer el contexto de fuentes

La tarjeta de fuentes lee los mismos refs compartidos que sembró `initFontContext`, más las tres
constantes integradas, así que un host puede ver si la página sigue en los valores predeterminados
o en una sobrescritura. Cambiar una pila pertenece a un arranque de host o a una superficie de
ajustes explícita; la tarjeta no llama a los setters.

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

Cada línea dibuja su propia familia desde el ref compartido, así que una sobreescritura aplicada
por la superficie de ajustes de fuentes aparece en la muestra renderizada sin recargar.

## El lado de Rust: ThemeProvider y el hueco de use_theme

El espejo de Rust es `hikari_components::theme::{ThemeProvider, use_theme, use_layout_direction}`,
reexportado desde la raíz del crate. `ThemeProviderProps` se exporta solo desde
`hikari_components::theme`, así que un fence debe importarlo para escribir el literal de struct: a
la prop `palette` (predeterminada `"hikari"`) la acompañan sobrescrituras opcionales por token
(`primary` a `text_secondary`), `component_overrides` y `direction`. El proveedor renderiza una
envoltura `div.hk-theme-provider` que lleva `data-theme` y `dir` alrededor de su subárbol. Un segundo
crate, `hikari-theme`, envía `ThemeProvider { initial_palette }` — ese es el proveedor independiente
más antiguo documentado en [Sistema de Temas](../system/theme.md), no el proveedor del crate de
componentes que se muestra aquí.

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

> **Hueco de Rust.** `use_theme()` entra en pánico con `ThemeContext not found` en esta
> compilación del crate: `ThemeProvider` registra su contexto a través de
> `use_context_provider(move || ThemeContext { ... })`, y el preludio aliasa
> `provide_context as use_context_provider`, lo que guarda el cierre bajo su propio id de
> tipo en lugar de bajo `ThemeContext`. `use_layout_direction()` se degrada al `ltr`
> predeterminado en lugar de entrar en pánico, porque lee a través de `try_consume_context`
> y recae en `None`. Por eso el fence renderiza el subárbol del proveedor y deja fuera la
> lectura; cablear una lectura requiere arreglar el proveedor primero.

## Qué no pertenece aquí

Esta página es el contexto documental del runtime de Vue. El tutorial del crate de Rust
`hikari-theme` (el `ThemeProvider { initial_palette }` más antiguo), sus tablas de variables CSS
y su forma `ThemeContext` viven en [Sistema de Temas](../system/theme.md), donde el ejemplo de
`initial_palette` también precede a la prop `palette` del crate de componentes; las reglas de
tokens de fuente, las colas CJK y los alias de utilidad viven en [Font Stacks](../guides/fonts.md);
cada página de componente de paleta y selector posee sus props y slots. Un componente no llama a
`initTheme` (es una llamada de arranque), no escribe `data-theme` a mano y no lee `hikari-theme`
del almacenamiento por sí mismo — un contexto, un camino de aplicación.

## Páginas relacionadas

- [Sistema de Temas](../system/theme.md) — el proveedor del crate de Rust `hikari-theme` y sus
  tokens.
- [Font Stacks](../guides/fonts.md) — los tres roles de tokens de fuente y las reglas CJK.
- [ThemeDecor](../components/theme-decor.md) — la superficie del registro de decoración.
- [ColorSchemeEditor](../components/color-scheme-editor.md) — la superficie de edición de tema.
- [WallpaperBackdrop](../components/wallpaper-backdrop.md) — la superficie del estado de fondo de
  pantalla.
- [ThemeToggle](../components/theme-toggle.md) — el conmutador que llama a `setTheme`.
