# 總覽

hikari 執行期自帶一小組共享上下文：模組級單例、provide/inject store、文件級安裝鉤子，
以及容納它們的註冊表。它們是各個表面彼此共享的狀態，而不是靠 prop 逐層往下傳、或各自
訂閱一份私有副本。本節是這些上下文的地圖；其餘每一頁各自完整擁有一個上下文。

## 四類上下文

上下文有四種形態，形態決定誰能擁有它：

- **Provide/inject 上下文** —— 由元件在自己的 setup 裡透過 `InjectionKey` 提供、
  後代透過 `use*` 鉤子讀取。捲動作用域、捲動視窗、捲動進度註冊器、動作區、選單群組
  狀態、右鍵選單與兩個連線探針都在這裡。同一頁面上兩個互不相干的外殼絕不共享其中之一。
- **安裝鉤子** —— 一次性的文件或 app 入口，回傳一個卸載器：工具提示與觸控提示橋、
  圖片回退、tap highlight、歷史與導覽安全網、軟導覽、錯誤上報與 reduced-motion latch。
  它們只修補或觀察頁面一次，安裝兩次也無害。
- **模組級響應式單例** —— 全頁共用的 store，每個消費者都透過匯出的函式觸達，不需 provider：
  i18n、主題、字體、剪貼板 hub、超連結協調器、輕提示家族、各排程器與頁面生命週期。
- **註冊表與宿主共享表** —— 模組級 Map 與列出上下文自身的執行期註冊表：主題 token
  分組、decor 與 shader 預設、壁紙表面來源、圖示包、messaging 傳輸，以及
  「上下文之上下文」（`reportHkRuntime` 及其讀取器）。

## 執行期註冊表：上下文之上下文

每個模組級上下文在首次安裝、首次使用或首次被 import 時，都會向同一個註冊表自報：id、kind
（`context`、`hook`、`bus` 或 `plugin`）、描述、註冊與脈衝時間戳、即時 `read()` 快照
以及選填的 `write()` 面。各子系統原有的註冊 API 沒有改變——上報是內部副作用——因此
從這個唯一位置就能回答「哪些上下文還活著、各自持有什麼」。

`useHkRegistry()` 回傳響應式的 `entries` 清單，以及一組底層輔助函式：`listHkRuntime()`
（純狀態複本）、`getHkRuntimeEntry(id)`、`readHkRuntime(id)`（不必 import 也能讀到另一個
子系統的即時狀態）、`writeHkRuntime(id, op)`（以插件方式操縱它）、`hkRuntimeSnapshot()`
（JSON 安全的全量轉儲），以及供上下文自身使用的 `reportHkRuntime(id, report)`。下面的例子
先呼叫 `useToast()`，讓惰性註冊的輕提示上下文先存在，再列出這個執行中頁面的註冊表持有什麼。

```hikari tsx
import { computed } from "vue";
import { useHkRegistry, useToast } from "@celestia-island/hikari";

export default {
  setup() {
    // The registry reports lazily: this call registers the toast context.
    useToast();
    const { entries } = useHkRegistry();
    const rows = computed(() =>
      entries.value.map((entry) => ({
        id: entry.id,
        kind: entry.kind,
        status: entry.status,
        pulses: entry.pulses,
      })),
    );
    return () => (
      <div style={{ display: "grid", gap: "8px" }}>
        <p>{`Registered contexts: ${rows.value.length}`}</p>
        <table>
          <thead>
            <tr>
              <th>id</th>
              <th>kind</th>
              <th>status</th>
              <th>pulses</th>
            </tr>
          </thead>
          <tbody>
            {rows.value.map((row) => (
              <tr key={row.id}>
                <td>{row.id}</td>
                <td>{row.kind}</td>
                <td>{row.status}</td>
                <td>{row.pulses}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  },
};
```

這張表是活的註冊表而不是固定樣本：文件殼已經安裝的上下文會帶著真實 id 與脈衝計數出現
在這裡，本節其他任何註冊了新子系統的演示都會在此新增一列。

## 一個 provide/inject 例子：選單群組狀態

側欄群組折疊是最小的 provide/inject 上下文。`HkFaceShell` 無條件呼叫
`provideMenuGroupState()`；`HkSidebar` 注入它，若自己不在外殼之內就自行提供一份；
`HkMenu` 讀取它，讓群組折疊跨過側欄軌道的交叉淡入重掛。自己持有側欄槽位並在其中寫
內容的宿主，必須從自己的 setup 層開始起鏈，因為槽位內容的父級是宿主而不是外殼。上方
沒有 store 時，`useMenuGroupState()` 回傳 `null`。

例子從一個元件的 setup 提供 store，再由子元件讀取；按鈕把使用者的決定寫入那個共享
store——正是 `HkMenu` 跨過側欄軌道翻轉仍保持的那份折疊。

```hikari tsx
import { defineComponent } from "vue";
import { provideMenuGroupState, useMenuGroupState } from "@celestia-island/hikari";

const GroupReader = defineComponent({
  name: "GroupReader",
  setup() {
    const store = useMenuGroupState();
    return () => (
      <div style={{ display: "grid", gap: "8px" }}>
        <p>{`members = ${String(store ? store.get("members") : "no store above")}`}</p>
        <button type="button" onClick={() => { store?.set("members", true); }}>Open the group</button>
        <button type="button" onClick={() => { store?.set("members", false); }}>Close the group</button>
      </div>
    );
  },
});

export default defineComponent({
  name: "MenuGroupDemo",
  setup() {
    provideMenuGroupState();
    return () => <GroupReader />;
  },
});
```

讀值一開始是 `members = undefined`，意思就是「尚未觸碰」：在某個按鈕寫入之前不存在
折疊，而軌道翻轉所掛載的每一代拿到的都是同一個 store 物件。

## 索引

每個上下文都有唯一歸屬頁。下表把上下文對應到該頁；指向本節之外的那幾列，是語法已有
別處唯一家、這裡不再複製的上下文。

| 上下文 | 歸屬頁 |
| --- | --- |
| 捲動作用域、仲裁者與捲動視窗 | [捲動：一個作用域，一個仲裁者](./scroll.md) |
| 剪貼板 hub 與複製契約 | [剪貼板:全家族唯一上下文](./clipboard.md) |
| MPA 宿主的軟導覽 | [軟導覽:全家族唯一路由上下文](./soft-navigation.md) |
| i18n 單例與 locale 目錄 | [國際化：語言上下文](./i18n.md) |
| 主題、字體、壁紙與主題註冊表 | [主題：文件上下文與字體](./theme.md) |
| 輕提示家族、覆蓋層、彈出管理器與 messaging | [輕提示與覆蓋層：回饋上下文](./toast-and-overlays.md) |
| 幀、cron 與輪詢匯流排加上頁面生命週期 | [幀匯流排與計時匯流排：共享排程器](./frame-bus.md) |
| 超連結協調器 | [超連結：全家族唯一協調器](./hyperlink.md) |
| 動作區（provide/inject） | [頁面骨架：動作區語法](../design/page-chrome.md) 與 `useActionBar.ts` |
| 通知帳本設計 | [通知中心：關閉語法](../design/notification-center.md) |
| Rust `ThemeProvider` 與 `ThemeContext` | [主題系統](../system/theme.md) |
| 字體 token 規則 | [Font Stacks](../guides/fonts.md) |
| Rust i18n 與 `use_i18n()` 指南 | [i18n 國際化](../guides/i18n.md) |
| 動畫庫與預設 | [動畫系統](../guides/01-animation-system.md) 與 [Animation 動畫系統](../system/animation.md) |
| 各元件契約 | 各上下文頁「誰消費它」清單裡連結到的元件頁 |

## 引導順序與宿主清單

宿主按固定順序畫出共享上下文；細節各自在對應頁面上，這裡是匯總清單：

- 首幀之前呼叫 `initTheme()` 與 `initFontContext()`；宿主需要背景時再呼叫
  `initWallpaper(...)`。
- 以 `setLocale(...)` 與 `mergeMessages(...)` 設定宿主語言與自己的命名空間。
- 文件橋——`installHkTooltipBridge`、`installHkTouchHintBridge`、`installHkImageFallback`、
  `installHkTapHighlight`——每個文件一次，在任何能顯示標題或圖片的首次渲染之前安裝。
- 引導時呼叫一次 `useReducedMotion()`；它是 latch，不是每元件鉤子。
- 每個 MPA 頁面安裝一次 `installSoftNavigation(host, options)`，有路由器時再帶著歷史
  與導覽安全網以及 `createAuthGuard`。
- 在外殼層級掛載一次回饋宿主：`<HToast />`、`<HBlockingToast />`、`<HEmergencyAlert />`、
  `<HkScreenIdentifyHost />`、`<HkProgressDialog />` 與 `<HkNotificationBell />`。
- 提供宿主 store：擁有頁首的外殼呼叫 `provideActionBar()`、宿主自持的側欄槽位上方呼叫
  `provideMenuGroupState()`、連線小工具使用 `HK_CONNECTION_PROBE` 與 `HK_ENGINE_HEALTH`、
  根部掛 `<HkContextMenuProvider>`、應用 chrome 使用 `provideHyperlinkCoordinator(...)`
  與 `configurePopupInsets(...)`。

## 什麼不屬於這裡

本節只索引上下文，不複述元件契約、動作區語法或 Rust crate 教學。動作區槽位順序的唯一家
在[頁面骨架：動作區語法](../design/page-chrome.md)，其執行期排位表 `SLOT_RANK` 在
`useActionBar.ts` 裡；通知帳本的語法唯一家在
[通知中心：關閉語法](../design/notification-center.md)；Rust 主題 provider 在
[主題系統](../system/theme.md)；字體 token 規則在 [Font Stacks](../guides/fonts.md)；
Rust i18n 指南在 [i18n 國際化](../guides/i18n.md)；動畫 API 與預設在各動畫頁。上下文
附帶元件表面時，props 與 slots 仍歸元件頁所有，連結到它而不複製它。

## 相關頁面

- [頁面骨架：動作區語法](../design/page-chrome.md) —— 動作區上下文的語法與槽位唯一家。
- [通知中心：關閉語法](../design/notification-center.md) —— 通知帳本的設計唯一家。
- [主題系統](../system/theme.md) —— Rust 主題 crate 的 provider 與 token。
- [Font Stacks](../guides/fonts.md) —— 三枚字體 token 的角色。
- [i18n 國際化](../guides/i18n.md) —— Rust 的 i18n 指南。
- [動畫系統](../guides/01-animation-system.md) 與 [Animation 動畫系統](../system/animation.md) ——
  動畫庫及其預設。
- [面部外殼](../components/face-shell.md) 與 [管理外殼](../components/admin-shell.md) ——
  提供捲動作用域、選單群組狀態與動作區的外殼。
