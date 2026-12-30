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

`HkImageMarkerLayer` 是影像標註的彈幕半邊：每個帶 `note` 的形狀在其徽標點（匯出器編號的同一個點）得到一個標記，在使用者懸停或點按之前縮成一個點。打開的標記在 [Popover](./popover.md) 裡顯示備註：桌面視窗錨定在點旁邊，手機上升為底部面板，備註本文放在限高的捲動容器裡。`editor` 槽由宿主掛自己的輸入框；本層只管開合狀態與 `update` 回寫。

- 標記是檢視器 `overlay` 槽裡以影像像素定位的 `<circle>`；點的大小經 `zoom` 換算在螢幕上保持恆定。沒有 note 的形狀沒有標記——note 就是標記。
- 點擊、Enter 或空白鍵切換標記；`openOnHover`（桌面預設）時懸停短暫延遲後打開；Escape、背景或外部點擊關閉。打開的點變大為 18 螢幕像素（宿主把 `dotSize` 設得更大時保持該大小）並換色。
- 彈層標題是形狀的列印序號（陣列順序），備註與匯出點陣圖上的編號對得上。
- 彈層帶的是內容內距——`popoverPadding`，共享的容器內距檔位，預設 `sm`（8px）——而不是玻璃外觀那 4px 的選單內距：`editor` 槽通常是一個帶邊框的輸入框，4px 時它的角會撞上面板的角，12px 則像是在四周留了一圈鬆散的空隙（使用者報告 2026-12-30）。宿主可以按實例重調這一檔位。
- 備註本文在 `HkScrollContainer` 裡捲動（桌面限高 `min(40vh, 14rem)`；面板形態由 popover 自身的 max-height 限制）。超過 `maxNoteLength` 的備註截斷並加省略號。
- `editor` 槽收到 `{ shape, note, commit, close }`：呼叫 `commit(text)` 發出 `update(id, text)`；空 note 通知宿主清空——宿主寫回空 note 後標記才關閉。形狀陣列歸宿主，由宿主套用更新。
- 形狀消失或 note 被清空時標記自動關閉——在懸停延遲內發生也一樣；圖片尺寸（`width` / `height`）變化時整層關閉。縮放變化時打開的彈層重新錨到點的新位置（宿主不會看到一關一開）。
- 彈層的可存取名（手機面板標題）是列印序號，或 `markerTitle(index, note)` 的回傳值——本層不自帶文案。點的可存取名是 note 的首行，按 `ariaExcerptLength` 摘錄。
- 與同級編輯器同掛在一個檢視器 overlay 裡時，編輯器持有選取態期間標記讓出指標（`.hk-image-viewer-overlay:has(.hk-image-annotator.is-selecting) .hk-image-marker { pointer-events: none }`），同時帶點與控制點的角仍可拖曳；選取態一清，標記立刻恢復可點。 `:has()` 選擇器需要常青引擎（Chrome/Edge 105+、Firefox 121+、Safari 15.4+），與 hikari 其它使用 `:has()` 的樣式表同一底線。
- 實例暴露 `open(id)`（錨到該形狀的點；沒有 note 的形狀、以及點還沒渲染出來的形狀都被拒絕——請在渲染後呼叫）、`close()` 與 `openId`，供宿主從自己的工具列驅動。
- `[D]` 僅 Vue：該元件沒有 Rust 鏡像。

## Import

```tsx
import { HkImageMarkerLayer } from "@celestia-island/hikari";
```

## 與檢視器組合

overlay 槽把影像空間座標系交給標記層；宿主持有形狀清單並回寫備註。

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

## 在宿主輸入框裡編輯備註

編輯器槽不帶成見：這裡是一個文字域加兩個按鈕，chest 裡則是對話輸入框（含語音）。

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

**屬性**

| 名稱 | 類型 | 預設值 | 必填 |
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

| 事件 | 負載 |
| --- | --- |
| `update` | `string, string` |
| `open` | <code>string &#124; null</code> |

<!-- api:end -->
