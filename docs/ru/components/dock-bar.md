---
title: DockBar Док-бар
icon: dock
component:
  layer: layer2
  group: scroll-layout
  order: 80
  vue: HkDockBar
  rust: DockBar
---

# DockBar Док-бар

`HkDockBar` — единственный док-контейнер: любая плавающая поверхность, прижатая к краю или углу страницы — нижний по центру круизный док, угловой листатель шагов, плавающая панель чата, таблетка-неймлейт — монтирует своё содержимое внутрь этого контейнера, а страница только предоставляет слот. Один хром (поверхность, блюр, граница, радиус) означает, что ни одному доку не нужно объявлять собственный фон, тень или краевой отступ.

- Док, живущий **внутри** области прокрутки, принадлежит докам-слотам контейнера прокрутки — `dockTop` / `dockBottom` у [HkScrollContainer](./scroll-container.md) — а не этому компоненту; этот несёт доки, плавающие над страницей или холстом.
- Краевой отступ — одно семейство CSS-кастом-свойств, поэтому хост, которому нужен больший отступ, передаёт `gap` (Vue) или задаёт `--hk-dock-gap` / `--hk-dock-gap-<edge>` на предке (обе формы); JS никогда не читает CSS-длины.
- Содержимое внутри дока — обычная разметка, ряд [HkButton](./button.md), кластер [HkIconButton](./icon-button.md) или [HkFab](./fab.md), когда действие должно скорее плавать, чем быть пришвартованным.

## Импорт

```tsx
import { HkDockBar, type HkDockBarAnchor, type HkDockBarSurface } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // DockBar, DockBarAnchor, DockBarSurface
use hikari_components::prelude::*; // rsx!, VNode
```

Rust-форма — обычная функция, `DockBar(DockBarProps { … })`. Внутри `rsx!` любой prop можно опустить; опущенный `anchor` — `Page`, опущенный `surface` — `Glass`, точно как умолчания Vue. У Rust-зеркала есть одна документированная дельта: оно не принимает prop `gap`, поэтому хост, которому нужен отступ не по умолчанию, задаёт кастом-свойство на предке-обёртке (см. ниже).

## Привязка

`anchor` выбирает плоскость, несущую док. Компас одинаков в обеих формах: `page` (умолчание, южный край) и `bottom` — идентичная геометрия, `top` — северный край, `left` / `right` — середины вертикальных краёв, четыре угла крепятся по обоим краям, а `plane` — особый случай: он **в потоке**, для хоста, который уже владеет позиционированием (фиксированная полоса подвала) и хочет только центрировать поверхность и поднять её на нижний отступ.

Привязанные формы — `position: absolute` относительно ближайшего спозиционированного предка, а сама якорная рамка прозрачна для указателя (`pointer-events: none`), чтобы холст под ней сохранял свои жесты; их ловит внутренний `.hk-dock-bar-surface`. Дайте сцене спозиционированный блок с размером — иначе абсолютный док сбежит на страницу и окажется у края вьюпорта.

```hikari tsx
import { HkDockBar, HkButton } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stage: CSSProperties = { position: "relative", height: "240px", borderRadius: "12px", background: "#eef2f7" };
const corner: CSSProperties = { position: "relative", height: "220px", borderRadius: "12px", background: "#eef2f7" };

export default () => (
  <div style={{ display: "grid", gap: "16px", maxWidth: "520px" }}>
    <div style={stage}>
      <HkDockBar anchor="bottom">
        <HkButton size="sm">Board now</HkButton>
      </HkDockBar>
    </div>
    <div style={corner}>
      <HkDockBar anchor="top-left">
        <span style={{ fontSize: "12px" }}>HUD</span>
      </HkDockBar>
      <HkDockBar anchor="bottom-right">
        <span style={{ fontSize: "12px" }}>1 / 4</span>
      </HkDockBar>
    </div>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:520px",
        div { style: "position:relative;height:240px;border-radius:12px;background:#eef2f7",
            DockBar { anchor: DockBarAnchor::Bottom,
                Button { size: ButtonSize::Sm, "Board now" }
            }
        }
        div { style: "position:relative;height:220px;border-radius:12px;background:#eef2f7",
            DockBar { anchor: DockBarAnchor::TopLeft,
                span { style: "font-size:12px", "HUD" }
            }
            DockBar { anchor: DockBarAnchor::BottomRight,
                span { style: "font-size:12px", "1 / 4" }
            }
        }
    }
}
```

## Поверхность

`surface` — отделка панели: `glass` (умолчание) — полупрозрачная поверхность с блюром фона, `solid` — непрозрачная без блюра, и существует она для движущихся холстов — сцена WebGL под доком иначе пересэмплировала бы фон каждый кадр. Токен ложится на корень как `data-surface`, а таблица стилей — единственный источник истины для обеих отделок.

```hikari tsx
import { HkDockBar, HkButton } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stage: CSSProperties = { position: "relative", height: "240px", borderRadius: "12px", background: "#eef2f7" };

export default () => (
  <div style={{ display: "grid", gap: "16px", maxWidth: "480px" }}>
    <div style={stage}>
      <HkDockBar anchor="bottom" surface="glass">
        <HkButton size="sm" variant="secondary">Glass over a canvas</HkButton>
      </HkDockBar>
    </div>
    <div style={stage}>
      <HkDockBar anchor="bottom" surface="solid">
        <HkButton size="sm" variant="secondary">Solid over a video</HkButton>
      </HkDockBar>
    </div>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:480px",
        div { style: "position:relative;height:240px;border-radius:12px;background:#eef2f7",
            DockBar { anchor: DockBarAnchor::Bottom, surface: DockBarSurface::Glass,
                Button { size: ButtonSize::Sm, variant: ButtonVariant::Secondary, "Glass over a canvas" }
            }
        }
        div { style: "position:relative;height:240px;border-radius:12px;background:#eef2f7",
            DockBar { anchor: DockBarAnchor::Bottom, surface: DockBarSurface::Solid,
                Button { size: ButtonSize::Sm, variant: ButtonVariant::Secondary, "Solid over a video" }
            }
        }
    }
}
```

## Размер и краевой отступ

`width`, `maxWidth`, `maxHeight` и `padding` — строки CSS-значений, записываемые на поверхность как кастом-свойства `--dock-width`, `--dock-max-width`, `--dock-max-height` и `--dock-padding`; если не задано ни одно, поверхность обжимает содержимое. `gap` — отступ в покое от края, к которому прижат док, пишется инлайн как `--hk-dock-gap`; он разрешается по краю через `--hk-dock-gap-<edge>` → `--hk-dock-inset` → базовое умолчание 16px, так что если его не задавать, он просто наследует ритм хоста.

Привязка `plane` — естественное место увидеть свойства размера, потому что поверхность — единственное, что позиционирует контейнер. Rust-зеркало несёт те же четыре свойства размера и не имеет `gap`, поэтому пример ниже отдаёт отступ обёртывающему элементу.

```hikari tsx
import { HkDockBar, HkButton } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const plane: CSSProperties = { display: "grid", gap: "16px", maxWidth: "440px" };

export default () => (
  <div style={plane}>
    <HkDockBar anchor="plane" width="320px" padding="6px 12px">
      <HkButton size="sm">Sized surface</HkButton>
    </HkDockBar>
    <HkDockBar anchor="plane" gap="2rem" maxWidth="320px">
      <HkButton size="sm" variant="secondary">Wider gap</HkButton>
    </HkDockBar>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:440px",
        DockBar {
            anchor: DockBarAnchor::Plane,
            width: Some("320px".to_string()),
            padding: Some("6px 12px".to_string()),
            Button { size: ButtonSize::Sm, "Sized surface" }
        }
        div { style: "--hk-dock-gap: 2rem",
            DockBar {
                anchor: DockBarAnchor::Plane,
                max_width: Some("320px".to_string()),
                Button { size: ButtonSize::Sm, variant: ButtonVariant::Secondary, "Wider gap" }
            }
        }
    }
}
```

<!-- api:start -->
## API

### Vue

**Свойства**

| Имя | Тип | По умолчанию | Обязательный |
| --- | --- | --- | --- |
| `anchor` | `String as PropType<HkDockBarAnchor>` | `"page"` | — |
| `surface` | `String as PropType<HkDockBarSurface>` | `"glass"` | — |
| `width` | `String` | `undefined` | — |
| `maxWidth` | `String` | `undefined` | — |
| `maxHeight` | `String` | `undefined` | — |
| `padding` | `String` | `undefined` | — |
| `gap` | `String` | `undefined` | — |

### Rust

**Свойства** — `DockBar`

| Свойство | Тип | По умолчанию | Описание |
| --- | --- | --- | --- |
| `anchor` | `DockBarAnchor` | `DockBarAnchor::Page` | Which plane carries the dock (Vue default `page`). |
| `surface` | `DockBarSurface` | `DockBarSurface::Glass` | Surface finish: glass (blur) or solid (moving canvas). |
| `width` | `Option<String>` | `None` | CSS width of the surface (`--dock-width`); unset = shrink-wrap content. |
| `max_width` | `Option<String>` | `None` | CSS max-width of the surface (`--dock-max-width`). |
| `max_height` | `Option<String>` | `None` | CSS max-height of the surface (`--dock-max-height`; the vertical side anchors add their own viewport-aware default in the sheet). |
| `padding` | `Option<String>` | `None` | CSS padding override (`--dock-padding`; the sheet's shared chrome rhythm applies when unset). |
| `class` | `String` | `""` | Extra class appended to the root. |
| `children` | `Element` | `(empty)` | The dock's content (Vue: the default slot). |

<!-- api:end -->

## Доступность

- Док в обеих формах — голый `<section>`: у него нет собственной роли-ориентира, нет `role` и нет `aria-*`. `<section>` становится ориентиром `region` только когда хост его называет, поэтому дайте доку `aria-label` (Vue: обычный атрибут на корне компонента; Rust: `aria-label` на элементе, которым хост его оборачивает), если он должен быть достижим из списка ориентиров — выдумывание заголовка внесло бы в дерево имя, которого у другой формы нет.
- Интерактивные части — это содержимое, а не док: кнопки в слоте сохраняют свои имена и порядок фокуса, а док, в котором только строка состояния, не добавляет точку остановки фокуса.
- Якорная рамка — `pointer-events: none`, а поверхность — auto, поэтому пользователь указателя не может «прокликать» сквозь док; пользователь клавиатуры попадает в содержимое напрямую, в порядке документа.
- Обе формы добавляют свою вставку безопасной зоны к расстоянию в покое, поэтому док на устройстве с вырезом сохраняет отступ, а не уезжает под системную панель.

## Связанные компоненты

- [HkScrollContainer](./scroll-container.md) — владеет доками, живущими внутри области прокрутки, через свои слоты `dockTop` / `dockBottom`.
- [Fab](./fab.md) — единичное привязанное действие, когда поверхность — кнопка, а не панель.
- [Button](./button.md) — обычное содержимое слота дока.
- [IconButton](./icon-button.md) — компактный ряд, из которого собран замыкающий кластер дока.
