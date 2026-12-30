---
title: ImageMarkerLayer
icon: message-square-dot
component:
  layer: layer3
  group: media-viewer
  order: 632
  vue: HkImageMarkerLayer
---

# ImageMarkerLayer

`HkImageMarkerLayer` 是图像标注的弹幕半边：每个带 `note` 的形状在其徽标点（导出器编号的同一个点）得到一个标记，在用户悬停或点按之前缩成一个点。打开的标记在 [Popover](./popover.md) 里显示备注：桌面视口锚定在点旁边，手机上升为底部面板，备注正文放在限高的滚动容器里。`editor` 槽由宿主挂自己的输入框；本层只管开合状态与 `update` 回写。

- 标记是查看器 `overlay` 槽里以图像像素定位的 `<circle>`；点的大小经 `zoom` 换算在屏幕上保持恒定。没有 note 的形状没有标记——note 就是标记。
- 点击、Enter 或空格切换标记；`openOnHover`（桌面默认）时悬停短暂延迟后打开；Escape、背景或外部点击关闭。打开的点变大为 18 屏幕像素（宿主把 `dotSize` 设得更大时保持该大小）并换色。
- 弹层标题是形状的打印序号（数组顺序），备注与导出位图上的编号对得上。
- 弹层带的是内容内边距——`popoverPadding`，共享的容器内边距档位，默认 `sm`（8px）——而不是玻璃 chrome 那 4px 的菜单内边距：`editor` 槽通常是一个带边框的输入框，4px 时它的角会撞上面板的角，12px 则像是在四周留了一圈松散的空隙（用户报告 2026-12-30）。宿主可以按实例重调这一档位。
- 备注正文在 `HkScrollContainer` 里滚动（桌面限高 `min(40vh, 14rem)`；面板形态由 popover 自身的 max-height 限制）。超过 `maxNoteLength` 的备注截断并加省略号。
- `editor` 槽收到 `{ shape, note, commit, close }`：调用 `commit(text)` 发出 `update(id, text)`；空 note 通知宿主清空——宿主写回空 note 后标记才关闭。形状数组归宿主，由宿主应用更新。
- 形状消失或 note 被清空时标记自动关闭——在悬停延迟内发生也一样；图片尺寸（`width` / `height`）变化时整层关闭。缩放变化时打开的弹层重新锚到点的新位置（宿主不会看到一关一开）。
- 弹层的可访问名（手机面板标题）是打印序号，或 `markerTitle(index, note)` 的返回值——本层不自带文案。点的可访问名是 note 的首行，按 `ariaExcerptLength` 摘录。
- 与同级编辑器同挂在一个查看器 overlay 里时，编辑器持有选中态期间标记让出指针（`.hk-image-viewer-overlay:has(.hk-image-annotator.is-selecting) .hk-image-marker { pointer-events: none }`），同时带点与手柄的角仍可拖动；选中态一清，标记立刻恢复可点。 `:has()` 选择器需要常青引擎（Chrome/Edge 105+、Firefox 121+、Safari 15.4+），与 hikari 其它使用 `:has()` 的样式表同一底线。
- 实例暴露 `open(id)`（锚到该形状的点；没有 note 的形状、以及点还没渲染出来的形状都被拒绝——请在渲染后调用）、`close()` 与 `openId`，供宿主从自己的工具栏驱动。
- `[D]` 仅 Vue：该组件没有 Rust 镜像。

## Import

```tsx
import { HkImageMarkerLayer } from "@celestia-island/hikari";
```

## 与查看器组合

overlay 槽把图像空间坐标系交给标记层；宿主持有形状列表并回写备注。

```hikari tsx
import { ref } from "vue";
import {
  HkImageMarkerLayer,
  HkImageViewer,
  type HkImageAnnotationShape,
  type HkImageViewerOverlaySlotProps,
} from "@celestia-island/hikari";

const src = "https://example.com/screenshot.png";
const shapes = ref<HkImageAnnotationShape[]>([
  { id: "s1", kind: "rect", x: 120, y: 80, width: 300, height: 200, color: "#e11d48", strokeWidth: 3, note: "This total does not add up" },
]);

export default {
  setup() {
    return () => (
      <HkImageViewer src={src} alt="Screenshot">
        {{ overlay: ({ width, height, zoom }: HkImageViewerOverlaySlotProps) => (
          <HkImageMarkerLayer
            width={width}
            height={height}
            zoom={zoom}
            shapes={shapes.value}
            onUpdate={(id: string, note: string) => {
              shapes.value = shapes.value.map((shape) => (shape.id === id ? { ...shape, note } : shape));
            }}
          />
        ) }}
      </HkImageViewer>
    );
  },
};
```

## 在宿主输入框里编辑备注

编辑器槽不带成见：这里是一个文本域加两个按钮，chest 里则是对话输入框（含语音）。

```hikari tsx
import { ref } from "vue";
import { HkButton, HkImageMarkerLayer, HkTextarea } from "@celestia-island/hikari";
import type { HkImageAnnotationShape } from "@celestia-island/hikari";

const shapes = ref<HkImageAnnotationShape[]>([]);
const draft = ref("");

export default {
  setup() {
    return () => (
      <div style={{ position: "relative", width: "800px", height: "600px" }}>
        <HkImageMarkerLayer
          width={800}
          height={600}
          shapes={shapes.value}
          onUpdate={(id: string, note: string) => {
            shapes.value = shapes.value.map((shape) => (shape.id === id ? { ...shape, note } : shape));
          }}
        >
          {{
            editor: ({ note, commit, close }: { note: string; commit: (next: string) => void; close: () => void }) => (
              <div>
                <HkTextarea modelValue={note} onUpdate:modelValue={(v: string) => (draft.value = v)} rows={3} />
                <HkButton size="sm" variant="primary" onClick={() => commit(draft.value)}>Save</HkButton>
                <HkButton size="sm" variant="ghost" onClick={close}>Cancel</HkButton>
              </div>
            ),
          }}
        </HkImageMarkerLayer>
      </div>
    );
  },
};
```

<!-- api:start -->
## API

### Vue

**属性**

| 名称 | 类型 | 默认值 | 必填 |
| --- | --- | --- | --- |
| `shapes` | `Array as PropType<HkImageAnnotationShape[]>` | `() => []` | — |
| `width` | `Number` | — | ✓ |
| `height` | `Number` | — | ✓ |
| `zoom` | `Number` | `1` | — |
| `dotSize` | `Number` | `14` | — |
| `maxNoteLength` | `Number` | `2000` | — |
| `label` | `String` | `undefined` | — |
| `openOnHover` | `Boolean` | `true` | — |
| `markerTitle` | `Function as PropType<(index: number, note: string) => string>` | `undefined` | — |
| `ariaExcerptLength` | `Number` | `80` | — |
| `popoverPadding` | `String as PropType<HkPad>` | `"sm"` | — |

**事件**

| 事件 | 载荷 |
| --- | --- |
| `update` | `string, string` |
| `open` | <code>string &#124; null</code> |

<!-- api:end -->
