---
title: AutoComplete 自动补全
icon: whole-word
component:
  layer: layer1
  group: text-inputs
  order: 170
  rust: AutoComplete
---

# AutoComplete 自动补全

`AutoComplete` 是迁移期的旧组件：一个文本字段外加一个建议下拉，字段聚焦时展开。它按前缀过滤自己的选项——由宿主把值喂回来——并通过同一个回调报告每一次选中。这类旧组件是为已有页面保留的迁移表面；新代码请优先用 [Input](./input.md) 加一份由宿主自己渲染的建议列表——crate 现在提供的字段基础件把弹出面板交还给宿主，而不是内建一个固定下拉。

- 页面已经在用这个形状、正在迁移时用它：一个受控值、一份纯字符串列表、一个「用户选了什么」的回调。
- 它的选中语义有意做得简单：回调在敲键时也会触发，和真正选中时一样，所以宿主可以把它当作「值变了」，需要时自己在外面过滤。
- 选项是按小写后的整个值做前缀匹配的，所以空字段会列出全部选项。

## 导入

```rust
use hikari_components::*;          // AutoComplete
use hikari_components::prelude::*; // rsx!, VNode, EventHandler
```

Rust 形式是一个普通函数 `AutoComplete(AutoCompleteProps { … })`。在 `rsx!` 里每个 prop 都可以省略——省略的 prop 取默认值。下面的示例省略了本页刚展示过的导入。

## 值与选项、占位文字

`value` 是字段里的文本，`options` 是建议池；两者都是必填 prop，并且字段是受控的——宿主存下 `on_select` 报告的内容再传回来。可见的建议就是当前值作为前缀（忽略大小写）的那些选项，值为空时则列出全部选项。下拉只在字段打开且存在建议时才有。

快照打不开下拉：字段初始是关闭的，只有聚焦、敲键或选中才会打开。因此示例展示的是静止状态。

```hikari rust
rsx! {
    div { style: "display:flex;flex-direction:column;gap:24px;max-width:28rem",
        AutoComplete {
            value: "".to_string(),
            options: vec!["Ruby".to_string(), "Rust".to_string(), "Python".to_string(), "Go".to_string()],
            placeholder: "Pick a language".to_string(),
        }
        AutoComplete {
            value: "Ru".to_string(),
            options: vec!["Ruby".to_string(), "Rust".to_string(), "Python".to_string(), "Go".to_string()],
            placeholder: "Pick a language".to_string(),
        }
        AutoComplete {
            value: "".to_string(),
            options: vec!["Ruby".to_string(), "Rust".to_string()],
            placeholder: "Disabled".to_string(),
            disabled: true,
        }
    }
}
```

## 清除

字段有文本且启用时，`allow_clear` 会在字段尾部渲染一个小清除按钮；按下它通过同一个回调报告空字符串并收起下拉。它默认关闭。

```hikari rust
rsx! {
    div { style: "display:flex;flex-direction:column;gap:24px;max-width:28rem",
        AutoComplete {
            value: "Rust".to_string(),
            options: vec!["Ruby".to_string(), "Rust".to_string(), "Python".to_string()],
            placeholder: "With a clear button".to_string(),
            allow_clear: true,
        }
        AutoComplete {
            value: "".to_string(),
            options: vec!["Ruby".to_string(), "Rust".to_string(), "Python".to_string()],
            placeholder: "No clear button".to_string(),
        }
    }
}
```

## 报告取值

`on_select` 是唯一的通道：每次敲键它以字段的整个值触发；点击某个选项、在高亮选项上按回车、或按下清除按钮（以空字符串）时以该内容触发。`class` 追加在下拉自己的类名之后，`style` 写在外层上、排在他的定位规则之前。

```hikari rust
rsx! {
    div { style: "max-width:28rem",
        AutoComplete {
            value: "Ru".to_string(),
            options: vec!["Ruby".to_string(), "Rust".to_string(), "Ruff".to_string()],
            placeholder: "Language".to_string(),
            allow_clear: true,
            on_select: EventHandler::new(|_value: String| {}),
            class: "host-dropdown".to_string(),
            style: "max-width:20rem;".to_string(),
        }
    }
}
```

<!-- api:start -->
## API

### Rust

**属性** — `AutoComplete`

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `value` | `String` | `""` | — |
| `options` | `Vec<String>` | `[]` | — |
| `on_select` | `EventHandler<String>` | <code>EventHandler::new(&#124;_: String&#124; {})</code> | — |
| `placeholder` | `String` | `""` | — |
| `disabled` | `bool` | `false` | — |
| `allow_clear` | `bool` | `false` | — |
| `class` | `String` | `""` | — |
| `style` | `String` | `""` | — |

<!-- api:end -->

## 注意事项

- 字段是受控的：它从不保存自己显示的值，宿主必须把每次报告都经 `value` 喂回来。在喂回来之前，输入框保留用户自己敲进去的内容——快照里显示的始终是种下的 `value`。
- `on_select` 的含义是「这个字段现在应当持有的值」，不是「用户完成了选择」——敲键也会报告。需要区分「真的选了」的宿主可以拿报告值与选项列表对比，或者观察下拉收起。
- 键盘行为：下与上在可见建议里循环移动高亮，回车选中高亮的那个，Escape 收起下拉。除回车外它们都不改值。
- 下拉列出的就是当前值过滤后的同一批选项；失焦、Escape 和任何一次选中都会把它收起。
- 选项只在组件渲染时按当时的值过滤一次，所以下拉跟随的是宿主喂回来的 `value`，而不是输入框里原始的文本。
- `style` 是拼接到外层自己的 `position: relative` 规则后面的，所以在那里也设置同一属性会重复而不是替换。

## 无障碍

- 字段是普通的 `<input type="text">`，只有 `placeholder`：请给它一个可见或程序化的标签，占位文字不是无障碍名称。
- 下拉没有作为 combobox 接到字段上：没有 `role="listbox"`、没有 `aria-expanded`、没有 `aria-activedescendant`，所以键盘高亮对屏幕阅读器不可见。请把键盘选择当作指针用户的便利。
- 清除按钮自己没有无障碍名称；当它是清空字段的唯一通道时，宿主应当另给一条路。
- 选项是纯文本：写短、写清楚，因为没有别的东西描述它们。

## 相关组件

- [Input](./input.md)——现行的文本字段，带标签、提示、错误行与前后缀插槽。
- [Search](./search.md)——带建议下拉与 portal 定位面板的搜索字段。
- [SearchInput](./search-input.md)——裸搜索字段。
