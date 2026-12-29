# 字體堆疊

Hikari 只維護一套字體詞彙。應用做出的每一處字體決策都應落到三個 token 之一——絕不是手寫的字面量字體堆疊。

## 字體 token

| Token | 常數（執行期） | 用途 |
|---|---|---|
| `--font-sans` | `HIKARI_FONT_SANS` | UI 介面框架、標籤與所有本地化文案 |
| `--font-reading` | `HIKARI_FONT_READING` | 長文閱讀介面 |
| `--font-mono` | `HIKARI_FONT_MONO` | 僅機器資料（見下方規則） |

這些 token 按設計宣告兩次，兩份副本必須保持位元組一致（由 `src/theme/fontStacks.contract.test.ts` 固定）：

- **靜態樣式表**——`packages/vue/src/scale.scss`（npm 安裝時隨套件內建到 `src/styles/theme/scale.scss`）：負責啟動前繪製，以及任何不掛載執行期上下文的介面。
- **執行期上下文**——`packages/vue/src/theme/fontContext.ts`：每個 webui 都會在啟動時呼叫 `initFontContext()`，它會在 `<html>` 上把 token 重新宣告為內聯 CSS 變數（並沿用已儲存的使用者覆寫值）。

每個拉丁等寬字體之後都跟著 CJK **UI 無襯線**字體（`PingFang SC`、`Microsoft YaHei`、`Noto Sans CJK SC`），最後才是通用的 `monospace` 捕獲字體：拉丁字形以等寬渲染，CJK 字形以 UI 無襯線渲染。這個順序本身就是 CJK 安全契約——通用捕獲字體正是平台 fontconfig 擲骰子的地方，而一個漏掉它、卻又設定了 CJK 字體的等寬字體堆疊會落到隨機的系統等寬字體上。Kai/襯線字體在所有字體堆疊中均被停用。

## 規則：等寬字體只用於機器資料

`--font-mono` 用於**機器資料**：識別碼、實例編號、模型名稱、程式碼、時間戳記、線路字面量——使用者當作資料來讀的 ASCII。

它**絕不**用於本地化或人工撰寫的文字。`t()` 的結果、報告標題、狀態名稱——任何可能包含 CJK（或其他非拉丁文字）的內容——都以 `--font-sans` 渲染。等寬字體堆疊不包含 CJK 字形；把本地化文案放進等寬字體會讓每個非拉丁字形落到依賴平台的回退字體上，與介面其餘部分明顯不一致（2026-11-07 主題圖事故：「创建中」在 Linux 上以隨機系統等寬字體渲染）。

一個膠囊（pill）可以同時承載兩種字體——以等寬渲染識別，以無襯線渲染本地化狀態（條件 class／兩個 span）。絕不對混合內容整體套用等寬字體。

## 工具層必須別名到 token

如果宿主應用提供工具類（UnoCSS / Tailwind 主題），它們的 `font-mono` / `font-sans` 條目必須別名到這些 token：

```ts
fontFamily: {
  sans: "var(--font-sans)",
  mono: "var(--font-mono)",
}
```

在工具類中直接寫字面量字體堆疊會繞過上面兩份副本——它看不到執行期上下文，收不到 CJK 安全修正，還會產生漂移（下游某個 `JetBrains Mono, Fira Code, …, mono` 工具類正是這樣發布的，CJK 覆蓋為零）。規範的字面量字體堆疊只存在於兩個地方：`fontContext.ts` 與 `scale.scss`。一份 Sass 變數回退副本（`src/components/_hikari-vars.scss`）為元件樣式表使用的 `var(--font-*, …)` 回退鏡像了這兩個字體堆疊——全部四份副本都由 `fontStacks.contract.test.ts` 相互固定，因此在其他任何地方新增字體都意味著要更新每一份副本，否則測試套件就會失敗。