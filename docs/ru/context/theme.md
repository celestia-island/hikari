# Тема: контекст документа и его шрифты

Браузерная тема — один документный контекст: `initTheme` применяет активную палитру к
элементу `<html>`, `useTheme` читает и записывает это общее состояние, а
`initFontContext` пишет три стека шрифтов как inline-переменные рядом с ним. Каждая
поверхность темы, слой обоев и потребитель шрифтов читают одни и те же модульные
синглтоны; ни один не держит частную копию.

## Контекст

`initTheme()` — вызов загрузки: защёлка уровня модуля, которая регистрирует
стандартные группы токенов и умолчания декора, читает сохранённые режим и тему,
применяет переменные темы и запускает чувствительные к видимости солнечные часы.
`useTheme()` возвращает общие ref и действия: `currentTheme`, `currentMode`,
`effectiveMode` (`system` разрешается через солнечный `period`), `geo`, `period`,
`setTheme`, `setMode`, `toggleMode`, `presets`, `allThemeList`, `customThemes`,
`addCustomTheme` и `removeCustomTheme`. Состояние сохраняется под `hikari-theme` и
`hikari-theme-mode` (`THEME_MODE_STORAGE_KEY`); применённые значения попадают как
`<html data-theme>` и `<html data-mode>` плюс управляемый блок таблицы стилей с
CSS-переменными.

`initFontContext(options?)` — шрифтовая половина: `useFontContext()` возвращает три
общих ref (`sans`, `mono`, `reading`) с сеттерами и сбросом, а умолчаниями служат
экспортируемые стеки `HIKARI_FONT_SANS`, `HIKARI_FONT_MONO` и `HIKARI_FONT_READING`.
Переопределения сохраняются под `hikari-font-context` и применяются как inline
`--font-sans`, `--font-mono` и `--font-reading` на `<html>` с `data-font-context="on"`.
Роли токенов и правила CJK принадлежат [Font Stacks](../guides/fonts.md); эта страница
владеет только рантайм-формой.

Состояние обоев — третья нога семейства темы: `initWallpaper(config)` загружает
модульные ref (`useWallpaper`, `ensureWallpaperState`, `configureWallpaper`), реестр
обоев серверных тем (`registerServerThemeWallpaper`), реестр пресетов шейдеров
(`registerShaderPresets`) и реестры групп токенов и декора (`registerTokenGroup`,
`registerThemeDecor`, `registerStandardThemeDecor`). Компонентные страницы владеют
поверхностями; контекст — общее состояние, которое они читают.

## Работающий пример: чтение темы документа

Карточка читает живое состояние темы, не меняя его: `currentTheme`, `currentMode`,
`effectiveMode` и `period` берутся из общих ref, а список пресетов — тот же объект,
чьи id принимает `setTheme`. Устаревший `currentTheme` в переключателе темы обнаружился
бы здесь сразу, потому что карточка не держит локальной копии.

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

Карточка показывает собственную тему оболочки документации, а не образец: смена темы
сайта в его переключателе перерисовывает строку с новыми `currentTheme` и
`effectiveMode`. Она никогда не вызывает `setTheme` или `setMode`; эти записи
сохраняются в хранилище и меняют каждую поверхность на странице.

## Работающий пример: чтение контекста шрифтов

Шрифтовая карточка читает те же общие ref, которые засеял `initFontContext`, плюс три
встроенные константы, чтобы хост видел, сидит ли страница всё ещё на умолчаниях или
на переопределении. Смена стека принадлежит загрузчику хоста или явной поверхности
настроек; карточка не вызывает сеттеры.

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

Каждая строка рисует своё семейство из общего ref, поэтому переопределение,
применённое через поверхность настроек шрифтов, появляется в отрисованном образце без
перезагрузки.

## Сторона Rust: ThemeProvider и пропуск use_theme

Rust-зеркало — это `hikari_components::theme::{ThemeProvider, use_theme, use_layout_direction}`,
реэкспортируемое из корня крейта. `ThemeProviderProps` экспортируется только из
`hikari_components::theme`, поэтому фенс должен импортировать его, чтобы написать
литерал структуры: к свойству `palette` (по умолчанию `"hikari"`) добавляются
необязательные переопределения по токенам (`primary` через `text_secondary`),
`component_overrides` и `direction`. Провайдер рисует обёртку `div.hk-theme-provider` с
`data-theme` и `dir` вокруг своего поддерева. Другой крейт, `hikari-theme`, поставляет
`ThemeProvider { initial_palette }` — это старый самостоятельный провайдер,
документированный в [Система тем](../system/theme.md), а не показанный здесь провайдер
крейта компонентов.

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

> **Пропуск в Rust.** `use_theme()` паникует с `ThemeContext not found` в этой сборке
> крейта: `ThemeProvider` регистрирует свой контекст через
> `use_context_provider(move || ThemeContext { ... })`, а prelude псевдонимизирует
> `provide_context as use_context_provider`, что сохраняет замыкание под его
> собственным type id, а не под `ThemeContext`. `use_layout_direction()` деградирует
> до умолчания `ltr` вместо паники, потому что читает через `try_consume_context` и
> откатывается на `None`. Поэтому фенс рисует поддерево провайдера и оставляет чтение
> в стороне; для подключения чтения сначала нужно починить провайдер.

## Что сюда не принадлежит

Эта страница — Vue-контекст документа в рантайме. Туториал Rust-крейта `hikari-theme`
(старый `ThemeProvider { initial_palette }`), его таблицы CSS-переменных и его форма
`ThemeContext` живут в [Система тем](../system/theme.md), где пример с `initial_palette`
тоже старше свойства `palette` крейта компонентов; правила токенов шрифтов, CJK-хвосты
и утилитарные псевдонимы живут в [Font Stacks](../guides/fonts.md); каждая страница
компонента палитры и выбора владеет своими свойствами и слотами. Компонент не вызывает
`initTheme` (это загрузочный вызов), не пишет `data-theme` вручную и не читает
`hikari-theme` из хранилища сам — один контекст, один путь применения.

## Связанные страницы

- [Система тем](../system/theme.md) — провайдер и токены Rust-крейта `hikari-theme`.
- [Font Stacks](../guides/fonts.md) — три роли токенов шрифтов и правила CJK.
- [ThemeDecor](../components/theme-decor.md) — поверхность реестра декора.
- [ColorSchemeEditor](../components/color-scheme-editor.md) — поверхность редактирования
  темы.
- [WallpaperBackdrop](../components/wallpaper-backdrop.md) — поверхность состояния обоев.
- [ThemeToggle](../components/theme-toggle.md) — переключатель, который вызывает `setTheme`.
