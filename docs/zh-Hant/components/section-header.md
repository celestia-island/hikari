---
title: 區段頁首
icon: heading
component:
  layer: layer2
  group: scroll-layout
  order: 70
  vue: HkSectionHeader
---

# SectionHeader 區段頁首

`HkSectionHeader` 是區段的標準頁首：一個小的半粗標題、下方選填的單行描述、一個尾端動作簇，以及選填的前導圖示與標題旁的計數。它存在是因為同樣的解剖在消費者之間被手搓了幾十次，尺寸與間距略有不同；一個元件取代那個家族，那是為什麼它只附 Vue 形態而沒有 Rust 鏡像。

- 也擁有內容體——帶自己框線與頁腳的有內距面板——的頁首是 [HkSectionCard](./section-card.md)；這個元件只是說明列本身，用於外觀已由宿主繪製的面板。
- 帶自己標題、描述與內容體的整個內容區塊是 Rust 一側的 `Section`。
- 標題級別是 `level`；當說明根本不該加入文件大綱時，傳 `level="div"`。

## 匯入

```tsx
import { HkSectionHeader } from "@celestia-island/hikari";
```

沒有 Rust 對應物：`packages/components/src` 不帶 `SectionHeader`，所以 Rust 宿主從自己的 `h3` 加一個 flex 列拼同樣的列。

## 變體

三種變體：`default`（主導慣例）、`micro`（密集面板用的小型大寫眉標）與 `mono`（帳本與詳情軌道所用的等寬說明慣例）。每個變體是根上一個類別 `hk-section-header-{variant}`，而它只重新為標題行設定樣式——列、描述與動作在三種變體都保持位置。

```hikari tsx
import { HkSectionHeader } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "20px", maxWidth: "360px" };

export default () => (
  <div style={column}>
    <HkSectionHeader title="Token usage" description="Per model, this billing range." />
    <HkSectionHeader title="Environment" variant="micro" description="Read-only facts." />
    <HkSectionHeader title="request_id / 8f21" variant="mono" description="Copied from the gateway log." />
  </div>
);
```

## 描述、計數與動作

`description` 渲染成標題行下方自己的段落，而 `description` 插槽以節點而不是字串做同一件事——兩者都給時 prop 勝。`count` 是標題旁渲染的尾端數字（「12 total」慣例），在 `mono` 變體裡換成等寬字體。`actions` 插槽被推到標題列尾端，是小按鈕或切換器的位置；它只在插槽被使用時渲染。`dense` 為緊湊面板收緊標題行與描述之間的間隙。

`icon` prop 取元件並渲染在 15px 的低調 span 裡，所以頁首能帶一個小前導標記而不必宿主自己畫列。這個 prop 是元件而不是圖示名稱：範例傳一個小渲染函式，而 lucide 匯出也以同樣方式運作。

```hikari tsx
import { HkSectionHeader, HkButton } from "@celestia-island/hikari";
import { Layers } from "lucide-vue-next";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "20px", maxWidth: "420px" };

export default () => (
  <div style={column}>
    <HkSectionHeader
      title="Members"
      count="12 total"
      description="Everyone with access to this workspace."
      v-slots={{ actions: () => <HkButton size="sm" variant="secondary">Invite</HkButton> }}
    />
    <HkSectionHeader
      title="Deployments"
      dense
      icon={Layers}
      v-slots={{ actions: () => <HkButton size="sm">Redeploy</HkButton> }}
    />
  </div>
);
```

## 標題級別

`level` 選標題所繪出的元素：`h2`、`h3`（預設）或 `div`。前兩者讓說明留在文件大綱裡——請選適合頁面自身標題之下的級別——而 `div` 保留視覺樣式同時把說明移出大綱，那是周圍區域已帶無障礙名稱時的正確選擇。

```hikari tsx
import { HkSectionHeader } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "20px", maxWidth: "360px" };

export default () => (
  <div style={column}>
    <HkSectionHeader level="h2" title="Account" description="Outline level two." />
    <HkSectionHeader level="h3" title="Sessions" description="Outline level three, the default." />
    <HkSectionHeader level="div" title="Metadata" description="Styled as a heading, not one in the outline." />
  </div>
);
```

## 互動

頁首不擁有狀態，它唯一自己的事件是局部添加動詞：`add` 在標準加號按鈕被按下時發出 `add`。`actions` 插槽裡的動作仍是宿主自己的控制項，由宿主接線。下面的舞台在那裡放一顆普通 `HkButton` 並在呼叫點計數它的按壓，那就是這個插槽的整個互動契約。

```hikari tsx
import { ref } from "vue";
import { HkSectionHeader, HkButton } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "20px", maxWidth: "420px" };

export default () => {
  const exportsRun = ref(0);
  return (
    <div style={column}>
      <HkSectionHeader
        title="Exports"
        count={exportsRun.value === 0 ? undefined : `${exportsRun.value} run`}
        dense
        v-slots={{
          actions: () => (
            <HkButton size="sm" onClick={() => { exportsRun.value += 1; }}>
              Export
            </HkButton>
          ),
        }}
      />
    </div>
  );
};
```

## 局部添加動詞

`add` 渲染標準化的局部添加動詞：actions 簇前端的 24px ghost 加號純圖示按鈕，按下時發出 `add`。純圖示按鈕必須播報它作用於什麼，所以它的可存取名預設取分區標題 `title`（`addLabel` 可覆蓋），`addDisabled` 負責停用。自訂 `actions` 渲染在它之後。這就是編輯器、對話框、精靈與卡片裡列表「加一行」的文法——列表下方的帶標題添加按鈕是已退役的形態。頁面級主建立仍屬頁面動作區，永遠不在這裡。

```hikari tsx
import { ref } from "vue";
import { HkSectionHeader } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "20px", maxWidth: "420px" };

export default () => {
  const templates = ref(["https://example.com/a.css"]);
  return (
    <div style={column}>
      <HkSectionHeader
        title="Mirror URL templates"
        variant="micro"
        add
        addDisabled={templates.value.length >= 8}
        onAdd={() => { templates.value.push("https://example.com/new.css"); }}
      />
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
| `title` | `String` | — | ✓ |
| `level` | <code>String as PropType&lt;"h2" &#124; "h3" &#124; "div"&gt;</code> | `"h3"` | — |
| `description` | `String` | `undefined` | — |
| `icon` | `[Object, Function] as PropType<Component>` | `undefined` | — |
| `count` | `String` | `undefined` | — |
| `variant` | `String as PropType<SectionHeaderVariant>` | `"default"` | — |
| `dense` | `Boolean` | `false` | — |
| `add` | `Boolean` | `false` | — |
| `addDisabled` | `Boolean` | `false` | — |
| `addLabel` | `String` | `undefined` | — |

**事件**

| 事件 | 負載 |
| --- | --- |
| `add` | `MouseEvent` |

<!-- api:end -->

**事件** —— `add`：標準添加動詞被按下（僅在設定 `add` 時渲染）。

## 無障礙

- 標題預設是真 `h2` / `h3`，所以它是螢幕閱讀器使用者跳躍其間的東西；請讓級別與頁面自身的大綱一致，而只在區域已由別的東西命名時才用 `level="div"`。
- `count` 是標題元素裡的 `span`，所以計數被讀成標題名稱的一部分（「Members 12 total」）。請保持夠簡短，不要埋掉標題。
- `description` 是標題旁的 `<p>` 而不是它的一部分，所以長輔助文字不延長標題名稱；`description` 插槽行為相同。
- 前導圖示是沒有文字也沒有角色的裝飾標記，所以它永不是區段是什麼的唯一提示：標題承載意義。
- 添加動詞是純圖示按鈕，其可存取名預設取區段標題，因此它會播報自己作用於哪個區段；當動詞的名稱必須與標題不同時用 `addLabel` 覆蓋。

## 相關元件

- [SectionCard](./section-card.md) —— 同樣的說明解剖包在有內距的內容體外，帶頁首與頁腳外觀。
- [Card](./card.md) —— 樸素表面；說明屬於卡片自己的頁首時給它 `title`。
- `Section` —— 整個帶標題區塊的 Rust 對應件，帶 `title` 與 `description` props。
