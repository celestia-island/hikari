---
title: 虛擬游標
icon: mouse-pointer-2
component:
  layer: layer3
  group: window-desktop
  order: 150
  vue: HkVirtualCursor
---

# VirtualCursor 虛擬游標

`HkVirtualCursor` 是遠端滑鼠的渲染那一半：一個指標疊加層坐在遠端螢幕顯示盒之上，以指標的**遠端**座標畫指標字形，加上兩個真觸控目標——左與右鍵瓣——讓沒有滑鼠鍵的手機也能點。

- 當宿主擁有指標狀態（一個 `useVirtualPointer` 迴圈，或遠端控制頁所組裝的整個撥號盤）並需要它畫在遠端表面之上時用它；元件本身是呈現加瓣，永不與傳輸對話。
- 座標是視窗區的百分比，所以底層畫布的黑邊或填滿轉換帶著字形與像素一起走；位置以遠端像素到達，而對映是元件的。
- 整個遠端控制條——方向墊、滾輪格、鍵盤切換——是撥號盤 `HkRemoteInputDock`；本頁只涵蓋游標表面。

## 匯入

```tsx
import { HkVirtualCursor, MASK_LEFT, MASK_MIDDLE, MASK_RIGHT } from "@celestia-island/hikari";
import type { RemoteViewport, VirtualCursorSize } from "@celestia-island/hikari";
```

`MASK_LEFT`（`0b001`）、`MASK_MIDDLE`（`0b010`）與 `MASK_RIGHT`（`0b100`）是遠端線路所用的同一個按鈕遮罩；`buttons` 取活遮罩而 `press` 回報單一位元落下或升起。

## 位置與百分比對映

`x` 與 `y` 必填，而且是**遠端像素**，不是 CSS 像素。字形以疊加盒的 `left` / `top` 百分比放置：

```text
left% = viewport.width  > 0 ? (x / viewport.width)  * 100 : 0
top%  = viewport.height > 0 ? (y / viewport.height) * 100 : 0
```

零寬或零高的 `viewport` 把兩者都塌成 `0%` 而不是除以零，所以請傳真實遠端螢幕尺寸（`{ width, height }`）而不是頁面的盒子。疊加層自己是它所掛載於其內的任何東西之上的 `position: absolute; inset: 0`，帶 `pointer-events: none`——指標下的表面繼續接收自己的手勢。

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

字形從熱點往下往右垂：樣式表畫 18×27 箭頭並把盒子每個方向挪一像素，所以指標在遠端螢幕正中心時畫在略偏中心右下。那是指標的真實形狀，不是錯位。箭頭刻意是固定淺色墨配深色輪廓而不是主題墨，因為遠端表面在每個應用主題裡都是深色——與終端機同樣的教義，遠端畫布不跟隨頁面調色板。

## 兩個瓣與按下狀態

兩個瓣是箭頭尾部下方的真按鈕元素（`type="button"`）——可聚焦、可按壓、可取消。只要**它的位元在 `buttons` 裡設著**，瓣就渲染成按住（`data-held`），不論是這個表面按的還是另一個。

```text
leftHeld  = (buttons & MASK_LEFT)  !== 0
rightHeld = (buttons & MASK_RIGHT) !== 0
```

所以宿主的遮罩是游標*看起來*如何的唯一真相。外殼的按住樣式以品牌強調色重繪瓣，那就是使用者看到拖曳正在進行的方式。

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

兩個瓣在樣本裡都亮著，因為兩個位元都在遮罩裡。超出範圍的 `buttons` 值（過期遮罩、帶這個表面永不設的位元的線路值）默默不多亮任何東西——只讀上面兩個位元；中間位元在這裡永不被諮詢。

## 按壓歸屬、事件與拆卸

元件除 props 之外正好擁有一塊狀態：`pressedHere`，**這個表面**放下的位元集合。規則是瓣只釋放它按過的按鈕，所以另一個表面（撥號盤的鍵盤、宿主側長按）持有的拖曳在這裡的 `pointerleave` 中存活。

- `lobeDown(mask)` —— 位元已被別人持有時是空操作（`(buttons & mask) !== 0 && (pressedHere & mask) === 0`）；否則它認領位元並發出 `press(mask, true)`。瓣永不接管別人擁有的位元：它的釋放無法知道另一個持有者還在，而提早釋放會丟掉進行中的拖曳。
- `lobeUp(mask)` —— 除非這個表面擁有該位元，否則空操作；然後清掉它並發出 `press(mask, false)`。

瓣上的 `pointerup`、`pointerleave` 與 `pointercancel` 都釋放它，而每個瓣的 `pointerdown` 呼叫 `preventDefault()`，所以瀏覽器自己的拖曳或選取無法吞掉按壓。卸載時（`onBeforeUnmount`）兩個位元經由同一個 `lobeUp` 釋放，所以模式翻轉或掉的工作階段永不留下鎖住的遠端按鈕。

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

樣本是互動那個：按住一個瓣，遮罩經宿主往返，所以瓣按住期間保持亮——而在頁面別處釋放的瓣（按著時 `pointerleave`）發出自己的 `false`。釋放左位元不碰右邊那個。
<!-- api:start -->
## API

### Vue

**屬性**

| 名稱 | 類型 | 預設值 | 必填 |
| --- | --- | --- | --- |
| `x` | `Number` | — | ✓ |
| `y` | `Number` | — | ✓ |
| `viewport` | `Object as PropType<RemoteViewport>` | — | ✓ |
| `buttons` | `Number` | `0` | — |
| `label` | `String` | `""` | — |
| `middle` | `Boolean` | `false` | — |
| `size` | `[String, Number] as PropType<VirtualCursorSize>` | `"md"` | — |

**事件**

| 事件 | 負載 |
| --- | --- |
| `press` | `number, boolean` |

<!-- api:end -->

## 游標尺寸

`size` 設定游標縮放："sm"、"md"（預設）、"lg"，或以 md 幾何倍數使用的數字（1 = md，所以 1.5 是 1.5 倍大）。md 基準就是歷史尺寸：18×27 箭頭配 30×24 兩瓣；md 預設讓每個渲染像素保持原樣。

元件只在解析出的縮放與 md 不同時，才在字形上寫入 `--hk-virtual-cursor-scale` 自訂屬性（樣式表的回退值為 1），箭頭與其兩瓣的尺寸、文字字號與兩瓣圓角都依它相乘，於是整個指標一起縮放。非有限或非正的數字會回退到 md，而不是讓游標塌縮。

## 無障礙

- 瓣是真按鈕元素，`aria-label` 來自 i18n 表（`hikari::remoteInput.btn.left` / `.right`，回落到「left button」/「right button」），所以可用 Tab 到達並以名稱播報。它們是表面上唯一可聚焦的部分——字形是裝飾。
- 疊加根帶 `role="presentation"` 與 `aria-label={label}`。presentation 角色把名稱從無障礙樹剝掉，所以 `label` prop 不會成為任何東西的無障礙名稱：若表面需要名稱，請命名游標周圍的東西（遠端螢幕區域）。傳 `label` 無害但不為疊加層命名。
- 箭頭 svg 是 `aria-hidden="true"`，而瓣不帶可見文字，所以兩者都不引入噪音。
- 觸控上沒有懸停：手指滑出瓣時 `pointerleave` 觸發，那釋放按鈕——刻意如此，因為使用者看不見的鎖住遠端按鈕比掉落的拖曳更糟。
- 卸載釋放按住的按鈕，所以導覽離開永不會讓遠端卡在拖曳中途。

## 相關元件

- [ImagePreview](./image-preview.md) —— 抗載入的圖像磚，當游標下的東西是單一圖片而不是整個遠端螢幕時。
