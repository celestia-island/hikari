---
title: 補充插槽
icon: list-indent-increase
component:
  layer: layer1
  group: buttons
  order: 60
  vue: HkSupplementInset
---

# SupplementInset 補充插槽

`HkSupplementInset` 是按鈕表面的補充插槽：第二個控制項——一顆「…」選單按鈕、一個設定字形——表面靜止時不佔空間，而在使用者懸停或聚焦它、或宿主顯現它時滑開到主控制項旁邊。

- 它自己不是按鈕。它排開宿主提供的兩個兄弟控制項；獨立的圖示按鈕請用 [HkIconButton](./icon-button.md)。
- 要在一列被懸停之前藏起一整簇動作，請用 [HkHoverRevealAction](./hover-reveal-action.md)，它覆蓋自己的延伸而不是把內容推開。

## 匯入

```tsx
import { HkSupplementInset } from "@celestia-island/hikari";
```

這個元件只附在 Vue 函式庫裡；它沒有 Rust 鏡像。

## 結構

元件有兩個插槽。`default` 是主控制項；`supplement` 是額外那個。它們最後成為同一個表面裡的兄弟控制項——補充必須永不被嵌在主按鈕裡，因為按鈕不能容納按鈕。補充所展開到的寬度由其內容量測，所以宿主永不宣告像素。

## 懸停與聚焦顯現

`revealOnHover` 預設開：把指標移到 inset 上或聚焦進去，會展開補充那一欄——主內容被推向左而補充淡入。過渡搭動畫 context，所以減少動態使用者得到瞬時狀態。

```hikari tsx
import { HkButton, HkIconButton, HkSupplementInset } from "@celestia-island/hikari";

export default () => (
  <HkSupplementInset
    v-slots={{
      default: () => <HkButton variant="secondary">Filter</HkButton>,
      supplement: () => <HkIconButton icon="Settings" aria-label="Filter settings" />,
    }}
  />
);
```

## 點擊切換

`revealed` 是受控來源：由宿主翻轉它——按壓已作用中的選項時，那也是懸停不存在的觸控路徑。`closed` 是宿主的關閉按壓狀態：它即使在殘留的懸停之下也讓補充保持關閉，所以觸控螢幕上的關閉切換是可觀察的，而不是被輕觸留下的黏滯懸停撤銷。

```hikari tsx
import { ref } from "vue";
import { HkButton, HkIconButton, HkSupplementInset } from "@celestia-island/hikari";

export default () => {
  const open = ref(false);
  return (
    <HkSupplementInset
      revealed={open.value}
      closed={!open.value}
      v-slots={{
        default: () => (
          <HkButton
            onClick={() => {
              open.value = !open.value;
            }}
          >
            {open.value ? "Hide details" : "Details"}
          </HkButton>
        ),
        supplement: () => <HkIconButton icon="Pencil" aria-label="Edit details" />,
      }}
    />
  );
};
```

<!-- api:start -->
## API

### Vue

**屬性**

| 名稱 | 類型 | 預設值 | 必填 |
| --- | --- | --- | --- |
| `revealed` | `Boolean` | `false` | — |
| `closed` | `Boolean` | `false` | — |
| `revealOnHover` | `Boolean` | `true` | — |
| `reserve` | `Boolean` | `false` | — |

<!-- api:end -->

## 無障礙

- 靜止時補充是 `visibility: hidden`：它在無障礙樹之外且不可 Tab 到達。顯現它立刻翻轉可見性——只有寬度與不透明度會動畫。
- 鍵盤使用者經由 focus-within 到達補充：從主控制項 Tab 過去會在焦點移進之前展開那一欄。
- 請給純圖示補充自己的 `aria-label`。

## 相關元件

- [Button](./button.md) —— 主插槽通常的佔用者。
- [HkIconButton](./icon-button.md) —— 補充插槽通常的佔用者。
- [HkHoverRevealAction](./hover-reveal-action.md) —— 列動作的覆蓋式替代。
