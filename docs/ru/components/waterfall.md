---
title: Waterfall Водопад
icon: gallery-vertical
component:
  layer: layer2
  group: scroll-layout
  order: 90
  vue: HkWaterfall
  rust: Waterfall
---

# Waterfall Водопад

`HkWaterfall` — базовое представление для водопадов карточек, сгруппированных по ведрам: поток элементов, сгруппированный в упорядоченные секции (дневные ведра представления отчётов или истории), каждая секция разложена в независимые колонки, и всё это внутри одной области прокрутки, которой владеет компонент. Это родитель, который делят чат-водопады — он владеет механизмом (разбиение на ведра, колонки, оконная отрисовка, отслеживание активного ведра) и ничем из содержимого, которое приходит через слоты.

- Ограниченный набор карточек, живущий внутри собственной поверхности прокрутки хоста — тело модального окна, секция страницы, — которому нужна только плотная упаковка, — это [HkMasonry](./masonry.md): та же идея колонок, без владения прокруткой, без виртуализации.
- Простой вертикальный список без колонок — `HkCardList`; водопад — для содержимого, чьи карточки различаются по высоте и должны упаковываться, а не полосовать.
- Слоты дока, которые водопад пересылает (`dockTop` / `dockBottom`), принадлежат [HkScrollContainer](./scroll-container.md); док, плавающий над страницей, — [HkDockBar](./dock-bar.md).

## Импорт

```tsx
import { HkWaterfall, type WaterfallBucket, type WaterfallCardSlotProps } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Waterfall, WaterfallBucket, WaterfallItem, WaterfallColumns, waterfall_group_buckets
use hikari_components::prelude::*; // rsx!, VNode
```

Форма Rust — это обычная функция, `Waterfall(WaterfallProps { … })`. Две формы различаются одним структурным образом: Vue принимает плоский поток `items` плюс обратный вызов `bucketOf(item, index)` и группирует его сам, тогда как зеркало Rust принимает секции как данные (`buckets: Vec<WaterfallBucket>`) — хост, у которого всё ещё один плоский поток, разбивает его на ведра через `waterfall_group_buckets`, который читает собственное поле `bucket` каждого элемента и сохраняет порядок первого появления, как map в Vue.

## Вёдра и колонки

Секции порождаются `bucketOf`: он вызывается с элементом и его индексом в **целом** потоке (в отличие от `itemKeyOf`), и ключи сохраняют порядок первого появления. Ключ `null`, `undefined` или `""` попадает в одну и ту же безымянную секцию, а при отсутствии `bucketOf` вовсе список — одна плоская секция. Каждая секция несёт свой ключ в атрибуте `data-*` (по умолчанию `data-waterfall-bucket`), чтобы можно было к ней перепрыгнуть.

`columns` — число или `"auto"`; `"auto"` выводит число из измеренной ширины и `columnMinWidth`. Внутри секции элементы обходятся **от старых к новым**, и каждый падает в текущую самую короткую колонку, поэтому только что добавленный спереди (самый новый) элемент — последний шаг обхода, и ни один более старый элемент не меняет колонку. Секция с меньшим числом карточек, чем колонок, оставляет «пустые» колонки, которые схлопываются до нулевой ширины, вместо того чтобы съесть долю ряда.

```hikari tsx
import { HkWaterfall, HkCard } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

interface Report { id: string; day: string; title: string }

const reports: Report[] = [
  { id: "r3", day: "Today", title: "Nightly export" },
  { id: "r2", day: "Today", title: "Index rebuild" },
  { id: "r1", day: "Yesterday", title: "Backup" },
];

const frame: CSSProperties = { height: "320px", maxWidth: "520px" };

export default () => (
  <div style={frame}>
    <HkWaterfall
      items={reports}
      columns={2}
      bucketOf={(item) => (item as Report).day}
      itemKeyOf={(item) => (item as Report).id}
      ariaLabel="Reports"
      v-slots={{
        bucketHeader: ({ bucketKey }: { bucketKey: string }) => <h3>{bucketKey}</h3>,
        card: ({ item }: { item: unknown }) => (
          <HkCard title={(item as Report).title}>
            <p>Finished with no warnings.</p>
          </HkCard>
        ),
      }}
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "height:320px;max-width:520px",
        Waterfall {
            aria_label: Some("Reports".to_string()),
            columns: WaterfallColumns::Count(2),
            buckets: vec![
                WaterfallBucket {
                    key: "Today".to_string(),
                    header: Some(rsx! { h3 { "Today" } }),
                    items: vec![
                        WaterfallItem { key: "r2".to_string(), bucket: "Today".to_string(), content: rsx! { Card { title: Some("Index rebuild".to_string()), p { "Finished with no warnings." } } } },
                        WaterfallItem { key: "r3".to_string(), bucket: "Today".to_string(), content: rsx! { Card { title: Some("Nightly export".to_string()), p { "Finished with no warnings." } } } },
                    ],
                },
                WaterfallBucket {
                    key: "Yesterday".to_string(),
                    header: Some(rsx! { h3 { "Yesterday" } }),
                    items: vec![
                        WaterfallItem { key: "r1".to_string(), bucket: "Yesterday".to_string(), content: rsx! { Card { title: Some("Backup".to_string()), p { "Finished with no warnings." } } } },
                    ],
                },
            ],
        }
    }
}
```

В обеих формах вторая секция держит одну карточку через две колонки, поэтому её вторая колонка схлопывается, а не оставляет призрачную половинную ширину рядом. В примере Rust завершающая колонка `data-empty` видна в разметке именно поэтому.

## Авто-колонки и рейка

При `columns="auto"` число — `floor(width / columnMinWidth)`, никогда ниже одного; Vue читает эту ширину через `ResizeObserver` на собственном корне, а зеркало Rust принимает её как свойство `width` (0 означает «неизвестно» и даёт одну колонку). Слот `rail` рисуется над скроллером как сосед — на стороне Vue он получает вёдра, активный ключ и функцию `jumpToBucket`, а в зеркале Rust это простой `Option<Element>`, который хост строит из тех же данных; зеркало не поставляет собственного `jumpToBucket` — оно оставляет механизм прокрутки хосту и экспортирует вместо этого чистые функции решений (`waterfall_active_bucket`, `waterfall_back_top_visible`).

Форма Vue ещё и предоставляет `jumpToBucket`, `backToTop`, `getScrollTop`, `refresh` и живые ref `activeBucket` / `backTopVisible`, и испускает `update:activeBucket` / `update:backTopVisible`, чтобы кнопка возврата наверх у потребителя ехала на том же проходе прокрутки, вместо того чтобы добавлять собственный слушатель.

```hikari tsx
import { HkWaterfall, HkCard, HkButton } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { height: "320px", maxWidth: "640px" };

function card(label: string) {
  return (
    <HkCard title={label}>
      <p>Two lines of summary.</p>
      <p>And a second paragraph.</p>
    </HkCard>
  );
}

export default () => (
  <div style={frame}>
    <HkWaterfall
      items={[{ id: "n1" }, { id: "n2" }, { id: "o1" }]}
      columns="auto"
      columnMinWidth={180}
      bucketOf={(item) => ((item as { id: string }).id.startsWith("n") ? "Newest" : "Older")}
      estimatedItemHeight={140}
      ariaLabel="Recent activity"
      v-slots={{
        bucketHeader: ({ bucketKey }: { bucketKey: string }) => <h3>{bucketKey}</h3>,
        rail: () => <div style={{ display: "flex", gap: "6px", paddingBottom: "8px" }}>
          <h3 style={{ margin: 0, fontSize: "12px" }}>Newest</h3>
          <HkButton size="sm" variant="ghost">Jump</HkButton>
        </div>,
        card: ({ item }: { item: unknown }) => card((item as { id: string }).id),
        overlay: () => <HkButton size="sm" variant="secondary">Back to top</HkButton>,
      }}
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "height:320px;max-width:640px",
        Waterfall {
            aria_label: Some("Recent activity".to_string()),
            columns: WaterfallColumns::Auto,
            width: 640.0,
            column_min_width: 180.0,
            buckets: waterfall_group_buckets(&[
                WaterfallItem { key: "n1".to_string(), bucket: "Newest".to_string(), content: rsx! { Card { title: Some("n1".to_string()), p { "Two lines of summary." } } } },
                WaterfallItem { key: "n2".to_string(), bucket: "Newest".to_string(), content: rsx! { Card { title: Some("n2".to_string()), p { "Two lines of summary." } } } },
                WaterfallItem { key: "o1".to_string(), bucket: "Older".to_string(), content: rsx! { Card { title: Some("o1".to_string()), p { "Two lines of summary." } } } },
            ]),
            overlay: Some(rsx! { Button { size: ButtonSize::Sm, variant: ButtonVariant::Secondary, "Back to top" } }),
        }
    }
}
```

## Пустое состояние

Слот `empty` отрисовывается вместо секций, когда вёдер нет вовсе — пустой массив `items` на стороне Vue, пустой вектор `buckets` на стороне Rust. Область прокрутки, рейка и оверлей остаются смонтированными вокруг него, поэтому кнопка возврата наверх или док композера не мерцают вместе с содержимым.

```hikari tsx
import { HkWaterfall, HkEmptyState } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { height: "220px", maxWidth: "480px" };

export default () => (
  <div style={frame}>
    <HkWaterfall
      items={[]}
      ariaLabel="Reports"
      v-slots={{ empty: () => <HkEmptyState title="No reports yet" description="Runs appear here as they finish." /> }}
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "height:220px;max-width:480px",
        Waterfall {
            aria_label: Some("Reports".to_string()),
            buckets: Vec::new(),
            empty: Some(rsx! { EmptyState { title: Some("No reports yet".to_string()), description: Some("Runs appear here as they finish.".to_string()) } }),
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
| `items` | `Array as PropType<readonly unknown[]>` | — | ✓ |
| `bucketOf` | <code>Function as PropType&lt;(item: unknown, index: number) =&gt; string &#124; null &#124; undefined&gt;</code> | `undefined` | — |
| `itemKeyOf` | `Function as PropType<(item: unknown, index: number) => string>` | `undefined` | — |
| `columns` | <code>[Number, String] as PropType&lt;number &#124; "auto"&gt;</code> | `1` | — |
| `columnMinWidth` | `Number` | `320` | — |
| `estimatedItemHeight` | `Number` | `120` | — |
| `estimatedItemHeightOf` | `Function as PropType<(item: unknown, index: number) => number>` | `undefined` | — |
| `overscanScreens` | `Number` | `1` | — |
| `animate` | `Boolean` | `true` | — |
| `activeBucket` | `String` | `undefined` | — |
| `activeThreshold` | `Number` | `24` | — |
| `backTopShow` | `Number` | `undefined` | — |
| `backTopHide` | `Number` | `undefined` | — |
| `sectionAttr` | `String` | `"data-waterfall-bucket"` | — |
| `ariaLabel` | `String` | `undefined` | — |

**События**

| Событие | Полезная нагрузка |
| --- | --- |
| `update:activeBucket` | — |
| `update:backTopVisible` | — |

### Rust

**Свойства** — `Waterfall`

| Свойство | Тип | По умолчанию | Описание |
| --- | --- | --- | --- |
| `buckets` | `Vec<WaterfallBucket>` | `[]` | The sections to render (Vue: `items` + `bucketOf`). |
| `columns` | `WaterfallColumns` | `WaterfallColumns::Count(1)` | Column count, or `Auto` from `width` / `column_min_width`. |
| `column_min_width` | `f64` | `WATERFALL_DEFAULT_COLUMN_MIN_WIDTH (320.0)` | Minimum column width (px) used by `Auto` (Vue: `columnMinWidth`). |
| `width` | `f64` | `0.0` | Container width in px for `Auto` (Vue measures it; 0 = unknown → one column). |
| `section_attr` | `String` | `WATERFALL_DEFAULT_SECTION_ATTR.to_string()` | The `data-*` attribute carrying each section's bucket key (Vue: `sectionAttr`); validated by `waterfall_section_attr`. |
| `aria_label` | `Option<String>` | `None` | Accessible label for the waterfall region (Vue: `ariaLabel`). |
| `rail` | `Option<Element>` | `None` | The `rail` slot, drawn behind the scroller (a timeline mirroring the buckets). |
| `overlay` | `Option<Element>` | `None` | The `overlay` slot (floating affordances such as a back-to-top FAB). |
| `empty` | `Option<Element>` | `None` | The `empty` slot, rendered instead of the sections when there are no buckets. |

<!-- api:end -->

## Доступность

- Регион берёт своё имя из `ariaLabel` (`aria-label` на корне водопада); без него корень — безымянный `div`, поэтому передавай его всякий раз, когда водопад — различимый регион страницы.
- Каждая карточка — содержимое слота хоста, поэтому порядок чтения — порядок отрисовки колонок — размещение от старых к новым значит, что порядок DOM следует за колонками, а не за потоком элементов; карточка, до которой нужно дойти в порядке потока, должна нести собственный заголовок.
- Оконная отрисовка Vue держит смонтированными только экраны вблизи вьюпорта (`overscanScreens`); у зеркала Rust оконной отрисовки нет, и оно монтирует каждую карточку, поэтому очень длинная секция стоит полного DOM на той стороне.
- Программные прыжки читают `prefers-reduced-motion` на стороне Vue и откатываются к мгновенной прокрутке; зеркало Rust экспортирует чистые функции решений для хоста, который владеет собственным элементом прокрутки.

## Связанные компоненты

- [Masonry](./masonry.md) — измеренная упаковка без виртуализации для ограниченных наборов карточек внутри собственной поверхности прокрутки хоста.
- [Card](./card.md) — обычная карточка внутри слота `card`.
- `CardList` — простой одноколоночный список карточек.
- [ScrollContainer](./scroll-container.md) — хост прокрутки, чьи слоты дока водопад пересылает.
