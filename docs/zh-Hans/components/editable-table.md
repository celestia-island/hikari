---
title: 可编辑表格
icon: table-properties
component:
  layer: layer2
  group: tables-lists
  order: 20
  vue: HkEditableTable
---

# EditableTable 可编辑表格

`HkEditableTable` 是**构建在** [HkTable](./table.md) 之上的内联编辑外壳：网格、列头节奏、行悬停、分组色带、滚动登记以及每一处结构 / 无障碍决定都留在那一个组件里，这层外壳只在其上加可编辑的那一层——哪个插槽渲染单元格、删除能力放在哪里、每行一条校验行，以及网格下方的加行色带。因此对 `HkTable` 内部的改动会自动惠及可编辑网格，而不是把它们分叉出去。

它**仅限 Vue**——没有 Rust 孪生，所以本页没有 `hikari rust` 围栏；镜像家族不携带网格的第二套实现，可编辑的 Rust 宿主把编辑器组合进自己的单元格，或者以只读方式使用 [Table](./table.md)。

它是完全**受控**的：这层外壳从不改动 `rows`，也从不改动任何行对象。它发出意图（`add`、`remove(row, index)`），由宿主施加到自己的响应式数组上；校验是外壳在每次渲染时调用的一个纯函数。这正是撤销栈、服务端草稿与未保存改动守卫得以可能的前提——也正是为什么编辑一个单元格是*你的*编辑器向*你的*数据发出事件，外壳只提供位置与无障碍接线。

- 当行是只读的、工作内容是浏览或批量选择时，直接用 [HkTable](./table.md)——它还携带这层外壳刻意不再暴露的功能（排序、拖拽、选择）。
- 当每条记录读作一行「标题 / 副标题 / 尾部控件」比读作一片列更好时，用 [HkCardList](./card-list.md)。
- 这里的添加 / 删除能力是裸图标按钮；页面级的「创建」动作应当放在页面外壳的 [HkButton](./button.md) 里。

## 导入

```tsx
import {
  HkEditableTable,
  type HkEditableColumn,
  type HkEditableCellSlotProps,
  type HkEditableRowErrorSlotProps,
} from "@celestia-island/hikari";
```

## 列、行与插槽契约

列形状是 `HkTable` 的删减副本：`key`、`title`，以及可选的 `width`、`align` 与 `headerLabel`（纯字形列的屏幕阅读器名称）。排序、拖拽与选择标志不再暴露——外壳不会转发它们。

网格的单元格来自**插槽对**，每个列 key 一对：

- `cell-<key>`——该列的**展示**。省略时，外壳让 `HkTable` 把 `row[key]` 当文本渲染。
- `edit-<key>`——**编辑器**：宿主拥有的任意元素（自己的 input、自己的 select，或一个朴素的 `contenteditable`）。**表格处于启用状态时**编辑器优先于展示插槽；设了 `disabled` 后外壳退回展示插槽，所以一个 `disabled` 标志就能把整个网格变成可读的只读网格，宿主不必重新配置任何插槽。
- `row-error`——给不合法行的一条消息行。

两个单元格插槽收到相同的载荷 `{ row, value, index, error, errorId, disabled }`。`index` 是从 0 开始的**显示**位置（与外壳自己查找行时用的索引相同），`error` 是该行的消息或 `null`，`errorId` 是渲染出的错误行的 id——行干净时为 `null`，于是编辑器只在确实有东西可读时才把它绑到 `aria-describedby`。

`rowKey` 必填：它既是网格各 key 的行身份，也是错误行的行身份。`rowKey` 字段缺失的行回退到它的显示序号，与 `HkTable` 完全一致。

单元格以插槽给出，而插槽函数把列当作它的对象键，所以名字要写成带引号的键：`v-slots={{ "edit-name": … }}`。若某一列既没有 `cell-<key>` 也没有 `edit-<key>`，该列保持 `HkTable` 自己的文本单元格。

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

那张卡片上有两处细节值得读出：第二行以一个空名字开始，所以在任何人碰它**之前**它的消息行就已经在网格下方了——既有行上的必填字段从第一帧起就是不合法，这正是默认消息行要点出是哪一行（「Row 2: …」）的原因。另外 `canRemove` 在只剩一行时返回 `false`，于是最后一行的垃圾桶按钮渲染为禁用，而不是消失。

## 校验行与只读开关

`validate(row, rows)` 在**每次渲染时对每一行**调用，从不跨改动缓存：就地改动了嵌套字段的宿主（`row.email` 上的 `v-model`）仍然拿到新鲜的消息，因为数组身份才是真相。返回 `null`、空字符串或非字符串都算干净；其余一律不合法。

外壳掌管消息*去哪里*、*带哪些 id*，而不掌管措辞。每个不合法行都会在网格下方一个 polite 实时区域里得到一条 `<li>`，以行身份为 key，并打上作为 `errorId` 交给单元格的那个 id；默认文本是本地化的「Row N: message」（从 1 起算，所以第一行是 "Row 1"），`row-error` 插槽用宿主自己的文案替换它。删除按钮的包装器还会为该行带上 `data-row-invalid`，以便样式表给尾部单元格染色——网格本身不画不合法行。

`disabled` 是整张网格的一个开关：每个编辑器插槽退回它的展示插槽，删除按钮与添加色带变为惰性，根节点带上 `data-disabled`。不需要重新配置任何插槽。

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

那张网格整条链路都是禁用的，却仍然显示出读者需要的一切：编辑器以其禁用态渲染，`DATABASE_URL` 播报自己的校验行（被 `row-error` 插槽改写），添加色带与删除按钮在场但呈惰性。注意这里行的形状——`value` 正是宿主通常会编辑的那个单元格，所以请让展示插槽与编辑器并存：没有 `cell-value` 的网格在*任何*时候都会退回把 `row[key]` 当作普通的 HkTable 文本，而这个回退会丢掉展示插槽添加的任何格式。

## 添加、删除与尾部列

`canAdd` 在网格下方渲染标准添加动词——24px ghost 加号纯图标按钮（可访问名来自 addLabel），按下时发出不带载荷的 `add`，由宿主追加自己的草稿行。`canRemove` 是一道**逐行闸门**：只要提供了它，就会渲染出一个合成的尾部列（宽 48px、右对齐、带仅供屏幕阅读器的「Row actions」表头），并且每一行都会得到一颗 ghost 垃圾桶按钮，除非闸门对该行返回 `false`。删除按钮在整张表禁用时也被禁用，它会阻止事件传播，好让 `HkTable` 的复制层与行处理器永远看不到这次按下，并以它所渲染的那一行为参数发出 `remove(row, index)`——宿主可以按身份过滤，而不必信任索引。

`addLabel`、`emptyText`、`caption` 与默认字符串都经由本库的 i18n 表（`hikari::editableTable.*`）本地化；传 `emptyText` 就是让网格给出比「No rows yet」更具体文案的方式。

第三个示例还展示了外壳自己的生命周期：空网格保留它的列头，所以空状态是一个单元格，而不是一块空白表面。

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

空卡片仍然有它的列头与说明文字；按下添加色带会落下一条草稿行，其空标签立刻引发校验行，而没有 `canRemove` 闸门时网格根本没有尾部列——删除能力是可选的，不是默认。

<!-- api:start -->
## API

### Vue

**属性**

| 名称 | 类型 | 默认值 | 必填 |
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

**事件**

| 事件 | 载荷 |
| --- | --- |
| `add` | — |
| `remove` | `Record<string, unknown>, number` |

<!-- api:end -->

## 无障碍

- 网格是 `HkTable`，所以它的语义就是表格的语义：真正的 `<table>`、一个 `<thead>`、逐列的表头，以及作为表格名称的仅供屏幕阅读器的 `caption`。空网格仍然渲染它的表头行加上「无行」单元格，外壳用 `emptyText` 而不是 HkTable 自己的默认值填充它。
- 每个不合法行的消息是网格下方 `aria-live="polite"` 区域里的一个 `<li>`，各自携带作为 `errorId` 交给单元格插槽的生成 id。把这个 id 绑到编辑器的 `aria-describedby`，屏幕阅读器用户就会随字段一起听到消息，而不只是离开字段之后才听到。行干净时该 id 为 `null`，所以要有条件地绑定。
- 尾部删除按钮的可访问名是「`Remove row` + 从 1 起算的行号」，尾部列的表头单元格把「Row actions」作为它的 `aria-label`（没有可见文字）——删除能力在两个方向上都获得了名称。
- 添加动词是标准的 24px ghost 加号纯图标按钮，由 `addLabel` 命名（默认是本地化的「Add row」），所以它在自然的 Tab 顺序里排在网格之后、可到达，并播报自己添加的是什么。
- `disabled` 不是纯视觉状态：编辑器不再存在（展示插槽接手），删除按钮带原生 `disabled` 属性并退出 Tab 顺序，添加按钮同样如此。不要用禁用整张网格来表达「这一行暂时不可编辑」——用那一行自己的编辑器状态。

## 相关组件

- [HkTable](./table.md)——这层外壳所组合的网格；排序、拖拽、选择与行操作都在那里。
- [HkInput](./input.md)——大多数单元格使用的编辑器，自带 label / hint / error 接线。
- [HkButton](./button.md)——页面级的创建动作，添加色带并不是它。
- [HkCardList](./card-list.md)——读作行比读作列更顺的记录，改用行形状的那种替代方案。
