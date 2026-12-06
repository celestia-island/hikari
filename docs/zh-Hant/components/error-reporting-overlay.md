---
title: 錯誤上報覆蓋層
icon: bug
component:
  layer: layer3
  group: status-feedback
  order: 100
  vue: HkErrorReportingOverlay
---

# ErrorReportingOverlay 錯誤上報覆蓋層

`HkErrorReportingOverlay` 是給沒有其他東西捕捉到的錯誤所用的滿視窗區接管：一層變暗的滿螢幕層，裝著一張 [ErrorLanding](./error-landing.md) 卡片，用於 Vue 應用裡的崩潰、未被捕捉的 `window` 錯誤、未處理的 promise 拒絕，或**伺服器**在應用開機前注入文件的判定。

你很少手動掛載它。正常路徑是安裝時一行——`app.use(createErrorReporting())`——它接好捕捉通道，並在 `document.body` 上自己那個極小的應用實例裡掛載這層覆蓋，所以即使崩潰的是宿主樹本身，它仍會顯示。

- 當需求是「裸錯誤永遠不會到達訪客」時用它：開機之後崩潰的東西，以及伺服器在開機之前所說的東西。
- 可以自己失敗的區域應該改包在 [ErrorBoundary](./error-boundary.md) 裡——邊界花掉一個面板，接管花掉整頁。
- 覆蓋層是錯誤家族的執行期一半；卡片是 [ErrorLanding](./error-landing.md)，而家族的第三個成員是 [ErrorBoundary](./error-boundary.md)。

這個元件**僅限 Vue**——Rust crate 沒有上報外掛或覆蓋層的鏡像。

## 匯入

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

`HkErrorReportingOverlay` 本身**沒有 props**：它從模組層級的上報狀態與最近一次安裝的選項渲染。它的公開表面是它周圍的函式。

## 安裝外掛

`createErrorReporting(options)` 回傳一個普通 Vue 外掛，所以整個捕捉堆疊就是一次 `app.use(...)`：

- `app.config.errorHandler` 捕捉渲染樹、watcher、生命週期鉤子與非同步元件載入所拋出的東西。既有的處理器會被**串接**，不是丟掉：它先跑，而若它拋出，上報仍會觸發。
- `window` 的 `error` 事件捕捉 Vue 之外的腳本錯誤。有一種情況刻意丟掉：瀏覽器遮罩成 `"Script error."` 且 `error` 物件為 null 的錯誤，只記一條警告並忽略，因為跨來源腳本（使用者腳本、瀏覽器擴充）不是這一頁的崩潰，而記錄也帶不了任何可動作的東西。
- `unhandledrejection` 捕捉沒有任何東西 await 的 promise。
- 安裝也**裁決伺服器對這份文件的判定**：當導覽被以錯誤回應時，伺服器經由一個 JSON 島把它交出來；安裝讀它一次、消費它，並立刻為它升起落地頁——在宿主樹能畫出或重導任何東西之前。

兩個選項收窄通道：`captureWindow` 與 `captureRejection`（都預設 `true`），加上 `shouldReport(err, source)` 整個丟掉一個錯誤——沒有覆蓋層、沒有 `onError`——以及 `onError(err, source)` 作為遙測鉤子，它對每個被接受的錯誤觸發，包括在落地頁已升起時到達的那些。

掛載本身有防護：掛載覆蓋層時失敗，會記錄並清理，而不是遞迴成另一次上報；而視窗監聽器每份文件只安裝一次，永遠如此。

```tsx
// Entry point — once, before the app mounts:
const app = createApp(Root);
app.use(createErrorReporting({ onError: (err, source) => report(err, source) }));
app.mount("#app");
```

範例刻意無作用：從文件預覽安裝外掛會掛上全域監聽器並掛載一個 body 層級的應用，兩者都不是預覽能安全清理的。下面的小節展示宿主所做的呼叫。

## 手動升起、清除與上報

三個函式是命令式邊緣：

- `reportGlobalError(err, source = "manual")` 從任何地方升起落地頁——一個在 SPA 已起來之後才決定的致命回落表面，可以路由到這裡，而不是手造一次接管。
- `clearGlobalError()` 關閉落地頁並拆掉覆蓋層應用。
- `resetErrorReportingForTests()`（僅測試用）重設單例、監聽器與覆蓋層應用。不要在產品程式碼裡呼叫它。

上報是**首錯優先**：落地頁升起期間，後續錯誤仍會記錄，也仍會到達 `onError`，但永遠不換卡片。那是讓連鎖的後續錯誤不會為每個錯誤閃一張崩潰卡片的原因。

清除不會卸載任何東西：監聽器仍掛著，所以下一個被接受的錯誤會再次升起落地頁。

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
第一顆按鈕只記錄，第二顆升起真正的落地頁，第三顆清除它；本機的清單讓差別在一張卡片裡看得見。

## 卡片顯示什麼，以及宿主自己的卡片

內建卡片是 `page` 模式的落地頁，從正規化後的記錄餵入：

- `code` 是錯誤名稱，而 `status` 只在**伺服器**交接時存在——一個執行期錯誤永遠拿不到的 `HTTP {n}` 晶片，即使被拋出的物件剛好帶 `status` 欄位也一樣；
- `title` 是 `options.title` 或「Something went wrong」；`description` 是 `options.describe(err)` 或錯誤自己的訊息，回落到「An unhandled error occurred」；
- `copyText` 是純文字記錄：一行大標題（伺服器交接時帶 `HTTP {status}` 前綴）加上堆疊、來源與 Vue 的 `info` 字串，或伺服器交接時經美化列印的回應內容體；
- 細節窗格放 `{ name, message, source, stack?, info? }` 的 [JsonTree](./json-tree.md)，伺服器交接時則是 `{ status, code, message, response? }`；
- 動作是「Back to home」與「Retry」。Home 預設 `window.location.assign("/")`，`homeHref: false` 時隱藏；retry 預設完整的 `window.location.reload()`。`onHome` / `onRetry` 兩者都能取代。

語氣跟隨狀態：4xx 是請求的問題而不是崩潰，所以卡片以 `warning` 出現；5xx 與每個沒有狀態的執行期錯誤維持 `error`。

`options.landing(err)` 把整張卡片換成宿主自己的。接管外殼、捕捉通道與抗崩潰的掛載全都保留；內建卡片與它的動作完全退場，而 `title`、`describe`、`homeHref`、`onHome` 與 `onRetry` 全都被忽略。

`[D]` 覆蓋層在接管裡渲染自己的 `<HToast teleport={false} />`，因為接管坐在家族覆蓋根之上，而 teleport 的輕提示會畫在不透明背景之下。由宿主組成的 `landing`，若它的卡片會推任何輕提示，必須自己掛載就地輕提示。

```tsx
// Opting into a host card: the shell, the channels and the takeover stay hikari's.
app.use(
  createErrorReporting({
    landing: (err) => <ConsoleErrorCard report={err} />,
    onError: (err, source) => report(err, source),
  }),
);
```

<!-- api:start -->
## API

### Vue

<!-- api:end -->

## 無障礙

- 接管根是 `div.hk-error-reporting-overlay`，帶 `role="alertdialog"`、`aria-live="assertive"` 與 `aria-modal="true"`。它不帶 `aria-label` 也不帶 `aria-labelledby`，所以外殼沒有自己的名稱可宣告；它持有的內容始於卡片的 `h1` 大標題。
- `aria-modal="true"` 宣告底下的頁面無作用，而實務上接管確實蓋住它。這裡沒有任何東西能用 Escape 或背景按壓關閉：出路是卡片自己的動作，那些屬於宿主（或預設：home 與 retry）。
- 覆蓋層不做焦點管理：它不把焦點移進來，也不鎖住它。焦點原本在崩潰樹裡的鍵盤使用者，會留在一個可能已不存在的元素上，而下一次 Tab 從文件開始。若想要真正的對話框契約，那是宿主自己的事。
- 卡片的動作列是 `aria-live="polite"`，卻活在自身區域為強制的殼裡；所以落在動作列裡的訊息由禮貌的列播報，而它周圍的殼早已在爭取注意力。
- 跨來源遮罩的腳本錯誤刻意被忽略；不會為它播報任何東西，而主控台得到一行警告。
- 上報是首錯優先，所以連鎖的後續錯誤不會灌進強制區域：每個事件只升起卡片一次。

## 相關元件

- [ErrorLanding](./error-landing.md) —— 接管裡的卡片。
- [ErrorBoundary](./error-boundary.md) —— 逐子樹的防護，用於不該花掉整頁的錯誤。
- [JsonTree](./json-tree.md) —— 原始細節窗格裡的檢視器。
