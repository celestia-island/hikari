---
title: AdaptiveTabs 自適應標籤組
icon: unfold-vertical
component:
  layer: layer2
  group: menus-tabs
  order: 90
  vue: HkAdaptiveTabs
---

# AdaptiveTabs 自適應標籤組

`HkAdaptiveTabs` 是一份標籤清單、兩種渲染。在寬視窗區上它*就是*標籤條：帶滑動指示器的標準藥丸群組、方向鍵導航，以及每個 key 的圖示插槽。768px 以下同一份清單收合成類下拉的觸發器，顯示作用中標籤的圖示、標籤與一個箭頭，其彈出層以列列出選項——在手機上這個彈出層還會升成底部底板。

- 值契約的形狀從不改變：`modelValue` 加上 `update:modelValue` 驅動兩種形態，所以 `?tab=` 深連結或綁到 store 的值跨斷點依然有效。
- 頁面外觀錨在頁首或頁腳中央槽的按鈕群組就用它，因為在手機上被擠壓的十個標籤條會把空間用得很糟。必須維持條狀、連同滾動行為與兩端動作的標籤條，是 `HkTabs` 本身；單純的下拉欄位是 `HkSelect`。
- 它是組合，不是重新實作：寬支是 `HkTabs`，窄支是 `HkButton` 加上 `HkSelectPanel`，這個元件只負責分支與選項列。

## 匯入

```tsx
import { HkAdaptiveTabs } from "@celestia-island/hikari";
```

元件以 `HkAdaptiveTabs` 及簡短別名 `HAdaptiveTabs` 匯出。本頁僅限 Vue：沒有 Rust 鏡像，而 crate 的標籤表面是 `SegmentedTabs`，它只鏡像桌機的 `HkTabs` 條——沒有斷點、沒有觸發器、沒有底板。

`tabs` 是 `TabItem` 陣列（`{ key, label, icon?, badge?, disabled? }`，與 `HkTabs` 接受的型別相同）。重複的 key 會被丟掉（先出現者勝），而不是渲染出重複的列；`ariaLabel` 缺席、或徽標沒有無障礙 `label`，都會發出僅開發環境的主控台警告——底板列與標籤條共用這些規則。

範例寫成區塊式的預設匯出（`export default { setup() { return () => … } }`），因為它們持有 `ref`；無狀態的範例寫成箭頭函式。兩種寫法都滿足文件外殼的模組契約。

## 一份清單，兩顆分支

分支是 `useBreakpoint().isMobile`，也就是視窗區寬度低於 768px——與函式庫底板家族相同的門檻，所以窄形態正好在底板會出現的時候出現。值、圖示或徽標在兩支之間沒有任何不同：

- 寬支渲染 `<HkTabs>`，把 `variant`、`block`、`renderPanels` 與 `ariaLabel` 一併傳入，並轉發每一個插槽——包括每個 key 的 `icon-<key>` 插槽；
- 窄支渲染一個 `HkButton`（ghost、小），帶作用中標籤的圖示、它的標籤，以及一個在選擇器開啟時旋轉的 `ChevronDown` 箭頭；按鈕是 `aria-haspopup="dialog"`，`aria-expanded` 跟隨開啟狀態；
- 窄支的列是按鈕，當前選項帶 `data-checked`，停用的標籤帶 `disabled`；按其中一列會關閉選擇器並發出 `update:modelValue`，除非該標籤被停用或已是當前項。

`variant` 是寬支的運作模式——`pill`（預設，`tablist` / `tab` / `aria-selected` 語意）或 `segmented`（`radiogroup` / `radio` / `aria-checked`）。窄支忽略它：收合的標籤條就是一個選擇器，不論哪種模式。

```hikari tsx
import { HkAdaptiveTabs, iconByName, type TabItem } from "@celestia-island/hikari";
import { ref, type CSSProperties } from "vue";

const tabs: TabItem[] = [
  { key: "overview", label: "Overview", icon: iconByName("LayoutDashboard") },
  { key: "members", label: "Members", icon: iconByName("User") },
  { key: "billing", label: "Billing", icon: iconByName("CreditCard") },
];

const frame: CSSProperties = { width: "420px" };

export default {
  setup() {
    const tab = ref("members");

    return () => (
      <div style={frame}>
        <HkAdaptiveTabs
          modelValue={tab.value}
          onUpdate:modelValue={(value: string) => {
            tab.value = value;
          }}
          tabs={tabs}
          ariaLabel="Account section"
        />
      </div>
    );
  },
};
```

## 圖示與徽標同時搭在兩種形態上

標籤的圖示在你提供時來自 `icon-<key>` 插槽，否則來自 `TabItem.icon`——兩支的優先序相同，所以清單收合時標籤不會失去圖示。具名插槽優先於條目的 vnode，這是宿主能換掉圖示而不必重建陣列的原因。

`TabItem.badge` 在兩支上都搭著 [CornerBadge](./corner-badge.md)：寬條上在標籤旁，選擇器裡在列標籤旁。元件把標籤條自己的規則套到列上，好讓兩種形態不會漂移——計數為零仍然渲染（`showZero`：標籤計數是存在資訊，不是通知噪音）、偏移預設跟隨定位（側邊標記貼齊，角標保留 4px 淨空），而沒有標籤的標籤不會得到徽標，因為徽標是錨在標籤上的。務必傳 `badge.label`（例如「3 active」這樣的無障礙名稱），否則這個標記只是 `aria-hidden` 的裝飾，計數在哪裡都不會被播報。

```hikari tsx
import { HkAdaptiveTabs, iconByName, type TabItem } from "@celestia-island/hikari";
import { ref, type CSSProperties } from "vue";

const tabs: TabItem[] = [
  {
    key: "inbox",
    label: "Inbox",
    icon: iconByName("MessageSquare"),
    badge: { count: 12, label: "12 unread" },
  },
  {
    key: "drafts",
    label: "Drafts",
    icon: iconByName("FileCode"),
    badge: { count: 0, label: "No drafts" },
  },
  { key: "sent", label: "Sent", icon: iconByName("Send") },
  { key: "archive", label: "Archive", icon: iconByName("FileArchive"), disabled: true },
];

const frame: CSSProperties = { width: "420px" };

export default {
  setup() {
    const tab = ref("inbox");

    return () => (
      <div style={frame}>
        <HkAdaptiveTabs
          modelValue={tab.value}
          onUpdate:modelValue={(value: string) => {
            tab.value = value;
          }}
          tabs={tabs}
          ariaLabel="Mailbox"
        />
      </div>
    );
  },
};
```

## 如何選變體，以及刻意缺席的 props

`block` 讓寬條填滿它所在的列（表單列排版），`placement` 決定窄彈出層相對觸發器的開啟位置——預設 `bottom-start`（往下開）、`bottom-center`、`bottom-end`，或當觸發器固定在視窗區底部（例如頁腳中央群組）時改用的 `top-*` 鏡像。所選一側放不下時，彈出層會自動翻轉。

這裡的 `renderPanels` 預設是 `false`，而不是 `HkTabs` 的 `true`：這個元件渲染的是觸發器，面板插槽不由這裡管理——只有當宿主為寬支提供面板插槽時才傳 `true`。僅屬 `HkTabs` 的表面控制項完全不會轉發：`disabled`（整條）、`scrollable`、`scrollbar`、`startAction` / `endAction` 與 `mergeKeys`。頁面外觀群組不會整批停用自己，也不帶標籤條裝飾；需要那些就用 `HkTabs` 本身。

```hikari tsx
import { HkAdaptiveTabs, type TabItem } from "@celestia-island/hikari";
import { ref, type CSSProperties } from "vue";

const tabs: TabItem[] = [
  { key: "day", label: "Day" },
  { key: "week", label: "Week" },
  { key: "month", label: "Month" },
];

const column: CSSProperties = { display: "grid", gap: "16px", width: "420px" };
const caption: CSSProperties = { margin: "0", font: "inherit", color: "#5b6472" };
const footer: CSSProperties = {
  position: "relative",
  height: "160px",
  padding: "8px",
  border: "1px dashed #c3cad4",
  borderRadius: "8px",
};

export default {
  setup() {
    const range = ref("week");

    return () => (
      <div style={column}>
        <HkAdaptiveTabs
          modelValue={range.value}
          onUpdate:modelValue={(value: string) => {
            range.value = value;
          }}
          tabs={tabs}
          variant="segmented"
          block
          ariaLabel="Range"
        />
        <p style={caption}>Current range: {range.value}</p>
        <div style={footer}>
          <HkAdaptiveTabs
            modelValue={range.value}
            onUpdate:modelValue={(value: string) => {
              range.value = value;
            }}
            tabs={tabs}
            placement="top-center"
            ariaLabel="Range, from the footer"
          />
        </div>
      </div>
    );
  },
};
```

## 斷點以下

窄支是這個元件的重點，而桌機視窗區的靜態圖無法展現它：分支讀自 `window.innerWidth`，所以只有在視窗真的變窄時形態才會改變。把視窗調到 768px 以下，標籤條就收合成觸發器；按下它，選項清單就以底板開啟。

有兩個細節讓這次替換是安全的。任一方向跨過斷點都會**重置開啟旗標**，因為分支替換會在同一次 flush 中卸載面板，而面板自己的「行動端關閉」watcher 無法在自己的卸載過程中執行——沒有這次重置，回到窄視窗區時底板會自行重開，而那次重開還會留下一筆多餘的 back-guard 歷史記錄。另外，沒有標籤對應到該值時，觸發器的標籤回落到原始 `modelValue`，所以來自過期深連結的值仍然顯示得出東西，而不是一個空按鈕。

<!-- api:start -->
## API

### Vue

**屬性**

| 名稱 | 類型 | 預設值 | 必填 |
| --- | --- | --- | --- |
| `modelValue` | `String` | — | ✓ |
| `tabs` | `Array as PropType<TabItem[]>` | — | ✓ |
| `variant` | <code>String as PropType&lt;"pill" &#124; "segmented"&gt;</code> | `"pill"` | — |
| `block` | `Boolean` | `false` | — |
| `renderPanels` | `Boolean` | `false` | — |
| `ariaLabel` | `String` | `undefined` | — |
| `placement` | `String as PropType<SelectPanelPlacement>` | `"bottom-start"` | — |

**事件**

| 事件 | 負載 |
| --- | --- |
| `update:modelValue` | `string` |

<!-- api:end -->

## 無障礙

- `ariaLabel` 一次為窄支的三個表面命名——觸發按鈕、底板的頁首標題，以及（經由寬支的 `HkTabs`）標籤條本身。省略它會觸發開發警告，而且觸發器與底板都會是無名的。
- 寬支承襲 `HkTabs` 的語意：`pill` 模式下是 `role="tablist"` 配 `role="tab"` 與 `aria-selected`，`segmented` 模式下是 `role="radiogroup"` 配 `role="radio"` 與 `aria-checked`，方向鍵／Home／End 導航配漫遊 tabindex，並跳過停用的標籤。
- 窄觸發器是帶 `aria-haspopup="dialog"` 與即時 `aria-expanded` 的按鈕，所以開啟狀態會被播報，即使箭頭的旋轉只是視覺的；箭頭本身是 `aria-hidden`。
- 窄支的列是按鈕，不是 `role="option"` 項：當前項帶 `data-checked`（一個類別鉤子），而不是 `aria-checked`。這個選擇器是一組按鈕的對話框，不是 listbox，所以當前選項是透過位置與標籤被播報，而不是透過選取狀態——標籤要夠不同才分得出來。
- 沒有 `label` 的徽標是 `aria-hidden`，並會觸發開發警告：計數在視覺上存在，在無障礙樹裡卻哪都不是。請傳把計數寫進去的 `badge.label`（「12 unread」）。
- 重複的 key 在正式環境中會被默默丟掉（開發警告會點名它們）；丟掉比渲染兩列共用同一身分安全，但 key 衝突永遠是宿主端的缺陷。

## 相關元件

- [CornerBadge](./corner-badge.md) —— `TabItem.badge` 在兩種形態上都搭的計數標記。
- [NavSidebar](./nav-sidebar.md) —— 現成的導覽帶，適用於這個切換器選的是頁面而不是標籤時。
- [NavItem](./nav-item.md) —— 單一導覽列，適用於這個切換器是側欄目的地時。
- `HkTabs` —— 這個元件在寬視窗區上所包裝的標籤條，連同它刻意不轉發的滾動與裝飾選項。
- `HkSelect` —— 單純的下拉欄位，適用於根本沒有標籤條可收合時。
