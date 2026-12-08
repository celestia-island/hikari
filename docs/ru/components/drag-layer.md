---
title: Слой перетаскивания
icon: move
component:
  layer: layer2
  group: tables-lists
  order: 210
  vue: HkDragLayer
  rust: DragLayer
---

# DragLayer

`HkDragLayer` во Vue и `DragLayer` в Rust — один и тот же компонент по обе стороны границы крейта: фиксированный оверлей на весь вьюпорт, который рисуется только пока перетаскивание идёт — плавающая карточка-превью, отцентрированная на указателе, плюс необязательная отцентрированная подсказка "Drop here". Поверхность свойств — одни и те же пять полей в обеих половинах (`dragItem` / `drag_item`, `position`, `isDragging` / `is_dragging`, `showDropZones` / `show_drop_zones`, `class`), и ни одна из половин не владеет жестом: хост вычисляет координаты и флаг и передаёт их внутрь, а слой их рисует.

- Переупорядочиваемый список, который рисует свою обратную связь перетаскивания на месте, — это [HkDraggableList](./draggable-list.md): он владеет нажатием, порогом, призраком и маркером вставки, поэтому плавающая карточка здесь не нужна.
- Сетка, чей сброс попадает в реальный слот ячейки или в строку добавления, — это [HkDraggableGrid](./draggable-grid.md); её контракт маркеров заменяет координаты, которые запрашивает этот слой.
- Когда нужно размещение, а не визуализация перетаскивания, [HkFloatingLayer](./floating-layer.md) — это прозрачная для указателя, закреплённая относительно вьюпорта полоса: та же идея слоёв, но без карточки-превью и без флага перетаскивания.

## Импорт

```tsx
import { HkDragLayer } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // DragLayer, DragItem
use hikari_components::prelude::*; // DragLayerProps, rsx!, VNode
```

Форма в Rust — обычная функция, `DragLayer(DragLayerProps { … })`, и у каждого поля есть значение по умолчанию, поэтому внутри `rsx!` любой prop можно опустить. Форма во Vue принимает те же поля в написании Vue: `dragItem`, `isDragging` и `showDropZones` — это camel-форма `drag_item`, `is_dragging` и `show_drop_zones`, а собственные поля элемента — `id`, `label` и `itemType` против `id`, `label` и `item_type` в Rust.

## Карточка-превью и позиция

При включённом флаге и переданном элементе элемент становится одной карточкой: `label` в первой строке и `itemType` под ним, оба — простой текст кеглем 14px и 12px. Карточка размещается парой `position`, записываемой в узел как `left: {x}px; top: {y}px`, со своим собственным `translate(-50%, -50%)`, поэтому пара — это точка указателя, на которой висит карточка, а не её левый верхний угол. Обе половины записывают координаты дословно — слой никогда не читает указатель, никогда не измеряет строку и ничего не преобразует, поэтому хост, вычисляющий пиксели вьюпорта, передаёт пиксели вьюпорта.

`id` — служебное поле хоста; оно переносится в элементе и никогда не рисуется. Карточка действительно несёт анимацию появления с затуханием и масштабом (150ms), которую снимок ниже показать не может, а живой жест платит её один раз за начало перетаскивания.

```hikari tsx
import { HkDragLayer } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const spot: [number, number] = [420, 180];
const frame: CSSProperties = { display: "grid", gap: "8px", maxWidth: "360px" };

export default () => (
  <div style={frame}>
    <HkDragLayer
      dragItem={{ id: "task-42", label: "Refactor the billing adapter", itemType: "Task" }}
      position={spot}
      isDragging
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:8px;max-width:360px",
        DragLayer {
            drag_item: Some(DragItem {
                id: "task-42".to_string(),
                label: "Refactor the billing adapter".to_string(),
                item_type: "Task".to_string(),
            }),
            position: (420, 180),
            is_dragging: true,
        }
    }
}
```

Карточка — статичный кадр: снимок монтирует слой уже с включённым флагом, поэтому координаты фиксированы и ничто не следует за указателем.

## Подсказка о сбросе

`showDropZones` добавляет второй блок внутри того же оверлея: контейнер зоны на весь встав, содержащий один пунктирный бокс "Drop here", отцентрированный собственным инлайн-стилем, с пунктирной границей основного цвета, лёгким тонированием и правилом наведения. Этот бокс — **подсказка о присутствии, а не цель сброса**: корень оверлея — `pointer-events: none`, поэтому бокс инертен для указателя, и собственное правило `:hover` таблицы стилей никогда не может сработать. Хост, которому нужны настоящие цели сброса, реализует и подключает их вне этого слоя.

Текст подсказки — единственная строка, которая не является prop, и обе половины заполняют её по-разному: Vue читает ключ каталога `hikari::dragLayer.dropHere`, поэтому подсказка следует локали страницы; Rust пишет литерал `"Drop here"`. Передайте переведённую фразу через собственную копию, если сторона Rust должна совпадать, или держите подсказку выключенной и объявляйте допустимую цель сами.

```hikari tsx
import { HkDragLayer } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const spot: [number, number] = [800, 240];
const frame: CSSProperties = { display: "grid", gap: "8px", maxWidth: "360px" };

export default () => (
  <div style={frame}>
    <HkDragLayer
      dragItem={{ id: "asset-7", label: "hero-banner.webp", itemType: "Asset" }}
      position={spot}
      isDragging
      showDropZones
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:8px;max-width:360px",
        DragLayer {
            drag_item: Some(DragItem {
                id: "asset-7".to_string(),
                label: "hero-banner.webp".to_string(),
                item_type: "Asset".to_string(),
            }),
            position: (800, 240),
            is_dragging: true,
            show_drop_zones: true,
        }
    }
}
```

## Переключатель и хук класса

Весь компонент — это условие, причём дважды: `isDragging` управляет оверлеем, а `dragItem` / `showDropZones` — двумя блоками внутри него. Поэтому страница может монтировать слой безусловно и ничего не платить, пока перетаскивание не идёт — Vue возвращает `null`, Rust возвращает `VNode::empty()`, и ни одна из половин не выдаёт обёртку. `class` дописывается в собственный список классов фиксированного корня (`hk-drag-layer`) и является хуком хоста: половина Vue отбрасывает пустую строку вместо того, чтобы её дописать, половина Rust дописывает вместе с ней завершающий пробел, и ни то, ни другое не заметно.

```hikari tsx
import { HkDragLayer } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const spot: [number, number] = [420, 560];
const column: CSSProperties = { display: "grid", gap: "12px", maxWidth: "360px" };
const note: CSSProperties = { fontSize: "12px", opacity: 0.7 };

export default () => (
  <div style={column}>
    <p style={note}>Idle: this instance paints nothing at all.</p>
    <HkDragLayer position={spot} />
    <p style={note}>Live: the same instance with the flag on.</p>
    <HkDragLayer
      class="host-drag-layer"
      dragItem={{ id: "row-9", label: "Quarterly report", itemType: "Document" }}
      position={spot}
      isDragging
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;max-width:360px",
        p { style: "font-size:12px;opacity:0.7", "Idle: this instance paints nothing at all." }
        DragLayer { position: (420, 560) }
        p { style: "font-size:12px;opacity:0.7", "Live: the same instance with the flag on." }
        DragLayer {
            class: "host-drag-layer".to_string(),
            drag_item: Some(DragItem {
                id: "row-9".to_string(),
                label: "Quarterly report".to_string(),
                item_type: "Document".to_string(),
            }),
            position: (420, 560),
            is_dragging: true,
        }
    }
}
```

## Отвязанное превью против обратной связи в поверхности

Пара, заменившая большинство мест вызова этого компонента, рисует свою обратную связь **внутри** исходной поверхности: затухающая строка, край вставки, фантомная строка, управляемые атрибутами `data-dragging` и `data-placeholder` на самих строках. Эти компоненты измеряют середины, а не пиксели, поэтому хост передаёт им индекс, а не пару координат.

Чего более новая пара не даёт странице, так это превью, отвязанного от списка. Если странице оно действительно нужно, вот отгруженная форма для него — и карточка намеренно тонкая: две строки текста и никакой интерактивности, потому что всё интересное в жесте остаётся у хоста. Построенный хостом оверлей, который включает зеркальный класс призрака (`hk-draggable-list-ghost` или `hk-draggable-grid-ghost`), рисуется по тем же правилам таблицы стилей, что и среда выполнения Vue, и является другим поддерживаемым ответом.

```hikari tsx
import { HkDragLayer } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const spot: [number, number] = [820, 560];
const column: CSSProperties = { display: "grid", gap: "6px", maxWidth: "360px" };
const row: CSSProperties = {
  padding: "8px 12px",
  border: "1px solid #d4d4d8",
  borderRadius: "6px",
};
const lifted: CSSProperties = { ...row, opacity: 0.4 };

export default () => (
  <div style={column}>
    <div style={lifted}>Billing adapter</div>
    <div style={row}>Session store</div>
    <div style={row}>Retry policy</div>
    <HkDragLayer
      dragItem={{ id: "row-billing", label: "Billing adapter", itemType: "Row" }}
      position={spot}
      isDragging
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:6px;max-width:360px",
        div { style: "padding:8px 12px;border:1px solid #d4d4d8;border-radius:6px;opacity:0.4", "Billing adapter" }
        div { style: "padding:8px 12px;border:1px solid #d4d4d8;border-radius:6px", "Session store" }
        div { style: "padding:8px 12px;border:1px solid #d4d4d8;border-radius:6px", "Retry policy" }
        DragLayer {
            drag_item: Some(DragItem {
                id: "row-billing".to_string(),
                label: "Billing adapter".to_string(),
                item_type: "Row".to_string(),
            }),
            position: (820, 560),
            is_dragging: true,
        }
    }
}
```

## Доступность

- Оверлей ничего не объявляет. Это фиксированный слой простых `div` и текста без ролей, без live-региона и без фокуса, поэтому пользователь скринридера ничего не узнаёт ни при начале перетаскивания, ни при его завершении.
- Подсказка — декоративный текст внутри слоя с `pointer-events: none`: не кнопка, не фокусируема и не объявляется как цель. Никогда не полагайтесь на неё, чтобы сообщить, что сброс допустим.
- Ни одна из половин не достижима с клавиатуры, а две строки карточки читаются, только если пользователь перейдёт в слой, чего он обычно сделать не может.
- Поскольку жестом владеет хост, доступный путь тоже принадлежит хосту: объявляйте начало перетаскивания и результат сброса в собственном live-регионе и предоставляйте клавиатурную альтернативу (кнопки перемещения, меню переупорядочивания) там, где порядок важен.
- То же ограничение действует и для пары, работающей внутри поверхности — их ручки декоративны, а переупорядочивание доступно только указателю — поэтому переход на них сужает поверхность, но сам по себе не даёт клавиатурного пути.

<!-- api:start -->
## API

### Vue

**Свойства**

| Имя | Тип | По умолчанию | Обязательный |
| --- | --- | --- | --- |
| `dragItem` | <code>Object as PropType&lt;HkDragItem &#124; null&gt;</code> | `null` | — |
| `position` | `Array as unknown as PropType<[number, number]>` | `() => [0, 0]` | — |
| `isDragging` | `Boolean` | `false` | — |
| `showDropZones` | `Boolean` | `false` | — |
| `class` | `String` | `""` | — |

### Rust

**Свойства** — `DragLayer`

| Свойство | Тип | По умолчанию | Описание |
| --- | --- | --- | --- |
| `drag_item` | `Option<DragItem>` | `None` | — |
| `position` | `(i32, i32)` | `(0, 0)` | — |
| `is_dragging` | `bool` | `false` | — |
| `show_drop_zones` | `bool` | `false` | — |
| `class` | `String` | `""` | — |

<!-- api:end -->

## Связанные компоненты

- [HkDraggableList](./draggable-list.md) — текущий переупорядочиваемый список с обратной связью перетаскивания внутри поверхности.
- [HkDraggableGrid](./draggable-grid.md) — текущая переупорядочиваемая сетка со слотом добавления и фантомной строкой.
- [HkFloatingLayer](./floating-layer.md) — прозрачная для указателя, закреплённая относительно вьюпорта полоса хрома, без карточки-превью.
- [HkDragDropTree](./drag-drop-tree.md) — поверхность переупорядочивания дерева в Rust, которая несёт настоящие цели сброса.
