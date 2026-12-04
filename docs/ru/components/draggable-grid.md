---
title: DraggableGrid Перетаскиваемая сетка
icon: grid-3x2
component:
  layer: layer2
  group: tables-lists
  order: 90
  vue: HkDraggableGrid
  rust: DraggableGrid
---

# DraggableGrid Перетаскиваемая сетка

`HkDraggableGrid` — переупорядочиваемая сетка: строки ячеек, каждая ячейка — ручка плюс тело, и при нажатии с перемещением ячейка встаёт в реальный слот ячейки, в слот добавления какой-либо строки или в фантомную строку после последней. Как и его списковый собрат, компонент владеет жестом и разметкой, а массив принадлежит хосту — `reorder(from, to)` сообщает адреса, но никогда не изменённую сетку.

- Используйте его, когда объекты составляют мозаику, которую пользователь может переставлять, — плитки дашборда, рамки галереи, закреплённую доску. Для одной колонки служит список [DraggableList](./draggable-list.md); для сетки, которая никогда не переупорядочивается, — [Masonry](./masonry.md) или [Table](./table.md).
- Строки неровные: `rows` — это `GridItem[][]`, и каждая строка может нести другое количество. Ячейка — это `{ key, … }`, а `key` — идентичность ячейки как в патче, так и в полезной нагрузке перетаскивания.
- **Слот добавления — часть контракта.** Сброс может попасть на одну позицию после последней ячейки строки (строка добавляет в конец) или в фантомную строку после последней реальной строки (новая строка появляется там, где хост решит её поставить).

## Импорт

```tsx
import { HkDraggableGrid, type GridItem } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // DraggableGrid, DraggableGridItem, DraggableGridAddress, DraggableGridDrag, DraggableGridDrop
use hikari_components::prelude::*; // DraggableGridProps, rsx!, VNode
```

Rust-форма — `DraggableGrid(DraggableGridProps { … })`, заполняемая `DraggableGridItem::new(key, content)`, собранными в `Vec<Vec<…>>`. Внутри `rsx!` только два свойства перетаскивания — необязательные флаги — `rows`, `locked_keys` и `class` тоже можно опустить.

## Ячейки, адреса и пространство сброса

Адрес — это `{ row, col }`. **Реальная ячейка** — `col < row_len`; **слот добавления** строки — `col == row_len`; **фантомная строка** — `row == len(rows) && col == 0`. Первые два может породить указатель, третий появляется только после того, как заполненная строка перенаправляет плейсхолдер — строка на пределе ёмкости (`MAX_COLS = 3`), которая не содержит источник, выталкивает плейсхолдер в первый слот следующей строки.

Маркеры: ячейка-источник получает `data-dragging="true"`, а корень несёт `data-dragging=""`; ячейка-плейсхолдер рисует свою левую границу (`data-placeholder="before"`), строка, после которой происходит сброс, рисует правую границу (`data-placeholder-row="after"`), а фантом рендерится как `.hk-draggable-grid-row-phantom` с единственной целевой ячейкой. Каждая строка несёт `data-cols` и пользовательское свойство `--hk-grid-cols` (минимум 1, чтобы пустая строка оставалась различимой).

```hikari tsx
import { HkDraggableGrid, type GridItem } from "@celestia-island/hikari";
import type { GridCellAddress } from "@celestia-island/hikari/components/HkDraggableGrid";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "360px" };
const rows = ref<GridItem[][]>([
  [{ key: "a", title: "CPU" }, { key: "b", title: "Memory" }, { key: "c", title: "Disk" }],
  [{ key: "d", title: "Latency" }, { key: "e", title: "Errors", locked: true }],
]);

function move(from: GridCellAddress, to: GridCellAddress) {
  const next = rows.value.map((cells) => cells.slice());
  const [moved] = next[from.row].splice(from.col, 1);
  while (next.length <= to.row) next.push([]);
  next[to.row].splice(Math.min(to.col, next[to.row].length), 0, moved);
  rows.value = next.filter((cells, index) => cells.length > 0 || index < 2);
}

export default () => (
  <div style={frame}>
    <HkDraggableGrid
      rows={rows.value}
      lockedKeys={["e"]}
      onReorder={(from: GridCellAddress, to: GridCellAddress) => { move(from, to); }}
    >
      {{
        cell: ({ item }: { item: GridItem }) => <span>{String(item.title)}</span>,
      }}
    </HkDraggableGrid>
  </div>
);
```

```hikari rust
fn cell(key: &str, title: &str) -> DraggableGridItem {
    DraggableGridItem::new(key, rsx! { span { "{title}" } })
}

rsx! {
    div { style: "width:360px",
        DraggableGrid {
            rows: vec![
                vec![cell("a", "CPU"), cell("b", "Memory"), cell("c", "Disk")],
                vec![cell("d", "Latency"), cell("e", "Errors")],
            ],
            locked_keys: vec!["e".to_string()],
        }
    }
}
```

**Перетаскивание не может выполняться в снимке.** Сдвиньте TSX-ячейку мышью: плейсхолдер следует за указателем, слот добавления в конце строки достижим, а сброс доходит до `reorder`. Rust-карточка рендерит ту же сетку в устоявшемся виде; её свойства вместо этого описывают кадр посреди перетаскивания (следующий раздел), и ничто в `rsx!` не запускает жест.

## Rust-форма: адреса из ключей, состояние из свойств

Перетаскивание в зеркале — это `dragging_key` (ключ ячейки, разрешаемый в его первый адрес в порядке строк) плюс `placeholder` (`DraggableGridAddress`). Если `placeholder` не задан, сохраняется адрес источника — значение Vue на момент нажатия. `on_drag_start` срабатывает при нажатии на ячейку и сообщает `DraggableGridDrag { from, key }`; `on_drag_over` сообщает ячейку, в которую вошёл указатель; `on_drop` сообщает `DraggableGridDrop { from, to }` — ту же пару, что выдаёт `reorder` во Vue, — а `on_drag_end` закрывает жест.

Всё, что Vue измеряет, здесь является арифметикой: `draggable_grid_row_for` идёт по серединам строк, `draggable_grid_col_for` идёт по серединам ячеек строки и откатывается к слоту добавления (`cell_mids.len()`), `draggable_grid_full_row_redirect` переносит правило ёмкости, а `draggable_grid_address_in_bounds` отсекает плейсхолдер, переданный хостом, прежде чем тот сможет стать целью сброса. Призрак, захват указателя, деление на масштаб и планирование кадров — забота хоста: зеркало регистрирует правила таблицы стилей для `div.hk-draggable-grid-ghost`, но не рендерит сам узел.

```hikari tsx
import { HkDraggableGrid, type GridItem } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "360px" };
const rows: GridItem[][] = [
  [{ key: "a", title: "CPU" }, { key: "b", title: "Memory" }, { key: "c", title: "Disk" }],
  [{ key: "d", title: "Latency" }],
];

export default () => (
  <div style={frame}>
    <HkDraggableGrid rows={rows}>
      {{ cell: ({ item }: { item: GridItem }) => <span>{String(item.title)}</span> }}
    </HkDraggableGrid>
  </div>
);
```

```hikari rust
fn cell(key: &str, title: &str) -> DraggableGridItem {
    DraggableGridItem::new(key, rsx! { span { "{title}" } })
}

rsx! {
    div { style: "width:360px",
        div { style: "display:grid;gap:16px",
            DraggableGrid {
                rows: vec![
                    vec![cell("a", "CPU"), cell("b", "Memory"), cell("c", "Disk")],
                    vec![cell("d", "Latency")],
                ],
            }
            DraggableGrid {
                rows: vec![
                    vec![cell("a", "CPU"), cell("b", "Memory"), cell("c", "Disk")],
                    vec![cell("d", "Latency")],
                ],
                dragging_key: Some("a".to_string()),
                placeholder: Some(DraggableGridAddress::new(2, 0)),
            }
        }
    }
}
```

Вторая Rust-сетка — это фантомная строка в раскрытом состоянии: плейсхолдер стоит на `(2, 0)` — за двумя реальными строками — поэтому `.hk-draggable-grid-row-phantom` рендерится под сеткой. Ни одно свойство TSX не может запросить этот кадр; TSX-карточка достигает его только перетаскиванием за последнюю строку.

## Заполнение, слот добавления и геометрические помощники

Строки заполняются по количеству ячеек: строка из трёх, двух, одной — неровную форму строите вы, а `--hk-grid-cols` в таблице стилей честно задаёт растяжение каждой строки. Слот добавления — допустимая цель сброса, но **не ячейка**, поэтому хосту, который выравнивает сетку в плоский вид для линейного API, следует использовать `draggable_grid_linear_index` (возвращает `None` для слота) и `draggable_grid_address_at` (обратную к нему функцию на тех же неровных строках), а не угадывать шаг.

```hikari tsx
import { HkDraggableGrid, type GridItem } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "320px" };
const rows: GridItem[][] = [
  [{ key: "a", title: "A" }],
  [{ key: "b", title: "B", locked: true }, { key: "c", title: "C" }, { key: "d", title: "D" }],
  [],
  [{ key: "e", title: "E" }],
];

export default () => (
  <div style={frame}>
    <HkDraggableGrid rows={rows}>
      {{ cell: ({ item }: { item: GridItem }) => <span>{String(item.title)}</span> }}
    </HkDraggableGrid>
  </div>
);
```

```hikari rust
fn cell(key: &str, title: &str) -> DraggableGridItem {
    DraggableGridItem::new(key, rsx! { span { "{title}" } })
}

rsx! {
    div { style: "width:320px",
        DraggableGrid {
            rows: vec![
                vec![cell("a", "A")],
                vec![cell("b", "B"), cell("c", "C"), cell("d", "D")],
                vec![],
                vec![cell("e", "E")],
            ],
            locked_keys: vec!["b".to_string()],
        }
    }
}
```

Пустая строка всё равно занимает одну колонку (`draggable_grid_col_count`), чтобы её маркер вставки и `flex-basis` сохраняли строку читаемой; у пустой строки также нет линейного индекса, поэтому `draggable_grid_address_at(&[[], [a]], 0)` равно `(1, 0)`. Слот `handle` заменяет ручку в каждой ячейке, а `class` добавляется к корню. Выбора оси здесь нет — у сетки их две.

<!-- api:start -->
## API

### Vue

**Свойства**

| Имя | Тип | По умолчанию | Обязательный |
| --- | --- | --- | --- |
| `rows` | `Array as PropType<GridItem[][]>` | — | ✓ |
| `lockedKeys` | `Array as PropType<string[]>` | `() => []` | — |

**События**

| Событие | Полезная нагрузка |
| --- | --- |
| `reorder` | `GridCellAddress, GridCellAddress` |

### Rust

**Свойства** — `DraggableGrid`

| Свойство | Тип | По умолчанию | Описание |
| --- | --- | --- | --- |
| `rows` | `Vec<Vec<DraggableGridItem>>` | `[]` | The rows of cells, in render order (Vue: `rows`, required). |
| `locked_keys` | `Vec<String>` | `[]` | Cell keys that may not start a drag (Vue: `lockedKeys`). |
| `dragging_key` | `Option<String>` | `None` | CONTROLLED: the key of the cell being dragged (Vue: `drag.from`). |
| `placeholder` | `Option<DraggableGridAddress>` | `None` | CONTROLLED: the placeholder slot (Vue: `drag.placeholder`). |
| `handle` | `Option<Element>` | `None` | Custom grip glyph (Vue: the `handle` slot, one glyph for every row). |
| `class` | `String` | `""` | Extra class appended to the root (Vue merges the fallthrough class). |
| `on_drag_start` | `Option<EventHandler<DraggableGridDrag>>` | `None` | Fires when a press starts a drag candidate (Vue: `onPointerDown`). |
| `on_drag_over` | `Option<EventHandler<DraggableGridAddress>>` | `None` | Fires with the cell the pointer entered (Vue: the recomputed placeholder). |
| `on_drop` | `Option<EventHandler<DraggableGridDrop>>` | `None` | Fires with Vue's `reorder(from, to)` payload when the drop is real. |
| `on_drag_end` | `Option<EventHandler<DraggableGridDrag>>` | `None` | Fires when a drag is released (Vue: `drag.value = null`). |

<!-- api:end -->

## Доступность

- Сетка — **чисто визуальный макет**: ни `role`, ни `aria-label`, а ячейки — обычные `div` с рисунком вместо ручки. Скринридеры видят содержимое ячеек в порядке DOM и больше ничего, поэтому если порядок ячеек несёт смысл, отразите его в собственной разметке (вложенный список или подписанные элементы управления), а не полагайтесь на этот компонент.
- Ручка — украшение без роли и без tabindex, а жест переупорядочивания работает только с указателем. Когда переупорядочивание — требование, а не удобство, дайте путь с клавиатуры в содержимом ячейки — кнопки вверх / влево / вправо / вниз, меню «переместить» или выбор порядка по значению.
- Заблокированные ячейки (`lockedKeys`) помечаются только `data-locked` и скрытой ручкой; это состояние не доходит до вспомогательных технологий. Скажите об этом в содержимом самой ячейки или тоже отключите элементы управления клавиатурным перемещением у ячейки.
- Перетаскивание ничего не объявляет — затемнение, границы и фантом визуальны. Если переупорядочивание — часть задачи, объявляйте сброс в live-регионе и удерживайте фокус на элементе управления внутри перемещённой ячейки.
- Фиксация ёмкости строки на трёх — это соглашение о макете, а не семантика: строку, вмещающую больше ячеек, чем `MAX_COLS`, просто нельзя оставить для добавления в следующую строку, и перенаправление фантома для неё никогда не срабатывает.

## Связанные компоненты

- [DraggableList](./draggable-list.md) — собрат с одной колонкой, с маркером блокировки, который список превращает в свёрнутую дорожку ручки.
- [Masonry](./masonry.md) — статичная мозаика, когда плитки никогда не двигаются.
- [Table](./table.md) — контейнер строк для табличных данных.
- [FilterBar](./filter-bar.md) — полоса над доской или списком.
