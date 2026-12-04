---
title: Quote 引用塊
icon: quote
component:
  layer: layer1
  group: typography
  order: 60
  vue: HkQuote
---

# Quote 引用塊

`HkQuote` 是 Markdown 區塊引用樣式的資訊區塊：行首邊一條語氣色的垂直強調條，訊息以引文散文排在它旁邊，散文下方選填一列動作。它是「有話要說而不是有東西要顯示」的表面的屋規格文法，而且刻意沒有卡片外觀——沒有圖示、沒有背景、沒有圓角、沒有陰影。**那條條就是**視覺。

- 不是訊息的一般散文段落，直接排它就好；引用是帶語氣的陳述，不是排版的變體。
- 散文裡的鍵帽是 [HkKbd](./kbd.md)，而行內方向標記是 [Arrow](./arrow.md) 樣式的字形——兩者都不是引用。
- 引用不是空狀態卡片：它不帶插畫也不帶填充。當訊息需要填滿內容體時，傳 `fit="fill"` 並讓區塊在宿主裡自己置中，而不是長出外觀。

## 匯入

```tsx
import { HkQuote } from "@celestia-island/hikari";
```

`HkQuote` 不持有自己的狀態：`title` 是前導行、`description` 是後續散文，預設插槽加入更多內容體內容，而 `action` 插槽是安靜的按鈕列。它預設是 `role="note"` 區域，而你未宣告的 props——`role`、`class`、`aria-*`——穿透到根元素。

## 標題與說明

`title` 是被引用的陳述本身——粗體、主色墨，每段一行。`description` 是低調、較小的後續文字，說明它的意思或下一步去哪。各自只在非空時渲染，所以單行引用是只有 `title` 沒有說明，而兩者皆無時都不留空行。

預設插槽在兩者之下、同一個內容體直欄裡，用於兩個 props 表達不了的連結、短清單或放大的數字。

```hikari tsx
import { HkQuote } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "24px", maxWidth: "420px" };

export default () => (
  <div style={column}>
    <HkQuote
      title="This panel has no content yet"
      description="Configure the data source, or let the agent generate a first draft."
    />
    <HkQuote title="Saved a moment ago" />
  </div>
);
```

## 語氣

`tone` 只選那條條的顏色，別的沒有：`primary`（預設）、`neutral`、`danger`、`warning` 與 `success` 各自對映到一個屋規格顏色 token，而文字在每種語氣都維持標準的主要與次要插槽。所以語氣是對訊息權重的宣稱，不是重新設計。

對錯誤訊息而言，元件自己預設的 `note` 角色是被動區域，不是播報；`role` 不是宣告的 prop，所以需要訊息出現時被讀出的呼叫點，以屬性傳 `role="alert"`，而 Vue 的穿透勝過渲染出的預設。在 TSX 裡那個屬性沒有型別：`vue-tsc` 以 TS2322 拒絕 `<HkQuote role="alert" …>`，所以需要播報的 Vue 宿主改以 `h(HkQuote, { …, role: "alert" })` 或包裝模板渲染元件。

```hikari tsx
import { HkQuote } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "20px", maxWidth: "420px" };

export default () => (
  <div style={column}>
    <HkQuote tone="primary" title="A first draft is ready to review." />
    <HkQuote tone="neutral" title="Nothing changed in this run." />
    <HkQuote tone="warning" title="The export is older than the ledger." description="Re-run the export before publishing." />
    <HkQuote tone="danger" title="The import could not be read." description="Check the file header and try again." />
    <HkQuote tone="success" title="Import finished." />
  </div>
);
```

## 貼合與動作

`fit` 決定外層盒子做什麼，永不決定區塊長什麼樣：`fill`（預設）讓盒子取宿主的全寬全高並把引用區塊置中，那是「空面板內容體」的情形；`page` 讓區塊留在自己那行，在寬螢幕上封頂在舒適行寬並水平置中，用於內容直欄裡的獨立註記。

`action` 插槽在散文下方渲染一列安靜按鈕——「Edit panel」與「Retry」——而它是內容體的兄弟，所以它保有標記自己的間距，而不是內容體裡更緊的間隙。

```hikari tsx
import { HkButton, HkQuote } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const host: CSSProperties = { display: "grid", gap: "24px" };
const panel: CSSProperties = { height: "180px", border: "1px dashed #c8c8c8" };

export default () => (
  <div style={host}>
    <div style={panel}>
      <HkQuote
        fit="fill"
        title="No chart yet"
        description="Pick a metric and the panel draws itself."
      />
    </div>
    <HkQuote
      fit="page"
      tone="warning"
      title="The export is older than the ledger."
      v-slots={{
        action: () => (
          <>
            <HkButton size="sm" onClick={() => {}}>
              Re-run export
            </HkButton>
            <HkButton size="sm" variant="ghost" onClick={() => {}}>
              Dismiss
            </HkButton>
          </>
        ),
      }}
    />
  </div>
);
```

<!-- api:start -->
## API

### Vue

**屬性**

| 名稱 | 類型 | 預設值 | 必填 |
| --- | --- | --- | --- |
| `title` | `String` | `undefined` | — |
| `description` | `String` | `undefined` | — |
| `tone` | `String as PropType<HkQuoteTone>` | `"primary"` | — |
| `fit` | <code>String as PropType&lt;"page" &#124; "fill"&gt;</code> | `"fill"` | — |

<!-- api:end -->

## 無障礙

- 根是 `role="note"` 區域，所以引用作為旁註而不是內文可達；`note` 不是即時區域，所以必須打斷的訊息需要在呼叫點傳 `role="alert"`（見「語氣」——那個屬性沒有 TSX 型別）。
- 強調條是裝飾，而每種語氣都保留標準文字墨色，所以顏色永不是唯一承載訊息的東西——請在 `title` 裡說出權重。
- 條依書寫方向讀（`border-inline-start`），所以引用跟隨周圍的 `dir`，而不是把自己釘在左邊。
- `fit` 只改版面：不加可聚焦元素，而沒有 `action` 插槽的引用在 Tab 順序裡沒有停靠點。
- 動作列是呼叫方自己的標記，所以它的按鈕的名稱、角色與焦點環是那些按鈕的事；`HkQuote` 只負責間距。

## 相關元件

- [HkKbd](./kbd.md) —— 鍵帽原子，用於引文訊息裡命名的快捷鍵。
- [Typography](./typography.md) —— Rust 文字原子，排引用否則會承載的散文。
- [Comment](./comment.md) —— 評論區塊，用於帶作者與時間戳的討論串訊息。
