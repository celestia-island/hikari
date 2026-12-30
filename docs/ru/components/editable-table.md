---
title: Редактируемая таблица
icon: table-properties
component:
  layer: layer2
  group: tables-lists
  order: 20
  vue: HkEditableTable
---

# Editable Table Редактируемая таблица

`HkEditableTable` — это оболочка для редактирования на месте, **собранная поверх** [HkTable](./table.md): сетка, ритм заголовка, наведение на строку, полосы секций, регистрация прокрутки и все структурные / решения по доступности остаются в том одном компоненте, а эта оболочка добавляет поверх редактируемый слой — какой слот рендерит ячейку, где находится средство удаления, одна строка валидации на невалидную строку и полоса добавления строки под сеткой. Поэтому изменение внутренностей `HkTable` доходит до редактируемых сеток бесплатно, а не через форк.

Это **только Vue** — Rust-двойника нет, поэтому на этой странице нет ограждений `hikari rust`; семейство зеркал не содержит второй реализации сетки, а редактирующий Rust-хост собирает редакторы в свои ячейки или использует [Table](./table.md) в режиме только чтения.

Он полностью **управляемый**: оболочка никогда не изменяет `rows` и никогда не изменяет объект строки. Он испускает намерение (`add`, `remove(row, index)`), а хост применяет его к своему реактивному массиву; валидация — чистая функция, которую оболочка вызывает при каждом рендере. Именно это делает возможными стеки отмены, серверные черновики и защиту от несохранённых изменений — и поэтому редактирование ячейки — это *твой* редактор, испускающий в *твои* данные, а оболочка лишь предоставляет место и связку для доступности.

- Когда строки только для чтения, а задача — просмотр или массовое выделение, используй [HkTable](./table.md) напрямую: он также несёт возможности, которые эта оболочка намеренно не выносит повторно (сортировка, перетаскивание, выделение).
- Когда каждую запись лучше читать как строку из заголовка / подзаголовка / элементов управления в конце, чем как сетку столбцов, используй [HkCardList](./card-list.md).
- Средства добавления / удаления здесь — голые кнопки-значки; действие «создать» на уровне страницы принадлежит месту в [HkButton](./button.md) в хроме страницы.

## Импорт

```tsx
import {
  HkEditableTable,
  type HkEditableColumn,
  type HkEditableCellSlotProps,
  type HkEditableRowErrorSlotProps,
} from "@celestia-island/hikari";
```

## Столбцы, строки и контракт слотов

Форма столбца — урезанная копия формы `HkTable`: `key`, `title` и, при необходимости, `width`, `align` и `headerLabel` (имя только для скринридера у столбца с глифом). Флаги сортировки, перетаскивания и выделения повторно не выносятся — оболочка их не пробрасывает.

Ячейки сетки приходят из **пар слотов**, по одной паре на ключ столбца:

- `cell-<key>` — **отображение** этого столбца. Если его опустить, оболочка позволяет `HkTable` рендерить `row[key]` как текст.
- `edit-<key>` — **редактор**: любой элемент, принадлежащий хосту (свой input, свой select, обычный `contenteditable`). Редактор выигрывает у слота отображения, **пока таблица включена**; при заданном `disabled` оболочка откатывается к слоту отображения, так что один флаг `disabled` превращает всю сетку в читаемую сетку только для чтения без повторного назначения слотов хостом.
- `row-error` — одна строка сообщения для невалидной строки.

Оба слота ячеек получают одинаковую полезную нагрузку: `{ row, value, index, error, errorId, disabled }`. `index` — позиция **отображения** с отсчётом от 0 (тот же индекс, который оболочка использует для собственного поиска строки), `error` — сообщение этой строки или `null`, а `errorId` — id отрисованной строки ошибки — `null`, когда строка в порядке, поэтому редактор привязывает его к `aria-describedby` только когда есть что читать.

`rowKey` обязателен: это идентичность строки для ключей сетки и для строк ошибок. Строка, у которой отсутствует поле `rowKey`, откатывается к своему индексу отображения — точно так же, как в `HkTable`.

Ячейки задаются слотами, а функция слота получает столбец как ключ объекта, поэтому имя записывается как ключ в кавычках: `v-slots={{ "edit-name": … }}`. Если для столбца нет ни `cell-<key>`, ни `edit-<key>`, этот столбец остаётся собственным текстовым столбцом `HkTable`.

```hikari tsx
import {
  HkEditableTable,
  HkInput,
  type HkEditableCellSlotProps,
  type HkEditableColumn,
} from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

interface Tier {
  id: string;
  name: string;
  price: string;
}

const frame: CSSProperties = { width: "560px" };

const columns: HkEditableColumn[] = [
  { key: "name", title: "Plan" },
  { key: "price", title: "Unit price", align: "right", width: "180px" },
];

const rows = ref<Tier[]>([
  { id: "t-1", name: "Standard", price: "49" },
  { id: "t-2", name: "", price: "12" },
]);

function update(id: string, key: "name" | "price", next: string) {
  rows.value = rows.value.map((row) => (row.id === id ? { ...row, [key]: next } : row));
}

const editor = (key: "name" | "price") =>
  ({ row, value, errorId, disabled }: HkEditableCellSlotProps) => (
    <HkInput
      modelValue={String(value ?? "")}
      disabled={disabled}
      aria-describedby={errorId ?? undefined}
      onUpdate:modelValue={(next: string) => update(String(row.id), key, next)}
    />
  );

const validate = (row: Record<string, unknown>) => {
  const name = String(row.name ?? "").trim();
  const price = String(row.price ?? "").trim();
  if (!name) return "A plan needs a name.";
  if (!price) return "The unit price is required.";
  return null;
};

export default () => (
  <div style={frame}>
    <HkEditableTable
      columns={columns}
      rows={rows.value}
      rowKey="id"
      validate={validate}
      canAdd
      canRemove={() => rows.value.length > 1}
      onAdd={() => {
        rows.value = [...rows.value, { id: `t-${rows.value.length + 1}`, name: "", price: "" }];
      }}
      onRemove={(row: Record<string, unknown>) => {
        rows.value = rows.value.filter((entry) => entry.id !== row.id);
      }}
      v-slots={{ "edit-name": editor("name"), "edit-price": editor("price") }}
    />
  </div>
);
```

Из этой карточки стоит прочитать две детали: вторая строка начинается с пустого имени, поэтому её строка сообщения появляется под сеткой **до** того, как кто-либо её тронул — обязательное поле в уже существующей строке невалидно с первой отрисовки, поэтому строка по умолчанию называет строку ("Row 2: …"). А `canRemove` возвращает `false`, когда остаётся одна строка, поэтому кнопка-корзина последней строки рендерится отключённой, а не исчезает.

## Строки валидации и переключатель режима только для чтения

`validate(row, rows)` вызывается **для каждой строки при каждом рендере** и никогда не кэшируется между изменениями: хост, который изменяет вложенное поле на месте (`v-model` на `row.email`), всё равно получает свежие сообщения, потому что истина — идентичность массива. Возврат `null`, пустой строки или значения, не являющегося строкой, считается чистым; всё остальное невалидно.

Оболочка владеет тем, *куда* попадают сообщения и *какие id* они несут, а не их формулировкой. Каждая невалидная строка получает один `<li>` в вежливом live-регионе под сеткой, с ключом по идентичности строки и с id, переданным ячейкам как `errorId`; текст по умолчанию — локализованный "Row N: message" (с отсчётом от 1, так что первая строка — "Row 1"), а слот `row-error` заменяет его собственным текстом хоста. Обёртка кнопки удаления также несёт `data-row-invalid` для этой строки, чтобы таблица стилей могла подсветить последнюю ячейку — у самой сетки нет отрисовки невалидной строки.

`disabled` — один переключатель для всей сетки: каждый слот редактора откатывается к своему слоту отображения, кнопки удаления и полоса добавления неактивны, а корень несёт `data-disabled`. Ничего не нужно переназначать.

```hikari tsx
import {
  HkEditableTable,
  HkInput,
  type HkEditableCellSlotProps,
  type HkEditableColumn,
} from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "16px", width: "560px" };

const columns: HkEditableColumn[] = [
  { key: "key", title: "Environment variable" },
  { key: "value", title: "Value" },
];

const rows = [
  { id: "v-1", key: "DATABASE_URL", value: "" },
  { id: "v-2", key: "LOG_LEVEL", value: "debug" },
];

const validate = (row: Record<string, unknown>) =>
  String(row.value ?? "").trim() ? null : `${String(row.key)} has no value.`;

const readOnlyEditor = ({ value, errorId }: HkEditableCellSlotProps) => (
  <HkInput modelValue={String(value ?? "")} disabled aria-describedby={errorId ?? undefined} />
);

export default () => (
  <div style={frame}>
    <HkEditableTable
      columns={columns}
      rows={rows}
      rowKey="id"
      validate={validate}
      disabled
      canRemove={() => true}
      canAdd
      v-slots={{
        "edit-key": readOnlyEditor,
        "edit-value": readOnlyEditor,
        "row-error": ({ index, error }: { index: number; error: string }) => (
          <span>{`Line ${index + 1}: ${error}`}</span>
        ),
      }}
    />
  </div>
);
```

Эта сетка отключена целиком, и всё равно показывает всё, что нужно читателю: редакторы рендерятся в отключённом состоянии, `DATABASE_URL` объявляет свою строку валидации (переписанную слотом `row-error`), а полоса добавления и кнопки удаления присутствуют, но неактивны. Заметь форму строк здесь — `value` — это ячейка, которую хост обычно редактирует, поэтому держи слот отображения рядом с редактором: сетка без `cell-value` в *любой* момент откатывается к `row[key]` как к простому тексту HkTable, а этот откат теряет форматирование, которое добавлял слот отображения.

## Добавление, удаление и последний столбец

`canAdd` рисует стандартный глагол добавления под сеткой — призрачную кнопку-иконку плюс 24 px (доступное имя из addLabel); нажатие испускает `add` без полезной нагрузки, и хост добавляет свою черновую строку. `canRemove` — это **условие для каждой строки**: само его наличие рендерит синтетический последний столбец (шириной 48px, с выравниванием вправо, с заголовком "Row actions", видимым только скринридеру), и каждая строка получает призрачную кнопку-корзину, если только условие не вернёт для неё `false`. Кнопка удаления отключается, пока отключена вся таблица, останавливает распространение, чтобы слой копирования `HkTable` и обработчики строк никогда не видели нажатие, и испускает `remove(row, index)` со строкой, для которой была отрисована — хост может фильтровать по идентичности, а не доверять индексу.

`addLabel`, `emptyText`, `caption` и строки по умолчанию локализуются через i18n-таблицу библиотеки (`hikari::editableTable.*`); передача `emptyText` — это способ, которым сетка говорит что-то более конкретное, чем "No rows yet".

Третий образец также показывает собственный жизненный цикл оболочки: пустая сетка сохраняет заголовок, поэтому пустое состояние — это ячейка, а не пустая поверхность.

```hikari tsx
import {
  HkEditableTable,
  HkInput,
  type HkEditableCellSlotProps,
  type HkEditableColumn,
} from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

interface CustomField {
  id: string;
  label: string;
  hint: string;
}

const frame: CSSProperties = { width: "520px" };

const columns: HkEditableColumn[] = [
  { key: "label", title: "Field" },
  { key: "hint", title: "Hint" },
];

const rows = ref<CustomField[]>([]);

function update(id: string, key: "label" | "hint", next: string) {
  rows.value = rows.value.map((row) => (row.id === id ? { ...row, [key]: next } : row));
}

const editor = (key: "label" | "hint") =>
  ({ row, value, errorId, disabled }: HkEditableCellSlotProps) => (
    <HkInput
      modelValue={String(value ?? "")}
      disabled={disabled}
      aria-describedby={errorId ?? undefined}
      onUpdate:modelValue={(next: string) => update(String(row.id), key, next)}
    />
  );

const validate = (row: Record<string, unknown>) =>
  String(row.label ?? "").trim() ? null : "Give the field a label.";

export default () => (
  <div style={frame}>
    <HkEditableTable
      columns={columns}
      rows={rows.value}
      rowKey="id"
      caption="Custom form fields"
      emptyText="No custom field yet"
      canAdd
      validate={validate}
      onAdd={() => {
        rows.value = [...rows.value, { id: `f-${rows.value.length + 1}`, label: "", hint: "" }];
      }}
      onRemove={(row: Record<string, unknown>) => {
        rows.value = rows.value.filter((entry) => entry.id !== row.id);
      }}
      v-slots={{ "edit-label": editor("label"), "edit-hint": editor("hint") }}
    />
  </div>
);
```

Пустая карточка всё ещё имеет заголовок и подпись; нажатие на полосу добавления добавляет черновую строку, чья пустая подпись сразу поднимает строку валидации, а без условия `canRemove` у сетки вообще нет последнего столбца — средство удаления включается явно, а не по умолчанию.

<!-- api:start -->
## API

### Vue

**Свойства**

| Имя | Тип | По умолчанию | Обязательный |
| --- | --- | --- | --- |
| `columns` | `Array as PropType<HkEditableColumn[]>` | — | ✓ |
| `rows` | `Array as PropType<Record<string, unknown>[]>` | `() => [] as Record<string, unknown>[]` | — |
| `rowKey` | `String` | — | ✓ |
| `validate` | <code>Function as PropType&lt; (row: Record&lt;string, unknown&gt;, rows: Record&lt;string, unknown&gt;[]) =&gt; string &#124; null &gt;</code> | `undefined` | — |
| `canAdd` | `Boolean` | `false` | — |
| `canRemove` | `Function as PropType<(row: Record<string, unknown>) => boolean>` | `undefined` | — |
| `addLabel` | `String` | `undefined` | — |
| `emptyText` | `String` | `undefined` | — |
| `caption` | `String` | `undefined` | — |
| `disabled` | `Boolean` | `false` | — |

**События**

| Событие | Полезная нагрузка |
| --- | --- |
| `add` | — |
| `remove` | `Record<string, unknown>, number` |

<!-- api:end -->

## Доступность

- Сетка — это `HkTable`, поэтому её семантика — семантика таблицы: настоящая `<table>` с одним `<thead>`, заголовками столбцов у каждого столбца и `caption`, видимым только скринридеру, как именем таблицы. Пустая сетка всё равно рендерит строку заголовка плюс ячейку "no rows", которую оболочка заполняет `emptyText`, а не значением по умолчанию самой HkTable.
- Сообщение каждой невалидной строки — это `<li>` внутри региона `aria-live="polite"` под сеткой, и каждый несёт сгенерированный id, переданный слотам ячеек как `errorId`. Привяжи этот id к `aria-describedby` редактора, и пользователь скринридера услышит сообщение вместе с полем, а не только после ухода из поля. Для чистой строки id равен `null`, поэтому привязывай его условно.
- У кнопки удаления в конце есть доступное имя «`Remove row` + номер строки с отсчётом от 1», а ячейка заголовка последнего столбца несёт "Row actions" в качестве `aria-label` (без видимого текста) — средство удаления названо в обе стороны.
- Глагол добавления — стандартная призрачная кнопка-иконка плюс 24 px с подписью из `addLabel` (по умолчанию локализовано как "Add row"), поэтому она достижима в естественном порядке Tab после сетки и объявляет то, что добавляет.
- `disabled` — не только визуальное состояние: редакторы исчезают (их место занимают слоты отображения), кнопки удаления несут нативный атрибут `disabled` и выпадают из порядка Tab, кнопка добавления тоже. Не отключай сетку, чтобы выразить «ещё нельзя редактировать» для одной строки, — используй состояние редактора самой строки.

## Связанные компоненты

- [HkTable](./table.md) — сетка, которую составляет эта оболочка; сортировка, перетаскивание, выделение и действия строки живут там.
- [HkInput](./input.md) — редактор, который используют большинство ячеек, со своей связкой подписи / подсказки / ошибки.
- [HkButton](./button.md) — действие создания на уровне страницы, которым полоса добавления не является.
- [HkCardList](./card-list.md) — альтернатива в виде строк для записей, которые лучше читаются как строки, чем как столбцы.
