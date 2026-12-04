---
title: Layout Макет
icon: layout-template
component:
  layer: layer2
  group: scroll-layout
  order: 110
  rust: Layout
  rust_parts: [Aside, Content, Header, Footer]
---

# Layout Макет

`Layout` — скелет приложения только для Rust: фиксированный фон, шапка во всю ширину, тело-ряд, держащее боковую колонку и прокручиваемую основную область, и подвал во всю ширину. Четыре части, которые он размещает, — `Header`, `Aside`, `Content`, `Footer` — не имеют собственных страниц; эта страница документирует их вместе с рамкой, которая ими управляет.

Эта страница документирует **поверхность миграции устаревшего кода**. `Layout` осел в Rust-крейте до появления страниц компонентов, и `packages/vue/src` не поставляет `HkLayout`, поэтому Vue-близнеца и общего зеркала таблицы стилей нет. Считайте форму `Layout` замороженной, а не домашним образцом. Для новой работы его заменяет собственный скелет страницы у хоста (CSS-сетка или flex-оболочка вокруг настоящих регионов страницы): компонент жёстко задаёт блок `100vh`, тело `calc(100vh - 60px)` при шапке в 64px и слой `Background` в каждое дерево, что вступает в конфликт со страницей, которая уже владеет своей вёрсткой, — а `Header` / `Aside` / `Footer` по-прежнему можно использовать сами по себе внутри такой оболочки.

- Плавающая полоса над страницей или холстом — это [DockBar](./dock-bar.md); скелет страницы — собственная разметка хоста.
- После рамки содержимое — это обычные разделы: `Section` для озаглавленного блока, `Space` для промежутков, [Divider](./divider.md) для линий.
- Адаптивная колоночная система — это [Grid](./grid.md).

## Импорт

```rust
use hikari_components::*;          // Layout, Header, Aside, Content, Footer
use hikari_components::prelude::*; // rsx!, VNode
```
Каждый — обычная функция, принимающая свойства напрямую: `Layout(LayoutProps { … })`, `Header(HeaderProps { … })`. `Layout` / `Header` / `Content` / `Aside` объявлены со встроенными списками параметров, поэтому их структуры `*Props` не реэкспортируются через prelude — импортируйте их явно, если хосту нужно назвать тип. `Footer` — тот, что объявляет `FooterProps`, и он есть в prelude; `Grid` / `Row` / `Col` следуют тому же разделению (см. [Grid](./grid.md)). Внутри `rsx!` любое свойство можно опустить, кроме обязательного слота `children`, у которого нет значения по умолчанию ни у одного из пяти (его пропуск паникует с сообщением `` `children` is required but was not provided ``). In these examples `children` is written as `children: Some(rsx! { … })` on `Layout`, `Header` and `Aside` — the shape the macro accepts here — and as the bare `children: rsx! { … }` the `Footer` and `Content` blocks take; `header`, `aside` and `right_content` are `Option` slots written as `Some(rsx! { … })`.

## Рамка (Layout, Header, Aside, Footer)

У `Layout` три свойства-слота и один слот по умолчанию: `header` рендерится во всю ширину сверху, `aside` становится боковой панелью и включает класс `hk-layout-has-sidebar` (фиксированная колонка в 260px рядом с основной областью), `footer` рендерится во всю ширину снизу, а дочерние элементы заполняют `<main class="hk-layout-content">`, единственный прокручиваемый регион рамки. `glassmorphism` и `background_color` объявлены, но таблица стилей игнорирует оба: корень `transparent`, а `hk-layout-light` переопределяет собственный фон, поэтому единственное, что рисуется за рамкой, — элемент `Background`, который компонент выдаёт первым всегда.

Рамка — это `height: 100vh` с `overflow: hidden`, поэтому она занимает весь вьюпорт, где бы её ни смонтировали; внутри примера документа она поэтому заполняет сцену, а не укладывается в неё блоком.

```hikari rust
rsx! {
    Layout {
        header: Some(rsx! { Header { children: Some(rsx! { h1 { "Console" } }) } }),
        aside: Some(rsx! { Aside { children: Some(rsx! { nav { a { "Overview" } a { "Members" } } }) } }),
        footer: Some(rsx! { Footer { children: rsx! { p { "Built 2026" } } } }),
        children: Some(rsx! { p { "Main region." } }),
    }
}
```
## Header и Aside

`Header` — липкая верхняя полоса: высотой 64px, `position: sticky` при `top: 0`, `z-index: 100`, с нижней рамкой, пока `bordered: false` не переключит её на прозрачный вариант. Его дочерние элементы — ведущий кластер; `right_content` — замыкающий элемент, прижатый к противоположному краю. `show_menu_toggle` добавляет гамбургер, который при ширине выше 768px имеет `display: none` и становится достижимым только на узких вьюпортах, а `on_menu_toggle` — обработчик хоста для него.

`Aside` — колонка боковой панели: `width` — одно из `sm` / `md` / `lg` (200 / 260 / 320px по собственным значениям таблицы стилей — `Layout` жёстко задаёт 260px для управляемой им колонки), `variant` — `light` или что угодно другое для `dark`, а `header` / `footer` — необязательные слоты элементов, обрамляющие прокручиваемый регион содержимого. `rtl` переопределяет направление вёрстки темы для этого экземпляра. Два свойства объявлены, но инертны: `collapsible` и `initial_open` засевают локальный `use_signal`, который не читает ни одно правило таблицы стилей, поэтому выдвижная панель на самом деле никогда не закрывается вокруг панели — хост, которому нужно сворачивание, держит его на своей стороне.

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;text-align:left;max-width:460px",
        Header {
            children: Some(rsx! { h1 { "Console" } }),
            right_content: Some(rsx! { span { style: "font-size:12px", "ada" } }),
        }
        div { style: "display:flex;height:180px",
            Aside {
                children: Some(rsx! { nav { a { "Overview" } a { "Members" } } }),
                header: Some(rsx! { h2 { "Menu" } }),
                width: "sm".to_string(),
            }
        }
    }
}
```
## Content и Footer

`Content` — обёртка основной области: `background_color` по умолчанию равна `var(--hi-background, #f5f5f5)`, `padding` по умолчанию — строке `"p-6 lg:p-10"`, которую компонент пишет в `style="padding: …"` дословно, поэтому значение по умолчанию работает как объявление отступа только для CSS-значения, и хост, которому нужен задуманный внутренний отступ, передаёт настоящую длину. `scrollable` (по умолчанию) добавляет `overflow-y-auto`.

`Footer` — центрированная полоса с отступом 24px и верхней рамкой; его дочерние элементы — единственное содержимое. И `Header`, и `Aside` сидят внутри тела-ряда рамки, тогда как `Content` — обёртка, к которой вы обратитесь, когда основная область не является собственным `<main>` рамки.

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;text-align:left;max-width:460px",
        Content {
            children: Some(rsx! { p { "Main region." } }),
            padding: "16px".to_string(),
        }
        Footer { children: rsx! { p { "Built 2026" } } }
    }
}
```

<!-- api:start -->
## API

### Rust

**Свойства** — `Layout`

| Свойство | Тип | По умолчанию | Описание |
| --- | --- | --- | --- |
| `header` | `Option<Element>` | `None` | — |
| `aside` | `Option<Element>` | `None` | — |
| `footer` | `Option<Element>` | `None` | — |
| `children` | `Element` | — | — |
| `glassmorphism` | `bool` | `true` | — |
| `background_color` | `String` | `"var(--hi-background, #f8fafc)".to_string()` | — |
| `class` | `String` | `""` | — |


**Свойства** — `Aside`

| Свойство | Тип | По умолчанию | Описание |
| --- | --- | --- | --- |
| `children` | `Element` | — | — |
| `header` | `Option<Element>` | `None` | — |
| `footer` | `Option<Element>` | `None` | — |
| `width` | `String` | `"md".to_string()` | — |
| `variant` | `String` | `"white".to_string()` | — |
| `collapsible` | `bool` | `true` | — |
| `initial_open` | `bool` | `false` | — |
| `rtl` | `Option<bool>` | `None` | — |
| `on_close` | `Option<EventHandler<MouseEvent>>` | `None` | — |
| `class` | `String` | `""` | — |


**Свойства** — `Content`

| Свойство | Тип | По умолчанию | Описание |
| --- | --- | --- | --- |
| `children` | `Element` | — | — |
| `background_color` | `String` | `"var(--hi-background, #f5f5f5)".to_string()` | — |
| `padding` | `String` | `"p-6 lg:p-10".to_string()` | — |
| `scrollable` | `bool` | `true` | — |
| `class` | `String` | `""` | — |


**Свойства** — `Header`

| Свойство | Тип | По умолчанию | Описание |
| --- | --- | --- | --- |
| `children` | `Element` | — | — |
| `bordered` | `bool` | `true` | — |
| `show_menu_toggle` | `bool` | `false` | — |
| `on_menu_toggle` | `Option<EventHandler<MouseEvent>>` | `None` | — |
| `rtl` | `Option<bool>` | `None` | — |
| `class` | `String` | `""` | — |
| `right_content` | `Option<Element>` | `None` | — |


**Свойства** — `Footer`

| Свойство | Тип | По умолчанию | Описание |
| --- | --- | --- | --- |
| `children` | `Element` | `(empty)` | — |
| `class` | `String` | `""` | — |

<!-- api:end -->
## Доступность

- Рамка рендерит настоящие элементы `header`, `main` и `footer`, поэтому вспомогательные технологии получают ориентиры `banner` и `contentinfo` из имён тегов — но только когда рамка является макетом верхнего уровня страницы; вложение её внутрь другой article/section превращает их в локальные ориентиры.
- `Aside` рендерит голый `<aside>`, который является дополнительным ориентиром, только когда он назван; дайте его слоту шапки настоящий заголовок (`h2`), чтобы колонку можно было пропустить переходом по ориентиру или заголовку.
- Прокручиваемый регион — это `<main class="hk-layout-content">`; пользователь клавиатуры достигает его как фокусируемого прокручиваемого блока только когда тот в фокусе, поэтому держите сфокусированное содержимое внутри него, а не полагайтесь на сам регион как на остановку.
- Переключатель меню, который может рендерить `Header`, имеет жёстко зашитый `aria-label="Toggle menu"` и скрыт через CSS при ширине выше 768px; нацеливание `on_menu_toggle` на выдвижную панель оставляет кнопку честной, только пока эта панель существует.
- `Layout` рисует элемент `Background` в каждое дерево и не даёт ему текста; он декоративен и не несёт имени.

## Связанные компоненты

- [DockBar](./dock-bar.md) — плавающая полоса для доков, которые живут над страницей или холстом, а не в рамке.
- [Grid](./grid.md) — колоночная система, которой хост может собрать собственный скелет.
- `Section` — озаглавленный блок содержимого, со `Spacer` для промежутков.
- `Container` — адаптивная обёртка с ограничением максимальной ширины для содержимого страницы.
- [Divider](./divider.md) — линия между регионами скелета, собранного вручную.
