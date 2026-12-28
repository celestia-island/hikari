# 剪贴板:全家族唯一上下文

一次剪贴板写入要么落了,要么没落——反馈必须如实说。全家族只有**一个**剪贴板
上下文:hikari 的 clipboard hub。所有复制路径——Vue hooks、DOM 委托的文档壳、
内嵌 runtime——都经它写入、共享它的历史,绝不各写一份私有的
`navigator.clipboard` / `execCommand` 序列。

## 诚实写入契约

写入只在**可证实落地**时报告成功:

- `navigator.clipboard.writeText` 必须等待;promise 兑现即浏览器亲口承认
  剪贴板此刻已持有该文本。
- 非 secure context 时走 textarea + `execCommand("copy")` 回退,并且
  `execCommand` 返回的 FALSE 就要按失败读。

这条契约要消灭、且永不回潮的缺陷:fire-and-forget 写入——什么都不等待、
直接返回 true(`writeText(text).catch(() => {}); return true`);以及无视
falsy 返回值的回退。两者都真实上线过——lagrange 的 `lagrangeCopy` 曾对被拒
写入报了几个月的成功,hikari 自己的回退在 #409 之前同样如此。给一个从未
改变的剪贴板弹「已复制」toast,是读者会据以行动的谎言,禁止再上线。

同步 bool 的边界:签名带不走后续结果的槽位(tairitsu 边界上的
`ClipboardOps::copy_to_clipboard -> bool`)对异步写入无法诚实——那里
`true` 的含义只能是「已交给浏览器」,且槽位文档必须写明。新契约一律取
异步形态。

## 唯一上下文

`getClipboardHub()` 是 bundle 内所有调用者共享的模块级单例:

- `copy(text, { source, record })` —— 唯一写入序列,附带逐次调用的历史选项。
- `history()` —— 已确认的写入,最新在前:环形缓冲(默认 50)存
  `{ text, at, source }`。相邻重复折叠(最新时间戳胜出);失败的写入
  绝不入账。
- `configureClipboardHub({ historyLimit, recordHistory })` —— 全页旋钮。
  `recordHistory: false` 整体关掉记录:剪贴板内容敏感到不值得留在内存的
  页面,不该让每个写入者各自拍板。
  `historyLimit` 设 0 是同一意义的全局开关——逐次调用的 `record: true`
  无法绕过它。
- `subscribe(listener)` —— 每次确认写入与清空都收到通知,宿主想陈列
  「复制过什么」的界面无需轮询。
- `clearHistory()` —— 清空已记录的全部条目。
- `writeClipboardText(text)` —— 不碰历史的裸写入序列(导出给测试与少数确实不需要历史的调用方)。
- `clipboardHubConfig()` —— 当前生效配置的只读视图。

## 一个可运行的例子

hook 路径是每个 Vue 组件都在走的那条：`useClipboardWithToast` 包住
`useClipboard`,把写入委托给 hub,并按当前语言推送本地化的成功或失败
toast。下面的卡片复制一行文字;toast 会如实说明这次写入到底有没有落地。

```hikari tsx
import { ref } from "vue";
import { HToast, useClipboardWithToast, useToast } from "@celestia-island/hikari";

export default {
  setup() {
    const toast = useToast();
    const clipboard = useClipboardWithToast(toast);
    const copied = ref(false);

    async function write() {
      copied.value = await clipboard.copy("hikari copy contract", "Copied the sample line");
    }

    return () => (
      <div style={{ display: "grid", gap: "8px" }}>
        <button type="button" onClick={() => { void write(); }}>
          Copy the sample line
        </button>
        <p>{copied.value ? "The write landed." : "Nothing written yet."}</p>
        <HToast />
      </div>
    );
  },
};
```

卡片里没有任何地方直接碰 `navigator.clipboard` 或 `execCommand`:写入由 hub
执行、记入全页历史并通知订阅者。`useClipboardWithToast` 从
`hikari::clipboard.copied` 与 `hikari::clipboard.copyFailed` 取两条消息,
调用点没有覆盖它们时就用这两条。

非 Vue 消费者读的是同一个实例。下一张卡片订阅 `getClipboardHub()`,展示实时
历史与当前生效配置,但不改动任何一边;`clipboardHubConfig()` 是全页旋钮的
只读副本。

```hikari tsx
import { onMounted, onUnmounted, ref } from "vue";
import { clipboardHubConfig, getClipboardHub } from "@celestia-island/hikari";

export default {
  setup() {
    const hub = getClipboardHub();
    const config = clipboardHubConfig();
    const history = ref(hub.history());
    let unsubscribe: (() => void) | null = null;

    onMounted(() => {
      unsubscribe = hub.subscribe(() => {
        history.value = hub.history();
      });
    });
    onUnmounted(() => {
      unsubscribe?.();
    });

    return () => (
      <div style={{ display: "grid", gap: "8px" }}>
        <p>{`Recorded writes: ${history.value.length} / limit ${config.historyLimit}`}</p>
        <ul>
          {history.value.slice(0, 5).map((entry) => (
            <li key={`${entry.at}-${entry.text}`}>{`${entry.source ?? "unattributed"} — ${entry.text.slice(0, 24)}`}</li>
          ))}
        </ul>
      </div>
    );
  },
};
```

这份列表就是全页的环形缓冲,所以文档壳里其他卡片发生的复制也会出现在这里。
`history()` 返回已确认写入的快照,最新在前;返回 `false` 的写入绝不会在里面,
而 `clearHistory()`(宿主调用,不是本卡片)会清空全部。

## 谁消费它

- **Vue 宿主** —— `useClipboard` / `useClipboardWithToast` 内部委托给 hub;
  hooks 公开面不变,既有消费者零改动继承历史与诚实写入。
- **非 Vue 消费者** —— 直接 import `getClipboardHub`,即持有与页面每个
  Vue hook 相同的实例:一份历史、一条写入序列。(lagrange 文档壳的 DOM
  委托 handler 经 `useClipboardWithToast` hook 到达同一单例——hub 在其
  背后——宿主两条路都通。)
- **内嵌 vanilla runtime**(无法 import bundle 的 inline 脚本)—— 内嵌
  同一写入序列、同一契约,分叉在两端都写明(见 lagrange 的
  `src/comments/clipboard.ts`)。
- **右键菜单** —— `clipboardContextMenuDefault` 是剪贴板字段的模块级默认贡献
  者;见 [ContextMenuProvider](../components/context-menu-provider.md)。

## 什么不属于这里

宿主直接 import `navigator.clipboard.writeText` 或
`document.execCommand("copy")`,就是复制路径的一次分叉:重新学一遍 hub
已处理的浏览器怪癖、绕开历史,并且每多一个调用者就把假成功缺陷重新武装
一次。例外是根本够不到 bundle 的宿主边界(上面的内嵌 runtime 情形)——
而那种情况也必须大声复制契约本身。

## 相关页面

- [ContextMenuProvider](../components/context-menu-provider.md) —— 剪贴板的默认右键
  菜单贡献。
- [Toast](../components/toast.md) —— 复制反馈落入的渲染器。
- [可复制徽标](../components/copy-badge.md) —— 一个现成的复制控件,已经骑在本
  上下文上。
- [软导航:全家族唯一路由上下文](./soft-navigation.md) —— 同一波迁入本节的姊妹
  MPA 上下文。
