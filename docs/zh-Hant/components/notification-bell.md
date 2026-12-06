---
title: 通知鈴鐺
icon: bell-dot
component:
  layer: layer3
  group: status-feedback
  order: 110
  vue: HkNotificationBell
---

# NotificationBell 通知鈴鐺

`HkNotificationBell` 是鈴鐺觸發器加上通知中心面板，作為**一個組合**。它是外觀階的圖示按鈕，帶未讀圓點，加上一個列出通知日誌所記錄一切的彈出層——一個可關閉的輕提示、一個已結案的阻塞閘門、一集緊急警告、一個宿主記錄的常駐晶片——帶逐列複製、關閉與復原可負擔性，以及一個「Clear all」頁腳。

- 每個應用外殼用一次，放在右上按鈕列：它是回答「我錯過什麼了嗎」的表面。
- 日誌本身是 `useNotificationCenter`——輕提示家族的儲存那一半。鈴鐺是它上面的一個視圖，不是記錄的來源。
- 放置歸宿主：家族的參考位置是右上動作簇裡的鈴鐺，在設定齒輪左邊，永不是頁面內容體的按鈕。元件自己的工作就是觸發器、圓點與面板內容體。
- 這個元件**僅限 Vue**——元件 crate 裡沒有鈴鐺、彈出層或日誌的 Rust 鏡像。

## 匯入

```tsx
import { HNotificationBell, recordNotification } from "@celestia-island/hikari";
```

`HNotificationBell` 正好一個 prop，`aboveChrome`（預設 `false`）：當鈴鐺掛在宿主的視窗字幕帶**上**時傳 `isNative()`，好讓面板畫在標題列之上的圖層（`#hk-top-root` / `--hk-z-top-layer`）而不是被它所掛的那一列埋掉。瀏覽器面沒有字幕帶，維持預設。

## 閱讀語意：開啟面板就是收據

圓點回答的是「我錯過什麼了嗎」，不是「畫面上有沒有東西」。開啟面板把整個日誌標為已讀，而那是清除未讀旗標的唯一方法——沒有逐列「標為已讀」，也沒有明確命令。鈴鐺把那個標記組進觸發器本身：`dot` 開、`dotVariant="primary"`，而 `dotLabel`（「Unread notifications」）只在計數大於零時存在，所以按鈕的無障礙名稱正好在標記為真時長出來。

觸發器是經由 `useChromeActionSize()` 定尺寸的外觀階 ghost 圖示按鈕，所以它與搜尋、設定按鈕讀成同一列。它的無障礙名稱是「Notifications」，它宣告 `aria-haspopup="dialog"` 並讓 `aria-expanded` 與面板同步。

記錄**不會重播**：日誌條目是所顯示東西的記錄，不是活的重新升起。輕提示動作是呼叫方閉包，永不重播。唯一例外是已稍後處理的緊急警告，其條目帶真正的 `onResummon` 路徑——由 `useEmergencyAlert` 接線，並以緊急家族自己的「Show again」文案標示。

```hikari tsx
import { HNotificationBell, recordNotification } from "@celestia-island/hikari";

recordNotification({ id: "demo:sync", kind: "custom", tone: "success", title: "Workspace synced" });
recordNotification({ id: "demo:quota", kind: "custom", tone: "warning", title: "Quota almost spent", code: "QUOTA_80", detail: "82% of the monthly quota is used." });
recordNotification({ id: "demo:api", kind: "custom", tone: "error", title: "API request failed", code: "E_TIMEOUT", detail: "The member list answered after 30s." });

export default () => (
  <div style={{ display: "flex", justifyContent: "flex-end", padding: "12px" }}>
    <HNotificationBell />
  </div>
);
```

範例在模組作用域記錄三個條目，所以面板一開啟就有內容；`id`、`kind`、`tone` 與 `title` 是記錄唯一的必填欄位，其他每個欄位都取預設。

## 列：語氣、分組與狀態晶片

面板最新在前排序，而它的內容體是每個**不同訊息**一列而不是每筆記錄一列。列依語氣 + 標題 + 代碼 + 細節分組，最新成員是群組的面容——它的時間、它的狀態、它的動作。超過一筆記錄的群組在語氣字形上帶一個計數徽章。

計數徽章值得再看一眼，因為它是為兩種受眾寫的：可見的封頂是 `99+` 且是 `aria-hidden`，而第二個、螢幕閱讀器專用的 span 說出完整那一對（「3 msgs」）。兩者都在字形 `aria-hidden` 盒之外。

狀態字以標題之後的兄弟晶片出現：已稍後處理的條目是「Hidden」，已清除的是「Resolved」。它是兄弟而不是標題 span 的一部分，這是刻意的——長標題會省略號，而省略號會先吃掉狀態字。

列的細節行把 `code` 渲染成等寬 `<code>`，`detail` 在它之後；兩者都選填。時間戳是 `<time>` 元素，可見文字今天以 `HH:mm`、否則 `MM-dd HH:mm`，以當前語言經由 `Intl.DateTimeFormat` 格式化。

```hikari tsx
import { HNotificationBell, recordNotification } from "@celestia-island/hikari";

recordNotification({ id: "demo:same", kind: "custom", tone: "error", title: "Backup failed", code: "E_IO", detail: "Connection reset." });
recordNotification({ id: "demo:same-2", kind: "custom", tone: "error", title: "Backup failed", code: "E_IO", detail: "Connection reset." });
recordNotification({ id: "demo:info", kind: "custom", tone: "info", title: "Policy updated" });

export default () => (
  <div style={{ display: "flex", justifyContent: "flex-end", padding: "12px" }}>
    <HNotificationBell />
  </div>
);
```

兩筆相同記錄收合成一列，帶 `2` 計數；第三筆是不同語氣的獨立列。

## 逐列動作、動態與空面板

每一列最多帶三個控制項，依這個順序：

- **複製** —— 只給輕提示家族預設認為可複製的語氣（錯誤與警告）。它把**完整**記錄（標題、代碼、細節，一項一行）寫進剪貼板，因為列本身會截斷。
- **關閉** —— 單一 X 忘掉該群組每個可關閉成員。它對活的緊急集**停用**，因為那個條目帶著唯一的復原手柄。
- **復原** —— 每個可復原成員一個按鈕（狀態 `snoozed` 且帶 `onResummon`），不只是第一個：兩集相同的緊急警告是兩集，各自有回呼。

列經由函式庫自己的清單編排進出（彈出淡入安定加上 FLIP 移動），它向動畫匯流排回報並在 reduced motion、匯流排暫停旗標或全域 CSS 動畫開關下收合。列離開期間，清單在離開視窗（320 ms）內保持它的補丁前高度，所以最底下的鬼影不被縮小的捲動埠裁掉；「No notifications yet」說明只在那個視窗之後掛載，所以它永不畫在淡出的列底下。

「Clear all」頁腳只在有列時渲染。空日誌仍顯示鈴鐺，所以宿主的外觀在首次使用時永不重排。此時它是普通的 ghost 圖示按鈕：空狀態下渲染沒有任何變化，除了圓點沒有未讀計數可報、而面板內容體顯示說明而不是列。

```hikari tsx
import { HNotificationBell, recordNotification } from "@celestia-island/hikari";
import { ref } from "vue";

const added = ref(false);

export default () => (
  <div style={{ display: "grid", gap: "8px", justifyContent: "end", padding: "12px" }}>
    <button
      type="button"
      onClick={() => {
        if (added.value) return;
        added.value = true;
        recordNotification({ id: "demo:late", kind: "custom", tone: "warning", title: "Disk almost full", detail: "92% of the export volume." });
      }}
    >
      Record an entry
    </button>
    <HNotificationBell />
  </div>
);
```

<!-- api:start -->
## API

### Vue

**屬性**

| 名稱 | 類型 | 預設值 | 必填 |
| --- | --- | --- | --- |
| `aboveChrome` | `Boolean` | `false` | — |

<!-- api:end -->

## 無障礙

- 觸發器的無障礙名稱是 bundle 裡的「Notifications」，而 `dotLabel` 只在未讀計數大於零時存在，所以標記恰好在為真時作為無障礙事實存在——而且只在宿主接上 `dotLabel` 時（`HkNotificationBell` 有接；手建只帶 `dot` 的 `HkIconButton` 得到裝飾，別的沒有）。
- 觸發器上的 `aria-haspopup="dialog"` 描述會開什麼。表面是 `sheetOnMobile` 模式的 `HkPopover`——寬螢幕是錨定飛出、手機是底部底板，可安全地即時跨越斷點——而它在兩種形態都帶標題「Notifications」。
- 清單是 `role="list"` 的 `ul`。空說明承載訊息期間，沒有列的清單是 `aria-hidden="true"`，所以螢幕閱讀器不會在它旁邊聽到空清單。
- 計數徽章分成兩半：可見的 `99+` 是 `aria-hidden`，而視覺上隱藏的 span 承載不封頂的「N msgs」文字。狀態字（「Hidden」/「Resolved」）是列裡的純文字。
- 逐列控制項是帶 bundle 中 `aria-label`（「Copy」、「Dismiss」、「Show again」）的圖示按鈕。複製按鈕另帶原生 `title`，因為光圖示就是全部的可負擔性。
- 列的時間戳是 `<time datetime="…">`，帶本地化可見文字，所以機器可讀的時刻對工具可得，而讀者聽到人類形式。
- 面板是展開控制，不是通知流：它顯示被記錄的東西，而它裡面沒有東西標為即時區域，所以面板開著時到達的列不被播報。必須播報到達的宿主，需要自己的即時區域。

## 相關元件

- [BlockingToast](./blocking-toast.md) —— 其結案記錄在這裡的閘門。
- [EmergencyAlert](./emergency-alert.md) —— 其已稍後處理集帶復原動作出現在這個面板的接管。
- [EmergencySnoozeTray](./emergency-snooze-tray.md) —— 在鈴鐺面板關著時持有已稍後處理集的外觀列托盤。
