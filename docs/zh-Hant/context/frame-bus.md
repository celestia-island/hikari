# 幀匯流排與計時匯流排：共享排程器

hikari 的動態與週期性工作跑在共享的模組級上下文上，而不是各自私有的 `requestAnimationFrame`
迴圈與 `setInterval` 計時器：動畫幀匯流排排程每個由幀驅動的表面，它的 CSS 動畫註冊器在旁邊
撥動純 CSS 動畫開關，cron 匯流排承載一次性與重複計時器，而可見性感知的輪詢匯流排會在頁面
隱藏時暫停資料輪詢。頁面生命週期上下文則是它們與其他每個觀察者讀取 `visible` 與 `online`
的唯一來源。本頁擁有這些排程器的執行期形狀；動畫庫及其預設在
[動畫系統](../guides/01-animation-system.md) 與 [Animation 動畫系統](../system/animation.md)。

## 幀匯流排

`onFrame(callback, priority?)` 註冊一個每幀接收 `FrameContext`（`delta`、`elapsed`、`now`）的
回呼，並回傳一個帶 `disconnect()` 的 `AnimationHandle`。三個檔位共享同一個 rAF 迴圈：`sync`
每個動畫幀執行且為預設；`normal` 按約 30 fps 的預算執行；`idle` 按約 0.5 fps 的預算執行，
用於低成本的背景取樣。每個檔位的 delta 都度量該回呼自身的經過時間，`normal`／`idle` 還會
夾限，所以一次卡頓只會停住動態而不是把它瞬移；`origin` 與 `prev` 只在匯流排有工作時推進，
因此空閒間隔永遠不會變成一個巨大的 delta。

`onceFrame(callback)` 在下一幀執行一次。`scheduleFrame(callback)` 回傳同款一次性回呼的把手，
帶 disconnect；`scheduleEvery(callback, intervalMs)` 與 `scheduleAfter(callback, delayMs)` 跑在
同一個 rAF 時鐘上（所以分頁隱藏時會暫停，也會被 reduced motion 停泊），而
`reportTransition(durationMs)` 讓匯流排在無人擁有的過渡期間保持清醒。
`setReducedMotion(flag)` 一次呼叫就停泊每個幀回呼並重申 CSS 動畫開關；
`isAnimationParked()` 回答幀是否還能送達；`notifyScrollStart()` 在捲動安定期間壓住 `normal`
回呼。`onFrame` 不是私有迴圈：需要逐幀回呼的元件要麼加入這條匯流排，要麼把狀態留在元件
作用域的動畫 composable。

## 計時器、頁面生命週期與 CSS 動畫開關

cron 匯流排是裸計時器面：`scheduleCron(cb, intervalMs)` 與 `scheduleCronAfter(cb, delayMs)`
回傳帶 `disconnect()` 的把手，包裝 `setInterval`/`setTimeout`，沒有幀時鐘也沒有可見性暫停。
它服務於輕提示自動消失這類 cron 等級的呼叫方，除了存活之外不提供可檢視的狀態。輪詢匯流排
是資料輪詢面：`scheduleInterval(cb, intervalMs)`（下限 16 ms）與
`scheduleIntervalAfter(cb, delayMs)` 在 `document.hidden` 時暫停它們的槽位，隱藏期間到期的
排程在回到可見時立即觸發一次（追趕），然後繼續節奏——而且因為這是資料不是動畫，reduced
motion 不會停泊它們。拋錯的輪詢回呼會被上報並丟掉自己的槽位，而不會拖垮共用的機制。

頁面生命週期上下文是這套機制底下的唯一訂閱來源：`usePageLifecycle()` 回傳只讀的 `visible` 與
`online` ref，`onPageLifecycle(listener)` 為無框架的回呼回傳退訂函式，而
`pageLifecycleState()` 是命令式快照探針。針對 `visibilitychange`、`online` 與 `offline` 的
一副惰性監聽器會扇出給每個消費者；SSR 讀取預設值，從不安裝這些監聽器。

CSS 動畫註冊器為關鍵影格動畫補足幀匯流排：`listCssAnimations()` 回傳按名稱排序的已註冊
`name`/`infinite` 條目，`isCssAnimationsEnabled()` 讀取 `html[data-css-animations]`，而
`setCssAnimationsEnabled(enabled)` 撥動它。`setReducedMotion(true)` 呼叫同一個開關，因此幀
排程器與純 CSS 動畫一起停泊；`useReducedMotion(getUserPref?)` 啟動 latch 是把系統偏好接進
兩邊並切換 `<html>` 上 `reduce-motion` 類別的一次性助手。自行按偏好開關動態的元件改用按
查詢的 `useMediaQuery` 訂閱。`composables/useAnimationLoop` 是只經子路徑暴露的舊 rAF 迴圈
（`onAnimationFrame`/`useAnimationLoop`），函式庫內沒有呼叫方；它不是第二個公開排程器
——新回呼要加入這條匯流排。

## 一個可運作的例子：計算幀數

卡片用 `normal` 檔訂閱幀匯流排，排程一次 `onceFrame` 與一次 `scheduleFrame`，並在卸載時
中斷每個把手；`elapsed` 是匯流排自己的時鐘，不是本地計時器。預設檔位是 `sync`；`normal`
讓卡片保持輕量，同時幀計數仍然即時。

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

卡片在掛載期間每秒約跳動三十次，在區段卸載的那一刻停止：沒有計時器要清理，也沒有回呼留在
匯流排上。當 reduced motion 開啟時，計數會和頁面上其他每個幀回呼一起凍結。

## 一個可運作的例子：輪詢、計時器與生命週期

第二張卡片組合了可見性感知的輪詢匯流排、一個 cron 一次性計時器與共享的生命週期 ref。
分頁隱藏時 tick 計數暫停、回到可見時追趕，而 `scheduleCronAfter` 的倒數跑在裸計時器上；
狀態行讀取停泊旗標、CSS 動畫開關與已註冊動畫數量，但不改動它們中的任何一個。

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

瀏覽器一發出生命週期事件，`visible` 與 `online` 就重新渲染卡片；卸載時的 `disconnect()`
把兩個槽位從各自的匯流排移除。這一行從不呼叫 `setReducedMotion` 或
`setCssAnimationsEnabled`；那些是宿主引導擁有的全域開關。

## 誰消費它

- **幀驅動的元件與 composable** —— `HkMediaVisualizer`、`HkSerpentineUnlock`、
  `HkPasswordSurface`、`HkSettingsDialog`、`HkScrollContainer`、`HkWindowedItem`、`HkTable`、
  `HkPopover`、`HkModal`、`HkWaterfall` 與 `HkStepFlow`，以及 `useApproachEnd`、
  `useOverlayScrollbar`、`useSizeMorph` 與 `useReportedTransition`，讀取幀匯流排
  （`onFrame`、`onceFrame`、`scheduleFrame`、`reportTransition`）。
- **主題家族的幀匯流排消費者** —— `useBackgroundLuminance` 在 `idle` 檔取樣，
  `wallpaperShaderRenderer` 在 `normal` 檔渲染；`Minimap3DEngine` 的宿主契約把
  `addPostRender` 接到 `onFrame`。
- **計時器消費者** —— 輕提示 store 的自動消失使用 `scheduleCronAfter`；覆蓋捲動條、回報的
  過渡與主題時鐘使用 `scheduleCronAfter` 與 `scheduleInterval`；`useAutoRefresh`、
  `useWallpaper` 與 `HkPasswordSurface` 經 `scheduleInterval` 輪詢，因此每個已連線表面在
  分頁隱藏時停止輪詢。
- **生命週期消費者** —— `intervalBus` 經 `onPageLifecycle` 訂閱；chest 再匯出該上下文，
  宿主表面可讀取 `usePageLifecycle`、`onPageLifecycle` 與 `pageLifecycleState`。
- **執行期註冊表** —— 動畫匯流排、cron 匯流排、輪詢匯流排與頁面生命週期以 `animationBus`、
  `cronBus`、`intervalBus` 與 `pageLifecycle` 自報（`readHkRuntime`）；動畫匯流排暴露即時
  檔位計數與 `writeHkRuntime("animationBus", { type: "setReducedMotion", value })` 操作。

## 什麼不屬於這裡

新造一個私有 `requestAnimationFrame` 迴圈或 `setInterval` 就是這些上下文的一次分叉：它要
重新學一遍檔位節流、reduced motion 停泊、隱藏分頁暫停與清理紀律。資料輪詢屬於
`scheduleInterval`，絕不屬於 `scheduleEvery`（會被 reduced motion 停泊），也不屬於裸 cron
計時器（會在隱藏的分頁裡繼續觸發）。動畫 API 與預設屬於
[動畫系統](../guides/01-animation-system.md) 與 [Animation 動畫系統](../system/animation.md)；
本頁只陳述共享排程器的形狀。這些匯流排沒有 Rust 鏡像：`hikari-animation` 的
`AnimationProvider` 是另一套 API，而且圍欄工作區不依賴它，所以這裡不提供 Rust fence。

## 相關頁面

- [動畫系統](../guides/01-animation-system.md) —— 動畫指南與預設。
- [Animation 動畫系統](../system/animation.md) —— Rust 動畫系統。
- [過渡容器](../components/transition-container.md) —— 元件表面的過渡預算與 CSS 動畫開關。
- [壁紙背景](../components/wallpaper-backdrop.md) —— 在 `idle` 檔取樣的壁紙層。
- [輕提示](../components/toast.md) —— 自動消失走 `cronBus` 的輕提示堆疊。
- [捲動：一個作用域，一個仲裁者](./scroll.md) —— 使用 `notifyScrollStart` 的捲動上下文。
