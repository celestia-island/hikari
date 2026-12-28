# 软导航:全家族唯一路由上下文

一次站内跳转要么原地换掉页面,要么就是一次整页导航——而任何失败都必须落到
整页导航上,绝不落在一张死页面上。全家族只有**一个**软导航上下文:hikari 的
`runtime/softNavigation.ts`。每个想要无白闪跳转的 MPA 宿主——今天是 lagrange
文档壳,将来任何宿主 runtime——装上它、接两个回调,绝不各写一份私有的
fetch/swap/回退序列。

## 回退阶梯

软导航只是优化,绝不是正确性的依赖。任何失败都落到整页浏览器导航(朴素 MPA
路径)上:

- **安装之前**——宿主启动前的编程式 `navigateTo` 走 `location.assign`。
- **闸门**——不是同源文档的 URL(跨源、非 `.html`)在自己的闸门处走朴素
  导航。
- **fetch/parse 失败**——旧页面还活着;`location.assign` 重新导航。
- **拆除之后换页失败**(shell 挂载点消失、抛错的 update 回调重试也失败)——
  `location.assign` 是诚实的出口:目标页面自己的启动恢复随后在一个全新
  文档上运行。
- **换页之后挂载失败**——同样 `location.assign`。旧行为(记日志然后继续)
  留下的是「URL 已前进,页面已死」:启动契约已在一个再也满足不了它的文档上
  跑过,而且永远不会有人来恢复。重新加载会重跑整份契约。

## 提交次序承重

在 View Transition 之下,update 回调——因而是 DOM 换页——是**延后**的。在
`updateCallbackDone` 落定之前就 push history 并重跑宿主的 mount,水合的是
**旧**标记:读者看到的是新内容却什么都没接上,严格劣于这个 router 要消除的
白闪。流水线在 `pushState` + `rerun` **之前**等待 `updateCallbackDone`
(在真实 Chromium 中实测;这个缺陷在 lagrange #224 里躲过了六轮全绿的复审,
因为 happy-dom 没有 View Transition)。

一个**已 resolve** 的 `updateCallbackDone` 说的是「回调跑过了」,不是「换页
落地了」——shell 消失会让换页在一个完全 resolve 的 transition 里返回 false。
回调的判词穿过 await 传出来,失败的提交换手给回退阶梯。

## 唯一上下文

`installSoftNavigation(host, options)` 每页安装一次流水线(第二次安装是
no-op——会发出警告并保留第一个注册的宿主):

- `applyPayload(payload)` / `applyMarkup(markup)` —— 两个换页写入器(真实
  宿主把 payload 与 markup 放在不同的节点里)。返回 false 报告节点消失;
  router 走回退,而不是原地咽下这个失败。
- `unmountPage()` —— 在任何 markup 写入**之前**拆掉即将离开的页面的活 app。
- `rerun()` —— 让换好的文档活起来。rejection 走回退阶梯。
- `select(doc)` —— 可选;从取回的文档里抽出那几块。默认读
  `#lagrange-page-data`(payload)与 `#app`(markup)——即文档壳的形状。
- `applyMeta(doc)` —— 可选;默认从取回的文档写入 `document.title`、
  `<html lang>` 与 meta description。一次软导航如果把旧页面的标签页标题和
  语言落在后面,就是缺陷(lagrange #224 的残留,本默认值将其关闭)。
- `onPush()` —— 可选;默认在全新导航时把视口滚到顶部(后退/前进条目经浏览器
  的 `scrollRestoration` 恢复各自的滚动位置)。
- `options.documentSuffix` —— 可软导航的 pathname 后缀,默认 `".html"`。

`navigateTo(href)` 是编程式入口(侧栏链接、locale 选择器):安装之前走
`location.assign`;安装之后跑与点击相同的流水线。拦截排除修饰键点击、
非主按钮、`target` != `_self`、`download` 链接、**任何带 fragment 的目标**
(pushState 提交无法触发锚点滚动——浏览器的 hash-jump 只在真实导航上运行,
所以 fragment 链接走全页导航,由它原生处理滚动),以及跨源 /
非文档的 href。

流水线在安装时向 runtime registry(`readHkRuntime("softNavigation")`)自报,
并在每次软导航与每次整页导航回退时打脉冲,因此现场出现次数可计数。

## 一个可运行的例子

默认形状是导出的,宿主可以直接复用,不必重写一遍文档壳的选择器。卡片在挂载时解析
一份小样本,并把 `defaultSelect` 抽出的东西展示出来:来自 `#lagrange-page-data` 的
payload JSON,以及 `#app` 内的 markup。

```hikari tsx
import { onMounted, ref } from "vue";
import { defaultSelect } from "@celestia-island/hikari/runtime";

const sampleHtml = `<!doctype html>
<html lang="en">
  <head><title>Components — Button</title></head>
  <body>
    <script id="lagrange-page-data" type="application/json">{"page":"button"}</script>
    <div id="app"><main>Button page body</main></div>
  </body>
</html>`;

export default {
  setup() {
    const payload = ref<string | null>(null);
    const markup = ref<string | null>(null);

    onMounted(() => {
      const doc = new DOMParser().parseFromString(sampleHtml, "text/html");
      const selected = defaultSelect(doc);
      payload.value = selected ? selected.payload : null;
      markup.value = selected ? selected.markup : null;
    });

    return () => (
      <div style={{ display: "grid", gap: "8px" }}>
        <p>{`payload: ${payload.value ?? "not read yet"}`}</p>
        <p>{`markup: ${markup.value ?? "not read yet"}`}</p>
      </div>
    );
  },
};
```

缺少任一节点时 `defaultSelect` 返回 `null`,流水线把它当作「这个宿主渲染不了该页」,
交回整页导航的回退阶梯。`doc` 参数是流水线已经 fetch 好的目标文档——回调自己从不
发起请求。

文档壳在引导时已装好流水线;活卡片绝不能再调用 `installSoftNavigation`(第二次安装
会告警并保留第一个宿主)。`navigateTo` 是已安装外壳暴露的编程式入口,下面的按钮
就用文档壳自己的安装来原地跳转到另一页。

```hikari tsx
import { navigateTo } from "@celestia-island/hikari/runtime";

export default () => (
  <div style={{ display: "grid", gap: "8px" }}>
    <button
      type="button"
      onClick={() => { void navigateTo("../components/button.html"); }}
    >
      Open the Button page through soft navigation
    </button>
    <p>Clicking leaves this page without a white flash; the docs shell swaps it in place.</p>
  </div>
);
```

点击确实会离开本页:文档壳已经装好上下文,所以 `navigateTo` 走它的 fetch、换页与
提交次序,而不是直接赋 `location`。在尚未安装路由器的宿主里,同一个调用退回
`location.assign`——上面回退阶梯的第一级。

## 谁消费它

- **lagrange 文档壳** —— 把 `applyPayload`/`applyMarkup` 接到它的
  `#lagrange-page-data` script 标签与 `#app` 挂载点,把 `rerun` 接到它的
  页面 setup,并为侧栏与 locale 选择器 import `navigateTo`。它自身不持有
  任何 fetch/swap 代码。
- **将来任何 MPA 宿主** —— import 同一个模块级流水线,即持有同一条回退
  阶梯、同一个提交次序、同一道拦截闸门。

## 什么不属于这里

宿主为站内跳转自行 import `fetch` + `innerHTML` 换页 + `history.pushState`,
就是 router 的一次分叉:重新学一遍 runtime 已处理的 VT 次序、陈旧导航丢弃
以及回退阶梯,并且每多一个调用者就把死页面缺陷重新武装一次。例外是根本
够不到 bundle 的宿主边界——而那种情况也必须大声复制契约本身。

## 相关页面

- [概览](./overview.md) —— 本节地图与引导顺序清单。
- [剪贴板:全家族唯一上下文](./clipboard.md) —— 同一波迁入的姊妹 MPA 上下文。
- [面部外壳](../components/face-shell.md) —— 宿主 select 要换页的外壳挂载点。
- [页面骨架：动作区语法](../design/page-chrome.md) —— 软导航必须保持一致的界面骨架。
