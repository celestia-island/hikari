---
title: SearchInput 搜索框
icon: search
component:
  layer: layer1
  group: text-inputs
  order: 30
  vue: HkSearchInput
  rust: SearchInput
---

# SearchInput 搜索框

`HkSearchInput` 是裸露的搜索字段：左侧一个放大镜图标、原生 `type="search"` 元素，以及字段有内容时出现的清除按钮。它只有一个盒子和一个字段，没有标题、没有提示、也没有错误行——适合列表头部或命令栏，不适合表单行。

- 表单里需要标题的字段，用 [HkInput](./input.md) 并以 `#prefixIcon` 放放大镜。
- 页面装饰里用于唤起命令面板的搜索入口，优先用面板触发器而不是常驻字段。
- 过滤数据表格时仍用本组件，但配一个较短的 `debounce`。

## 导入

```tsx
import { HkSearchInput } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // SearchInput, SearchInputSize
use hikari_components::prelude::*; // rsx!, VNode
```

Rust 一侧是普通函数 `SearchInput(SearchInputProps { … })`。与 Vue 不同，它的 `debounce` prop 虽然接受但不起作用：镜像只在 Enter 时触发 `search`，防抖窗口留给宿主。

## 尺寸

三档——`sm`、`md`（默认）、`lg`——由 `hk-search-input-{size}` 承载。`sm` 适合密集工具栏，`lg` 适合整行的主搜索框。

```hikari tsx
import { HkSearchInput } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px", maxWidth: "320px" };

export default () => (
  <div style={column}>
    <HkSearchInput modelValue="" placeholder="Small" size="sm" />
    <HkSearchInput modelValue="" placeholder="Medium" />
    <HkSearchInput modelValue="" placeholder="Large" size="lg" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;max-width:320px",
        SearchInput {
            placeholder: Some("Small".to_string()),
            size: SearchInputSize::Sm,
        }
        SearchInput { placeholder: Some("Medium".to_string()) }
        SearchInput {
            placeholder: Some("Large".to_string()),
            size: SearchInputSize::Lg,
        }
    }
}
```

## 清除按钮

末尾的按钮只在字段有内容且可用时渲染。按下它先以空字符串触发 `update:modelValue`，再触发 `clear`；Vue 一侧随后把焦点移回字段，让用户直接输入下一个查询。传 `clearAriaLabel` 可自定义按钮名称——默认取本地化的「清除搜索」。

```hikari tsx
import { HkSearchInput } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px", maxWidth: "320px" };
const query = ref("invoice");

export default () => (
  <div style={column}>
    <HkSearchInput
      modelValue={query.value}
      onUpdate:modelValue={(value) => (query.value = value)}
      onClear={() => (query.value = "")}
      placeholder="Search invoices"
      clearAriaLabel="Clear the invoice query"
    />
    <HkSearchInput modelValue="" placeholder="Nothing typed, nothing to clear" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;max-width:320px",
        SearchInput {
            model_value: "invoice".to_string(),
            placeholder: Some("Search invoices".to_string()),
            clear_aria_label: "Clear the invoice query".to_string(),
        }
        SearchInput { placeholder: Some("Nothing typed, nothing to clear".to_string()) }
    }
}
```

## 防抖与禁用

Vue 监听 `modelValue` 并在每次变化时触发 `search`——`debounce` 大于 0 时经由一个 `setTimeout` 延后——按 Enter 会立刻冲刷待发的定时器。Rust 镜像无法从按键事件里读到字段值，因此它的 Enter 传的是受控的 `model_value`，也从不安排定时器。禁用字段会同时失去尺寸标记带来的交互、清除按钮以及全部输入。镜像的围栏只保留字段本身：`debounce` 在镜像里接受但不起作用，而「最近一次搜索」计数是静态快照无法执行的 Vue 侧交互。

```hikari tsx
import { HkSearchInput } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "12px", flexWrap: "wrap", alignItems: "center" };
const hits = ref("—");

export default () => (
  <div style={row}>
    <div style={{ width: "220px" }}>
      <HkSearchInput
        modelValue=""
        placeholder="Debounced search"
        debounce={250}
        onSearch={(value) => (hits.value = value || "—")}
      />
    </div>
    <div style={{ width: "220px" }}>
      <HkSearchInput modelValue="locked" disabled />
    </div>
    <span>Last search: {hits.value}</span>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:12px;flex-wrap:wrap;align-items:center",
        div { style: "width:220px",
            SearchInput {
                placeholder: Some("Debounced search".to_string()),
            }
        }
        div { style: "width:220px",
            SearchInput { model_value: "locked".to_string(), disabled: true }
        }
    }
}
```

<!-- api:start -->
## API

### Vue

**属性**

| 名称 | 类型 | 默认值 | 必填 |
| --- | --- | --- | --- |
| `modelValue` | `String` | `""` | — |
| `placeholder` | `String` | `undefined` | — |
| `disabled` | `Boolean` | `false` | — |
| `size` | <code>String as PropType&lt;"sm" &#124; "md" &#124; "lg"&gt;</code> | `"md"` | — |
| `debounce` | `Number` | `0` | — |
| `clearAriaLabel` | `String` | `""` | — |
| `role` | `String` | `undefined` | — |

**事件**

| 事件 | 载荷 |
| --- | --- |
| `update:modelValue` | `string` |
| `search` | `string` |
| `clear` | — |

### Rust

**属性** — `SearchInput`

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `model_value` | `String` | `""` | Vue: `modelValue`, default `""` (controlled). |
| `placeholder` | `Option<String>` | `None` | Native placeholder; `None` falls back to the i18n default exactly like Vue's `placeholder ?? t("hikari::searchInput.placeholder", "Search…")`. |
| `disabled` | `bool` | `false` | — |
| `size` | `SearchInputSize` | `SearchInputSize::Md` | Size step (`hk-search-input-{size}`). |
| `debounce` | `f64` | `0.0` | Vue's `debounce` (ms). |
| `clear_aria_label` | `String` | `""` | Vue's `clearAriaLabel`; the empty default falls back to the i18n string, exactly Vue's <code>clearAriaLabel &#124;&#124; t(...)</code>. |
| `oninput` | `Option<EventHandler<String>>` | `None` | Vue: `update:modelValue` — the field's new text. |
| `onsearch` | `Option<EventHandler<String>>` | `None` | Vue: the `search` emit (the mirror fires it on Enter only). |
| `onclear` | `Option<EventHandler<()>>` | `None` | Vue: the `clear` emit (after the clearing `update:modelValue`). |

<!-- api:end -->

## 无障碍

- 字段是原生 `<input type="search">`，辅助技术会把它播报为搜索框，移动端键盘也会提供搜索键。它没有标题，所以必须给名称：元素上的 `aria-label`，或用 `for` / `id` 关联的可见标签。
- Vue 一侧所有未声明的属性都落在字段上而不是盒子上——`aria-label`、`aria-controls`、`aria-activedescendant` 以及 `role="combobox"`（把 `role` 声明成 prop）都能到达 input；`class` 与 `style` 留在盒子上。Rust 镜像没有属性袋：字段只携带它自己渲染的属性。
- 清除按钮由 `clearAriaLabel`（或本地化默认值）命名，并且有意退出 Tab 顺序（`tabindex="-1"`）：Escape 或键盘自带的清除会让焦点留在字段里，Tab 越过字段时也不会停在它上面。
- `search` 在每次变化时触发，它不是 live region：请在源头做防抖，而不是播报每一个中间值。
- 给字段命名，而不只是给它的盒子命名：盒子是装饰，字段才是控件。

## 相关组件

- [HkInput](./input.md) —— 带标题的字段，把放大镜作为 `#prefixIcon`。
- [HkNumberInput](./number-input.md) —— 带步进列的数字字段。
- [HkPhoneInput](./phone-input.md) —— 左侧附加物是国家选择器的字段。
- [HkOtpInput](./otp-input.md) —— 每个字符一格的一次性验证码字段。
