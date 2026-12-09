---
title: 菜单动作项
icon: square-mouse-pointer
component:
  layer: layer2
  group: menus-tabs
  order: 60
  vue: HkMenuActionItem
---

# MenuActionItem 菜单动作项

`HkMenuActionItem` 是菜单里一个可选中的行：一个 `<button type="button" role="menuitem">`，装着可选的前置图标格、一个标签和一个可选的尾随后缀。它渲染成一个裸按钮，自己不带列表包装，所以它能用在任何菜单宿主里——浮层、抽屉页脚、手搭的菜单列表——而你放在它上面的每个属性（`class`、`ref`、`aria-*`）都会透传到 button 元素上。

- 它的尺寸不归自己：本行是本库统一菜单项语法的一位采用者（行高、图标格、悬停底色、活动面貌、危险色调、禁用变暗、内缩的焦点环），所以由这些行搭成的菜单会与选择框的选项以及周围其他行族对齐。
- 一小行说明文字下的一组行是 [MenuSection](./menu-section.md)；用户菜单上方那张头像／姓名行是 [MenuIdentityItem](./menu-identity-item.md)。三者共用一套内边距，所以菜单读起来是一份列表。
- 可能是 `<a>` 或手风琴分组的导航行是 [NavItem](./nav-item.md)，整条导航带是 [NavSidebar](./nav-sidebar.md)。本行永远是按钮，它自己从不链接到任何地方，也不搭建菜单——它汇报按下，其余都留给宿主。

## 导入

```tsx
import { HkMenuActionItem } from "@celestia-island/hikari";
```

组件以 `HkMenuActionItem` 导出，另有短别名 `HMenuActionItem`。这一行没有 Rust 镜像：crate 里的菜单代码是 `Menu`、`MenuPanel` 与 `MenuItem`，没有一个是这个组件，所以本页仅限 Vue。

`role="menuitem"` 无条件加在每一行上，但组件并不在它周围搭建菜单：没有 `role="menu"` 容器、没有游走 `tabindex`、没有方向键处理。那些属于宿主——菜单的键盘与屏幕阅读器契约来自容器，而不是来自某一行。

## 图标、标签与后缀插槽

`icon` 是一个前置**节点**，不是注册表里的名字：传一个字形元素（例如 `iconByName("Camera")`，或你自己导入的 lucide 组件），行会把它包进语法固定的 16px 图标格里。因此任何尺寸的字形都会居中到同一列，而行的各种状态会用本行自己的墨色给它上色——危险行上是红色。这个 prop 故意声明得宽松（`Object`），这样基于与 hikari 自带的那份不同的 Vue 副本构建的宿主，永远不会撞上 VNode 类型同一性错误。

`label` 必填，就是这一行的文字；样式表给它加省略号，而不是把行撑宽。`suffix` 是渲染在标签之后的插槽——一个计数、一个键盘提示、一个勾——内容由你决定：组件不给它加任何样式，所以若它应当读作次要信息，请给它一个弱化的墨色。

```hikari tsx
import { HkMenuActionItem, iconByName } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const list: CSSProperties = { display: "grid", gap: "4px", width: "240px" };
const hint: CSSProperties = { color: "#8a929e", font: "inherit" };

export default {
  setup() {
    return () => (
      <div style={list}>
        <HkMenuActionItem label="Take a screenshot" icon={iconByName("Camera")} />
        <HkMenuActionItem label="Copy link" icon={iconByName("Copy")} />
        <HkMenuActionItem
          label="Rename"
          v-slots={{
            suffix: () => <span style={hint}>⇧R</span>,
          }}
        />
      </div>
    );
  },
};
```

## 状态：active、danger、disabled

这一行自己掌管三个状态 prop，全都是视觉的：

- `active` 标出当前行——语法里的活动面貌：一层淡的主色底、一道较强的边框、主色文字和更重的标签。它是一份单选列表里「你在这里」的面貌；它不是开关，这一行也无法把自己按回去。
- `danger` 为破坏性动作（退出登录、删除）给行上色。它同时写 `data-danger`（语法的状态钩子——样式表真正画的那一个）和旧有的 `hk-menu-action-item--danger` 类——tsx 仍然发出它，只为兼容保留，且没有样式表命中它（`HkMenuActionItem.scss` 的头部写明）——悬停底色也随之变红。
- `disabled` 写原生 `disabled` 属性，于是行变暗到 45%，忽略按下，并离开 Tab 顺序。

三者都没有时，行是静止面貌。指针悬停时它会拿到语法里那层淡的主色底和一道中等边框——除非它是 active（优先于悬停），或者 disabled（完全不参与底色）。在底部面板或移动端模态正文里，同一个类登记进面板上下文的语法，所以这一行会拓宽到触摸几何（最小高度 44px、图标格 20px），而无需自己写任何媒体查询。

```hikari tsx
import { HkMenuActionItem } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const list: CSSProperties = { display: "grid", gap: "4px", width: "240px" };

export default {
  setup() {
    return () => (
      <div style={list} role="menu" aria-label="Workspace">
        <HkMenuActionItem label="Overview" active />
        <HkMenuActionItem label="Connections" />
        <HkMenuActionItem label="Log out" danger />
        <HkMenuActionItem label="Delete workspace" danger disabled />
      </div>
    );
  },
};
```

## 交互

按下会发出一个 `click` 事件，携带原始的 `MouseEvent`。组件不保存任何状态，也不导航到任何地方，而禁用行永远不会发出事件，因为原生按钮在处理器运行之前就把按下吞掉了。

键盘行为就是按钮自己的：Tab 可以到达这一行（除非被禁用），Enter 或空格按下它，`:focus-visible` 画出语法里那个内缩 2px、宽 2px 的焦点环，使它始终留在行的盒子内部。菜单的移动键——方向键、Home/End、首字母跳转——不在这里实现；需要它们的菜单宿主得自己把焦点在行之间移动。

```hikari tsx
import { HkMenuActionItem } from "@celestia-island/hikari";
import { ref, type CSSProperties } from "vue";

const list: CSSProperties = { display: "grid", gap: "4px", width: "240px" };
const column: CSSProperties = { display: "grid", gap: "12px" };
const note: CSSProperties = { margin: "0", font: "inherit", color: "#5b6472" };

export default {
  setup() {
    const picked = ref("Copy link");

    return () => (
      <div style={column}>
        <div style={list} role="menu" aria-label="Row actions">
          {["Copy link", "Move to folder", "Archive"].map((label) => (
            <HkMenuActionItem
              key={label}
              label={label}
              active={picked.value === label}
              onClick={() => {
                picked.value = label;
              }}
            />
          ))}
        </div>
        <p style={note}>Last pressed: {picked.value}</p>
      </div>
    );
  },
};
```

这一行之所以把自己标成 active，只因宿主把按下的标签与当前标签做了比较：按下并不会在行上翻转任何东西。

<!-- api:start -->
## API

### Vue

**属性**

| 名称 | 类型 | 默认值 | 必填 |
| --- | --- | --- | --- |
| `icon` | `Object` | `undefined` | — |
| `label` | `String` | — | ✓ |
| `danger` | `Boolean` | `false` | — |
| `disabled` | `Boolean` | `false` | — |
| `active` | `Boolean` | `false` | — |

**事件**

| 事件 | 载荷 |
| --- | --- |
| `click` | `MouseEvent` |

<!-- api:end -->

## 无障碍

- 这一行是真正的 `<button type="button">`，所以它可聚焦、可用 Enter 或空格按下、并被播报为按钮。它的可访问名是标签文字加上后缀插槽里的内容——一个在标签之后读出的计数（"Share shift S"）是正常的，而 `aria-hidden` 的字形不贡献任何东西。
- `role="menuitem"` 承诺的是一个组件并未创建的菜单。在 `role="menu"` 容器里，菜单项理应能用方向键到达、由容器管理焦点；这一行把那些留给宿主。在这类容器之外，这个角色仍会被播报，于是这一行读起来像是一个处于没有任何菜单语义的组里的菜单项——这正是本页每个示例都把行放进一个有名字的 `role="menu"` 列表的原因。
- `active` 只是视觉的。这一行不写 `aria-current`、`aria-selected` 或 `aria-pressed`，所以辅助技术无法把当前行与其他行区分开；需要时，请在标签里说明状态，或从宿主侧标记这一行。
- `danger` 是颜色，不是文字。破坏性意图只能通过标签到达辅助技术，所以标签必须说明会发生什么（"Delete workspace"，而不是 "Delete"）。
- `disabled` 用的是原生属性，所以这一行离开 Tab 顺序，并被播报为不可用。禁用行是不可到达的，而不是用户能去尝试的一个错误。
- 焦点环画在行的内侧（`outline-offset: -2px`），所以当这一行紧贴面板边缘时它依然可见。

## 相关组件

- [MenuIdentityItem](./menu-identity-item.md)——这些动作行上方那张头像／姓名行，内边距相同，自身没有任何交互。
- [MenuSection](./menu-section.md)——这一行通常所在的、带标题的 `role="group"` 一组行。
- [NavItem](./nav-item.md)——导航行，带它的锚点形态与手风琴形态，用于一行必须链接到某处或展开子列表的时候。
- [NavSidebar](./nav-sidebar.md)——现成的一条导航行带，用于这份列表是应用侧栏而不是弹出菜单的时候。
