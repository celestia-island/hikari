---
title: 蛇形解鎖
icon: spline
component:
  layer: layer3
  group: status-feedback
  order: 612
  vue: HkSerpentineUnlock
  parent: delete-gate-window
---

# SerpentineUnlock 蛇形解鎖

- 它**不是驗證碼**：伺服器端什麼都不驗證。它存在是為了讓破壞性動作花掉足夠的動作注意力，使它無法意外或憑肌肉記憶發生。
- 在刪除視窗裡用它（[DeleteGateWindow](./delete-gate-window.md) 把它掛成唯一的確認控制項）；只有宿主自己擁有周圍確認時才直接掛載它。
- 只需要一個決定的確認是 [HkConfirmDialog](./confirm-dialog.md)；這個控制項的重點就是成本，所以它屬於不可逆的行為。

## 匯入

```tsx
import { HkSerpentineUnlock } from "@celestia-island/hikari";
```

`HkSerpentineUnlock` 僅限 Vue：`packages/components/src` 沒有 `serpentine_unlock.rs`，也沒有 `pub fn SerpentineUnlock`，所以本頁 Rust 一側在這一波沒有對應件。三個字串 prop 是必填的——`label`、`grabHint`、`trackingHint`；其他一切（`seed`、`turns`、`tone`、`disabled`、`resetKey`）是選填調校，而 `tone` 預設 `"danger"`。

## 車道與手柄

車道在每次掛載時生成：一條三列的折線，從左緣垂直中線出發，做 3–5 次帶種子、水平與垂直腿嚴格交替的 90° 轉，最後以水平末腿回到右緣中線。`turns` 是角數範圍 `[min, max]`；繪出的數量是在其中帶種子挑選、再吸附到可構造的奇數值，所以偶數請求**向下**夾限，而預設是 `[3, 5]`。

`seed` 讓車道可重現——生產環境請省略它（每次掛載一條新迷宮是預期行為），而測試與設計審查請傳固定數字。`label` 命名將要發生什麼（「this workspace」）；`grabHint` 是抓住手柄之前的指示，`trackingHint` 是行走進行中的那一句。

```hikari tsx
import { HkSerpentineUnlock } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "24px", width: "520px" };

export default () => (
  <div style={column}>
    <HkSerpentineUnlock
      label="this workspace"
      grabHint="Hold the handle and follow the lane"
      trackingHint="Keep going"
      seed={7}
    />
    <HkSerpentineUnlock
      label="this account"
      grabHint="Hold the handle and trace the whole lane"
      trackingHint="Keep going — release only at the end"
      turns={[5, 7]}
      tone="danger"
      seed={11}
    />
  </div>
);
```

`tone` 預設 `"danger"`（刪除類強調），中立閘門用 `"default"`；修飾類別是 `hk-serpentine--danger`。車道本身是 `aria-hidden` 下的純 SVG 折線，已走過的覆蓋以 `stroke-dashoffset` 繪出——視覺進度是裝飾，*被播報*的進度是提示行。

## 追蹤、釋放與彈回

休息手柄 24px 內的按壓抓住它；車道上其他地方的游離點擊先被忽略，所以誤觸無法殺掉進行中的彈回。追蹤期間指標被投影到車道上（最近點），而進度是投影的弧分數——車道的弧比它的 x 跨度長，因為有垂直腿，所以到達遠端邊緣正好落在 1。追蹤依設計寬容：距車道 30px 內手柄跟隨，之外手柄停在原處（觸控晃動不得讓行走付代價），也沒有失敗狀態。

在 98% 或以上釋放即確認；更早的任何釋放發出 `cancel(progress)` 並把手柄彈回。`prefers-reduced-motion: reduce` 下彈簧收合成瞬間重設。`disabled` 讓閘門無作用並把它移出 Tab 順序；`resetKey` 在外部取消之後把手柄彈回並清掉已確認狀態。

```hikari tsx
import { HkSerpentineUnlock } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";
import { ref } from "vue";

const wrap: CSSProperties = { display: "grid", gap: "12px", width: "520px" };
const busy = ref(false);
const resetKey = ref(0);
const status = ref("Idle");

export default () => (
  <div style={wrap}>
    <HkSerpentineUnlock
      label="this workspace"
      grabHint="Hold the handle and follow the lane"
      trackingHint="Keep going"
      disabled={busy.value}
      resetKey={resetKey.value}
      seed={3}
      onConfirm={() => { busy.value = true; status.value = "Confirmed — deleting…"; }}
      onCancel={(progress: number) => { status.value = `Released at ${Math.round(progress * 100)}%`; }}
    />
    <button type="button" onClick={() => { busy.value = false; resetKey.value += 1; status.value = "Idle"; }}>
      Re-arm
    </button>
    <p style={{ margin: 0, fontSize: "13px" }}>{status.value}</p>
  </div>
);
```

重新上膛按鈕是宿主自己的：它清掉 `disabled` 並遞增 `resetKey`，那正是 prop 為之存在的外部取消路徑。閘門在每個指標與鍵盤入口點都讀 `disabled`，所以刪除進行中翻它旗標的父層會凍結閘門而不是與它賽跑。

## 鍵盤路徑

閘門可聚焦，而它的整個工作不需指標就能到達：聚焦它、按住 `Space` 抓住手柄、用方向鍵操舵——每次按壓沿車道前進二十步之一——釋放，並在目標按 `Enter`。`Escape` 以當前進度取消。

```hikari tsx
import { HkSerpentineUnlock } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px", width: "520px" };

export default () => (
  <div style={column}>
    <HkSerpentineUnlock
      label="this workspace"
      grabHint="Press Space to grab, then steer with the arrow keys"
      trackingHint="Keep going, then press Enter at the end"
      tone="default"
      seed={2}
    />
    <p style={{ margin: 0, fontSize: "13px" }}>
      Keyboard: Space grabs, the arrow keys walk, Enter confirms at the goal, Escape cancels.
    </p>
  </div>
);
```

上面那個 `tone="default"` 閘門是中立變體——同樣的行走而沒有危險強調，那對後果可逆的「轉移所有權」類行為是正確形狀。

**僅限 Vue。** 這個元件沒有 Rust 雙胞胎，所以本頁每個範例都只有 TSX；託管它的刪除視窗也沒有 Rust 組合，而需要刻意閘門的 Rust 宿主在鏡像模態旁自己建一個。

<!-- api:start -->
## API

### Vue

**屬性**

| 名稱 | 類型 | 預設值 | 必填 |
| --- | --- | --- | --- |
| `label` | `String` | — | ✓ |
| `grabHint` | `String` | — | ✓ |
| `trackingHint` | `String` | — | ✓ |
| `seed` | `Number` | `null` | — |
| `turns` | `asPropType<[number, number]>(Array)` | `null` | — |
| `tone` | <code>String as PropType&lt;"default" &#124; "danger"&gt;</code> | `"danger"` | — |
| `disabled` | `Boolean` | `false` | — |
| `resetKey` | `Number` | `0` | — |

**事件**

| 事件 | 負載 |
| --- | --- |
| `confirm` | — |
| `cancel` | `number` |

<!-- api:end -->

## 無障礙

- 閘門根是 `role="group"`，由 `label` 命名，所以群組宣告它將要做什麼（「this workspace, group」）並包含這次行走。
- 它是 Tab 停靠點（啟用時 `tabindex="0"`，`disabled` 時 `-1`），有完整鍵盤路徑——`Space` 抓取、方向鍵操舵、`Enter` 在目標確認、`Escape` 取消——所以手勢永不限於指標。
- 提示行是 `aria-live="polite"` 並以 20% 帶（0、20、40、60、80、100）回報進度，雙向重算：行走給螢幕閱讀器使用者與視覺進度條給其他人相同的路標。
- 車道 SVG 與手柄是 `aria-hidden` 裝飾：折線的任何部分都不暴露，所以幾何可以每次掛載改變，而螢幕閱讀器永不會遇到無意義的形狀。
- 走完之後、父層據以行動期間，閘門是 `aria-busy` 而提示行顯示轉圈而不是成功標記——閘門不知道父層的動作是否成功，勾選標記會宣稱它並不擁有的完成。**原始碼缺陷：** 閘門根只在嘗試已確認時渲染 `aria-busy="true"`——行走之前與期間該狀態什麼都不帶，而屬性永不與父層實際擁有的忙碌階段（提示行裡的轉圈）配對。所以螢幕閱讀器在刪除執行期間聽到變動的提示文字，而群組上沒有忙碌指示。
- `prefers-reduced-motion: reduce` 以瞬間重設取代彈回彈簧；閘門行為不變，只是丟掉動態。

## 相關元件

- [DeleteGateWindow](./delete-gate-window.md) —— 把這個閘門掛成唯一確認控制項的確認視窗，以 `danger` 語氣。
