---
title: Сетка плиток действия
icon: layout-grid
component:
  layer: layer3
  group: window-desktop
  order: 155
  vue: HkActionTileGrid
---

# ActionTileGrid

`HkActionTileGrid` — сетка плиток действия: нажимаемые кнопки с иконкой над меткой и необязательным описанием для разовых удалённых действий вроде «переключить ориентацию», «показать все окна» и «показать рабочий стол». Она не хранит состояние выбора: каждое нажатие отправляет `action(item)`, а работу выполняет хост.

- Используйте её для группы разовых команд на удалённой поверхности, разложенных в фиксированной или адаптивной CSS-сетке.
- Это не сетка выбора: ни одна плитка не остаётся выбранной, и галочка не рисуется. Для выбора значения из множества используйте `HkSelectionGrid`; для добавления или перетаскивания элементов — [AddTile](./add-tile.md).
- Этот компонент **только Vue** — Rust-зеркала у него нет.

## Импорт

```tsx
import { HkActionTileGrid, type HkActionTileItem } from "@celestia-island/hikari";
```

`HkActionTileGrid` принимает `items` (обязательно), `label` (обязательно), `columns` (`2`, `3` или `4`, по умолчанию `2`), `minItemWidth` и `dense` (по умолчанию `false`) и отправляет `action(item)`.

## Живой пример

Каждая плитка сообщает свой элемент при нажатии; хост решает, означает это фиксацию ориентации, действие узла или что-то ещё.

```hikari tsx
import { HkActionTileGrid, type HkActionTileItem } from "@celestia-island/hikari";
import { ref } from "vue";

const items: HkActionTileItem[] = [
  { key: "rotate", label: "Switch orientation", description: "Lock landscape" },
  { key: "windows", label: "Show all windows" },
  { key: "desktop", label: "Show desktop", tone: "danger" },
  { key: "lock", label: "Lock screen", disabled: true },
];
const log = ref<string[]>([]);

export default () => (
  <div>
    <HkActionTileGrid
      label="Remote actions"
      items={items}
      columns={2}
      onAction={(item: HkActionTileItem) => {
        log.value = [...log.value, item.label].slice(-4);
      }}
    />
    <p>{log.value.join(" · ") || "No action yet."}</p>
  </div>
);
```

Отключённая плитка **Lock screen** видна, но не нажимается, а плитка **Show desktop** в тоне danger отправляет событие как остальные.

## Вёрстка и поведение

Каждая плитка — полноширинная `button.hk-action-tile` с иконкой над меткой и необязательным описанием под ней. `columns` задаёт фиксированную CSS-сетку из `2`, `3` или `4` равных дорожек; задав `minItemWidth`, вы переключаетесь на адаптивные дорожки, каждая не уже этой ширины (с потолком в ширину контейнера), и это важнее `columns`. `dense` ужимает отступы и зазоры. Ниже 640px фиксированные сетки из 3 и 4 колонок сворачиваются до двух колонок, а ниже 420px любая фиксированная сетка сворачивается до одной колонки.

`disabled` элемента передаётся в нативный атрибут кнопки и подавляет `action`. `tone: "danger"` красит плитку существующими danger-токенами и не добавляет новых цветов; поле `icon` принимает компонент или VNode Vue и отрисовывается с `aria-hidden`.

<!-- api:start -->
## API

### Vue

**Свойства**

| Имя | Тип | По умолчанию | Обязательный |
| --- | --- | --- | --- |
| `items` | `Array as PropType<HkActionTileItem[]>` | — | ✓ |
| `columns` | `Number as PropType<ActionTileGridColumns>` | `2` | — |
| `minItemWidth` | `Number` | `undefined` | — |
| `label` | `String` | — | ✓ |
| `dense` | `Boolean` | `false` | — |

**События**

| Событие | Полезная нагрузка |
| --- | --- |
| `action` | `HkActionTileItem` |

<!-- api:end -->

## Доступность

- Корень — `role="group"` с именем из обязательного `label`; эту строку локализует хост.
- Каждая плитка — нативная `<button type="button">` с меткой в качестве доступного имени, поэтому фокус, порядок Tab и активация Enter/Пробел приходят из платформы.
- Обёртка иконки имеет `aria-hidden`, поэтому вспомогательные технологии читают метку один раз, без дублирующего имени иконки.
- Сетка не выставляет `aria-pressed` и состояние выбора: это действия, а не переключатели. Отключённая плитка использует нативный атрибут `disabled` и не отправляет `action`.

## Связанные компоненты

- [ShortcutBar](./shortcut-bar.md) — полоса чипов сочетаний над удалённой клавиатурой.
- [AddTile](./add-tile.md) — пунктирная плитка добавления и перетаскивания для роста списка.
- [SectionCard](./section-card.md) — обёртка секции, которая обычно группирует ряд плиток действия.
