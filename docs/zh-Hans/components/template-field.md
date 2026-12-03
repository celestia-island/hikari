---
title: TemplateField 模板字段
icon: braces
component:
  layer: layer1
  group: text-inputs
  order: 100
  vue: HkTemplateField
  rust: TemplateField
---

# TemplateField 模板字段

`HkTemplateField` 是填充模板的编辑半边：一个单行富输入，用于把字面文本与 `{{ token }}` 占位符混排的值。输入 `{{` 会打开词表面板，选中一行就把占位符插入为行内 chip，点击 chip 则打开 chip 编辑器。模型始终是纯 `{{ token }}` 字符串——chip 只是值的渲染，绝不是第二种数据格式，序列化逐字节精确，所以经过这个字段的一次往返永远不会改写已存的值。

- 显示已存的模板用 [HkTemplateText](./template-text.md)，它用的是同一套语法的只读半边。
- 普通文本值是 `HkInput`；有序的标签 key 集合用 [HkTagInput](./tag-input.md)。

## 导入

```tsx
import { HkTemplateField, type HkTemplateTokenDef } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // TemplateField, TemplateTokenDef, TemplateText
use hikari_components::prelude::*; // rsx!, VNode, EventHandler
```

## 字面文本与 chip

`modelValue` 是逐字来自存储的原始模板，`update:modelValue` 携带完整的新值。每个「花括号里是裸标识符」的 `{{ word }}` 都会变成一个 chip，chip 显示规范的 `{{ name }}` 写法，同时保留它被解析时的那段精确源文。

```hikari tsx
import { ref, type CSSProperties } from "vue";
import { HkTemplateField, type HkTemplateTokenDef } from "@celestia-island/hikari";

const tokens: HkTemplateTokenDef[] = [
  { name: "email", label: "Email", description: "The address the message goes to" },
  { name: "md5_email", label: "Email hash", description: "Lower-case MD5 of the address" },
  { name: "base", label: "Base URL", description: "The site's public origin", group: "url" },
  { name: "lang", label: "Locale", description: "Two-letter language tag", group: "url" },
];
const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "26rem" };
const template = ref("Hi {{email}}, your key is {{ md5_email }}.");

export default () => (
  <div style={column}>
    <HkTemplateField
      modelValue={template.value}
      onUpdate:modelValue={(v: string) => {
        template.value = v;
      }}
      tokens={tokens}
      label="Greeting template"
      hint="Type {{ to pick a placeholder."
    />
  </div>
);
```

```hikari rust
let tokens = vec![
    TemplateTokenDef { name: "email".to_string(), label: Some("Email".to_string()), description: Some("The address the message goes to".to_string()), group: None },
    TemplateTokenDef { name: "md5_email".to_string(), label: Some("Email hash".to_string()), description: Some("Lower-case MD5 of the address".to_string()), group: None },
    TemplateTokenDef { name: "base".to_string(), label: Some("Base URL".to_string()), description: Some("The site's public origin".to_string()), group: Some("url".to_string()) },
    TemplateTokenDef { name: "lang".to_string(), label: Some("Locale".to_string()), description: Some("Two-letter language tag".to_string()), group: Some("url".to_string()) },
];
rsx! {
    div { style: "display:grid;gap:16px;max-width:26rem",
        TemplateField {
            model_value: "Hi {{email}}, your key is {{ md5_email }}.".to_string(),
            tokens: tokens,
            label: Some("Greeting template".to_string()),
            hint: Some("Type {{ to pick a placeholder.".to_string()),
            id: Some("greeting".to_string()),
        }
    }
}
```

chip 编辑器在桌面是 popover、在手机是底部面板；它可以把这个占位符换成另一个词表条目、查看它填的是什么，或把它删除，焦点会移进那个表单。Rust 镜像就地渲染编辑器的表单正文，开合状态归宿主。

## 分组词表

`groupLabel` 把 token 的 `group` key 映射为它那一组行上方显示的标题，词表面板与 chip 编辑器都适用。不传时 key 原样透传——分组是使用者自定的技术 key，库对它们的措辞没有意见。没有 group 的 token 不构成独立小节：它落在上一个标题的分带里。

```hikari tsx
import { type CSSProperties } from "vue";
import { HkTemplateField, type HkTemplateTokenDef } from "@celestia-island/hikari";

const tokens: HkTemplateTokenDef[] = [
  { name: "email", label: "Email", description: "The address the message goes to", group: "contact" },
  { name: "phone", label: "Phone", description: "E.164 number", group: "contact" },
  { name: "base", label: "Base URL", description: "The site's public origin", group: "url" },
  { name: "lang", label: "Locale", description: "Two-letter language tag", group: "url" },
];
const headings: Record<string, string> = { contact: "Contact details", url: "Web address" };
const column: CSSProperties = { maxWidth: "26rem" };

export default () => (
  <div style={column}>
    <HkTemplateField
      modelValue="{{ base }}/{{ lang }}"
      tokens={tokens}
      groupLabel={(group: string) => headings[group] ?? group}
      label="Public link"
    />
  </div>
);
```

```hikari rust
let headings = |group: &str| match group {
    "contact" => "Contact details".to_string(),
    "url" => "Web address".to_string(),
    other => other.to_string(),
};
rsx! {
    div { style: "max-width:26rem",
        TemplateField {
            model_value: "{{ base }}/{{ lang }}".to_string(),
            tokens: vec![
                TemplateTokenDef { name: "email".to_string(), label: Some("Email".to_string()), description: Some("The address the message goes to".to_string()), group: Some("contact".to_string()) },
                TemplateTokenDef { name: "phone".to_string(), label: Some("Phone".to_string()), description: Some("E.164 number".to_string()), group: Some("contact".to_string()) },
                TemplateTokenDef { name: "base".to_string(), label: Some("Base URL".to_string()), description: Some("The site's public origin".to_string()), group: Some("url".to_string()) },
                TemplateTokenDef { name: "lang".to_string(), label: Some("Locale".to_string()), description: Some("Two-letter language tag".to_string()), group: Some("url".to_string()) },
            ],
            group_label: Some(std::rc::Rc::new(headings)),
            label: Some("Public link".to_string()),
            id: Some("public-link".to_string()),
        }
    }
}
```

## 标题、提示、错误与状态

`label` 命名字段并指向可编辑区，所以点击标题即可聚焦；`hint` 是静音的辅助行，有错误时隐藏；`error` 给框体染上错误外观并显示自己的错误行（空字符串表示没有错误）。`disabled` 去掉 `contenteditable`，`submitOnEnter` 是没有建议行被激活时按下 Enter 的意图——与输入族同一契约。

```hikari tsx
import { type CSSProperties } from "vue";
import { HkTemplateField, type HkTemplateTokenDef } from "@celestia-island/hikari";

const tokens: HkTemplateTokenDef[] = [
  { name: "slug", label: "Slug", description: "URL-safe name" },
  { name: "id", label: "Id", description: "Numeric identifier" },
];
const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "26rem" };

export default () => (
  <div style={column}>
    <HkTemplateField modelValue="/posts/{{ slug }}" tokens={tokens} label="Path" hint="Literal text stays as typed." />
    <HkTemplateField modelValue="/posts/{{ slug " tokens={tokens} label="Path" error="A placeholder is not closed" />
    <HkTemplateField modelValue="/posts/{{ id }}" tokens={tokens} label="Path" disabled placeholder="/posts/{{ slug }}" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:26rem",
        TemplateField {
            model_value: "/posts/{{ slug }}".to_string(),
            tokens: vec![
                TemplateTokenDef { name: "slug".to_string(), label: Some("Slug".to_string()), description: Some("URL-safe name".to_string()), group: None },
                TemplateTokenDef { name: "id".to_string(), label: Some("Id".to_string()), description: Some("Numeric identifier".to_string()), group: None },
            ],
            label: Some("Path".to_string()),
            hint: Some("Literal text stays as typed.".to_string()),
            id: Some("path".to_string()),
        }
        TemplateField {
            model_value: "/posts/{{ slug ".to_string(),
            tokens: vec![
                TemplateTokenDef { name: "slug".to_string(), label: Some("Slug".to_string()), description: Some("URL-safe name".to_string()), group: None },
                TemplateTokenDef { name: "id".to_string(), label: Some("Id".to_string()), description: Some("Numeric identifier".to_string()), group: None },
            ],
            label: Some("Path".to_string()),
            error: Some("A placeholder is not closed".to_string()),
            id: Some("path-error".to_string()),
        }
        TemplateField {
            model_value: "/posts/{{ id }}".to_string(),
            tokens: vec![
                TemplateTokenDef { name: "slug".to_string(), label: Some("Slug".to_string()), description: Some("URL-safe name".to_string()), group: None },
                TemplateTokenDef { name: "id".to_string(), label: Some("Id".to_string()), description: Some("Numeric identifier".to_string()), group: None },
            ],
            label: Some("Path".to_string()),
            disabled: true,
            placeholder: "/posts/{{ slug }}".to_string(),
            id: Some("path-disabled".to_string()),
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
| `tokens` | `Array as PropType<readonly HkTemplateTokenDef[]>` | `() => []` | — |
| `label` | `String` | `undefined` | — |
| `hint` | `String` | `undefined` | — |
| `error` | `String` | `undefined` | — |
| `placeholder` | `String` | `""` | — |
| `disabled` | `Boolean` | `false` | — |
| `submitOnEnter` | `Function` | `undefined` | — |
| `groupLabel` | `Function as PropType<(group: string) => string>` | `undefined` | — |

**事件**

| 事件 | 载荷 |
| --- | --- |
| `update:modelValue` | `string` |

### Rust

**属性** — `TemplateField`

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `model_value` | `String` | `String::new()` | The raw `{{ token }}` value, verbatim from storage (Vue `modelValue`, default ""). |
| `tokens` | `Vec<TemplateTokenDef>` | `Vec::new()` | Vocabulary offered by the panel + chip editor (Vue `tokens`, the shared `HkTemplateTokenDef` of `templateGrammar.ts` — the same `TemplateTokenDef` the read-only `TemplateText` renders from). |
| `label` | `Option<String>` | `None` | Field caption; points the label at the editable (label clicks focus, screen readers announce the field by name). |
| `hint` | `Option<String>` | `None` | Muted helper line under the field (hidden while an error shows). |
| `error` | `Option<String>` | `None` | Error line + the box's error face (an EMPTY string is no error, exactly Vue's truthiness). |
| `placeholder` | `String` | `String::new()` | The `:empty` placeholder of the editable (Vue `placeholder`, default ""). |
| `disabled` | `bool` | `false` | — |
| `submit_on_enter` | `Option<EventHandler<()>>` | `None` | Submit intent on Enter (when no suggestion row is active) — the same contract as `Input`. |
| `group_label` | `Option<Rc<dyn Fn(&str) -> String>>` | `None` | Maps a token's `group` key to the heading label shown over its run (Vue: the `groupLabel` FUNCTION prop). |
| `id` | `Option<String>` | `None` | Element id of the editable (Vue generates one with `useId`); also seeds the panel-rows / row ids. |
| `panel_anchor` | `Option<PopoverAnchorRect>` | `None` | The trigger rect to anchor the vocabulary panel against (`feedback::popover::anchor_rect_from_element_id` measures one by id); `None` pins the popout to the nearest positioned ancestor. |
| `panel_offset` | `f64` | `6.0` | Gap between the field and the vocabulary panel (Vue: HkMenu's `offset` default 6). |
| `suggest_open` | `bool` | `false` | Vocabulary panel visibility (Vue: `suggestOpen`). |
| `suggest_query` | `String` | `String::new()` | The typed identifier inside the live `{{ query` trigger (Vue: `suggestQuery`) — the panel's filter input. |
| `suggest_active` | `i32` | `0` | The panel's keyboard cursor: an index into the FILTERED rows (Vue: `suggestActive`). |
| `trigger` | `Option<TemplateFieldTrigger>` | `None` | The live trigger's serialized span (Vue: `triggerRange`) — what a pick replaces. |
| `editor_open` | `bool` | `false` | Chip editor visibility (Vue: `editorOpen`). |
| `editor_chip` | `Option<usize>` | `None` | The chip the editor edits, by token-segment index (Vue holds the DOM element). |
| `editor_token` | `String` | `String::new()` | The token name the editor shows (Vue: `editorToken`). |
| `editor_query` | `String` | `String::new()` | The editor's search query (Vue: `editorQuery`). |
| `onupdate_model_value` | `Option<EventHandler<String>>` | `None` | Vue: `update:modelValue` — the full next value. |
| `oncaret` | `Option<EventHandler<usize>>` | `None` | The caret writer: every pick / apply / remove emits the serialized offset editing resumes at (Vue parks the caret itself; see the header's engine delta). |
| `on_input` | `Option<EventHandler<InputEvent>>` | `None` | The editable's RAW input event, forwarded untouched — the host normalizes through the pure algebra and writes `model_value` back (see the header's engine delta). |
| `on_suggest_open_change` | `Option<EventHandler<bool>>` | `None` | Fires with the desired panel state (Vue: HkMenu's `update:open`). |
| `on_suggest_active` | `Option<EventHandler<i32>>` | `None` | The keyboard cursor's writer (Vue: the local `suggestActive` writes). |
| `on_editor_open_change` | `Option<EventHandler<bool>>` | `None` | Fires with the desired editor state (Vue: HPopover's `update:modelValue`). |
| `on_editor_chip` | `Option<EventHandler<Option<usize>>>` | `None` | The edited chip's writer (Vue: the local `editorChip` ref writes; `None` on close). |
| `on_editor_token` | `Option<EventHandler<String>>` | `None` | The edited token name's writer (Vue: the local `editorToken` writes). |
| `on_editor_query` | `Option<EventHandler<String>>` | `None` | The editor search's writer (Vue: the local `editorQuery` writes). |

<!-- api:end -->

## 无障碍

- 可编辑区是 `role="textbox"` 且 `aria-multiline="false"`；标题的 `for` / `id` 指向它，所以字段按名字播报，点击标题即可聚焦。
- 词表面板打开时，可编辑区发布 `aria-haspopup="menu"`、`aria-expanded` 与 `aria-owns`（移出文档流的弹层行成为虚拟子孙），当前行通过 `aria-activedescendant` 暴露——方向键被播报，而 DOM 焦点不会离开字段。
- chip 是 `contenteditable="false"`，存下的值从每个 chip 的 `data-raw` 序列化，所以语音输入与输入法组合都会在 chip 周围编辑，而不是把它拆开。
- `error` 渲染为框体下方的独立一行，框体染上错误外观；`hint` 在有错误时让位。

## 相关组件

- [HkTemplateText](./template-text.md)——同一套模板语法的只读渲染。
- [HkTagInput](./tag-input.md)——带可搜索目录的有序标签字段。
- [HkMoneyInput](./money-input.md)——以规范十进制文本为模型的金额字段。
- [HkTokenInput](./token-input.md)——带单位选择器的 token 预算。
