---
title: 麵包屑
icon: route
component:
  layer: layer2
  group: navigation
  order: 10
  vue: HkBreadcrumb
---

# Breadcrumb 麵包屑

`HkBreadcrumb` 是頁面頂端的軌跡：一串標籤，除最後一個之外每個都是往階層上層回去的連結，而最後一個命名讀者所在的頁面。它渲染一個包著有序清單的 `<nav>`，所以軌跡是地標，而深度在標記裡，不只在版面裡。

- 軌跡描述的是階層中的位置——工作區、然後群組、然後記錄。已開覆蓋層的堆疊，也就是列出視窗鏈的那條條帶，是 [ModalBreadcrumb](./modal-breadcrumb.md)，不是這個元件。
- 在已經有好幾個同層面板的頁面裡，在它們之間切換的是標籤條，不是軌跡：碎屑指向祖先，標籤指向手足。
- 本頁僅限 Vue。Rust crate 沒有 `HkBreadcrumb` 的鏡像；它自己的 `Breadcrumb` 是一個 Rust crate 原生元件（鏡像之前的原件），記載於 [Breadcrumb (Rust)](./breadcrumb-rust.md)，不是這一個的翻譯。

## 匯入

```tsx
import { HkBreadcrumb } from "@celestia-island/hikari";
```

## 項目

`items` 是必填的：`{ label, to? }` 的陣列。沒有 `to` 的項目渲染成 `<span>` 而不是 `<a>`，所以軌跡可以命名一個沒有自己頁面的中間層級，而不必假裝它是連結——而樣式表只把指標游標、懸停填色與按壓回饋給真的是連結的碎屑（`&[href]`），所以一個死的 span 永遠讀起來不像壞掉的連結。

```hikari tsx
import { HkBreadcrumb } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px" };

export default () => (
  <div style={column}>
    <HkBreadcrumb
      items={[
        { label: "Workspace", to: "/w/acme" },
        { label: "Reports", to: "/w/acme/reports" },
        { label: "Nightly export" },
      ]}
    />
    <HkBreadcrumb
      items={[
        { label: "Workspace", to: "/w/acme" },
        { label: "Archive" },
        { label: "Nightly export" },
      ]}
    />
  </div>
);
```

## 尺寸

`size` 選三個級距之一——`sm`、`md`（預設）與 `lg`——它們一起設定字級、碎屑之間的間距、碎屑的內距與雪佛龍的大小。尺寸只改變尺度；結構與項目順序在三個級距裡完全相同，也沒有獨立的 `md` 規則，因為 `md`*就是*基礎節奏。

```hikari tsx
import { HkBreadcrumb } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const trail = [
  { label: "Workspace", to: "/w/acme" },
  { label: "Settings", to: "/w/acme/settings" },
  { label: "Members" },
];
const column: CSSProperties = { display: "grid", gap: "16px" };

export default () => (
  <div style={column}>
    <HkBreadcrumb items={trail} size="sm" />
    <HkBreadcrumb items={trail} />
    <HkBreadcrumb items={trail} size="lg" />
  </div>
);
```

## 當前碎屑與分隔符

最後一個項目是當前項：樣式表把它提為主文字色、給它中等字重與柔和光暈，並讓它不可互動（沒有指標事件），即使它帶 `to`。因此軌跡可以把最後一項寫得跟其他項一模一樣；它讀起來是頁面，而不是連結。

`separator` 宣告成字串 prop，但元件從不讀它：碎屑之間的雪佛龍是固定的 lucide 標記，畫在每一對之間，並在 `[dir="rtl"]` 下鏡射。傳字串什麼都不會變，所以透過這個元件就是換不了分隔符——當分隔符必須不同時，請包住軌跡，或自己渲染清單。

```hikari tsx
import { HkBreadcrumb } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px" };

export default () => (
  <div style={column}>
    <HkBreadcrumb
      items={[
        { label: "Workspace", to: "/w/acme" },
        { label: "Billing", to: "/w/acme/billing" },
        { label: "Invoices" },
      ]}
      separator="›"
    />
    <HkBreadcrumb
      items={[
        { label: "Workspace", to: "/w/acme" },
        { label: "Billing", to: "/w/acme/billing" },
        { label: "Invoices" },
      ]}
    />
  </div>
);
```

上面兩條軌跡渲染同一個雪佛龍：`separator` 的值沒有被使用。

<!-- api:start -->
## API

### Vue

**屬性**

| 名稱 | 類型 | 預設值 | 必填 |
| --- | --- | --- | --- |
| `items` | `Array as PropType<{ label: string; to?: string }[]>` | — | ✓ |
| `separator` | `String` | — | — |
| `size` | <code>String as PropType&lt;"sm" &#124; "md" &#124; "lg"&gt;</code> | `"md"` | — |

<!-- api:end -->

## 無障礙

- 根是 `<nav>`，也就是地標，名稱來自函式庫的翻譯表（`hikari::breadcrumb.label`，英文是「Breadcrumb」）。這個名稱不能逐實例設定，所以一份文件有好幾條軌跡時，就會有好幾個同名地標。
- 項目是有序清單，所以深度對輔助技術是可得的，而不是靠雪佛龍暗示。
- 當前碎屑是 `<span>` 而不是連結，也不帶 `aria-current`。它被讀成普通標籤：沒有東西告訴螢幕閱讀器使用者，這個碎屑命名的是他們所在的頁面。當這個區別要緊時，請在周圍的標題裡也命名那個頁面。
- 只有碎屑連結可聚焦，而樣式表為 `:focus-visible` 畫出函式庫的雙焦點環。雪佛龍是裝飾字形，不增加焦點停靠點。
- 清單會換行（`flex-wrap`），所以長路徑在窄欄裡仍可讀，而不是溢出；換行的軌跡以同樣的順序自上而下讀。

## 相關元件

- [NavItem](./nav-item.md) —— 單一目的地列；軌跡通常坐在其上的垂直導覽。
- [NavSidebar](./nav-sidebar.md) —— 由那些列組成的整套導覽帶。
- [ModalBreadcrumb](./modal-breadcrumb.md) —— 列出已開視窗堆疊的置中條。
- [Sidebar](./sidebar.md) —— 長階層的可滾動面板，當軌跡必須顯示深度而不是單一路徑時。
