# 剪貼板:全家族唯一上下文

剪貼板寫入要麼成功了，要麼沒有——而回饋必須如實說出是哪一種。全家族只有**一個**
剪貼板上下文：hikari 的剪貼板 hub。所有複製路徑——Vue 鉤子、DOM 委派的文件殼、
內嵌執行期——都經它寫入、共享它的歷史，絕不各寫一份私有的
`navigator.clipboard` / `execCommand` 序列。

## 誠實寫入契約

寫入只在**可證實落地**時報告成功：

- `navigator.clipboard.writeText` 會被等待；promise 兌現即是瀏覽器親口承認剪貼板此刻
  已持有該文字。
- 在非 secure context 下走 textarea + `execCommand("copy")` 回退，而 `execCommand`
  回傳的 FALSE 就要當作失敗來讀。

這條契約永久要消滅的缺陷：fire-and-forget 寫入——什麼都不等待、直接回傳 true
（`writeText(text).catch(() => {}); return true`）；以及無視 falsy 回傳值的回退。兩者
都真實上線過——lagrange 的 `lagrangeCopy` 曾對被拒寫入報了幾個月的成功，hikari 自己的
回退在 #409 之前同樣如此。給一個從未改變的剪貼板彈出「已複製」輕提示，是讀者會據以
行動的謊言，禁止再上線。

同步 bool 的邊界：簽名帶不走後續結果的槽位（tairitsu 邊界上的
`ClipboardOps::copy_to_clipboard -> bool`）對非同步寫入無法誠實——那裡 `true` 的含義只能
是「已交給瀏覽器」，而且槽位的文件必須寫明。新契約一律取非同步形態。

## 唯一上下文

`getClipboardHub()` 是 bundle 內所有呼叫者共享的模組級單例：

- `copy(text, { source, record })` —— 唯一寫入序列，附帶逐次呼叫的歷史選項。
- `history()` —— 已確認的寫入，最新在前：環形緩衝（預設 50）存 `{ text, at, source }`。
  相鄰重複摺疊（最新時間戳勝出）；失敗的寫入絕不入帳。
- `configureClipboardHub({ historyLimit, recordHistory })` —— 全頁旋鈕。
  `recordHistory: false` 整體關掉記錄：剪貼板內容敏感到不值得留在記憶體的頁面，
  不該讓每個寫入者各自拍板。`historyLimit` 設 0 是同一個全域開關——逐次呼叫的
  `record: true` 無法繞過它。
- `subscribe(listener)` —— 每次確認寫入與每次清空都收到通知，宿主想呈現「複製過什麼」
  的介面無需輪詢。
- `clearHistory()` —— 清空已記錄的全部條目。
- `writeClipboardText(text)` —— 不碰歷史的原始寫入序列（匯出給測試與少數確實需要它的呼叫方）。
- `clipboardHubConfig()` —— 當前生效設定的唯讀視圖。

## 一個可運作的例子

鉤子路徑是每個 Vue 元件都在走的那條：`useClipboardWithToast` 包裝 `useClipboard`，
把寫入委派給 hub，並按當前語言推送本地化的成功或失敗輕提示。下面的卡片複製一行文字；
輕提示會如實說明這次寫入到底有沒有落地。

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

卡片裡沒有任何地方直接碰 `navigator.clipboard` 或 `execCommand`：寫入由 hub 執行、
記入全頁歷史並通知訂閱者。`useClipboardWithToast` 從 `hikari::clipboard.copied` 與
`hikari::clipboard.copyFailed` 取兩條訊息，呼叫點沒有覆蓋它們時就用這兩條。

非 Vue 消費者讀的是同一個實例。下一張卡片訂閱 `getClipboardHub()`，展示即時歷史與
當前生效設定，但不改動任何一邊；`clipboardHubConfig()` 是全頁旋鈕的唯讀複本。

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

這份清單就是全頁的環形緩衝，所以文件殼裡其他卡片發生的複製也會出現在這裡。`history()`
回傳已確認寫入的快照，最新在前；回傳 `false` 的寫入絕不會在裡面，而 `clearHistory()`
（宿主呼叫，不是本卡片）會清空一切。

## 誰消費它

- **Vue 宿主** —— `useClipboard` / `useClipboardWithToast` 內部委派給 hub；鉤子公開面
  不變，既有消費者零改動繼承歷史與誠實寫入。
- **非 Vue 消費者** —— 直接 import `getClipboardHub`，即持有與頁面每個 Vue 鉤子相同的
  實例：一份歷史、一條寫入序列。（lagrange 文件殼的 DOM 委派處理器經
  `useClipboardWithToast` 鉤子到達同一個單例——hub 在其背後——所以宿主兩條門路都通。）
- **內嵌 vanilla 執行期**（無法 import bundle 的 inline 腳本）—— 內嵌同一寫入序列與
  同一契約，分叉在兩端都寫明（見 lagrange 的 `src/comments/clipboard.ts`）。
- **右鍵選單** —— `clipboardContextMenuDefault` 是剪貼板欄位的模組級預設貢獻者；見
  [右鍵選單宿主](../components/context-menu-provider.md)。

## 什麼不屬於這裡

宿主直接 import `navigator.clipboard.writeText` 或 `document.execCommand("copy")`，
就是寫入路徑的一次分叉：重新學一遍 hub 已處理的瀏覽器怪癖、繞開歷史，並且每多一個
呼叫者就把假成功缺陷重新武裝一次。例外是根本觸不到 bundle 的宿主邊界（上面的內嵌執行期
情形）——而那種情況也必須大聲複製契約本身。

## 相關頁面

- [右鍵選單宿主](../components/context-menu-provider.md) —— 剪貼板的預設右鍵選單貢獻。
- [輕提示](../components/toast.md) —— 複製回饋落入的渲染器。
- [可複製徽標](../components/copy-badge.md) —— 一個現成的複製控制項，已經搭在本上下文上。
- [軟導覽:全家族唯一路由上下文](./soft-navigation.md) —— 同一波遷入本節的姊妹 MPA 上下文。
