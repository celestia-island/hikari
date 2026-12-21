---
title: 捲動進度停靠
icon: gauge
component:
  layer: layer2
  group: scroll-layout
  order: 30
  vue: HkScrollProgressDock
---

# ScrollProgressDock 捲動進度停靠

`HkScrollProgressDock` 在捲動清單上浮一顆小藥丸，命名讀者能看到的列——「Rows 11 → 20 of 340」——並把藥丸變成跳轉控制。它預設開啟且獨立：坐在捲動區域與清單之間，感知該區域，並描述畫面上任何已註冊的清單，而不必清單知道停靠存在。

- 清單下方的捲動區域請用 [HkScrollContainer](./scroll-container.md)；想要藥丸的清單只要渲染在停靠的子樹裡。
- 要把工具列釘在同一視窗區上，用 [HkScrollPin](./scroll-pin.md)——那是不一樣的可負擔性，不是藥丸的第二個版本。
- 要說還有內容藏在邊緣之外，那是 [HkEdgeGlow](./edge-glow.md)。

## 匯入

```tsx
import { HkScrollProgressDock } from "@celestia-island/hikari";
```

本頁只記載 Vue 實作：`packages/components/src` 不附 Rust 捲動進度停靠，所以下面每個範例都是 TSX。

## 藥丸住在哪裡

`HkScrollContainer` 無條件提供它的視窗區與宿主元素，所以容器裡的停靠感知那個視窗區，並把藥丸 teleport 到宿主上——絕對定位、底部置中、永不隨內容捲走。獨立、在任何容器之外時，停靠沒有東西可感知，並保持惰性直到被交給 `viewport`：非 null 元素勝過提供的，而省略或明確 `null` 則交由上方任何容器。停靠自己的作用域完全沒有盒子，所以獨立的消費者自己定位藥丸——下面的範例因此把停靠放進容器，讓 teleport 落在相對宿主上。

藥丸只在三個前提成立時出現：有東西註冊進停靠、視窗區真的垂直溢出，而作用中清單至少有一列。帶是可見列範圍（部分列也計入）；分母是註冊的總數，或每當宣告的總數缺少、非有限、小於一、或小於實際存在的列時用活的 DOM 列數——所以載入比宣告更多列的清單，永不可能顯示超出自身末端的帶。

```hikari tsx
import { HkScrollContainer } from "@celestia-island/hikari";
import { HkScrollProgressDock } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const box: CSSProperties = { maxHeight: "200px", maxWidth: "360px", border: "1px solid var(--hi-color-border)" };
const body: CSSProperties = { height: "480px", padding: "8px" };

export default () => (
  <HkScrollContainer style={box}>
    <HkScrollProgressDock>
      <div style={body}>
        <p>Row one.</p>
        <p>Row two.</p>
        <p>Row three.</p>
        <p>Row four.</p>
        <p>Row five.</p>
        <p>Row six.</p>
        <p>Row seven.</p>
        <p>Row eight.</p>
      </div>
    </HkScrollProgressDock>
  </HkScrollContainer>
);
```

那個範例的藥丸在首次渲染時保持隱藏：藥丸需要已註冊清單，而裸插槽什麼都不註冊。即使有清單註冊，它也起始隱藏，只在捲動偏移變化期間亮起，之後在閒置視窗內淡出——閒置時仍可懸停，所以不必先前捲動也能到達跳轉表面。

下面的範例因此改經由停靠的 `selector` 描述它的列：任何清單元件都帶更豐富的接線——它注入停靠提供的註冊器，並交出帶根元素與權威總數的手柄——那正是 `HkTable` 所做的。裸插槽沒有這種基礎設施，但選擇器文法對手工名冊已經夠用。

## 列、總數與選擇器

兩個旋鈕決定什麼是一列。`selector`（預設 `tbody tr`）選為帶與回落總數計數的後代；預設刻意只配內容體列，因為純 `tr` 會把表頭列算成第一列並歪斜每個索引。擁有自己列文法的清單改交帶 `getRows()` 的手柄，那勝過選擇器並接受 `undefined` 回落給它——那就是為什麼區段帶是內容體 `<tr>`、但不是資料列的表格能保持誠實。註冊與取消註冊也立即生效，所以掛載進溢出視窗區的清單不必等捲動就可被描述。

```hikari tsx
import { ref } from "vue";
import { HkScrollContainer } from "@celestia-island/hikari";
import { HkScrollProgressDock } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const box: CSSProperties = { maxHeight: "200px", maxWidth: "360px", border: "1px solid var(--hi-color-border)" };
const body: CSSProperties = { display: "grid", gap: "4px", padding: "8px" };
const row: CSSProperties = { padding: "8px", border: "1px solid var(--hi-color-border)" };

const list = ref<HTMLElement | null>(null);
const total = 340;

export default () => (
  <HkScrollContainer style={box}>
    <HkScrollProgressDock selector=".roster-row" idle={1200}>
      <div ref={list} style={body}>
        {Array.from({ length: 8 }, (_, index) => (
          <div key={index} class="roster-row" style={row}>
            Card {index + 1} of {total}
          </div>
        ))}
      </div>
    </HkScrollProgressDock>
  </HkScrollContainer>
);
```

`selector` 是裸插槽的全部選項：把它指向「一列」的那個元素，停靠就在那些元素上計數、分帶與跳轉——藥丸仍只在清單註冊後出現，所以請把它配一個會註冊的清單元件，或配你自己的手柄。

停靠也會退位而不是與另一個相爭：`disabled` 關掉它，關閉允許開關的外殼把面上每個停靠都關掉，而啟用中停靠下的嵌套停靠把它的插槽渲染成裸片段，不提供任何東西也不安裝監聽器。一串停靠中最外層啟用的那個服務整棵子樹，所以預設正好一顆藥丸——手工組合也出於同樣理由每個子樹只留一個停靠。

`takeover` 是唯一被認可的例外，用於**有界的內層捲動區**。設 `takeover: true` 時，即使外層停靠已啟用，這個停靠也服務自己的子樹：文件外殼的兜底停靠繼續描述整頁，這個停靠描述它包住的固定高度區域，兩者各畫各的藥丸。它是顯式、限定作用域的——[`HkDataTable`](./data-table.md) 為自己的 `scrollDock` 視口設定它——而且絕不繞過外殼的允許開關或 `disabled`：外殼已關閉停靠的面，依然一個都不顯示。

## 跳轉表面

藥丸是真控制項而不是裝飾：它帶 `role="button"`、本地化無障礙名稱與彈出層接線。可懸停指標無延遲地在懸停時開啟面板；點擊或輕觸把它釘住開啟，所以指標離開後仍存活。`Esc`、外部點擊、再按藥丸或提交跳轉都會關閉它。手機視窗區上同一個表面從底邊升起成底板，而不是錨在藥丸上方。

面板顯示當前帶、每次 tick 都即時跳轉的拖曳滑桿，以及帶 Go 按鈕的列欄位。跳轉把第 N 列放到視窗區帶的頂端。它被夾限到已載入的列——宣告總數大於已交付列時，在那些列存在之前無法捲到——而它是立即而不是平滑，因為拖曳每次 tick 都發出，平滑捲動會落後於手勢。

```hikari tsx
import { ref } from "vue";
import { HkButton } from "@celestia-island/hikari";
import { HkScrollProgressDock } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const box: CSSProperties = { maxHeight: "200px", maxWidth: "360px", border: "1px solid var(--hi-color-border)" };
const column: CSSProperties = { display: "grid", gap: "8px", maxWidth: "360px" };
const body: CSSProperties = { display: "grid", gap: "4px", padding: "8px" };

export default () => {
  const page = ref(0);
  return (
    <div style={column}>
      <HkScrollProgressDock viewport={null} idle={600}>
        <div style={box}>
          <div style={body}>
            <p>Rows of page {page.value + 1} scroll under the pill.</p>
            <p>Row two.</p>
            <p>Row three.</p>
            <p>Row four.</p>
            <p>Row five.</p>
            <p>Row six.</p>
            <p>Row seven.</p>
            <p>Row eight.</p>
            <p>Row nine.</p>
            <p>Row ten.</p>
          </div>
        </div>
      </HkScrollProgressDock>
      <HkButton size="sm" onClick={() => { page.value += 1; }}>
        Load the next page
      </HkButton>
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
| `disabled` | `Boolean` | `false` | — |
| `takeover` | `Boolean` | `false` | — |
| `viewport` | <code>Object as PropType&lt;HTMLElement &#124; null&gt;</code> | `undefined` | — |
| `idle` | `Number` | `900` | — |
| `selector` | `String` | `"tbody tr"` | — |

<!-- api:end -->

## 無障礙

- 帶的數字是藥丸裡裝飾性的 span：觸發器的無障礙名稱是本地化的「Jump to row」標籤而不是數字，所以螢幕閱讀器播報一顆按鈕而不是一串數字。
- 藥丸是可聚焦按鈕：`Enter` 與 `Space` 從鍵盤切換面板，`Esc` 關閉它。面板經由觸發器上的 `aria-haspopup` 與 `aria-expanded` 回報自己的狀態。
- 跳轉面板經由禮貌即時區域回報當前帶，所以拖曳或跳轉會讀出新範圍，而不是讓使用者猜自己落在哪裡。
- 滑桿帶自己的無障礙標籤，而數字欄位帶欄位標籤，所以面板的兩個控制項都有名稱。
- 藥丸的跳轉移動捲動偏移而不移動焦點，所以跳轉的鍵盤使用者保住自己正在操作的控制項。

## 相關元件

- [HkScrollContainer](./scroll-container.md) —— 提供停靠所感知並 teleport 上去的視窗區與宿主。
- [HkScrollPin](./scroll-pin.md) —— 同一視窗區邊緣的黏性內容，當內容應該留下而不是被描述時。
- `HkTable` —— 把自有列文法註冊進停靠的大型清單元件。
