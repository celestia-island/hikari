---
title: FileField 文件字段
icon: file
component:
  layer: layer2
  group: fields
  order: 70
  vue: HkFileField
  rust: FileField
---

# FileField 文件字段

`HkFileField` 是那个看得见的文件输入字段：一段标题、一个带边框的框、一个说明按下它会做什么的触发器（文件加号字形加上占位文案或当前选中项）、选中之后才出现的清除按钮、框下方的消息行，以及在本地模式下它自带的那枚隐藏原生 `<input type="file">`。宿主再也不用自己渲染一个裸文件输入框了

- `modelValue` 是一个已选文件的列表，所以无论只允许一条还是允许多条（`multiple`），这个字段都是同一个形状。每一项都带 `name`，远程模式下还带一个远程 `path`；Vue 的条目在本地选中时还会带上浏览器的 `File`。
- 这个字段只负责**命名**选中的东西，不负责运输它：Vue 把 `File` 对象交给你，FileUpload（旧件，见 [File Upload (legacy)](./file-upload.md)）画的是虚线点击 / 拖放区，而操作员还能手打的那种路径字符串属于 [HkFilePickerField](./file-picker-field.md)。
- 要在远程文件系统上看目录树，用这个字段的远程模式——它会自己挂载 [HkFileBrowserDialog](./file-browser-dialog.md)。

## 导入

```tsx
import { HkFileField, type PickedFile } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // FileField, FileFieldMode, PickedFile
use hikari_components::prelude::*; // rsx!, VNode, EventHandler
```

Rust 形态是一个普通函数 `FileField(FileFieldProps { … })`。在 `rsx!` 里每个 prop 都可以省略，省略的默认值与 Vue 一致：没有选中项、`mode: FileFieldMode::Local`、`multiple: false`。选中项在两侧都是受控的——Vue 发出 `update:modelValue`，镜像调用 `on_files`——而触发器按下是另一条独立通道，在 Rust 里是 `on_pick`。`[D]` 页头记录的差异说得很直白：Vue 自己打开选择器（原生输入的 `click()`，或内部挂载的一个对话框），镜像做不到，所以 Rust 的触发器只上报按下这件事，由宿主去打开它手头的任何选择器。

## 本地模式：原生选择器与选中摘要

在 `local` 模式下，一次按下会调用字段自己那枚 `<input type="file">` 的 `click()`，这个输入由组件收在框内。该输入是 `tabindex="-1"` 且 `aria-hidden="true"` 的，所以辅助技术和 Tab 顺序永远落不到它上面；可见的触发器才是那个可供操作的入口。变更到达时，Vue 把 `input.files` 映射成条目（`name`、`size`、`file`），除非 `multiple` 否则只保留第一个，并重置输入的值，这样连选同一个文件两次也会再次触发。

什么都没选时触发器文字是占位文案，选中之后则是紧凑的摘要：一个名字就原样显示，多个则是 `first +N`。`accept` 直接落到原生输入上——过滤是浏览器自己的，组件本身什么都不筛。

```hikari tsx
import { HkFileField, type PickedFile } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const picked = ref<PickedFile[]>([]);
const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "360px" };

export default () => (
  <div style={column}>
    <HkFileField
      label="Contract"
      accept=".pdf,.docx"
      hint="PDF or Word, one file."
      modelValue={picked.value}
      onUpdate:modelValue={(value: PickedFile[]) => { picked.value = value; }}
    />
    <HkFileField
      label="Attachments"
      multiple
      placeholder="Choose one or more files…"
      modelValue={[
        { name: "invoice.csv" },
        { name: "contract.pdf" },
        { name: "notes.md" },
      ]}
      onUpdate:modelValue={() => {}}
    />
  </div>
);
```

```hikari rust
let picked = vec![
    PickedFile { name: "invoice.csv".to_string(), size: Some(4_096), ..Default::default() },
    PickedFile { name: "contract.pdf".to_string(), size: Some(820_000), ..Default::default() },
    PickedFile { name: "notes.md".to_string(), ..Default::default() },
];
rsx! {
    div { style: "display:grid;gap:16px;max-width:360px",
        FileField {
            id: Some("contract".to_string()),
            label: Some("Contract".to_string()),
            accept: Some(".pdf,.docx".to_string()),
            hint: Some("PDF or Word, one file.".to_string()),
        }
        FileField {
            model_value: picked,
            multiple: true,
            id: Some("attachments".to_string()),
            label: Some("Attachments".to_string()),
        }
    }
}
```

Rust 那张卡是静止的一帧：上面什么都不运行，触发器文字是当前几个 prop 的纯文本再加上样式表的绘制。

左边那个空状态的字段不是缺陷——静止的一帧没有变更事件可上报。`[D]` 在镜像里，原生输入的 `change` 上报的是浏览器那个假路径字符串，而不是一列 `File`——`picked_files_from_change_value` 会从中还原出叶子文件名（`C:\fakepath\a.csv` → `a.csv`，逗号拼接的多条会被拆开），并丢掉它看不到的大小和路径。Vue 直接读 `input.files`，两样都保留。

## 远程路径、状态与消息行

`mode="remote"` 在 Vue 里改变三件事：触发器多出 `aria-haspopup="dialog"`，占位文案换成远程那一套，按下则把你的 `adapter` 之上的 [HkFileBrowserDialog](./file-browser-dialog.md) 打开，并用 `quickLinks`、`initialPath` 与 `dialogTitle` 初始化。对话框的 `confirm` 以 `{ name, path, size }` 成为字段的新选中项，而一次外部的清空（比如表单重置写入 `[]`）也会把对话框关掉。没有 `adapter` 的远程字段是有意做成惰性的——按下什么都不做，而不是打开一个列不出东西的对话框。

`disabled` 让框变暗、禁用触发器与原生输入，并把清除按钮拿掉。`error` 把框变红，并在消息行上取代 `hint`；两者中任何一个为空字符串就完全不渲染消息行。`required` 在标题后追加 `*`，并在控件上暴露 `required`。

```hikari tsx
import { HkFileField } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "360px" };

export default () => (
  <div style={column}>
    <HkFileField
      label="Evidence"
      modelValue={[{ name: "/srv/data/receipt.pdf", path: "/srv/data/receipt.pdf", size: 204_800 }]}
      mode="remote"
      hint="Opens the remote browser."
      onUpdate:modelValue={() => {}}
    />
    <HkFileField label="Signed contract" required modelValue={[]} error="Attach the signed PDF before submitting." onUpdate:modelValue={() => {}} />
    <HkFileField label="Template" disabled placeholder="Set by the workspace" modelValue={[]} onUpdate:modelValue={() => {}} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:360px",
        FileField {
            model_value: vec![PickedFile {
                name: "/srv/data/receipt.pdf".to_string(),
                path: Some("/srv/data/receipt.pdf".to_string()),
                size: Some(204_800),
            }],
            mode: FileFieldMode::Remote,
            id: Some("evidence".to_string()),
            label: Some("Evidence".to_string()),
            hint: Some("Opens the remote browser.".to_string()),
        }
        FileField {
            id: Some("signed".to_string()),
            label: Some("Signed contract".to_string()),
            required: true,
            error: Some("Attach the signed PDF before submitting.".to_string()),
        }
        FileField {
            id: Some("template".to_string()),
            label: Some("Template".to_string()),
            disabled: true,
            placeholder: Some("Set by the workspace".to_string()),
        }
    }
}
```

## 交互

Vue 那张卡把选中项放在一个 `ref` 里，并对两条通道都作答：一次选择把条目写回，清除按钮则发出空列表。字段下面那段文字是对同一个 `ref` 的普通读取，所以这张卡展示了：这个受控 prop 确实是唯一的状态——组件自身不保存任何东西。

```hikari tsx
import { HkFileField, type PickedFile } from "@celestia-island/hikari";
import { ref } from "vue";

const picked = ref<PickedFile[]>([{ name: "old-invoice.csv" }]);

export default () => (
  <div style={{ display: "grid", gap: "12px", maxWidth: "360px" }}>
    <HkFileField
      label="Receipt"
      modelValue={picked.value}
      hint="Press the field to pick, the ✕ to clear."
      onUpdate:modelValue={(value: PickedFile[]) => { picked.value = value; }}
    />
    <p style={{ margin: 0, fontSize: "12px" }}>
      Selected: {picked.value.length === 0 ? "nothing" : picked.value.map((file) => file.name).join(", ")}
    </p>
  </div>
);
```

Rust 那边的通道形状相同：`on_files` 收到下一份选中项（一次原生变更，或清除按钮发出的空列表），`on_pick` 收到那次按下。静止的一帧两者都不运行，所以 Rust 宿主把 `model_value` 当作事实，并把回调写回自己的状态。两者只有一个能写：镜像什么都不存，所以忽略回调的宿主会永远显示过时的选中项。

接线之前值得知道的一处源码缺陷：镜像的清除按钮是共用的 `IconButton`，它自己会渲染一个 `<button>`，而 `hk-file-clear` 类被交给了那个内层元素。于是清除入口是多包了一层的（`span.hk-icon-button-icon > .hk-file-clear`），而不是 Vue 所渲染的、框的兄弟按钮，所以你自己写的 `.hk-file-box > .hk-file-clear` 规则匹配不到它。

第二处小一点：当前状态标记被写成裸属性，所以标记读起来是 `data-filled="data-filled"`，而不是 Vue 的布尔写法 `data-filled`——按属性存在与否选择的选择器仍然匹配，但按精确值写的规则不会。

## 无障碍

- 标题是一个真正的 `<label>`，绑定到触发器上：`id` 省略时 Vue 用 `useId()` 生成它，所以 `label` 与 `for` 开箱即用。`[D]` 镜像只有在你传入 `id` 时才写 `for`——凡是一个标题和它的触发器必须在程序上绑定，就务必传 `id`。
- 触发器是一个 `<button type="button">`，以自身文字（占位文案或选中摘要）命名，所以可见文案就是可访问名。`aria-haspopup="dialog"` 只在远程模式下输出，因为那里按下确实会打开对话框。
- 原生输入不是第二个目标：`tabindex="-1"` 与 `aria-hidden="true"` 让它既不在 Tab 顺序里，也不在无障碍树里。键盘用户到达的是触发器与清除按钮，两者都是普通按钮。
- 清除按钮是一个 `HkIconButton`，由 i18n 键 `hikari::filePicker.fieldClear`（“Clear selection”）命名；它只在已经选中了什么、且字段处于启用状态时才存在。
- `error` 是框下方的可见文字，不是 live region：如果这条播报必须扛过一次重渲染，就自己配上 `aria-describedby`，并把 `required` 留在字段上，好让这项要求被播报出来。

## 相关组件

- [HkFilePickerField](./file-picker-field.md) —— 那个路径字符串的兄弟：同样的外壳，中间是一个可手打的路径。
- [HkFileBrowserDialog](./file-browser-dialog.md) —— 这个字段在远程模式下挂载的远程浏览器。
- [File Upload (legacy)](./file-upload.md) —— 旧件的 Rust 虚线拖放区；新代码请优先用本字段。
- [HkImagePreview](./image-preview.md) —— 当选中的文件是一张应当就地预览的图片时。
- [HkInput](./input.md) —— 带同样标题与消息行的纯文本字段。
- [HkSliderField](./slider-field.md) —— fields 家族里另一个带框的行：里面是实时滑块，而不是文件触发器。

<!-- api:start -->
## API

### Vue

**属性**

| 名称 | 类型 | 默认值 | 必填 |
| --- | --- | --- | --- |
| `modelValue` | `Array as () => PickedFile[]` | `() => []` | — |
| `mode` | <code>String as () =&gt; "local" &#124; "remote"</code> | `"local"` | — |
| `multiple` | `Boolean` | `false` | — |
| `accept` | `String` | `undefined` | — |
| `label` | `String` | `undefined` | — |
| `placeholder` | `String` | `undefined` | — |
| `hint` | `String` | `undefined` | — |
| `error` | `String` | `undefined` | — |
| `disabled` | `Boolean` | `false` | — |
| `required` | `Boolean` | `false` | — |
| `name` | `String` | `undefined` | — |
| `id` | `String` | `undefined` | — |
| `adapter` | `Object as () => RemoteFsAdapter` | `undefined` | — |
| `quickLinks` | `Array as () => FileQuickLink[]` | `() => []` | — |
| `initialPath` | `String` | `"/"` | — |
| `dialogTitle` | `String` | `undefined` | — |

**事件**

| 事件 | 载荷 |
| --- | --- |
| `update:modelValue` | `PickedFile[]` |

### Rust

**属性** — `FileField`

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `model_value` | `Vec<PickedFile>` | `[]` | The current selection (Vue: `modelValue`, default `[]`). |
| `mode` | `FileFieldMode` | `FileFieldMode::Local` | Which picker the trigger requests (see the header delta). |
| `multiple` | `bool` | `false` | Multi-selection toggle (also the native input's `multiple`). |
| `accept` | `Option<String>` | `None` | Native accept string (`.csv,.json`); omitted when unset. |
| `label` | `Option<String>` | `None` | Caption above the box (Vue: `label`). |
| `placeholder` | `Option<String>` | `None` | Trigger copy while empty; falls back to the localized default. |
| `hint` | `Option<String>` | `None` | Secondary message line, shown only without an error. |
| `error` | `Option<String>` | `None` | Error ink + message line; wins over `hint`. |
| `disabled` | `bool` | `false` | — |
| `required` | `bool` | `false` | Appends the `*` marker to the caption. |
| `name` | `Option<String>` | `None` | `name` for the internal native input (local mode). |
| `id` | `Option<String>` | `None` | Trigger id and the caption's `for` target (Vue generates one). |
| `on_files` | `Option<EventHandler<Vec<PickedFile>>>` | `None` | Fires with the new selection — a pick, a drop, a native change, or an empty vec for the clear button (Vue: `update:modelValue`). |
| `on_pick` | `Option<EventHandler<()>>` | `None` | Fires on a trigger press: the host opens its picker / mounts the browser dialog (see the header delta; Vue opens one internally). |

<!-- api:end -->

## 相关组件

- [HkSliderField](./slider-field.md) —— fields 家族里的兄弟页面，同样是两侧对称的表面。
