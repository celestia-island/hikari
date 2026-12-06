---
title: Пустой холст
icon: eraser
component:
  layer: layer3
  group: canvas-visualization
  order: 210
  vue: HkBlankCanvas
  rust: BlankCanvas
---

# BlankCanvas Пустой холст

`HkBlankCanvas` — базовая вью для монтирования на всю площадь: хост-бокс 100% × 100%, гейт готовности размера, сигналы resize и демонтажа, а также слой оверлея, нарисованный поверх монтирования. Компонент **ничего** не рисует сам — ни фона, ни сетки, ни пустого состояния, ни призыва к действию — именно поэтому это основа холста, а не панель.

- Берите его, когда вью — это холст и больше ничего: цифровой двойник 3D отдаёт всю поверхность рендереру three.js, встроенный редактор отдаёт её тому, что встраивает хост. Форма таких вью — не тот макет, который должна моделировать эта библиотека.
- Гейт размера существует ради одного конкретного бага: инициализация контекста WebGL (или редактора) на элементе 0 × 0 — причина мерцания «первый кадр неверный, потом всё приходит в норму». Подождать один кадр макета дешевле, чем перестраивать поверхность.
- Камера над содержимым узлов — это [NodeCanvas](./node-canvas.md); граф связанных боксов — [Board](./board.md). Оба — насыщенные поверхности; этот — пустой бокс под ними.

## Импорт

```tsx
import { HkBlankCanvas } from "@celestia-island/hikari";
import type { BlankCanvasSize } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // BlankCanvas, BlankCanvasSize, BlankCanvasEvent
use hikari_components::prelude::*; // BlankCanvasProps, rsx!, VNode
```

`BlankCanvasSize` — это `{ width, height }` в целых CSS-пикселях; экспортируется с обеих сторон. В Rust зеркало — обычная функция `BlankCanvas(BlankCanvasProps { … })`.

## Три слоя

Рендер — ровно три элемента:

```text
div.hk-blank-canvas [aria-label] [data-ready]
  div.hk-blank-canvas-mount        ← the full-bleed target your renderer measures
    {default slot}
  div.hk-blank-canvas-overlay      ← chrome ABOVE the mount
    {overlay slot}
```

Зона монтирования — это `position: absolute; inset: 0` внутри корня с `position: relative`, так что рендерер хоста может задавать себе размеры по боксу элемента, а компонент не вносит никакого собственного макета. Оверлей — `inset: 0` с `pointer-events: none` на слое и повторно включённым `pointer-events: auto` на каждом прямом потомке — карточки устройств, выноски и HUD-панели лежат над холстом, а холст продолжает получать жесты между ними.

```hikari tsx
import { HkBlankCanvas } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { position: "relative", height: "200px" };
const surface: CSSProperties = { background: "#101418", color: "#8b949e", display: "grid", placeItems: "center" };
const badge: CSSProperties = {
  position: "absolute",
  top: "12px",
  left: "12px",
  padding: "4px 8px",
  background: "#1d232c",
  color: "#c9d1d9",
  borderRadius: "6px",
  fontSize: "12px",
};

export default () => (
  <div style={frame}>
    <HkBlankCanvas
      ariaLabel="Scene preview"
      v-slots={{
        default: () => <div style={surface}>Renderer mounts here</div>,
        overlay: () => <span style={badge}>HUD</span>,
      }}
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "position:relative;height:200px",
        BlankCanvas {
            aria_label: Some("Scene preview".to_string()),
            ready: true,
            children: rsx! {
                div { style: "background:#101418;color:#8b949e;display:grid;place-items:center",
                    "Renderer mounts here"
                }
            },
            overlay: Some(rsx! {
                span { style: "position:absolute;top:12px;left:12px;padding:4px 8px;background:#1d232c;color:#c9d1d9;border-radius:6px;font-size:12px",
                    "HUD"
                }
            }),
        }
    }
}
```

Форма `children` — это правило rsx-слота для этого компонента: `BlankCanvasProps::children` — единственное поле без значения по умолчанию, поэтому в контракте оно `Option<Element>` и принимает голый блок `rsx!`. `overlay` принимает `Some(…)`, потому что объявлен как `Option<Element>`. Две карточки — это *не* одна и та же схема: Vue показывает отрендеренную слотом заглушку внутри зоны монтирования плюс бейдж оверлея, а Rust-зеркало снова появляется только в следующем разделе, потому что содержимое слота там — разметка хоста, а не возможность компонента.

## Гейт готовности и учёт размера

Vue держит `ready` ref и переключает его при первом ненулевом измерении. Таблица решений его `publish()` коротка, и зеркало экспортирует её как чистые функции, чтобы хост со своим observer'ом получал побитово идентичные решения:

| Ситуация | Что происходит |
| --- | --- |
| не готов, ноль по одной из осей | ничего; повторить на следующем измерении |
| не готов, ненулевой размер | выставить `ready`, вызвать `onMount(el, size)` **один раз** |
| готов, размер не изменился | ничего |
| готов, размер изменился | сохранить его, вызвать `onResize(size)` |

`blank_canvas_measure(width, height)` округляет с семантикой `Math.round` (половина к +∞), поэтому бокс 10.5px читается как 11 с обеих сторон, а не как 10 при принятом в Rust по умолчанию округлении половины от нуля. `blank_canvas_publish(ready, previous, next)` — это таблица выше без побочных эффектов, `blank_canvas_size_after` — половина «сохранять только изменившийся бокс», а `blank_canvas_has_size` — проверка на ненулевой размер.

Гейт публикуется как `data-ready`: Vue записывает `data-ready=""` по готовности и опускает атрибут до неё, и зеркало делает то же самое через `blank_canvas_data_ready`.

```hikari rust
rsx! {
    div { style: "display:flex;gap:12px;height:160px",
        BlankCanvas {
            ready: false,
            aria_label: Some("Mount before measurement".to_string()),
            children: rsx! {
                div { style: "background:#161b22", "0 x 0: gated" }
            },
        }
        BlankCanvas {
            ready: true,
            aria_label: Some("Mount after measurement".to_string()),
            children: rsx! {
                div { style: "background:#161b22", "measured: ready" }
            },
        }
    }
}
```

Два бокса идентичны, кроме `data-ready` — по нему CSS хоста скрывает поверхность, пока у неё нет реального размера. Vue никогда не даёт задать `ready` — оно производное; зеркало выставляет его как prop именно потому, что у него нет собственного observer'а.

## Что зеркалируется, а что принадлежит хосту

Жизненным циклом владеет Vue-компонент: `onMounted` планирует `requestAnimationFrame` и `ResizeObserver`, `publish()` вызывает колбэки `onMount` / `onResize`, а `onBeforeUnmount` отключает observer и вызывает `onUnmount` **только если** гейт открывался (у поверхности, которая так и не инициализировалась, нечего освобождать).

Зеркало не может держать это состояние и не имеет доступа к observer'у, поэтому разделение такое:

- **Нет props `onMount` / `onResize` / `onUnmount`.** Observer'ом, который их бы вызывал, владеет хост; prop, который никогда не вызовется, был бы мёртвым каналом. Зеркало *действительно* поставляет таблицу решений выше, чтобы observer хоста и Vue принимали одинаковые решения.
- **У `expose({ size, ready, measure })` нет Rust-эквивалента.** В Vue бокс читается через template ref; в Rust вы держите `BlankCanvasSize`, полученный своим собственным измерением, и передаёте `ready` из него.
- **Props — `aria_label` / `children` / `overlay` / `ready`** — это `ariaLabel`, слот по умолчанию, слот `overlay` и внутренний ref `ready` из Vue.

Значения `BlankCanvasSize` в Vue округляются до того, как попасть в колбэк, поэтому хост, который хранит сырую ширину из `getBoundingClientRect()`, получает с одной стороны дробное число, а с другой — целое. Округляйте заранее; `blank_canvas_measure` — та самая функция, которая это делает.

Два хоста приходят к одному и тому же вердикту через экспортированную таблицу: измерение бокса 640×360 на ещё не готовой поверхности даёт `blank_canvas_publish(false, size(0,0), size(640,360))` → событие монтирования, а последующее измерение 640×361 даёт событие resize; ноль по любой из осей не даёт ничего. Хост, который ведёт собственный observer, таким образом воспроизводит поведение Vue, не копируя его замыкания.

```hikari rust
rsx! {
    div { style: "display:grid;gap:8px;height:180px",
        BlankCanvas {
            ready: true,
            aria_label: Some("Editor surface".to_string()),
            children: rsx! {
                div { style: "background:#0d1117;color:#58a6ff;display:grid;place-items:center", "Editor" }
            },
            overlay: Some(rsx! {
                div { style: "position:absolute;bottom:8px;right:8px;color:#8b949e;font-size:12px", "100%" }
            }),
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
| `onMount` | <code>Function as PropType&lt;((el: HTMLElement, size: BlankCanvasSize) =&gt; void) &#124; undefined&gt;</code> | `undefined` | — |
| `onResize` | <code>Function as PropType&lt;((size: BlankCanvasSize) =&gt; void) &#124; undefined&gt;</code> | `undefined` | — |
| `onUnmount` | <code>Function as PropType&lt;(() =&gt; void) &#124; undefined&gt;</code> | `undefined` | — |
| `ariaLabel` | `String` | `undefined` | — |

### Rust

**Свойства** — `BlankCanvas`

| Свойство | Тип | По умолчанию | Описание |
| --- | --- | --- | --- |
| `ready` | `bool` | `false` | The gate state (Vue's `ready` ref): true once the mount element has been measured at a non-zero size. |
| `aria_label` | `Option<String>` | `None` | Accessible name for the mount region (Vue `ariaLabel`; omitted when unset). |
| `children` | `Element` | `(empty)` | The mount content (Vue: the default slot) — what the host renders on the surface, or the element its renderer takes over. |
| `overlay` | `Option<Element>` | `None` | The overlay content (Vue: the `overlay` slot): DOM drawn ABOVE the mount. |

<!-- api:end -->

## Доступность

- Корень — обычный div. `ariaLabel` становится его `aria-label`, но div без роли **не** является именованным регионом — вспомогательные технологии в основном проигнорируют подпись. Если поверхность должна быть ориентиром (landmark), оберните её в ориентир `<main>` / `<section>` или дайте обёртке роль; одной подписи для этого недостаточно.
- Компонент не вносит ни одного фокусируемого элемента и ни одной точки остановки Tab. Любые клавиатурные возможности — забота хоста.
- Слой оверлея — `pointer-events: none` с повторным включением для каждого потомка, а это правило hit-testing, а не правило доступности: потомки оверлея остаются в порядке Tab, поэтому HUD, построенный здесь, должен сам управлять фокусом и не должен поглощать клавиатурные жесты холста.
- У зоны монтирования нет `role="application"`, поэтому скринридеры остаются над ней в режиме просмотра. Рендерер, реализующий собственную клавиатурную модель, должен объявляться как таковая хостом, а не этим боксом.
- Переход в состояние готовности никак не объявляется. Хост, который реагирует на `onMount` запуском загрузки, должен сам объявлять результат; `data-ready` — хук для стилей, а не живой регион.

## Связанные компоненты

- [NodeCanvas](./node-canvas.md) — поверхность с камерой над содержимым; следующая ступень после пустой зоны монтирования.
