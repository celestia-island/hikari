# 概览

hikari 运行时自带一小组共享上下文：模块级单例、provide/inject store、文档级安装钩子，
以及容纳它们的注册表。它们是各个界面之间共享的状态，而不是靠 prop 逐层传递或各自
订阅一份私有副本。本节是这些上下文的地图；其余每页各自完整拥有一个上下文。

## 四类上下文

上下文有四种形态，形态决定谁能拥有它：

- **Provide/inject 上下文** —— 由某个组件在自己的 setup 里通过 `InjectionKey` 提供、
  后代通过 `use*` 钩子读取。滚动作用域、滚动窗口、滚动进度 registrar、动作区、菜单分组
  状态、右键菜单与两个连接探针都在这里。同一页面上两个互不相干的外壳不会共享其中之一。
- **安装钩子** —— 一次性安装到文档或 app 上并返回卸载器的入口：工具提示与触摸提示桥、
  图片兜底、tap highlight、历史与导航安全网、软导航、错误上报与 reduced-motion latch。
  它们只修补或观察页面一次，重复安装无害。
- **模块级响应式单例** —— 全页共享、无需 provider、通过导出函数即可触达的 store：
  i18n、主题、字体、剪贴板 hub、超链接协调器、toast 家族、各调度器与页面生命周期。
- **注册表与宿主共享表** —— 模块级 Map 与列出上下文自身的运行时注册表：主题 token
  分组、decor 与 shader 预设、壁纸 surface 源、图标包、messaging 传输，以及
  「上下文之上下文」（`reportHkRuntime` 及其读取器）。

## 运行时注册表：上下文之上下文

每个模块级上下文在首次安装、首次使用或被 import 时都会向同一个注册表自报：id、kind
（`context`、`hook`、`bus` 或 `plugin`）、description、注册与脉冲时间戳、实时 `read()`
快照以及可选的 `write()` 面。各子系统原有的注册 API 没有变化——上报是内部副作用——
因此从这个唯一位置就能回答「哪些上下文活着、各自持有什么」。

`useHkRegistry()` 返回响应式的 `entries` 列表，以及一组底层辅助函数：`listHkRuntime()`
（纯状态克隆）、`getHkRuntimeEntry(id)`、`readHkRuntime(id)`（不 import 也能读到另一个
子系统的实时状态）、`writeHkRuntime(id, op)`（以插件方式操纵它）、`hkRuntimeSnapshot()`
（JSON 安全的全量转储）以及给上下文自身使用的 `reportHkRuntime(id, report)`。下面的
例子先调用 `useToast()` 让惰性注册的 toast 上下文存在，再列出当前页面注册表里持有的内容。

```hikari tsx
import { computed } from "vue";
import { useHkRegistry, useToast } from "@celestia-island/hikari";

export default {
  setup() {
    // The registry reports lazily: this call registers the toast context.
    useToast();
    const { entries } = useHkRegistry();
    const rows = computed(() =>
      entries.value.map((entry) => ({
        id: entry.id,
        kind: entry.kind,
        status: entry.status,
        pulses: entry.pulses,
      })),
    );
    return () => (
      <div style={{ display: "grid", gap: "8px" }}>
        <p>{`Registered contexts: ${rows.value.length}`}</p>
        <table>
          <thead>
            <tr>
              <th>id</th>
              <th>kind</th>
              <th>status</th>
              <th>pulses</th>
            </tr>
          </thead>
          <tbody>
            {rows.value.map((row) => (
              <tr key={row.id}>
                <td>{row.id}</td>
                <td>{row.kind}</td>
                <td>{row.status}</td>
                <td>{row.pulses}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  },
};
```

这张表是活的注册表而不是固定样本：文档壳已经装好的各个上下文会带着真实 id 与脉冲计数
出现在这里，本节其他任何注册了新子系统的演示都会在此新增一行。

## 一个 provide/inject 例子：菜单分组状态

侧栏分组折叠是最小的 provide/inject 上下文。`HkFaceShell` 无条件调用
`provideMenuGroupState()`；`HkSidebar` 注入它，若自己不在外壳之内则自行提供一份；
`HkMenu` 读取它，让分组折叠跨过侧栏轨道的交叉淡入重挂。自己持有侧栏槽位并在其中写
内容的宿主需从自己的 setup 层开始起链，因为槽位内容的父级是宿主而不是外壳。上方没有
store 时 `useMenuGroupState()` 返回 `null`。

例子从一个组件的 setup 提供 store，再由子组件读取；两个按钮把用户的意思写入共享
store——正是 `HkMenu` 在侧栏轨道翻转后仍然保持的那份折叠记录。

```hikari tsx
import { defineComponent } from "vue";
import { provideMenuGroupState, useMenuGroupState } from "@celestia-island/hikari";

const GroupReader = defineComponent({
  name: "GroupReader",
  setup() {
    const store = useMenuGroupState();
    return () => (
      <div style={{ display: "grid", gap: "8px" }}>
        <p>{`members = ${String(store ? store.get("members") : "no store above")}`}</p>
        <button type="button" onClick={() => { store?.set("members", true); }}>Open the group</button>
        <button type="button" onClick={() => { store?.set("members", false); }}>Close the group</button>
      </div>
    );
  },
});

export default defineComponent({
  name: "MenuGroupDemo",
  setup() {
    provideMenuGroupState();
    return () => <GroupReader />;
  },
});
```

读数一开始是 `members = undefined`，含义是「未触碰」：在某个按钮写入之前不存在折叠记录，
而跨轨道翻转挂载的每一代组件拿到的是同一个 store。

## 索引

每个上下文都有唯一归属页。下表把上下文映射到该页；指向本节之外的几行，是语法已有
别处唯一家、这里不再复制的上下文。

| 上下文 | 归属页 |
| --- | --- |
| 滚动作用域、仲裁者与滚动窗口 | [滚动：一个作用域，一个仲裁者](./scroll.md) |
| 剪贴板 hub 与复制契约 | [剪贴板:全家族唯一上下文](./clipboard.md) |
| MPA 宿主的软导航 | [软导航:全家族唯一路由上下文](./soft-navigation.md) |
| i18n 单例与 locale 目录 | [国际化：语言上下文](./i18n.md) |
| 主题、字体、壁纸与主题注册表 | [主题：文档上下文与字体](./theme.md) |
| toast 家族、弹层、弹层管理器与 messaging | [提示与弹层：反馈上下文](./toast-and-overlays.md) |
| 帧、定时与轮询总线加页面生命周期 | [帧总线与计时总线：共享调度器](./frame-bus.md) |
| 超链接协调器 | [超链接：全家族唯一协调器](./hyperlink.md) |
| 动作区（provide/inject） | [页面骨架：动作区语法](../design/page-chrome.md) 与 `useActionBar.ts` |
| 通知账本设计 | [通知中心：关闭语法](../design/notification-center.md) |
| Rust `ThemeProvider` 与 `ThemeContext` | [主题系统](../system/theme.md) |
| 字体 token 规则 | [Font Stacks](../guides/fonts.md) |
| Rust i18n 与 `use_i18n()` 指南 | [I18n](../guides/i18n.md) |
| 动画库与预设 | [Animation System](../guides/01-animation-system.md) 与 [Animation 动画系统](../system/animation.md) |
| 各组件契约 | 各上下文页「谁消费它」列表里链接到的组件页 |

## 引导顺序与宿主清单

宿主的引导按固定次序点亮共享上下文；细节各自在对应页面上，这里给出汇总清单：

- 首帧之前调用 `initTheme()` 与 `initFontContext()`；需要背景时再调用 `initWallpaper(...)`。
- 用 `setLocale(...)` 与 `mergeMessages(...)` 设置宿主语言与自己的命名空间。
- 四个文档桥 —— `installHkTooltipBridge`、`installHkTouchHintBridge`、
  `installHkImageFallback`、`installHkTapHighlight` —— 每个文档一次，在任何可能显示标题或
  图片的首次渲染之前安装。
- 引导时调用一次 `useReducedMotion()`；它是 latch，不是每组件钩子。
- MPA 页面装一次 `installSoftNavigation(host, options)`；有路由时再装历史与导航安全网
  以及 `createAuthGuard`。
- 在壳层挂载一次反馈宿主：`<HToast />`、`<HBlockingToast />`、`<HEmergencyAlert />`、
  `<HkScreenIdentifyHost />`、`<HkProgressDialog />` 与 `<HkNotificationBell />`。
- 提供宿主 store：拥有页头的壳调用 `provideActionBar()`；宿主自持的侧栏槽位之上调用
  `provideMenuGroupState()`；连接组件使用 `HK_CONNECTION_PROBE` 与 `HK_ENGINE_HEALTH`；
  根部挂 `<HkContextMenuProvider>`；应用 chrome 使用 `provideHyperlinkCoordinator(...)` 与
  `configurePopupInsets(...)`。

## 什么不属于这里

本节只索引上下文，不复述组件契约、动作区语法或 Rust crate 教程。动作区槽位次序的
唯一家在[页面骨架：动作区语法](../design/page-chrome.md)（运行期排位表是 `useActionBar.ts`
里的 `SLOT_RANK`）；通知账本的语法唯一家在[通知中心：关闭语法](../design/notification-center.md)；
Rust 主题 provider 在[主题系统](../system/theme.md)；字体 token 规则在
[Font Stacks](../guides/fonts.md)；Rust i18n 指南在[I18n](../guides/i18n.md)；动画 API 与
预设在各动画页。上下文附带组件面时，props 与 slots 仍归组件页所有，上下文页链接到它
而不复制它。

## 相关页面

- [页面骨架：动作区语法](../design/page-chrome.md) —— 动作区上下文的语法与槽位唯一家。
- [通知中心：关闭语法](../design/notification-center.md) —— 通知账本的设计唯一家。
- [主题系统](../system/theme.md) —— Rust theme crate 的 provider 与 token。
- [Font Stacks](../guides/fonts.md) —— 三枚字体 token 的角色。
- [I18n](../guides/i18n.md) —— Rust 侧 i18n 指南。
- [Animation System](../guides/01-animation-system.md) 与 [Animation 动画系统](../system/animation.md) ——
  动画库及其预设。
- [FaceShell](../components/face-shell.md) 与 [AdminShell](../components/admin-shell.md) ——
  提供滚动作用域、菜单分组状态与动作区的外壳。
