---
title: SidebarRailSwap Переключение рейки панели
icon: arrow-left-right
component:
  layer: layer2
  group: navigation
  order: 60
  vue: HkSidebarRailSwap
  rust: SidebarRailSwap
---

# SidebarRailSwap Переключение рейки панели

`HkSidebarRailSwap` — это передача содержимого сворачиваемой боковой панели: ты даёшь ему две плотности тела боковой панели — рейку со значками и полноширинную колонку — и оно переключает их через растворение по непрозрачности, каждое поколение закреплено на своей ширине. Оно закрывает дефект, который был у каждой самодельной рейки: `width` панели анимируется, а плотность меняется мгновенно, поэтому одно смонтированное тело перераскладывается на анимирующейся ширине — полноширинные строки сжимаются в всё ещё 56px панель при разворачивании и уезжают из всё ещё широкой при сворачивании.

- Переключение — это КОНТЕНТНАЯ половина возможности рейки; переключатель при наведении, который им управляет, — [SidebarRailToggle](./sidebar-rail-toggle.md), а обрезающий контейнер, внутри которого переключение должно сидеть, — `.hk-sidebar-rail-clip` хоста рейки (см. контракт хоста ниже). [Sidebar](./sidebar.md) монтирует оба, когда задан `collapsible`, поэтому собирать это вручную нужно только в специальном хосте.
- Для двух видов, которые просто меняются на месте без участия ширины, исходное растворение — `HkCrossfade` — этот компонент компонует его, а не изобретает второе затухание.
- Для боковой панели, чьи секции складываются в заголовки внутри одной колонки, — это аккордеон, а не переключение плотности; этот компонент лишь обменивает одно тело на другое.

## Импорт

```tsx
import { HkSidebarRailSwap } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // SidebarRailSwap, SidebarRailSwapProps
use hikari_components::prelude::*; // rsx!, VNode, EventHandler
```

Форма Rust — это обычная функция, `SidebarRailSwap(SidebarRailSwapProps { … })`. Внутри `rsx!` любое свойство можно опустить; опущенный `rail` равен `false`, а ширины по умолчанию `56px` / `280px`, в точности как значения по умолчанию Vue. Форма Rust переключения **управляемая**, а не самоходная: хост, которому нужно растворение, передаёт `phase` / `previous` / `previous_key` в собственную машину состояний (см. последний раздел).

## Два поколения, одно растворение

`rail` выбирает, какое поколение на сцене: `true` — рейка со значками (свёрнутая плотность), `false` — полная боковая панель, включая подглядывание. Поколение рендерится внутри элемента с ключом, чей `data-crossfade-key` равен `"rail"` или `"full"`, и только поколение рейки несёт `data-rail="true"`. Привязывай своё убранство плотности к этой обёртке, никогда к корню переключения: атрибут уровня хоста переключается вместе с состоянием и перестилизовал бы замороженную уходящую копию посреди растворения.

Ширины — непрозрачные строки CSS, закреплённые встроенно на поколении. Оставить их незаданными — значит использовать `56px` / `280px`; ссылка `var()` проходит насквозь, поэтому хосту, который перенастраивает ширину панели через токен, нужно лишь передать тот же токен сюда. Дай переключению ту ширину, на которой его панель действительно покоится — таблица стилей сжимает переключение под самое широкое поколение, и именно это делает гарантию «ширины исходного содержимого» структурной, а не покадровой.

Пример TSX ниже управляет `rail` из флажка, чтобы обмен можно было наблюдать; пример Rust — это два устоявшихся состояния рядом, потому что снимок никогда не запускает обработчик событий.

```hikari tsx
import { ref } from "vue";
import { HkSidebarRailSwap } from "@celestia-island/hikari";
import { HkCheckbox } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stage: CSSProperties = {
  display: "flex",
  alignItems: "flex-start",
  gap: "16px",
  borderRadius: "12px",
  overflow: "hidden",
  background: "#eef2f7",
  padding: "8px",
};
const railLabel: CSSProperties = { fontSize: "12px" };
const fullLabel: CSSProperties = { fontSize: "12px", whiteSpace: "nowrap" };

export default () => {
  const rail = ref(false);
  return (
    <div style={stage}>
      <HkSidebarRailSwap rail={rail.value} railWidth="56px" expandedWidth="200px">
        {rail.value ? <span style={railLabel}>Rail body</span> : <span style={fullLabel}>Full sidebar body</span>}
      </HkSidebarRailSwap>
      <HkCheckbox modelValue={rail.value} onUpdate:modelValue={(v: boolean) => { rail.value = v; }} label="Collapsed" />
    </div>
  );
};
```

```hikari rust
rsx! {
    div { style: "display:flex;align-items:flex-start;gap:16px;border-radius:12px;overflow:hidden;background:#eef2f7;padding:8px",
        SidebarRailSwap {
            rail: true,
            rail_width: "56px".to_string(),
            expanded_width: "200px".to_string(),
            span { style: "font-size:12px", "Rail body" }
        }
        SidebarRailSwap {
            rail: false,
            rail_width: "56px".to_string(),
            expanded_width: "200px".to_string(),
            span { style: "font-size:12px;white-space:nowrap", "Full sidebar body" }
        }
    }
}
```

## Контракт хоста

Переключение испускает два класса, принадлежащих общей таблице стилей семейства рейки, а не своей собственной: `hk-sidebar-rail-swap` едет на корне растворения, а `hk-sidebar-rail-generation` оборачивает тело. Ни один здесь не объявлен — компонент Vue импортирует `HkSidebarRail.scss` для геометрии и не поставляет собственной таблицы стилей, а `styles()` зеркала Rust пуста по той же причине. Отсюда следуют два правила, и хост обязан держать оба:

- Переключение должно быть **прямым дочерним элементом** `.hk-sidebar-rail-clip`. Правило размеров таблицы стилей — дочерний комбинатор; переключение, вложенное на уровень глубже, не получает флекс-трека и схлопывается до ширины своего содержимого внутри обрезающей колонки.
- Обрезке нужен предок `.hk-sidebar-rail-host`, который несёт ширину панели и токены рейки.

Ниже эта структура в миниатюре: обрезке задано окно 120px, а каждое поколение внутри закреплено на своей ширине (`56px` для рейки, `200px` для полного), так что обрезке есть что резать. Пример Rust отрисовывает оба поколения в этой одной обрезке рядом — `rsx!` не может ветвиться по переменной хоста внутри элемента, и `let` внутри него тоже не может жить, поэтому оба тела строятся до `rsx!`.

```hikari tsx
import { ref } from "vue";
import { HkSidebarRailSwap } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const clip: CSSProperties = { width: "120px", overflow: "hidden", background: "#eef2f7" };
const host: CSSProperties = { display: "flex", flexDirection: "column", gap: "4px", padding: "8px" };
const railLabel: CSSProperties = { fontSize: "12px" };
const fullLabel: CSSProperties = { fontSize: "12px", whiteSpace: "nowrap" };

export default () => {
  const rail = ref(true);
  return (
    <div class="hk-sidebar-rail-host" style={host}>
      <div class="hk-sidebar-rail-clip" style={clip}>
        <HkSidebarRailSwap rail={rail.value} railWidth="56px" expandedWidth="200px">
          <span style={rail.value ? railLabel : fullLabel}>{rail.value ? "A" : "Accounts"}</span>
        </HkSidebarRailSwap>
      </div>
      <button type="button" onClick={() => { rail.value = !rail.value; }}>
        {rail.value ? "Expand" : "Collapse"}
      </button>
    </div>
  );
};
```

```hikari rust
let rail_body: Element = rsx! { span { style: "font-size:12px", "A" } };
let full_body: Element = rsx! { span { style: "font-size:12px;white-space:nowrap", "Accounts" } };
rsx! {
    div { class: "hk-sidebar-rail-host", style: "display:flex;flex-direction:column;gap:4px;padding:8px",
        div { class: "hk-sidebar-rail-clip", style: "width:120px;overflow:hidden;background:#eef2f7",
            SidebarRailSwap {
                rail: true,
                rail_width: "56px".to_string(),
                expanded_width: "200px".to_string(),
                {rail_body}
            }
            SidebarRailSwap {
                rail: false,
                rail_width: "56px".to_string(),
                expanded_width: "200px".to_string(),
                {full_body}
            }
        }
    }
}
```

## Сколько стоит переключение и чем различаются две формы

Каждое переключение **монтирует входящее поколение заново**, так же как обмен панелей вкладок: прокрученное тело начинает входящую копию с верха, а неуправляемое состояние внутри слота не переносится. Хосты, которым нужно, чтобы состояние пережило переключение, поднимают его выше переключения (хранилище provide/inject), вместо того чтобы держать его в ref экземпляра внутри слота. Собственное состояние свёрнутости меню — задокументированное исключение, и это не дело этого компонента — оболочка рейки держит его выше переключения.

Фокус — другая цена. Когда растворение заканчивается, уходящее поколение размонтируется с `inert` и `aria-hidden` на нём, поэтому сфокусированный потомок теряет фокус; собственные пути закрытия набора рейки отдают фокус переключателю, но специальный хост, который ведёт свои собственные пути закрытия, владеет этой передачей. Пока идёт растворение, оба поколения на экране, и уходящее отбрасывает события указателя.

Слой полёта значков — значки, скользящие из развёрнутой позиции в колонку рейки, — только на стороне Vue, через `useRailIconFlight`; он не является частью собственных свойств переключения, и значок, который хочет участвовать, должен нести `data-flip-icon="<row key>"` (проставляемый меню). **[D]** Зеркало Rust объявляет словарь полёта и его математику времени (`RAIL_FLIP_ICON_ATTR`, `rail_flight_window_ms`, `rail_flight_sweep_ms` и компания), но не поставляет полёта: у поставляемого артефакта нет DOM, который можно измерить или клонировать, поэтому передачей там является растворение.

**[D]** Само растворение в Rust **управляемое**, а не принадлежащее компоненту: у зеркального `Crossfade` нет хуков перехода, поэтому переключение передаёт `phase` / `previous` / `previous_key`, и при значении по умолчанию `Idle` смонтировано ровно одно поколение. **[D]** У параметра `{ rail }` слота по умолчанию нет эквивалента в tairitsu — `children` отрисовывается как есть, поэтому хост сам ветвится по тому же значению `rail`. **[D]** Пустая ширина не отрисовывает в Rust встроенной ширины вовсе (Vue выдал бы пустой `style=""`).

<!-- api:start -->
## API

### Vue

**Свойства**

| Имя | Тип | По умолчанию | Обязательный |
| --- | --- | --- | --- |
| `rail` | `Boolean` | `false` | — |
| `railWidth` | `String` | `"56px"` | — |
| `expandedWidth` | `String` | `"280px"` | — |

### Rust

**Свойства** — `SidebarRailSwap`

| Свойство | Тип | По умолчанию | Описание |
| --- | --- | --- | --- |
| `rail` | `bool` | `false` | Which generation is active: true = the icon rail (the collapsed density), false = the full sidebar (including a peek). |
| `rail_width` | `String` | `"56px".to_string()` | Pinned width of the RAIL generation (Vue: `railWidth`, default `56px`). |
| `expanded_width` | `String` | `"280px".to_string()` | Pinned width of the EXPANDED generation (Vue: `expandedWidth`, default `280px`) — a CSS length or a `var()` reference. |
| `phase` | `CrossfadePhase` | `CrossfadePhase::Idle` | The controlled crossfade phase (see the header delta): `Idle` renders the settled single-generation state. |
| `previous_key` | `Option<String>` | `None` | Key of the generation the host is still holding for the dissolve (Vue: the leaving item's key, owned by `<Transition>`). |
| `previous` | `Option<Element>` | `None` | The frozen outgoing generation (Vue: `<Transition>`'s retained vnode). |
| `children` | `Element` | `(empty)` | The generation's content (Vue: the default slot; see the header delta about the scoped `{ rail }` parameter). |
| `class` | `String` | `""` | Fallthrough host class, appended after `hk-sidebar-rail-swap` (Vue's attr merge onto HkCrossfade's root). |

<!-- api:end -->

## Доступность

- Переключение не добавляет ни роли, ни имени, ни ориентира своего собственного; обёртка поколения — простой `<div>`, поэтому собственная семантика боковой панели (`<nav>`, `aria-label`, список ссылок) путешествует вместе с телом, которое ты в него отрисовываешь.
- Уходящее поколение несёт `inert` и `aria-hidden` на всё время растворения, поэтому пользователь скринридера слышит одну боковую панель, никогда устаревший дубликат её, и нажатие Tab не может достичь замороженной копии.
- Поскольку эта заморозка снимает фокус со всего сфокусированного внутри уходящей копии, перемещай фокус осознанно при сворачивании: набор рейки отдаёт его своему переключателю, когда сфокусированный узел жил внутри обмениваемого окна — переключатель и есть элемент управления, нужный пользователю дальше.
- Уменьшенное движение сохраняет короткий обмен непрозрачности и убивает сдвиги ширины, поэтому передача деградирует до быстрого проседания; оно никогда не сжимает содержимое, в чём и весь смысл закрепления каждого поколения на своей ширине.

## Связанные компоненты

- [SidebarRailToggle](./sidebar-rail-toggle.md) — круглый переключатель при наведении, который переключает `rail` на хосте рейки.
- [Sidebar](./sidebar.md) — панель, которая монтирует переключатель и это переключение, когда она сворачиваемая.
- [DockBar](./dock-bar.md) — плавающее оформление для края; переключение же — это потоковое содержимое панели.
- [ScrollContainer](./scroll-container.md) — область прокрутки, в которую обычно помещают длинное тело боковой панели.
- `HkCrossfade` — примитив растворения в той же позиции, на котором построен этот компонент.
