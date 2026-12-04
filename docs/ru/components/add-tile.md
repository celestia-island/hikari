---
title: AddTile Плитка добавления
icon: square-dashed
component:
  layer: layer1
  group: buttons
  order: 50
  vue: HkAddTile
---

# AddTile Плитка добавления

`HkAddTile` — это пунктирная плитка, приглашающая к действию: пустое состояние списка или панели, строка «добавить ещё» в конце списка, зона сброса файлов. Это один элемент с тремя формами: центрированный блок (по умолчанию), тонкая строка `compact` и зона `droppable`, которая принимает ещё и перетаскивание файлов.

- Основное действие страницы — это [Button](./button.md) или [HkFab](./fab.md); плитка добавления нужна, чтобы прирастить содержимое, которое уже есть на экране.
- Когда добавлять нужно несколько разных вещей и требуется меню, используй кнопку с меню; плитка несёт одно действие.

## Импорт

```tsx
import { HkAddTile } from "@celestia-island/hikari";
```

Этот компонент поставляется только в библиотеке Vue; Rust-зеркала у него нет.

## Пустое состояние

Плитка по умолчанию — это центрированный блок (глиф над подписью), и вся плитка целиком является целью нажатия. `disabled` полностью её отключает.

```hikari tsx
import { HkAddTile } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" };

export default () => (
  <div style={row}>
    <HkAddTile>Add your first source</HkAddTile>
    <HkAddTile disabled>Unavailable in read-only mode</HkAddTile>
  </div>
);
```

## Конец списка

`compact` превращает плитку в тонкую строку, выровненную по началу, которая читается как последний член списка, а не как кнопка, висящая под ним.

```hikari tsx
import { HkAddTile } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const item: CSSProperties = { padding: "8px 12px", border: "1px solid #e4e4e7", borderRadius: "6px" };
const list: CSSProperties = { display: "flex", flexDirection: "column", gap: "8px", maxWidth: "360px" };

export default () => (
  <div style={list}>
    <div style={item}>Field: Title</div>
    <div style={item}>Field: Owner</div>
    <HkAddTile compact>Add another field</HkAddTile>
  </div>
);
```

## Взаимодействие

`click` срабатывает от всей плитки. В примере при каждом нажатии добавляется строка.

```hikari tsx
import { ref } from "vue";
import { HkAddTile } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const item: CSSProperties = { padding: "8px 12px", border: "1px solid #e4e4e7", borderRadius: "6px" };
const list: CSSProperties = { display: "flex", flexDirection: "column", gap: "8px", maxWidth: "360px" };

export default () => {
  const fields = ref(["Title", "Owner"]);
  return (
    <div style={list}>
      {fields.value.map((field, index) => (
        <div key={index} style={item}>
          Field: {field}
        </div>
      ))}
      <HkAddTile
        compact
        onClick={() => {
          fields.value.push(`Field ${fields.value.length + 1}`);
        }}
      >
        Add another field
      </HkAddTile>
    </div>
  );
};
```

## Зона сброса

`droppable` принимает перетаскивание файлов: пока файлы находятся над плиткой, на неё накладывается заливка перетаскивания, а при сбросе с хотя бы одним файлом она эмитит `drop-files` с `File[]` и нативным событием. Сбросы чего-либо, кроме файлов, игнорируются, поэтому событие всегда несёт хотя бы один файл. Что означают файлы, решает хост. Обрати внимание на имя обработчика: событие объявлено как `drop-files`, поэтому в TSX его свойство — `onDrop-files`.

```hikari tsx
import { ref } from "vue";
import { HkAddTile } from "@celestia-island/hikari";

export default () => {
  const names = ref<string[]>([]);
  return (
    <div>
      <HkAddTile
        droppable
        onDrop-files={(files) => {
          names.value = files.map((file) => file.name);
        }}
      >
        Drop files here, or click to browse
      </HkAddTile>
      <p>{names.value.length === 0 ? "No files yet." : `Dropped: ${names.value.join(", ")}`}</p>
    </div>
  );
};
```

<!-- api:start -->
## API

### Vue

**Свойства**

| Имя | Тип | По умолчанию | Обязательный |
| --- | --- | --- | --- |
| `disabled` | `Boolean` | `false` | — |
| `droppable` | `Boolean` | `false` | — |
| `compact` | `Boolean` | `false` | — |
| `icon` | `[Object, Function] as PropType<Component>` | `undefined` | — |

**События**

| Событие | Полезная нагрузка |
| --- | --- |
| `click` | `MouseEvent` |
| `drop-files` | `File[], DragEvent` |

<!-- api:end -->

## Доступность

- Плитка — это настоящий `<button type="button">`: он получает фокус и реагирует на Enter и Space; подпись служит его доступным именем.
- Отключённая плитка отказывает и в перетаскивании, и в нажатиях — она никогда не отменяет `dragover`, поэтому браузер не разрешает сброс.
- `icon` принимает компонент (в стиле lucide); слот `icon` заменяет глиф по умолчанию на любой отрисовываемый узел.

## Связанные компоненты

- [Button](./button.md) — действие, не привязанное к списку.
- [HkFab](./fab.md) — действие «создать» на уровне всей страницы.
