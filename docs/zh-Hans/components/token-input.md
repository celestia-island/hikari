---
title: TokenInput Token 计数输入框
icon: circuit-board
component:
  layer: layer1
  group: text-inputs
  order: 80
  vue: HkTokenInput
  rust: TokenInput
---

# TokenInput Token 计数输入框

`HkTokenInput` 是独立的 token 预算编辑器：一个显示当前计数的值段（「128K」「1.5M」，未设置时是「—」），加一个单位后缀下拉（`auto` / `K` / `M` / `B`）。它自身不带外层框架，所以宿主可以把它放进任意槽位——最常见的是滑块字段的尾部槽位，组合逻辑归宿主。

- 规范十进制文本表示的金额用 [HkMoneyInput](./money-input.md)；token 预算是带单位的绝对数值，不是格式化过的货币。
- 有序的标签 key 集合用 [HkTagInput](./tag-input.md)。
- `{{ token }}` 填充模板用 [HkTemplateField](./template-field.md)。

## 导入

```tsx
import { HkTokenInput, compactTokenCount, type TokenUnit } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // TokenInput, TokenUnitChoice, TokenEditorCommit, …
use hikari_components::prelude::*; // rsx!, VNode, SelectOption, EventHandler
```

`modelValue` 是绝对计数（`null` = 未设置），`update:modelValue` / `update:unit` 是宿主必须落地的两次写入。

## 显示单位

`unit="auto"` 把值压缩到自然的数量级；显式单位则做除法并附上字母，所以 `1500000` 会按后缀读作 `1500K`、`1.5M` 或 `2.5B`。`format` 用宿主自己的 `(value, unit) => string` 函数覆盖内置压缩。

```hikari tsx
import { type CSSProperties } from "vue";
import { HkTokenInput } from "@celestia-island/hikari";

const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "20rem" };

export default () => (
  <div style={column}>
    <HkTokenInput modelValue={1500000} unit="auto" ariaLabel="Token budget" />
    <HkTokenInput modelValue={1500000} unit="K" ariaLabel="Token budget in thousands" />
    <HkTokenInput modelValue={null} ariaLabel="Token budget, unset" />
    <HkTokenInput modelValue={256000} disabled ariaLabel="Token budget, disabled" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:20rem",
        TokenInput { model_value: Some(1_500_000.0), unit: TokenUnitChoice::Auto, aria_label: Some("Token budget".to_string()) }
        TokenInput { model_value: Some(1_500_000.0), unit: TokenUnitChoice::Kilo, aria_label: Some("Token budget in thousands".to_string()) }
        TokenInput { aria_label: Some("Token budget, unset".to_string()) }
        TokenInput { model_value: Some(256_000.0), disabled: true, aria_label: Some("Token budget, disabled".to_string()) }
    }
}
```

未设置的值渲染为破折号；单位选择器就是共享的 `Select` 组合，自带触发器与弹出层。

## 宿主自定义格式化

`format` 优先于所有内置分支——把 `compactTokenCount` 包一层就能加后缀，或者返回任意界面需要的字符串。Rust 镜像里 `format` 是 `Callback`，因为 Vue 的函数 prop 是带返回值的。

```hikari tsx
import { type CSSProperties } from "vue";
import { HkTokenInput, compactTokenCount } from "@celestia-island/hikari";

const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "20rem" };
const tokens = (value: number | null) => (value == null ? "not set" : `${compactTokenCount(value)} tokens`);

export default () => (
  <div style={column}>
    <HkTokenInput modelValue={128000} format={tokens} ariaLabel="Compact budget" />
    <HkTokenInput modelValue={null} format={tokens} ariaLabel="Budget, unset" />
  </div>
);
```

```hikari rust
let tokens = Callback::new(|(value, _unit): (Option<f64>, TokenUnitChoice)| match value {
    None => "not set".to_string(),
    Some(value) => format!("{} tokens", compact_token_count(Some(value))),
});
rsx! {
    div { style: "display:grid;gap:16px;max-width:20rem",
        TokenInput { model_value: Some(128_000.0), format: Some(tokens.clone()), aria_label: Some("Compact budget".to_string()) }
        TokenInput { format: Some(tokens), aria_label: Some("Budget, unset".to_string()) }
    }
}
```

## 编辑行为

按下值段会请求精度编辑器（Rust 镜像里是 `editor_open`）；编辑器的算术遵循固定语义：按值的自然数量级打开，切换单位是把同一份绝对预算换个写法（`1.5M` ⇄ `1500K`）而不是重新缩放，刻意清空的输入表示取消设置，而暂时不可解析的中间态（「1e」「-」）什么都不提交。Rust 镜像把这套算术暴露为自由函数——`seed_editor_unit`、`rescale_editor_text`、`parse_editor_commit` 与 `switch_unit_expression`——宿主侧的编辑器可以直接复用；Vue 形态则把同样的行为封装在自己的内部实现里。

Vue 一侧把编辑器装在自适应对话框里（桌面是可拖动的窗口，手机是上滑面板），并接受 `#editor` 插槽自定义正文。Rust 镜像在本波没有对话框宿主：值按钮只发出 `onupdate_editor_open(true)`，正文由宿主渲染——上面的纯函数就是那个编辑器的全部算术。

<!-- api:start -->
## API

### Vue

**属性**

| 名称 | 类型 | 默认值 | 必填 |
| --- | --- | --- | --- |
| `modelValue` | <code>Number as () =&gt; number &#124; null</code> | `null` | — |
| `unit` | <code>String as () =&gt; "auto" &#124; TokenUnit</code> | `"auto"` | — |
| `disabled` | `Boolean` | `false` | — |
| `editorTitle` | `String` | `undefined` | — |
| `format` | <code>Function as PropType&lt;(value: number &#124; null, unit: "auto" &#124; TokenUnit) =&gt; string&gt;</code> | `undefined` | — |
| `ariaLabel` | `String` | `undefined` | — |

**事件**

| 事件 | 载荷 |
| --- | --- |
| `update:modelValue` | <code>number &#124; null</code> |
| `update:unit` | <code>"auto" &#124; TokenUnit</code> |

### Rust

**属性** — `TokenInput`

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `model_value` | `Option<f64>` | `None` | Vue: `modelValue` — the absolute token count; `None` = unset (`null`). |
| `unit` | `TokenUnitChoice` | `TokenUnitChoice::Auto` | Vue: `unit`, default `auto`. |
| `disabled` | `bool` | `false` | — |
| `editor_title` | `Option<String>` | `None` | The precision editor's title (Vue: `editorTitle`); falls back to `t("hikari::tokenField.editValue", "Edit value")`. |
| `aria_label` | `Option<String>` | `None` | Accessible name of the whole group (Vue: `ariaLabel`). |
| `format` | `Option<Callback<(Option<f64>, TokenUnitChoice), String>>` | `None` | Vue's `format` — a host display formatter `(value, unit) => string` that wins over the built-in compaction. |
| `editor_open` | `bool` | `false` | The precision editor's open flag (Vue: the local `editorOpen` ref); the dialog body itself is host-side (see the deltas). |
| `unit_open` | `bool` | `false` | The nested unit picker's open flag (the mirrored `Select`'s controlled contract; Vue's HkSelect owns this internally). |
| `unit_highlighted_index` | `i32` | `-1` | The nested unit picker's highlight index (`-1` = none), same contract. |
| `onupdate_model_value` | `Option<EventHandler<Option<f64>>>` | `None` | Vue: `update:modelValue` (fired by the host's editor, using the pure commit rules this module exposes). |
| `onupdate_unit` | `Option<EventHandler<TokenUnitChoice>>` | `None` | Vue: `update:unit` — the suffix picker asked for another unit. |
| `onupdate_editor_open` | `Option<EventHandler<bool>>` | `None` | The value button asked to open the precision editor (Vue: `openEditor`). |
| `on_unit_open_change` | `Option<EventHandler<bool>>` | `None` | Nested unit picker: `update:open`. |
| `on_unit_highlight_change` | `Option<EventHandler<i32>>` | `None` | Nested unit picker: the highlight moved. |

<!-- api:end -->

## 无障碍

- 根节点是 `role="group"`，由 `ariaLabel` 命名；一定要给，因为单独的值段只是一个字形加数字的触发器。
- 值触发器是真正的 `<button>`，带 `aria-haspopup="dialog"`，它的可访问名是 `"{编辑器标题}: {显示值}"`——所以未设置的字段会被播报成「Edit value: —」，而不是一个空控件。
- 后缀下拉就是共享的 select，带自己的触发器语义与键盘导航。

## 相关组件

- [HkMoneyInput](./money-input.md)——以规范十进制文本为模型的金额字段。
- [HkTagInput](./tag-input.md)——带可搜索目录的有序标签字段。
- [HkTemplateField](./template-field.md)——`{{ token }}` 填充模板的编辑器。
- [HkPlaceholderMarquee](./placeholder-marquee.md)——输入框放不下占位文本时的溢出策略。
