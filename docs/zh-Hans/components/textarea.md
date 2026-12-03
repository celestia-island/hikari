---
title: Textarea 多行文本框
icon: text-align-start
component:
  layer: layer1
  group: text-inputs
  order: 20
  vue: HkTextarea
  rust: Textarea
---

# Textarea 多行文本框

`HkTextarea` 是独立的多行编辑器：一层薄包装里放一个原生 `<textarea>`，带行数、可选的自动增高、原生 `maxLength` 上限，以及下方一行 `count / max` 字数统计。它没有标题、没有附加物、也没有信息行——那套外壳属于 [HkInput](./input.md) 的 textarea 分支。

- 需要标题、附加物或错误行，用 [HkInput](./input.md) 的 `type="textarea"`。
- 只需要单行输入，用 [HkInput](./input.md)。
- 需要对公开限额统计字数的长文本，就用它：`showCount` 配合 `maxLength`。

## 导入

```tsx
import { HkTextarea } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Textarea
use hikari_components::prelude::*; // rsx!, VNode
```

Rust 一侧是普通函数 `Textarea(TextareaProps { … })`。它的 `rows` 默认值是 4——`HkInput` 的 textarea 分支默认是 3——所以独立编辑器比盒装变体多一行。

## 行数与自动增高

`rows` 决定可见高度；`autoGrow` 让编辑器随内容长高。Vue 一侧在每次输入后以及宽度变化时测量高度（`ResizeObserver` 里读 `scrollHeight`）；Rust 镜像只能打开样式表里的自动增高形态（`resize: none; overflow: hidden`），想让字段真的长高的宿主需自行固定高度。

```hikari tsx
import { HkTextarea } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "360px" };
const text = ref("");

export default () => (
  <div style={column}>
    <HkTextarea modelValue={text.value} onUpdate:modelValue={(value) => (text.value = value)} rows={3} placeholder="Three rows" />
    <HkTextarea modelValue="" rows={6} placeholder="Six rows" />
    <HkTextarea
      modelValue="This one grows as you type."
      autoGrow
      placeholder="Auto-grow"
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:360px",
        Textarea { rows: 3, placeholder: Some("Three rows".to_string()) }
        Textarea { rows: 6, placeholder: Some("Six rows".to_string()) }
        Textarea {
            model_value: "This one grows as you type.".to_string(),
            auto_grow: true,
            placeholder: Some("Auto-grow".to_string()),
        }
    }
}
```

## 字数统计与上限

同时给 `maxLength` 与 `showCount` 时，包装层在编辑器下方渲染 `count / max`，并在值超过上限后把计数变红。两种实现的计数都是值的 `String.length`——UTF-16 码元，因此像 emoji 这样的星光平面字符算 2。

```hikari tsx
import { HkTextarea } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "360px" };

export default () => (
  <div style={column}>
    <HkTextarea modelValue="" maxLength={280} showCount placeholder="Within the limit" />
    <HkTextarea modelValue="This sentence is already past the limit of thirty characters." maxLength={30} showCount />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:360px",
        Textarea {
            model_value: String::new(),
            max_length: Some(280),
            show_count: true,
            placeholder: Some("Within the limit".to_string()),
        }
        Textarea {
            model_value: "This sentence is already past the limit of thirty characters.".to_string(),
            max_length: Some(30),
            show_count: true,
        }
    }
}
```

## 禁用

禁用的编辑器会变暗，不能聚焦也不能编辑，但文字仍可阅读和选中；包装层带样式表据以生效的 `hk-textarea-disabled` 标记。

```hikari tsx
import { HkTextarea } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "360px" };

export default () => (
  <div style={column}>
    <HkTextarea modelValue="Submitted on 2026-11-18 and locked." rows={3} disabled />
    <HkTextarea modelValue="" rows={3} placeholder="Still editable" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:360px",
        Textarea {
            model_value: "Submitted on 2026-11-18 and locked.".to_string(),
            rows: 3,
            disabled: true,
        }
        Textarea { rows: 3, placeholder: Some("Still editable".to_string()) }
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
| `rows` | `Number` | `4` | — |
| `autoGrow` | `Boolean` | `false` | — |
| `maxLength` | `Number` | `undefined` | — |
| `showCount` | `Boolean` | `false` | — |

**事件**

| 事件 | 载荷 |
| --- | --- |
| `update:modelValue` | `string` |

### Rust

**属性** — `Textarea`

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `model_value` | `String` | `""` | Vue: `modelValue`, default `""`. |
| `placeholder` | `Option<String>` | `None` | Native placeholder (Vue default undefined). |
| `disabled` | `bool` | `false` | — |
| `rows` | `u32` | `4` | Visible row count (Vue: `rows`, default 4). |
| `auto_grow` | `bool` | `false` | Auto-grow opt-in (Vue: `autoGrow`); see the header delta — the mirror can only carry the sheet's autogrow face, not the measured height. |
| `max_length` | `Option<u32>` | `None` | Native `maxlength` cap (Vue: `maxLength`, default undefined). |
| `show_count` | `bool` | `false` | Render the `count / max` line (Vue: `showCount`). |
| `class` | `String` | `""` | — |
| `oninput` | `Option<EventHandler<String>>` | `None` | Fires with the field's new text (Vue: `update:modelValue`). |
| `onchange` | `Option<EventHandler<ChangeEvent>>` | `None` | Vue: the `change` emit (a listener the attrs spread brings along). |
| `attrs` | `Vec<(String, String)>` | `[]` | Attributes set on the field element by name, after the component's own — `title`, `data-*`, `aria-*`, test hooks (Vue: the attrs spread on the element). |
| `bare` | `bool` | `false` | Render the field element alone: no wrapper, no counter line, `class` on the element and none of the sheet's own classes — the host draws the chrome and keeps the event wiring. |

<!-- api:end -->

## 无障碍

- 编辑器是原生 `<textarea>`：Tab 可聚焦，并接受各平台的全部文本快捷键。两种实现的 `value` 都走元素的 `value` 属性，辅助技术读到的是宿主传进来的内容。
- 这个组件不渲染标题，所以名称由宿主给：旁边放一个带 `for` 与对应 `id` 的 `<label>`，或给元素加 `aria-label`——标题本来就属于盒子外壳时，用 [HkInput](./input.md) 的 `label`。
- 计数是相邻 `div` 里的纯文本，不是 live region：输入过程中什么都不会被播报，长粘贴不会打断朗读。硬上限很重要时，请自行播报限额。
- 原生滚动条是有意保留的——活动光标、输入法组合与拖拽选区都需要浏览器自己的滚动器。

## 相关组件

- [HkInput](./input.md) —— 盒装字段；`type="textarea"` 即可得到带标题的多行编辑器。
- [HkSearchInput](./search-input.md) —— 单行搜索字段。
- [HkOtpInput](./otp-input.md) —— 另一个会发布「填满」事件的字段。
