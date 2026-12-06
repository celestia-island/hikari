---
title: 主從視圖
icon: columns-2
component:
  layer: layer3
  group: page-scaffold
  order: 400
  vue: HkMasterDetail
---

# MasterDetail 主從視圖

`HkMasterDetail` 是家族標準的雙窗格名冊加詳情主控台——收件匣、重播瀏覽器、審計日誌、成員名冊：任何「選一列就在清單旁顯示它」的清單。一條滿高 flex 列由**宿主界定**（根上 `height: 100%`）：名冊欄是貼齊的固定側欄，詳情區取其餘空間、在內部捲動，且**不帶卡片外觀**——沒有圓角、沒有陰影、沒有裝訂邊。頁面本身永不捲動。

- 當一列與它的內容必須同時可見、而名冊長到需要自己的捲動時用它。
- 詳情是**版面區域**，不是浮動卡片。那是已記錄的產品裁決，所以不要用卡片把窗格包起來。
- 選取歸宿主：元件取 `detailOpen` 並交回 `close`。它從不擁有哪些列被選取。
- 在名冊與詳情之間切換而不是兩者同時顯示的頁面是 [AdaptiveDialog](./adaptive-dialog.md)；記錄網格是 [AdminTablePage](./admin-table-page.md)。

## 匯入

```tsx
import { HkMasterDetail, type HkMasterDetailSlots } from "@celestia-island/hikari";
```

`HkMasterDetail` **沒有 Rust 對應物**——crate 沒有 `MasterDetail`——所以下面三節都是 TSX 圍欄。

## 兩個窗格、頁首帶與關閉可負擔性

名冊欄寬 `listWidth`（預設 `"20rem"`），帶 1px 分隔線；詳情取剩餘寬度。`listWidth` 取純 CSS **寬度**，不是網格軌道：看起來像軌道的值（`minmax(…)`、`1fr`、`repeat(…)`）會被拒絕並替換成 `20rem`，每個不同的壞值只在開發環境警告一次。已退役的文法是軌道，那作為寬度是無效的——瀏覽器丟掉宣告，欄就塌了。

詳情窗格的頁首帶（`.hk-master-detail-detail-head`）只在它有東西時渲染：宿主的 `actions` 插槽、關閉可負擔性，或兩者。關閉可負擔性本身只在詳情**開啟**且已綁 `close` 監聽器時渲染——宿主無法取消選取的窗格沒有按鈕可按，關閉的窗格沒有東西可關。動作排在關閉按鈕之前。

`detailTitle` 是必填的：它命名詳情區域，而在窄視窗形態裡成為視窗的可見標題。

```hikari tsx
import { HkMasterDetail } from "@celestia-island/hikari";
import { ref } from "vue";

const messages = [
  { id: "m-1", from: "ada", subject: "Edge rollout", body: "Can we stage the rollout on edge-eu first?" },
  { id: "m-2", from: "grace", subject: "Budget", body: "The October budget is 12% over the plan." },
  { id: "m-3", from: "linus", subject: "Incident 41", body: "Postmortem draft is in the wiki under IR-41." },
];

const selected = ref<string | null>("m-1");

export default () => (
  <div style={{ height: "320px", border: "1px solid rgb(var(--color-text) / 12%)" }}>
    <HkMasterDetail
      detailOpen={selected.value != null}
      detailTitle="Message"
      emptyTitle="Pick a message"
      emptyDescription="The roster on the left lists every message in this mailbox."
      listWidth="16rem"
      onClose={() => { selected.value = null; }}
      v-slots={{
        list: () => (
          <ul style={{ listStyle: "none", margin: 0, padding: 0 }}>
            {messages.map((message) => (
              <li key={message.id}>
                <button
                  type="button"
                  aria-current={selected.value === message.id ? "true" : undefined}
                  onClick={() => { selected.value = message.id; }}
                  style={{ display: "block", width: "100%", textAlign: "left", padding: "8px" }}
                >
                  {message.subject}
                </button>
              </li>
            ))}
          </ul>
        ),
        detail: () => {
          const message = messages.find((entry) => entry.id === selected.value);
          return message ? (
            <article>
              <h2>{message.subject}</h2>
              <p>{message.from}</p>
              <p>{message.body}</p>
            </article>
          ) : null;
        },
      }}
    />
  </div>
);
```

## 窄視窗區：兩種形態

在 `splitAt`（預設 `768`，家族手機斷點）以下有兩種窄形態，而適用哪一種關乎**關閉**，不是寬度：

- 綁了 `close` 的宿主可以取消選取，所以詳情搭 `HkModal`（在手機上停靠成底部底板）。模態保持**掛載**並由 `detailOpen` 驅動，所以關閉會跑視窗自己的離開動態並還原焦點——在關閉中途卸載它會讓鍵盤焦點被困在 `<body>`。
- **沒有**綁 `close` 的宿主無法取消選取。模態會把使用者困在它的遮幕、焦點陷阱與內容體滾動鎖後面，所以詳情改為佔滿整欄——導覽歸宿主，完全沒有覆蓋層。

### 為什麼每個渲染都重新決定形態

那個決定刻意每次渲染都重讀：`instance.vnode.props.onClose` 是不追蹤的讀取，所以 computed 會鎖住第一個答案，而在掛載之後才綁 `close` 的宿主會卡在錯誤的形態。

```hikari tsx
import { HkMasterDetail } from "@celestia-island/hikari";
import { ref } from "vue";

const items = ["Alpha", "Bravo", "Charlie"];
const picked = ref<string | null>(null);

// A dismissable host: on a narrow viewport this pane becomes the window.
export default () => (
  <div style={{ height: "300px" }}>
    <HkMasterDetail
      detailOpen={picked.value != null}
      detailTitle="Item"
      closeLabel="Close item"
      onClose={() => { picked.value = null; }}
      v-slots={{
        list: () => (
          <ul style={{ listStyle: "none", margin: 0, padding: 0 }}>
            {items.map((item) => (
              <li key={item}>
                <button type="button" onClick={() => { picked.value = item; }}>{item}</button>
              </li>
            ))}
          </ul>
        ),
        detail: () => <p>{picked.value}</p>,
        actions: () => <button type="button">Copy</button>,
      }}
    />
  </div>
);
```

把預覽調到 768px 以下，同一份標記就變成底部底板；刪掉 `onClose` 綁定，它就改成流內的一欄。元件其餘部分什麼都不變。

## 空狀態、捲動軌道與插槽

寬版面下 `detailOpen` 為 false 時，詳情窗格渲染 `HkEmptyState`（`boxed`，帶 `emptyTitle` / `emptyDescription` / `emptyIcon`）而不是詳情——空白的右半會讀起來像壞掉的版面。`emptyTitle` 回落到本地化的「Nothing selected」。

兩種流內形態都擁有接在窗格上（永不接在捲動盒上）的**覆蓋捲動條軌道**，因為捲動盒裡的軌道會隨內容旅行。窄**視窗**形態沒有自己的：`HkModal` 的內容體在捲動，而它的軌道是模態的。

三個插槽都是單純渲染，而窗格**不發任何狀態**：`list` 是名冊欄，`detail` 是被選的內容體，`actions` 是尾端頁首動作（在關閉可負擔性之前渲染）。

```hikari tsx
import { HkMasterDetail } from "@celestia-island/hikari";
import { ref } from "vue";

const entries = Array.from({ length: 24 }, (_, i) => ({ id: `row-${i}`, label: `Replay ${i + 1}` }));
const open = ref(false);

export default () => (
  <div style={{ display: "grid", gap: "12px" }}>
    <div style={{ height: "260px" }}>
      <HkMasterDetail
        detailOpen={open.value}
        detailTitle="Replay"
        emptyTitle="No replay selected"
        emptyDescription="Pick a replay from the roster."
        splitAt={4000}
        v-slots={{
          list: () => (
            <div>
              <div style={{ display: "flex", justifyContent: "space-between", padding: "8px", fontSize: "12px" }}>
                <span>Replays</span>
                <span>{entries.length}</span>
              </div>
              <ul style={{ listStyle: "none", margin: 0, padding: 0 }}>
                {entries.map((entry) => (
                  <li key={entry.id}>
                    <button type="button" onClick={() => { open.value = true; }} style={{ width: "100%", textAlign: "left", padding: "6px 8px" }}>
                      {entry.label}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          ),
          detail: () => {
            const last = entries[entries.length - 1];
            return (
              <div>
                <p>Frame timeline for {last?.label}.</p>
                {Array.from({ length: 20 }, (_, i) => (
                  <p key={i} style={{ margin: 0 }}>t = {i * 0.5}s</p>
                ))}
              </div>
            );
          },
        }}
      />
    </div>
    <button type="button" onClick={() => { open.value = !open.value; }}>Toggle detail</button>
  </div>
);
```

`splitAt={4000}` 在任何真實視窗區強迫窄流內形態，那是看窗格的軌道與捲動在旁邊沒有名冊時仍可運作的最簡單方式。

<!-- api:start -->
## API

### Vue

**屬性**

| 名稱 | 類型 | 預設值 | 必填 |
| --- | --- | --- | --- |
| `detailOpen` | `Boolean` | `false` | — |
| `detailTitle` | `String` | — | ✓ |
| `emptyTitle` | `String` | `""` | — |
| `emptyDescription` | `String` | `undefined` | — |
| `emptyIcon` | `[Object, Function] as PropType<Component>` | `undefined` | — |
| `listWidth` | `String` | `"20rem"` | — |
| `splitAt` | `Number` | `768` | — |
| `closeLabel` | `String` | `undefined` | — |

**事件**

| 事件 | 負載 |
| --- | --- |
| `close` | — |

<!-- api:end -->

## 無障礙

- 詳情區是 `section`，帶由 `detailTitle` 命名的 `role="region"`，所以它是螢幕閱讀器使用者能跳到的地標——那就是 `detailTitle` 是必填而不是選填的原因。
- 關閉可負擔性是純圖示的 `HkIconButton`，其 `aria-label` 是 `closeLabel`（預設本地化「Close」），而它只在有 `close` 監聽器且詳情開著時才渲染——什麼都做不了的控制項永不在 Tab 順序裡。
- 窄視窗形態裡同一個 `closeLabel` 被轉發給模態自己的關閉按鈕，所以宿主自訂的標籤在兩種形態讀起來完全一樣。
- 名冊欄**沒有**內建角色或名稱：`list` 插槽的內容擁有它的語意（一個 `ul`、一個表格、一個 `HkScrollContainer`）。元件不為它命名。
- 空狀態是 `HkEmptyState`，它從 `emptyTitle` 命名自己；若兩個窗格對螢幕閱讀器來說含糊，宿主的 `list` 插槽該說明哪個是哪個。
- 窗格的捲動軌道是裝飾性外觀；捲動本身是原生的，所以鍵盤使用者以正常焦點在窗格中移動，不是用軌道。

## 相關元件

- [AdminTablePage](./admin-table-page.md) —— 名冊頁：帶頁首與狀態的滿頁清單，當詳情不需要留在畫面上時。
