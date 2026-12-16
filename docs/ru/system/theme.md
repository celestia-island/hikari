# Система тем

Система управления темами, предоставляющая контекст темы, CSS-переменные и функциональность переключения тем.

## Содержание

- [Обзор](#обзор)
- [ThemeProvider](#themeprovider)
- [ThemeContext](#themecontext)
- [Сгенерированные ресурсы](#сгенерированные-ресурсы)
- [Система CSS-переменных](#система-css-переменных)
- [Переключение тем](#переключение-тем)
- [Настройка стилей](#настройка-стилей)
- [Справочник API](#справочник-api)

## Обзор

`hikari-theme` предоставляет полное решение для управления темами:

- **ThemeProvider** - Компонент-провайдер контекста темы
- **ThemeContext** - Конфигурация темы и определения цветов
- **Generated** - Автоматически сгенерированные CSS-переменные и ресурсы
- **CSS Variables** - Динамическая система переменных темы
- **Theme Switching** - Поддержка переключения тем во время выполнения

Все компоненты темы обладают следующими характеристиками:

- **Типобезопасность** - Проверка идентификаторов тем во время компиляции
- **Адаптивность** - Автоматическая адаптация к различным темам
- **Расширяемость** - Поддержка пользовательских тем

## ThemeProvider

Предоставляет контекст темы для всего приложения.

### Базовое использование

```rust
use hikari_theme::ThemeProvider;

rsx! {
    ThemeProvider { initial_palette: "hikari".to_string() }
        // Содержимое приложения
        App {}
    }
}
```

### Переключение темы

```rust
#[component]
fn App() -> Element {
    let mut theme = use_signal(|| "hikari".to_string());

    rsx! {
        ThemeProvider { initial_palette: theme() }
            div {
                button {
                    onclick: move |_| {
                        theme.set(if theme() == "hikari" {
                            "tairitsu".to_string()
                        } else {
                            "hikari".to_string()
                        });
                    },
                    "Переключить тему"
                }
                // Содержимое приложения
            }
        }
    }
}
```

### Свойства

| Свойство | Тип | По умолчанию | Описание |
|----------|-----|--------------|----------|
| `initial_palette` | `String` | `"hikari"` | Идентификатор темы |
| `language` | `String` | `"en-US"` | Код языка (`data-language`) |
| `direction` | `String` | `"ltr"` | Направление макета, `"ltr"` или `"rtl"` |
| `children` | `Vec<VNode>` | - | Дочерние элементы |

### Поддерживаемые темы

- **hikari** - Светлая тема
- **tairitsu** - Тёмная тема

## ThemeContext

Структура данных, содержащая конфигурацию темы и определения цветов.

### Определение структуры

```rust
pub struct ThemeContext {
    pub palette: String,
    pub colors: Palette,
    pub direction: LayoutDirection,
    pub set_theme: Callback<String>,
}
```

### Описание полей

- **palette** - Строковый идентификатор темы
- **colors** - Конфигурация палитры темы (из `hikari-palette`)
- **direction** - Направление макета (`LayoutDirection::Ltr` или `Rtl`)
- **set_theme** - Колбэк переключения на другую тему

### Значения по умолчанию

```rust
impl Default for ThemeContext {
    fn default() -> Self {
        ThemeContext {
            palette: "hikari".to_string(),
            colors: themes::Hikari::palette(),
            direction: LayoutDirection::Ltr,
            set_theme: Callback::new(|_| {}),
        }
    }
}
```

## Сгенерированные ресурсы

Автоматически сгенерированные статические ресурсы и CSS-переменные.

### Tailwind CSS

```rust
use hikari_theme::assets::tailwind;

// Доступ к сгенерированным классам Tailwind CSS
let tailwind_css = tailwind::TAILWIND_CSS;
```

### Сгенерированное содержимое

Модуль `assets/mod.rs` содержит:

- `tailwind` - `TAILWIND_CSS`: директивы Tailwind `base` / `components` / `utilities` в виде строковой константы
- `components` - не входит в этот модуль: enum-ы классов компонентов находятся в `hikari_palette::classes::components`

### Расположение файлов

```mermaid
graph LR
  root["assets/"] --> mod["mod.rs"]
  root --> tw["tailwind.rs"]
```

## Система CSS-переменных

Система тем использует CSS-переменные для динамического переключения тем.

### Корневые переменные

Определяются в `:root` или `[data-theme]`:

```css
[data-theme="hikari"] {
    --hi-color-primary: #EEA2A4;
    --hi-color-secondary: #519A73;
    --hi-color-accent: #FFC773;
    --hi-color-background: #D6ECF0;
    --hi-color-surface: #E0F0E9;
    --hi-color-border: #E0F0E9;
    --hi-color-text-primary: #262626;
    --hi-color-text-secondary: #666666;
}

[data-theme="tairitsu"] {
    --hi-color-primary: #144A74;
    --hi-color-secondary: #FFC773;
    --hi-color-accent: #FFC773;
    --hi-color-background: #50616D;
    --hi-color-surface: #4A4266;
    --hi-color-border: #4A4266;
    --hi-color-text-primary: #F2F2F2;
    --hi-color-text-secondary: #D9D9D9;
}
```

### Использование CSS-переменных

Используйте в стилях компонентов:

```rust
rsx! {
    div {
        style: "color: var(--hi-color-primary); background: var(--hi-color-surface);",
        "Использование переменных темы"
    }
}
```

Или в SCSS:

```scss
.my-component {
    color: var(--hi-color-primary);
    background-color: var(--hi-color-surface);
    border: 1px solid var(--hi-color-border);
}
```

### Полный список переменных

#### Цветовые переменные

```css
--hi-color-primary          /* Основной цвет */
--hi-color-secondary        /* Вторичный цвет */
--hi-color-accent           /* Акцентный цвет */
--hi-color-success          /* Цвет успеха */
--hi-color-warning          /* Цвет предупреждения */
--hi-color-danger           /* Цвет опасности */
--hi-color-info             /* Цвет информации */
--hi-color-background       /* Цвет фона */
--hi-color-surface          /* Цвет поверхности */
--hi-color-border           /* Цвет границы */
--hi-color-text-primary     /* Основной цвет текста */
--hi-color-text-secondary   /* Вторичный цвет текста */
```

#### Типографические переменные

```css
--font-sans                 /* Стек основного шрифта (стиль Apple + CJK-хвост) */
--font-mono                 /* Моноширинный стек (версии / числа) */
--font-reading              /* Стек шрифта для чтения */
--text-2xs                  /* 10px */
--text-xs                   /* 12px */
--text-sm                   /* 13px */
--text-base                 /* 14px */
--text-md                   /* 16px */
--text-lg                   /* 18px */
--text-xl                   /* 20px */
--text-2xl                  /* 24px */
```

#### Переменные отступов

```css
--hi-spacing-xs            /* 4px */
--hi-spacing-sm            /* 8px */
--hi-spacing-md            /* 16px */
--hi-spacing-lg            /* 24px */
--hi-spacing-xl            /* 32px */
--hi-spacing-2xl           /* 48px */
```

#### Переменные скругления

```css
--hi-radius-sm             /* 4px */
--hi-radius-md             /* 8px */
--hi-radius-lg             /* 12px */
--hi-radius-xl             /* 16px */
--hi-radius-full           /* 9999px */
```

**Доктрина мелких скруглений:** SCSS-константы `$hikari-radius-fine-*` (4/6/8px) стилизуют только микро-декор — деления, контейнеры встроенных глифов и подобные украшения. По доктрине они **не** следуют рантайм-ступеням радиусов: ремаппинг `data-radius` управляет структурными поверхностями (карточки, модальные окна, контролы, включая чипы), а мелкие скругления остаются постоянными во всех режимах. Существующие структурные использования fine-констант переклассифицированы на ступени в волне миграционного долга 2026-11; управляемое зеркалом лицо HkTerminal — единственный оставшийся санкционированный потребитель.

#### Переменные теней

```css
--hi-shadow-sm             /* Маленькая тень */
--hi-shadow-md             /* Средняя тень */
--hi-shadow-lg             /* Большая тень */
--hi-shadow-xl             /* Очень большая тень */
```

#### Переменные переходов

```css
--hi-duration-instant       /* 0ms */
--hi-duration-fast          /* 150ms */
--hi-duration-normal        /* 300ms */
--hi-duration-slow          /* 500ms */
--hi-ease-default           /* cubic-bezier(0.4, 0, 0.2, 1) */
--hi-ease-in-out            /* cubic-bezier(0.4, 0, 0.2, 1) */
```

## Переключение тем

### Переключение во время выполнения

```rust
#[component]
fn ThemeSwitcher() -> Element {
    let mut theme = use_signal(|| "hikari".to_string());

    rsx! {
        ThemeProvider { initial_palette: theme() }
            div {
                button {
                    onclick: move |_| theme.set("hikari".to_string()),
                    class: if theme() == "hikari" { "active" } else { "" },
                    "Светлая"
                }
                button {
                    onclick: move |_| theme.set("tairitsu".to_string()),
                    class: if theme() == "tairitsu" { "active" } else { "" },
                    "Тёмная"
                }
            }
        }
    }
}
```

### Сохранение темы

```rust
use gloo::storage::LocalStorage;

#[component]
fn PersistentTheme() -> Element {
    // Загрузка темы из LocalStorage
    let mut theme = use_signal(|| {
        LocalStorage::get("theme")
            .unwrap_or_else(|_| Ok("hikari".to_string()))
            .unwrap_or("hikari".to_string())
    });

    // Сохранение темы в LocalStorage при изменении
    use_effect(move || {
        let theme = theme();
        async move {
            if let Err(e) = LocalStorage::set("theme", &theme) {
                eprintln!("Не удалось сохранить тему: {}", e);
            }
        }
    });

    rsx! {
        ThemeProvider { initial_palette: theme() }
            // Содержимое приложения
        }
    }
}
```

### Определение системной темы

```rust
use web_sys::window;

#[component]
fn SystemTheme() -> Element {
    let mut theme = use_signal(|| "hikari".to_string());

    // Определение предпочтений системной темы
    use_effect(|| {
        let win = window()?;
        let media_query = win.match_media("(prefers-color-scheme: dark)")?;

        let listener = Closure::wrap(Box::new(move |e: Event| {
            let matches = e
                .dyn_ref::<MediaQueryListEvent>()
                .unwrap()
                .matches();
            theme.set(if matches {
                "tairitsu".to_string()
            } else {
                "hikari".to_string()
            });
        }) as Box<dyn Fn(_)>);

        media_query
            .add_listener_with_opt_callback(Some(listener.as_ref().unchecked_ref()))
            .unwrap();
        listener.forget();

        async move {}
    });

    rsx! {
        ThemeProvider { initial_palette: theme() }
            // Содержимое приложения
        }
    }
}
```

## Настройка стилей

### Переопределение переменных темы

```css
/* Переопределение переменных темы в глобальных стилях */
[data-theme="hikari"] {
    --hi-color-primary: #0066CC;
    --hi-color-secondary: #FF6600;
}
```

### Тема на уровне компонента

```rust
rsx! {
    // Использование другой темы для конкретного компонента
    div {
        "data-theme": "tairitsu",
        style: "background: var(--hi-color-surface);",
        "Этот компонент использует тёмную тему"
    }
}
```

### Пользовательские переменные темы

```css
[data-theme="custom"] {
    --hi-color-primary: #FF0066;
    --hi-color-secondary: #00FF99;
    --hi-color-accent: #FFFF00;
    /* ... другие переменные */
}
```

## Лучшие практики

### 1. Размещение ThemeProvider

```rust
// Хорошо: Размещайте ThemeProvider в корне приложения
#[component]
fn App() -> Element {
    rsx! {
        ThemeProvider { initial_palette: "hikari".to_string() }
            Router {}
        }
    }
}

// Избегайте: Вложенность нескольких ThemeProvider
#[component]
fn BadExample() -> Element {
    rsx! {
        ThemeProvider { initial_palette: "hikari".to_string() }
            ThemeProvider { initial_palette: "tairitsu".to_string() }
                // Внутренняя тема переопределит внешнюю
            }
        }
    }
}
```

### 2. Анимация переключения темы

```css
/* Добавьте плавный переход при переключении темы */
* {
    transition: background-color 0.3s ease,
                color 0.3s ease,
                border-color 0.3s ease;
}
```

### 3. Условное оформление

```rust
rsx! {
    div {
        class: if theme() == "hikari" {
            "light-theme"
        } else {
            "dark-theme"
        },
        "Применение разных стилей в зависимости от темы"
    }
}
```

### 4. Резервное значение CSS-переменных

```css
/* Предоставьте резервное значение для браузеров, не поддерживающих CSS-переменные */
.my-component {
    background-color: #EEA2A4; /* Резервное значение */
    background-color: var(--hi-color-primary, #EEA2A4);
}
```

## Справочник API

### ThemeProvider

```rust
pub struct ThemeProviderProps {
    pub initial_palette: String,   // default "hikari"
    pub language: String,          // default "en-US"
    pub direction: String,         // default "ltr"
    pub children: Vec<VNode>,
}

pub fn ThemeProvider(props: ThemeProviderProps) -> VNode;
```

### ThemeContext

```rust
pub struct ThemeContext {
    pub palette: String,
    pub colors: Palette,
    pub direction: LayoutDirection,
    pub set_theme: Callback<String>,
}

impl Default for ThemeContext {
    fn default() -> Self { ... }
}
```

## Интеграция с другими системами

### Интеграция с Palette

```rust
use hikari_palette::{Color, themes};

let hikari_palette = themes::Hikari::palette();
println!("Primary: {}", hikari_palette.primary.hex());
```

### Интеграция с Animation

```rust
use hikari_animation::AnimationBuilder;
use hikari_theme::ThemeProvider;

// Переменные темы могут использоваться в анимациях
AnimationBuilder::new(&elements)
    .add_style("button", "background-color", "var(--hi-color-primary)")
    .apply_with_transition("300ms", "ease-in-out");
```

### Интеграция с Components

Все компоненты автоматически наследуют тему, предоставленную ThemeProvider:

```rust
rsx! {
    ThemeProvider { initial_palette: "hikari".to_string() }
        // Все компоненты автоматически используют тему hikari
        Button { label: "Кнопка" }
        Card { "Карточка" }
        Input { placeholder: "Ввод" }
    }
}
```

## Философия дизайна

### Стиль

- **Светлая тема (hikari)**:
  - Основной: Пионово-розовый (#EEA2A4)
  - Фон: Белый
  - Текст: Тёмный

- **Тёмная тема (tairitsu)**:
  - Основной: Утиный синий (#144A74)
  - Фон: Тёмный
  - Текст: Светлый

### Элементы

- Тонкие эффекты свечения
- Динамические индикаторы (дыхание)
- Тонкие границы

### Адаптивность

- Mobile-first подход
- Адаптивные раскладки
- Система брейкпоинтов

## Связанные системы

- [Система Palette](./palette.md) - Определения цветов и палитры тем
- [Система Animation](./animation.md) - Анимация и интеграция с темами
- [Компоненты](../components/) - Библиотека компонентов, использующая темы
