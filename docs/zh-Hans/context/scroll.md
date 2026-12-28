# 滚动：一个作用域，一个仲裁者

一个组合视图整体作为一个表面滚动，而不是一堆各自为政的滚动盒：指针所在的
滚动器优先，一次越过其末端的滚动会在同一事件里落到主视口上。hikari 把这份仲裁
收进唯一上下文——`provideScrollScope` 及其仲裁者——组合视图的每个滚动区域都加入它，
而不是用各自的 `overflow-y: auto` 与页面较劲。被取代的主视口优先裁决（#1791）
已经作废：自 2026-12-28 起，指针所在的 panel 在还有余量时就消费滚轮。

## 上下文

`provideScrollScope({ id?, root? })` 在拥有滚动表面的视图的 setup 里调用一次
（`HkFaceShell` 在 document 模式下为外壳根调用它；stage 模式不提供任何作用域，
因为它的各个 face 拥有自己的滚动）。它提供一个 `ScrollScope`：只读的
`HTMLElement -> role` 注册表、`primary` ref（由最新存活的 primary 注册自动填充）、
`register(el, role)`（调用方 effect 作用域销毁时自动注销）以及可序列化的
`debugState()`。`root` 选项是一个读 ref 的 getter：capture 阶段、非 passive 的
wheel 监听器安装在该元素上并随之迁移，因此模板 ref 可以在 setup 之后才解析完成。
`useScrollScope()` 返回最近的 scope 或 `null`；在组件实例之外调用不会告警。

存在三种角色：`primary` 是视图主内容视口，也是接力目标；`panel` 是指针仲裁的
侧区；`overlay` 是其余一切（popover、下拉、模态、表格）——由覆盖滚动条引擎自动
注册，从不参与仲裁。`installScrollScopeArbitration(root, scope)` 是薄薄的 DOM
外壳；`arbitrateWheel(registry, primary, event)` 是对注册表快照与事件数字的纯决策，
因此决策表不需要 DOM 事件即可单测。`wheelDeltaPixels(event, pagePx)` 归一化滚轮
增量（行模式乘以 `SCROLL_WHEEL_LINE_PX`），只喂给滚动距离，从不参与决策。

## 仲裁器决策表

以下第一条命中者生效；每个 native 判决都保持浏览器原样：

- 按住 ctrl 或 meta → native（浏览器缩放组合键）。
- `deltaY` 为 0，或 `|deltaX|` 压过 `|deltaY|` → native（水平意图；只有垂直主导的
  手势才被仲裁）。
- `composedPath()` 里没有已注册元素 → native。
- 最深命中元素的角色不是 `panel` → native（`primary` 与 `overlay` 已是指针最具体的
  意图）。
- panel 朝手势方向已到头（最多剩 0.5px 可滚）→ 在 primary 还有余量时把**整段**
  换算距离交给 primary；没有可用的 primary 时 panel 以原生方式保留事件。
- panel 还有余量 → panel **先**走，按手势距离钳制到其剩余范围，残量在**同一**事件里
  接力给 primary。

## 覆盖滚动引擎、滚动窗口与 registrar

`HkScrollContainer` 是构建滚动器的标准方式，它的 `scopeRole` prop 把角色转交给
覆盖滚动引擎的 attach：`HkFaceShell` 为其 document 模式内容视口传 `primary`，
`HkSidebar` 传 `panel`，省略 `scopeRole` 时默认 `overlay`。忽略作用域的视图也是安全
的：`attachOverlayScrollbars` 会把每个它接管的视口注册为 `overlay`，所以任何滚动
区域原则上都挂在上下文上，即使它从不被仲裁。

滚动窗口是 `HkScrollContainer mode="windowed"` 的虚拟化上下文：它为自己的子树调用
`provideScrollWindow(viewportRef, overscanScreens)`，`HkWindowedItem` 通过
`useScrollWindow()` 注入它（在窗口容器之外返回 `null`）。这两个函数住在
`@celestia-island/hikari/runtime`，不在 root barrel 里。滚动进度 registrar 是第三个
滚动上下文：`HK_SCROLL_PROGRESS_REGISTRAR` 由 `HkScrollProgressDock` 提供，
`HkTable` 与 `HkCardList` 注入并使用它；dock 同时注入容器的视口与宿主键，
`HkFaceShell` 用 `ALLOWED` 键（它的 `scrollProgress` prop）开关整个能力。

## 一个可运行的例子：一个作用域，两个滚动器

这张卡片在包装元素上提供自己的作用域，并在其中放一个 panel 与一个 primary。
把指针移到左侧 pane 上滚动：panel 有余量时手势由它消费，到末端后同一手势继续
进入 primary——边界处不会丢掉一格滚轮。

```hikari tsx
import { defineComponent, ref, type CSSProperties } from "vue";
import { HkScrollContainer, provideScrollScope } from "@celestia-island/hikari";

const rows = Array.from({ length: 24 }, (_, index) => `Row ${index + 1}`);
const pane: CSSProperties = { height: "200px", width: "100%" };

export default defineComponent({
  name: "ScrollScopeDemo",
  setup() {
    const root = ref<HTMLElement | null>(null);
    provideScrollScope({ id: "docs-scroll-demo", root: () => root.value });
    return () => (
      <div ref={root} style={{ display: "flex", gap: "12px", height: "220px" }}>
        <div style={{ width: "40%", height: "100%" }}>
          <HkScrollContainer scopeRole="panel" style={pane}>
            <div style={{ display: "grid", gap: "8px" }}>
              {rows.map((row) => (
                <p key={row}>{`Panel ${row}`}</p>
              ))}
            </div>
          </HkScrollContainer>
        </div>
        <div style={{ width: "60%", height: "100%" }}>
          <HkScrollContainer scopeRole="primary" style={pane}>
            <div style={{ display: "grid", gap: "8px" }}>
              {rows.map((row) => (
                <p key={`p-${row}`}>{`Primary ${row}`}</p>
              ))}
            </div>
          </HkScrollContainer>
        </div>
      </div>
    );
  },
});
```

每个 pane 保留自己的覆盖滚动条与自己的键盘滚动；仲裁器只改变滚轮事件落到哪里。
作用域从最后一次存活的 primary 注册读取 `primary`，所以两个角色从不依赖 DOM 顺序。

## 一个可运行的例子：窗口化行

同一个容器切到 `windowed` 模式即提供滚动窗口上下文；每个 `HkWindowedItem` 只在
视口加 overscan 缓冲内渲染真实内容，其余位置渲染已测量的占位。两百行之所以仍然
便宜，是因为远处的行是占位，不是缺席的内容。

```hikari tsx
import { type CSSProperties } from "vue";
import { HkScrollContainer, HkWindowedItem } from "@celestia-island/hikari";

const items = Array.from({ length: 200 }, (_, index) => `Windowed row ${index + 1}`);
const pane: CSSProperties = { height: "200px", width: "100%" };

export default () => (
  <HkScrollContainer mode="windowed" overscanScreens={1} style={pane}>
    <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
      {items.map((item) => (
        <HkWindowedItem key={item} overscanScreens={1} estimatedHeight={64}>
          <p>{item}</p>
        </HkWindowedItem>
      ))}
    </div>
  </HkScrollContainer>
);
```

测量过的行在离开窗口后渲染带估算高度的占位，直到第一次被测量；容器通过
`onceFrame` 在测量后得知真实高度，而不是靠计时器。

## 谁消费它

- **外壳** —— `HkFaceShell` 在 document 模式下提供作用域并在外壳根上安装仲裁器；
  `HkAdminShell` 组合它并继承同一上下文。
- **滚动组件** —— `HkScrollContainer`、`HkSidebar`、`HkDrawer`、`HkModal`、
  `HkPopover`、`HkSelectPanel`、`HkTable`、`HkMasterDetail`、`HkNotificationBell`、
  `HkSearchTrigger`、`HkMarkdownEditor`、`HkMarkdownRenderer`、`HkTemplateField` 与
  `HkErrorLanding` 读取 `useScrollScope`。
- **窗口化家族** —— `HkWindowedItem` 注入滚动窗口；窗口本身由 `windowed` 模式下的
  `HkScrollContainer` 提供。
- **滚动进度 dock** —— `HkScrollProgressDock` 提供 registrar；`HkTable` 与
  `HkCardList` 注入它并上报自己的行几何。
- **下游宿主** —— lagrange 与 chest 通过 `HkFaceShell` 继承该作用域，不直接调用
  `useScrollScope`。

## 什么不属于这里

宿主自己再挂一个文档级 wheel 监听器来决定哪个 pane 滚动，就是仲裁器的一次分叉：
它要重新学一遍指针优先裁决、epsilon 余量判断与同事件接力，而同一页面上两个仲裁器
会互相打架。不该被仲裁的 pane 保持 `overlay` 即可——覆盖滚动条已经注册了它。这个
上下文目前没有 Rust 镜像：Rust 侧 `face_shell.rs` 明确声明 scroll scope 只属于 Vue，
镜像还需要 tairitsu registry 与 wheel hook 的工作；在它落地之前不要承诺 Rust fence。

## 相关页面

- [滚动容器](../components/scroll-container.md) —— 作用域的组件面，含 `scopeRole`、
  `mode` 与覆盖 chrome。
- [窗口化列表项](../components/windowed-item.md) —— 窗口化上下文的一行。
- [滚动进度停靠](../components/scroll-progress-dock.md) —— registrar 提供者与其跳转面。
- [侧边栏](../components/sidebar.md) —— `panel` 角色注册。
- [面部外壳](../components/face-shell.md) —— 提供作用域并安装仲裁器的文档所有者。
- [页面骨架：动作区语法](../design/page-chrome.md) —— 滚动上下文所在的界面骨架语法。
