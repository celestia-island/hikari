---
title: MenuPanel 菜单面板
icon: panel-right-open
component:
  layer: layer2
  group: menus-tabs
  order: 50
  vue: HkMenuPanel
  rust: MenuPanel
---

# MenuPanel 菜单面板

`HkMenuPanel` 是可拆卸的菜单容器：一个 `div`，把它里面的行按列排布，并管好菜单列表总也做不对的那一条布局约束。管理抽屉会叠三层内边距（抽屉正文、侧栏面板、导航行），所以过去手搭的页脚菜单得靠逐应用的 CSS 才能让自己的左边缘与上方导航项对齐。面板把这件接管过来：它用与导航行相同的内联缩进做内边距，它的行又带导航行自己的内边距，所以菜单行不论面板放在哪里，都会落在导航文字的边缘上。

- Vue 形态是纯外壳：不依赖抽屉或浮层，没有状态，没有 emit。把它放进抽屉页脚、弹层正文、下拉，或任何其他宿主，当作行组成的纵向列表。
- 行是别的组件：[MenuActionItem](./menu-action-item.md) 表示一个动作，[MenuIdentityItem](./menu-identity-item.md) 表示人物或工作区头部，[MenuSection](./menu-section.md) 表示带标题的一组行。
- 需要从触发器打开并级联的菜单，请用 [HkMenu](./menu.md)——它自己画行，不使用这个面板。Rust crate 里较早的行内菜单是 [Menu 菜单（旧件）](./menu-legacy.md)。

## 导入

```tsx
import { HkMenuPanel } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // MenuPanel
use hikari_components::prelude::*; // MenuPanelProps, rsx!, VNode
```

Rust 形态是普通函数 `MenuPanel(MenuPanelProps { … })`。在 `rsx!` 里每个 prop 都可以省略：`label` 默认 `None`（完全不写 `aria-label` 属性，与 Vue 的 `undefined` 一致），`children` 默认为空 vnode。两种形态装载同一份样式表，所以类名是字面量且完全一致：两侧都是 `.hk-menu-list`。

## 外壳，以及样式表掌管的东西

两种形态都只渲染同样的三样，别的一概没有：一个带 `hk-menu-list` 类、`role="menu"` 和 `aria-label` 的 `div`——`aria-label` 只在 `label` 非空值时才写——包住宿主传入的任何行。

可见的一切都来自样式表：

- 面板是一个带 4px 间隙的 flex 列，所以行之间自然排紧，宿主不必再加间距；
- 它的内联内边距是 `--hk-menu-panel-inset`（默认 12px，纵向 8px），这正是导航侧栏正文自己的缩进——改这个令牌就能让面板重新对齐到另一个容器；
- 面板以自己 4px 的行节奏重新公布 `--hk-menu-section-gap`，所以移进面板的 [MenuSection](./menu-section.md) 会与周围的行匹配，而不是使用分区语法较小的默认值。

空的 `label` 是**保留**的，不会被丢弃：Vue 对 `""` 会写 `aria-label=""`，Rust 形态对 `Some("")` 同样如此——只有 `None` 才省略该属性。

```hikari tsx
import { HkMenuActionItem, HkMenuIdentityItem, HkMenuPanel, HkMenuSection } from "@celestia-island/hikari";
import { HelpCircle, LogOut, Settings, Shield } from "lucide-vue-next";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "272px", background: "#ffffff" };

export default () => (
  <div style={frame}>
    <HkMenuPanel label="Account menu">
      <HkMenuIdentityItem name="Ada Lovelace" subtitle="ada@example.com" />
      <HkMenuSection label="Workspace">
        <HkMenuActionItem label="Settings" icon={<Settings size={14} />} />
        <HkMenuActionItem label="Permissions" icon={<Shield size={14} />} />
      </HkMenuSection>
      <HkMenuSection label="Support">
        <HkMenuActionItem label="Help" icon={<HelpCircle size={14} />} />
        <HkMenuActionItem label="Log out" icon={<LogOut size={14} />} danger />
      </HkMenuSection>
    </HkMenuPanel>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:272px;background:#ffffff",
        MenuPanel {
            label: Some("Account menu".to_string()),
            MenuIdentityItem {
                name: "Ada Lovelace".to_string(),
                subtitle: "ada@example.com".to_string(),
            }
            MenuSection {
                label: "Workspace".to_string(),
                children: rsx! {
                    button { class: "hk-menu-action-item", role: "menuitem",
                        span { class: "hk-menu-action-item__label", "Settings" }
                    }
                    button { class: "hk-menu-action-item", role: "menuitem",
                        span { class: "hk-menu-action-item__label", "Permissions" }
                    }
                },
            }
            MenuSection {
                label: "Support".to_string(),
                children: rsx! {
                    button { class: "hk-menu-action-item", role: "menuitem",
                        span { class: "hk-menu-action-item__label", "Help" }
                    }
                    button { class: "hk-menu-action-item hk-menu-action-item--danger", role: "menuitem",
                        span { class: "hk-menu-action-item__label", "Log out" }
                    }
                },
            }
        }
    }
}
```

## 行：谁提供镜像，谁不提供

面板自身的表面在两侧完全一致；行则不是。

- `MenuIdentityItem` 与 `MenuSection` 在这个 crate 里有 Rust 镜像，共用这些样式表，所以上面的 Rust 例子直接使用它们，两个预览画出同一个头部行和同样的带标题条带。
- `MenuActionItem` **没有** Rust 镜像。在 Rust 面板里，动作行就是宿主自己的标记：一个带动作行类的 `button`，上面的围栏正是这么写的。这不是面板能填上的缺口——面板只负责排布行，从不去画它们。
- Vue 的行会发出自己的 `click` 并处理自己的 `disabled`；Rust 的行是宿主放进去的那个元素，所以那里的禁用动作行，意味着宿主自己的按钮上有 `disabled` 属性（或者省略处理器）。

```hikari tsx
import { HkMenuActionItem, HkMenuPanel } from "@celestia-island/hikari";
import { Archive, Copy, Star, Trash2 } from "lucide-vue-next";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "240px", background: "#ffffff" };

export default () => (
  <div style={frame}>
    <HkMenuPanel label="Row actions">
      <HkMenuActionItem label="Star" icon={<Star size={14} />} />
      <HkMenuActionItem label="Duplicate" icon={<Copy size={14} />} />
      <HkMenuActionItem label="Archive" icon={<Archive size={14} />} active />
      <HkMenuActionItem label="Delete" icon={<Trash2 size={14} />} danger />
      <HkMenuActionItem label="Restore" icon={<Archive size={14} />} disabled />
    </HkMenuPanel>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:240px;background:#ffffff",
        MenuPanel {
            label: Some("Row actions".to_string()),
            button { class: "hk-menu-action-item", role: "menuitem",
                span { class: "hk-menu-action-item__label", "Star" }
            }
            button { class: "hk-menu-action-item", role: "menuitem",
                span { class: "hk-menu-action-item__label", "Duplicate" }
            }
            button { class: "hk-menu-action-item", role: "menuitem", "data-active": "true",
                span { class: "hk-menu-action-item__label", "Archive" }
            }
            button { class: "hk-menu-action-item hk-menu-action-item--danger", role: "menuitem", "data-danger": "true",
                span { class: "hk-menu-action-item__label", "Delete" }
            }
            button { class: "hk-menu-action-item", role: "menuitem", disabled: true,
                span { class: "hk-menu-action-item__label", "Restore" }
            }
        }
    }
}
```

`active` / `danger` / `disabled` 三种面貌来自共用菜单项语法的 `[data-active]` / `[data-danger]` / 原生 `disabled` 属性——在 Rust 里这些得由宿主打上，所以围栏才手写它们。

<!-- api:start -->
## API

### Vue

**属性**

| 名称 | 类型 | 默认值 | 必填 |
| --- | --- | --- | --- |
| `label` | `String` | `undefined` | — |

### Rust

**属性** — `MenuPanel`

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `label` | `Option<String>` | `None` | Accessible label for the menu list (Vue: `label`, default undefined). |
| `children` | `Element` | `(empty)` | The menu rows (Vue: the default slot — `HkMenuActionItem`, `HkMenuIdentityItem`, `HkMenuSection`…, in host order). |

<!-- api:end -->

## 无障碍

- 面板就是菜单表面：`role="menu"`，给了 `label` 时就以它命名。无名的面板就是无名的菜单——请传一个标签（"Account menu"、"Row actions"），好让屏幕阅读器把同一页上的几个列表区分开。
- 这个角色带着一套外壳并不实现的键盘契约：没有方向键导航、没有 `tabindex` 管理、没有 `aria-activedescendant`。存在的键盘行为全由宿主的行提供，所以动作行应当是真正的 `button` 而不是 `div`。
- 空 `label` 仍会写 `aria-label=""`，也就是用空字符串给菜单命名，而不是让它无名——没什么可说的时候，请省略这个 prop，而不是传 `""`。
- Rust 一侧外壳渲染的正是同样的属性，所以上面三点同样适用；那里的行是宿主标记，自带各自的角色。

## 相关组件

- [MenuActionItem](./menu-action-item.md)——面板通常用来填充的动作行。
- [MenuIdentityItem](./menu-identity-item.md)——身份头部行，在 Rust 中有镜像。
- [MenuSection](./menu-section.md)——带标题的一组行，它会拾取面板的 `--hk-menu-section-gap`。
- [HkMenu](./menu.md)——级联的、由触发器驱动的菜单；不是建立在这个面板上的。
