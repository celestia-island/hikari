# 剪貼板:全家族唯一上下文

一次剪貼板寫入要麼落了,要麼沒落——回饋必須如實說。全家族只有**一個**剪貼板
上下文:hikari 的 clipboard hub。所有複製路徑——Vue hooks、DOM 委託的文件殼、
內嵌 runtime——都經它寫入、共享它的歷史,絕不各寫一份私有的
`navigator.clipboard` / `execCommand` 序列。

## 誠實寫入契約

寫入只在**可證實落地**時報告成功:

- `navigator.clipboard.writeText` 必須等待;promise 兌現即瀏覽器親口承認
  剪貼板此刻已持有該文字。
- 非 secure context 時走 textarea + `execCommand("copy")` 回退,並且
  `execCommand` 回傳的 FALSE 就要按失敗讀。

這條契約要消滅、且永不回潮的缺陷:fire-and-forget 寫入——什麼都不等待、
直接回傳 true(`writeText(text).catch(() => {}); return true`);以及無視
falsy 回傳值的回退。兩者都真實上線過——lagrange 的 `lagrangeCopy` 曾對被拒
寫入報了幾個月的成功,hikari 自己的回退在 #409 之前同樣如此。給一個從未
改變的剪貼板彈「已複製」toast,是讀者會據以行動的謊言,禁止再上線。

同步 bool 的邊界:簽名帶不走後續結果的槽位(tairitsu 邊界上的
`ClipboardOps::copy_to_clipboard -> bool`)對非同步寫入無法誠實——那裡
`true` 的含義只能是「已交給瀏覽器」,且槽位文件必須寫明。新契約一律取
非同步形態。

## 唯一上下文

`getClipboardHub()` 是 bundle 內所有呼叫者共享的模組級單例:

- `copy(text, { source, record })` —— 唯一寫入序列,附帶逐次呼叫的歷史選項。
- `history()` —— 已確認的寫入,最新在前:環形緩衝(預設 50)存
  `{ text, at, source }`。相鄰重複摺疊(最新時間戳勝出);失敗的寫入
  絕不入帳。
- `configureClipboardHub({ historyLimit, recordHistory })` —— 全頁旋鈕。
  `recordHistory: false` 整體關掉記錄:剪貼板內容敏感到不值得留在記憶體的
  頁面,不該讓每個寫入者各自拍板。
  `historyLimit` 設 0 是同一意義的全域開關——逐次呼叫的 `record: true`
  無法繞過它。
- `subscribe(listener)` —— 每次確認寫入與清空都收到通知,宿主想陳列
  「複製過什麼」的介面無需輪詢。
- `clearHistory()` —— 清空已記錄的全部條目。
- `writeClipboardText(text)` —— 不碰歷史的裸寫入序列(匯出給測試與少數確實不需要歷史的呼叫方)。
- `clipboardHubConfig()` —— 當前生效配置的唯讀視圖。

## 誰消費它

- **Vue 宿主** —— `useClipboard` / `useClipboardWithToast` 內部委託給 hub;
  hooks 公開面不變,既有消費者零改動繼承歷史與誠實寫入。
- **非 Vue 消費者** —— 直接 import `getClipboardHub`,即持有與頁面每個
  Vue hook 相同的實例:一份歷史、一條寫入序列。(lagrange 文件殼的 DOM
  委託 handler 經 `useClipboardWithToast` hook 到達同一單例——hub 在其
  背後——宿主兩條路都通。)
- **內嵌 vanilla runtime**(無法 import bundle 的 inline 腳本)—— 內嵌
  同一寫入序列、同一契約,分叉在兩端都寫明(見 lagrange 的
  `src/comments/clipboard.ts`)。

## 什麼不屬於這裡

宿主直接 import `navigator.clipboard.writeText` 或
`document.execCommand("copy")`,就是複製路徑的一次分叉:重新學一遍 hub
已處理的瀏覽器怪癖、繞開歷史,並且每多一個呼叫者就把假成功缺陷重新武裝
一次。例外是根本夠不到 bundle 的宿主邊界(上面的內嵌 runtime 情形)——
而那種情況也必須大聲複製契約本身。
