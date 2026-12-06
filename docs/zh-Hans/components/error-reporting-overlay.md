---
title: 错误上报覆盖层
icon: bug
component:
  layer: layer3
  group: status-feedback
  order: 100
  vue: HkErrorReportingOverlay
---

# ErrorReportingOverlay

`HkErrorReportingOverlay` 是被别处都没接住的错误的整视口接管：一层压暗的全屏层，里面放一张 [ErrorLanding](./error-landing.md) 卡片，用于 Vue 应用里的崩溃、未被捕获的 `window` 错误、未处理的 promise 拒绝，或**服务器**在应用启动前注入文档的判定。

你很少会手工挂载它。正常路径是安装时的一行——`app.use(createErrorReporting())`——它接好各条捕获通道，并把本浮层挂在自己那个极小的、挂在 `document.body` 上的应用实例里，所以当宿主树本身就是崩溃源时它照样显示。

- 当要求是「任何裸错误都不能到达访客」时用它：启动之后崩溃的东西，以及服务器在启动之前说过的话。
- 会自己出错的一个区域应当改用 [ErrorBoundary](./error-boundary.md) 包住——边界只损失一块面板，接管损失整页。
- 浮层是错误家族里的运行时那一半；卡片是 [ErrorLanding](./error-landing.md)，第三位成员是 [ErrorBoundary](./error-boundary.md)。

本组件**仅 Vue**——Rust crate 没有上报插件或浮层的镜像。

## 导入

`HkErrorReportingOverlay` 自己**不接受任何 prop**：它从模块级的上报状态和最近一次安装的选项渲染。它的公开表面是围绕它的那些函数。

```tsx
import {
  HkErrorReportingOverlay,
  createErrorReporting,
  reportGlobalError,
  clearGlobalError,
  type HkErrorReportingOptions,
  type HkReportedError,
} from "@celestia-island/hikari";
```

## 安装插件

`createErrorReporting(options)` 返回一个普通的 Vue 插件，所以整套捕获栈就是一次 `app.use(...)`：

- `app.config.errorHandler` 捕获渲染树、watcher、生命周期钩子与异步组件加载所抛出的东西。既有处理器会被**串联**而不是丢弃：它先运行，而如果它抛了，上报照样触发。
- `window` 的 `error` 事件捕获 Vue 之外的脚本错误。有一种情况被刻意丢弃：浏览器掩码成 `"Script error."`、`error` 对象为 null 的错误会作为警告记录一条然后忽略，因为跨源脚本（用户脚本、浏览器扩展）不是本页面的崩溃，而且那条记录不会带上任何可行动的信息。
- `unhandledrejection` 捕获无人 await 的 promise。
- 安装还会**结算服务器对本文档的判定**：当这次导航被以错误应答时，服务器通过一个 JSON island 交给它；安装时读一次、消费掉，并立刻为它举起落地页——赶在宿主树画出或重定向任何东西之前。

```tsx
// Entry point — once, before the app mounts:
const app = createApp(Root);
app.use(createErrorReporting({ onError: (err, source) => report(err, source) }));
app.mount("#app");
```

两个选项用于收窄通道：`captureWindow` 与 `captureRejection`（都默认 `true`），外加 `shouldReport(err, source)` 用于整体丢弃一个错误——不显示浮层、也不调 `onError`——而 `onError(err, source)` 是遥测钩子，对每一个被接受的错误都触发，包括在落地页已经立起来时到达的那些。

挂载本身是有护栏的：挂载浮层时失败会记录并清理，而不是递归进另一次上报；而 window 监听器每个文档只安装一次，永远。

## 手工举起、清除与上报

三个函数构成命令式的那道边：

- `reportGlobalError(err, source = "manual")` 从任何地方举起落地页——一个在单页应用已经起来之后才做决定的致命降级界面，可以路由到这里，而不是自己手搓一个接管。
- `clearGlobalError()` 关闭落地页并拆掉浮层应用。
- `resetErrorReportingForTests()`（仅测试）重置单例、监听器与浮层应用。不要在产品代码里调用它。

```hikari tsx
import { clearGlobalError, reportGlobalError } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const trail = ref("nothing yet");
const stack: CSSProperties = { display: "grid", gap: "8px", justifyItems: "start" };

export default () => (
  <div style={stack}>
    <button type="button" onClick={() => { trail.value = "raised"; reportGlobalError(new TypeError("boom"), "manual"); }}>
      Raise the landing
    </button>
    <button type="button" onClick={() => { trail.value = "cleared"; clearGlobalError(); }}>
      Clear it
    </button>
    <span>{trail.value}</span>
  </div>
);
```

上报是**第一个错误胜出**：落地页立着的时候，后面的错误照样记录、照样到达 `onError`，但永远不会替换卡片。正是这一点让一连串连锁错误不会每来一个就闪一张崩溃卡片。

清除不会卸载任何东西：监听器仍然挂着，所以下一个被接受的错误会再次举起落地页。

## 卡片展示什么，以及宿主自己的卡片

内置卡片是 `page` 模式的落地页，数据来自规范化后的记录：

- `code` 是错误名，而 `status` 只在**服务器**交接时存在——一枚 `HTTP {n}` 胶囊，运行时错误永远拿不到，即便抛出的对象恰好带 `status` 字段；
- `title` 是 `options.title` 或 "Something went wrong"；`description` 是 `options.describe(err)` 或错误自己的 message，回退到 "An unhandled error occurred"；
- `copyText` 是一份纯文本记录：一行标题（服务器交接时带 `HTTP {status}` 前缀）加上 stack、来源与 Vue 的 `info` 字符串，或者服务器交接时为美化打印过的响应体；
- 详情窗格里是 `{ name, message, source, stack?, info? }` 的一棵 [JsonTree](./json-tree.md)，服务器交接时则是 `{ status, code, message, response? }`；
- 动作是 "Back to home" 与 "Retry"。返回主页默认执行 `window.location.assign("/")`，在 `homeHref: false` 时隐藏；重试默认执行完整的 `window.location.reload()`。`onHome` / `onRetry` 会替换这两者。

```tsx
// Opting into a host card: the shell, the channels and the takeover stay hikari's.
app.use(
  createErrorReporting({
    landing: (err) => <ConsoleErrorCard report={err} />,
    onError: (err, source) => report(err, source),
  }),
);
```

色调跟随状态：4xx 是请求本身的问题而非崩溃，所以卡片以 `warning` 出现；5xx 以及所有没有状态的运行时错误保持 `error`。

`options.landing(err)` 把整张卡片换成宿主自己的。接管外壳、捕获通道与能扛住崩溃的挂载都保留；内置卡片及其动作整体让位，而 `title`、`describe`、`homeHref`、`onHome` 与 `onRetry` 全部被忽略。

`[D]` 浮层在接管内部渲染自己的 `<HToast teleport={false} />`，因为接管位于家族浮层根之上，而一个 teleport 出去的提示条会被画在不透明背景之下。宿主自组合的 `landing` 如果其卡片会弹出任何东西，就必须自己挂一个就地渲染的提示条。

<!-- api:start -->
## API

### Vue

<!-- api:end -->

## 无障碍

- 接管根节点是 `div.hk-error-reporting-overlay`，带 `role="alertdialog"`、`aria-live="assertive"` 与 `aria-modal="true"`。它没有 `aria-label`，也没有 `aria-labelledby`，所以外壳本身不播报任何名称；它装的内容以卡片的 `h1` 标题开头。
- `aria-modal="true"` 声明后面的页面为惰性，而实际上接管确实盖住了它。这里没有任何东西能靠 Escape 或按压背景关闭：出路是卡片自己的动作，那些归宿主（或默认值：返回主页与重试）。
- 浮层不做任何焦点管理：既不把焦点移进去，也不困住它。焦点原本在崩溃树里的键盘用户，会被留在一个可能已经不存在的元素上，而下一次 Tab 从文档开头起算。如果希望有真正的对话框契约，那是宿主自己的事。
- 卡片的动作行是 `aria-live="polite"`，却位于一个自身区域是 assertive 的外壳里；因此落进动作行的消息会被那个 polite 行播报，而它周围的外壳已经在抢占注意。
- 跨源掩码的脚本错误是刻意忽略的；不为它播报任何东西，控制台得到一行警告。
- 上报是第一个错误胜出，所以一连串连锁错误不会灌进那个 assertive 区域：每个事件里卡片只被举起一次。

## 相关组件

- [ErrorLanding](./error-landing.md)——接管里的那张卡片。
- [ErrorBoundary](./error-boundary.md)——逐子树的护栏，用于不该赔上整页的错误。
- [JsonTree](./json-tree.md)——原始详情窗格里的查看器。
