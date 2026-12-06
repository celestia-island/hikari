---
title: 緊急警告稍後處理托盤
icon: alarm-clock-off
component:
  layer: layer3
  group: status-feedback
  order: 130
  vue: HkEmergencySnoozeTray
---

# EmergencySnoozeTray 緊急警告稍後處理托盤

`HkEmergencySnoozeTray` 是已稍後處理的緊急警告去的地方：「hide for now」不能讓警告消失，所以帶子最小化為外觀條尾端角落的一個常駐晶片——那是桌機標題列與瀏覽器頁首共用的條。宿主把托盤掛在那裡，就在視窗控制項旁邊。

它是對上游成員的**純組合**：晶片是 `HkPersistentToast`（嚴重度語氣圖示、標籤，以及一張懸停／釘住的細節卡），而那一列是 `HkPersistentToastGroup`（前 N 個可見，其餘收合進 `+N` 計數）。這裡沒有任何自訂的晶片標記。

- 只要 [EmergencyAlert](./emergency-alert.md) 掛著就用它：兩者是一個流程的兩半——帶子給立著的條件，托盤給使用者藏起來的東西。
- 沒有警告被稍後處理時，托盤**完全不渲染任何東西**，所以沒有東西可顯示時，它不佔外觀列任何空間。
- 這個元件**僅限 Vue**——Rust crate 沒有托盤，也沒有緊急 context。

## 匯入

```tsx
import { HEmergencySnoozeTray, snoozeEmergencyAlert, raiseEmergencyAlert } from "@celestia-island/hikari";
```

`HEmergencySnoozeTray` 有兩個 props，都關於寬度：

- `iconOnly`（預設 `false`）把每個晶片收合成它的語氣圖示。何時該用由宿主決定——`useBreakpoint().isMobile` 是預期的驅動者——因為斷點是外觀列的 context，不是托盤自己的事。
- `maxVisible`（預設 `0`，意思是「讓托盤決定」）是在 `+N` 計數接管之前顯示幾個晶片。`0` 解析為 **`iconOnly` 時的 1**、**否則 3**，那正是行動端的單圖示加計數形狀。

它讀共用的緊急警告 context（`useEmergencyAlert`），所以不需要 props 就知道該顯示什麼。

## 晶片：語氣、標籤與細節卡

每個已稍後處理的警告變成一個晶片，語氣跟隨它的嚴重度——`danger` 警告以錯誤語氣渲染，`warning` 警告以警告語氣——標籤是警告的標題。晶片會截斷而不換行，那就是細節卡存在的原因：懸停或聚焦晶片會開啟一張釘住的卡片，顯示原本的輕提示文字（語氣圖示、標題、說明）。

那張卡片就是托盤所說的全部故事。托盤自己的「Show again」按鈕**已退役**——還原已稍後處理的警告現在住在 [NotificationBell](./notification-bell.md) 面板，那是日誌的表面。所以藏起警告的使用者會在兩個地方找到它，而只有鈴鐺能把它帶回來。

晶片不帶文案或關閉可負擔性：它們是提醒列，不是控制表面。

```hikari tsx
import { HEmergencySnoozeTray, raiseEmergencyAlert, snoozeEmergencyAlert } from "@celestia-island/hikari";

raiseEmergencyAlert({
  id: "demo:quota",
  severity: "warning",
  title: "Export quota exhausted",
  description: "Exports resume in the next cycle.",
  code: "QUOTA_EXHAUSTED",
});
snoozeEmergencyAlert("demo:quota");

export default () => (
  <div style={{ display: "flex", justifyContent: "flex-end", alignItems: "center", padding: "12px", gap: "12px" }}>
    <span>session</span>
    <HEmergencySnoozeTray />
  </div>
);
```

範例在模組作用域升起並稍後處理，好讓托盤在首次繪製就有晶片；在真實頁面上，兩個呼叫屬於條件自己的生命週期，不屬於匯入。

## 窄條與收合

用了 `iconOnly` 時，每個晶片丟掉標籤，變成只有語氣字形——仍是真正的按鈕，經由細節插槽仍完全可互動，並經由取自標籤文字的 `aria-label` 被播報。托盤沒有把標籤從輔助技術拿走，只是從像素拿走。

群組顯示前 `maxVisible` 個晶片，其餘渲染一個 `+N` 計數。那個計數是純 span，不是互動元素，所以非常長的一排已稍後處理警告無法從托盤展開——鈴鐺面板才是完整清單。

因為托盤是 `inline-flex` 配 `min-width: 0`，它可以坐在 flex 外觀列裡而不會把那一列撐寬；群組收合溢出，而不是把晶片換到第二行。

```hikari tsx
import { HEmergencySnoozeTray, raiseEmergencyAlert, snoozeEmergencyAlert } from "@celestia-island/hikari";

const ids = ["demo:a", "demo:b", "demo:c", "demo:d"];
for (const [index, id] of ids.entries()) {
  raiseEmergencyAlert({ id, severity: index % 2 === 0 ? "warning" : "danger", title: `Condition ${index + 1}` });
  snoozeEmergencyAlert(id);
}

export default () => (
  <div style={{ display: "grid", gap: "16px", justifyItems: "end", padding: "12px" }}>
    <HEmergencySnoozeTray />
    <HEmergencySnoozeTray maxVisible={2} />
    <HEmergencySnoozeTray iconOnly />
  </div>
);
```

三列是同樣四個已稍後處理警告在三種策略下的樣子：預設（三個晶片加計數）、明確的 `maxVisible={2}`，以及行動端形狀（一個圖示晶片加計數）。

## 它住在哪裡，以及它不做什麼

托盤屬於外觀條的尾端角落，就在視窗控制項旁邊，而且只掛載一次——與 [EmergencyAlert](./emergency-alert.md) 及 [NotificationBell](./notification-bell.md) 相同的每外殼一次規則。它自己的樣式表刻意很小：它定義托盤的行內列與細節卡的內容區塊，別的沒有。晶片的墨色來自上游的語氣類別。

沒有計時器、沒有輪詢、也沒有自己的狀態：托盤在警告 context 變更時重新渲染，而不再被稍後處理的警告（被取消稍後處理、被清除，或重新以作用中升起）就從那一列消失。

```hikari tsx
import { HEmergencySnoozeTray, HEmergencyAlert, raiseEmergencyAlert } from "@celestia-island/hikari";
import { ref } from "vue";

const bars = ref(true);

export default () => (
  <div style={{ display: "grid", gap: "12px" }}>
    <button
      type="button"
      onClick={() => {
        raiseEmergencyAlert({ id: "demo:relay", severity: "warning", title: "Relay degraded", description: "Latency above budget." });
      }}
    >
      Raise a warning (snooze it with the band's own button, or Escape)
    </button>
    <div style={{ display: "flex", justifyContent: "flex-end", gap: "12px", border: "1px dashed #ccc", padding: "8px" }}>
      <HEmergencySnoozeTray iconOnly={bars.value} />
      <button type="button" onClick={() => { bars.value = !bars.value; }}>toggle icon-only</button>
    </div>
    <HEmergencyAlert />
  </div>
);
```

<!-- api:start -->
## API

### Vue

**屬性**

| 名稱 | 類型 | 預設值 | 必填 |
| --- | --- | --- | --- |
| `iconOnly` | `Boolean` | `false` | — |
| `maxVisible` | `Number` | `0` | — |

<!-- api:end -->

## 無障礙

- 每個晶片都是真正的 `<button>`，無障礙名稱來自警告的標題，即使在 `iconOnly` 模式下也一樣——標籤從像素移到 `aria-label`，並沒有被丟掉。語氣由晶片的語氣類別與圖示表達，不是由名稱，所以警告晶片與危險晶片被播報時名稱是同一種。
- 細節卡在懸停**與聚焦**時開啟，所以被截斷的警告標題全文不必指標就能到達。除了把焦點按在晶片上，沒有辦法從鍵盤讓它保持開啟，也沒有任何東西宣告有細節可負擔性存在。
- `+N` 計數是沒有角色、沒有彈出層的純文字：螢幕閱讀器使用者聽得到計數，卻無法從托盤到達被收合的晶片。完整清單——連同還原動作——在鈴鐺面板裡。
- 沒有任何東西被稍後處理時托盤什麼都不渲染，所以外觀列沒有空佔位，也沒有可聚焦的死區。
- 托盤不是即時區域：托盤在畫面上時稍後處理一個警告，只會默默加一個晶片。宣告條件的是警告自己的強制帶；托盤只是讓它保持可見。
- 晶片依 DOM 順序坐在尾端外觀角落，所以閱讀順序是警告順序，不是嚴重度順序：托盤不依語氣排序。

## 相關元件

- [EmergencyAlert](./emergency-alert.md) —— 那個「Hide for now」把警告送到這裡的帶子。
- [NotificationBell](./notification-bell.md) —— 以「Show again」動作列出已稍後處理集的面板。
- [BlockingToast](./blocking-toast.md) —— 另一個關閉被記進日誌而不是丟失的成員。
