---
title: WindowedItem Элемент оконного списка
icon: frame
component:
  layer: layer2
  group: tables-lists
  order: 100
  vue: HkWindowedItem
  rust: WindowedItem
---

# WindowedItem Элемент оконного списка

`HkWindowedItem` — это один элемент виртуализированного списка: обёртка, которая либо рендерит своё содержимое (когда элемент находится внутри окна прокрутки), либо занимает **место** элемента без его содержимого (когда он снаружи). Именно в этом и весь фокус — длина прокрутки никогда не схлопывается, когда содержимое покидает окно, поэтому полоса прокрутки не дёргается и страница не перекомпоновывается, пока пользователь перетаскивает, — а сама обёртка в обоих случаях невидима, так что её можно использовать с любой разметкой элемента внутри.

- Обёртка рендерит **один** элемент. Список, его корень прокрутки и то, какие элементы существуют, — дело хоста; этот компонент лишь отвечает на вопрос "должен ли этот элемент прямо сейчас рисовать своих детей".
- Во Vue ответ приходит из контекста окна прокрутки и собственной геометрии элемента. В Rust ответ — это свойство `in_window`, которое вы передаёте, а та же арифметика экспортирована как чистые функции. Эта асимметрия — тема третьего раздела.
- Список, который **растёт** по мере того, как пользователь доходит до низа, — это [InfiniteTail](./infinite-tail.md), а не этот: хвост добавляет реальные строки и никогда не подменяет содержимое. У оконного списка фиксированная длина, на которой можно положиться полосе прокрутки.
- Контейнер, публикующий контекст окна прокрутки во Vue, — это [ScrollContainer](./scroll-container.md) в его режиме `windowed`.

## Импорт

```tsx
import { HkWindowedItem } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // WindowedItem, windowed_item_in_buffer
use hikari_components::prelude::*; // WindowedItemProps, rsx!, VNode
```

Rust-форма — обычная функция, `WindowedItem(WindowedItemProps { … })`; внутри `rsx!` элементная форма — `WindowedItem { … }`, и любое свойство можно опустить, кроме `children`, чьё собственное `Default` — пустой элемент. Vue-шное `as` в Rust называется `tag` — `as` является ключевым словом Rust, и другие зеркала применяют то же переименование, — а `itemKey`, `estimatedHeight`, `overscanScreens` становятся `item_key`, `estimated_height`, `overscan_screens`.

## Две ветви: реальное содержимое и зарезервированная рамка

Корневой элемент всегда несёт два data-атрибута: `data-state` (`"real"` или `"placeholder"`) и `data-windowed-key` (идентичность элемента, отсутствует, если хост её не дал). Реальная ветвь рендерит слот по умолчанию и **не** несёт инлайнового стиля. Ветвь-заглушка рендерит *отсутствие* слота: вообще без детей, `aria-hidden="true"` и одно инлайновое объявление, резервирующее высоту — `measuredHeight`, когда хост измерил элемент, и `estimatedHeight` (по умолчанию 96), пока нет.

Таблица стилей делает эту рамку инертной и прозрачной: `pointer-events: none` и прозрачный фон, поэтому она не получает нажатий и не рисует поверх поверхности. При этом она остаётся реальной рамкой в раскладке, и именно это делает длину прокрутки стабильной.

`as` (в Rust `tag`) выбирает элемент — по умолчанию `div`, `li` внутри `ul`, `article` для списка статей. Обёртка не добавляет оформления сверх `display: block` и `break-inside: avoid`, поэтому вся визуальная структура принадлежит собственной разметке элемента.

```hikari tsx
import { HkWindowedItem } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stack: CSSProperties = { display: "grid", gap: "8px", width: "440px" };
const card: CSSProperties = { padding: "12px 16px", border: "1px solid rgba(127,127,127,0.3)", borderRadius: "8px" };
const note: CSSProperties = { margin: "0", color: "#8a929e", fontSize: "12px" };

export default () => (
  <div style={stack}>
    <HkWindowedItem itemKey="row-7">
      <div style={card}>row-7 — inside the window, so its content is drawn.</div>
    </HkWindowedItem>
    <p style={note}>
      A placeholder arm carries the same height and no content at all.
    </p>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:8px;width:440px",
        WindowedItem {
            item_key: Some("row-7".to_string()),
            span { class: "row-body", "row-7 — inside the window, so its content is drawn." }
        }
        p { style: "margin:0;color:#8a929e;font-size:12px", "A placeholder arm carries the same height and no content at all." }
    }
}
```

Вне контекста окна прокрутки обёртка всегда принимает реальную ветвь — Vue трактует отсутствующий контекст как "не с чем сравнивать", а `in_window: None` у зеркала на Rust означает то же самое, — поэтому голый `HkWindowedItem` сам по себе является обычной обёрткой. Вот почему первый пример рендерится точно так же, как элемент без обёртки.

## Кто решает, что такое окно

Во Vue обёртка решает сама — но только внутри контекста окна прокрутки, который страница публикует, помещая список в контейнер прокрутки `windowed`. При монтировании она читает этот контекст (корень прокрутки и запас хода по умолчанию), судит, находится ли элемент в пределах одного экрана запаса хода от корня, используя отрисованный прямоугольник против `clientHeight` — масштабируя буфер на отрисованный масштаб корня, потому что увеличенный или масштабированный корень делает прямоугольники больше выложенной высоты, — а затем поддерживает ответ актуальным через `IntersectionObserver`, чей `root` — корень прокрутки, а `rootMargin` — запас хода — в процентах от собственной рамки корня сверху и снизу, `Math.round(overscan * 100)%`, так что он масштабируется вместе с контейнером, а не предполагает высоту экрана. Когда элемент возвращается, он заново измеряет высоту, чтобы зарезервированная рамка соответствовала реальной.

Запас хода разрешается так: `overscanScreens` у элемента, затем значение из контекста, затем один экран. Арифметика масштабирования и строка отступа экспортированы зеркалом на Rust как `windowed_item_overscan_scale` / `windowed_item_in_buffer` и `windowed_item_root_margin`, поэтому хост со своим наблюдателем воспроизводит вердикт точно.

Зеркало на Rust не может выполнить ни одну из половин — у vdom нет жизненного цикла DOM, — поэтому принадлежность окну — это **управляемое свойство**: `in_window: Some(true)` рендерит реальную ветвь, `Some(false)` — зарезервированную рамку, а `None` — реальную ветвь безусловно (случай Vue без контекста). `measured_height` также является свойством, хранящим последнее положительное измерение хоста; зеркало его не ограничивает, потому что ограничение молча расходилось бы с высотой, которую резервирует рамка.

```hikari tsx
import { HkWindowedItem } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stack: CSSProperties = { display: "grid", gap: "8px", width: "440px" };

export default () => (
  <div style={stack}>
    <HkWindowedItem itemKey="row-6" as="li" estimatedHeight={120}>
      <div>row-6 — the estimate reserves 120px until the item is measured.</div>
    </HkWindowedItem>
    <HkWindowedItem itemKey="row-8" as="li" estimatedHeight={120} overscanScreens={2}>
      <div>row-8 — a wider overscan keeps it mounted two screens away.</div>
    </HkWindowedItem>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:8px;width:440px",
        WindowedItem {
            item_key: Some("row-6".to_string()),
            tag: "li".to_string(),
            estimated_height: 120.0,
            div { "row-6 — the estimate reserves 120px until the item is measured." }
        }
        WindowedItem {
            item_key: Some("row-8".to_string()),
            tag: "li".to_string(),
            estimated_height: 120.0,
            overscan_screens: Some(2.0),
            div { "row-8 — a wider overscan keeps it mounted two screens away." }
        }
    }
}
```

`overscanScreens` — единственное свойство зеркала, которое никогда не доходит до DOM: это число, которое потребляет собственный наблюдатель хоста — и `windowed_item_in_buffer`. Во Vue оно вместо этого попадает в отступ наблюдателя. Оба примера выше разрешаются в реальную ветвь (у зеркала по умолчанию `in_window: None`), потому что именно эту ветвь может показать статический рендер.

## Неподвижный кадр

Оконный список определяется движением: строки покидают окно по мере прокрутки пользователем, а их рамки остаются позади. У снимка нет ни прокрутки, ни вьюпорта относительно хвоста, ни наблюдателя, поэтому **каждый пример на этой странице рендерит свою реальную ветвь** — ветвь-заглушка — единственное, что не может продемонстрировать статический рендер. Чтобы увидеть зарезервированную рамку на снимке, явно задайте `in_window: Some(false)` в Rust (или смонтируйте Vue-компонент без контейнера прокрутки `windowed` и примите реальную ветвь); атрибуты — `data-state="placeholder"`, `aria-hidden="true"` и одно объявление `height:`.

**[D]** Для этого и существуют два свойства только для зеркала: `offset_top` проставляет `top:{V}px` рядом с зарезервированной высотой для хоста, который позиционирует оконные строки абсолютно — Vue оставляет позиционирование целиком потоку хоста, и этот файл не может его выдумать. При `offset_top: None` атрибут стиля побайтово совпадает с Vue. А `class` — это написание зеркала для класса, который Vue объединяет с корнем автоматически, добавляемое после `hk-windowed-item`.

Элементы оконного списка — забота хоста: этот компонент рендерит один элемент, а цикл, ключи и общая длина — дело страницы. Провайдер окна прокрутки на стороне Vue, который публикует режим `windowed` у [ScrollContainer](./scroll-container.md), не имеет аналога в Rust: там корень прокрутки принадлежит хосту, а запас хода приходит свойством на каждом элементе.

<!-- api:start -->
## API

### Vue

**Свойства**

| Имя | Тип | По умолчанию | Обязательный |
| --- | --- | --- | --- |
| `itemKey` | `String` | `undefined` | — |
| `estimatedHeight` | `Number` | `96` | — |
| `overscanScreens` | <code>Number as PropType&lt;number &#124; null&gt;</code> | `null` | — |
| `as` | `String` | `"div"` | — |

### Rust

**Свойства** — `WindowedItem`

| Свойство | Тип | По умолчанию | Описание |
| --- | --- | --- | --- |
| `item_key` | `Option<String>` | `None` | The item's identity, stamped as `data-windowed-key` (Vue: `itemKey`; absent when the host has no key). |
| `estimated_height` | `f64` | `96.0` | Height reserved by the placeholder before the item is measured, in px (Vue: `estimatedHeight`, default 96). |
| `overscan_screens` | `Option<f64>` | `None` | The window buffer in screens (Vue: `overscanScreens`, default `null`). |
| `tag` | `String` | `"div".to_string()` | Host element tag (Vue `as`, default `div`). |
| `in_window` | `Option<bool>` | `None` | CONTROLLED window membership (Vue: `inWindow` + the presence of the scroll-window context). |
| `measured_height` | `Option<f64>` | `None` | The host's last measured height, in px (Vue: `measuredHeight`). |
| `offset_top` | `Option<f64>` | `None` | &#91;D&#93; Mirror-only: the item's `top` offset in px for an absolutely positioned windowed row (Vue leaves positioning to the host's flow). |
| `class` | `String` | `""` | Extra class appended to the root (Vue merges the fallthrough class). |
| `children` | `Element` | `(empty)` | The item's content (Vue: the default slot). |

<!-- api:end -->

## Доступность

- Реальная ветвь — это обычное содержимое без собственной роли, поэтому семантика элемента определяется тем элементом, который называет `as`, и тем, что хост кладёт внутрь. `ul` из обёрток с `as="li"` — настоящий список; стопка `div` из них — нет.
- Ветвь-заглушка имеет `aria-hidden="true"` и инертна для указателя: экранный диктор никогда не встречает пустую рамку, и указатель никогда по ней не нажимает. Зарезервированная высота — только раскладка: вспомогательным технологиям не сообщается, как далеко вниз по списку находится пользователь, и это правильно, поскольку содержимого там нет.
- Ничто здесь не управляет фокусом. Прокрутка элемента за пределы окна удаляет его содержимое из DOM, поэтому элемент, в котором находится сфокусированный элемент, нельзя отпускать — держите сфокусированный элемент внутри запаса хода или переведите фокус на стабильный элемент управления до того, как окно пройдёт мимо него.
- У заглушки нет доступного имени и роли живой области; список, который хочет объявить "показаны строки с 21 по 40", говорит это своим собственным статусным текстом, а не через эти обёртки.
- Поскольку заглушка где только возможно резервирует измеренную высоту, а не оценочную, полоса прокрутки, которой управляет пользователь клавиатуры или экранного диктора, остаётся стабильной — сильно ошибочная оценка превращает прокрутку в скачок, а это проблема удобства прежде, чем проблема внешнего вида.

## Связанные компоненты

- [InfiniteTail](./infinite-tail.md) — список, который растёт реальными строками, со скелетон-заглушками и финальной заметкой.
- [ScrollContainer](./scroll-container.md) — контейнер, который публикует контекст окна прокрутки во Vue; его `mode="windowed"` и `overscanScreens` — это то, что читает эта обёртка.
- [CardList](./card-list.md) — невиртуализированная поверхность списка, для списков, достаточно коротких, чтобы отдавать их целиком.
- [Skeleton](./skeleton.md) — атом-заглушка, когда резервирование должно выглядеть как загрузка, а не как пустое место.
- [Table](./table.md) — табличный собрат, когда оконные данные — это столбцы, а не столбец элементов.
