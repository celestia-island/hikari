# 軟導覽:全家族唯一路由上下文

一次站內跳轉要麼原地換掉頁面，要麼就是一次整頁導覽——而任何失敗都必須落到整頁導覽上，
絕不落在一張死頁面上。全家族只有**一個**軟導覽上下文：hikari 的
`runtime/softNavigation.ts`。每個想要無白閃跳轉的 MPA 宿主——今天是 lagrange 文件殼，
將來任何宿主執行期——裝上它、接兩個回呼，絕不各寫一份私有的 fetch/swap/回退序列。

## 回退階梯

軟導覽只是最佳化，絕不是正確性的依賴。任何失敗都落到整頁瀏覽器導覽（一般的 MPA 路徑）上：

- **安裝之前**——宿主啟動前的程式化 `navigateTo` 走 `location.assign`。
- **閘門**——不是同源文件的 URL（跨源、非 `.html`）在自己的閘門處走一般導覽。
- **fetch/parse 失敗**——舊頁面還活著；`location.assign` 重新導覽。
- **拆除之後換頁失敗**（外殼掛載點消失、拋錯的 update 回呼重試也失敗）——`location.assign`
  是誠實的出口：目標頁面自己的啟動恢復隨後在一個全新文件上執行。
- **換頁之後掛載失敗**——同樣是 `location.assign`。舊行為（記日誌然後繼續）留下的是
  「URL 已前進，頁面已死」：啟動契約已在一個再也滿足不了它的文件上跑過，而且永遠不會
  有人來恢復。重新載入會重跑整份契約。

## 提交次序承重

在 View Transition 之下，update 回呼——因而是 DOM 換頁——是**延後**的。在
`updateCallbackDone` 落定之前就 push history 並重跑宿主的 mount，水合的是**舊**標記：
讀者看到的是新內容卻什麼都沒接上，嚴格劣於這個路由器要消除的白閃。流水線在 `pushState` +
`rerun` **之前**等待 `updateCallbackDone`（在真實 Chromium 中實測；這個缺陷在 lagrange #224
裡躲過了六輪全綠的複審，因為 happy-dom 沒有 View Transition）。

一個**已 resolve** 的 `updateCallbackDone` 說的是「回呼跑過了」，不是「換頁落地了」——外殼
消失會讓換頁在一個完全 resolve 的過渡裡回傳 false。回呼的判詞穿過 await 傳出來，失敗的
提交就換手交給回退階梯。

## 唯一上下文

`installSoftNavigation(host, options)` 每頁安裝一次流水線（第二次安裝是大聲的 no-op：
發出警告並保留第一個註冊的宿主）：

- `applyPayload(payload)` / `applyMarkup(markup)` —— 兩個換頁寫入器（真實宿主把 payload
  與 markup 放在不同的節點裡）。回傳 false 報告節點消失；路由器走回退，而不是原地吞下
  這個失敗。
- `unmountPage()` —— 在任何 markup 寫入**之前**拆掉離去頁面的活 app。
- `rerun()` —— 讓換好的文件活起來。rejection 走回退階梯。
- `select(doc)` —— 選填；從取回的文件裡抽出那幾塊。預設讀 `#lagrange-page-data`（payload）
  與 `#app`（markup）——即文件殼的形狀。
- `applyMeta(doc)` —— 選填；預設從取回的文件寫入 `document.title`、`<html lang>` 與 meta
  description。一次軟導覽如果把舊頁面的分頁標題和語言留在後面，就是缺陷（lagrange #224
  的殘留，這個預設值將其關閉）。
- `onPush()` —— 選填；預設在全新導覽時把視口捲到頂部（上一頁／下一頁項目經瀏覽器的
  `scrollRestoration` 恢復各自的捲動位置）。
- `options.documentSuffix` —— 可軟導覽的 pathname 後綴，預設 `".html"`。

`navigateTo(href)` 是程式化入口（側欄連結、locale 選擇器）：安裝之前走 `location.assign`；
安裝之後跑與點擊相同的流水線。攔截排除修飾鍵點擊、非主要按鈕、`target` != `_self`、
`download` 連結、**任何帶 fragment 的目標**（pushState 提交無法送達錨點捲動——瀏覽器的
hash-jump 只在真實導覽上運行，所以 fragment 連結走整頁導覽，由它原生處理捲動），以及
跨源／非文件的 href。

流水線在安裝時向執行期註冊表（`readHkRuntime("softNavigation")`）自報，並在每次軟導覽與
每次整頁導覽回退時打脈衝，因此現場出現的次數可以計算。

## 一個可運作的例子

預設形狀是匯出的，宿主可以直接複用，不必重寫文件殼的選擇器。卡片在掛載時解析一份小樣本
文件，並展示 `defaultSelect` 抽出的東西：來自 `#lagrange-page-data` 的 payload JSON，以及
`#app` 內的 markup。

```hikari tsx
import { onMounted, ref } from "vue";
import { defaultSelect } from "@celestia-island/hikari/runtime";

const sampleHtml = `<!doctype html>
<html lang="en">
  <head><title>Components — Button</title></head>
  <body>
    <script id="lagrange-page-data" type="application/json">{"page":"button"}</script>
    <div id="app"><main>Button page body</main></div>
  </body>
</html>`;

export default {
  setup() {
    const payload = ref<string | null>(null);
    const markup = ref<string | null>(null);

    onMounted(() => {
      const doc = new DOMParser().parseFromString(sampleHtml, "text/html");
      const selected = defaultSelect(doc);
      payload.value = selected ? selected.payload : null;
      markup.value = selected ? selected.markup : null;
    });

    return () => (
      <div style={{ display: "grid", gap: "8px" }}>
        <p>{`payload: ${payload.value ?? "not read yet"}`}</p>
        <p>{`markup: ${markup.value ?? "not read yet"}`}</p>
      </div>
    );
  },
};
```

缺少任一節點時，`defaultSelect` 回傳 `null`，流水線把它當作「這個宿主渲染不了該頁」，交回
整頁導覽的回退階梯。`doc` 參數是流水線已經 fetch 好的目標文件——回呼自己從不 fetch。

文件殼在引導時已裝好流水線；活卡片絕不能再次呼叫 `installSoftNavigation`（第二次安裝會
警告並保留第一個宿主）。`navigateTo` 是已安裝外殼暴露的程式化入口，下面的按鈕就用文件殼
自己的安裝來原地跳到另一頁。

```hikari tsx
import { navigateTo } from "@celestia-island/hikari/runtime";

export default () => (
  <div style={{ display: "grid", gap: "8px" }}>
    <button
      type="button"
      onClick={() => { void navigateTo("../components/button.html"); }}
    >
      Open the Button page through soft navigation
    </button>
    <p>Clicking leaves this page without a white flash; the docs shell swaps it in place.</p>
  </div>
);
```

點擊確實會離開本頁：文件殼已經裝好上下文，所以 `navigateTo` 走它的 fetch、換頁與提交
次序，而不是直接賦值 `location`。在尚未安裝路由器的宿主裡，同一個呼叫退回
`location.assign`——上面回退階梯的第一級。

## 誰消費它

- **lagrange 文件殼** —— 把 `applyPayload`/`applyMarkup` 接到它的 `#lagrange-page-data`
  script 標籤與 `#app` 掛載點，把 `rerun` 接到它的頁面 setup，並為側欄與 locale 選擇器
  import `navigateTo`。它自身不持有任何 fetch/swap 程式碼。
- **將來任何 MPA 宿主** —— import 同一個模組級流水線，即持有同一條回退階梯、同一個提交
  次序，以及同一道攔截閘門。

## 什麼不屬於這裡

宿主為站內跳轉自行 import `fetch` + `innerHTML` 換頁 + `history.pushState`，就是路由器的
一次分叉：重新學一遍執行期已處理的 VT 次序、陳舊導覽丟棄與回退階梯，並且每多一個呼叫者
就把死頁面缺陷重新武裝一次。例外是根本觸不到 bundle 的宿主邊界——而那種情況也必須大聲
複製契約本身。

## 相關頁面

- [總覽](./overview.md) —— 本節地圖與引導順序清單。
- [剪貼板:全家族唯一上下文](./clipboard.md) —— 同一波遷入的姊妹 MPA 上下文。
- [面部外殼](../components/face-shell.md) —— 宿主 select 要換頁的外殼掛載點。
- [頁面骨架：動作區語法](../design/page-chrome.md) —— 軟導覽必須保持一致的頁面 chrome。
