---
title: 標籤
icon: tag
component:
  layer: layer1
  group: data-display
  order: 40
  vue: HkTag
---

# Tag 標籤

`HkTag` 是 Vue 晶片：給 token、篩選或選取用的緊湊語氣編碼標籤，帶選填的前導字形與選填的關閉按鈕，其 × 移除它。關閉按鈕是函式庫標準圖示按鈕的 16px 級，所以晶片與其餘外觀共用一套按鈕文法。當使用者能看見——或移除——附在某物上的實體時用它。

- 僅限 Vue：crate 根沒有本頁的鏡像。同名的 Rust 元件 `Tag` 是較舊的遷移表面，標記不同；記載於 [Tag 標籤（Rust 版）](./tag-rust.md)，而兩者**不是**彼此的鏡像。
- 不能關閉的靜態狀態是 [Badge](./badge.md)。
- 把好幾個標籤收集成陣列值的欄位是 [HkTagInput](./tag-input.md)；它在欄位裡組合像這個的晶片。

## 匯入

```tsx
import { HkTag } from "@celestia-island/hikari";
```

Vue 名字以 `HkTag` 與短別名 `HTag` 兩者匯出；範例用 `HkTag`。元素是 `<span>`，所以同時是按鈕或連結的標籤是宿主自己建的組合，不是 prop。

## 變體

六種語氣：`default`、`primary`、`success`、`warning`、`danger` 與 `info`。每一個都從主題調色板設定晶片的淡染、墨色與框線。

```hikari tsx
import { HkTag } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "8px", alignItems: "center", flexWrap: "wrap" };

export default () => (
  <div style={row}>
    <HkTag>Default</HkTag>
    <HkTag variant="primary">Primary</HkTag>
    <HkTag variant="success">Success</HkTag>
    <HkTag variant="warning">Warning</HkTag>
    <HkTag variant="danger">Danger</HkTag>
    <HkTag variant="info">Info</HkTag>
  </div>
);
```

## 尺寸與前導字形

`size` 有兩級：`sm` 與 `md`（預設）。`#icon` 插槽在文字之前渲染成 `span.hk-tag-icon`，降低不透明度，而尺寸由你放進去的字形決定——晶片自己沒有 icon prop。

```hikari tsx
import { HkTag } from "@celestia-island/hikari";
import { HkIcon } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "8px", alignItems: "center", flexWrap: "wrap" };

export default () => (
  <div style={row}>
    <HkTag size="sm">Small</HkTag>
    <HkTag>Medium</HkTag>
    <HkTag variant="primary" v-slots={{ icon: () => <HkIcon name="Star" size={16} /> }}>
      Starred
    </HkTag>
    <HkTag variant="info" v-slots={{ icon: () => <HkIcon name="Info" size={16} /> }}>
      Info
    </HkTag>
  </div>
);
```

## 可關閉

`closable` 附加關閉按鈕，它按壓時發出 `close` 而自己不另外做什麼——晶片不把自己從頁面移除，所以清單歸宿主、由宿主丟掉條目。`closeLabel` 成為那顆按鈕的 `aria-label`；不設它時逐位元維持 prop 之前的標記，那要緊，因為按鈕否則無名。

下面的樣本保留自己的清單，好讓移除看得見：按 × 丟掉標籤，而重新載入樣本標籤會回來。

```hikari tsx
import { ref } from "vue";
import { HkTag } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "8px", alignItems: "center", flexWrap: "wrap" };

export default () => {
  const topics = ref(["design", "widgets", "release"]);
  return (
    <div style={row}>
      {topics.value.map((topic) => (
        <HkTag
          key={topic}
          variant="primary"
          closable
          closeLabel={`Remove ${topic}`}
          onClose={() => {
            topics.value = topics.value.filter((entry) => entry !== topic);
          }}
        >
          {topic}
        </HkTag>
      ))}
      <HkTag closable={false}>{topics.value.length} left</HkTag>
    </div>
  );
};
```

<!-- api:start -->
## API

### Vue

**屬性**

| 名稱 | 類型 | 預設值 | 必填 |
| --- | --- | --- | --- |
| `variant` | `String as PropType<TagVariant>` | `"default"` | — |
| `size` | <code>String as PropType&lt;"sm" &#124; "md"&gt;</code> | `"md"` | — |
| `closable` | `Boolean` | `false` | — |
| `closeLabel` | `String` | `undefined` | — |

**事件**

| 事件 | 負載 |
| --- | --- |
| `close` | — |

<!-- api:end -->

## 無障礙

- 晶片是沒有角色的 `<span>`：它不可聚焦，也不加任何東西到 Tab 順序。只有關閉按鈕可達，而它是圖示按鈕，所以像其餘外觀一樣取焦點。
- 關閉按鈕沒有可見文字，所以它的名稱必須來自 `closeLabel`。沒有它時按鈕被播報為無名按鈕；螢幕閱讀器使用者無法分辨「Remove release」與「Remove widgets」。
- 不要在標籤裡放關閉按鈕以外的互動內容：非互動晶片裡的巢狀連結或按鈕讀起來像游離的控制項。
- 文字就是標籤；語氣永不是訊息，所以請把意義留在文字裡。

## 相關元件

- [Tag 標籤（Rust 版）](./tag-rust.md) —— 同名的 Rust 遷移表面，不是這個晶片的鏡像。
- [Badge](./badge.md) —— 沒有關閉按鈕的靜態語氣編碼標籤。
- [HkTagInput](./tag-input.md) —— 把標籤清單變成陣列值的欄位。
- [HkCornerBadge](./corner-badge.md) —— 錨在另一元素角落的標記。
