# 捲動：一個作用域，一個仲裁者

一個組合視圖整體作為一個表面捲動，而不是一堆各自為政的捲動盒：指標所在的捲動器
優先，一次越過其末端的捲動會在同一事件裡落到主視口上。hikari 把這份仲裁收進唯一
上下文——`provideScrollScope` 及其仲裁者——組合視圖的每個捲動區域都加入它，而不是用
各自的 `overflow-y: auto` 與頁面較勁。被取代的主視口優先裁決（#1791）已經作廢：
自 2026-12-28 起，指標所在的 panel 在還有餘量時就接收手勢。

## 上下文

`provideScrollScope({ id?, root? })` 在擁有捲動表面的視圖的 setup 裡呼叫一次
（`HkFaceShell` 在 document 模式下為它的外殼根呼叫它；stage 模式不提供任何作用域，
因為它的 face 各自擁有捲動）。它提供一個 `ScrollScope`：只讀的 `HTMLElement -> role`
註冊表、`primary` ref（由最新存活的 primary 註冊自動填入）、`register(el, role)`
（呼叫方 effect 作用域結束時自動註銷），以及可序列化的 `debugState()`。`root` 選項是
一個會讀 ref 的 getter：捕獲階段、非被動的 wheel 監聽器安裝在那個元素上並隨它搬移，
因此模板 ref 可以在 setup 之後才解析完成。`useScrollScope()` 回傳最近的 scope 或
`null`；在元件實例之外呼叫絕不發出警告。

存在三種角色：`primary` 是視圖主內容視口，也是接力目標；`panel` 是指標仲裁的側區；
`overlay` 是其他一切（氣泡、下拉、對話框、表格）——由覆蓋捲動條引擎自動註冊，從不參與
仲裁。`installScrollScopeArbitration(root, scope)` 是薄薄的 DOM 外殼；
`arbitrateWheel(registry, primary, event)` 是對註冊表快照與事件數字的純決策，因此決策表
無需 DOM 事件即可單元測試。`wheelDeltaPixels(event, pagePx)` 正規化滾輪增量（行模式
乘以 `SCROLL_WHEEL_LINE_PX`），只餵給捲動距離，從不參與決策。

## 仲裁器決策表

第一條命中者生效，而每個原生判決都讓瀏覽器保持原樣：

- 按住 ctrl 或 meta → 原生（瀏覽器縮放組合鍵）。
- `deltaY` 為 0，或 `|deltaX|` 壓過 `|deltaY|` → 原生（水平意圖；只有垂直主導
  的手勢才被仲裁）。
- `composedPath()` 裡沒有已註冊的元素 → 原生。
- 最深命中元素的角色不是 `panel` → 原生（`primary` 與 `overlay` 已是指針最直接
  的意圖）。
- panel 朝手勢方向已無餘量（最多 0.5px 可捲）→ 在 primary 還有餘量時，把**整段**
  換算距離交給 primary；沒有可用的 primary 時，panel 以原生方式保留事件。
- panel 還有餘量 → panel **先**走，由手勢距離驅動並夾限到它的剩餘範圍，殘量在**同一**
  事件裡接力給 primary。

## 覆蓋捲動引擎、捲動視窗與註冊器

`HkScrollContainer` 是建構捲動器的標準方式，它的 `scopeRole` prop 把角色轉交給覆蓋捲動
引擎的 attach：`HkFaceShell` 為它在 document 模式下的內容視口傳 `primary`，`HkSidebar`
傳 `panel`，省略 `scopeRole` 時預設為 `overlay`。忽略作用域的視圖也是安全的：
`attachOverlayScrollbars` 會把每個它接上的視口註冊為 `overlay`，所以任何捲動區域原則上
都掛在上下文上，即使它從不被仲裁。

捲動視窗是 `HkScrollContainer mode="windowed"` 的虛擬化上下文：它為自己的子樹呼叫
`provideScrollWindow(viewportRef, overscanScreens)`，而 `HkWindowedItem` 透過
`useScrollWindow()` 注入它（在視窗容器之外回傳 `null`）。兩個函式都住在
`@celestia-island/hikari/runtime`，不在 root barrel 裡。捲動進度註冊器是第三個捲動
上下文：`HK_SCROLL_PROGRESS_REGISTRAR` 由 `HkScrollProgressDock` 提供，並由 `HkTable` 與
`HkCardList` 注入；dock 同時注入容器視口與宿主鍵，而 `HkFaceShell` 用 `ALLOWED` 鍵
（它的 `scrollProgress` prop）開關整個功能。

## 一個可運作的例子：一個作用域，兩個捲動器

這張卡片在包裝元素上提供自己的作用域，並在其中放一個 panel 與一個 primary。把指標
移到左側 pane 上捲動：panel 還有餘量時手勢由它接收，panel 到末端後同一手勢繼續
進入 primary——邊界處不會丟掉一格滾輪。

```hikari tsx
import { defineComponent, ref, type CSSProperties } from "vue";
import { HkScrollContainer, provideScrollScope } from "@celestia-island/hikari";

const rows = Array.from({ length: 24 }, (_, index) => `Row ${index + 1}`);
const pane: CSSProperties = { height: "200px", width: "100%" };

export default defineComponent({
  name: "ScrollScopeDemo",
  setup() {
    const root = ref<HTMLElement | null>(null);
    provideScrollScope({ id: "docs-scroll-demo", root: () => root.value });
    return () => (
      <div ref={root} style={{ display: "flex", gap: "12px", height: "220px" }}>
        <div style={{ width: "40%", height: "100%" }}>
          <HkScrollContainer scopeRole="panel" style={pane}>
            <div style={{ display: "grid", gap: "8px" }}>
              {rows.map((row) => (
                <p key={row}>{`Panel ${row}`}</p>
              ))}
            </div>
          </HkScrollContainer>
        </div>
        <div style={{ width: "60%", height: "100%" }}>
          <HkScrollContainer scopeRole="primary" style={pane}>
            <div style={{ display: "grid", gap: "8px" }}>
              {rows.map((row) => (
                <p key={`p-${row}`}>{`Primary ${row}`}</p>
              ))}
            </div>
          </HkScrollContainer>
        </div>
      </div>
    );
  },
});
```

每個 pane 保留自己的覆蓋捲動條與自己的鍵盤捲動；仲裁器只改變滾輪事件落到哪裡。作用域
從最後一次存活的 primary 註冊讀取 `primary`，所以兩個角色從不繫結到 DOM 順序。

## 一個可運作的例子：視窗化列

同一個容器切到 `windowed` 模式就提供捲動視窗上下文；每個 `HkWindowedItem` 只在視口加
overscan 緩衝內渲染真實內容，其餘位置渲染已測量的佔位。兩百列之所以仍然便宜，是因為
遠處的列是佔位，不是缺席的內容。

```hikari tsx
import { type CSSProperties } from "vue";
import { HkScrollContainer, HkWindowedItem } from "@celestia-island/hikari";

const items = Array.from({ length: 200 }, (_, index) => `Windowed row ${index + 1}`);
const pane: CSSProperties = { height: "200px", width: "100%" };

export default () => (
  <HkScrollContainer mode="windowed" overscanScreens={1} style={pane}>
    <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
      {items.map((item) => (
        <HkWindowedItem key={item} overscanScreens={1} estimatedHeight={64}>
          <p>{item}</p>
        </HkWindowedItem>
      ))}
    </div>
  </HkScrollContainer>
);
```

視窗之外的列在第一次被測量之前，以估算高度渲染佔位；容器在測量之後透過 `onceFrame`
得知它們的真實高度，而不是靠計時器。

## 誰消費它

- **外殼** —— `HkFaceShell` 在 document 模式下提供作用域，並在外殼根上安裝仲裁器；
  `HkAdminShell` 組合它並繼承同一個上下文。
- **捲動元件** —— `HkScrollContainer`、`HkSidebar`、`HkDrawer`、`HkModal`、`HkPopover`、
  `HkSelectPanel`、`HkTable`、`HkMasterDetail`、`HkNotificationBell`、`HkSearchTrigger`、
  `HkMarkdownEditor`、`HkMarkdownRenderer`、`HkTemplateField` 與 `HkErrorLanding` 讀取
  `useScrollScope`。
- **視窗化家族** —— `HkWindowedItem` 注入捲動視窗；視窗本身由 `windowed` 模式下的
  `HkScrollContainer` 提供。
- **捲動進度 dock** —— `HkScrollProgressDock` 提供註冊器；`HkTable` 與 `HkCardList`
  注入它並回報自己的列幾何。
- **下游宿主** —— lagrange 與 chest 透過 `HkFaceShell` 繼承作用域，不直接呼叫
  `useScrollScope`。

## 什麼不屬於這裡

宿主自己再掛一個文件級 wheel 監聽器來決定哪個 pane 捲動，就是仲裁器的一次分叉：
它要重新學一遍指標優先裁決、epsilon 餘量判斷與同事件接力，而同一頁面上兩個仲裁器
會互相打架。不該被仲裁的 pane 保持 `overlay` 即可——覆蓋捲動條已經註冊了它。這個
上下文目前還沒有 Rust 鏡像：Rust 側的 `face_shell.rs` 明確宣告 scroll scope 僅限 Vue，
要做出鏡像還需要 tairitsu registry 與 wheel hook 的工作；在它落地之前不要承諾 Rust
fence。

## 相關頁面

- [捲動容器](../components/scroll-container.md) —— 作用域的元件面，含 `scopeRole`、
  `mode` 與覆蓋外觀。
- [視窗化項目](../components/windowed-item.md) —— 視窗化上下文的一列。
- [捲動進度停靠](../components/scroll-progress-dock.md) —— 註冊器提供者及其跳轉面。
- [側欄](../components/sidebar.md) —— `panel` 註冊。
- [面部外殼](../components/face-shell.md) —— 提供作用域並安裝仲裁器的文件所有者。
- [頁面骨架：動作區語法](../design/page-chrome.md) —— 捲動上下文所處的外殼語法。
