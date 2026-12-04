# Button 按鈕

Button 元件是最基礎的使用者互動元件，支援多種樣式和狀態。

按鈕用於觸發操作或事件，如提交表單、開啟對話框、取消操作或執行刪除操作。

## 三層級設定

Button 元件支援三層級 CSS 變數設定架構：

- **Layer1 (基礎層級)**: 透過主題定義全域預設值
- **Layer2 (元件層級)**: 透過 `button-vars.scss` 定義元件變數
- **Custom (執行時)**: 透過元件屬性動態覆寫

```hikari
rsx! {
    div { style: "padding:1rem;color:#999;", "Component preview: pages/components/layer1/button#custom-colors" }
}
```

## 按鈕變體

支援 Primary、Secondary、Ghost、Danger 四種變體。

```hikari
rsx! {
    div { style: "display:flex;gap:8px;padding:1rem;flex-wrap:wrap;",
        button { style: "padding:6px 16px;border:none;border-radius:4px;background:#3a6ea5;color:#fff;cursor:pointer;", "Primary" }
        button { style: "padding:6px 16px;border:1px solid #ccc;border-radius:4px;background:#fff;color:#333;cursor:pointer;", "Secondary" }
        button { style: "padding:6px 16px;border:none;border-radius:4px;background:transparent;color:#3a6ea5;cursor:pointer;", "Ghost" }
        button { style: "padding:6px 16px;border:none;border-radius:4px;background:#ef4444;color:#fff;cursor:pointer;", "Danger" }
    }
}
```

## 停用狀態

按鈕可以被停用，停用狀態下不可點選。

```hikari
rsx! {
    div { style: "display:flex;gap:8px;padding:1rem;",
        button { style: "padding:6px 16px;border:none;border-radius:4px;background:#3a6ea5;color:#fff;", "Normal" }
        button { disabled: true, style: "padding:6px 16px;border:none;border-radius:4px;background:#ccc;color:#999;cursor:not-allowed;", "Disabled" }
    }
}
```

## 圖示按鈕尺寸

圖示按鈕支援小(24px)、中(32px)、大(40px)三種尺寸。

```hikari
rsx! {
    div { style: "display:flex;gap:12px;padding:1rem;align-items:center;",
        button { style: "width:24px;height:24px;border:1px solid #ccc;border-radius:4px;background:#fff;cursor:pointer;", "" }
        button { style: "width:32px;height:32px;border:1px solid #ccc;border-radius:4px;background:#fff;cursor:pointer;", "" }
        button { style: "width:40px;height:40px;border:1px solid #ccc;border-radius:4px;background:#fff;cursor:pointer;", "" }
    }
}
```

## 圖示按鈕變體

圖示按鈕支援 Ghost、Primary、Secondary、Danger、Success 五種顏色變體。

```hikari
rsx! {
    div { style: "display:flex;gap:8px;padding:1rem;",
        button { style: "width:32px;height:32px;border:none;border-radius:4px;background:transparent;color:#666;cursor:pointer;", "G" }
        button { style: "width:32px;height:32px;border:none;border-radius:4px;background:#3a6ea5;color:#fff;cursor:pointer;", "P" }
        button { style: "width:32px;height:32px;border:1px solid #ccc;border-radius:4px;background:#fff;color:#333;cursor:pointer;", "S" }
        button { style: "width:32px;height:32px;border:none;border-radius:4px;background:#ef4444;color:#fff;cursor:pointer;", "D" }
        button { style: "width:32px;height:32px;border:none;border-radius:4px;background:#22c55e;color:#fff;cursor:pointer;", "✓" }
    }
}
```

## 自訂顏色

透過 Custom 層屬性可以動態覆寫按鈕顏色。

```rust
Button {
    variant: ButtonVariant::Primary,
    icon_color: Some("#ff0000".to_string()),     // 自定义图标颜色
    text_color: Some("#ffffff".to_string()),     // 自定义文字颜色
    background_color: Some("#ff4f00".to_string()), // 自定义背景颜色
    "Custom Colors"
}
```

## CSS 變數覆寫

透過 `css_vars` 屬性可以整批覆寫 CSS 變數。

```rust
Button {
    variant: ButtonVariant::Ghost,
    css_vars: Some(vec![
        ("--hi-button-radius", "50px".to_string()),
        ("--hi-button-bg-hover", "rgba(255, 0, 0, 0.1)".to_string()),
    ]),
    "CSS Variables"
}
```

## 動畫整合

透過 `animation_id` 屬性可以與 AnimationBuilder 整合實現動畫效果。

```rust
Button {
    animation_id: Some("animated-button".to_string()),
    "Animated Button"
}

// 使用 AnimationBuilder 控制动画
AnimationBuilder::new()
    .style("--hi-button-bg", "rgb(255, 0, 0)")
    .duration(300)
    .apply_to_element("animated-button");
```

## API

### Button Props

| 屬性 | 說明 | 型別 | 預設值 |
|------|------|------|--------|
| variant | 按鈕樣式變體 | ButtonVariant | Primary |
| size | 按鈕尺寸 | ButtonSize | Medium |
| width | 按鈕寬度 | ButtonWidth | Auto |
| disabled | 是否停用 | bool | false |
| loading | 是否載入中 | bool | false |
| block | 是否塊級顯示 | bool | false |
| icon | 字首圖示 | Option\<Element\> | None |
| suffix | 字尾圖示 | Option\<Element\> | None |
| children | 按鈕內容 | Element | - |
| glow | 是否啟用發光效果 | bool | true |
| glow_blur | 發光模糊強度 | GlowBlur | Medium |
| glow_intensity | 發光強度 | GlowIntensity | Soft |
| glow_color | 發光顏色 | Option\<GlowColor\> | None |
| **Custom 層屬性** | | | |
| icon_color | 自訂圖示顏色 | Option\<String\> | None |
| text_color | 自訂文字顏色 | Option\<String\> | None |
| background_color | 自訂背景顏色 | Option\<String\> | None |
| border_color | 自訂邊框顏色 | Option\<String\> | None |
| animation_id | AnimationBuilder 動畫 ID | Option\<String\> | None |
| css_vars | CSS 變數整批覆寫 | Option\<Vec\<(&'static str, String)\>\> | None |

### IconButton Props

| 屬性 | 說明 | 型別 | 預設值 |
|------|------|------|--------|
| icon | 圖示 | MdiIcon | - |
| size | 按鈕尺寸 | IconButtonSize | Large |
| variant | 顏色變體 | IconButtonVariant | Ghost |
| glow | 是否啟用發光效果 | bool | true |
| glow_blur | 發光模糊強度 | GlowBlur | Medium |
| glow_intensity | 發光強度 | GlowIntensity | Standard |
| glow_color | 發光顏色 | GlowColor | Primary |
| disabled | 是否停用 | bool | false |
| class | 自訂 CSS 類 | String | "" |
| onclick | 點選回呼 | EventHandler\<MouseEvent\> | - |
| **Custom 層屬性** | | | |
| icon_color | 自訂圖示顏色 | Option\<String\> | None |
| background_color | 自訂背景顏色 | Option\<String\> | None |
| border_radius | 自訂圓角 | Option\<String\> | None |
| animation_id | AnimationBuilder 動畫 ID | Option\<String\> | None |
| css_vars | CSS 變數整批覆寫 | Option\<Vec\<(&'static str, String)\>\> | None |

## CSS 變數參考

### Button CSS 變數

| 變數名 | 說明 | 預設值 |
|--------|------|--------|
| --hi-button-icon-color | 圖示顏色 | var(--hi-icon-color) |
| --hi-button-text-color | 文字顏色 | var(--hi-color-text-primary) |
| --hi-button-bg | 背景顏色 | transparent |
| --hi-button-bg-hover | 懸停背景 | var(--hi-color-gray-10) |
| --hi-button-border-color | 邊框顏色 | var(--hi-color-border) |
| --hi-button-radius | 圓角 | var(--hi-radius-md) |
| --hi-button-padding-x | 水平內距 | 1rem |
| --hi-button-padding-y | 垂直內距 | 0.5rem |
| --hi-button-duration | 動畫時長 | var(--hi-duration-fast) |

### IconButton CSS 變數

| 變數名 | 說明 | 預設值 |
|--------|------|--------|
| --hi-icon-button-icon-color | 圖示顏色 | var(--hi-icon-color) |
| --hi-icon-button-bg | 背景顏色 | transparent |
| --hi-icon-button-bg-hover | 懸停背景 | var(--hi-bg-surface) |
| --hi-icon-button-size | 按鈕尺寸 | 40px |
| --hi-icon-button-icon-size | 圖示尺寸 | var(--hi-icon-size-sm) |
| --hi-icon-button-radius | 圓角 | var(--hi-radius-md) |
