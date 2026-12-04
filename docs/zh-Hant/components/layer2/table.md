# Table 表格

表格元件用於展示結構化資料。

## 基礎用法

```hikari
rsx! {
    div { style: "padding:1rem;",
        table { style: "border-collapse:collapse;width:100%;font-size:14px;",
            thead { tr { th { style: "border:1px solid #e2e2ea;padding:8px;background:#f7f7fa;text-align:left;", "Name" }
                         th { style: "border:1px solid #e2e2ea;padding:8px;background:#f7f7fa;text-align:left;", "Status" } } }
            tbody { tr { td { style: "border:1px solid #e2e2ea;padding:8px;", "Task A" }
                         td { style: "border:1px solid #e2e2ea;padding:8px;color:#22c55e;", "Done" } } }
        }
    }
}
```

## API

| 屬性 | 說明 | 型別 | 預設值 |
|------|------|------|--------|
| columns | 列定義 | Vec\<Column\> | - |
| data | 資料來源 | Vec\<T\> | - |

## 可編輯表格

`HkEditableTable` 是**組合在 `HkTable` 之上**的內聯編輯外殼——網格、表頭節奏、懸停、分組帶與結構仍歸 `HkTable`；外殼只增加可編輯單元格、增刪入口與逐行校驗。它是完全**受控**的：宿主擁有行物件與陣列，並自行應用 `add` / `remove(row, index)` 意圖。外殼從不修改任何行，因此撤銷棧或服務端草稿始終可行。

```tsx
<HkEditableTable
  columns={[
    { key: "tier", title: "档位" },
    { key: "price", title: "单价", align: "right" },
  ]}
  rows={rows}
  rowKey="id"
  canAdd
  canRemove={() => rows.length > 1}
  validate={(row) => (row.price ? null : "单价不能为空")}
  onAdd={() => rows.push(draftRow())}
  onRemove={(row) => rows.splice(rows.indexOf(row), 1)}
>
  {{
    "cell-tier": ({ row }) => <span>{row.tier}</span>,
    "edit-price": ({ row, error, errorId }) => (
      <HkMoneyInput
        currency={usd}
        error={error ?? undefined}
        aria-describedby={errorId ?? undefined}
        modelValue={row.price}
        onUpdate:modelValue={(next: string) => (row.price = next)}
      />
    ),
    "row-error": ({ index, error }) => <span>第 {index + 1} 行：{error}</span>,
  }}
</HkEditableTable>
```

插槽契約：`cell-<key>` 渲染列的展示形態（省略時用 `HkTable` 的 `row[key]` 文字），`edit-<key>` 渲染宿主自己的編輯器——啟用狀態下它優先，`disabled` 時改用展示插槽，因此同一張表無需重寫插槽即可變成只讀；`row-error` 渲染一行的錯誤行（省略時為本地化的「第 N 行：訊息」）。所有單元格插槽都會收到 `{ row, value, index, error, errorId, disabled }`；把 `errorId` 繫結到編輯器的 `aria-describedby`，校驗資訊就會隨欄位一起被讀出。錯誤行渲染在元件內部（絕不在頁面框架裡），以 `rowKey` 為鍵，並透過禮貌播報區域朗讀。

| 屬性 | 說明 | 型別 | 預設值 |
|------|------|------|--------|
| columns | 列定義 | HkEditableColumn[] | — |
| rows | 宿主擁有的行（絕不修改） | Record\<string, unknown\>[] | [] |
| rowKey | 行標識欄位 | string | — |
| validate | 純函式逐行校驗器 | (row, rows) => string \| null | — |
| canAdd / canRemove | 渲染新增帶 / 逐行刪除入口 | bool / (row) => bool | false / — |
| addLabel / emptyText / caption | 本地化文案覆寫 | string | — |
| disabled | 只讀模式（編輯器回退到展示插槽） | bool | false |
