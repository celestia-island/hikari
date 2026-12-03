---
title: FileUpload 文件上传
icon: upload
component:
  layer: layer2
  group: fields
  order: 100
  rust: FileUpload
---

# FileUpload 文件上传

`FileUpload` 是一个旧件的 Rust 表面：一个虚线拖放框，里面罩着一枚透明的原生 `<input type="file">`，外加一个大号上传字形、一行文案，以及一份可选的已选文件名列表。它被保留下来，好让现存 Rust 页面继续能构建——新代码应当改用 [HkFileField](./file-field.md)，那个字段有 Vue 对应物，也有完整的字段外壳。

- 只有在你正在迁移一个已经画着这个形状的 Rust 页面时才用它。新表面请用 [HkFileField](./file-field.md)：标题、消息行、清除按钮和同一枚隐藏原生输入，行为在两侧都有成文说明。
- 它**没有 Vue 对应物**：Vue 的 barrel 里不存在 `HkFileUpload`，所以本页没有可运行的 TSX 示例，也没有 Vue 那一半可供与 Rust 组件对照。
- 这个可供操作的入口写着 “Click or drag file to upload”，但今天只有点击那一半是真实可用的——见下面的拖放说明。
- 当值是一个路径而不是一个文件时，用 [HkFilePickerField](./file-picker-field.md)。

## 导入

```rust
use hikari_components::*;          // FileUpload, FileUploadStatus
use hikari_components::prelude::*; // rsx!, VNode, EventHandler
```

这个组件是一个普通函数 `FileUpload(FileUploadProps { … })`，在 `rsx!` 里每个字段都可以省略。它不接收 `id`、不接收 `label`，也没有消息行——框内的文案是 `upload_text`，上报通道只有 `on_files` 与 `on_error` 两条。

## 框、文案与预览列表

框是 `.hk-file-upload`（2px 虚线边框、2rem 内边距、内容居中），外面套一个占满整宽的 `.hk-file-upload-wrapper`；`class` 与 `style` 追加到那个外层容器上，不是追加到框上。内容是 32 号的 `Icon { MdiIcon::Upload }`、那一行 `upload_text`，以及——在 `show_preview` 开启且已经记录过文件时——每个名字一行 `.hk-file-upload-file`。

`accept` 是原生输入上的一个普通字符串（默认空，所以没有过滤），`multiple` 转发给输入，而 `max_size`（默认 10 MB）在 props 上声明了却从未被读取：组件里没有任何东西会比较大小。预览里的名字就是输入 `change` 值里原本的内容，按逗号切开。

```hikari rust
rsx! {
    div { style: "max-width:420px",
        FileUpload {
            accept: ".csv,.json".to_string(),
            multiple: true,
            show_preview: true,
            upload_text: "Click or drag a CSV export".to_string(),
        }
    }
}
```

这张卡是静止的一帧，所以预览列表不在：名字由 change 处理器记录，而快照永远不运行处理器。这张卡确实展示出来的，是那段文案产生的标语。

## 状态枚举与上报通道

`FileUploadStatus` 有五个变体——`Idle`（默认）、`Dragging`、`Uploading`、`Success`、`Error`——每一个都映射到框上的一个修饰类（`.hk-file-upload-dragging`、`-uploading`、`-success`、`-error`）。组件自己只能走到其中一个：一次非空的 change 会置为 `Success`。`Uploading`、`Error` 以及资产上的 `on_error` 都是声明了却没有任何代码路径写入的表面，所以在有东西设置它们之前，请把它们视为不可达。

`[D]` **拖放那一半在这个宿主上被刻意移除了。** 这个区域曾经绑定 `dragover` / `dragleave` / `drop`，但浏览器的胶水层会把每一个 `drag*` 事件都走通用通道，而通用通道的载荷只携带类型字符串——带类型的那几个处理器从未运行过，而 `DataTransfer.files`（被拖入文件名的唯一来源）并不在那条通道上。移除它是当时的决定：一个邀请你拖放、却兑现不了的高亮，等于在宣传这个组件满足不了的交互；而浏览器的默认行为（导航到被拖入的文件）至少是诚实的。这就是为什么 `FileUploadStatus::Dragging` 与 `.hk-file-upload-dragging` 规则不可达，也是为什么默认文案至今仍写着 “Click or drag file to upload”。

上报通道是一次 `ChangeEvent`：值按逗号切开、去空白、过滤，然后作为 `Vec<String>` 交给 `on_files`，同一瞬间预览列表也被存下。值为空的 change 会提前返回——什么都不记录，什么都不上报。

```hikari rust
rsx! {
    div { style: "max-width:420px",
        FileUpload {
            upload_text: "Attach the signed pages".to_string(),
            multiple: true,
            show_preview: false,
        }
    }
}
```

在 `show_preview: false` 时，框里只留下字形和那一行文案，当你的列表住在组件外面时，就是这个形状。

## 交互与替代者

本页没有任何可交互的东西可以演示——这个组件**没有** Vue 那一半，而 Rust 快照什么都不执行，所以这里放一段 TSX 围栏也没有任何东西可以编译它。要知道的行为是那条 `change` 路径：操作员按下框（透明的输入铺满它），浏览器打开自己的选择器，change 值以假路径的形式到达，而组件上报的是那些原始字符串，不是叶子文件名。`[D]` [HkFileField](./file-field.md) 把同一块地覆盖得更好：它从假路径里还原叶子文件名（`picked_files_from_change_value`），它会画标题和消息行，它提供清除按钮和选中摘要，而且它在 Vue 里也有镜像。

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:420px",
        FileUpload {
            upload_text: "Legacy zone".to_string(),
        }
        FileField {
            id: Some("replacement".to_string()),
            label: Some("Replacement".to_string()),
            hint: Some("The mirrored field: caption, message line, clear button.".to_string()),
            accept: Some(".csv,.json".to_string()),
        }
    }
}
```

卡里的第二个框就是并排摆着的替代者——同一枚隐藏原生输入，罩在一个有成文说明的字段下面。

## 无障碍

- 那个原生 `<input type="file">` 才是交互元素：它以 `opacity: 0` 绝对定位、覆盖住整个框，所以它能被 Tab、Enter、Space 到达，并带有浏览器自己的文件选择器语义。标记里没有 `label` 元素、没有标题、也没有 `aria-label`——可见文案是输入之外的 `<p>`，辅助技术从中拿不到名字。
- 它覆盖的那块区域是 `pointer-events: none`，把点击留给了输入；因此字形和文字并不是各自独立的目标。
- 上传字形是一个没有文本替代的 `Icon`，而预览行是没有列表语义的普通 `div`。
- 文案承诺了一个组件并不处理的拖放，这既是措辞问题，也是行为问题——如果这个承诺要紧，请传入你自己的 `upload_text`。
- 没有错误、提示或忙碌播报：`on_error`、`Uploading` 与 `Error` 都不可达，也没有任何东西写入 `aria-live`。

## 相关组件

- [HkFileField](./file-field.md) —— 替代者：有镜像、有标题、有消息行与清除按钮。
- [HkFilePickerField](./file-picker-field.md) —— 当值是路径而不是文件时。
- [HkFileBrowserDialog](./file-browser-dialog.md) —— 当文件住在远程文件系统上时。
- [HkInput](./input.md) —— 纯文本字段，当没有任何东西在上传时。

<!-- api:start -->
## API

### Rust

**属性** — `FileUpload`

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `multiple` | `bool` | `false` | — |
| `accept` | `String` | `""` | — |
| `max_size` | `usize` | `10485760` | — |
| `show_preview` | `bool` | `true` | — |
| `upload_text` | `String` | `"Click or drag file to upload".to_string()` | — |
| `class` | `String` | `""` | — |
| `style` | `String` | `""` | — |
| `on_files` | `Option<EventHandler<Vec<String>>>` | `None` | — |
| `on_error` | `Option<EventHandler<String>>` | `None` | — |

<!-- api:end -->
