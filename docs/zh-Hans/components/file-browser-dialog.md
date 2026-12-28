---
title: 文件浏览对话框
icon: folder-search
component:
  layer: layer2
  group: fields
  order: 90
  vue: HkFilePicker
  rust: FileBrowserDialog
---

# FileBrowserDialog 文件浏览对话框

`HkFileBrowserDialog` 是文件选择器家族里远程的那一半：一个宽对话框，在 `RemoteFsAdapter` 背后浏览文件系统——一条面包屑路径栏加一个复制路径按钮、若干快捷链接芯片、一条带文件管理操作的工具栏、一个列表 / 网格布局切换、一个扩展名类型过滤器，以及一条 Cancel / Confirm 页脚。adapter 是唯一的数据源；里面没有任何东西是编造的。

- 当值是一个**远程**路径时用它——服务端的目录树、对象存储的列表、另一台机器的共享——而且操作员必须导航到它，而不是手打它。
- 它通常不由手工挂载：[HkFileField](./file-field.md) 在远程模式下会挂载它，[HkFilePickerField](./file-picker-field.md) 把它作为自己的 `remote` 后端挂载。当触发器住在别处、或者你想要对话框的 `confirm` 载荷而不想在外面套一个字段时，才直接挂载它。
- 需要浏览器本地选择真实的 `File` 对象，用 [HkFileField](./file-field.md)；这个对话框的 Rust 形态在下面有说明，而且只是一个读取并选中的表面。

## 导入

```tsx
import { HkFileBrowserDialog, type RemoteFsAdapter, type RemoteFileEntry } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // FileBrowserDialog, FileBrowserLayout, FileBrowserGridSize, FileQuickLink,
                                   // RemoteFileEntry, RemoteEntryKind, PickedFile
use hikari_components::prelude::*; // rsx!, VNode, EventHandler
```

Rust 形态是一个普通函数 `FileBrowserDialog(FileBrowserDialogProps { … })`。在 `rsx!` 里每个 prop 都可以省略；关闭状态的默认值什么都不渲染。`[D]` 家族里最大的一处差异就在这里：**adapter 没有了**，改由宿主提供列表。Vue 接收一个 `RemoteFsAdapter` 并在自己的状态里等待 `adapter.list(path)`；tairitsu 无法等待一个宿主的 promise，所以列表以 `entries` 的形式到达，并连同取数状态（`loading`、`load_error`），而 Vue 的每一份内部状态（`currentPath`、`selected`、`viewMode`、`filterExt`）都变成一个受控 prop，分别通过 `on_navigate`、`on_selection_change`、`on_view_mode_change` 与 `on_filter_change` 上报回来。于是 Vue 那个打开时重置会话的 watcher，也变成了宿主的职责：镜像从不重置任何 prop。

## 浏览：路径栏、快捷链接、布局与选中本身

adapter 的契约是一个必需方法 `list(path)`，返回规整过的 `path` 及其 `entries`；`mkdir` / `rename` / `copy` / `move` 都是可选的，每个工具栏操作在对应的处理器存在之前保持禁用，所以只读的宿主得到的就是只读的浏览器。条目排序时目录在前，然后按名字；一次目录行导航进去，一次文件行选中它（`multiple` 时切换，单选时再点一次则清空）。在文件上双击会单独确认它并关闭，即使处于多选模式。

`pickDirectory` 把整个对话框变成一个文件夹选择器：行只负责导航，而 Confirm 返回当前列出的那个目录，用它的叶子文件名作为显示名（`/` 仍然是 `/`）。`accept` 用来播种类型过滤器——它的扩展名成为过滤选项，文件必须以选中的那个结尾，而目录总是通过。`quickLinks` 是一键跳转的书签芯片，路径栏的复制按钮把当前路径写进剪贴板并弹一个 toast。

```hikari tsx
import { HkFileBrowserDialog, type RemoteFsAdapter } from "@celestia-island/hikari";
import { ref } from "vue";

const files = [
  { name: "reports", kind: "dir" as const },
  { name: "contract.pdf", kind: "file" as const, size: 820_000 },
];

const adapter: RemoteFsAdapter = {
  list: async (path: string) => ({ path, entries: files }),
};

const open = ref(true);

export default () => (
  <HkFileBrowserDialog
    modelValue={open.value}
    adapter={adapter}
    title="Attach a document"
    accept=".pdf,.csv"
    multiple
    onUpdate:modelValue={(value: boolean) => { open.value = value; }}
    onConfirm={() => {}}
  />
);
```

```hikari rust
let entries = vec![
    RemoteFileEntry { name: "reports".to_string(), kind: RemoteEntryKind::Dir, ..Default::default() },
    RemoteFileEntry { name: "contract.pdf".to_string(), kind: RemoteEntryKind::File, size: Some(820_000), ..Default::default() },
];
rsx! {
    FileBrowserDialog {
        open: true,
        title: Some("Attach a document".to_string()),
        current_path: "/srv/data".to_string(),
        entries: entries,
        multiple: true,
        accept: Some(".csv,.pdf".to_string()),
        selected: vec!["contract.pdf".to_string()],
    }
}
```

两张卡都是静止的。Vue 那张在渲染时确实会通过它的 adapter 列目录；Rust 那张画出你交给它的列表，`contract.pdf` 已经选中，并且什么都不执行——快照永远不运行行处理器。Rust 快照里的类型过滤器是一个原生 `<select>`，带着 `All`、`.csv` 与 `.pdf`。

## Rust 的子集：只读只选，由宿主驱动

镜像保留了浏览表面——面包屑、芯片、工具栏、行或瓦片、加载指示器、带 Retry 的错误条、空态提示、页脚——而去掉了文件管理操作：剪切、复制、粘贴和重命名各自都需要一次异步的 adapter 变更外加暂存状态（剪贴板条目、内联重命名提示及其校验），于是条目区保持只读，只留下永远可用的 Refresh 操作。类型过滤器退化成同一个过滤器盒子里的原生 `<select>`，因为镜像里的 `Select` 会再多需要两个受控 prop。复制路径不再写剪贴板：它通过 `on_copy_path` 上报路径，由你的宿主（以及它的 toast）来决定。

`formatModified` 也无法本地化——Vue 通过 `formatDateTime` 渲染 epoch 毫秒，而镜像把你的字符串原样透传，所以要交给它显示用的字符串。无 toast 的外壳关闭走的是镜像的 [HkModal](./modal.md)：✕、遮罩层与 Escape 最后都落到 `on_close`，而在没有接上 `on_close` 时，这个框架根本不可关闭。

```hikari rust
let entries = vec![
    RemoteFileEntry { name: "reports".to_string(), kind: RemoteEntryKind::Dir, ..Default::default() },
    RemoteFileEntry { name: "contract.pdf".to_string(), kind: RemoteEntryKind::File, size: Some(820_000), ..Default::default() },
];
rsx! {
    FileBrowserDialog {
        open: true,
        pick_directory: true,
        title: Some("Choose the export folder".to_string()),
        current_path: "/srv/exports/2026-12".to_string(),
        entries: entries,
        quick_links: vec![FileQuickLink { label: "Exports".to_string(), path: "/srv/exports".to_string() }],
    }
}
```

在这里页脚文案切换成文件夹那一套措辞（“Choose this folder”），而 Confirm 按钮在完全没有选中项的情况下也是可用的，因为列出的那个文件夹就是答案。第一张卡的 Confirm 则是由 `selected` prop 点亮的。

## 交互

这个对话框在 Vue 里也是完全受控的：`modelValue` 是唯一的打开状态，而 ✕、遮罩层、Escape 与 Cancel 都通过同一条 `update:modelValue` 通道发出 `false`。Confirm 带着 `{ name, path, size }` 条目发出 `confirm` 并自行关闭；一次文件夹选择则发出单条条目。

```hikari tsx
import { HkFileBrowserDialog, type RemoteFsAdapter } from "@celestia-island/hikari";
import { ref } from "vue";

const tree: Record<string, { name: string; kind: "file" | "dir"; size?: number }[]> = {
  "/": [{ name: "srv", kind: "dir" }],
  "/srv": [{ name: "exports", kind: "dir" }, { name: "contract.pdf", kind: "file", size: 820_000 }],
  "/srv/exports": [{ name: "2026-12", kind: "dir" }],
  "/srv/exports/2026-12": [{ name: "atlas.zip", kind: "file", size: 12_000_000 }],
};

const adapter: RemoteFsAdapter = {
  list: async (path: string) => ({ path, entries: tree[path] ?? [] }),
};

const open = ref(true);
const picked = ref("nothing yet");

export default () => (
  <div style={{ display: "grid", gap: "12px" }}>
    <button type="button" onClick={() => { open.value = true; }}>Open browser</button>
    <p style={{ margin: 0, fontSize: "12px" }}>Picked: {picked.value}</p>
    <HkFileBrowserDialog
      modelValue={open.value}
      adapter={adapter}
      title="Attach a document"
      initialPath="/srv"
      accept=".pdf,.zip"
      onUpdate:modelValue={(value: boolean) => { open.value = value; }}
      onConfirm={(files) => { picked.value = files.map((file) => file.path).join(", "); }}
    />
  </div>
);
```

那条回路的 Rust 一侧，就是它拿到的那些 prop：`current_path`、`entries`、`selected`、`loading` 与 `load_error` 是宿主的状态，分别通过 `on_navigate` / `on_selection_change` / `on_confirm` 写回。静止的一帧不执行其中任何一个，所以那张卡展示的是你传进去的状态。

## 无障碍

- 对话框是镜像的 `Modal` 框架：`role="dialog"`、`aria-modal="true"`，而可访问名从 `title` 回退到本地化的 “Browse files” / “Browse folders”。Vue 还会额外困住 Tab、在打开时移入焦点并在关闭时恢复；`[D]` Rust 的框架不提供任何焦点管理，所以宿主必须自己放置并恢复焦点。
- 路径栏是一个 `<nav aria-label="Current path">`，它的祖先段是按钮，当前段是 `<span data-current>`；复制路径按钮命名为 “Copy path”。
- 每个文件行都是真正的按钮，带 `aria-pressed`，所以屏幕阅读器会播报选中状态；列头是 `aria-hidden="true"`，值随每一行各自携带。
- 在 Vue 里，工具栏操作是带 `aria-label` 的按钮（`title` 为鼠标用户镜像同一个名字），而布局切换是纯图标的 `role="radiogroup"`，各选项带 `aria-checked`、靠悬停 tooltip 标名。`[D]` Rust 工具栏只有 Refresh，它的类型过滤器是一个标着 “All” 的原生 `<select>`——一个普通表单控件，而不是 `HkSelect`。
- 重命名提示会吞掉 Enter 与 Escape，好让它们永远到不了模态框的 Escape 关闭；只有 Vue 有这个提示，因为 Rust 对话框并不镜像文件管理操作。
- 加载失败是一条 `role="alert"` 的横条，带一个 Retry 按钮——这是对话框唯一在不改变焦点的情况下自我播报的地方。

## 相关组件

- [HkFileField](./file-field.md) —— 那个条目值的字段，在远程模式下挂载本对话框。
- [HkFilePickerField](./file-picker-field.md) —— 那个路径字段，它的 `remote` 后端挂载本对话框。
- [File Upload](./file-upload.md) —— 两半上那只裸的虚线选择框，当目标是本地文件时。
- [HkModal](./modal.md) —— 两种实现都把这个表面放进的那个窗口框架。
- [HkInput](./input.md) —— 纯文本字段，用于一条不需要浏览的路径。
- [HkSliderField](./slider-field.md) —— fields 家族里那个带框的行，当对话框的输入是一个数值设置时。

<!-- api:start -->
## API

### Vue

**属性**

| 名称 | 类型 | 默认值 | 必填 |
| --- | --- | --- | --- |
| `modelValue` | `Boolean` | — | ✓ |
| `title` | `String` | `undefined` | — |
| `adapter` | `Object as PropType<RemoteFsAdapter>` | — | ✓ |
| `multiple` | `Boolean` | `false` | — |
| `accept` | `String` | `undefined` | — |
| `initialPath` | `String` | `"/"` | — |
| `quickLinks` | `Array as PropType<FileQuickLink[]>` | `() => []` | — |
| `pickDirectory` | `Boolean` | `false` | — |
| `confirmLabel` | `String` | `undefined` | — |
| `cancelLabel` | `String` | `undefined` | — |
| `viewMode` | `String as PropType<FilePickerViewMode>` | `undefined` | — |
| `defaultViewMode` | `String as PropType<FilePickerViewMode>` | `"list"` | — |
| `gridSize` | `String as PropType<FilePickerGridSize>` | `undefined` | — |
| `defaultGridSize` | `String as PropType<FilePickerGridSize>` | `FILE_PICKER_DEFAULT_GRID_SIZE` | — |

**事件**

| 事件 | 载荷 |
| --- | --- |
| `update:modelValue` | `boolean` |
| `confirm` | `ConfirmedFile[]` |
| `update:viewMode` | `FilePickerViewMode` |
| `update:gridSize` | `FilePickerGridSize` |

### Rust

**属性** — `FileBrowserDialog`

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `open` | `bool` | `false` | Controlled open state (Vue: `modelValue`, required). |
| `title` | `Option<String>` | `None` | Header title; falls back to the localized default. |
| `current_path` | `String` | `"/".to_string()` | The directory currently listed (Vue: internal `currentPath`, seeded by `initialPath`). |
| `entries` | `Vec<RemoteFileEntry>` | `[]` | The listing, fetched by the host (see the header delta on the adapter). |
| `loading` | `bool` | `false` | Busy flag while the host fetches (Vue: `loading`). |
| `load_error` | `Option<String>` | `None` | Last lister failure message; `None`/empty = healthy (Vue: `loadError`). |
| `selected` | `Vec<String>` | `[]` | Selected entry NAMES (Vue: internal `Set`); directories never select. |
| `multiple` | `bool` | `false` | Allow multi-selection (a file click toggles instead of replacing). |
| `accept` | `Option<String>` | `None` | Native accept string driving the type filter (`.csv,.json`). |
| `filter_ext` | `String` | `""` | Active type filter: `""` = All, otherwise an extension (`.csv`). |
| `view_mode` | `FileBrowserLayout` | `FileBrowserLayout::List` | Entries layout (Vue: `viewMode` — the controlled list/grid switch). |
| `default_view_mode` | `FileBrowserLayout` | `FileBrowserLayout::List` | &#91;carrier&#93; Vue's uncontrolled starting layout (Vue: `defaultViewMode`, default `list`). |
| `grid_size` | `Option<FileBrowserGridSize>` | `None` | &#91;carrier&#93; Vue's controlled grid-size ladder stop (Vue: `gridSize`, default `undefined`). |
| `default_grid_size` | `FileBrowserGridSize` | `FileBrowserGridSize::Medium` | &#91;carrier&#93; Vue's uncontrolled starting grid-size stop (Vue: `defaultGridSize`, default `medium`). |
| `quick_links` | `Vec<FileQuickLink>` | `[]` | Bookmark chips above the toolbar. |
| `pick_directory` | `bool` | `false` | Directory-picking mode: confirm chooses the folder currently listed (entries only navigate) instead of selecting files. |
| `confirm_label` | `Option<String>` | `None` | — |
| `cancel_label` | `Option<String>` | `None` | — |
| `footer_form` | `Option<Element>` | `None` | Extra form fields rendered ABOVE the footer action buttons (Vue: the `#footerForm` slot). |
| `on_close` | `Option<EventHandler<MouseEvent>>` | `None` | Fired when the user asks to close (✕ / overlay / Esc / Cancel, and after a confirm). |
| `on_navigate` | `Option<EventHandler<String>>` | `None` | Fired with the requested directory (breadcrumb, chip, or a directory row click). |
| `on_selection_change` | `Option<EventHandler<Vec<String>>>` | `None` | Fired with the whole next selection (a file click). |
| `on_filter_change` | `Option<EventHandler<String>>` | `None` | Fired with the chosen extension filter (or `""` for All). |
| `on_view_mode_change` | `Option<EventHandler<FileBrowserLayout>>` | `None` | Fired with the requested layout. |
| `on_refresh` | `Option<EventHandler<()>>` | `None` | Fired on a Refresh press: the host re-lists the current path. |
| `on_copy_path` | `Option<EventHandler<String>>` | `None` | Fired with the path to copy (the mirror writes no clipboard). |
| `on_confirm` | `Option<EventHandler<Vec<PickedFile>>>` | `None` | Fired with the confirmed files (Vue: the `confirm` emit). |

<!-- api:end -->
- [HkSliderField](./slider-field.md) —— fields 家族里的兄弟页面，同样是两侧对称的表面。
