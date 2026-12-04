# Input 輸入框

Input 元件是基礎的表單輸入元件，支援多種狀態和自訂樣式。

## 三層級設定

Input 元件支援三層級 CSS 變數設定架構：

- **Layer1 (基礎層級)**: 透過主題定義全域預設值
- **Layer2 (元件層級)**: 透過 `input-vars.scss` 定義元件變數
- **Custom (執行時)**: 透過元件屬性動態覆寫

## 基礎用法

```html
rsx! {
    div { style: "padding:1rem;",
        input { type: "text", placeholder: "Basic input", style: "padding:8px 12px;border:1px solid #d9d9d9;border-radius:6px;font-size:14px;width:240px;" }
    }
}
```

## 停用狀態

輸入框可以被停用，停用狀態下不可編輯。

```html
rsx! {
    div { style: "padding:1rem;",
        input { type: "text", placeholder: "Disabled", disabled: true, style: "padding:8px 12px;border:1px solid #d9d9d9;border-radius:6px;font-size:14px;width:240px;background:#f5f5f5;color:#999;" }
    }
}
```

## 數字輸入

`type="number"`（Vue 執行時也可用 `variant="number"`）會用共享的 lucide 上下箭頭列——與 [Number Input](./number_input.md) 相同的控制元件——替換瀏覽器原生的步進按鈕：單擊按 `step` 步進，長按連續步進，`min` / `max` / `step` 屬性對指標步進的約束與對原生鍵盤步進的約束完全一致。欄位本身仍是原生 `type="number"` 輸入框——方向鍵與表單校驗不受影響。

```html
<HInput type="number" modelValue={value} onUpdate:modelValue={(v: string) => (value = v)} min={60} max={240} step={10} placeholder="Hang" />
```

## 窄容器自動降級

居中預設會把最寬 affix 的寬度在行的兩側**對稱預留**，圖示永遠不會把居中的文字推離盒子軸線。但盒寬一旦裝不下約三倍最寬 affix 加兩側基礎內距，對稱預留就會把可用行壓得比 affix 本身還窄，沒有 affix 的一側淪為游標與 placeholder 都到不了的死區——近全寬的手機底部抽屜裡，`#prefix` 槽掛一枚 `github.com ⌄` 平臺晶片就是典型場景。

輸入框會量測自身盒寬並**自動降級**：預留切換為每側只留實際落在該側的 affix，行、placeholder 與滾動視窗隨即拿回晶片旁的全部空間。文字的對齊語義保持居中——行會在已不對稱的內容盒裡重新居中，視覺上向被釋放的一側偏移；顯式 `align="start"` / `align="end"` 的幾何一字不動；判定隨每次尺寸變化重跑——抽屜拉寬後，同一欄位會自動回到對稱幾何。

```tsx
<!-- HInput 会丢弃调用方的 class/style：请给外层容器定宽——它才是输入框量到的那个盒。 -->
<div style="width:330px">
  <HInput placeholder="仓库 URL">
    {{ prefix: () => <span>github.com ⌄</span> }}
  </HInput>
</div>
```

## 自訂顏色

透過 Custom 層屬性可以動態覆寫輸入框顏色。

```rust
Input {
    placeholder: "Custom styled input",
    text_color: Some("#ff0000".to_string()),        // 自定义文字颜色
    border_color: Some("#ff4f00".to_string()),       // 自定义边框颜色
    background_color: Some("rgba(255, 255, 255, 0.1)".to_string()), // 自定义背景颜色
}
```

## CSS 變數覆寫

透過 `css_vars` 屬性可以整批覆寫 CSS 變數。

```rust
Input {
    placeholder: "CSS Variables Override",
    css_vars: Some(vec![
        ("--hi-input-radius", "16px".to_string()),
        ("--hi-input-border-color-focus", "#22c55e".to_string()),
        ("--hi-input-shadow-focus", "0 0 0 2px rgba(34, 197, 94, 0.3)".to_string()),
    ]),
}
```

## 動畫整合

透過 `animation_id` 屬性可以與 AnimationBuilder 整合實現動畫效果。

```rust
Input {
    placeholder: "Animated Input",
    animation_id: Some("animated-input".to_string()),
}

// 使用 AnimationBuilder 控制动画
AnimationBuilder::new()
    .style("--hi-input-border-color", "rgb(255, 79, 0)")
    .style("--hi-input-shadow-focus", "0 0 0 2px rgba(255, 79, 0, 0.3)")
    .duration(300)
    .apply_to_element("animated-input");
```

## API

### Input Props

| 屬性 | 說明 | 型別 | 預設值 |
|------|------|------|--------|
| size | 輸入框尺寸 | InputSize | Medium |
| disabled | 是否停用 | bool | false |
| readonly | 是否只讀 | bool | false |
| placeholder | 佔位文字 | Option\<String\> | None |
| value | 輸入值 | Option\<String\> | None |
| input_type | 輸入型別 | Option\<String\> | "text" |
| autofocus | 是否自動聚焦 | bool | false |
| class | 自訂 CSS 類 | String | "" |
| prefix_icon | 字首圖示 | Option\<Element\> | None |
| suffix_icon | 字尾圖示 | Option\<Element\> | None |
| oninput | 輸入回呼 | Option\<EventHandler\<String\>\> | None |
| onfocus | 聚焦回呼 | Option\<EventHandler\<FocusEvent\>\> | None |
| onblur | 失焦回呼 | Option\<EventHandler\<FocusEvent\>\> | None |
| onkeydown | 按鍵回呼 | Option\<EventHandler\<KeyboardEvent\>\> | None |
| glow | 是否啟用發光效果 | bool | true |
| glow_blur | 發光模糊強度 | GlowBlur | Medium |
| glow_intensity | 發光強度 | GlowIntensity | Soft |
| glow_color | 發光顏色 | GlowColor | Ghost |
| **Custom 層屬性** | | | |
| text_color | 自訂文字顏色 | Option\<String\> | None |
| placeholder_color | 自訂佔位符顏色 | Option\<String\> | None |
| border_color | 自訂邊框顏色 | Option\<String\> | None |
| background_color | 自訂背景顏色 | Option\<String\> | None |
| animation_id | AnimationBuilder 動畫 ID | Option\<String\> | None |
| css_vars | CSS 變數整批覆寫 | Option\<Vec\<(&'static str, String)\>\> | None |

## CSS 變數參考

### Input CSS 變數

| 變數名 | 說明 | 預設值 |
|--------|------|--------|
| --hi-input-text-color | 文字顏色 | var(--hi-color-text-primary) |
| --hi-input-text-color-disabled | 停用文字顏色 | var(--hi-color-text-disabled) |
| --hi-input-placeholder-color | 佔位符顏色 | var(--hi-color-text-secondary) |
| --hi-input-placeholder-opacity | 佔位符透明度 | 0.6 |
| --hi-input-bg | 背景顏色 | transparent |
| --hi-input-bg-disabled | 停用背景 | rgba(255, 255, 255, 0.5) |
| --hi-input-border-color | 邊框顏色 | var(--hi-color-border) |
| --hi-input-border-color-focus | 焦點邊框顏色 | var(--hi-color-primary) |
| --hi-input-border-color-disabled | 停用邊框顏色 | var(--hi-border-color-disabled) |
| --hi-input-border-color-error | 錯誤邊框顏色 | var(--hi-color-danger) |
| --hi-input-shadow-focus | 焦點陰影 | 0 0 0 2px var(--hi-color-primary) |
| --hi-input-radius | 圓角 | var(--hi-radius-md) |
| --hi-input-padding-x | 水平內距 | 0.75rem |
| --hi-input-padding-y | 垂直內距 | 0.5rem |
| --hi-input-font-size | 字型大小 | var(--hi-font-size-sm) |

## 金額輸入

`HkMoneyInput` 是感知幣種的金額輸入框。它的模型是**規範十進位制文字**——僅數字、至多一個 `.`、無千分位分隔符、無貨幣符號（`""`、`"12"`、`"1.5"`、`"-0.25"`）；`""` 表示「未設定 / 沿用」，絕不會被強制轉換為 `0`。

輸入過程中**絕不重寫輸入框**：可見文字始終等於你鍵入的內容；規範化值在輸入時發出；顯示格式（千分位與幣種精度）只在**失焦**時應用；**聚焦**時再還原為可編輯文字。因此鍵入的 `1.5` 不會在敲字過程中被截成 `5`。

```tsx
<HkMoneyInput
  label="单价"
  currency={{ code: "USD", symbol: "$", decimals: 2 }}
  min={0}
  modelValue={price}
  onUpdate:modelValue={(next: string) => (price = next)}
/>
```

`maxDecimals` 預設取 `currency.decimals`；費率（每百萬單價可能需要 4–6 位）可顯式提高。`min` / `max` 只**提示**本地化區間資訊——越界金額永遠不會被悄悄截斷。貨幣符號作為裝飾性字首渲染在輸入框內，元素是帶 `inputmode="decimal"` 的普通文字框，`error` / `aria-invalid` / `aria-describedby` 由元件自動接線。

| 屬性 | 說明 | 型別 | 預設值 |
|------|------|------|--------|
| modelValue | 規範十進位制文字 | string | "" |
| currency | 幣種（符號、程式碼、小數位） | HkCurrency | — |
| maxDecimals | 小數位預算（失焦精度與舍入） | number | currency.decimals |
| min / max | 建議區間，僅提示不截斷 | number | — |
| label / error / required / disabled | 欄位外殼 | string / string / bool / bool | — |
| size | 尺寸檔位 | "sm" \| "md" \| "lg" | "md" |

## 幣種

`HkCurrency` 是共享值型別：`{ code, symbol?, name?, decimals }`。配套工具函式從包桶匯出，宿主無需掛載元件即可格式化金額：`formatMoney`、`parseMoney`、`canonicalMoneyText`、`currencyDisplayName`、`normalizeCurrency`、`isValidCurrency`、`currencySymbol`。

```tsx
formatMoney(1234.5, { code: "USD", decimals: 2 }); // "1,234.50"
parseMoney("1,234.50", 2);                          // 1234.5
currencyDisplayName("USD", "en");                   // "US Dollar"
```

`formatMoney` 刻意與語言環境無關（千分位 `,`、小數點 `.`），因此格式化後的字串總能解析回同一個數；本地化的部分是幣種**名稱**——先取 `Intl.DisplayNames`，再取呼叫方的回退值，最後回落為程式碼。

```tsx
<HkCurrencySelect
  label="结算币种"
  currencies={currencies}
  groups={[{ key: "common", label: "常用", codes: ["USD", "EUR"] }]}
  modelValue={code}
  onUpdate:modelValue={(next: string) => (code = next)}
/>
```

`HkCurrencySelect` 的每一行都帶有符號、程式碼與本地化名稱，搜尋同時匹配三者；展開面複用共享下拉麵板（桌面浮層 / 手機底部彈層），與選擇器元件完全一致。
