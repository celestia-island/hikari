---
title: 虛擬滑鼠觸控板
icon: mouse
component:
  layer: layer3
  group: window-desktop
  order: 170
  vue: HkVirtualMousePad
---

# VirtualMousePad

`HkVirtualMousePad` 是虛擬滑鼠的觸控平面：在它的表面上拖曳會移動宿主已經擁有的指標，三個滑鼠鍵不是貼著指標，就是放在宿主的 Dock 裡。它從不自行建立指標狀態——宿主傳入自己已在驅動的那個 `useVirtualPointer` 實例，平面把 gestures 變成該實例的狀態轉移。

- 當遠端畫面由「隨手指移動」的指標驅動（虛擬滑鼠模型，而非直接觸控）時使用它。
- 它只是手勢表面與按鍵座席：沒有工作階段、沒有傳輸、沒有畫面。
- 這個元件**僅 Vue 版**——Rust crate 沒有遠端輸入表面。

## 匯入

```tsx
import { HkVirtualMousePad, useVirtualPointer } from "@celestia-island/hikari";
```

`HkVirtualMousePad` 接受四個 prop，且不送出事件：

- `mode`（`"follow"` 或 `"planar"`，必填）選擇互動模型；
- `pointer`（`UseVirtualPointer`，必填）是宿主唯一的指標狀態機；
- `viewport`（`RemoteViewport`，必填）是指標所在的遠端像素空間；
- `buttonsTarget`（`HTMLElement`，選用）是 planar 三鍵座席的渲染位置——通常是 Dock 列裡的一個座席。

## 兩種模型

**follow** 組合 `HkVirtualCursor` 並開啟它選用的中間瓣：三個按鍵就貼在指標旁邊，拇指本來就在那裡。

**planar** 處處只能移動：整個表面拖曳指標，三個按鍵透過**作用域** `buttons` 插槽暴露。宿主拿到 `press(mask, down, pointerId?)`、`held`（目前遮罩）與 `pressed`（本平面按下的位元）；`press` 走平面自己的「一位一持有者」路徑，並且只接受 `MASK_LEFT` / `MASK_MIDDLE` / `MASK_RIGHT`——其它位元會被忽略。傳入 `buttonsTarget`——宿主放在 Dock 列裡那個座席的元素——座席會被傳送到那裡；沒有目標時按鍵以內聯方式渲染，獨立範例依然可用。宿主切回 `follow`、清空目標，或目標元素離開文件時，平面會釋放自己仍持有的位元，所以消失的座席不會把遠端按鍵卡住。帶上來源 `pointerId` 時，平面的視窗層級 pointerup/cancel 也能釋放「按下後宿主把按鈕刪掉」的位元；省略它則該釋放由宿主負責。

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

範例繪製了一個帶 `position: relative` 的「無尺寸工作階段表面」，因為平面是絕對定位的覆蓋層：它覆蓋其包含區塊，而每次拖曳都以那個盒子換算。

## 一份指標狀態，一位持有者

平面產生三類轉移，全部經過宿主傳入的指標：讀取 `state`（指標位置與按住的位元），拖曳呼叫 `nudge`，按鍵瓣呼叫 `press`。因此宿主的 sink 能看到每一幀——第二份局部狀態機會分叉真相，這就是平面以 prop 接收 `pointer`、而不自行呼叫組合式函式的原因。

平面絕不接管另一個表面已經按住的位元：只有當平面自己的 `pressedHere` 集合裡沒有該位元（即別的表面按著）時才會送出按下，並且只為自己按下的位元送出放開。宿主側的 `RemoteButtonActions` 契約在送出線路影格前會聯集所有持有者——每個位元只有一位持有者。


`buttons` 插槽是**作用域插槽**：`press` 走平面自己的「一位一持有者」路徑並餵同一個指標狀態，第三個參數傳入來源 `pointerId` 時，平面的視窗層級 pointerup/cancel 也能釋放「按下後宿主把按鈕刪掉」的位元；省略 `pointerId` 時該釋放由宿主負責。平面的 mode/目標變更與卸載仍會釋放自己持有的位元。`press` 只接受 `MASK_LEFT` / `MASK_MIDDLE` / `MASK_RIGHT`，其它位元被忽略；插槽載荷的型別是匯出的 `HkVirtualMousePadButtonsSlot`。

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

**屬性**

| 名稱 | 類型 | 預設值 | 必填 |
| --- | --- | --- | --- |
| `mode` | <code>String as PropType&lt;"follow" &#124; "planar"&gt;</code> | — | ✓ |
| `pointer` | `Object as PropType<UseVirtualPointer>` | — | ✓ |
| `viewport` | `Object as PropType<RemoteViewport>` | — | ✓ |
| `buttonsTarget` | <code>Object as PropType&lt;HTMLElement &#124; null&gt;</code> | `null` | — |

<!-- api:end -->

## 無障礙

- 平面根節點是有標籤的 `group`（“Virtual mouse pad”）。
- 拖曳僅面向指標，並且誠實：鍵盤使用者透過宿主自己的可聚焦控制項驅動遠端指標，而不是透過觸控平面。
- 三個座席按鈕是帶在地化可存取名稱的真按鈕，按住的按鈕暴露 `data-held`，所以按下狀態不依賴顏色。
- 在 `planar` 模式裡按鈕就是宿主的 Dock 座席，因此它們的焦點順序跟隨 Dock，而不是平面。

## 相關元件

- [VirtualCursor](./virtual-cursor.md) —— follow 模式所組合的渲染指標。
- [RemoteInputDock](./remote-input-dock.md) —— 承載 planar 按鍵座席的 Dock 列。
- [VirtualKeyboard](./virtual-keyboard.md) —— 同一遠端控制表面的按鍵部分。
