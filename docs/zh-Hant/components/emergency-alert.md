---
title: 緊急警告
icon: siren
component:
  layer: layer3
  group: status-feedback
  order: 120
  vue: HkEmergencyAlert
---

# EmergencyAlert 緊急警告

`HkEmergencyAlert` 是輕提示家族的滿螢幕接管：當某個條件使正常工作失效、直到被解除為止——配額耗盡、每一條平台連結都斷了——一層變暗層加上一條訊號條紋的帶子接管畫面，帶語氣圖示、一行微型前導、一個大標題、選填的說明、嚴重度的代碼晶片、宿主動作，以及內建的「Hide for now」稍後處理。

它是緊急警告 context 的**渲染器／宿主**，不是自己有狀態的元件：警告經由 `useEmergencyAlert`（或模組層級函式）升起、稍後處理與清除，而這個元件畫出那個 context 當前持有的任何東西。請在外殼層級**只掛載一次**，就在輕提示旁邊。

- 當條件阻擋工作本身時，請用那個 context；可關閉的通知是 [Toast](./toast.md) 或 [Alert](./alert.md)，而區域性失敗是 [ErrorBoundary](./error-boundary.md)。
- 這條帶從不阻擋：這一層是 `pointer-events: none`，只有帶子本身可互動，所以在警告立著的時候，底下的工作仍可繼續（這是刻意的使用者指示——無法在底下工作的警告是模態，不是這個）。
- 這個元件**僅限 Vue**——Rust crate 沒有緊急帶。

## 匯入

```tsx
import {
  HEmergencyAlert,
  raiseEmergencyAlert,
  clearEmergencyAlert,
  snoozeEmergencyAlert,
  useEmergencyAlert,
  type EmergencyAction,
  type EmergencyAlertOptions,
  type EmergencySeverity,
} from "@celestia-island/hikari";
```

`HEmergencyAlert`**沒有 props**，也不發出任何東西。整個 API 就是它所讀取的 context：`raiseEmergencyAlert(opts)`、`clearEmergencyAlert(id)`、`snoozeEmergencyAlert(id)` 與 `unsnoozeEmergencyAlert(id)`，或響應的 `useEmergencyAlert()` 檢視（`alerts`、`raise`、`clear`、`snooze`）。

## 升起一個警告

一個警告由**呼叫方選定、帶命名空間的 id** 識別。重複升起同一個 id 會就地更新既有項目——嚴重度、標題、說明、代碼、前導、動作、可關閉性——而重複的稍後處理不會被更新喚醒：使用者藏起來的警告維持隱藏，直到它那一集被清除。

`EmergencyAlertOptions` 就是整個輸入：`id`、`severity`（`"danger"` 或 `"warning"`）、`title`，以及選填的 `description`、`code`、`kicker`、`actions`、`dismissible`（預設 `true`）與 `onSnooze` 鉤子。標題與說明預期已翻譯——元件只翻譯自己的標籤與預設前導。

`kicker` 為空時，預設前導就是嚴重度字（「CRITICAL ALERT」/「WARNING」）。選填欄位是真正的選填：沒有 `code` 的警告不顯示晶片，沒有 `description` 的則不顯示說明行。

```hikari tsx
import { HNotificationBell, HEmergencyAlert, raiseEmergencyAlert } from "@celestia-island/hikari";

raiseEmergencyAlert({
  id: "demo:links-down",
  severity: "danger",
  title: "Every platform link is down",
  description: "Sessions cannot be relayed until at least one link returns.",
  code: "ALL_PLATFORMS_DOWN",
  dismissible: false,
});

export default () => (
  <div style={{ display: "flex", justifyContent: "flex-end", padding: "12px" }}>
    <HNotificationBell />
    <HEmergencyAlert />
  </div>
);
```

這條帶 teleport 到 `<body>`，所以範例盒只是宿主掛載的地方——讀者看到的卡片在頁面頂端，罩在變暗的遮幕之上。

`dismissible: false` 是使用者無法安全在底下工作的條件所用的形狀：沒有稍後處理按鈕，而 Escape 什麼都不做。永遠可用的出路是 `clearEmergencyAlert`。

## 警示帶：優先序、語氣與「+N」行

只有一個警告能佔用這條帶。`danger` 的優先度高於 `warning`，而較早的升起（`seq`）在同一個嚴重度內打破平手。已稍後處理的警告永遠不佔用這條帶。

其餘所有作用中且未稍後處理的都不會默默消失：這條帶印出一行「+N · more alert(s) pending」，本身是一個禮貌的即時區域，好讓讀者知道這條帶顯示的是幾個條件中最糟的一個，而不是唯一的一個。

語氣就是嚴重度：層上是 `is-danger` 或 `is-warning`，第一個動作上是 `danger` 或 `primary`，而代碼用錯誤或警告徽標。根是 `role="alert"` 配 `aria-live="assertive"`，那是這個家族唯一強制的表面。

`[D]` `.hk-emergency` 層從 `--hk-z-emergency`（預設 96000）讀它的 z 帶：在錯誤落地頁（95000）之上、嚴格低於視窗標題列（100001）。它的上緣由 `--hk-chrome-band-inset` 內縮，那是與對話框相同的兩腳契約，所以在原生外殼裡標題列保持可見且可拖曳——警告永遠不蓋住它。遮幕是固定 55% 黑，刻意與主題無關：一個讀取主題背景 token 的遮幕，在淺色主題裡會變成白色薄幕，就不再讀作接管。

```hikari tsx
import { HEmergencyAlert, clearEmergencyAlert, raiseEmergencyAlert } from "@celestia-island/hikari";

raiseEmergencyAlert({
  id: "demo:links-down",
  severity: "danger",
  title: "Every platform link is down",
  code: "ALL_PLATFORMS_DOWN",
  dismissible: false,
});
raiseEmergencyAlert({
  id: "demo:quota",
  severity: "warning",
  title: "Export quota exhausted",
  description: "Exports resume next cycle.",
  code: "QUOTA_EXHAUSTED",
});
clearEmergencyAlert("demo:links-down");

export default () => <HEmergencyAlert />;
```

那個項目是這條帶；「+1 · more alert(s) pending」行是等在它後面的配額警告，而模組作用域的清除呼叫才是讓快照裡只留下一條 danger 帶的原因。

## 稍後處理、焦點與鍵盤契約

內建的稍後處理按鈕（「Hide for now」）只在項目可關閉時渲染，而稍後處理會把帶子藏起來直到**條件清除**——不是固定時間。那就是那一集的契約：稍後處理按 id 記住，警告自己在清除之後的下一次出現會再次警示，而 `onSnooze` 是宿主的鉤子（分析、橫幅計數），不是狀態機的一部分。

焦點跟著這條帶走：

- 一條帶出現時，帶外被聚焦的元素被記住，並在一個 `nextTick` 之後把焦點移到帶子的第一個動作；
- 最後一條帶消失時，焦點回到那個元素——**只有在帶子仍擁有焦點時**；若使用者在警告立著期間把焦點移到自己的工作裡，他們不會被拉回來；
- 掛載宿主時警告已升起，會在掛載時跑一次同樣的編排，並對沒有 `document` 的環境做防護。

Escape 會稍後處理，但只在焦點位於帶內、且項目可關閉時；鍵處理器是帶作用域的，所以它永遠不與模態堆疊自己的 Escape 賽跑。遮幕本身是 `aria-hidden` 且不接受指標事件。

```hikari tsx
import { HEmergencyAlert, raiseEmergencyAlert, snoozeEmergencyAlert } from "@celestia-island/hikari";
import { ref } from "vue";

const trail = ref("idle");

export default () => (
  <div style={{ display: "grid", gap: "8px" }}>
    <button
      type="button"
      onClick={() => {
        raiseEmergencyAlert({
          id: "demo:relay",
          severity: "warning",
          title: "Relay degraded",
          description: "Latency above the 400 ms budget.",
          code: "RELAY_DEGRADED",
          onSnooze: () => { trail.value = "snoozed"; },
        });
      }}
    >
      Raise a warning
    </button>
    <button type="button" onClick={() => { snoozeEmergencyAlert("demo:relay"); }}>
      Snooze it
    </button>
    <span>{trail.value}</span>
    <HEmergencyAlert />
  </div>
);
```

<!-- api:start -->
## API

### Vue

<!-- api:end -->

## 無障礙

- 帶根是 `role="alert"` 配 `aria-live="assertive"`：一次升起會打斷螢幕閱讀器正在說的任何話。那是緊急表面的重點，也正是為什麼它必須保留給使工作失效的條件——可以等的警告屬於輕提示。
- 前導是 `aria-hidden`，圖示區塊也是 `aria-hidden`；大標題是 `h1`，說明是段落，所以唸出的內容是嚴重度語氣的標題與它的解釋，而不是裝飾性的微型標籤。
- 代碼晶片與「+N more」行是文字。「+N」行是自己的 `aria-live="polite"` 區域，所以它在計數變更時被播報，與強制的帶文字分開。
- 焦點確實會移動：升起時帶子的第一個動作收到焦點，清除時焦點被還回去——但只在帶子仍持有它時。遮幕不鎖焦點，而底下的頁面依設計仍可聚焦。
- Escape 只從帶內、且對可關閉的警告稍後處理；所以不可關閉的帶完全沒有鍵盤快捷鍵，宿主的自己的動作才是出路。
- 稍後處理按鈕的文案是「Hide for now」而不是「Dismiss」，那與行為相符：警告是被最小化，不是被丟棄——它會出現在 [NotificationBell](./notification-bell.md) 的面板與 [EmergencySnoozeTray](./emergency-snooze-tray.md) 裡。稍後處理、然後到鈴鐺面板找警告的螢幕閱讀器使用者，會在那裡找到「Show again」動作。

## 相關元件

- [EmergencySnoozeTray](./emergency-snooze-tray.md) —— 讓已稍後處理的集保持可達的外觀條托盤。
- [NotificationBell](./notification-bell.md) —— 也會列出已稍後處理的集並帶復原路徑的日誌面板。
- [Alert](./alert.md) —— 不阻擋工作的條件的流內可關閉訊息。
