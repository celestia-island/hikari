---
title: 文件上传
icon: upload
component:
  layer: layer2
  group: fields
  order: 100
  vue: HkFileUpload
  rust: FileUpload
---

# File Upload

`HkFileUpload`（Vue）与 `FileUpload`（Rust）是同一个组件：一个虚线框罩着一枚透明的原生 `<input type="file">`，带一个上传字形、一行文案，以及一份可选的已选文件名列表。框是命中区域，底下那枚输入才是控件，而两半唯一的行为就是那条 change 路径——一次按下打开浏览器的选择器，上报回来的名字就是输入的原值按逗号切开。两半接收同样的九个字段，而且两半都**刻意不**处理拖放（见「状态，以及被移除的那半拖放」）。

- 当这个框需要表现得像一个字段时——标题、消息行、清除按钮、从选择器的假路径里还原出来的叶子文件名——请用 [HkFileField](./file-field.md)；它在两半都用真正的字段外壳罩住同一枚输入。
- 当值是一个路径字符串而不是一个文件时，用 [HkFilePickerField](./file-picker-field.md)。
- 当文件住在远程文件系统上时，用 [HkFileBrowserDialog](./file-browser-dialog.md)。

## 导入

```tsx
import { HkFileUpload } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // FileUpload, FileUploadStatus
use hikari_components::prelude::*; // FileUploadProps, rsx!, VNode, EventHandler
```

Rust 形态是普通函数 `FileUpload(FileUploadProps { … })`，在 `rsx!` 里每个字段都可以省略。它不接收 `id`、不接收 `label`，也没有消息行——框内的文案是 `uploadText` / `upload_text`，而唯一的汇报通道是 `onFiles` / `on_files` 与声明了却未被使用的 `onError` / `on_error`。Vue 的拼写是 Rust 字段的驼峰形式：`maxSize`、`showPreview`、`uploadText`、`onFiles`、`onError`。

## 框、外层容器与文案

框是 `.hk-file-upload`（2px 虚线边框、2rem 内边距、内容居中），套在一个占满整宽的 `.hk-file-upload-wrapper` 里。`class` 与 `style` 落在那层**外层容器**上，不是落在虚线框上，所以宿主的皮肤要用后代选择器伸到框上。里面是上传字形、那行 `uploadText` 文案，以及——在 `showPreview` 打开且已经记录过名字时——每个名字一行 `.hk-file-upload-file`。

`accept` 是一个直接透传给原生输入的普通字符串（默认空，意味着不过滤——两半都不做校验），`multiple` 转发给输入。`maxSize`（默认 10 MB）在两半都声明了，却**从不比较**：两个组件里都没有任何东西去量一个文件，所以需要限额的宿主在自己的 `onFiles` 处理器里检查。

默认文案两侧都是 crate 自己的英文字面量（`"Click or drag file to upload"`），不是一个目录键——所以传入一句翻译过的 `uploadText` 是调用方的事，而这句话到底该不该承诺一次拖放，也是调用方来判断。

```hikari tsx
import { HkFileUpload } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "12px", maxWidth: "420px" };

export default () => (
  <div style={frame}>
    <HkFileUpload accept=".csv,.json" multiple uploadText="Click or drag a CSV export" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;max-width:420px",
        FileUpload {
            accept: ".csv,.json".to_string(),
            multiple: true,
            upload_text: "Click or drag a CSV export".to_string(),
        }
    }
}
```

这张卡是静止的一帧，所以预览列表不在：名字由 change 处理器记录，而快照从不运行处理器。

## change 路径与预览列表

那枚透明输入罩住整个框——绝对定位、`opacity: 0`、`cursor: pointer`——而它下面可见的区域是 `pointer-events: none`，所以按在框上任何地方都会落到输入上并打开选择器。值到达时，两半做同样的事：按逗号切开、逐段去掉空白、丢掉空段、存下列表、通过 `onFiles` / `on_files` 上报，并把状态置为 `Success`。空值会提前返回——什么都不记录，什么都不上报。

上报的字符串就是输入 `value` 里原本的内容：浏览器给的假路径（某些平台上是 `C:\fakepath\\…`，另一些平台上是一个带目录前缀的名字），不是叶子文件名。只需要文件名的宿主应当自己解析，这正是 [HkFileField](./file-field.md) 替你做的事。

```hikari tsx
import { HkFileUpload } from "@celestia-island/hikari";
import { ref, type CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "8px", maxWidth: "420px" };
const readout: CSSProperties = { margin: 0, fontSize: "12px", opacity: 0.7 };

export default {
  setup() {
    const reported = ref<string[]>([]);

    return () => (
      <div style={frame}>
        <HkFileUpload
          multiple
          onFiles={(files: string[]) => {
            reported.value = files;
          }}
        />
        <p style={readout}>Reported: {reported.value.length}</p>
      </div>
    );
  },
};
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:8px;max-width:420px",
        FileUpload {
            multiple: true,
            on_files: Some(EventHandler::new(|files: Vec<String>| {
                let _ = files;
            })),
        }
        p { style: "margin:0;font-size:12px;opacity:0.7", "Reported: 0" }
    }
}
```

Rust 那一半是快照，所以处理器只是被声明、从不被调用；Vue 那一半是活的，选中文件时读数会变。

## 状态，以及被移除的那半拖放

`FileUploadStatus` 有五个变体——`Idle`（默认）、`Dragging`、`Uploading`、`Success` 与 `Error`——每一个都映射到框上的一个修饰类（`.hk-file-upload-dragging`、`-uploading`、`-success`、`-error`）。两半都只写过其中一个：一次非空的 change 会置为 `Success`。`Dragging`、`Uploading`、`Error` 与 `onError` / `on_error` 都是声明了却**没有任何代码路径写入**的表面——也没有任何 prop 暴露这个状态：旗标在两半里都是私有的，所以宿主根本无法透过声明的表面驱动这些状态。变体与修饰类只是为保持稳定形状而留着。在有别的东西设置它们之前，请把它们视为不可达。

拖放那一半在两半都刻意缺席，而理由值得知道，因为文案至今仍在承诺它。这个框曾经绑定 `dragover` / `dragleave` / `drop`，但浏览器的胶水层把每一个 `drag*` 事件都走一条通用通道，而那条通道的载荷只携带类型字符串：带类型的那几个处理器从未运行过，而 `DataTransfer.files`——被拖入文件名的唯一来源——根本不在这条通道上。只恢复高亮被否掉了，因为一个邀请你拖放却兑现不了的区域，等于在宣传这个组件满足不了的交互；而接受这次放下就意味着吞掉浏览器自己的默认行为（导航到被拖入的文件），静默丢掉用户的文件。选取文件仍然可用：输入的 `change` 事件是一条带类型的通道。

```hikari tsx
import { HkFileUpload } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "12px", maxWidth: "420px" };

export default () => (
  <div style={frame}>
    <HkFileUpload showPreview={false} uploadText="Choose the signed pages" />
    <HkFileUpload uploadText="Attach the manifest" showPreview />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;max-width:420px",
        FileUpload {
            upload_text: "Choose the signed pages".to_string(),
            show_preview: false,
        }
        FileUpload {
            upload_text: "Attach the manifest".to_string(),
            show_preview: true,
        }
    }
}
```

`showPreview: false` 时，框里只留下字形和那一行文案，当列表住在组件外面时，这就是该用的形状。

## 无障碍

- 那枚原生 `<input type="file">` 才是交互元素：它以 `opacity: 0` 覆盖住整个框，所以能被 Tab、Enter 与空格到达，并带有浏览器自己的文件选择器语义。
- 两半的标记里都没有 `label` 元素、没有标题、也没有 `aria-label`。可见文案是输入之外的 `<p>`，所以辅助技术拿不到这个控件的**名字**——请给这个框配一个你自己的可见 `<label for>` 或一个 `aria-label`。
- 被覆盖的区域是 `pointer-events: none`，把按下留在了输入上；因此字形和文字并不是各自独立的目标。
- 字形是装饰性的：Vue 那一半给它标了 `aria-hidden="true"`，Rust 那一半把同样的类与尺寸传给 `Icon` 且不带标签。预览行是普通 `div`，没有列表语义。
- 默认文案承诺了一次组件并不处理的拖放。这既是措辞问题，也是行为问题：如果这个承诺要紧，请传入你自己的 `uploadText`。
- 没有错误、提示或忙碌播报：`onError`、`Uploading` 与 `Error` 变体都不可达，也没有任何东西写入 `aria-live`。

<!-- api:start -->
## API

### Vue

**属性**

| 名称 | 类型 | 默认值 | 必填 |
| --- | --- | --- | --- |
| `multiple` | `Boolean` | `false` | — |
| `accept` | `String` | `""` | — |
| `maxSize` | `Number` | `10485760` | — |
| `showPreview` | `Boolean` | `true` | — |
| `uploadText` | `String` | `"Click or drag file to upload"` | — |
| `class` | `String` | `""` | — |
| `style` | `String` | `""` | — |
| `onFiles` | `Function as PropType<(files: string[]) => void>` | `undefined` | — |
| `onError` | `Function as PropType<(message: string) => void>` | `undefined` | — |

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

## 相关组件

- [HkFileField](./file-field.md)——同一枚输入，外加标题、消息行与清除按钮。
- [HkFilePickerField](./file-picker-field.md)——当值是路径而不是文件时。
- [HkFileBrowserDialog](./file-browser-dialog.md)——当文件住在远程文件系统上时。
- [HkInput](./input.md)——纯文本字段，当没有任何东西在上传时。
