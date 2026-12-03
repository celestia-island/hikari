---
title: FilePickerField 文件路径字段
icon: folder-open
component:
  layer: layer2
  group: fields
  order: 80
  vue: HkFilePickerField
  rust: FilePickerField
---

# FilePickerField 文件路径字段

`HkFilePickerField` 是 [HkFileField](./file-field.md) 的路径值兄弟：一个文件夹徽标、一个可编辑的文本输入、以及一个钉在同一个带边框盒子右边缘上的 Browse 按钮，上方一段标题，下方一行消息。文件字段交回的是条目，而这一个持有的是一个**路径字符串**，操作员也可以直接手打。

- 当值是「一个位置」而不是一份载荷时用它：工作区根目录、导出目录、配置文件路径。
- 在 Vue 一侧，这个字段自己从不打开选择器——它请你的后端去打开。通过 `backend` 可以指定三种后端：`hook`（宿主解析出一个路径）、`remote`（基于 adapter 的内置 [HkFileBrowserDialog](./file-browser-dialog.md)）与 `native`（浏览器的 FS Access 选择器）。默认值 `auto` 按 hook → remote → native 的顺序，根据出现了哪些 prop 来决定用哪一个。
- 需要真正选中文件、拿到文件对象，就用 [HkFileField](./file-field.md)；只想单独用这个对话框，就用 [HkFileBrowserDialog](./file-browser-dialog.md)。

## 导入

```tsx
import { HkFilePickerField } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // FilePickerField
use hikari_components::prelude::*; // rsx!, VNode, EventHandler
```

Rust 形态是一个普通函数 `FilePickerField(FilePickerFieldProps { … })`。在 `rsx!` 里每个 prop 都可以省略。`[D]` 镜像把三种后端收成了同一条请求通道：`backend` 完全没有对应物，因为每种后端都需要一件这个宿主做不到的事（等待一个宿主的 promise、挂载一个异步 adapter、调用 FS Access API）。剩下的就是同一套 DOM——一次按下，请宿主打开它手头的任何选择器——而 `directory` 保留了下来，因为它仍然决定占位文案，并且告诉宿主它想要什么类型的目标。

## 目录目标与手打路径

`directory` 默认 `true`，它决定两件事：占位文案（“Choose a folder…” 还是 “Choose a file…”），以及在 Vue 的 remote 后端里对话框的 `pickDirectory`。输入框本身是自由文本，带 `spellcheck="false"`；每一次按键都会发出整个值。`mono` 默认 `true`，只在盒子上发布一个标记（`.hk-file-picker-box[data-mono]`），共享样式表拿它来切换等宽字体——路径就是代码，所以除非你主动关掉，它一直开着。

```hikari tsx
import { HkFilePickerField } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const root = ref("/srv/data/atlas");
const cover = ref("cover.webp");
const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "420px" };

export default () => (
  <div style={column}>
    <HkFilePickerField
      label="Data root"
      modelValue={root.value}
      hint="Projects are created under this folder."
      onUpdate:modelValue={(value: string) => { root.value = value; }}
    />
    <HkFilePickerField
      label="Cover image"
      modelValue={cover.value}
      directory={false}
      placeholder="Pick the tile art"
      onUpdate:modelValue={(value: string) => { cover.value = value; }}
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:420px",
        FilePickerField {
            model_value: "/srv/data/atlas".to_string(),
            id: Some("root-path".to_string()),
            label: Some("Data root".to_string()),
            hint: Some("Projects are created under this folder.".to_string()),
        }
        FilePickerField {
            model_value: "cover.webp".to_string(),
            directory: false,
            id: Some("cover-file".to_string()),
            label: Some("Cover image".to_string()),
            placeholder: Some("Pick the tile art".to_string()),
        }
    }
}
```

Rust 那张卡是静止的一帧：两个输入都显示各自的 `model_value`，第一个上的是文件夹那套文案，第二个上的自定义占位文案压过了那套文案。注意 Browse 按钮：镜像在没有接上 `on_browse` 处理器时会把它禁用，而这段围栏里两个字段都没接，所以它们在那边都渲染成禁用。这就是那个成文的门槛——宿主有了可打开的东西，按钮才会就位。

## 后端、Browse 门槛与对话框

在 Vue 里，浏览按下会执行解析出来的那个后端：`hook` 等待你的 `pick()`，若解析出的字符串为真就写回去；`remote` 打开 [HkFileBrowserDialog](./file-browser-dialog.md) 并写入确认条目的 `path`；`native` 调用 `showDirectoryPicker` / `showOpenFilePicker`，而且只能读到句柄的叶子文件名——对相对目标够用，对绝对目标没用，这就是安装器用 hook 的原因。被取消的原生选择器会被静默吞掉。

当字段被禁用**或**解析出来的后端跑不起来（`canBrowse`）时，Browse 按钮是禁用的：没有 `pick` 的 hook、没有 `adapter` 的 remote 后端。镜像原样保留了这个门槛，只是用 `on_browse` 来充当「有后端」这件事。

```hikari tsx
import { HkFilePickerField } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "420px" };

export default () => (
  <div style={column}>
    <HkFilePickerField
      label="Export folder"
      modelValue="/srv/exports/2026-12"
      directory
      onUpdate:modelValue={() => {}}
    />
    <HkFilePickerField
      label="Manifest"
      modelValue="auto"
      directory={false}
      error="Point at a real file before saving."
      onUpdate:modelValue={() => {}}
    />
    <HkFilePickerField label="Locked by policy" modelValue="/var/lib/atlas" disabled mono={false} onUpdate:modelValue={() => {}} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:420px",
        FilePickerField {
            model_value: "/srv/exports/2026-12".to_string(),
            id: Some("export-folder".to_string()),
            label: Some("Export folder".to_string()),
            on_browse: Some(EventHandler::new(|_: ()| {})),
        }
        FilePickerField {
            model_value: "auto".to_string(),
            directory: false,
            id: Some("manifest".to_string()),
            label: Some("Manifest".to_string()),
            error: Some("Point at a real file before saving.".to_string()),
        }
        FilePickerField {
            model_value: "/var/lib/atlas".to_string(),
            disabled: true,
            mono: false,
            id: Some("locked".to_string()),
            label: Some("Locked by policy".to_string()),
        }
    }
}
```

第一张 Rust 字段是唯一一个 Browse 按钮渲染为可用的——它是唯一带 `on_browse` 的。另外两个被禁用的理由各不相同，正好对应门槛的两条：缺通道，以及字段被禁用。

## 交互

打字与浏览最后都落在同一个 prop 上。Vue 那张卡把路径放在一个 `ref` 里；下面的 `pick` hook 充当一个真实的宿主对话框，所以按下 Browse 会直接把一个路径写进字段，完全不需要组件自己的任何对话框。

```hikari tsx
import { HkFilePickerField } from "@celestia-island/hikari";
import { ref } from "vue";

const path = ref("/srv/data/atlas");

const pick = (): Promise<string | null> =>
  Promise.resolve("/srv/data/atlas/_incoming");

export default () => (
  <div style={{ display: "grid", gap: "12px", maxWidth: "420px" }}>
    <HkFilePickerField
      label="Destination"
      modelValue={path.value}
      backend="hook"
      pick={pick}
      onUpdate:modelValue={(value: string) => { path.value = value; }}
    />
    <p style={{ margin: 0, fontSize: "12px" }}>Value: {path.value || "empty"}</p>
  </div>
);
```

Rust 的通道是同样的两次写入：`oninput` 携带字段的整段文本，`on_browse` 上报那次按下，宿主打开自己的选择器，并通过 `model_value` 写回答案。镜像里面没有任何东西持有一个路径。

## 无障碍

- 标题是一个真正的 `<label>`，指向输入框：`id` 省略时 Vue 用 `useId()` 生成它。`[D]` 镜像只有在你传入 `id` 时才写 `for`，所以凡是标题必须在程序上绑定，就务必传一个。
- 文件夹徽标是 `aria-hidden="true"` 的装饰——它重复了标题和占位文案已经说过的东西，字段的名字仍然来自标签。
- Browse 按钮是 crate 的标准按钮（ghost、小号），渲染 i18n 文案 `hikari::filePicker.browse`（“Browse…”），所以它是一个键盘可达的控件，在 Tab 顺序里紧跟在输入框之后；它的禁用状态告诉屏幕阅读器用户当前没有可用的选择器。
- `error` 与 `hint` 共用一个段落类；带 `data-error` 的是错误那一款。两者都不是 live region——如果消息必须在变更时被播报，请自己接上 `aria-describedby`。
- 输入框保留 `spellcheck="false"`，这能阻止浏览器把不像单词的路径划上红波浪线。

## 相关组件

- [HkFileField](./file-field.md) —— 条目值的兄弟：交回文件对象而不是路径字符串。
- [HkFileBrowserDialog](./file-browser-dialog.md) —— `remote` 后端所挂载的远程浏览表面。
- [File Upload (legacy)](./file-upload.md) —— 旧件的 Rust 虚线拖放区，外面包着一枚原生文件输入。
- [HkInput](./input.md) —— 既不需要徽标也不需要 Browse 按钮时的纯文本字段。
- [HkSliderField](./slider-field.md) —— 带框的行，里面是一个实时控件，用于值是一个数字而不是路径的场合。

<!-- api:start -->
## API

### Vue

**属性**

| 名称 | 类型 | 默认值 | 必填 |
| --- | --- | --- | --- |
| `modelValue` | `String` | `""` | — |
| `backend` | `String as () => FilePickerBackend` | `"auto"` | — |
| `directory` | `Boolean` | `true` | — |
| `pick` | `Function as PropType<FilePickerHook>` | `undefined` | — |
| `adapter` | `Object as () => RemoteFsAdapter` | `undefined` | — |
| `quickLinks` | `Array as () => FileQuickLink[]` | `() => []` | — |
| `initialPath` | `String` | `"/"` | — |
| `dialogTitle` | `String` | `undefined` | — |
| `label` | `String` | `undefined` | — |
| `placeholder` | `String` | `undefined` | — |
| `hint` | `String` | `undefined` | — |
| `error` | `String` | `undefined` | — |
| `disabled` | `Boolean` | `false` | — |
| `mono` | `Boolean` | `true` | — |
| `id` | `String` | `undefined` | — |

**事件**

| 事件 | 载荷 |
| --- | --- |
| `update:modelValue` | `string` |

### Rust

**属性** — `FilePickerField`

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `model_value` | `String` | `""` | The current path (Vue: `modelValue`, default `""`). |
| `directory` | `bool` | `true` | Directory target (Vue default `true`): picks the placeholder copy and is the host's `pick_directory` hint for its own dialog. |
| `label` | `Option<String>` | `None` | Caption above the box (Vue: `label`). |
| `placeholder` | `Option<String>` | `None` | Input placeholder; falls back to the localized default. |
| `hint` | `Option<String>` | `None` | Secondary message line, shown only without an error. |
| `error` | `Option<String>` | `None` | Error ink + message line; wins over `hint`. |
| `disabled` | `bool` | `false` | — |
| `mono` | `bool` | `true` | Render the path in the mono face (Vue: `mono`, default `true`). |
| `id` | `Option<String>` | `None` | Input id and the caption's `for` target (Vue generates one). |
| `oninput` | `Option<EventHandler<String>>` | `None` | Fires with the new path text as the operator types (Vue: `update:modelValue`, which reads `target.value` — the convention the crate's other field mirrors use). |
| `on_browse` | `Option<EventHandler<()>>` | `None` | Fires on a Browse press: the host opens its picker / mounts the browser dialog (see the header delta). |

<!-- api:end -->
- [HkSliderField](./slider-field.md) —— fields 家族里的兄弟页面，同样是两侧对称的表面。

