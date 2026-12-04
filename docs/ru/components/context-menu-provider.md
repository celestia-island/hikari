---
title: ContextMenuProvider Провайдер контекстного меню
icon: square-dashed-mouse-pointer
component:
  layer: layer2
  group: popovers
  order: 130
  vue: HkContextMenuProvider
  rust: ContextMenuProvider
---

# ContextMenuProvider Провайдер контекстного меню

`HkContextMenuProvider` — монтируемый один раз хост контекстного меню приложения. Оберни в него приложение, и каждый правый клик (или долгое нажатие), который никто не перехватил, превращается в меню в точке указателя; провайдер рендерит поддерево приложения плюс ровно **одну** поверхность меню и больше ничего.

- Используй его один раз, ближе к корню приложения. Меню для отдельной строки — не его задача: элемент, у которого должно быть собственное меню, привязывает его локально (в Vue — `useContextMenuTrigger()`), а провайдер остаётся единственной поверхностью, на которую приходят все эти запросы.
- Это **хост, а не меню**: строки, уровни, каскадные подменю и мобильная нижняя панель принадлежат меню, которое он принимает. На стороне Vue это меню — `HkMenu` (вариант popup); на стороне Rust грамматика меню — это слот содержимого хоста, поскольку у `HkMenu` нет Rust-зеркала. Собственный вклад провайдера состоит из трёх вещей — состояния, геометрии указателя и двух путей закрытия.
- Сравни с [Popover](./popover.md) (панель, привязанная к триггеру) и [SelectPanel](./select-panel.md) (выпадающий список поля выбора): у этой поверхности **нет собственного триггера** — она открывается там, где был указатель, поэтому «снаружи» для неё — *всё* остальное.

## Импорт

```tsx
import { HkContextMenuProvider } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // ContextMenuProvider, ContextMenuViewport, ContextMenuPlacement,
                                   // context_menu_placement, context_menu_position_style,
                                   // context_menu_surface_shown, CONTEXT_MENU_HOST_CLASS,
                                   // CONTEXT_MENU_PANEL_CLASS, CONTEXT_MENU_OFFSET_PX
use hikari_components::prelude::*; // ContextMenuProviderProps, rsx!, VNode, Element, EventHandler
```

Rust-форма — `ContextMenuProvider(ContextMenuProviderProps { … })`; поддерево приложения — `children: Element` (слот по умолчанию), а меню — `menu: Option<Element>`. Внутри `rsx!` поддерево приложения можно записать прямо как дочерние элементы компонента. В закрытом состоянии — или в открытом без `menu` — провайдер рендерит поддерево приложения и больше ничего.

## Квадрант определяет, куда оно растёт

Меню открывается **в сторону от ближайших к указателю краёв**: `bottom-start` в верхней левой половине, `bottom-end` в верхней правой, `top-start` в нижней левой, `top-end` в нижней правой. Половины делят *вьюпорт поповера* — окно за вычетом полосы оформления приложения, зарезервированной хостом (`popupViewportRect()` в Vue), — так что меню, открытое над зарезервированной полосой десктопной оболочки, растёт в доступное пространство, а не под неё. Если вьюпорта нет вовсе (нет DOM в Vue; нет свойства `viewport` в Rust), ответ — `bottom-start`.

Геометрия панели — это общая геометрия панели выбора, применённая к **якорю нулевого размера в точке указателя** (`pointAnchor` в Vue, прямоугольник `width: 0, height: 0` в Rust), со смещением якоря по умолчанию 6px у `HkMenu` в Vue. Именно поэтому контекстное меню располагается ровно там же, где расположился бы любой другой поповер семейства, а не в неких особых координатах.

```hikari tsx
import { HkContextMenuProvider } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { height: "220px", border: "1px solid #e4e4e7", borderRadius: "8px" };

export default () => (
  <div style={frame}>
    <HkContextMenuProvider>
      <div>Right-click anywhere in this card.</div>
    </HkContextMenuProvider>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "height:220px;border:1px solid #e4e4e7;border-radius:8px",
        ContextMenuProvider {
            open: true,
            x: 120.0,
            y: 96.0,
            viewport: Some(ContextMenuViewport { x: 0.0, y: 0.0, width: 720.0, height: 420.0 }),
            title: "Row actions".to_string(),
            menu: Some(rsx! {
                div { class: "hk-menu-level", "role": "menu",
                    button { class: "hk-menu-row", "type": "button",
                        Icon {
                            icon: MdiIcon::ContentCopy,
                            size: 14,
                        }
                        span { "Copy" }
                    }
                    button { class: "hk-menu-row", "type": "button",
                        Icon {
                            icon: MdiIcon::Pencil,
                            size: 14,
                        }
                        span { "Rename" }
                    }
                }
            }),
            on_close: Some(event_handler(move |()| {})),
            main { "Right-click anywhere in this card." }
        }
    }
}
```

Две карточки — **не** одна и та же картинка, и это честное сравнение. Карточка TSX — настоящая вещь: провайдер на стороне Vue не рендерит никакой поверхности, пока не придёт запрос, поэтому его статическое состояние — это голое поддерево приложения — щёлкни правой кнопкой по карточке, и меню появится в точке указателя. У карточки Rust нет канала запросов (нет `provide`/`inject`, нет `useContextMenu`), поэтому её состояние *и есть* свойства: `open` + `x`/`y` + `viewport` + `menu` статически рисуют открытую поверхность, здесь — меню `bottom-start` на 6px ниже указателя в точке (120, 96) — `left:120px;top:102px` — со строками, которые хост написал сам (глиф через `Icon` крейта, затем подпись).

> **Замечание о снимке.** Поверхность Rust — это `div.hk-select-popout-host[data-side][data-align]` (канва HkSelectPanel, компилируемая зеркалом `Select` — у этого компонента нет собственной таблицы стилей), оборачивающая `div.hk-select-popout[aria-label]`, а затем `menu` хоста. Vue рендерит ту же грамматику через `HkMenu` + `HkSelectPanel`. На стороне Rust ничего не телепортируется, поэтому поверхность рисуется там, где она записана.

## Управляемый запрос и два пути закрытия

Vue держит `open`, `request` и `menuEpoch` в ref-ах и отдаёт `open(request)` / `close()` через `provide(CONTEXT_MENU_KEY)`. Каждое открытие увеличивает эпоху, что **перемонтирует** экземпляр `HkMenu`: заменяющее меню начинает с чистых уровней каскада, чистого back-guard и без подменю под указателем, не состязаясь в планировщике с переключателем «закрыть, затем открыть».

У Rust-зеркала нет ни состояния компонента на экземпляр, ни канала provide/inject, поэтому оно полностью **управляемое**: хост владеет `open`, триггер передаёт `x`/`y` (плюс необязательный `viewport`), `title` и содержимое `menu`, а запрос на закрытие слышит через `on_close`. Ничего не хранится. Два канала закрытия — Escape на панели и клик вне поверхности; оба вызывают одного и того же писателя, ровно один раз на каждое открытие.

```hikari tsx
import { HkContextMenuProvider } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { height: "200px", border: "1px solid #e4e4e7", borderRadius: "8px" };

export default () => (
  <div style={frame}>
    <HkContextMenuProvider defaults>
      <div>Right-click: the built-in clipboard menu claims editable targets.</div>
    </HkContextMenuProvider>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "height:200px;border:1px solid #e4e4e7;border-radius:8px",
        ContextMenuProvider {
            open: true,
            x: 400.0,
            y: 320.0,
            viewport: Some(ContextMenuViewport { x: 0.0, y: 0.0, width: 720.0, height: 420.0 }),
            title: "Cell actions".to_string(),
            menu: Some(rsx! {
                div { class: "hk-menu-level", "role": "menu",
                    button { class: "hk-menu-row", "type": "button", "Copy cell" }
                }
            }),
            on_close: Some(event_handler(move |()| {})),
            main { "Right-click a cell." }
        }
    }
}
```

Нижняя половина того же вьюпорта 720×420 — это два других квадранта. Указатель карточки Rust в точке (400, 320) попадает ниже вертикальной середины, поэтому меню растёт **вверх** — `data-side="top" data-align="start"` — а это как раз то, что не может показать первый пример. Карточка TSX идёт другим путём: `defaults` устанавливает общеприложенческий режим (слушатель `contextmenu` на уровне окна, который уступает привязкам на уровне элементов, опрашивает зарегистрированных контрибьюторов — встроенное меню буфера обмена перехватывает редактируемые цели — и подавляет платформенное меню везде остальном).

> **Пробел в Rust — нет режима по умолчанию.** На стороне Rust нет ни свойства `defaults`, ни аналога `registerContextMenuDefault(...)`: зеркало рендерит то, что ему передал хост, и никогда не слушает окно. Rust-приложение, которому нужно «правый клик всегда наш», само подключает слушатель `contextmenu` и передаёт запрос внутрь.

`[D]` **Нет эпохи, нет состояния экземпляра.** Перемонтирование по `menuEpoch` в Vue существует, чтобы новое меню начинало с чистой страницы; Rust-зеркало вовсе не рендерит состояние экземпляра меню (уровень и строки — это содержимое хоста), так что сбрасывать нечего — и нет ничего, что *сбросило* бы каскадное меню хоста между двумя открытиями. Rust-хост, реализующий каскады, должен сам их очищать при повторном открытии.

`[D]` Запрос на открытие **без содержимого** в Rust ничего не рисует (`context_menu_surface_shown(open, has_menu)` — это условие допуска, экспортированное для хостов, которые хотят его спросить). Закрытый `HkMenu` Vue тоже не монтирует поверхность, но *открытый* запрос Vue с пустым массивом `items` всё равно рисует рамку пустого уровня. Если две стороны должны выглядеть одинаково при вырожденном запросе, хост фильтрует запрос, прежде чем передать его вниз.

> **Дефект исходного кода (Rust).** `title` становится `aria-label` панели (`aria-label={title}`, отбрасывается, когда пуст), но панель **не несёт `role="menu"`** — эта роль и строки внутри неё принадлежат элементу `menu` хоста. Rust-хост, забывший про роль, поставляет поповер без метки с фокусируемыми кнопками внутри; сторона Vue получает роль от `HkMenu`. Строка `role="menu"` в примере выше — не необязательное украшение.

> **Дефект исходного кода (Vue).** `close(announce)` задокументирован как вызывающий `onClose` «ровно один раз на открытие», а одноразовый флаг `justSelected` существует, чтобы не дать замыкающему `update:open(false)` от выделения вызвать его второй раз. Этот флаг — **один-единственный логический флаг, общий для всего провайдера**, и `onSelect` выставляет его, одновременно обнуляя `request`; меню, которое обработчик выделения открывает за это время, наследует устаревший флаг, и его собственное закрытие тогда проглатывается вообще без какого-либо хука. У Rust-зеркала ровно один писатель закрытия (Escape и внешний клик оба вызывают `on_close`), поэтому оно не может воспроизвести ни двойной вызов, ни пропущенный — поэтому Vue-приложению, открывающему меню из `onSelect` или `onClose`, не следует считать этот хук надёжным сигналом «закрыто без выделения».

<!-- api:start -->
## API

### Vue

**Свойства**

| Имя | Тип | По умолчанию | Обязательный |
| --- | --- | --- | --- |
| `defaults` | `Boolean` | `false` | — |

### Rust

**Свойства** — `ContextMenuProvider`

| Свойство | Тип | По умолчанию | Описание |
| --- | --- | --- | --- |
| `open` | `bool` | `false` | Controlled menu state (Vue: the provider's own `open` ref). |
| `x` | `f64` | `0.0` | Pointer client X of the request (Vue: `request.x`). |
| `y` | `f64` | `0.0` | Pointer client Y of the request (Vue: `request.y`). |
| `viewport` | `Option<ContextMenuViewport>` | `None` | The popup viewport the quadrant halves split (Vue: `popupViewportRect()`); `None` resolves to `bottom-start` like Vue does without a DOM. |
| `title` | `String` | `""` | Accessible name of the menu surface (Vue: `request.title`; empty drops the attribute). |
| `on_close` | `Option<EventHandler<()>>` | `None` | Close request (Escape, a click outside the menu, or the host's own dismissal paths). |
| `menu` | `Option<Element>` | `None` | The menu content — the level/rows (`div.hk-menu-level[role=menu]` …) the host supplies, since `HkMenu` is not mirrored in this wave. |
| `children` | `Element` | `(empty)` | The app subtree the provider wraps (Vue: the default slot). |

<!-- api:end -->

## Доступность

- Поверхность получает имя от `title` (`aria-label`), а **роль меню — это роль хоста**: ставь `role="menu"` на уровень и `role="menuitem"` на строки. На стороне Rust ничего не передаёт эту роль вниз из провайдера; на стороне Vue она приходит от `HkMenu`.
- Escape закрывает меню **с панели**, поэтому панель должна держать фокус, чтобы клавиша до неё дошла. `HkSelectPanel` в Vue фокусируется при открытии; Rust-зеркало — нет — хост должен при открытии переместить фокус в меню и вернуть его элементу, который меню открыл.
- Обе стороны закрывают по внешнему `click` (в Vue `HkMenu` устанавливает слушатель `document` `click` в фазе перехвата; щит в Rust слушает клик на странице). Поэтому нажатие, начатое внутри меню и отпущенное снаружи, **не** закрывает его ни на одной из сторон.
- Правый клик доступен не каждому пользователю. Всё, что предлагает контекстное меню, должно быть достижимо и через видимый элемент управления (кнопка меню в конце строки, панель инструментов). Контекстное меню — ускоритель, никогда не единственный путь.
- Пользователи клавиатуры попадают в контекстное меню через Shift+F10 / клавишу контекстного меню, что вызывает `contextmenu` на сфокусированном элементе — режим по умолчанию Vue (`defaults`) уже это маршрутизирует; Rust-хост должен обработать клавишу сам.
- `[D]` `HkMenu` в Vue ниже 768px открывает нижнюю панель на всю ширину с back guard. У провайдера Rust **нет панели**: поповер рендерится на любой ширине. Хост, которому нужна грамматика панели, монтирует её сам.
- `[D]` У Rust-зеркала нет ни автоматического переворачивания, ни каскада, ни навигации по строкам с клавиатуры — это контракты времени выполнения `HkSelectPanel` / `HkMenu` (измеренные рамки, панели на каждый уровень, слушатели на документе). Квадрант на обеих сторонах — лишь *предпочтение*: в Vue панель потом всё равно перевернётся, если выбранная сторона не может её вместить; в Rust этого не делает ничто.

## Связанные компоненты

- [Popover](./popover.md) — привязанная поверхность для содержимого, которое держится на триггере.
- [SelectPanel](./select-panel.md) — канва выпадающего списка, которую заимствует эта поверхность (`hk-select-popout*`), и геометрия панели, которую она привязывает к точке указателя.
- [PopupSelect](./popup-select.md) — селектор формы поля, когда «меню» выбирает значение, а не выполняет действие.
- [FloatingLayer](./floating-layer.md) — оформление, которое должно пережить окна; на этой странице ничего не плавает над модальным окном.
