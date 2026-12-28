# 帧总线与计时总线：共享调度器

hikari 的运动与周期性工作跑在共享的模块级上下文上，而不是各自私有的
`requestAnimationFrame` 循环与 `setInterval` 计时器：动画帧总线调度所有由帧驱动的表面，
它的 CSS 动画注册商在旁边拨动纯 CSS 动画开关，cron 总线承载一次性与重复计时器，
可见性感知的轮询总线在页面隐藏时暂停数据轮询。页面生命周期上下文则是它们以及其他
观察者读取 `visible` 与 `online` 的唯一来源。本页拥有这些调度器的运行时形状；动画库
及其预设见[动画系统](../guides/01-animation-system.md)与[动画](../system/animation.md)。

## 帧总线

`onFrame(callback, priority?)` 注册一个每帧接收 `FrameContext`（`delta`、`elapsed`、
`now`）的回调，并返回带 `disconnect()` 的 `AnimationHandle`。三个档位共享同一个 rAF
循环：`sync` 每帧运行且为默认；`normal` 按约 30 fps 的预算运行；`idle` 按约 0.5 fps
的预算运行，用于低成本后台采样。每个档位的 delta 都度量该回调自身的经过时间，
`normal`/`idle` 还经过钳制，所以一次卡顿只会停住运动而不是把它瞬移；`origin` 与
`prev` 只在总线有工作时推进，空闲间隔永远不会变成一记巨大的 delta。

`onceFrame(callback)` 在下一帧运行一次。`scheduleFrame(callback)` 返回带 disconnect 的
同款一次性句柄；`scheduleEvery(callback, intervalMs)` 与 `scheduleAfter(callback, delayMs)`
跑在同一个 rAF 时钟上（所以标签页隐藏时会暂停，也会被 reduced motion 停住）；
`reportTransition(durationMs)` 让总线在无人拥有的过渡期间保持唤醒。`setReducedMotion(flag)`
停住每个帧回调并在同一调用里重申 CSS 动画开关；`isAnimationParked()` 回答帧是否还能
到达；`notifyScrollStart()` 在滚动稳定期间压住 `normal` 回调。`onFrame` 不是私有循环：
需要逐帧回调的组件要么加入这条总线，要么把状态留在组件作用域的动画 composable 里。

## 计时器、页面生命周期与 CSS 动画开关

cron 总线是裸计时器面：`scheduleCron(cb, intervalMs)` 与 `scheduleCronAfter(cb, delayMs)`
返回带 `disconnect()` 的句柄，包装 `setInterval`/`setTimeout`，没有帧时钟也没有可见性
暂停。它服务于 toast 自动消失这类 cron 级调用方，除了存活之外不提供可检视状态。轮询
总线是数据轮询面：`scheduleInterval(cb, intervalMs)`（下限 16 ms）与
`scheduleIntervalAfter(cb, delayMs)` 在 `document.hidden` 时暂停槽位，隐藏期间到期的
日程在回到可见时立即触发一次（追赶）然后继续节奏——而且这是数据不是动画，reduced
motion 不会停住它们。抛错的轮询回调会被上报并丢掉自己的槽位，而不会带倒整套共享机制。

页面生命周期上下文是这套机制底下的唯一订阅源：`usePageLifecycle()` 返回只读的
`visible` 与 `online` ref，`onPageLifecycle(listener)` 为无框架回调返回退订函数，
`pageLifecycleState()` 是命令式快照探针。针对 `visibilitychange`、`online` 与
`offline` 的一副惰性监听器把状态扇出给每个消费者；SSR 读取默认值，从不安装监听器。

CSS 动画注册商为关键帧动画补足帧总线：`listCssAnimations()` 返回按名称排序的已注册
`name`/`infinite` 条目，`isCssAnimationsEnabled()` 读取 `html[data-css-animations]`，
`setCssAnimationsEnabled(enabled)` 拨动它。`setReducedMotion(true)` 会调用同一开关，因此
帧调度器与纯 CSS 动画一起停住；`useReducedMotion(getUserPref?)` 引导 latch 是把系统偏好
接进两边并切换 `<html>` 上 `reduce-motion` 类的唯一一次性助手。自行按偏好开关动画的
组件改用按查询共享的 `useMediaQuery` 订阅。`composables/useAnimationLoop` 是只经子路径
暴露的旧 rAF 循环（`onAnimationFrame`/`useAnimationLoop`），库内没有调用方；它不是第二个
公开调度器——新回调加入本总线。

## 一个可运行的例子：帧计数

卡片用 `normal` 档订阅帧总线，安排一次 `onceFrame` 与一次 `scheduleFrame`，并在卸载时
断开每个句柄；`elapsed` 来自总线自己的时钟，不是本地计时器。默认档是 `sync`；`normal`
让卡片保持轻量，同时帧计数仍然实时。

```hikari tsx
import { onMounted, onUnmounted, ref } from "vue";
import { onceFrame, onFrame, scheduleFrame, type AnimationHandle } from "@celestia-island/hikari";

export default {
  setup() {
    const frames = ref(0);
    const elapsed = ref(0);
    const onceTicks = ref(0);
    const scheduledTicks = ref(0);
    let frameHandle: AnimationHandle | null = null;
    let scheduledHandle: AnimationHandle | null = null;

    onMounted(() => {
      frameHandle = onFrame((ctx) => {
        frames.value += 1;
        elapsed.value = ctx.elapsed;
      }, "normal");
      onceFrame(() => {
        onceTicks.value += 1;
      });
      scheduledHandle = scheduleFrame(() => {
        scheduledTicks.value += 1;
      });
    });
    onUnmounted(() => {
      frameHandle?.disconnect();
      scheduledHandle?.disconnect();
    });

    return () => (
      <div style={{ display: "grid", gap: "8px" }}>
        <p>{`frames=${frames.value} elapsed=${elapsed.value.toFixed(2)}s`}</p>
        <p>{`onceFrame=${onceTicks.value} scheduleFrame=${scheduledTicks.value}`}</p>
      </div>
    );
  },
};
```

卡片在挂载期间每秒约跳动三十次，在区块卸载的那一刻停止：既没有要清理的计时器，也没有
留在总线上的回调。打开 reduced motion 时，计数会和页面上其他帧回调一起停住。

## 一个可运行的例子：轮询、计时器与生命周期

第二张卡片组合了可见性感知的轮询总线、一个 cron 一次性计时器与共享生命周期 ref。标签
页隐藏时 tick 计数暂停、回到可见时追赶，而 `scheduleCronAfter` 的倒计时跑在裸计时器上；
状态行读取停泊标志、CSS 动画开关与已注册动画数量，但不改动它们中的任何一个。

```hikari tsx
import { onMounted, onUnmounted, ref } from "vue";
import {
  isAnimationParked,
  isCssAnimationsEnabled,
  listCssAnimations,
  scheduleCronAfter,
  scheduleInterval,
  usePageLifecycle,
  type CronHandle,
  type IntervalHandle,
} from "@celestia-island/hikari";

export default {
  setup() {
    const { visible, online } = usePageLifecycle();
    const ticks = ref(0);
    const delayed = ref(0);
    let timer: IntervalHandle | null = null;
    let late: CronHandle | null = null;

    onMounted(() => {
      timer = scheduleInterval(() => {
        ticks.value += 1;
      }, 1000);
      late = scheduleCronAfter(() => {
        delayed.value += 1;
      }, 1500);
    });
    onUnmounted(() => {
      timer?.disconnect();
      late?.disconnect();
    });

    return () => (
      <div style={{ display: "grid", gap: "8px" }}>
        <p>{`visible=${String(visible.value)} online=${String(online.value)}`}</p>
        <p>{`interval ticks=${ticks.value} cron after=${delayed.value}`}</p>
        <p>
          {`parked=${String(isAnimationParked())} css=${String(isCssAnimationsEnabled())} registered=${listCssAnimations().length}`}
        </p>
      </div>
    );
  },
};
```

浏览器一发出生命周期事件，`visible` 与 `online` 就重渲染卡片；卸载时的 `disconnect()`
把两个槽位从各自总线移除。这一行从不调用 `setReducedMotion` 或 `setCssAnimationsEnabled`；
那些是宿主引导拥有的全局开关。

## 谁消费它

- **帧驱动的组件与 composable** —— `HkMediaVisualizer`、`HkSerpentineUnlock`、
  `HkPasswordSurface`、`HkSettingsDialog`、`HkScrollContainer`、`HkWindowedItem`、
  `HkTable`、`HkPopover`、`HkModal`、`HkWaterfall` 与 `HkStepFlow`，以及 `useApproachEnd`、
  `useOverlayScrollbar`、`useSizeMorph`、`useReportedTransition`，读取帧总线
  （`onFrame`、`onceFrame`、`scheduleFrame`、`reportTransition`）。
- **主题家族的帧总线消费者** —— `useBackgroundLuminance` 在 `idle` 档采样，
  `wallpaperShaderRenderer` 在 `normal` 档渲染；`Minimap3DEngine` 的宿主契约把
  `addPostRender` 接到 `onFrame`。
- **计时器消费者** —— toast store 的自动消失使用 `scheduleCronAfter`；覆盖滚动条、上报
  过渡与主题时钟使用 `scheduleCronAfter` 与 `scheduleInterval`；`useAutoRefresh`、
  `useWallpaper` 与 `HkPasswordSurface` 通过 `scheduleInterval` 轮询，因此每个已连接表面
  在标签页隐藏时停止轮询。
- **生命周期消费者** —— `intervalBus` 通过 `onPageLifecycle` 订阅；chest 再导出该上下文，
  宿主表面可读取 `usePageLifecycle`、`onPageLifecycle` 与 `pageLifecycleState`。
- **运行时注册表** —— 帧总线、cron 总线、轮询总线与页面生命周期以 `animationBus`、
  `cronBus`、`intervalBus`、`pageLifecycle` 自报（`readHkRuntime`）；帧总线暴露实时档位
  计数与 `writeHkRuntime("animationBus", { type: "setReducedMotion", value })` 操作。

## 什么不属于这里

新造一个私有 `requestAnimationFrame` 循环或 `setInterval` 就是这些上下文的一次分叉：它要
重新学一遍档位节流、reduced-motion 停泊、隐藏标签页暂停与清理纪律。数据轮询属于
`scheduleInterval`，绝不属于 `scheduleEvery`（会被 reduced motion 停住），也不属于裸 cron
计时器（会在隐藏标签页里继续触发）。动画 API 与预设属于
[动画系统](../guides/01-animation-system.md)与[动画](../system/animation.md)；本页只陈述共享
调度器的形状。这些总线没有 Rust 镜像：`hikari-animation` 的 `AnimationProvider` 是另一套
API，而且围栏工作区不依赖它，所以这里不提供 Rust fence。

## 相关页面

- [动画系统](../guides/01-animation-system.md) —— 动画指南与预设。
- [动画](../system/animation.md) —— Rust 动画系统。
- [过渡容器](../components/transition-container.md) —— 以共享过渡预算与 CSS 动画开关工作的
  组件表面。
- [壁纸背景](../components/wallpaper-backdrop.md) —— 在 `idle` 档采样的壁纸层。
- [轻提示](../components/toast.md) —— 自动消失走 `cronBus` 的 toast 栈。
- [滚动：一个作用域，一个仲裁者](./scroll.md) —— 使用 `notifyScrollStart` 的滚动上下文。
