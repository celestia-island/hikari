---
title: 展開面板
icon: chevrons-down-up
component:
  layer: layer2
  group: menus-tabs
  order: 100
  vue: HkExpansionPanel
  rust: ExpansionPanel
---

# ExpansionPanel 展開面板

`HkExpansionPanel` 是可折疊區段：一列滿寬的頁首——標題、選填的副標題、選填的尾端動作、雪佛龍——作為帶 `aria-expanded` 的單一按鈕，下方內容體以 `grid-template-rows: 0fr → 1fr` 技巧動畫展開。那個技巧正是內容體能裝任何東西而不必被量測的原因：它在任何內容高度都能平滑收合，動畫中途永不裁切，也永不因 `max-height` 的猜測而走進死路。

- 用它放使用者在長欄裡按需開啟的一組設定或細節。帶卡片內容體的具名區段是 `HkSectionCard`；換面板的標籤條是 `HkAdaptiveTabs`。
- 動作插槽是「編輯這一組」所在之處：它在頁首的尾端區域、雪佛龍之前渲染，並吞掉自己的點擊，所以行內動作永不切換面板。
- 面板關閉時內容體仍保持掛載——樣式表把它收合成零高度的網格軌，並把它從命中測試與焦點中隱藏——所以下面的快照把關閉狀態顯示為真面板，而不是空殼。

## 匯入

```tsx
import { HkExpansionPanel } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // ExpansionPanel
use hikari_components::prelude::*; // ExpansionPanelProps, rsx!, VNode, EventHandler
```

Rust 形態是普通函式 `ExpansionPanel(ExpansionPanelProps { … })`，而該結構在 prelude 裡。每個欄位都有預設值，所以在 `rsx!` 裡每個 prop 都可以省略。對 Vue 的對映是直接的，只有三處改名：`modelValue` 是 `open`，`#title` / `#subtitle` 插槽是 `title_slot` / `subtitle_slot`（`Some(rsx! { … })`），`#action` 插槽是 `action`，而預設插槽是 `children`。

鏡像**只有受控**——`open` 加 `on_open_change`——因為 Rust 框架沒有逐實例的元件狀態，所以 Vue 不受控的 `defaultOpen` 種子在這裡沒有對應物。Vue 形態的兩個事件 emit（`update:modelValue`、然後 `toggle`）合併成單一 `on_open_change` 回呼，它以面板*將會*取得的值（`!open`）觸發，而不是它擁有的值。摺疊本身是**原生**的（W289）：Rust 形態渲染 `<details class="hk-expansion-panel" [open] [data-open] [data-disabled]>`，頁首落在 `<summary class="hk-expansion-panel-header">` 上，所以靜態 `render_to_html()` 內嵌——文件頁也在內——無需執行期即可摺疊，含鍵盤。`summary` 自帶的 `onclick` 與原生摺疊並存、從不阻止它：執行期宿主仍收到 `on_open_change(!open)` 並重繪它的受控幀（順帶重新同步 `open` / `data-open` / `aria-expanded`），而靜態內嵌丟掉處理器、讓瀏覽器去摺。

## 頁首：標題、副標題與動作

`title` 是純字串，i18n 由呼叫方解析；`subtitle` 是它下方的選填第二行（一個計數、一個狀態、一個單位——「9 colors」）。兩者都有插槽覆寫（Vue 是 `#title` / `#subtitle`，Rust 是 `title_slot` / `subtitle_slot`），而插槽優先於 prop。

`#action` 插槽落在文字與雪佛龍之間。它的包裝停止點擊傳播，所以放在那裡的按鈕按下去不會折疊面板——Vue 是包裝自己的 `onClick` 上 `stopPropagation`，Rust 是包裝的 `onclick` 裡同樣的呼叫。雪佛龍是 `aria-hidden`，並在面板開啟時旋轉 180°；旋轉只是視覺的，因為頁首上的 `aria-expanded` 已經承載狀態。

```hikari tsx
import { HkButton, HkExpansionPanel } from "@celestia-island/hikari";
import { ref, type CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px", width: "320px" };

export default {
  setup() {
    const expanded = ref(false);

    return () => (
      <div style={column}>
        <HkExpansionPanel
          title="Display"
          subtitle="9 colors"
          modelValue={expanded.value}
          onUpdate:modelValue={(open: boolean) => {
            expanded.value = open;
          }}
          v-slots={{
            action: () => (
              <span onClick={(event: Event) => event.stopPropagation()}>
                <HkButton variant="ghost" size="sm">
                  Reset
                </HkButton>
              </span>
            ),
          }}
        >
          <p style={{ margin: "0" }}>Brightness, contrast and the accent color live here.</p>
        </HkExpansionPanel>
      </div>
    );
  },
};
```

```hikari rust
let on_open_change = EventHandler::new(|_next: bool| {});

rsx! {
    div { style: "display:grid;gap:12px;width:320px",
        ExpansionPanel {
            title: "Display".to_string(),
            subtitle: Some("9 colors".to_string()),
            open: false,
            on_open_change: Some(on_open_change.clone()),
            action: Some(rsx! {
                button { "Reset" }
            }),
            p { style: "margin:0", "Brightness, contrast and the accent color live here." }
        }
    }
}
```

Rust 快照停在關閉狀態：頁首渲染、雪佛龍停在靜止旋轉，而內容體在 DOM 裡處於零高度軌。快照從不執行*處理器*——但因為摺疊是原生 `<details>`，在瀏覽器裡按下 summary 確實會打開它（內容體經樣式表的 `details[open]` 規則走同一條 `0fr → 1fr` 軌）。展開狀態仍作為自己的範例渲染（下一節），好讓靜態讀者看到兩幀。

## 受控展開：兩種狀態

在 Vue 裡展開狀態有兩個來源。傳 `modelValue` 時面板監看它：每次值變更都複製進面板自己的內部展開旗標，那才是頁首所渲染的東西。省略 `modelValue` 時面板就不受控——`defaultOpen` 種下內部展開旗標一次，之後由頁首翻它。

按壓做的事在兩種模式裡相同，而有一個步驟值得知道：頁首先切換內部展開旗標，然後以新的值發出 `update:modelValue` 與 `toggle`。綁 `v-model`（或這裡那兩個 props）的宿主，會在綁定寫入 `modelValue` 時讓旗標回復一致；只監聽事件卻從不寫回 `modelValue` 的宿主，仍得到看起來會展開的面板，因為元件內沒有任何東西阻止內部展開旗標移動。傳*常數* `modelValue` 的宿主永不把它寫回，所以內部展開旗標移動而 prop 停在原處。watcher 只在值變更時跑，那意味著可見狀態可能偏離你以為在控制的那個 prop。一旦面板必須跟隨宿主，請綁值，不要綁字面量。

在 Rust 裡只有一個來源——`open`——完全沒有內部旗標。忽略 `on_open_change` 的宿主得到永不移動的面板，這就是為什麼鏡像才是「狀態住在宿主」的誠實形狀。

```hikari tsx
import { HkExpansionPanel } from "@celestia-island/hikari";
import { ref, type CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px", width: "320px" };

export default {
  setup() {
    const controlled = ref(true);

    return () => (
      <div style={column}>
        <HkExpansionPanel
          title="Controlled, open"
          modelValue={controlled.value}
          onUpdate:modelValue={(open: boolean) => {
            controlled.value = open;
          }}
        >
          <p style={{ margin: "0" }}>The host owns this flag.</p>
        </HkExpansionPanel>
        <HkExpansionPanel title="Uncontrolled, starts open" defaultOpen>
          <p style={{ margin: "0" }}>The panel owns this flag.</p>
        </HkExpansionPanel>
        <HkExpansionPanel title="Uncontrolled, starts closed">
          <p style={{ margin: "0" }}>Pressing the header folds it open.</p>
        </HkExpansionPanel>
      </div>
    );
  },
};
```

```hikari rust
let on_open_change = EventHandler::new(|_next: bool| {});

rsx! {
    div { style: "display:grid;gap:12px;width:320px",
        ExpansionPanel {
            title: "Controlled, open".to_string(),
            open: true,
            on_open_change: Some(on_open_change.clone()),
            p { style: "margin:0", "The host owns this flag." }
        }
        ExpansionPanel {
            title: "Controlled, open — same shape".to_string(),
            open: true,
            on_open_change: Some(on_open_change.clone()),
            p { style: "margin:0", "The mirror has no uncontrolled seed to demonstrate." }
        }
        ExpansionPanel {
            title: "Controlled, closed".to_string(),
            open: false,
            on_open_change: Some(on_open_change.clone()),
            p { style: "margin:0", "Pressing the header asks the host to open it." }
        }
    }
}
```

Vue 區塊刻意展示全部三種形狀，而 Rust 區塊刻意不：`defaultOpen` 與「面板自己擁有旗標」是鏡像沒有的狀態，所以第二個 Rust 面板用不同的標題重複受控展開的形狀，而不是假裝自己是不受控面板。

## 內容體內距，以及為什麼它不在裁切上

內容體的內縮住在內層包裝（`hk-expansion-panel-content-inner`），而不是網格軌所裁切的元素。那不是外觀問題：有內距的網格項目無法收合到零，所以它的垂直內距會以殘留帶的形式活過 `0fr` 軌、留在每個關閉面板的頁首下方——也就是這個結構所修掉的「收合卡片下方奇怪的內距」。行內內距與頁首相符（12px），所以內容體文字與標題對齊，而裁切本身保持無內距。

關閉的內容體在關閉動畫結束後還會翻成 `visibility: hidden`，那正是讓收合面板不把焦點停靠點與指標命中漏進沒人看得見的內容裡的原因。在 `prefers-reduced-motion: reduce` 下，雪佛龍、內容體與內容都整個丟掉過渡，所以面板是瞬間開合而不是動畫。

`disabled` 把整個面板變暗到 55%、寫 `data-disabled`，並在頁首上放 `aria-disabled` 加原生 `disabled`——內容體保持它所在的任何狀態，而按壓在它能發出任何東西之前就被忽略。

```hikari tsx
import { HkExpansionPanel } from "@celestia-island/hikari";
import { ref, type CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px", width: "320px" };
const hint: CSSProperties = { margin: "0", color: "#5b6472" };

export default {
  setup() {
    const open = ref(false);

    return () => (
      <div style={column}>
        <HkExpansionPanel title="Prose body" subtitle="padding belongs to the panel" modelValue={open.value} onUpdate:modelValue={(next: boolean) => { open.value = next; }}>
          <p style={hint}>Paragraphs, forms and tables all sit on the panel's own inset, so no consumer has to hand-pad a body.</p>
        </HkExpansionPanel>
        <HkExpansionPanel title="Advanced" modelValue={true} disabled>
          <p style={hint}>Disabled panels keep their state and cannot be folded.</p>
        </HkExpansionPanel>
      </div>
    );
  },
};
```

```hikari rust
let on_open_change = EventHandler::new(|_next: bool| {});

rsx! {
    div { style: "display:grid;gap:12px;width:320px",
        ExpansionPanel {
            title: "Prose body".to_string(),
            subtitle: Some("padding belongs to the panel".to_string()),
            open: true,
            on_open_change: Some(on_open_change.clone()),
            p { style: "margin:0;color:#5b6472", "Paragraphs, forms and tables all sit on the panel's own inset, so no consumer has to hand-pad a body." }
        }
        ExpansionPanel {
            title: "Advanced".to_string(),
            open: true,
            disabled: true,
            p { style: "margin:0;color:#5b6472", "Disabled panels keep their state and cannot be folded." }
        }
    }
}
```

<!-- api:start -->
## API

### Vue

**屬性**

| 名稱 | 類型 | 預設值 | 必填 |
| --- | --- | --- | --- |
| `modelValue` | `Boolean` | `undefined` | — |
| `defaultOpen` | `Boolean` | `false` | — |
| `title` | `String` | `""` | — |
| `subtitle` | `String` | `undefined` | — |
| `disabled` | `Boolean` | `false` | — |

**事件**

| 事件 | 負載 |
| --- | --- |
| `update:modelValue` | `boolean` |
| `toggle` | `boolean` |

### Rust

**屬性** — `ExpansionPanel`

| 屬性 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `open` | `bool` | `false` | Controlled open state (Vue: `modelValue`; the uncontrolled seed is the host's job — see the header delta). |
| `title` | `String` | `""` | Header title (plain string; callers resolve i18n themselves, like Vue). |
| `subtitle` | `Option<String>` | `None` | Optional secondary header line. |
| `disabled` | `bool` | `false` | Disable the toggle (body stays in its current state). |
| `on_open_change` | `Option<EventHandler<bool>>` | `None` | Fired with the NEXT open state on a header press (Vue emits `update:modelValue` then `toggle`; the mirror folds both into one). |
| `title_slot` | `Option<Element>` | `None` | Title slot (wins over the `title` string, like Vue's slot precedence). |
| `subtitle_slot` | `Option<Element>` | `None` | Subtitle slot (wins over the `subtitle` string). |
| `action` | `Option<Element>` | `None` | Trailing action row; its clicks never toggle the panel. |
| `children` | `Element` | `(empty)` | — |

<!-- api:end -->

## 無障礙

- 整列頁首是一個 `<button type="button">`，所以標題、副標題與任何動作插槽都作為一個單位被按下：在這一列按 Enter 或 Space 會切換面板，而這一列的無障礙名稱是它的文字內容——標題在前、副標題在後。
- `aria-expanded` 在頁首上，並在兩種形態裡跟隨狀態（`"true"` / `"false"`）；雪佛龍是 `aria-hidden`，所以旋轉是裝飾，而狀態只從該屬性被播報一次。Rust 裡頁首是原生 `<summary>`，所以瀏覽器*還*會從 `<details>` 元件自身的語意播報開啟狀態；靜態內嵌在使用者摺疊時不會重新同步 `aria-expanded` 屬性（原生 disclosure 的播報才是權威的），而執行期宿主會重繪並重新同步它。
- 關閉時內容體仍留在 DOM 裡，只由 CSS 隱藏（裁切與內層包裝上的 `grid-template-rows: 0fr` 與 `visibility: hidden`）。它不是 `display: none`，也沒有被移除，所以依閱讀模式如何走過「隱藏但存在」的盒子，內容可能落在「被跳過」與「被播報」之間。請把關閉的面板當成視覺隱藏，而不是不存在：不要靠折疊把內容體擋在無障礙樹之外。
- `disabled` 在頁首按鈕上同時寫 `aria-disabled="true"` 與原生 `disabled`，那也把頁首移出 Tab 順序——停用的面板是到不了，而不是使用者能嘗試觸發的錯誤。Rust 裡 `<summary>` 沒有 `disabled` 屬性：鏡像寫 `aria-disabled="true"`、在包裝上寫 `data-disabled`、用 `tabindex="-1"` 把頁首移出 Tab 順序（無法聚焦的 summary 就無法用 Enter / Space 摺疊——只靠 `pointer-events: none` 從來攔不住鍵盤），樣式表同時也擋掉指標按壓。
- 動作插槽的包裝停止點擊傳播，但不加角色：裡面的互動控制項必須是它自己的真按鈕（像 `HkButton` 那樣），否則它對輔助技術會是無名的，也無法用鍵盤到達。
- Rust 鏡像發出同樣的繪製標記——包裝上的 `data-open` / `data-disabled`，頁首上的 `aria-expanded` 與停用屬性——因為兩者渲染同一份樣式表；差別在於旗標來自宿主，以及元素是原生 `<details>/<summary>` 而不是 `<div>/<button>`。

## 相關元件

- [MenuSection](./menu-section.md) —— 帶說明的一串列，用於選單內的分組，而不是把內容體折開。
- [MenuActionItem](./menu-action-item.md) —— 面板內容體常包含的選單列。
- [AdaptiveTabs](./adaptive-tabs.md) —— 換面板而不是堆疊可折疊面板的標籤條。
- `HkSectionCard` —— 帶卡片內容體的具名區段，當沒有東西折疊時。
- `HkTabs` —— `HkAdaptiveTabs` 在窄視窗區收合成的條。
