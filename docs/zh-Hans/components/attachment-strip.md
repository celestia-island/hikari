---
title: 附件条
icon: paperclip
component:
  layer: layer2
  group: fields
  order: 140
  vue: HkAttachmentStrip
  rust: AttachmentStrip
---

# 附件条

`HkAttachmentStrip` 是作为展示部件的输入框附件条：图片与视频渲染为媒体图块，其余文件渲染为紧凑芯片，上传中显示进度遮罩，并带一条居中的深色遮罩动作行（预览眼睛 + 移除 X），在悬停、键盘聚焦或点击固定时显现。

宿主拥有每个条目与上传本身。组件只渲染传入的列表，并通过事件请求两件事：`preview` 上报眼睛按下（仅条目就绪时），`remove` 上报 X 按下（始终上报）。它不上传、不修改、也不删除任何东西。

- 凡是输入框接收文件、上传状态归宿主的场合——聊天、邮件、报告表单——都可以用它，让图块行、进度与动作成为同一套标准部件，而不是每个产品各画一排。
- 单张需要加载与错误状态的持久图片用 [HkImagePreview](./image-preview.md)；预览打开的全窗口查看器用 [HkImageViewer](./image-viewer.md)。
- 动作行本身复用 [HkIconButton](./icon-button.md)，上传进度复用 [HkProgressRing](./progress-ring.md)。

## 导入

```tsx
import { HkAttachmentStrip, type HkAttachmentStripItem } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // AttachmentStrip, AttachmentStripItem
use hikari_components::prelude::*; // rsx!, VNode, EventHandler
```

Rust 形态是普通函数 `AttachmentStrip(AttachmentStripProps { ... })`。在 `rsx!` 里每个 prop 都可以省略；`items` 默认为空列表，所以宿主即使什么都不配置也能渲染。

## 开始使用

由宿主状态提供列表。眼睛只负责上报，预览的具体含义由宿主决定。X 上报条目 id，想要删除的宿主自己过滤列表。

```hikari tsx
import { HkAttachmentStrip, type HkAttachmentStripItem } from "@celestia-island/hikari";
import { ref } from "vue";

const previewed = ref("");

export default {
  setup() {
    const items = ref<HkAttachmentStripItem[]>([
      { id: "photo", name: "photo.png", mediaType: "image/png", size: 1536, preview: "/photo.png" },
      { id: "clip", name: "clip.mp4", mediaType: "video/mp4", size: 2621440, preview: "/clip.mp4" },
      { id: "draft", name: "draft.png", mediaType: "image/png", size: 4096, preview: "/draft.png", progress: 40 },
      { id: "report", name: "report.pdf", mediaType: "application/pdf", size: 3221225472 },
    ]);

    return () => (
      <div style={{ display: "grid", gap: "12px", maxWidth: "560px" }}>
        <HkAttachmentStrip
          items={items.value}
          onPreview={(item: HkAttachmentStripItem) => { previewed.value = item.name; }}
          onRemove={(id: string) => { items.value = items.value.filter((entry) => entry.id !== id); }}
        />
        <p style={{ margin: 0, fontSize: "12px" }}>
          {previewed.value ? "Previewing " + previewed.value : "Click a tile to pin its actions, then press the eye."}
        </p>
      </div>
    );
  },
};
```

无论列表以什么顺序传入，动作行都先渲染媒体图块、再渲染文件芯片；这样图片带保持稳定，文件从后方补齐。

## 媒体图块与文件芯片

条目的 `mediaType` 以 `image/` 或 `video/` 开头，并且带有 `preview` URL 时，渲染为媒体图块。其余条目——包括尚无预览的媒体 MIME 类型——渲染为紧凑文件芯片。

- 媒体图块是 72×48 像素的圆角边框框体，内容溢出裁剪。图片渲染为 `<img>`；视频渲染为 `<video muted playsinline preload="metadata">`，上面覆盖一层 25% 黑色居中压暗与 16px 播放字形。
- 文件芯片是一条内联行：文件名（最长 140px 省略）加等宽字体的格式化大小。24px 最小高度正好容纳 16px 图标档位的焦点环。
- 大小来自共享的 `formatBytes` 助手，因此芯片读出 `1.5 KiB`、`2.5 MiB`、`3.0 GiB`，与聊天套件其他部分一致。

## 进度与就绪

`progress` 取值 0 到 100；缺省或 100 表示就绪。条目上传中时：

- 媒体图块以 30% 黑色遮罩盖住画面，并在中央显示 20px 进度环（线宽 2）；
- 文件芯片在文件名之前显示 14px 内联进度环；
- 眼睛按钮禁用，并且绝不会发出 `preview`；
- 移除 X 保持可用，并继续发出 `remove`。

就绪只是一个阈值判断，而不是状态机：`(item.progress ?? 100) >= 100`。需要错误状态的宿主应自行画出错误提示，不要混入动作行的展示逻辑。

## 动作行

每个图块都携带一条动作行：覆盖整块的遮罩层（`position: absolute` 加 `inset: 0`），底色为 55% 黑色遮罩，两个按钮在横纵两轴都居中，间距半 rem。按钮对始终相同：

1. 预览眼睛（ghost 图标按钮），然后
2. 移除 X（ghost 图标按钮）。

尺寸档位来自 hikari 的阶梯，而不是座位自造：48px 媒体图块用 24，文件芯片用 16。座位样式表只允许覆盖 INK 与 WASH（`--hi-icon-button-icon-color`、`--hi-icon-button-icon-color-active`、`--hi-icon-button-bg-hover`、`--hi-icon-button-bg-active`），因为这一行是深色遮罩。按钮框体、字形与焦点环仍归图标按钮自己，标准控件不会在图块内被改尺寸。

## 显示与固定

静息时动作行为 `opacity: 0` 且 `pointer-events: none`。以下任一条件都会让它可见且可交互：

- 图块悬停（指针设备）；
- `:focus-within`（即使动作行透明，键盘焦点仍能到达移除按钮）；
- `.is-revealed` 点击固定（触屏设备没有悬停）。

点击图块会把它固定打开；再次点击取消；点击另一个图块会切换固定。组件之外的任意点击都会清除固定，被固定的条目从列表中消失也会清除。落在动作行本身的点击绝不能反弹成图块固定——禁用的按钮是 `pointer-events: none`，点按会落到动作行上，而图块处理器会忽略 `.hk-attachment-strip-actions` 内部的任何目标。

## Rust 镜像

`AttachmentStrip` 是静态镜像：相同的图块、相同的媒体优先顺序、相同的动作对与进度遮罩，没有上传也没有状态。它默认渲染静息快照；传入 `force_revealed` 可让每个图块带上 `.is-revealed`（显现快照），供文档、截图和仅触屏的表面使用。

```hikari rust
let items = vec![
    AttachmentStripItem::new("photo", "photo.png", "image/png", 1536).preview("/photo.png"),
    AttachmentStripItem::new("clip", "clip.mp4", "video/mp4", 2621440).preview("/clip.mp4"),
    AttachmentStripItem::new("draft", "draft.png", "image/png", 4096)
        .preview("/draft.png")
        .progress(40.0),
    AttachmentStripItem::new("report", "report.pdf", "application/pdf", 3221225472),
];
rsx! {
    div { style: "display:grid;gap:12px;max-width:560px",
        AttachmentStrip {
            items: items.clone(),
            force_revealed: false,
            class: String::new(),
        }
        AttachmentStrip {
            items: items,
            force_revealed: true,
            class: String::new(),
        }
    }
}
```

与 Vue 的差异（已记录，非偶然）：

- `[D]` 没有图块固定或悬停状态机。Vue 拥有 `revealedId`、文档点击监听以及点击/外部点击的编排，并让 CSS 在悬停与聚焦时显现动作行。镜像没有逐实例组件状态，因此只渲染静息或 `force_revealed`；需要交互行状态的宿主自行驱动。
- `[D]` 眼睛字形是内联标记。hikari-icons 没有 Eye 成员；镜像在图标按钮插槽里通过 `dangerous_inner_html` 挂载同一份 lucide 眼睛标记（沿用 HkPasswordSurface 的先例）。
- `[D]` 文件大小遵循 Vue `formatBytes` 的字符串，十进制恰好一半的情形也包括在内：镜像像 JavaScript 的 `toFixed` 一样远离零舍入（Rust 自带的 `{:.1}` 会舍入到偶数）。
- `[D]` 不驱动媒体元素。镜像只写出 `<img>` 与 `<video>` 标记，从不订阅加载或元数据事件——素材与上传都归宿主。

## 无障碍

- 两个按钮都带本地化名称：`hikari::attachmentStrip.preview`（“预览”）与 `hikari::attachmentStrip.remove`（“移除”）。上传中眼睛是真正的 `disabled` 按钮，辅助技术会报告其不可用；移除按钮保持可用。
- 键盘用户通过 `:focus-within` 到达按钮对，无需悬停即可让动作行显现。按钮保留标准图标按钮焦点环。
- 图片替代文本是条目名称。视频画面是装饰性预览框：动作对负责名称，可见的时长或状态文案由宿主提供。
- 进度环带有 `role="progressbar"` 与来自 `HkProgressRing` 的 `aria-valuenow`，因此上传中的条目会播报百分比，而不是一块沉默的压暗。

## 相关组件

- [HkImagePreview](./image-preview.md) —— 单张带加载与错误状态的持久图片图块。
- [HkImageViewer](./image-viewer.md) —— 预览可打开进入的全窗口表面。
- [HkIconButton](./icon-button.md) —— 动作对所复用的标准图标按钮。
- [HkProgressRing](./progress-ring.md) —— 上传进度遮罩背后的进度环。

<!-- api:start -->
## API

### Vue

**属性**

| 名称 | 类型 | 默认值 | 必填 |
| --- | --- | --- | --- |
| `items` | `Array as PropType<HkAttachmentStripItem[]>` | `() => []` | — |

**事件**

| 事件 | 载荷 |
| --- | --- |
| `preview` | `HkAttachmentStripItem` |
| `remove` | `string` |

### Rust

**属性** — `AttachmentStrip`

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `items` | `Vec<AttachmentStripItem>` | `[]` | Attachment rows — parent-owned upload state (Vue: `items`). |
| `force_revealed` | `bool` | `false` | Pin every tile action row open (Vue: hover / focus / the click pin; the mirror has no state, so this is the revealed snapshot). |
| `class` | `String` | `""` | Host class appended after `.hk-attachment-strip`. |
| `on_preview` | `Option<EventHandler<AttachmentStripItem>>` | `None` | The eye was pressed on a READY item (Vue: `preview` emit). |
| `on_remove` | `Option<EventHandler<String>>` | `None` | The X was pressed (Vue: `remove` emit; fires regardless of readiness). |

<!-- api:end -->
