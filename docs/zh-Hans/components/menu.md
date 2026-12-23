---
title: 菜单
icon: menu
component:
  layer: layer2
  group: menus-tabs
  order: 30
  vue: HkMenu
---

# Menu 菜单

`HkMenu` 是本库的级联菜单：给它每个动作一条条目（会分叉的那些再带上 `children`），它就渲染出一个菜单——桌面端是贴着锚点的浮出层，移动端是一叠底部面板——一次只显示一层，更深的层级锚定在打开它的那一行上。呈现方式不是这个组件自己的：每一层都通过 `HkSelectPanel` 渲染，也就是本库的选择框所用的同一个下拉表面，所以点击外部关闭、Escape、弹层 z 轴堆叠以及逐层返回守卫的历史条目都是共用的，而不是各写一遍。

- 它的另一个变体 `variant="sidebar"` 根本不是弹层：它是带可折叠分组的行内纵向导航列表，用于抽屉或设置侧栏这类没有东西要弹出的地方。传入 `branchMode="cascade"` 会把分支行交给这套二级层来呈现，而不是在里面折叠：桌面端打开贴行的侧向级联、手机端打开底部面板（`HkSelectPanel`，每层一张），根层行仍留在行内。
- 行由这个组件绘制；单行语法属于 [MenuActionItem](./menu-action-item.md)（动作行）、[MenuIdentityItem](./menu-identity-item.md)（人物 / 工作区头部行）与 [MenuSection](./menu-section.md)（带标题的一组行），这些行所在的普通容器是 [MenuPanel](./menu-panel.md)。
- Rust crate 的 `Menu` 与本页同名，却是另一个组件：见 [Menu 菜单（Rust 版）](./menu-rust.md)。

## 导入

```tsx
import { HkMenu, type HkMenuItem } from "@celestia-island/hikari";
```

`HkMenu` 仅限 Vue——Rust crate 没有它的镜像（那里的 `Menu` 是一个 Rust crate 原生组件，镜像之前的原件）。公开的 `HkMenuItem` 类型与组件一同导出。

## 条目、级联与活动行

一个条目是 `{ key, label, icon?, iconNoScale?, flag?, checked?, disabled?, danger?, badge?, children? }`。`icon` 是**组件**而不是名字（传导入的字形，例如 `Settings`），以 16px 画在该行的图标格里；`iconNoScale` 标记一个尺寸本身有含义的字形（状态圆点），这样侧栏翻到图标轨道时它会平移过去而不被缩放。`badge` 是右对齐的计数药丸，只有 sidebar 变体渲染它。带非空 `children` 的条目是一个分支，而不是一个动作。

`open` 是必填且受控的：为真时菜单渲染整棵面板树，翻成假之后仍会多挂载一个离场窗口（320ms），好让面板能动着收起。一次关闭——点击外部、Escape、选中叶子——会带着 `false` 发出 `update:open`；由宿主把值写回去。按下叶子还会带着条目的键和条目本身发出 `select`。sidebar 变体忽略 `open`：它的行内根列表与级联层始终可用，也不发 `update:open`。

`checked` 让某一层启用前置勾选列：`checked: true` 画出勾，`false` 的条目画一个空占位以保持标签对齐，而 `"auto"` 只在该层有任何一个条目设了 `checked` 时才保留这一列。因此一个普通的动作菜单不显示勾选列。

`activeKey`（sidebar 变体）标出当前行；包含它的分组会在挂载时自动展开，所以新打开的侧栏一上来就告诉你在哪。在 `branchMode="cascade"` 下分组不再行内折叠或自动展开，`activeKey` 落在分支里不会打开任何层（匹配的行仍带活动态）。

```hikari tsx
import { HkMenu } from "@celestia-island/hikari";
import { Check, Globe, Settings, Trash2 } from "lucide-vue-next";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "260px" };
const open = ref(true);
const items = [
  { key: "theme", label: "Theme", icon: Settings },
  {
    key: "language",
    label: "Language",
    icon: Globe,
    children: [
      { key: "en", label: "English", checked: true },
      { key: "zh", label: "简体中文", checked: false },
    ],
  },
  { key: "delete", label: "Delete workspace", icon: Trash2, danger: true },
];

export default () => (
  <div style={frame}>
    <HkMenu
      variant="sidebar"
      open={open.value}
      onUpdate:open={(value: boolean) => { open.value = value; }}
      title="Workspace"
      activeKey="theme"
      items={items}
    />
  </div>
);
```

sidebar 变体是 `HkMenu` 里不依赖贴锚点表面就能渲染的那部分，所以预览展示的是它。设了 `checked` 的条目会渲染勾选格（上面那个 `Check` 字形就是同一个标记）；两种 `checked` 取值都会画出这一列。

## 锚定、方位与面板高度上限

弹层变体从不内联渲染：`HkMenu` 渲染的是 `HkSelectPanel`，而每个面板都把自己传送（teleport）到 body 上。这有三个后果：

- **宿主必须提供锚点。** `anchorRef` 是一个 `{ getBoundingClientRect(), contains() }` 对象——真实元素合格，合成的锚点也合格。为 `null` 时面板没有已定位的一侧可以挂靠，只会被夹进视口，所以只要菜单挂在一个触发器上，就请传锚点。
- `placement` 选基准边（默认 `bottom-start`，另有其他 `*-start` 边），`offset` 决定间隙（默认 6px）；`autoFlip`（默认 `true`）会把已定位的那一侧放不下的面板翻到相反的纵向一侧，`matchAnchorWidth` 让浮出层取锚点的宽度。
- `maxHeight` 限制的是**每一层在桌面端的浮出层**（一个 CSS 长度，例如 `min(18rem, 45dvh)`）；移动端的面板忽略它，因为面板会贴合自己的内容，直到家族规定的视口 80% 上限。`aboveChrome` 把面板传送到最顶层根节点，这样触发器位于窗口标题带上的菜单就会画在标题带之上而不是之下。

由于弹层是被传送出去的，弹层变体的示例在**自己的盒子里什么也看不到**：卡片截取的是它自己的子树，面板不在其中——在文档站上它们会画在页面之上。本页的示例都停留在内联渲染的 sidebar 变体上，练的是同一套条目模型。

```hikari tsx
import { HkMenu } from "@celestia-island/hikari";
import { Cog, Palette, User } from "lucide-vue-next";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "240px" };

export default () => {
  const open = ref(false);
  return (
    <div style={frame}>
      <HkMenu
        variant="sidebar"
        open={open.value}
        defaultExpandGroups
        collapsed={false}
        items={[
          { key: "account", label: "Account", icon: User },
          {
            key: "prefs",
            label: "Preferences",
            icon: Palette,
            children: [
              { key: "appearance", label: "Appearance", icon: Cog },
              { key: "shortcuts", label: "Keyboard shortcuts", badge: "12" },
            ],
          },
          { key: "disabled", label: "Not available yet", disabled: true },
        ]}
        activeKey="account"
        onSelect={(key: string) => { void key; }}
      />
    </div>
  );
};
```

`defaultExpandGroups` 把手风琴变成目录——每个分组一开始都展开，只有用户主动收起才会关掉。`collapsed` 把侧栏切到图标轨道模式：行变成居中的图标按钮、标签放进提示气泡，徽标退化成角上的小圆点，分组标题变成一行插入符，仍能递归展开它的子项。没有图标的叶子回退为标签的首字符，所以不会有一个目的地因为缺字形而消失。

## 插槽：头部、固定头部与条目之前

根层接受三个插槽，而每一层的每个行还各自读一个（sidebar 的图标栏除外）。

- `header` 是行**上方**的一条可滚动带，位于面板的滚动区内部——分区标签或身份卡放这里。
- `pinnedHeader` 是不应滚动的外壳：把实时筛选的搜索框转发到这里，列表就会在它下面滚动，而不是把它一起带走。
- `before-item` 是有作用域的（`{ key }`），在**每个根行**之前紧邻调用；它的节点被拼接为该行的直接前驱，没有包装层也没有分隔线，所以行的标记由宿主自己提供。它专为那种必须正好压在另一行上方的一次性行而设——例如「退出登录」上方的一条账户动作。在级联层、移动端子面板里，以及默认插槽替换了条目模型时，它是惰性的。
- `item-trailing` 是有作用域的（`{ item, level }`），对弹层每一层的每个行（分支或叶子）以及展开 sidebar 变体的每个叶子行、级联模式分支行与每个分组开关调用——根弹层、级联面板、移动端子面板与展开的 sidebar 一视同仁（折叠的图标栏模式不读车道：纯图标行放不下控件）。它的节点渲染为该行末尾的一条尾随车道，所以宿主控件（某行的 ⋯ 更多按钮、一个开关）会跟着它的行出现在菜单画到的任何地方。空输出——`[]`、`undefined`，或模板 `v-if` 留下的注释 vnode——保持该行不变。弹层里接收了节点的行不能再是 `<button>`——交互元素不得嵌套在其中——于是它渲染为 `div[role="menuitem"]`，带 `tabindex`，并保留与它所替代的按钮相同的 Enter / Space 激活，且只响应该行自己的按键。sidebar 里接收了节点的行**仍是原生 `<button>`**，车道成为它在纯布局包装层（`.hk-menu-sidebar-lane`）里的**兄弟**——不借用任何 ARIA 角色，于是分组开关的 `aria-expanded` 仍有意义，车道控件也留在无障碍树里。车道在它自己的包装层上拦下点击与这两个键，控件因此绝不会同时触发它所在的行；其余按键继续冒泡到面板。

级联层与移动端子面板既不携带 `header` 也不携带 `pinnedHeader`。

```hikari tsx
import { HkMenu } from "@celestia-island/hikari";
import { LogOut, Settings, Wallet } from "lucide-vue-next";
import { h, ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "260px" };

export default () => {
  const open = ref(false);
  return (
    <div style={frame}>
      <HkMenu
        variant="sidebar"
        open={open.value}
        title="Account"
        activeKey="billing"
        items={[
          { key: "settings", label: "Settings", icon: Settings },
          { key: "billing", label: "Billing", icon: Wallet },
          { key: "logout", label: "Log out", icon: LogOut, danger: true },
        ]}
      >
        {{
          header: () => h("p", { style: { margin: "0", fontSize: "12px" } }, "Rendered above the rows."),
        }}
      </HkMenu>
    </div>
  );
};
```

sidebar 变体读的是同一个 `header` 插槽——它自己在行上方的那条带，包装类也相同——所以一个账户菜单不论在桌面端弹出还是躺在抽屉里，都保持同一套语法。**`pinnedHeader` 与 `before-item` 只属于弹层变体的根层**；sidebar 会忽略它们。`item-trailing` 两个变体的每一层都会读——弹层的分支行与叶子行、展开 sidebar 的叶子行、级联模式分支行与分组开关；图标栏不读。

## 面板机制替你管好的行为

有几项行为源自通过 `HkSelectPanel` 渲染，而不是 `HkMenu` 自己做了什么：

- **桌面端级联。** 按下分支会打开（或切到）一个锚定在该行上的嵌套面板——在它右侧，视口不够时翻到左侧。悬停一个平级分支会把打开的子菜单切到它；悬停某一层的某一行会收起更深的一切。按下叶子发出 `select` 并关闭菜单。
- **移动端面板。** 低于全库通用的 768px 断点，每一层（包括根层）都各自停靠成一张底部面板，带遮罩、把手与面板标题。每一层独占一个返回守卫的历史条目，所以系统返回手势恰好关闭一层。
- **外部点击按深度归属。** 一个捕获阶段的监听器记下一次点击落在的最深菜单层，而当这次点击明显属于更深的面板时，浅层面板自己的关闭请求会被忽略——这些面板是传送出去的兄弟节点而不是嵌套 DOM，否则浅层就会被深层连带拆掉。
- **按下叶子会在关闭前取消返回守卫的回退**，因为一次异步导航不该被推迟执行的 `history.go(-n)` 弹回去。

`mobileBreakpoint` 出于 API 兼容而保留，但已不再决定任何事情——那个判断归共用的面板表面。`title` 给面板的头部和浮出层的可访问名命名；`collapsed`、`defaultExpandGroups` 与 `activeKey` 仅限 sidebar。

<!-- api:start -->
## API

### Vue

**属性**

| 名称 | 类型 | 默认值 | 必填 |
| --- | --- | --- | --- |
| `variant` | <code>String as PropType&lt;"popup" &#124; "sidebar"&gt;</code> | `"popup"` | — |
| `activeKey` | `String` | `undefined` | — |
| `title` | `String` | `""` | — |
| `items` | `Array as PropType<HkMenuItem[]>` | — | ✓ |
| `open` | `Boolean` | — | ✓ |
| `anchorRef` | <code>Object as PropType&lt;PanelAnchor &#124; null&gt;</code> | `null` | — |
| `placement` | <code>String as PropType&lt; "bottom-start" &#124; "bottom-end" &#124; "top-start" &#124; "top-end" &#124; "right-start" &#124; "left-start" &gt;</code> | `"bottom-start"` | — |
| `mobileBreakpoint` | `Number` | `768` | — |
| `branchMode` | <code>String as PropType&lt;"fold" &#124; "cascade"&gt;</code> | `"fold"` | — |
| `offset` | `Number` | `6` | — |
| `selectMode` | <code>[String, Boolean] as PropType&lt;"auto" &#124; boolean&gt;</code> | `"auto"` | — |
| `matchAnchorWidth` | `Boolean` | `false` | — |
| `maxHeight` | `String` | `undefined` | — |
| `autoFlip` | `Boolean` | `true` | — |
| `defaultExpandGroups` | `Boolean` | `false` | — |
| `collapsed` | `Boolean` | `false` | — |
| `aboveChrome` | `Boolean` | `false` | — |

**事件**

| 事件 | 载荷 |
| --- | --- |
| `update:open` | — |
| `select` | — |

<!-- api:end -->

## 无障碍

- 弹层变体的各层都是 `HkSelectPanel`：根层用 `title` 作可访问名，级联层用打开它的那个分支行的名字，移动端面板用该行的标签作头部。没有 `title` 时，桌面浮出层是无名的。
- `HkMenu` 把它的行渲染成那个面板里的普通按钮（`button.hk-menu-row`）——而不是 `role="menu"` / `role="menuitem"` 结构。面板提供了容器语义（移动端面板上是对话框，以标题为名），但不提供菜单的方向键导航，所以不要承诺 Menu 键行为：行是用 Tab 到达的。
- 弹层里带 `item-trailing` 车道的行是按钮规则唯一的例外：它是 `div[role="menuitem"]`，带 `tabindex="0"`，与它所替代的按钮一样由 Enter 与 Space 激活；`disabled` 的这种行去掉 tabindex 并保留 `aria-disabled`。sidebar 变体里车道行仍是原生 `<button>`（禁用时带 `aria-disabled`），车道是它在 `.hk-menu-sidebar-lane` 里的兄弟。两个变体里车道的控件都是各自独立的可聚焦控件，行不对它作出反应。
- sidebar 变体是一个由 `title` 命名的 `<nav>`（没有时回退为字面量 "menu"）。它的行是按钮，它的分组开关也是按钮，带 `aria-expanded` 和 `aria-haspopup="true"`——开合状态会被播报，折叠是一段高度过渡，遵守减少动效偏好与全局动画开关。在 `branchMode="cascade"` 下，分支行是带 `aria-expanded` 的按钮，手机端的 `aria-haspopup` 为 `"dialog"`（二级层是底部面板）、桌面端为 `"menu"`（贴行侧向级联）；行内折叠与分组开关随这一模式退场。
- 在图标轨道模式下，每一行通过提示气泡把标签（加上徽标计数）作为 `aria-label`，活动行还带 `aria-current="page"`，所以纯图标列依然可读。
- sidebar 行上的 `checked` 画一个 `aria-hidden` 的勾选格；这个状态不会写进行的可访问名，所以当状态重要时，请把视觉上的勾与标签里的文字配成一对。
- `disabled` 的行是原生禁用的按钮；`danger` 只是颜色，所以破坏性的行需要文字本身说明这一点。

## 相关组件

- [Menu 菜单（Rust 版）](./menu-rust.md)——Rust 的 `Menu` / `MenuItem` / `SubMenu`：同名，是另一个没有镜像的组件。
- [MenuPanel](./menu-panel.md)——两种语言都提供的普通菜单容器，用于始终展开的菜单。
- [MenuActionItem](./menu-action-item.md)、[MenuIdentityItem](./menu-identity-item.md)、[MenuSection](./menu-section.md)——这个菜单语法所由构成的行与带标题的一组行。
- [NavSidebar](./nav-sidebar.md) 与 [NavItem](./nav-item.md)——当这份列表是路由而不是动作时，用的导航带与导航行。
