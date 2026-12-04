# Number Input 數字輸入框

Number Input 元件用於數字輸入，支援步進器。

## 基礎用法

```hikari
rsx! {
    div { style: "padding:1rem;",
        div { style: "display:inline-flex;border:1px solid #d9d9d9;border-radius:6px;overflow:hidden;",
            button { style: "padding:4px 12px;border:none;background:#f5f5f5;cursor:pointer;", "−" }
            input { type: "text", value: "0", style: "padding:8px;width:60px;border:none;text-align:center;font-size:14px;" }
            button { style: "padding:4px 12px;border:none;background:#f5f5f5;cursor:pointer;", "+" }
        }
    }
}
```

## 尺寸規格

支援三種尺寸：小、中（預設）、大。

```hikari
rsx! {
    div { style: "display:flex;gap:12px;padding:1rem;align-items:center;",
        input { type: "text", value: "1", style: "padding:4px 8px;width:50px;border:1px solid #ccc;border-radius:4px;font-size:12px;text-align:center;" }
        input { type: "text", value: "10", style: "padding:8px 12px;width:60px;border:1px solid #ccc;border-radius:6px;font-size:14px;text-align:center;" }
        input { type: "text", value: "100", style: "padding:12px 16px;width:80px;border:1px solid #ccc;border-radius:8px;font-size:16px;text-align:center;" }
    }
}
```

## 停用狀態

```hikari
rsx! {
    div { style: "padding:1rem;",
        div { style: "display:inline-flex;border:1px solid #d9d9d9;border-radius:6px;overflow:hidden;opacity:0.5;",
            button { disabled: true, style: "padding:4px 12px;border:none;background:#f5f5f5;", "−" }
            input { type: "text", value: "0", disabled: true, style: "padding:8px;width:60px;border:none;text-align:center;" }
            button { disabled: true, style: "padding:4px 12px;border:none;background:#f5f5f5;", "+" }
        }
    }
}
```

## 步進器與範圍限制

可以設定最小值、最大值和步長。

```hikari
rsx! {
    div { style: "padding:1rem;",
        div { style: "display:inline-flex;border:1px solid #d9d9d9;border-radius:6px;",
            button { style: "padding:8px 16px;border:none;background:#3a6ea5;color:#fff;cursor:pointer;", "−" }
            span { style: "padding:8px 24px;font-size:16px;font-weight:600;", "5" }
            button { style: "padding:8px 16px;border:none;background:#3a6ea5;color:#fff;cursor:pointer;", "+" }
        }
    }
}
```

## API

| 屬性 | 說明 | 型別 | 預設值 |
|------|------|------|--------|
| value | 當前值 | i64 | 0 |
| on_change | 值變化回呼 | EventHandler<i64> | - |
| min | 最小值 | Option<i64> | None |
| max | 最大值 | Option<i64> | None |
| step | 步長 | i64 | 1 |
| disabled | 是否停用 | bool | false |
| size | 尺寸大小 | NumberInputSize | Medium |
| class | 自訂類名 | String | "" |
| style | 自訂樣式 | String | "" |

### NumberInputSize

- `Small` - 小尺寸 (24px)
- `Medium` - 中尺寸 (32px，預設)
- `Large` - 大尺寸 (40px)

## Vue 前字尾（prefix / suffix）

Vue 元件（`HNumberInput`）把前字尾文字渲染在輸入框**內部**——位於輸入值與步進按鈕列之間，由內部 flex 行在輸入框中軸上垂直居中。兩種設定方式，同名插槽優先：

```tsx
// 字符串 prop（最简）
<HNumberInput modelValue={v} onUpdate:modelValue={setV} suffix={t("unit.seconds")} />

// 插槽（富内容）
<HNumberInput modelValue={v} onUpdate:modelValue={setV}>
  {{ suffix: () => <span>秒</span> }}
</HNumberInput>
```

空字串或未傳時渲染無前字尾。另有 `label` prop，在輸入框上方渲染欄位標題。

⚠️ 不要把單位文字作為兄弟元素放在元件旁邊：元件根節點是「label 在上 + 輸入框在下」的塊級堆疊，兄弟元素相對根節點做 flex 居中會對到錯誤的軸線中點，懸浮在輸入框中軸上方。確需外部伴隨文字時，應將根節點與伴隨文字包進同一個 flex 行，並以輸入框高度（而非根節點）為對齊基準。
