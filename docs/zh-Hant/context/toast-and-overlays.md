# 輕提示與覆蓋層：回饋上下文

回饋家族是四個模組級上下文，共享同一個帳本與同一份堆疊註冊表：輕提示 store、阻塞提示門、
緊急警告帶與通知中心帳本記錄展示過什麼，而彈出管理器與覆蓋層註冊表決定每個彈出物如何
堆疊與關閉。宿主把每個視覺半件掛載一次，再全部透過匯出的函式驅動；沒有一個表面持有堆疊、
層疊次序或帳本的私有副本。

## 輕提示家族

`useToast()` 回傳響應式的槽位清單 `toasts`，以及 `show`、`error`、`success`、`warning`、
`info`、`loading` 與 `remove`。推送按型別（或按顯式 `key`）聚合進同一個槽位，每個槽位上限
五條堆疊訊息，相鄰完全相同的訊息會摺疊，並重新啟動自動關閉計時（`TOAST_DURATION`：error 與
warning 30 秒，success 與 info 3 秒，loading 永不；計時器跑在 `cronBus` 上）。error 與
warning 槽位預設入帳；`copyable`、`action` 與 `journal` 是逐槽屬性。`useBlockingToast()`
回傳 `queue` 與 `show`；`showBlockingToast(message, options)` 在確認時 resolve `true`、
取消或逾時時 resolve `false`，而 `resolveBlockingToast(id, value)` 與 `clearBlockingToasts()`
結清待決提示。`useEmergencyAlert()` 回傳 `alerts`、`raise`、`clear` 與 `snooze`；
`raiseEmergencyAlert({ id, severity, title, ... })` 原地重報且不復活 snooze，而被 snooze 的 id
持久化在 sessionStorage。`useNotificationCenter()` 回傳帳本（`entries`、`record`、`setState`、
`forget`、`markAllRead`、`reset`）；它在 sessionStorage 裡保留 100 筆，而打開鈴鐺本身就是
已讀回執。三個視覺半件是 `HToast`、`HBlockingToast` 與 `HEmergencyAlert`；各自在外殼層級
掛載一次。通知的設計（什麼入帳、留存、重放與擺放）在
[通知中心：關閉語法](../design/notification-center.md)；本頁只陳述 API 形狀。

## 覆蓋層與彈出上下文

- **彈出管理器** —— `usePopupManager()` 回傳 `registry`（只讀 map）、
  `register(kind, locksScroll?, title?, blocking?, requestClose?)`（回傳 `{ id, zIndex }`）、
  `setTitle`、`setBlocking`、`unregister`、`isOpen` 與 `closeAbove`。層級分帶來自
  `POPUP_Z_BANDS`，步距是 `POPUP_Z_STEP`；派生的 ref `hasLiveWindow` 與 `topWindowZ` 是
  撥號盤 chrome 讀取的對象，管理器在視窗存活期間往 `<html>` 寫 `data-hk-window-open`。
- **覆蓋層註冊表** —— `useOverlay({ name, group?, onCloseRequested? })` 回傳
  `{ isOpen, open, close, toggle, onUpdate }` 並在打開期間登記；`closeAll()` 關閉每個已登記
  表面，`isOverlayOpen(name)` 查詢它們。條目按實例鍵控，所以兩個同名下拉不會互相覆蓋。
- **覆蓋根與彈出邊界** —— Teleport 的目標是 `ensureOverlayRoot()`
  （`OVERLAY_ROOT_SELECTOR`、`OVERLAY_Z`）；HUD 層走 `#hk-hud-root`。來自 `/runtime` 的
  `configurePopupInsets({ top, right, bottom, left } | null)` 收縮 JS 定位彈出物可佔用的
  區域，鏡像 `--hk-popup-inset-*` 並餵給 `popupViewportRect()`。
- **全域彈出槽** —— `HkPopupSelect` 是模組級唯一活動實例；`isAnyPopupOpen()` 與
  `closeAllPopups()` 查詢並關閉它。
- **Messaging** —— `useMessaging()`、`registerTransport(transport)` 與 `registerNativeBridge()`
  把回饋路由到內建 `toast` 與 `browser` 傳輸以及宿主註冊的傳輸；輕提示傳輸經輕提示 store
  推送。
- **螢幕識別與進度對話框** —— `showScreenIdentify({ number, name?, durationMs? })` 與
  `useScreenIdentify()` 驅動 `HkScreenIdentifyHost`；來自 `/runtime` 的
  `showProgressDialog({ title })` 回傳 `HkProgressDialog` 用的把手。兩者都向執行期註冊表
  自報。

## 一個可運作的例子：輕提示、帳本與鈴鐺

卡片推送一條 error 輕提示（預設入帳）、一條 success 輕提示（不入帳）與一條宿主入帳條目，
再掛上輕提示堆疊與鈴鐺。error 輕提示與宿主條目會落在鈴鐺裡；success 輕提示永遠不會。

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

error 與那條記錄落在鈴鐺裡；success 輕提示只活在角落堆疊裡三秒。按 error 上的複製按鈕
會經剪貼板 hub 寫入，而打開鈴鐺會把每條條目標為已讀，不重放任何東西。

## 一個可運作的例子：彈出管理器裡的對話框

對話框在打開期間自行向彈出管理器登記，下面的派生 ref 讀取即時堆疊：`hasLiveWindow` 翻為
true，`topWindowZ` 報出視窗所佔的帶槽位。卡片絕不自己呼叫 `usePopupManager().register`
——`HModal` 擁有這條登記。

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

打開對話框會登記一個視窗條目；那一行翻為 `hasLiveWindow=true`，`topWindowZ` 報出它的
槽位。用 ✕、遮罩或 Escape 關閉後條目移除，那一行回到 `false` 與 `null`。

## Rust 側：use_toast 與 Toast

Rust 鏡像是 thread-local 的輕提示 store：`use_toast()` 回傳可複製的 `ToastStore` 把手，帶
`success`、`error`、`warning`、`info`、`loading`、`show`、`push`、`remove`、`slots`、
`displayed_message` 與 `clear`；`Toast { on_copy }` 渲染整個堆疊，`ToastItemView` 渲染單一
槽位。下面的 fence 推送兩條訊息並原地渲染這個堆疊——一個 error 槽位與一個 success 槽位。

```hikari rust
let toast = use_toast();
toast.error("Upload failed: 504 from storage");
toast.success("Config saved");
rsx! {
    Toast {}
}
```

> **Rust 差異，已在原始碼中宣告。** Rust `Toast` 原地渲染（`.hk-toast-container` 是
> `position: fixed`，因此逃出版面）並失去覆蓋根的堆疊柵欄；crate 不暴露剪貼板操作，所以
> `on_copy` 是宿主提供的 `Callback<String>`，而不是內建複製按鈕。通知帳本、緊急警告、
> 覆蓋層與彈出上下文、彈出邊界與 messaging 在元件 crate 裡都沒有 Rust 鏡像。

## 什麼不屬於這裡

本頁擁有回饋與覆蓋層上下文的 API 形狀；通知的設計語法、留存與擺放規則在
[通知中心：關閉語法](../design/notification-center.md)，每個表面的 props 與 slots 在各自的
元件頁上。宿主不要為已經自行登記的元件呼叫 `usePopupManager().register`，不要掛第二個
`<HToast />`，也不要在只想關掉自己的彈出物時呼叫 `closeAll()`——`closeAll()` 是全域緊急出口。

## 相關頁面

- [通知中心：關閉語法](../design/notification-center.md) —— 通知帳本的設計唯一家。
- [輕提示](../components/toast.md) —— 這些卡片旁邊的瞬時堆疊。
- [阻塞提示](../components/blocking-toast.md) —— 流程的阻塞門。
- [緊急警告](../components/emergency-alert.md) —— 滿螢幕接管。
- [對話框](../components/modal.md) —— 彈出管理器會堆疊的視窗表面之一。
- [浮動層](../components/floating-layer.md) —— 讀取註冊表並以正確深度渲染彈出物的元件。
