---
title: 虚拟鼠标触控板
icon: mouse
component:
  layer: layer3
  group: window-desktop
  order: 170
  vue: HkVirtualMousePad
---

# VirtualMousePad

`HkVirtualMousePad` 是虚拟鼠标的触控平面：在它的表面上拖动会移动宿主已经拥有的指针，三个鼠标键要么贴着指针，要么放在宿主的 Dock 里。它从不自建指针状态——宿主传入自己已经驱动的那个 `useVirtualPointer` 实例，平面把手势变成该实例的状态迁移。

- 当远端屏幕由「随手指移动」的指针驱动（虚拟鼠标模型，而非直接触控）时使用它。
- 它只是手势表面与按键座位：没有会话、没有传输、没有画面。
- 该组件**仅 Vue 版**——Rust crate 没有远程输入表面。

## 导入

```tsx
import { HkVirtualMousePad, useVirtualPointer } from "@celestia-island/hikari";
```

`HkVirtualMousePad` 接受四个 prop，且不发出事件：

- `mode`（`"follow"` 或 `"planar"`，必填）选择交互模型；
- `pointer`（`UseVirtualPointer`，必填）是宿主唯一的指针状态机；
- `viewport`（`RemoteViewport`，必填）是指针所在的远端像素空间；
- `buttonsTarget`（`HTMLElement`，可选）是 planar 三键座位的渲染位置——通常是 Dock 栏里的一个座位。

## 两种模型

**follow** 组合 `HkVirtualCursor` 并打开它可选的中间瓣：三个按键就贴在指针旁边，拇指本来就在那里。

**planar** 处处只能移动：整个表面拖动指针，三个按键通过**作用域** `buttons` 插槽暴露。宿主拿到 `press(mask, down, pointerId?)`、`held`（当前掩码）与 `pressed`（本平面按下的位）；`press` 走平面自己的「一位一持有者」路径，并且只接受 `MASK_LEFT` / `MASK_MIDDLE` / `MASK_RIGHT`——其它位会被忽略。传入 `buttonsTarget`——宿主放在 Dock 栏里那个座位的元素——座位会被传送到那里；没有目标时按键内联渲染，独立示例依然可用。宿主切回 `follow`、清空目标，或目标元素离开文档时，平面会释放自己仍持有的位，所以消失的座位不会把远端按键卡住。带上来源 `pointerId` 时，平面的窗口级 pointerup/cancel 也能释放「按下后宿主把按钮删掉」的位；省略它则该释放由宿主负责。

```tsx
import { MASK_LEFT, type HkVirtualMousePadButtonsSlot } from "@celestia-island/hikari";

// A host button styled through the seat slot:
const seatSlot = (slot: HkVirtualMousePadButtonsSlot) => (
  <button
    type="button"
    aria-pressed={(slot.pressed & MASK_LEFT) !== 0}
    onPointerdown={(event) => slot.press(MASK_LEFT, true, event.pointerId)}
    onPointerup={() => slot.press(MASK_LEFT, false)}
  >
    left
  </button>
);
```

```hikari tsx
import { HkVirtualMousePad, useVirtualPointer } from "@celestia-island/hikari";
import { defineComponent, ref } from "vue";
import type { CSSProperties } from "vue";

export default defineComponent({
  name: "VirtualMousePadDemo",
  setup() {
    const viewport = ref({ width: 1280, height: 720 });
    const readout = ref("no frames yet");
    const pointer = useVirtualPointer(viewport, {
      pointer: (x: number, y: number, buttons: number) => {
        readout.value = `${x}, ${y} · buttons ${buttons}`;
      },
      wheel: () => {},
    });
    const surface: CSSProperties = { position: "relative", height: "280px", border: "1px solid #ccc", borderRadius: "8px", background: "#0d1117" };
    return () => (
      <div>
        <div style={surface}>
          <HkVirtualMousePad mode="follow" pointer={pointer} viewport={viewport.value} />
        </div>
        <p>{readout.value}</p>
      </div>
    );
  },
});
```

示例绘制了一个带 `position: relative` 的「无尺寸会话表面」，因为平面是绝对定位的覆盖层：它覆盖其包含块，而每次拖动都以那个盒子换算。

## 一份指针状态，一位持有者

平面产生三类迁移，全部经过宿主传入的指针：读取 `state`（指针位置与按住的位），拖动调用 `nudge`，按键瓣调用 `press`。因此宿主的 sink 能看到每一帧——第二份局部状态机会分叉真相，这就是平面以 prop 接收 `pointer`、而不自己调用组合式函数的原因。

平面绝不接管另一个表面已经按住的位：只有当平面自己的 `pressedHere` 集合里没有该位（即别的表面按着）时才会发出按下，并且只为自己按下的位发出松开。宿主侧的 `RemoteButtonActions` 契约在发送线帧前会并集所有持有者——每一位只有一位持有者。


`buttons` 插槽是**作用域插槽**：`press` 走平面自己的「一位一持有者」路径并喂同一个指针状态，第三个参数传入来源 `pointerId` 时，平面的窗口级 pointerup/cancel 也能释放「按下后宿主把按钮删掉」的位；省略 `pointerId` 时该释放由宿主负责。平面的 mode/目标变化与卸载仍会释放自己持有的位。`press` 只接受 `MASK_LEFT` / `MASK_MIDDLE` / `MASK_RIGHT`，其它位被忽略；插槽载荷的类型是导出的 `HkVirtualMousePadButtonsSlot`。

```hikari tsx
import { HkVirtualMousePad, useVirtualPointer } from "@celestia-island/hikari";
import { defineComponent, ref } from "vue";
import type { CSSProperties } from "vue";

export default defineComponent({
  name: "PlanarPadDemo",
  setup() {
    const seat = ref<HTMLElement | null>(null);
    const viewport = ref({ width: 1280, height: 720 });
    const readout = ref("no frames yet");
    const pointer = useVirtualPointer(viewport, {
      pointer: (x: number, y: number, buttons: number) => {
        readout.value = `${x}, ${y} · buttons ${buttons}`;
      },
      wheel: () => {},
    });
    const surface: CSSProperties = { position: "relative", height: "260px", border: "1px solid #ccc", borderRadius: "8px", background: "#0d1117" };
    const bar: CSSProperties = { display: "flex", gap: "6px", marginTop: "8px" };
    return () => (
      <div>
        <div style={surface}>
          <HkVirtualMousePad
            mode="planar"
            pointer={pointer}
            viewport={viewport.value}
            buttonsTarget={seat.value}
          />
        </div>
        <div style={bar} ref={seat} />
        <p>{readout.value}</p>
      </div>
    );
  },
});
```

<!-- api:start -->
## API

### Vue

**属性**

| 名称 | 类型 | 默认值 | 必填 |
| --- | --- | --- | --- |
| `mode` | <code>String as PropType&lt;"follow" &#124; "planar"&gt;</code> | — | ✓ |
| `pointer` | `Object as PropType<UseVirtualPointer>` | — | ✓ |
| `viewport` | `Object as PropType<RemoteViewport>` | — | ✓ |
| `buttonsTarget` | <code>Object as PropType&lt;HTMLElement &#124; null&gt;</code> | `null` | — |

<!-- api:end -->

## 无障碍

- 平面根节点是有标签的 `group`（“Virtual mouse pad”）。
- 拖动仅面向指针，并且诚实：键盘用户通过宿主自己的可聚焦控件驱动远端指针，而不是通过触控平面。
- 三个座位按钮是带本地化可访问名称的真按钮，按住的按钮暴露 `data-held`，所以按下状态不依赖颜色。
- 在 `planar` 模式里按钮就是宿主的 Dock 座位，因此它们的焦点顺序跟随 Dock，而不是平面。

## 相关组件

- [VirtualCursor](./virtual-cursor.md) —— follow 模式所组合的渲染指针。
- [RemoteInputDock](./remote-input-dock.md) —— 承载 planar 按键座位的 Dock 栏。
- [VirtualKeyboard](./virtual-keyboard.md) —— 同一远程控制表面的按键部分。
