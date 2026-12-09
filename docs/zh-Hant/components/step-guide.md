---
title: 步驟指南
icon: book-open
component:
  layer: layer3
  group: onboarding-system
  order: 340
  vue: HStepGuide
  rust: StepGuide
---

# StepGuide 步驟指南

`HStepGuide` 是大插畫的圖解步驟清單——硬體相鄰流程的「我現在實際要做什麼？」表面。每個步驟是圓角卡片：卡面上一張自己的大插畫、一句簡短祈使標題與下方一行描述，而序數釘在卡片外角。把某步驟的 id 傳進 `doneIds`，它的序數就被勾選取代而卡片取得成功邊緣，所以指南在流程進展時同時當清單用。

- 當步驟需要一張*圖*時用它：插線、按住按鈕、指出一個埠。沒有插畫的流程，`HkSteps` 與 `HkStepper` 是較小的表面。
- 方向跟隨**可用寬度**而不是視窗區：指南是自己的容器查詢根，所以寬宿主把卡片並排並以雪佛龍銜接連續步驟，只在寬度不夠時堆疊。`layout="grid"` 改把它們包成自動填充網格。
- 記載的步驟是資料而不是精靈：沒有東西自己前進，也沒有東西被焦點鎖住。

## 匯入

```tsx
import { HStepGuide, type StepGuideItem } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // StepGuide, StepGuideItem, StepGuideLayout
use hikari_components::prelude::*; // StepGuideProps, rsx!, VNode
```

Rust 形態是普通函式 `StepGuide(StepGuideProps { … })`。注意 Vue 一側的拼法：barrel 把這個元件匯出為 **`HStepGuide`**，不是 `HkStepGuide`——`import { HkStepGuide }` 今天是 `TS2724`，而它背後的文件是 `HStepGuide.tsx`。兩側對空的 `items` 清單都**什麼都不渲染**——Vue 回傳 `null`，鏡像回傳空 vnode——所以未備妥的指南不在頁面留下空隙。在 `rsx!` 裡每個 prop 都可以省略並以 Vue 的方式預設。

## 步驟、插畫與序數

一個步驟是 `{ id, title, description?, icon?, image?, alt? }`。`id` 是穩定 key；`title` 是祈使行；`description` 是選填的，而**空字串在兩側都不渲染任何行**（JS 真值，刻意鏡像）。兩者都給時 `icon` 勝過 `image`。

插畫泳道刻意寬容：`icon` 是元件（lucide 字形或你自己的 SVG 元件）、`image` 是點陣圖或截圖 URL，而兩者都沒有時插畫盒是 `aria-hidden`。純文字步驟的指南是合法的——它只是讀成編號卡片清單。

```hikari tsx
import { HStepGuide, type StepGuideItem } from "@celestia-island/hikari";

const items: StepGuideItem[] = [
  { id: "cable", title: "Unplug the board", description: "Leave the SD card in place." },
  { id: "button", title: "Hold the button", description: "Keep it pressed while you reconnect the cable." },
  { id: "write", title: "Write the image", description: "Release once the progress bar starts." },
];

export default () => (
  <div style={{ width: "760px" }}>
    <HStepGuide items={items} title="Flashing a board" />
  </div>
);
```

```hikari rust
let items = vec![
    StepGuideItem {
        id: "cable".to_string(),
        title: "Unplug the board".to_string(),
        description: Some("Leave the SD card in place.".to_string()),
        ..Default::default()
    },
    StepGuideItem {
        id: "button".to_string(),
        title: "Hold the button".to_string(),
        description: Some("Keep it pressed while you reconnect the cable.".to_string()),
        ..Default::default()
    },
    StepGuideItem {
        id: "write".to_string(),
        title: "Write the image".to_string(),
        description: Some("Release once the progress bar starts.".to_string()),
        ..Default::default()
    },
];
rsx! {
    div { style: "width:760px",
        StepGuide { items, title: Some("Flashing a board".to_string()) }
    }
}
```

**[D]** Rust 的 `title` 是 `Option<String>`，而鏡像也拒絕空標題，所以 `title: Some("")` 與 `None` 畫同一件事——Vue 的 `props.title &&` 守衛，忠實地。`alt` 遵循同樣規則：`None` 回落到步驟的標題，而 `Some("")` 維持空的 alt。

## 完成與清單讀法

`doneIds` 是 id 清單而不是逐步驟旗標：步驟的 id 在裡面時就完成了，而勾選字形是兩側逐位元相同的 `<svg>`。已完成的卡片保留描述與插畫——只有序數改變而樣式表加上成功邊緣——所以完成的流程仍讀成所做之事的記錄。

沒有進度計數器，也沒有「當前步驟」狀態：指南是清單的呈現加上一組完成 id。需要「你在這裡」樣式的流程，在宿主裡給當前步驟的 `description` 不同文字，或讓指南的 `title` 出力。

```hikari tsx
import { HStepGuide, type StepGuideItem } from "@celestia-island/hikari";
import { ref } from "vue";

const items: StepGuideItem[] = [
  { id: "pick", title: "Pick a board", description: "Choose the device you want to flash." },
  { id: "write", title: "Write the image", description: "Hold the button while plugging the cable in." },
  { id: "verify", title: "Verify" },
];

const done = ref<string[]>(["pick"]);

export default () => (
  <div style={{ display: "grid", gap: "12px", width: "560px" }}>
    <HStepGuide items={items} doneIds={done.value} title="Install" />
    <button
      type="button"
      onClick={() => {
        const pending = items.filter((item) => !(done.value ?? []).includes(item.id));
        const next = pending[0];
        done.value = next ? [...(done.value ?? []), next.id] : [];
      }}
    >
      Mark next step done
    </button>
  </div>
);
```

```hikari rust
let items = vec![
    StepGuideItem {
        id: "pick".to_string(),
        title: "Pick a board".to_string(),
        description: Some("Choose the device you want to flash.".to_string()),
        ..Default::default()
    },
    StepGuideItem {
        id: "write".to_string(),
        title: "Write the image".to_string(),
        description: Some("Hold the button while plugging the cable in.".to_string()),
        ..Default::default()
    },
    StepGuideItem {
        id: "verify".to_string(),
        title: "Verify".to_string(),
        description: None,
        ..Default::default()
    },
];
rsx! {
    div { style: "width:560px",
        StepGuide {
            items,
            done_ids: vec!["pick".to_string()],
            title: Some("Install".to_string()),
        }
    }
}
```

## 版面，以及鏡像留給宿主的東西

`layout` 是 `list`（預設：寬度響應的卡片，連續步驟之間一個雪佛龍）或 `grid`（自動填充網格，用於參考表而不是序列）。選擇寫成 `data-layout`，而關於它的一切視覺都是 CSS，所以兩種形態帶同一個屬性而其餘交給樣式表。

唯一結構差異是插畫插槽。Vue 呼叫 `h(item.icon, { class: "hk-step-guide-art-svg" })`，所以任何作為 `icon` 傳的元件免費得到樣式表的 68% 尺寸類別。Rust 在 `item.icon: Option<Element>` 取**預先建好的 vnode**，而 vnode 無法被注入類別——想要那個尺寸的 Rust 宿主自己帶類別建字形（`Icon` 或 inner-html 宿主是預期形狀）。`.hk-step-guide-art-svg` 鉤子保持純 CSS；鏡像不加 Vue 沒出的任何包裝盒。

```hikari tsx
import { HStepGuide, type StepGuideItem } from "@celestia-island/hikari";
import { Cable, HardDriveDownload, ShieldCheck } from "lucide-vue-next";

const items: StepGuideItem[] = [
  { id: "connect", title: "Connect", description: "USB-C into the debug port.", icon: Cable },
  { id: "flash", title: "Flash", description: "Pick the image and press write.", icon: HardDriveDownload },
  { id: "check", title: "Check", description: "Boot once before you close the case.", icon: ShieldCheck },
];

export default () => (
  <div style={{ display: "grid", gap: "24px", width: "720px" }}>
    <HStepGuide items={items} layout="list" title="List layout" />
    <HStepGuide items={items} layout="grid" title="Grid layout" />
  </div>
);
```

```hikari rust
let items = vec![
    StepGuideItem {
        id: "connect".to_string(),
        title: "Connect".to_string(),
        description: Some("USB-C into the debug port.".to_string()),
        ..Default::default()
    },
    StepGuideItem {
        id: "flash".to_string(),
        title: "Flash".to_string(),
        description: Some("Pick the image and press write.".to_string()),
        ..Default::default()
    },
    StepGuideItem {
        id: "check".to_string(),
        title: "Check".to_string(),
        description: Some("Boot once before you close the case.".to_string()),
        ..Default::default()
    },
];
rsx! {
    div { style: "display:grid;gap:24px;width:720px",
        StepGuide { items: items.clone(), layout: StepGuideLayout::List, title: Some("List layout".to_string()) }
        StepGuide { items, layout: StepGuideLayout::Grid, title: Some("Grid layout".to_string()) }
    }
}
```

Rust 卡片刻意不附字形：`MdiIcon` 集沒有下載或線纜條目，而捏造一個會是與上面 lucide 三件組不同的圖。`data-layout` 差異在沒有插畫下完全可見——清單以雪佛龍換行，網格填滿列。

<!-- api:start -->
## API

### Vue

**屬性**

| 名稱 | 類型 | 預設值 | 必填 |
| --- | --- | --- | --- |
| `items` | `Array as PropType<StepGuideItem[]>` | — | ✓ |
| `doneIds` | `Array as PropType<string[]>` | `() => []` | — |
| `layout` | <code>String as PropType&lt;"list" &#124; "grid"&gt;</code> | `"list"` | — |
| `title` | `String` | `undefined` | — |

### Rust

**屬性** — `StepGuide`

| 屬性 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `items` | `Vec<StepGuideItem>` | `[]` | The steps in render order (Vue: `items`, required there; the Rust default renders NOTHING, exactly like Vue's empty-array `null`). |
| `done_ids` | `Vec<String>` | `[]` | Steps whose ids appear here render as completed (check, success edge) so the guide doubles as a checklist. |
| `layout` | `StepGuideLayout` | `StepGuideLayout::List` | Width-responsive flow cards (default) or an auto-fill card grid. |
| `title` | `Option<String>` | `None` | Section heading above the steps. |

<!-- api:end -->

## 無障礙

- 步驟是真 `<ol>`，所以螢幕閱讀器播報「3 items」與每張卡片的位置。序數在「重複清單位置」的意義上只是視覺的；`data-done` 勾選以 `aria-hidden` 字形取代它，所以完成的步驟**不**只靠標記被播報為完成。
- 勾選字形兩側都是 `aria-hidden="true"`。若「完成」必須被傳達，請在步驟自己的文字裡說，或在兄弟狀態詞裡說。
- 插畫盒只在步驟完全沒有插畫時是 `aria-hidden="true"`；`<img>` 攜帶 `alt`（預設 `alt ?? title`），而元件圖示原樣渲染，所以它應該自己是裝飾或自己具名。
- `title` 標題是 `h4`，那假設指南坐在已經有 `h1`–`h3` 的頁面裡。頁面頂端的指南需要自己先有一個標題。
- 指南裡沒有東西是互動的，也沒有東西取焦點，所以「標為完成」可負擔性是宿主的按鈕（見第二節）——卡片不是。

## 相關元件

- [UserGuide 使用者指南](./user-guide.md) —— 導覽疊加層，在兩半上鏡像（`HkUserGuide` / `UserGuide`）；不同工作、不同元件。
