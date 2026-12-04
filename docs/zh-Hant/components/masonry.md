---
title: Masonry 瀑布式排列
icon: brick-wall
component:
  layer: layer2
  group: scroll-layout
  order: 100
  vue: HkMasonry
---

# Masonry 瀑布式排列

`HkMasonry` 是輕量、量測式的瀑布流：項目流排進各自獨立的 flex 欄，每張卡片依它**量測到的**高度落進當下**最短**的欄，所以每一欄都讀起來像一條連續的堆疊——一張卡片接一張卡片，永不等到最高的鄰居才成列。它不擁有捲動、也不做視窗化；它是一個依內容定自己尺寸的普通區塊。

- 視窗化、擁有捲動、以桶分組的手足是 [HkWaterfall](./waterfall.md)。卡片集合有界、且住在宿主已經在捲動的表面裡——對話框內容體、設定抽屜、頁面區段——時，用這個元件。
- 單欄卡片清單是 `HkCardList`；每張卡片同高時，普通網格比排布更簡單。
- 元件只附一個 Vue 形態、沒有 Rust 鏡像，所以同一個表面上的 Rust 宿主維持自己的版面。

## 匯入

```tsx
import { HkMasonry, type MasonryCardSlotProps } from "@celestia-island/hikari";
```

沒有 Rust 對應物：`packages/components/src` 沒有 `Masonry`，也沒有瀑布流原語，所以排布只存在於 Vue 一側。

## 量測式排布

每張卡片住在元件以 `ResizeObserver` 觀察的包裝裡：卡片內容改變高度時——列就地互換——新高度被回報，而它底下的一切重新排布。包裝是版面透明的（`min-width: 0`），它存在是為了讓觀察器每個 key 有一個穩定盒子，不論卡片渲染出什麼。零高度回報（`display: none` 的子樹）會被忽略，所以隱藏的卡片保留它最後已知的高度，而不是毒害那張表。

這就是版面用 flex 欄而不是 CSS 多欄的原因：多欄平衡器會切碎內容且可能過期，保留變更前的欄高並在舊底邊裁掉卡片；flex 欄沒有東西可切碎——卡片要嘛整張被放好，要嘛版面就是錯的。

```hikari tsx
import { HkMasonry, HkCard } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

interface Note { id: string; title: string; lines: string[] }

const notes: Note[] = [
  { id: "a", title: "Short", lines: ["One line."] },
  { id: "b", title: "Tall", lines: ["First.", "Second.", "Third."] },
  { id: "c", title: "Medium", lines: ["First.", "Second."] },
  { id: "d", title: "Short", lines: ["One line."] },
];

const frame: CSSProperties = { maxWidth: "520px" };

export default () => (
  <div style={frame}>
    <HkMasonry
      items={notes}
      columns={2}
      itemKeyOf={(item) => (item as Note).id}
      ariaLabel="Notes"
      v-slots={{
        card: ({ item }: { item: unknown }) => (
          <HkCard title={(item as Note).title}>
            {(item as Note).lines.map((line) => (
              <p key={line}>{line}</p>
            ))}
          </HkCard>
        ),
      }}
    />
  </div>
);
```

## 欄

`columns` 是數字或 `"auto"`（預設）；`"auto"` 從根的實測寬度與 `columnMinWidth`（預設 220px）推導數量，永不低於一。因為每一欄共用 `flex: 1 1 0`，在一欄量到的高度在所有其他欄仍有效——那個定點正是量測／排布迴圈在一次重分配之後就收斂、而不會震盪的原因。

項目以 **第一張 → 最後一張** 走進當下最短的欄，所以排布在高度允許之內保持閱讀順序。觀察器尚未回報的高度算作**一個單位**而不是零：若用純零，每個總和都會相等，掃描會把整個流擱在第一欄，所以未量測的流以計數貪婪排布，並在第一次觀察趟自我校正。

欄以兄弟邊距而不是容器 `gap` 間隔，所以收合的空欄兩邊都不花間距——沒有卡片的欄（項目少於欄數）收合到零寬，而不是讓倖存者留在半寬、旁邊一條鬼影。宿主以 `--hk-masonry-gap` 自訂屬性調整密度，它同時驅動垂直卡片間距與水平兄弟邊距。

```hikari tsx
import { HkMasonry, HkCard } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const labels = ["A", "B", "C", "D", "E", "F"];

const frame: CSSProperties = { maxWidth: "560px", ["--hk-masonry-gap" as string]: "16px" };

export default () => (
  <div style={frame}>
    <HkMasonry
      items={labels}
      columns="auto"
      columnMinWidth={160}
      itemKeyOf={(item) => String(item)}
      ariaLabel="Cards"
      v-slots={{ card: ({ item }: { item: unknown }) => <HkCard title={String(item)}><p>Body</p></HkCard> }}
    />
  </div>
);
```

## 空狀態與 key

`itemKeyOf` 提供高度表與跨欄移動所鍵的穩定身分；沒有它時，位置索引鍵住這條流，它仍會渲染，但每次從中間移除項目時都會重新量測每個包裝。空的 `items` 陣列在欄的位置渲染 `empty` 插槽，仍在同一個根裡。

```hikari tsx
import { HkMasonry, HkEmptyState } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { maxWidth: "480px" };

export default () => (
  <div style={frame}>
    <HkMasonry
      items={[]}
      ariaLabel="Notes"
      v-slots={{ empty: () => <HkEmptyState title="Nothing pinned yet" description="Pin a note to see it here." /> }}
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
| `items` | `Array as PropType<readonly unknown[]>` | — | ✓ |
| `itemKeyOf` | `Function as PropType<(item: unknown, index: number) => string>` | `undefined` | — |
| `columns` | <code>[Number, String] as PropType&lt;number &#124; "auto"&gt;</code> | `"auto"` | — |
| `columnMinWidth` | `Number` | `220` | — |
| `ariaLabel` | `String` | `undefined` | — |

<!-- api:end -->

## 無障礙

- 根的名稱來自 `ariaLabel`；沒有它時瀑布流是無名 `div`，而螢幕閱讀器使用者遇到它的卡片時沒有可跳過的區域。
- 閱讀順序是欄的 DOM 順序，而排布以最短欄走第一張 → 最後一張，所以卡片的 DOM 位置不是它在 `items` 中的位置。流順序要緊時，請給每張卡片自己的標題，並讓標題成為可導覽的單位。
- 量測包裝是版面透明的，也不帶自己的語意，所以卡片自己的無障礙名稱仍是卡片的。
- 元件不加任何鍵盤處理：任何焦點停靠點都是內容的，依正常文件順序。

## 相關元件

- [Waterfall](./waterfall.md) —— 給聊天流的視窗化、擁有捲動、以桶分組手足。
- `CardList` —— 帶分頁與空狀態的單欄卡片清單。
- [Card](./card.md) —— `card` 插槽通常渲染的卡片。
- [EmptyState](./empty-state.md) —— `empty` 插槽通常渲染的面板。
