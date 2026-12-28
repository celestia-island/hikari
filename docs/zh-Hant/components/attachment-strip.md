---
title: 附件列
icon: paperclip
component:
  layer: layer2
  group: fields
  order: 140
  vue: HkAttachmentStrip
  rust: AttachmentStrip
---

# 附件列

`HkAttachmentStrip` 是作為展示元件的輸入框附件列：圖片與影片渲染為媒體圖塊，其餘檔案渲染為緊湊晶片，上傳中顯示進度遮罩，並帶一條置中的深色遮罩動作列（預覽眼睛 + 移除 X），在懸停、鍵盤聚焦或點擊固定時顯現。

宿主擁有每個項目與上傳本身。元件只渲染傳入的清單，並透過事件請求兩件事：`preview` 上報眼睛按下（僅項目就緒時），`remove` 上報 X 按下（一律上報）。它不上傳、不修改、也不刪除任何東西。

- 凡是輸入框接收檔案、上傳狀態歸宿主的場合——聊天、郵件、報告表單——都可以用它，讓圖塊列、進度與動作成為同一套標準元件，而不是每個產品各畫一列。
- 單張需要載入與錯誤狀態的持久圖片用 [HkImagePreview](./image-preview.md)；預覽開啟的全視窗檢視器用 [HkImageViewer](./image-viewer.md)。
- 動作列本身複用 [HkIconButton](./icon-button.md)，上傳進度複用 [HkProgressRing](./progress-ring.md)。

## 匯入

```tsx
import { HkAttachmentStrip, type HkAttachmentStripItem } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // AttachmentStrip, AttachmentStripItem
use hikari_components::prelude::*; // rsx!, VNode, EventHandler
```

Rust 形態是普通函式 `AttachmentStrip(AttachmentStripProps { ... })`。在 `rsx!` 裡每個 prop 都可以省略；`items` 預設為空清單，所以宿主即使什麼都不設定也能渲染。

## 開始使用

由宿主狀態提供清單。眼睛只負責上報，預覽的具體含義由宿主決定。X 上報項目 id，想要刪除的宿主自己過濾清單。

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

無論清單以什麼順序傳入，動作列都先渲染媒體圖塊、再渲染檔案晶片；這樣圖片帶保持穩定，檔案從後方補齊。

## 媒體圖塊與檔案晶片

項目的 `mediaType` 以 `image/` 或 `video/` 開頭，並且帶有 `preview` URL 時，渲染為媒體圖塊。其餘項目——包括尚無預覽的媒體 MIME 類型——渲染為緊湊檔案晶片。

- 媒體圖塊是 72×48 像素的圓角邊框框體，內容溢出裁剪。圖片渲染為 `<img>`；影片渲染為 `<video muted playsinline preload="metadata">`，上面覆蓋一層 25% 黑色置中壓暗與 16px 播放字形。
- 檔案晶片是一條內聯列：檔名（最長 140px 省略）加等寬字體的格式化大小。24px 最小高度正好容納 16px 圖示檔位的焦點環。
- 大小來自共用的 `formatBytes` 輔助函式，因此晶片讀出 `1.5 KiB`、`2.5 MiB`、`3.0 GiB`，與聊天套件其他部分一致。

## 進度與就緒

`progress` 取值 0 到 100；缺省或 100 表示就緒。項目上傳中時：

- 媒體圖塊以 30% 黑色遮罩蓋住畫面，並在中央顯示 20px 進度環（線寬 2）；
- 檔案晶片在檔名之前顯示 14px 內聯進度環；
- 眼睛按鈕停用，並且絕不會發出 `preview`；
- 移除 X 保持可用，並繼續發出 `remove`。

就緒只是一個閾值判斷，而不是狀態機：`(item.progress ?? 100) >= 100`。需要錯誤狀態的宿主應自行畫出錯誤提示，不要混入動作列的展示邏輯。

## 動作列

每個圖塊都攜帶一條動作列：覆蓋整塊的遮罩層（`position: absolute` 加 `inset: 0`），底色為 55% 黑色遮罩，兩個按鈕在橫縱兩軸都置中，間距半 rem。按鈕對始終相同：

1. 預覽眼睛（ghost 圖示按鈕），然後
2. 移除 X（ghost 圖示按鈕）。

尺寸檔位來自 hikari 的階梯，而不是座位自造：48px 媒體圖塊用 24，檔案晶片用 16。座位樣式表只允許覆蓋 INK 與 WASH（`--hi-icon-button-icon-color`、`--hi-icon-button-icon-color-active`、`--hi-icon-button-bg-hover`、`--hi-icon-button-bg-active`），因為這一列是深色遮罩。按鈕框體、字形與焦點環仍歸圖示按鈕自己，標準控制項不會在圖塊內被改尺寸。

## 顯示與固定

靜息時動作列為 `opacity: 0` 且 `pointer-events: none`。以下任一條件都會讓它可見且可互動：

- 圖塊懸停（指標裝置）；
- `:focus-within`（即使動作列透明，鍵盤焦點仍能到達移除按鈕）；
- `.is-revealed` 點擊固定（觸控裝置沒有懸停）。

點擊圖塊會把它固定打開；再次點擊取消；點擊另一個圖塊會切換固定。元件之外的任意點擊都會清除固定，被固定的項目從清單中消失也會清除。落在動作列本身的點擊絕不能反彈成圖塊固定——停用的按鈕是 `pointer-events: none`，點按會落到動作列上，而圖塊處理器會忽略 `.hk-attachment-strip-actions` 內部的任何目標。

## Rust 鏡像

`AttachmentStrip` 是靜態鏡像：相同的圖塊、相同的媒體優先順序、相同的動作對與進度遮罩，沒有上傳也沒有狀態。它預設渲染靜息快照；傳入 `force_revealed` 可讓每個圖塊帶上 `.is-revealed`（顯現快照），供文件、截圖和僅觸控的表面使用。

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

與 Vue 的差異（已記錄，非偶然）：

- `[D]` 沒有圖塊固定或懸停狀態機。Vue 擁有 `revealedId`、文件點擊監聽以及點擊/外部點擊的編排，並讓 CSS 在懸停與聚焦時顯現動作列。鏡像沒有逐實例元件狀態，因此只渲染靜息或 `force_revealed`；需要互動列狀態的宿主自行驅動。
- `[D]` 眼睛字形是內聯標記。hikari-icons 沒有 Eye 成員；鏡像在圖示按鈕插槽裡透過 `dangerous_inner_html` 掛載同一份 lucide 眼睛標記（沿用 HkPasswordSurface 的先例）。
- `[D]` 檔案大小遵循 Vue `formatBytes` 的字串，十進位恰好一半的情形也包括在內：鏡像像 JavaScript 的 `toFixed` 一樣遠離零捨入（Rust 自帶的 `{:.1}` 會捨入到偶數）。
- `[D]` 不驅動媒體元素。鏡像只寫出 `<img>` 與 `<video>` 標記，從不訂閱載入或中繼資料事件——素材與上傳都歸宿主。

## 無障礙

- 兩個按鈕都帶本地化名稱：`hikari::attachmentStrip.preview`（「預覽」）與 `hikari::attachmentStrip.remove`（「移除」）。上傳中眼睛是真正的 `disabled` 按鈕，輔助技術會報告其不可用；移除按鈕保持可用。
- 鍵盤使用者透過 `:focus-within` 到達按鈕對，無需懸停即可讓動作列顯現。按鈕保留標準圖示按鈕焦點環。
- 圖片替代文字是項目名稱。影片畫面是裝飾性預覽框：動作對負責名稱，可見的時長或狀態文案由宿主提供。
- 進度環帶有 `role="progressbar"` 與來自 `HkProgressRing` 的 `aria-valuenow`，因此上傳中的項目會播報百分比，而不是一塊沉默的壓暗。

## 相關元件

- [HkImagePreview](./image-preview.md) —— 單張帶載入與錯誤狀態的持久圖片圖塊。
- [HkImageViewer](./image-viewer.md) —— 預覽可開啟進入的全視窗表面。
- [HkIconButton](./icon-button.md) —— 動作列所複用的標準圖示按鈕。
- [HkProgressRing](./progress-ring.md) —— 上傳進度遮罩背後的進度環。

<!-- api:start -->
## API

### Vue

**屬性**

| 名稱 | 類型 | 預設值 | 必填 |
| --- | --- | --- | --- |
| `items` | `Array as PropType<HkAttachmentStripItem[]>` | `() => []` | — |

**事件**

| 事件 | 負載 |
| --- | --- |
| `preview` | `HkAttachmentStripItem` |
| `remove` | `string` |

### Rust

**屬性** — `AttachmentStrip`

| 屬性 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `items` | `Vec<AttachmentStripItem>` | `[]` | Attachment rows — parent-owned upload state (Vue: `items`). |
| `force_revealed` | `bool` | `false` | Pin every tile action row open (Vue: hover / focus / the click pin; the mirror has no state, so this is the revealed snapshot). |
| `class` | `String` | `""` | Host class appended after `.hk-attachment-strip`. |
| `on_preview` | `Option<EventHandler<AttachmentStripItem>>` | `None` | The eye was pressed on a READY item (Vue: `preview` emit). |
| `on_remove` | `Option<EventHandler<String>>` | `None` | The X was pressed (Vue: `remove` emit; fires regardless of readiness). |

<!-- api:end -->
