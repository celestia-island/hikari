---
title: FloatingLayer Плавающий слой
icon: picture-in-picture
component:
  layer: layer2
  group: popovers
  order: 140
  vue: HkFloatingLayer
  rust: FloatingLayer
---

# FloatingLayer Плавающий слой

`HkFloatingLayer` — это закреплённое во вьюпорте оформление, которое переживает стек окон: угол экрана (панель быстрых действий, отдельный циферблат даты), который остаётся достижимым, когда поверх страницы открывается модальное окно или выдвижная панель. Собственного взаимодействия у него нет — это позиционированная полоса, прозрачная для указателя, — а всё внутри неё — слот хоста.

- Прибегай к нему для **оформления, которое принадлежит странице, а не окну**: панели быстрых действий оболочки, отдельного циферблата модального окна, чего угодно, что должно пережить «кто-то открыл диалог». Собственные действия подвала диалога принадлежат диалогу; кнопка со значком на панели инструментов — это [IconButton](./icon-button.md).
- Это низ стека этого выпуска: [Popover](./popover.md) и [Tooltip](./tooltip.md) — привязанные поверхности, которым нужен триггер, тогда как этому слою не нужно ничего, кроме угла. Ни один из них не построен поверх него — общий словарь здесь — идея *полосы* (см. раздел ниже), а не наследование.
- На стороне Vue его напрямую потребляет [Fab](./fab.md): `layer="top"` оборачивает кнопку в `HkFloatingLayer` и передаёт свойства угла и смещения. У `Fab` в Rust такого варианта пока нет.

## Импорт

```tsx
import { HkFloatingLayer } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // FloatingLayer, FloatingCorner, FloatingLayerEdges,
                                   // floating_layer_geometry, floating_layer_visible, floating_layer_style
use hikari_components::prelude::*; // FloatingLayerProps, VNode, Element, rsx!
```

Форма Rust — `FloatingLayer(FloatingLayerProps { … })`. Его содержимое — поле `children: Element`, зеркало слота по умолчанию. Внутри `rsx!` любое свойство можно опустить: `open` по умолчанию **`true`** (эта поверхность — оформление, она показывается, пока хост её не скроет), `corner` — правый нижний угол, два смещения и `z_index` — «не записано», а `aria_label` — `""`.

## Геометрия: математика углов принадлежит таблице стилей

Угол — это один атрибут `data-corner` на `div.hk-floating-layer` плюс необязательные пользовательские свойства `--hk-float-offset-x` / `--hk-float-offset-y`. Сами внутренние отступы (`max(var(--space-14), env(safe-area-inset-*))` плюс смещение хоста) живут в таблице стилей — оба рантайма компилируют **одну и ту же** поставляемую `HkFloatingLayer.scss`, поэтому угол разрешается одинаково. Помощник Rust `floating_layer_geometry(corner)` формулирует этот контракт, не выводя его заново: к какому краю вьюпорта привязана каждая ось и относительно какой переменной safe-area берётся максимум для её отступа.

Сам слой прозрачен для жестов (`pointer-events: none` у таблицы стилей); виджеты внутри ловят свои указатели. Правило таблицы стилей `> .hk-fab { position: static }` означает, что плавающий fab передаёт свою привязку ко вьюпорту этому слою — именно на это и опирается `HkFab layer="top"`.

```hikari tsx
import { HkFloatingLayer } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stage: CSSProperties = {
  position: "relative",
  height: "220px",
  border: "1px dashed #a1a1aa",
  borderRadius: "8px",
};

export default () => (
  <div style={stage}>
    <HkFloatingLayer ariaLabel="Page tools" offsetX="12px" offsetY="12px">
      <button type="button">Edit</button>
    </HkFloatingLayer>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "border:1px dashed #a1a1aa;border-radius:8px;height:220px",
        FloatingLayer {
            aria_label: "Page tools".to_string(),
            offset_x: Some("12px".to_string()),
            offset_y: Some("12px".to_string()),
            children: rsx! {
                button { "type": "button", "Edit" }
            },
        }
    }
}
```

Обе карточки объявляют один и тот же слой; то, *куда* он садится, различается по построению. Карточка TSX телепортирует его в `<body>` и прикрепляет к живому вьюпорту, поэтому он полностью выходит из пунктирной сцены. Карточка Rust сохраняет точный контракт DOM — `div.hk-floating-layer[data-corner="bottom-right"]` с `role="group"` и `aria-label="Page tools"`, с инлайновыми `--hk-float-offset-x:12px;--hk-float-offset-y:12px` — но рендерит **на месте**, поэтому в снимке его обрезает собственная рамка пунктирной сцены.

> **Пробел в Rust — нет Teleport.** Vue телепортирует в `document.body`, поэтому никакой трансформированный предок или предок с `contain` не может перепривязать или обрезать фиксированный слой. У формы Rust нет шва для Teleport: она рендерит там, где написана, и позволяет `position: fixed` таблицы стилей сделать подъём. Держи её вне трансформированных предков (то же отличие документируют зеркала `Modal` и `Drawer`).

## Полоса: z, уступка и четыре угла

Во Vue `z-index` слоя берётся из живого менеджера всплывающих окон: он регистрируется как вид `"tooltip"` — неблокирующий, без заголовка, без блокировки прокрутки, без канала закрытия по внешнему клику — поэтому полоса выводится из реестра, а не из магической константы, и два слоя в одном углу укладываются по порядку открытия. Внутри этой полосы подсказка, зарегистрированная позже, рисуется выше этого оформления; библиотека не «чинит» это магическим z, и в коде так и сказано.

У формы Rust менеджера нет. Три следствия, каждое — намеренное отличие:

- `z_index` — это переопределение полосы. Не заданный сохраняет запасное значение таблицы стилей `var(--hk-overlay-z-popup, 200)`; заданный записывается как `--hk-float-z`.
- `yield_to_windows` читает флаг, которым **владеет хост**: Vue спрашивает у менеджера `hasLiveWindow`, зеркало берёт `windows_open` у хоста и гейтит через чистую функцию `floating_layer_visible(open, yield_to_windows, windows_open)` — `open && !(yield && windows_open)`.
- Скрытый или уступивший слой не рендерит **вообще ничего** (`empty_vnode()`), ровно как `return null` во Vue.

```hikari tsx
import { HkFloatingLayer } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stage: CSSProperties = { position: "relative", height: "200px" };

export default () => (
  <div style={stage}>
    <HkFloatingLayer ariaLabel="Top-left tools" corner="top-left">
      <button type="button">Align</button>
    </HkFloatingLayer>
    <HkFloatingLayer ariaLabel="Bottom-left tools" corner="bottom-left" yieldToWindows>
      <button type="button">Zoom</button>
    </HkFloatingLayer>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:24px;align-items:flex-start",
        div { style: "border:1px dashed #a1a1aa;width:180px;height:160px",
            FloatingLayer {
                aria_label: "Top-left tools".to_string(),
                corner: FloatingCorner::TopLeft,
                children: rsx! {
                    button { "type": "button", "Align" }
                },
            }
        }
        div { style: "border:1px dashed #a1a1aa;width:180px;height:160px",
            FloatingLayer {
                aria_label: "Bottom-left tools".to_string(),
                corner: FloatingCorner::BottomLeft,
                z_index: Some(1200),
                children: rsx! {
                    button { "type": "button", "Zoom" }
                },
            }
        }
    }
}
```

Две карточки — это одни и те же два угла. Карточка Rust передаёт `z_index: Some(1200)`, потому что полосу решает именно хост без менеджера всплывающих окон; карточка TSX оставляет это реестру. Только рантайм Vue знает, открыто ли окно, поэтому `yieldToWindows` нельзя показать ни в одной из статичных карточек: карточка TSX стартует видимой и уступает в момент открытия модального окна; карточка Rust передала бы `yield_to_windows: true, windows_open: true`, чтобы нарисовать *ничего* — состояние, которому снимок не может придать смысла, поэтому оно и не стало одним из примеров.

`[D]` Vue регистрирует слой в менеджере всплывающих окон под **видом `"tooltip"`**, то есть в той же полосе, которую занимает пузырь по наведению. Он также помещает слой в `readHkRuntime("popupManager")`. Rust-зеркало нигде не регистрируется — полосой владеет хост (`z_index`), и любой отладочный список обязан перечислять слой сам.

> **Заметка об исходном коде (Rust).** `FloatingLayerProps::children` — обязательное поле без значения по умолчанию, поэтому каждое место вызова в Rust обязано написать `children:` (оба примера выше так и делают). Этим ничего не скрывается — `Popover` и `Tooltip` объявляют своё так же.

<!-- api:start -->
## API

### Vue

**Свойства**

| Имя | Тип | По умолчанию | Обязательный |
| --- | --- | --- | --- |
| `open` | `Boolean` | `true` | — |
| `corner` | `String as PropType<FloatCorner>` | `"bottom-right"` | — |
| `offsetX` | `String` | `undefined` | — |
| `offsetY` | `String` | `undefined` | — |
| `ariaLabel` | `String` | `""` | — |
| `yieldToWindows` | `Boolean` | `false` | — |

### Rust

**Свойства** — `FloatingLayer`

| Свойство | Тип | По умолчанию | Описание |
| --- | --- | --- | --- |
| `open` | `bool` | `true` | Controlled open state (Vue: `open`, default TRUE — this surface is chrome that is shown unless the host hides it). |
| `corner` | `FloatingCorner` | `FloatingCorner::BottomRight` | — |
| `offset_x` | `Option<String>` | `None` | `--hk-float-offset-x` (Vue: `offsetX`, any CSS length; unset = 0). |
| `offset_y` | `Option<String>` | `None` | `--hk-float-offset-y` (Vue: `offsetY`, any CSS length; unset = 0). |
| `aria_label` | `String` | `""` | Accessible group name for the chrome (Vue: `ariaLabel`); empty drops both `role` and `aria-label`, like Vue's `undefined`. |
| `yield_to_windows` | `bool` | `false` | Yield the screen while any window is open (Vue: `yieldToWindows`). |
| `windows_open` | `bool` | `false` | HOST-OWNED "a window / dialog is open" flag (Vue: the popup manager's live window registry, which this release does not have). |
| `z_index` | `Option<i32>` | `None` | `--hk-float-z` band override (Vue: the manager's tooltip band; unset keeps the sheet fallback `var(--hk-overlay-z-popup, 200)`). |
| `children` | `Element` | `(empty)` | The chrome widgets (Vue: the default slot). |

<!-- api:end -->

## Доступность

- `ariaLabel` — это вся доступная идентичность слоя: непустое значение выдаёт `role="group"` **и** `aria-label` на обёрточном div; пустое значение (по умолчанию) не выдаёт ни того, ни другого. Всегда называй слой, который держит больше одного элемента управления; чисто декоративный слой должен оставаться без имени.
- Обёртка — `pointer-events: none`, поэтому она никогда не перехватывает клик, нацеленный на страницу за ней. Это также значит, что виджет внутри достижим только через собственную область попадания — не рассчитывай на дорожку вокруг него.
- **Пока модальное окно открыто, это оформление остаётся достижимым указателем, но не клавиатурой** (Vue): удержанием Tab владеет ловушка фокуса модального окна. Это постоянный компромисс плавающего оформления, и ретрансляция фокуса в исходном коде Vue явно вне области. Если странице нужно, чтобы циферблат был доступен под модальным окном, его должно экспонировать модальное окно, а не слой. У слоя Rust управления фокусом нет вовсе, поэтому порядок табуляции в любом случае принадлежит хосту.
- Когда `yieldToWindows` включён, слой, исчезающий при открытом окне, уносит с собой свои элементы управления из порядка табуляции. Любое действие, ставшее так недостижимым, должно быть достижимо и из самого окна — скажи об этом в интерфейсе окна, а не слоя.
- `[D]` Vue регистрирует слой в менеджере всплывающих окон как запись *полосы подсказок*, что также помещает его в `readHkRuntime("popupManager")`. Rust-зеркало нигде не регистрируется; хост, перечисляющий открытые поверхности для отладки, обязан перечислить эту сам.
- `[D]` Слой Vue **сохраняет** своё место в полосе, пока уступает, и освобождает его только на `open: false`; `hasLiveWindow` опрашивается при рендере. У Rust-зеркала нет места, которое можно сохранять — `floating_layer_visible(open, yield_to_windows, windows_open)` — чистая функция, которую хост может вызвать где угодно, в том числе вне компонента, чтобы задать тот же вопрос.

## Связанные компоненты

- [Fab](./fab.md) — кнопка, которая на стороне Vue потребляет этот слой через `layer="top"`.
- [Modal](./modal.md) — окно, которое этот слой спроектирован переживать.
- [Drawer](./drawer.md) — та же задача на боковом краю; он не плавает над стеком.
- [Popover](./popover.md) — привязанная поверхность, для содержимого, которое принадлежит триггеру, а не странице.
