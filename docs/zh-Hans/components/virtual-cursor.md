---
title: 虚拟光标
icon: mouse-pointer-2
component:
  layer: layer3
  group: window-desktop
  order: 150
  vue: HkVirtualCursor
---

# VirtualCursor

`HkVirtualCursor` 是远程鼠标的渲染那一半：一层指针浮层，坐在远程屏幕显示盒之上，用指针的**远程**坐标画出指针字形，另加两个真正的触摸目标——左键与右键两个瓣——让没有鼠标按键的手机也能点击。

- 当宿主掌握指针状态（一个 `useVirtualPointer` 循环，或遥控页面组装起来的整个拨号盘）并需要把它画在远程表面上时用它；组件本身只是呈现加两个瓣，从不与任何传输对话。
- 坐标是视口的百分比，所以底层画布的留白或填充变换会把字形连同像素一起带走；位置以远程像素到达，映射由组件负责。
- 整套遥控条——方向拨盘、滚轮格、键盘开关——是拨号盘 `HkRemoteInputDock`；本页只讲光标表面。

## 导入

`MASK_LEFT`（`0b001`）、`MASK_MIDDLE`（`0b010`）与 `MASK_RIGHT`（`0b100`）是与远程线路同一套按钮掩码；`buttons` 接收活的掩码，`press` 报告某一位的按下或抬起。

```tsx
import { HkVirtualCursor, MASK_LEFT, MASK_MIDDLE, MASK_RIGHT } from "@celestia-island/hikari";
import type { RemoteViewport, VirtualCursorSize } from "@celestia-island/hikari";
```

## 位置与百分比映射

`x` 与 `y` 必填，且是**远程像素**，不是 CSS 像素。字形用浮层盒的 `left` / `top` 百分比定位：

left% = viewport.width  > 0 ? (x / viewport.width)  * 100 : 0

top%  = viewport.height > 0 ? (y / viewport.height) * 100 : 0

宽度或高度为零的 `viewport` 会把两者都压成 `0%`，而不是除以零，所以请传真实的远程屏幕尺寸（`{ width, height }`），而不是页面的盒子。浮层本身是 `position: absolute; inset: 0`，铺在它被挂载进的那个东西上面，并带 `pointer-events: none`——指针下方的表面照常接收自己的手势。

```text
left% = viewport.width  > 0 ? (x / viewport.width)  * 100 : 0
top%  = viewport.height > 0 ? (y / viewport.height) * 100 : 0
```

```hikari tsx
import { HkVirtualCursor } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stage: CSSProperties = {
  position: "relative",
  width: "320px",
  height: "180px",
  background: "#0b0d12",
  borderRadius: "8px",
};
const viewport = { width: 1280, height: 720 };

export default () => (
  <div style={stage}>
    <HkVirtualCursor x={640} y={360} viewport={viewport} label="Remote pointer" />
  </div>
);
```

## 两个瓣与按下状态

两个瓣是真正的按钮元素（`type="button"`），位于箭头的尾部下方——可聚焦、可按、可取消。只要**它的位在 `buttons` 里被置位**，不论按下它的是本表面还是另一个表面，瓣就渲染成按住态（`data-held`）：

leftHeld  = (buttons & MASK_LEFT)  !== 0

rightHeld = (buttons & MASK_RIGHT) !== 0

所以宿主的掩码是光标**看起来**怎样的唯一真相。外壳的按住样式会用品牌强调色重绘那个瓣，用户借此看到一次拖动正在进行。

```text
leftHeld  = (buttons & MASK_LEFT)  !== 0
rightHeld = (buttons & MASK_RIGHT) !== 0
```

```hikari tsx
import { HkVirtualCursor, MASK_LEFT, MASK_RIGHT } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stage: CSSProperties = {
  position: "relative",
  width: "320px",
  height: "180px",
  background: "#0b0d12",
  borderRadius: "8px",
  overflow: "hidden",
};
const viewport = { width: 1280, height: 720 };

export default () => (
  <div style={stage}>
    <HkVirtualCursor
      x={300}
      y={200}
      viewport={viewport}
      buttons={MASK_LEFT | MASK_RIGHT}
      label="Remote pointer, both buttons held"
    />
  </div>
);
```

## 按压归属、事件与收尾

除 prop 之外，组件恰好只拥有一份状态：`pressedHere`，即**本表面**按下的那些位。规则是瓣只释放它自己按下的按钮，所以由另一个表面（拨号盘的拨号盘、宿主侧的按住）保持的拖动，能在这里的 `pointerleave` 之后活下来。

- `lobeDown(mask)`——如果该位已被别人按住（`(buttons & mask) !== 0 && (pressedHere & mask) === 0`），则什么都不做；否则它认领该位并发出 `press(mask, true)`。瓣绝不接管另一个持有者拥有的位：它的释放无法知道那个持有者还在，而提前释放会丢掉一次进行中的拖动。
- `lobeUp(mask)`——除非本表面拥有该位，否则什么都不做；否则它清除该位并发出 `press(mask, false)`。

瓣上的 `pointerup`、`pointerleave` 与 `pointercancel` 都会释放它，而每个瓣的 `pointerdown` 会调用 `preventDefault()`，好让浏览器自己的拖拽或选择吞不掉这次按压。卸载时（`onBeforeUnmount`）两个位都经同一个 `lobeUp` 释放，所以一次模式切换或一次掉线永远不会让某个远程按钮卡住。

```hikari tsx
import { HkVirtualCursor, MASK_LEFT, MASK_RIGHT } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const stage: CSSProperties = {
  position: "relative",
  width: "320px",
  height: "180px",
  background: "#0b0d12",
  borderRadius: "8px",
  overflow: "hidden",
};
const viewport = { width: 1280, height: 720 };
const mask = ref(0);
const log = ref<string[]>([]);

const column: CSSProperties = { display: "grid", gap: "12px" };

export default () => (
  <div style={column}>
    <div style={stage}>
      <HkVirtualCursor
        x={420}
        y={260}
        viewport={viewport}
        buttons={mask.value}
        label="Remote pointer, interactive"
        onPress={(button: number, down: boolean) => {
          mask.value = down ? mask.value | button : mask.value & ~button;
          const name = button === MASK_LEFT ? "left" : button === MASK_RIGHT ? "right" : "other";
          log.value = [...log.value.slice(-3), `${name} ${down ? "down" : "up"}`];
        }}
      />
    </div>
    <p>{log.value.length === 0 ? "Hold a lobe to press that remote button." : log.value.join(" · ")}</p>
  </div>
);
```
<!-- api:start -->
## API

### Vue

**属性**

| 名称 | 类型 | 默认值 | 必填 |
| --- | --- | --- | --- |
| `x` | `Number` | — | ✓ |
| `y` | `Number` | — | ✓ |
| `viewport` | `Object as PropType<RemoteViewport>` | — | ✓ |
| `buttons` | `Number` | `0` | — |
| `label` | `String` | `""` | — |
| `middle` | `Boolean` | `false` | — |
| `size` | `[String, Number] as PropType<VirtualCursorSize>` | `"md"` | — |

**事件**

| 事件 | 载荷 |
| --- | --- |
| `press` | `number, boolean` |

<!-- api:end -->

## 光标尺寸

`size` 设置光标缩放："sm"、"md"（默认）、"lg"，或作为 md 几何倍数使用的数字（1 = md，所以 1.5 是 1.5 倍大）。md 基准就是历史尺寸：18×27 箭头配 30×24 两瓣；md 默认让每个渲染像素保持原样。

组件只在解析出的缩放与 md 不同时，才在字形上写入 `--hk-virtual-cursor-scale` 自定义属性（样式表的回退值为 1），箭头与其两瓣的尺寸、文字字号与两瓣圆角都按它相乘，于是整个指针一起缩放。非有限或非正的数字回退到 md，而不是让光标塌缩。

## 无障碍

- 两个瓣是真正的按钮元素，`aria-label` 来自 i18n 表（`hikari::remoteInput.btn.left` / `.right`，回退到 "left button" / "right button"），所以它们可以用 Tab 键到达，并按名称播报。它们是这个表面上唯一可聚焦的部分——字形是装饰。
- 浮层根节点带 `role="presentation"` 与 `aria-label={label}`。presentation 角色会把名称从无障碍树里剥掉，所以 `label` prop 不会成为任何东西的无障碍名称：如果表面需要名称，请给光标周围的东西（远程屏幕区域）命名。传 `label` 无害，只是它不给浮层命名。
- 箭头 svg 是 `aria-hidden="true"`，两个瓣没有可见文字，所以两者都不带来噪音。
- 触摸上没有悬停：手指滑离一个瓣时会触发 `pointerleave`，从而释放按钮——这是刻意的，因为一个用户看不见的卡住的远程按钮，比丢掉一次拖动更糟。
- 卸载会释放按住的按钮，所以导航离开永远不会把远端留在拖动中途。

## 相关组件

- [ImagePreview](./image-preview.md)——抗加载的图片格，当光标底下是一张图而不是整块远程屏幕时用它。
