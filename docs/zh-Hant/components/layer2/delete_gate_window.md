# Delete Gate Window 刪除閘門視窗

開箱即用的刪除確認視窗。任何與刪除相關的表面都用 `open` + `title` 掛載它；預設插槽渲染訊息區；唯一的確認控制項是一次蛇形行走（一條帶隨機直角轉彎的完整描繪車道）——那次行走**就是**確認，而且刻意沒有第二個對話框。

## 訊息插槽的屋規格鐵律

**插槽文案必須攜帶被刪除之物的每個關鍵事實，每一項都包在 [`HkDeleteFact`](#hkdeletefact) 強調標籤裡**——好讓不可逆的行為看得見地命名它的目標，而不是對著一團匿名東西亂揮：

- 東西的名稱，加上它存在時的各語言別名；
- 它的擁有者；
- 它的大小／計數（附著多少資源）；
- 附著在它身上的一切的名稱。

閱讀插槽的審查者必須只憑那些事實就能回答「我到底在刪什麼？」。

## 用法

```tsx
<HkDeleteGateWindow
  v-model:open="open"
  title="删除工作区"
  label="此工作区"
  grab-hint="按住摇杆沿路径拖到最右端"
  tracking-hint="继续——到达终点即删除"
  :turns="[5, 7]"
  @confirm="performDelete"
>
  <div class="hk-delete-gate-message">
    <HkDeleteFact label="名称" value="ml-lab" />
    <HkDeleteFact label="所有者" value="demiurge" />
    <HkDeleteFact label="来源" value="7 个仓库" />
  </div>
</HkDeleteGateWindow>
```

## Props

| prop | 型別 | 備註 |
|---|---|---|
| `open` | boolean | 可見性，`v-model:open` |
| `title` | string | 視窗標題 |
| `label` | string | 正在被刪除的東西（閘門的 `aria-label`） |
| `grab-hint` | string | 抓住之前的提示（本地化） |
| `tracking-hint` | string | 追蹤期間的提示（本地化） |
| `turns` | `[min, max]` | 角數範圍；預設 `[3, 5]`；**代價越高 → 轉彎越多**（`[5, 7]` 車道走更多角）；偶數**向下**夾限（至多） |
| `seed` | number | 釘住隨機車道（測試／設計審查） |
| `disabled` | boolean | 凍結閘門（例如刪除 RPC 正在進行） |

## 事件

| 事件 | 負載 | 觸發時機 |
|---|---|---|
| `confirm` | — | 完整行走在目標釋放（父層執行實際刪除） |
| `cancel` | 進度 0..1 | 未達目標就釋放（彈回） |
| `update:open` | boolean | 視窗由使用者或由確認關閉 |

## HkDeleteFact

一個被強調的關鍵事實：一顆帶框晶片，配對低調的 `label` 與強烈的 `value`。每個事實用一個；永不渲染裸值。

## 無障礙

- 旋鈕是滑桿手柄：方向鍵走過車道，`Enter` 在末端確認，`Escape` 取消——與指標行走的鍵盤對等；
- `aria-live` 以二十百分比帶播報進度；
- 減少動態以瞬間重設取代彈簧。
