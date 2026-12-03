---
title: TagDotRow 标签圆点行
icon: rainbow
component:
  layer: layer1
  group: data-display
  order: 80
  vue: HkTagDotRow
  rust: TagDotRow
---

# TagDotRow 标签圆点行

`HkTagDotRow` 是一排可切换的彩色圆点：一个圆点对应一个标签，说明文字在圆点下方，按下即切换——把 Finder 的标签选择器做成控件。标签是不带领域含义的 `{ key, color, label }` 三元组：词表及其翻译归宿主，这一行只管几何与状态。它说统一的菜单项规范，因此在 `HkMenu` 的页眉 / 页脚插槽、`HkMenuPanel` 或 popover 里仍保持菜单节奏，放进移动端面板时随该面板的令牌一起长大。

- 一次按下只发出带标签 key 的 `toggle`——它永远不会关闭外层菜单，所以一次打开就能切换多个标签。切换意味着什么由宿主决定。
- 已应用的标签带 `data-active`、`aria-pressed="true"` 和自己颜色的一圈柔光；未应用的会退到 40% 不透明度，而不是消失。
- 标签列表很长、需要搜索、或需要就地新建时，这一排圆点不是正确的控件——请用带搜索框的标签选择器。单个标签的只读展示是 [Tag](./tag.md)。

## 导入

```tsx
import { HkTagDotRow, type HkTagDot } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // TagDotRow, HkTagDot, EventHandler
use hikari_components::prelude::*; // rsx!, VNode
```

## 标签与状态

`tags` 的每一项携带一个稳定的 `key`（`toggle` 回传的值）、一个 `color`（任意 CSS 颜色——十六进制、`rgb()`、`var()` 引用；它会原样写入圆点的 `--hk-tag-color`）、可选的 `label`，以及 `active` / `disabled` 两个标志。没有说明文字的圆点只渲染圆盘；禁用的圆点通过原生 `disabled` 属性变暗，永远不会被切换。

```hikari tsx
import { HkTagDotRow, type HkTagDot } from "@celestia-island/hikari";

const tags: HkTagDot[] = [
  { key: "red", color: "#ef4444", label: "Red", active: true },
  { key: "amber", color: "#f59e0b", label: "Amber" },
  { key: "green", color: "#22c55e", label: "Green" },
  { key: "blue", color: "#3b82f6", label: "Blue", disabled: true },
  { key: "violet", color: "var(--hk-color-primary, #8b5cf6)" },
];

export default () => <HkTagDotRow tags={tags} label="Tags" />;
```

```hikari rust
rsx! {
    TagDotRow {
        label: Some("Tags".to_string()),
        tags: vec![
            HkTagDot { key: "red".to_string(), color: "#ef4444".to_string(), label: Some("Red".to_string()), active: true, ..Default::default() },
            HkTagDot { key: "amber".to_string(), color: "#f59e0b".to_string(), label: Some("Amber".to_string()), ..Default::default() },
            HkTagDot { key: "green".to_string(), color: "#22c55e".to_string(), label: Some("Green".to_string()), ..Default::default() },
            HkTagDot { key: "blue".to_string(), color: "#3b82f6".to_string(), label: Some("Blue".to_string()), disabled: true, ..Default::default() },
            HkTagDot::new("violet", "var(--hk-color-primary, #8b5cf6)"),
        ],
    }
}
```

下面的 Vue 那一排是活的：按下圆点会在本地状态里翻转它的 `active` 标志，所以「已应用」的光环和「未应用」的暗圆点会跟着你的按键变化。上面的 Rust 围栏是同一排的静止画面——快照展示一个已应用、两个可用、一个禁用的标签，在宿主带着新的 `active` 重新渲染之前不会有任何变化。

## 切换

`toggle` 带着标签的 `key` 触发——每个可用圆点每按一次发一次。这一行自己不保存任何状态：它按你传回的 `tags` 重新渲染，所以丢弃该事件的宿主会得到一排永远不变的圆点。Vue 示例在本地数组里翻转被按下的 key；Rust 镜像接收一个处理器并渲染同一排静止画面，因为门禁在没有浏览器的情况下运行。

```hikari tsx
import { ref } from "vue";
import { HkTagDotRow, type HkTagDot } from "@celestia-island/hikari";

const palette: HkTagDot[] = [
  { key: "urgent", color: "#ef4444", label: "Urgent" },
  { key: "review", color: "#f59e0b", label: "Review" },
  { key: "shipped", color: "#22c55e", label: "Shipped" },
];
const applied = ref<string[]>([]);

const onToggle = (key: string) => {
  applied.value = applied.value.includes(key)
    ? applied.value.filter((entry) => entry !== key)
    : [...applied.value, key];
};

export default () => (
  <HkTagDotRow
    label="Tags"
    tags={palette.map((tag) => ({ ...tag, active: applied.value.includes(tag.key) }))}
    onToggle={onToggle}
  />
);
```

```hikari rust
rsx! {
    TagDotRow {
        label: Some("Tags".to_string()),
        tags: vec![
            HkTagDot { key: "urgent".to_string(), color: "#ef4444".to_string(), label: Some("Urgent".to_string()), active: true, ..Default::default() },
            HkTagDot { key: "review".to_string(), color: "#f59e0b".to_string(), label: Some("Review".to_string()), ..Default::default() },
            HkTagDot { key: "shipped".to_string(), color: "#22c55e".to_string(), label: Some("Shipped".to_string()), ..Default::default() },
        ],
        on_toggle: Some(EventHandler::new(|_key: String| {})),
    }
}
```

<!-- api:start -->
## API

### Vue

**属性**

| 名称 | 类型 | 默认值 | 必填 |
| --- | --- | --- | --- |
| `tags` | `Array as PropType<HkTagDot[]>` | — | ✓ |
| `label` | `String` | `undefined` | — |

**事件**

| 事件 | 载荷 |
| --- | --- |
| `toggle` | — |

### Rust

**属性** — `TagDotRow`

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `tags` | `Vec<HkTagDot>` | `[]` | The tags in render order (Vue: `tags`, required there; the Rust default is the empty strip, which renders the group shell only). |
| `label` | `Option<String>` | `None` | Accessible name for the whole group (Vue: `label`; absent → no `aria-label` attribute, exactly like Vue's undefined). |
| `on_toggle` | `Option<EventHandler<String>>` | `None` | A dot was pressed; carries the tag `key` (Vue: the `toggle` emit). |

<!-- api:end -->

## 无障碍

- 根元素是带 `role="group"` 的 `div`；`label` 会成为它的 `aria-label`。不传时这个组自己没有名字——单个按钮仍然各有名字。
- 每个圆点都是真正的 `<button type="button">`，其无障碍名称是 `label`；标签没有说明文字时退回它的 `key`。颜色从来不是唯一通道：已应用的圆点同时带 `aria-pressed="true"`。
- `aria-pressed` 始终存在（从不省略），所以屏幕阅读器既会播报「按下」也会播报「未按下」；这与样式表用来画光环的「只在存在时出现」的 `data-active` 标记不同。
- 禁用的标签带原生 `disabled` 属性，因此会被 Tab 顺序跳过，并被播报为不可用，而不是默默吞掉这次按下。
- 原生 `title` 是有意为之的双侧分歧：Vue 一侧刻意不挂（说明文字的 span 已经展示了标签，`aria-label` 也覆盖了纯圆点的情况），而 Rust 镜像在标签有说明文字时会输出 `title={label}`——指针提示只存在于那一侧。

## 相关组件

- [Tag](./tag.md) —— 内容上的单个只读标签。
- [HkIconChip](./icon-chip.md) —— 当标记是图标而不是颜色时的装饰性行首图形。
- [HkStatusPill](./status-pill.md) —— 不是控件的紧凑状态读数。
