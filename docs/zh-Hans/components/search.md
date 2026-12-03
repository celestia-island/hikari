---
title: Search 搜索
icon: text-search
component:
  layer: layer1
  group: text-inputs
  order: 180
  rust: Search
---

# Search 搜索

`Search` 是迁移期的旧组件：一个带边框的搜索字段，前置放大镜、尾部一个动作，外加一份你交给它的建议下拉。它自己持有文本、按子串过滤建议，并用 portal 打开下拉，所以面板不会被字段所在的容器裁掉。这类旧组件是为已有页面保留的迁移表面；新代码请优先用 [SearchInput](./search-input.md)——那个裸搜索字段把建议面板交给宿主。

- 页面已经在用这个形状、正在迁移时用它：搜索框自己过滤建议列表，聚焦时打开 portal 面板。
- 字段是非受控的——它自己保存输入的内容——并且每次敲键都会报告给 `on_search`，所以宿主也可以在外面另行过滤。
- 只要一个普通搜索框时，[SearchInput](./search-input.md) 提供同样的前置图标与清除入口，但没有下拉。

## 导入

```rust
use hikari_components::*;          // Search
use hikari_components::prelude::*; // rsx!, VNode, EventHandler
```

Rust 形式是一个普通函数 `Search(SearchProps { … })`。在 `rsx!` 里除三个必填 prop——`value`、`placeholder` 与 `suggestions`——之外每个都可以省略。下面的示例省略了本页刚展示过的导入。

## 值、占位文字与建议

`value` 给字段一个初始值，`placeholder` 在空值时充当说明，`suggestions` 是查询池。建议按当前字段内容做忽略大小写的子串过滤；字段为空时下拉保持关闭（池子也完全不展示）。快照打不开下拉——它靠聚焦打开——所以示例展示的是静止的字段。

```hikari rust
let entries = use_signal(Vec::new);
provide_context(crate::portal::PortalContext {
    entries: entries.inner().clone(),
    add_entry: Callback::new(|_entry: crate::portal::PortalEntry| {}),
    remove_entry: Callback::new(|_id: String| {}),
    clear_all: Callback::new(|_unit: ()| {}),
});
rsx! {
    div { style: "display:flex;flex-direction:column;gap:24px;max-width:28rem",
        Search {
            value: "".to_string(),
            placeholder: "Search documents".to_string(),
            suggestions: vec!["Rust".to_string(), "Ruby".to_string(), "Python".to_string()],
        }
        Search {
            value: "ru".to_string(),
            placeholder: "Search documents".to_string(),
            suggestions: vec!["Rust".to_string(), "Ruby".to_string(), "Python".to_string()],
        }
        Search {
            value: "".to_string(),
            placeholder: "Disabled".to_string(),
            suggestions: vec!["Rust".to_string(), "Ruby".to_string()],
            disabled: true,
        }
    }
}
```

## 尾部动作：清除、提交、加载

尾部位置永远只有一个控件。字段有文本且启用时它是清除按钮（`allow_clear`，默认开启）；字段为空时它是提交箭头，把值报告给 `on_search`；`loading` 置位时它是转圈图标、两个动作都让位；而关掉 `allow_clear` 后，有文本的字段也仍然是提交箭头。

```hikari rust
let entries = use_signal(Vec::new);
provide_context(crate::portal::PortalContext {
    entries: entries.inner().clone(),
    add_entry: Callback::new(|_entry: crate::portal::PortalEntry| {}),
    remove_entry: Callback::new(|_id: String| {}),
    clear_all: Callback::new(|_unit: ()| {}),
});
rsx! {
    div { style: "display:flex;flex-direction:column;gap:24px;max-width:28rem",
        Search {
            value: "rust".to_string(),
            placeholder: "Search documents".to_string(),
            suggestions: vec!["Rust".to_string()],
        }
        Search {
            value: "python".to_string(),
            placeholder: "Tap the arrow to submit".to_string(),
            suggestions: vec!["Rust".to_string()],
            allow_clear: false,
        }
        Search {
            value: "rust".to_string(),
            placeholder: "Loading".to_string(),
            suggestions: vec!["Rust".to_string()],
            loading: true,
        }
    }
}
```

## 报告查询与选中

`on_search` 在每次敲键、按提交箭头时以字段的整个值触发，点击下拉里的某条建议时以该建议触发；`on_suggestion_click` 就在它之前以同一条建议触发，`on_clear` 在清除按钮清空字段时触发。`glow` 开关字段的高亮（默认开启），`class` / `style` 落在外层。

本页的示例都在树之前先搭好下拉所需的 portal 表面：`Search` 会从祖先读取 portal 上下文，没有就会 panic。真实宿主应当把 portal provider 套在整页外面；下面这段只是快照里的最小替身。

```hikari rust
let entries = use_signal(Vec::new);
provide_context(crate::portal::PortalContext {
    entries: entries.inner().clone(),
    add_entry: Callback::new(|_entry: crate::portal::PortalEntry| {}),
    remove_entry: Callback::new(|_id: String| {}),
    clear_all: Callback::new(|_unit: ()| {}),
});
rsx! {
    div { style: "max-width:28rem",
        Search {
            value: "ru".to_string(),
            placeholder: "Search documents".to_string(),
            suggestions: vec!["Rust".to_string(), "Ruby".to_string(), "Python".to_string()],
            on_search: EventHandler::new(|_query: String| {}),
            on_clear: Some(EventHandler::new(|_unit: ()| {})),
            on_suggestion_click: Some(EventHandler::new(|_suggestion: String| {})),
            allow_clear: true,
            glow: false,
            class: "host-search".to_string(),
            style: "max-width:20rem".to_string(),
        }
    }
}
```

<!-- api:start -->
## API

### Rust

**属性** — `Search`

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `value` | `String` | `""` | — |
| `placeholder` | `String` | `""` | — |
| `disabled` | `bool` | `false` | — |
| `loading` | `bool` | `false` | — |
| `allow_clear` | `bool` | `true` | — |
| `suggestions` | `Vec<String>` | `[]` | — |
| `on_search` | `EventHandler<String>` | <code>EventHandler::new(&#124;_&#124; {})</code> | — |
| `on_clear` | `Option<EventHandler<()>>` | `None` | — |
| `on_suggestion_click` | `Option<EventHandler<String>>` | `None` | — |
| `class` | `String` | `""` | — |
| `style` | `String` | `""` | — |
| `glow` | `bool` | `true` | — |

<!-- api:end -->

## 注意事项

- 字段是非受控的：它从 `value` 取初始值，之后自己保存文本。宿主改 `value` 不会把光标带回去——用 `on_search` 读字段，把 `value` 当作初始值。
- 下拉是一个定位在字段下方的 portal 条目，因此不受字段自身的溢出裁剪；`Search` 要求树上方有 portal 上下文，没有会 panic。Escape（字段有焦点时）、选中一条建议、以及清除按钮都会把它收起。
- 选中建议先把字段设成那条建议，然后依次报告给 `on_suggestion_click`（若提供）与 `on_search`。
- 建议只在字段有文本时提供，所以空字段什么也不会打开——空状态的动作是提交箭头。
- `glow` 开关字段外壳携带的高亮预设；该预设的模糊、强度与颜色由这个组件固定，不由 prop 决定。

## 无障碍

- 字段是 `<input type="search">`：它带着平台自己的搜索语义，而 `placeholder` 是唯一的标签，所以请在页面上给它一个可见标签或自己的 `aria-label`。
- 尾部的清除与提交控件是没有 `aria-label` 的图标按钮；屏幕阅读器用户无法把二者与它们的图标区分开。当这个动作重要时，请在可见的界面里也提供一份。
- 键盘：字段有焦点时 Escape 收建议下拉；回车是浏览器自己的行为——组件不拦截它。
- 下拉没有 listbox 角色，所以实际上建议只能点选；重要的事情请给一条等价的可见路径。

## 相关组件

- [SearchInput](./search-input.md)——裸搜索字段：前置图标、清除入口、没有下拉。
- [AutoComplete](./auto-complete.md)——建议下拉内联而非走 portal 的建议输入。
- [Input](./input.md)——通用文本字段，带标签、提示与错误行。
