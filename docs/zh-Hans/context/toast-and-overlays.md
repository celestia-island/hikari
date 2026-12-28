# 提示与弹层：反馈上下文

反馈家族是四个共享同一份账本、同一份堆叠注册表的模块级上下文：toast store、
阻塞提示门、紧急警告带与通知中心账本记录展示过什么，弹层管理器与 overlay 注册表
决定每个弹层如何堆叠与关闭。宿主把每个视觉半件挂载一次，再全部通过导出的函数驱动；
没有一个表面持有堆叠、层叠次序或账本的私有副本。

## toast 家族

`useToast()` 返回响应式的槽位列表 `toasts`，以及 `show`、`error`、`success`、`warning`、
`info`、`loading` 与 `remove`。推送按类型（或按显式 `key`）聚合进同一个槽位，每槽上限
五条堆叠消息，相邻完全相同的消息会折叠，并重启自动关闭计时（`TOAST_DURATION`：
error 与 warning 30 秒，success 与 info 3 秒，loading 永不；计时器跑在 `cronBus`（`scheduleCronAfter`）上）。
error 与 warning 槽位默认入账；`copyable`、`action` 与 `journal` 是逐槽属性。
`useBlockingToast()` 返回 `queue` 与 `show`；`showBlockingToast(message, options)` 在确认时
resolve `true`，取消或超时时 resolve `false`，`resolveBlockingToast(id, value)` 与
`clearBlockingToasts()` 结清待决提示。`useEmergencyAlert()` 返回 `alerts`、`raise`、
`clear` 与 `snooze`；`raiseEmergencyAlert({ id, severity, title, ... })` 原地重报且不复活
snooze，被 snooze 的 id 持久化在 sessionStorage。`useNotificationCenter()` 返回账本
（`entries`、`record`、`setState`、`forget`、`markAllRead`、`reset`）；它在 sessionStorage
里保留 100 条，而打开铃铛本身就是已读回执。三个视觉半件是 `HToast`、`HBlockingToast`
与 `HEmergencyAlert`；各自在壳层挂载一次。通知的设计（什么入账、留存、重放与摆放）在
[通知中心：关闭语法](../design/notification-center.md)；本页只陈述 API 形状。

## 弹层与弹窗上下文

- **弹层管理器** —— `usePopupManager()` 返回 `registry`（只读 map）、
  `register(kind, locksScroll?, title?, blocking?, requestClose?)`（返回
  `{ id, zIndex }`）、`setTitle`、`setBlocking`、`unregister`、`closeAbove`。层级分带
  来自 `POPUP_Z_BANDS`，步进 `POPUP_Z_STEP`；派生 ref `hasLiveWindow` 与 `topWindowZ` 是
  拨号盘 chrome 读取的对象，管理器在窗口存活期间往 `<html>` 写 `data-hk-window-open`。
- **overlay 注册表** —— `useOverlay({ name, group?, onCloseRequested? })` 返回
  `{ isOpen, open, close, toggle, onUpdate }` 并在打开期间登记；`closeAll()` 关闭每个已登记
  表面，`isOverlayOpen(name)` 查询它们。条目按实例键控，所以两个同名下拉不会互相覆盖。
- **overlay 根与 popup 边界** —— Teleport 的目标是 `ensureOverlayRoot()`
  （`OVERLAY_ROOT_SELECTOR`、`OVERLAY_Z`）；HUD 层走 `#hk-hud-root`。来自 `/runtime` 的
  `configurePopupInsets({ top, right, bottom, left } | null)` 收缩 JS 定位弹层可占用的
  区域，镜像 `--hk-popup-inset-*` 并喂给 `popupViewportRect()`。
- **全局弹层单例** —— `HkPopupSelect` 是模块级唯一活动实例；`isAnyPopupOpen()` 与
  `closeAllPopups()` 查询并关闭它。
- **Messaging** —— `useMessaging()`、`registerTransport(transport)` 与 `registerNativeBridge()`
  把反馈路由到内建 `toast` 与 `browser` 传输以及宿主注册的传输；toast 传输经 toast store
  推送。
- **屏幕标识与进度弹窗** —— `showScreenIdentify({ number, name?, durationMs? })` 与
  `useScreenIdentify()` 驱动 `HkScreenIdentifyHost`；来自 `/runtime` 的
  `showProgressDialog({ title })` 返回 `HkProgressDialog` 用的句柄。两者都向运行时注册表
  自报。

## 一个可运行的例子：toast、账本与铃铛

卡片推送一条 error toast（默认入账）、一条 success toast（不入账）与一条宿主入账条目，
再挂上 toast 栈与铃铛。error toast 与宿主条目会出现在铃铛里；success toast 不会。

```hikari tsx
import { ref } from "vue";
import { HNotificationBell, HToast, recordNotification, useToast } from "@celestia-island/hikari";

export default {
  setup() {
    const toast = useToast();
    const uploads = ref(0);

    function pushError() {
      uploads.value += 1;
      toast.error(`Upload failed: 504 from storage (${uploads.value})`);
    }

    function pushSuccess() {
      toast.success("Config saved");
    }

    function recordEntry() {
      recordNotification({
        id: "docs-demo:quota",
        kind: "custom",
        tone: "warning",
        title: "Quota almost spent",
        code: "QUOTA_80",
        detail: "82% of the monthly quota is used.",
      });
    }

    return () => (
      <div style={{ display: "grid", gap: "8px", justifyContent: "start" }}>
        <button type="button" onClick={pushError}>Push an error toast</button>
        <button type="button" onClick={pushSuccess}>Push a success toast</button>
        <button type="button" onClick={recordEntry}>Record a journal entry</button>
        <HToast />
        <div style={{ display: "flex", justifyContent: "flex-end" }}>
          <HNotificationBell />
        </div>
      </div>
    );
  },
};
```

error 与那条记录落在铃铛里；success toast 只活在角落栈里三秒。按 error 上的复制按钮会
经剪贴板 hub 写入，而打开铃铛会把每个条目标为已读，不重放任何东西。

## 一个可运行的例子：弹层管理器里的模态框

模态框在打开期间自行向弹层管理器登记，下面的派生 ref 读取实时堆叠：`hasLiveWindow` 翻为
true，`topWindowZ` 报出窗口所占的层级槽位。卡片绝不自己调用 `usePopupManager().register`
——`HModal` 拥有这条登记。

```hikari tsx
import { ref } from "vue";
import { HModal, hasLiveWindow, topWindowZ } from "@celestia-island/hikari";

export default {
  setup() {
    const open = ref(false);
    return () => (
      <div style={{ display: "grid", gap: "8px", justifyContent: "start" }}>
        <button type="button" onClick={() => { open.value = true; }}>Open the modal</button>
        <p>{`hasLiveWindow=${String(hasLiveWindow.value)} topWindowZ=${String(topWindowZ.value)}`}</p>
        <HModal
          modelValue={open.value}
          title="Demo modal"
          onUpdate:modelValue={(value: boolean) => { open.value = value; }}
        >
          <p>This window is registered in the popup manager while it is open.</p>
        </HModal>
      </div>
    );
  },
};
```

打开模态框会登记一个窗口条目；那一行翻为 `hasLiveWindow=true`，`topWindowZ` 报出它的
槽位。用 ✕、遮罩或 Escape 关闭后条目移除，那一行回到 `false` 与 `null`。

## Rust 侧：use_toast 与 Toast

Rust 镜像是 thread-local 的 toast store：`use_toast()` 返回可复制的 `ToastStore` 句柄，
带 `success`、`error`、`warning`、`info`、`loading`、`show`、`push`、`remove`、`slots`、
`displayed_message` 与 `clear`；`Toast { on_copy }` 渲染整个栈，`ToastItemView` 渲染单个
槽位。下面的 fence 推送两条消息并原地渲染这个栈——一个 error 槽位与一个 success 槽位。

```hikari rust
let toast = use_toast();
toast.error("Upload failed: 504 from storage");
toast.success("Config saved");
rsx! {
    Toast {}
}
```

> **Rust 差异，已在源码中声明。** Rust `Toast` 原地渲染（`.hk-toast-container` 是
> `position: fixed`，因此逃出布局）并失去 overlay 根的堆叠栅栏；crate 不暴露剪贴板操作，
> 所以 `on_copy` 是宿主提供的 `Callback<String>`，而不是内建复制按钮。通知账本、紧急
> 警告、overlay 与弹层上下文、popup 边界与 messaging 在组件 crate 里没有 Rust 镜像。

## 什么不属于这里

本页拥有反馈与弹层上下文的 API 形状；通知的设计语法、留存与摆放规则在
[通知中心：关闭语法](../design/notification-center.md)，每个表面的 props 与 slots 在自己的
组件页上。宿主不要为已经自行登记的组件调用 `usePopupManager().register`，不要挂第二个
`<HToast />`，也不要只想关自己的弹层时调用 `closeAll()`——`closeAll()` 是全局紧急出口。

## 相关页面

- [通知中心：关闭语法](../design/notification-center.md) —— 通知账本的设计唯一家。
- [轻提示](../components/toast.md) —— 这些卡片旁边的瞬时栈。
- [阻塞提示](../components/blocking-toast.md) —— 流程阻塞门。
- [紧急告警](../components/emergency-alert.md) —— 全屏接管。
- [对话框](../components/modal.md) —— 弹层管理器会堆叠的窗口表面之一。
- [浮动层](../components/floating-layer.md) —— 读取注册表并以正确深度渲染弹层的组件。
