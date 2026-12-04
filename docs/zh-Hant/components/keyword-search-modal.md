---
title: KeywordSearchModal 關鍵字搜尋對話框
icon: file-search
component:
  layer: layer2
  group: dialogs
  order: 90
  vue: HkKeywordSearchModal
  rust: KeywordSearchModal
---

# KeywordSearchModal 關鍵字搜尋對話框

`HkKeywordSearchModal` 是對話框式尋找器：一個 40rem 的視窗，持有一個搜尋欄位與一份結果清單，選取會把記錄交回並關閉視窗。它自帶模糊引擎——兩側同樣的評分數學——外加一支選填的第二臂，渲染語意搜尋引擎所回傳的任何結果。

- 當命令面板或「跳至…」尋找器需要空間時用它：結果清單才是重點，而它開著時頁面讓路。
- 當搜尋是行內、頁面不變時用 [SearchInput](./search-input.md)；當頁首按鈕該開啟尋找器時用 [SearchTrigger](./search-trigger.md)。
- Rust 形態是同一表面的受控鏡像：查詢、去抖邊緣與語意引擎都住在宿主，因為這個版本的元件不持有逐實例狀態。

## 匯入

```tsx
import { HkKeywordSearchModal } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // KeywordSearchModal, KeywordSearchRecord, KeywordSearchField,
                                   // KeywordSearchPick, SemanticSearchItem, keyword_search_fuzzy
use hikari_components::prelude::*; // KeywordSearchModalProps, rsx!, VNode, EventHandler
```

Rust 形態是普通函式 `KeywordSearchModal(KeywordSearchModalProps { … })`。在 `rsx!` 裡什麼都可以省略；`open: false`（預設）什麼都不渲染。

## 模糊引擎：先子字串，再子序列

空查詢以 0 分符合每一筆記錄，依宿主順序——清單在開啟時永不空白，除非完全沒有記錄。帶詞的查詢以空白切分、轉小寫，然後**每個詞都必須符合**（AND）；記錄的分數是每個詞在最佳加權欄位符合的總和。

一個詞對一個欄位的評分有兩支。子字串命中直接勝出：`1000 + query.length * 10`，命中從索引 0 開始或跟在邊界字元（`whitespace _ - / . :`）之後時再加 `50`。否則子序列走訪評分各段——每個符合字元 `10 + run * 4`、跟在邊界字元（這次是更寬的類別 `whitespace _ - / . : , ( )`）之後時 `+15`。欄位取最佳符合乘以 `weight`（預設 1），平手歸第一個欄位。命中依分數遞減排序，而兩個引擎的排序都是穩定的，所以同分保持記錄順序。

那就是為什麼對 `set` 來說 `my-set` 勝過 `offset`（1080 對 1030）：邊界加分比長度項更有價值。那也是清單不必調校就感覺對的原因——前綴或詞首永遠勝過詞中命中。

```hikari tsx
import { HkKeywordSearchModal } from "@celestia-island/hikari";
import { ref } from "vue";

const open = ref(true);
const spaces = [
  { key: "workspace", title: "Temporary workspace", path: "~/spaces/tmp" },
  { key: "settings", title: "Workspace settings", path: "~/settings" },
  { key: "network", title: "Network panel", path: "~/net" },
];

export default () => (
  <HkKeywordSearchModal
    modelValue={open.value}
    title="Find a space"
    placeholder="Type a name…"
    records={spaces}
    keyOf={(record: unknown) => (record as { key: string }).key}
    fieldsOf={(record: unknown) => {
      const space = record as { title: string; path: string };
      return [
        { text: space.title, weight: 2 },
        { text: space.path },
      ];
    }}
    v-slots={{
      result: ({ record }: { record: unknown }) => <span>{(record as { title: string }).title}</span>,
    }}
    onUpdate:modelValue={(value: boolean) => { open.value = value; }}
    onSelect={() => {}}
  />
);
```

```hikari rust
rsx! {
    KeywordSearchModal {
        open: true,
        title: Some("Find a space".to_string()),
        placeholder: Some("Type a name…".to_string()),
        query: "work".to_string(),
        debounced_query: "work".to_string(),
        records: vec![
            KeywordSearchRecord {
                key: "workspace".to_string(),
                fields: vec![
                    KeywordSearchField { text: "Temporary workspace".to_string(), weight: Some(2.0) },
                    KeywordSearchField { text: "~/spaces/tmp".to_string(), weight: None },
                ],
            },
            KeywordSearchRecord {
                key: "network".to_string(),
                fields: vec![
                    KeywordSearchField { text: "Network panel".to_string(), weight: Some(2.0) },
                    KeywordSearchField { text: "~/net".to_string(), weight: None },
                ],
            },
        ],
        result_row: Some(std::rc::Rc::new(|record: &KeywordSearchRecord| rsx! {
            span { {record.key.clone()} }
        })),
    }
}
```

TSX 卡片從空查詢開始，依宿主順序列出每一筆記錄；打字即篩選，按欄位裡的清除 ✕ 回到完整清單。Rust 卡片無法跑引擎，所以它宣告狀態的兩半：`query` 是欄位自己的文字，而 `debounced_query` 是清單實際搜尋的文字——這裡是 `work`，它以詞首子字串符合 `Temporary workspace`，也符合 `Network panel`，因為 `work` 也是 `network` 的子字串。兩列都存活，那是引擎照設計運作，不是缺陷。

## `#result` 列，以及一次選取交回什麼

模糊那一支為每個命中渲染一個真正的 `<button class="hk-kw-search-result">`。它的內容是 `#result` 作用域插槽，以該記錄呼叫——元件從不猜項目版面。沒傳插槽的宿主得到一顆空的（帶樣式表內距的）按鈕，那是一份能用但沉默的清單；務必傳一列。

Vue 的 `records` 是無型別陣列加上 `fieldsOf` / `keyOf` 函式。Rust 形態把三者合併成 `KeywordSearchRecord { key, fields }`：宿主一次預先算好 key 與加權欄位，而渲染走訪直接讀它們。選取在兩側都交回整筆記錄（Vue：記錄本身；Rust：`KeywordSearchPick::Record`），**然後要求關閉**——元件依序發出 `select` 與 `update:modelValue(false)`，所以從 select 處理器重開尋找器的宿主不會與關閉賽跑。

`[D]` 結果清單沒有自己的捲動區：對話框視窗是唯一的捲動條（每個視窗一條捲動條）。Vue 另外在新結果到達時把捲動器重設到頂端；Rust 鏡像沒有元素手柄，所以宿主自己捲動它的視窗。

```hikari tsx
import { HkKeywordSearchModal } from "@celestia-island/hikari";
import { ref } from "vue";

const open = ref(true);
const docs = [
  { key: "release", title: "Release checklist", tag: "guide" },
  { key: "rollback", title: "Rollback a deploy", tag: "guide" },
  { key: "flags", title: "Feature flags", tag: "reference" },
];

export default () => (
  <HkKeywordSearchModal
    modelValue={open.value}
    title="Search docs"
    emptyText="Nothing matches that yet"
    records={docs}
    keyOf={(record: unknown) => (record as { key: string }).key}
    fieldsOf={(record: unknown) => {
      const doc = record as { title: string; tag: string };
      return [{ text: doc.title }, { text: doc.tag }];
    }}
    v-slots={{
      result: ({ record }: { record: unknown }) => {
        const doc = record as { title: string; tag: string };
        return (
          <span>
            <strong>{doc.title}</strong> <em>{doc.tag}</em>
          </span>
        );
      },
    }}
    onUpdate:modelValue={(value: boolean) => { open.value = value; }}
    onSelect={() => {}}
  />
);
```

```hikari rust
rsx! {
    KeywordSearchModal {
        open: true,
        title: Some("Search docs".to_string()),
        empty_text: Some("Nothing matches that yet".to_string()),
        debounced_query: "zzz".to_string(),
        records: vec![
            KeywordSearchRecord {
                key: "release".to_string(),
                fields: vec![
                    KeywordSearchField { text: "Release checklist".to_string(), weight: None },
                    KeywordSearchField { text: "guide".to_string(), weight: None },
                ],
            },
        ],
        result_row: Some(std::rc::Rc::new(|record: &KeywordSearchRecord| rsx! {
            strong { {record.key.clone()} }
        })),
    }
}
```

TSX 卡片從 `#result` 插槽渲染兩部分的列（一個 strong 標題與一個 em 標籤）並接上 `emptyText`；打一些什麼都配不到的字就能看到提示。Rust 卡片畫的正是那個狀態：`debounced_query` 為 `zzz` 配不到任何記錄，所以一個帶 `empty_text` 字串的 `div.hk-kw-search-empty` 渲染在 `hk-kw-search-results` 裡、按鈕原本該出現的位置。帶元素本身兩種情況都在——Vue 連提示周圍也保留它。

## 語意那支，以及時序歸誰

當 `semanticSearch` 是函式（Vue）時，元件也在每次去抖查詢變更時問那個引擎，並帶 token 守衛，好讓過期的解析無法覆寫較新的。它的列經由 `#semanticResult` 插槽渲染，或經由標題、分數晶片、片段與來源的預設樹。語意選取發出項目的 `raw` 負載而不是項目，所以宿主拿回它穿進去的任何東西。

帶有一個提示插槽，四種狀態：搜尋中（載入中，尚未解析）、無符合（查詢非空）、佔位文字（查詢為空），以及有列時完全沒有提示。

`[D]` **Rust 不擁有那些時序的任何一個。** 這裡的渲染無法啟動非同步工作，所以引擎歸宿主：`semantic` 宣告該臂、`semantic_results` 與 `semantic_loading` 承載它的輸出，而 `on_select` 交回整個 `SemanticSearchItem`（Vue 交回 `raw`，Rust 項目在自己的 `raw` 欄位裡帶著它，所以什麼都沒丟）。120ms 去抖同樣歸宿主：Vue 經由它的 cron bus 排程，Rust 欄位在 `on_query_change` 回報每次按鍵，由宿主在自己的計時器觸發時寫 `debounced_query`。開啟邊緣對查詢與語意狀態的重設也歸宿主——開啟視窗時請自己清掉它們。

```hikari rust
rsx! {
    KeywordSearchModal {
        open: true,
        title: Some("Ask your drive".to_string()),
        semantic: true,
        semantic_loading: true,
        searching_text: Some("Asking the index…".to_string()),
        debounced_query: "quarterly revenue".to_string(),
    }
}
```

載入優先的狀態：尚未解析而引擎仍在工作，所以帶顯示搜尋提示（`searching_text`，或本地化的「Searching…」）且沒有列。把 `semantic_loading` 翻成 `false`、`semantic_results` 留空，同樣的非空查詢就改渲染「No matches」提示；填滿 `semantic_results`，每個項目變成 `hk-kw-search-result hk-kw-search-result-semantic` 按鈕，其預設樹是 `hk-kw-search-semantic-head`（標題加一個分數晶片，例如 `87`%）、片段與來源。傳 `semantic_result_row` 可取代那個樹，而模糊列傳 `None` 就得到 Vue 沒有插槽時的空按鈕。

## 互動

互動範例把開啟旗標與查詢留在宿主，那是 Vue 自己所用的形狀，也是 Rust 宿主對所有東西都必須用的形狀。這張卡片的 Rust 一側是上面的宣告式形狀：快照不執行任何處理器。

```hikari tsx
import { HkKeywordSearchModal } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const open = ref(false);
const picked = ref("Nothing picked yet.");
const row: CSSProperties = { display: "flex", gap: "12px", alignItems: "center", flexWrap: "wrap" };
const commands = [
  { key: "deploy", title: "Deploy the current branch" },
  { key: "rollback", title: "Roll back the last deploy" },
  { key: "rotate", title: "Rotate the signing key" },
];

export default () => (
  <div style={row}>
    <button type="button" onClick={() => { open.value = true; }}>Open finder</button>
    <span>{picked.value}</span>
    <HkKeywordSearchModal
      modelValue={open.value}
      title="Commands"
      records={commands}
      keyOf={(record: unknown) => (record as { key: string }).key}
      fieldsOf={(record: unknown) => [{ text: (record as { title: string }).title }]}
      v-slots={{
        result: ({ record }: { record: unknown }) => <span>{(record as { title: string }).title}</span>,
      }}
      onUpdate:modelValue={(value: boolean) => { open.value = value; }}
      onSelect={(record: unknown) => { picked.value = `Picked ${(record as { key: string }).key}.`; }}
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
| `modelValue` | `Boolean` | — | ✓ |
| `title` | `String` | `undefined` | — |
| `placeholder` | `String` | `undefined` | — |
| `records` | `Array as PropType<unknown[]>` | `() => []` | — |
| `fieldsOf` | `Function as PropType<(rec: unknown) => { text: string; weight?: number }[]>` | `() => []` | — |
| `keyOf` | `Function as PropType<(rec: unknown) => string>` | `() => "0"` | — |
| `emptyText` | `String` | `undefined` | — |
| `semanticSearch` | <code>asPropType&lt; ((query: string) =&gt; Promise&lt;SemanticSearchItem[]&gt;) &#124; undefined &gt;([Function, null])</code> | `undefined` | — |
| `searchingText` | `String` | `undefined` | — |

**事件**

| 事件 | 負載 |
| --- | --- |
| `update:modelValue` | `boolean` |
| `select` | `unknown` |

### Rust

**屬性** — `KeywordSearchModal`

| 屬性 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `open` | `bool` | `false` | Controlled open state (Vue: `modelValue`, required). |
| `title` | `Option<String>` | `None` | Modal heading (Vue: `title ?? t("hikari::keywordSearch.title")` — `??` is nullish, `Some("")` stays an empty heading). |
| `placeholder` | `Option<String>` | `None` | Search-field placeholder (Vue: `placeholder ?? t(…placeholder)`). |
| `records` | `Vec<KeywordSearchRecord>` | `Vec::new()` | The searchable records (Vue: `records` + `keyOf` + `fieldsOf`). |
| `empty_text` | `Option<String>` | `None` | Empty-state text (Vue: `emptyText ?? t(…noMatches)`). |
| `searching_text` | `Option<String>` | `None` | Semantic loading text (Vue: `searchingText ?? t(…searching)`). |
| `semantic` | `bool` | `false` | The semantic arm is live (Vue derives it from `typeof semanticSearch === "function"`; the host owns the engine). |
| `semantic_results` | `Vec<SemanticSearchItem>` | `Vec::new()` | The resolved semantic hits (the host's async engine writes them). |
| `semantic_loading` | `bool` | `false` | The semantic engine's loading flag. |
| `query` | `String` | `String::new()` | The LIVE field text (Vue's local `query` ref, CONTROLLED per L48). |
| `debounced_query` | `String` | `String::new()` | The debounced text the list searches on (Vue's local `debouncedQuery` ref — the host's timer writes it). |
| `result_row` | `Option<Rc<dyn Fn(&KeywordSearchRecord) -> Element>>` | `None` | Per-row content for a fuzzy hit (Vue: the scoped `#result` slot). |
| `semantic_result_row` | `Option<Rc<dyn Fn(&SemanticSearchItem) -> Element>>` | `None` | Per-row content for a semantic hit (Vue: the scoped `#semanticResult` slot). |
| `on_open_change` | `Option<EventHandler<bool>>` | `None` | Fires with the desired open state (Vue: `update:modelValue`). |
| `on_query_change` | `Option<EventHandler<String>>` | `None` | Fires with the field's new text (Vue: the `query` ref writer). |
| `on_debounced_query_change` | `Option<EventHandler<String>>` | `None` | Fires when the debounce window should commit (the host's timer edge). |
| `on_select` | `Option<EventHandler<KeywordSearchPick>>` | `None` | Fires with the picked record/item, then the modal asks to close (Vue: `select` + `update:modelValue(false)`). |

<!-- api:end -->

## 無障礙

- 視窗是 [Modal](./modal.md) 對話框：`role="dialog"`、`aria-modal="true"`，由標題命名（預設為本地化的「Search」）。欄位與清單住在它的內容體裡。
- 搜尋欄位是帶佔位的普通 `input type="text"`——佔位不是標籤，所以請用它的 `title`（「Find a space」）命名尋找器，並讓佔位維持為輸入格式的提示。
- 結果是 `button` 元素，不是清單項目：Tab 走過它們，Enter 選一個。沒有漫遊焦點的方向鍵導覽，所以長清單每列要一次 Tab——需要方向鍵的宿主自己包住清單或改用別的表面。
- 清除 ✕ 是 [IconButton](./icon-button.md)，`aria-label` 為「Clear」（本地化）；它只在有查詢時渲染，所以永不以死控制項出現。
- 空、搜尋中與佔位提示是 `.hk-kw-search-empty` 裡的純文字；請把 `emptyText` 與 `searchingText` 設成告訴使用者下一步該做什麼的措辭，而不只是說沒找到。
- 分數晶片是列裡的裝飾文字；列自己的文字才是無障礙內容。不要靠百分比傳達排名。
- 在 Rust 一側 ✕、列與框架帶同樣的名稱與角色；焦點陷阱與焦點回復只是對話框鏡像的宣告式屬性，所以宿主在視窗開啟時放置焦點。

## 相關元件

- [Modal](./modal.md) —— 框架、捲動器與關閉契約。
- [SearchInput](./search-input.md) —— 行內欄位，當結果應該留在頁面上時。
- [SearchTrigger](./search-trigger.md) —— 開啟尋找器表面的頁首按鈕。
- [AutoComplete](./auto-complete.md) —— 錨定的建議清單，用於選進表單欄位的值。
