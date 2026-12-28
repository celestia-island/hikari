# 超链接：全家族唯一协调器

hikari 内的一次链接激活不会直接调用 `window.open` 或赋值 `location.href`：它先对 href 分类，
交给宿主解析，再送入唯一的环境感知打开器——这个模块级协调器。浏览器面把外部 URL 开在
新标签页，把 `mailto:`/`tel:`/其他 scheme 交给操作系统；原生壳把外部 URL 交给系统浏览器，
并且拒绝把 webview 导航到自己的应用源。家族内每个锚点表面都走这一个入口。

## 上下文

`openHyperlink(href, opts?)` 是唯一入口：`classifyHyperlink(href)` 返回 `external`、`mailto`、
`tel`、`internal` 或 `other` 之一；`useHyperlinkCoordinator()` 返回带宿主覆盖或内建默认值的
活动 `{ resolve, open }` 配对；然后打开器运行。函数兑现为实际打开的 URL（或 `null`，表示这次
激活被吞掉——宿主解析器返回 null、壳内同源内部链接被拒、危险 scheme，或打开器失败）。默认
解析器原样返回 href；`provideHyperlinkCoordinator(coordinator | null)` 在引导时注册宿主一半，
传 `null` 把它重置为默认值。

分类保持严格：任何没有显式 scheme 的东西（`#section`、相对路径或根路径）都是 `internal`；
`http`/`https` 是 `external`；`mailto` 与 `tel` 各有其类；其他 scheme 一律是 `other`，因此自定义
协议（`vscode:`、`zoommtg:` 等）能到达操作系统处理器。打开器在任何导航之前就在这个唯一入口
上执行危险 scheme 黑名单——可执行脚本的 scheme，包括混淆拼写，永远不会到达宿主提供的 `open`
——回答这项检查的谓词是模块内部的（`isDangerousHref` 不在 barrel 中导出）。
`openExternalHyperlink(url)` 是原生壳打开器：它依次尝试文档化的 `__TAURI__` opener、旧版 shell
桥、`plugin:opener|open_url` IPC，最后回退到 `window.open`。

一次激活携带可选的 `source`（`markdown`、`about`，或缺省的 `host`）与可选的透明
`linkContext` 标签。宿主解析器用标签限定解析范围：chest 把它 vendored 的协议文档标为
`protocol`，把其中的相对链接解析到文档站，其余链接原样不动。宿主一半是引导期注册，不是
组件的职责，所以它放在普通 `ts` 块里，而不是活卡片：

```ts
import { provideHyperlinkCoordinator } from "@celestia-island/hikari";

provideHyperlinkCoordinator({
  resolve(info) {
    if (info.linkContext === "protocol") {
      return new URL(info.href, "https://docs.celestia.world/meta/").href;
    }
    return info.href;
  },
});
```

解析器返回要打开的 URL，或返回 `null` 吞掉这次激活；可选的 `open(url, info)` 一半替换打开器
本身，false 判决或抛出的错误会作为被拒链接上报。下面的演示卡片绝不调用这项注册：它作用于
整个页面，属于宿主引导。

## 一个可运行的例子：分类 href

卡片用纯函数 `classifyHyperlink` 分类五个样本 href，并提供一个活的打开按钮。按钮调用
`openHyperlink("https://example.com")`，走协调器内建的浏览器打开器开一个新标签页，并在状态行
报出它交付的 URL；卡片本身绝不离开当前页面。

```hikari tsx
import { ref } from "vue";
import { classifyHyperlink, openHyperlink } from "@celestia-island/hikari";

const samples = [
  "https://example.com/docs",
  "mailto:help@example.com",
  "tel:+12025550123",
  "./scroll.html",
  "vscode://file/example",
];

export default {
  setup() {
    const opened = ref<string | null>(null);

    function open() {
      void openHyperlink("https://example.com").then((url) => {
        opened.value = url;
      });
    }

    return () => (
      <div style={{ display: "grid", gap: "8px" }}>
        <table>
          <thead>
            <tr>
              <th>href</th>
              <th>kind</th>
            </tr>
          </thead>
          <tbody>
            {samples.map((href) => (
              <tr key={href}>
                <td>{href}</td>
                <td>{classifyHyperlink(href)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <button type="button" onClick={open}>Open https://example.com through the coordinator</button>
        <p>{`opened: ${opened.value ?? "nothing opened yet"}`}</p>
      </div>
    );
  },
};
```

`classifyHyperlink` 是纯函数，所以表格每次渲染都重新计算而没有副作用；按钮是唯一的活打开器，
它在新浏览器标签页里打开 `https://example.com`。当协调器报告已交付打开器时 `opened` 显示该
URL，浏览器拒绝弹窗时则停在占位文字上。

## 谁消费它

- **`HkAboutModal`** —— 它的锚点调用 `openHyperlink(href, { source: "about" })`，让环境而不是
  webview 选择目的地。
- **`HkMarkdownRenderer`** —— 它的委托点击处理调用
  `openHyperlink(href, { source: "markdown", linkContext })`；`linkContext` prop 标记渲染出的锚点，
  chest 的协议对话框传入 `protocol`。
- **chest 的宿主服务** —— `services/hyperlinkCoordinator.ts` 通过
  `provideHyperlinkCoordinator({ resolve })` 为带 `protocol` 标签的链接注册解析器，并把命令式
  外部链接交给 `openHyperlink`。
- **原生壳** —— 默认打开器把外部 URL 交给 `openExternalHyperlink`，后者在 `window.open` 之前
  依次尝试 Tauri opener 桥。

## 什么不属于这里

组件或宿主直接调用 `window.open` 或赋值 `location.href` 就是协调器的一次分叉：它绕开分类、
危险 scheme 检查与原生壳的同源拒绝，并把登录窗口 404 缺陷重新放出来。需要不同目的地的宿主
在引导时注册一次 `resolve`/`open`，而不是从组件里调用 `provideHyperlinkCoordinator`——协调器
是页面级单例，第二次注册会静默替换第一次。

本页拥有运行时协调器；锚点表面的 props 与 slots 在各自的组件页上。`isDangerousHref` 是
模块内部的，不是公开 barrel 导出，所以本页只按行为记录它，而不是作为可 import 的 API。超链接
协调器没有 Rust 镜像，所以这里不提供 Rust fence。

## 相关页面

- [关于对话框](../components/about-modal.md) —— 以 `source: "about"` 调用协调器的锚点表面。
- [Markdown 渲染器](../components/markdown-renderer.md) —— 带 `linkContext` prop 的委托点击
  表面。
- [协议对话框](../components/protocol-modal.md) —— 宿主把其链接标为 `protocol` 的协议文档
  对话框。
- [提示与弹层：反馈上下文](./toast-and-overlays.md) —— 姊妹反馈上下文。
- [概览](./overview.md) —— 本节索引与引导顺序清单。
