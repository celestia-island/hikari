# 超連結：全家族唯一協調器

hikari 內的一次連結啟動不會直接呼叫 `window.open` 或賦值 `location.href`：它先對 href 分類，
交給宿主解析，再送入唯一一個具環境意識的開啟器——這個模組級協調器。瀏覽器面把外部 URL 開在
新分頁，並把 `mailto:`/`tel:`/其他 scheme 交給作業系統；原生外殼把外部 URL 交給系統瀏覽器，
並且拒絕把 webview 導覽到自己的應用來源。家族內每個錨點表面都走這一個入口。

## 上下文

`openHyperlink(href, opts?)` 是唯一入口：`classifyHyperlink(href)` 回傳 `external`、`mailto`、
`tel`、`internal` 或 `other` 之一；`useHyperlinkCoordinator()` 回傳帶宿主覆寫或內建預設值的
活動 `{ resolve, open }` 配對；然後開啟器執行。函式兌現為實際打開的 URL（或 `null`，表示
這次啟動被吞掉——宿主解析器回傳 null、外殼內同源的內部連結被拒、危險 scheme，或開啟器
失敗）。預設解析器原樣回傳 href；`provideHyperlinkCoordinator(coordinator | null)` 在引導時
註冊宿主那一半，傳 `null` 會把它重設為預設值。

分類保持嚴格：任何沒有顯式 scheme 的東西（`#section`、相對路徑或根路徑）都是 `internal`；
`http`/`https` 是 `external`；`mailto` 與 `tel` 各有自己的類別；其他 scheme 一律是 `other`，
因此自訂協定（`vscode:`、`zoommtg:` 等）能到達 OS 處理器。開啟器在任何導覽之前就在這個唯一
入口上執行危險 scheme 封鎖清單——可執行腳本的 scheme，包括混淆拼寫，永遠不會到達宿主提供的
`open`——而回答這項檢查的謂詞是模組內部的（`isDangerousHref` 不在 barrel 中匯出）。
`openExternalHyperlink(url)` 是原生外殼開啟器：它依序嘗試有文件記載的 `__TAURI__` 開啟器、
舊版外殼橋、`plugin:opener|open_url` IPC，最後回退到 `window.open`。

一次啟動攜帶選填的 `source`（`markdown`、`about`，或缺省的 `host`）與選填的不透明
`linkContext` 標籤。宿主解析器用標籤限定解析範圍：chest 把它 vendored 的協定文件標為
`protocol`，並把其中的相對連結解析到文件站，其餘連結原樣不動。宿主那一半是引導期註冊，
不是元件的職責，所以它放在純 `ts` 區塊裡，而不是活卡片：

```ts
import { provideHyperlinkCoordinator } from "@celestia-island/hikari";

provideHyperlinkCoordinator({
  resolve(info) {
    if (info.linkContext === "protocol") {
      return new URL(info.href, "https://docs.celestia.world/meta/").href;
    }
    return info.href;
  },
});
```

解析器回傳要打開的 URL，或回傳 `null` 吞掉這次啟動；選填的 `open(url, info)` 那一半替換
開啟器本身，而 false 判決或拋出的錯誤會作為被拒連結上報。下面的演示卡片絕不呼叫這項註冊：
它作用於整個頁面，屬於宿主引導。

## 一個可運作的例子：分類 href

卡片用純函式 `classifyHyperlink` 分類五個樣本 href，並提供一個活的開啟按鈕。按鈕呼叫
`openHyperlink("https://example.com")`，走協調器內建的網頁開啟器開一個新分頁，並在狀態
行報出它交付的 URL；卡片本身絕不離開當前頁面。

```hikari tsx
import { ref } from "vue";
import { classifyHyperlink, openHyperlink } from "@celestia-island/hikari";

const samples = [
  "https://example.com/docs",
  "mailto:help@example.com",
  "tel:+12025550123",
  "./scroll.html",
  "vscode://file/example",
];

export default {
  setup() {
    const opened = ref<string | null>(null);

    function open() {
      void openHyperlink("https://example.com").then((url) => {
        opened.value = url;
      });
    }

    return () => (
      <div style={{ display: "grid", gap: "8px" }}>
        <table>
          <thead>
            <tr>
              <th>href</th>
              <th>kind</th>
            </tr>
          </thead>
          <tbody>
            {samples.map((href) => (
              <tr key={href}>
                <td>{href}</td>
                <td>{classifyHyperlink(href)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <button type="button" onClick={open}>Open https://example.com through the coordinator</button>
        <p>{`opened: ${opened.value ?? "nothing opened yet"}`}</p>
      </div>
    );
  },
};
```

`classifyHyperlink` 是純函式，所以表格每次渲染都重新計算而沒有副作用；按鈕是唯一的活開啟器，
它在新瀏覽器分頁裡打開 `https://example.com`。`opened` 顯示協調器報告已交予開啟器的 URL，
或在瀏覽器拒絕彈窗時停在佔位文字上。

## 誰消費它

- **`HkAboutModal`** —— 它的錨點呼叫 `openHyperlink(href, { source: "about" })`，讓環境而不是
  webview 選擇目的地。
- **`HkMarkdownRenderer`** —— 它的委派點擊處理器呼叫
  `openHyperlink(href, { source: "markdown", linkContext })`；`linkContext` prop 標記渲染出的
  錨點，chest 的協定對話框傳入 `protocol`。
- **chest 的宿主服務** —— `services/hyperlinkCoordinator.ts` 透過
  `provideHyperlinkCoordinator({ resolve })` 為帶 `protocol` 標籤的連結註冊解析器，並把命令式
  外部連結交給 `openHyperlink`。
- **原生外殼** —— 預設開啟器把外部 URL 交給 `openExternalHyperlink`，後者在 `window.open` 之前
  依序嘗試 Tauri 開啟器橋。

## 什麼不屬於這裡

元件或宿主直接呼叫 `window.open` 或賦值 `location.href` 就是協調器的一次分叉：它繞開分類、
危險 scheme 檢查與原生外殼的同源拒絕，並把登入視窗 404 缺陷重新放出來。需要不同目的地的
宿主在引導時註冊一次 `resolve`/`open`，而不是從元件裡呼叫 `provideHyperlinkCoordinator`——
協調器是頁面級單例，第二次註冊會靜默替換第一次。

本頁擁有執行期的協調器；錨點表面的 props 與 slots 在各自的元件頁上。`isDangerousHref` 是模組
內部的，不是公開 barrel 匯出，所以本頁只按行為記錄它，而不是當作可 import 的 API。超連結
協調器沒有 Rust 鏡像，所以這裡不提供 Rust fence。

## 相關頁面

- [關於對話框](../components/about-modal.md) —— 以 `source: "about"` 呼叫協調器的錨點表面。
- [Markdown 渲染器](../components/markdown-renderer.md) —— 帶 `linkContext` prop 的委派點擊表面。
- [協議對話框](../components/protocol-modal.md) —— 宿主把其連結標為 `protocol` 的協定文件對話框。
- [輕提示與覆蓋層：回饋上下文](./toast-and-overlays.md) —— 姊妹回饋上下文。
- [總覽](./overview.md) —— 本節索引與引導順序清單。
