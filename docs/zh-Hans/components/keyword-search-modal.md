---
title: KeywordSearchModal 关键字搜索对话框
icon: file-search
component:
  layer: layer2
  group: dialogs
  order: 90
  vue: HkKeywordSearchModal
  rust: KeywordSearchModal
---

# KeywordSearchModal 关键字搜索对话框

`HkKeywordSearchModal` 是 modal 式查找器：一个 40rem 的窗口，装着一个搜索字段和一个结果列表，选中一条就把记录交还回去并关闭窗口。它自带模糊引擎——两边是同一套打分数学——外加一条可选的分支，用来渲染语义搜索引擎返回的任何结果。

- 当命令面板或「跳转到…」这类查找器需要地方时用它：结果列表才是重点，打开期间页面靠边站。
- 当搜索是行内的、页面不变时用 [SearchInput](./search-input.md)；当页头按钮应当打开查找器时用 [SearchTrigger](./search-trigger.md)。
- Rust 形态是同一表面的受控镜像：查询、防抖边沿与语义引擎全都活在宿主上，因为这个版本里的组件不持有实例级状态。

## 导入

```tsx
import { HkKeywordSearchModal } from "@celestia-island/hikari";
```
```rust
use hikari_components::*;          // KeywordSearchModal, KeywordSearchRecord, KeywordSearchField,
                                   // KeywordSearchPick, SemanticSearchItem, keyword_search_fuzzy
use hikari_components::prelude::*; // KeywordSearchModalProps, rsx!, VNode, EventHandler
```

Rust 形态是普通函数 `KeywordSearchModal(KeywordSearchModalProps { … })`。在 `rsx!` 里一切都可以省略；`open: false`（默认）什么都不渲染。

## 模糊引擎：先子串，再子序列

空查询以 0 分匹配每一条记录，按宿主顺序——除非根本没有记录，列表在打开时永远不会是空的。带词的查询按空白切分、转小写，然后**每个词都必须匹配**（AND）；一条记录的分数是每个词在其最佳加权字段匹配上的分数之和。

一个词对一个字段的评分分两条路。子串命中直接胜出：`1000 + query.length * 10`，命中从下标 0 开始或紧跟一个边界字符（`空白 _ - / . :`）时再加 `50`。否则子序列遍历按连段计分——每个被匹配的字符 `10 + run * 4`，匹配紧跟边界字符时 `+15`，这回是更宽的一类 `空白 _ - / . : , ( )`。字段取其最佳匹配乘以 `weight`（默认 1），打平时归第一个字段。命中按分数降序排序，而两个引擎的排序都是稳定的，所以同分者保持记录顺序。

这就是为什么对 `set` 来说 `my-set` 排在 `offset` 前面（1080 对 1030）：边界加分比长度项更值钱。也正是为什么这个列表无需调参手感到位——前缀或词首永远胜过一个词中命中。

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

TSX 卡片从空查询开始，按宿主顺序列出每条记录；打字即筛选，按字段里的清除 ✕ 回到完整列表。Rust 卡片跑不了引擎，所以它声明状态的两半：`query` 是字段自己的文本，`debounced_query` 是列表真正用来搜的文本——这里是 `work`，它作为词首子串匹配 `Temporary workspace`，也匹配 `Network panel`，因为 `work` 同样是 `network` 的子串。两行都活下来，这是引擎按设计工作，不是 bug。

## `#result` 行，以及选中交出什么

模糊分支为每个命中渲染一个真的 `<button class="hk-kw-search-result">`。它的内容是 `#result` 作用域插槽，以那条记录为参数调用——组件从不猜测条目版式。不传插槽的宿主拿到一个空的（带样式表内边距的）按钮，那是一个能用但沉默的列表；永远传一行。

Vue 的 `records` 是一个无类型数组，外加 `fieldsOf` / `keyOf` 函数。Rust 形态把三者合并成 `KeywordSearchRecord { key, fields }`：宿主预先算一次键与加权字段，渲染遍历直接读它们。两边选中都交还整条记录（Vue：记录本身；Rust：`KeywordSearchPick::Record`），**然后请求关闭**——组件按此顺序发出 `select` 与 `update:modelValue(false)`，所以在自己的 select 处理器里重新打开查找器的宿主不会和关闭抢跑。

`[D]` 结果列表没有自己的滚动区域：modal 窗口是唯一的滚动条（每个窗口一条滚动条）。Vue 另外在新结果落地时把那个滚动器重置到顶部；Rust 镜像没有元素句柄，所以由宿主滚自己的窗口。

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

TSX 卡片从 `#result` 插槽渲染两段式的行（一个 strong 标题和一个 em 标签）并接上 `emptyText`；打点什么都匹配不上的字就能看到提示。Rust 卡片画的正是那个状态：`debounced_query` 为 `zzz` 匹配不到任何记录，于是带着 `empty_text` 字符串的 `div.hk-kw-search-empty` 渲染在原本放按钮的 `hk-kw-search-results` 里。那条带元素本身两种情况下都在——Vue 也把它留在提示周围。

## 语义分支，以及计时归谁

当 `semanticSearch` 是函数时（Vue），组件还会在每次防抖查询变化时问那个引擎，并带一个 token 守卫，好让过时的解析覆盖不了更新的结果。它的行经由 `#semanticResult` 插槽渲染，或经由一棵默认树（标题、分数芯片、片段与来源）。语义选中发出的是条目的 `raw` 载荷而不是条目本身，所以宿主拿回的就是它当初塞进去的东西。

那条带有一个提示插槽，有四种状态：搜索中（加载态，还没有解析出任何东西）、没有匹配（查询非空）、占位文本（查询为空），以及已有行时完全不出提示。

`[D]` **这些计时 Rust 一概不负责。** 这里的渲染无法启动异步任务，所以引擎归宿主：`semantic` 宣布分支开启，`semantic_results` 与 `semantic_loading` 携带它的输出，`on_select` 交还整个 `SemanticSearchItem`（Vue 交还 `raw`，而 Rust 条目把它放在自己的 `raw` 字段里，所以什么都没丢）。120ms 的防抖同样归宿主：Vue 经由它的 cron bus 调度，Rust 字段在每次按键时通过 `on_query_change` 上报，宿主在自己的定时器触发时写 `debounced_query`。打开边沿上对查询与语义状态的重置也归宿主——打开窗口时自己清空它们。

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

先加载的状态：还没有任何东西解析出来、引擎仍在工作，所以那条带显示搜索中提示（`searching_text`，或本地化的「Searching…」）且没有行。把 `semantic_loading` 翻成 `false` 并让 `semantic_results` 为空，同一个非空查询就改渲染「No matches」提示；填上 `semantic_results`，每一项就变成一个 `hk-kw-search-result hk-kw-search-result-semantic` 按钮，其默认树是 `hk-kw-search-semantic-head`（标题加一个分数芯片，例如 `87`%）、片段与来源。传 `semantic_result_row` 可替换那棵树，给模糊行传 `None` 就能拿到 Vue 那个空的、无插槽按钮。

## 交互

交互示例把打开标志与查询都放在宿主里，这正是 Vue 自己用的形态，也是 Rust 宿主对一切状态都必须用的形态。这张卡片的 Rust 一侧就是上面的声明式形态：快照不跑任何处理器。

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

**属性**

| 名称 | 类型 | 默认值 | 必填 |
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

| 事件 | 载荷 |
| --- | --- |
| `update:modelValue` | `boolean` |
| `select` | `unknown` |

### Rust

**属性** — `KeywordSearchModal`

| 属性 | 类型 | 默认值 | 说明 |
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

## 无障碍

- 这个窗口是 [Modal](./modal.md) 对话框：`role="dialog"`、`aria-modal="true"`，由标题命名（默认是本地化的「Search」）。字段与列表活在它的内容区里。
- 搜索字段是带占位符的普通 `input type="text"`——占位符不是标签，所以用 `title`（「Find a space」）给查找器命名，并让占位符只作输入格式的提示。
- 结果是 `button` 元素，不是列表项：Tab 走过它们、Enter 选中一个。没有漫游焦点的方向键导航，所以长列表每行要一次 Tab——需要方向键的宿主请自己包住列表，或换一个表面。
- 清除 ✕ 是 [IconButton](./icon-button.md)，`aria-label` 为「Clear」（本地化）；它只在存在查询时渲染，所以永远不会作为一个死控件出现。
- 空态、搜索中与占位提示都是 `.hk-kw-search-empty` 里的纯文本；把 `emptyText` 与 `searchingText` 设成告诉用户下一步做什么的措辞，而不只是「什么都没找到」。
- 分数芯片是行内的装饰文本；行本身的文本才是无障碍内容。不要靠那个百分比来传达排名。
- 在 Rust 一侧，✕、行与框架带同样的名称与角色；焦点陷阱与焦点恢复只是 modal 镜像的声明式属性，所以宿主在窗口打开时放置焦点。

## 相关组件

- [Modal](./modal.md)——框架、滚动器与关闭契约。
- [SearchInput](./search-input.md)——行内字段，当结果应当留在页面上时。
- [SearchTrigger](./search-trigger.md)——打开查找器表面的页头按钮。
- [AutoComplete](./auto-complete.md)——锚定建议列表，用于把值选进表单字段。
