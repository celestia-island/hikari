---
title: PillToggleGroup 藥丸切換組
icon: pill
component:
  layer: layer1
  group: choice-controls
  order: 70
  vue: HkPillToggleGroup
---

# PillToggleGroup 藥丸切換組

`HkPillToggleGroup` 是分段藥丸軌道：一列共用一套外觀的小切換按鈕，每顆藥丸可以同時開著。它是標籤條的複選對應件——標籤的滑動指示器說「其中之一」，而藥丸自己的淡染說「這個開著，它的鄰居也可以開著」。當幾個獨立面向一起切換時用它：一個篩選條、一組顯示欄、一個檢視的覆蓋項。

- 從短清單挑一個是 [HkRadio](./radio.md) 群組，或分段控制；五個以上、必須開啟清單的選項屬於 [HkSelect](./select.md)。
- 需要說明的獨立開關屬於 [HkCheckbox](./checkbox.md)；表單列裡單純的開關是 [HkSwitch](./switch.md)。
- 沿軌道的一個值是 [HkSlider](./slider.md)。

## 匯入

```tsx
import { HkPillToggleGroup, type HkPillToggleGroupOption, type HkPillTone } from "@celestia-island/hikari";
```

這一組刻意很薄：`selected` 是唯一真相來源而元件從不改動它——按壓回報 `toggle(value)`，由你的狀態寫回新集合。選填的前導藥丸回報 `all()`，由宿主決定那是什麼意思：清掉篩選，或全選。

## 選取與全選藥丸

`options` 是清單，每個條目是 `value`、`label`，以及選填的 `icon`（元件或預先建好的 vnode）與 `tone`。`selected` 是已選值的 `Set`；藥丸的值在裡面時就開著，而 `allLabel` 藥丸正好在什麼都沒選時開著——那正是「無限制」面向所需的。省略 `allLabel`，前導藥丸就完全不渲染。

```hikari tsx
import { defineComponent, ref } from "vue";
import { HkPillToggleGroup, type HkPillToggleGroupOption } from "@celestia-island/hikari";
import { Box, Circle, Triangle } from "lucide-vue-next";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px" };

const facets: HkPillToggleGroupOption[] = [
  { value: "solid", label: "Solid", icon: Box },
  { value: "outline", label: "Outline", icon: Circle },
  { value: "hidden", label: "Hidden", icon: Triangle },
];

export default defineComponent({
  setup() {
    const picked = ref(new Set<string>(["solid"]));

    return () => (
      <div style={column}>
        <HkPillToggleGroup
          label="Layers"
          options={facets}
          selected={picked.value}
          allLabel="All"
          onToggle={(value: string) => {
            const next = new Set(picked.value);
            if (next.has(value)) {
              next.delete(value);
            } else {
              next.add(value);
            }
            picked.value = next;
          }}
          onAll={() => {
            picked.value = new Set<string>();
          }}
        />
        <HkPillToggleGroup label="Layers" options={facets} selected={picked.value} />
      </div>
    );
  },
});
```

## 語氣

`tone` 決定藥丸開著時所戴的淡染。省略它——或說 `primary`——得到預設主色淡染；`success`、`secondary`、`warning`、`error` 與 `muted` 只重新上色作用中的藥丸，所以篩選條可以讓每個面向保有自己的顏色身分，而所有藥丸共用同樣的外觀。非作用中的藥丸不論語氣說什麼都維持低調，那在軌道一半開著時保持可讀。

```hikari tsx
import { HkPillToggleGroup, type HkPillTone, type HkPillToggleGroupOption } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px" };

const lanes: HkPillToggleGroupOption[] = [
  { value: "ok", label: "Healthy", tone: "success" },
  { value: "slow", label: "Slow", tone: "warning" },
  { value: "down", label: "Down", tone: "error" },
  { value: "idle", label: "Idle", tone: "muted" },
];

export default () => (
  <div style={column}>
    <HkPillToggleGroup label="Lane status" options={lanes} selected={new Set(["ok", "slow"])} />
    <HkPillToggleGroup
      label="Lane status"
      options={lanes}
      selected={new Set(["down"])}
      disabled
    />
  </div>
);
```

## 可平移條帶

軌道是一條貼合藥丸、在溢出時平移的單行：滾輪把它橫向移動（垂直一格被轉譯到水平軸）、滑鼠拖曳平移它、觸控滑動原生捲動它。條帶溢出時它升起一個 `data-h-overflow` 標記供宿主設定樣式——元件自己不附邊緣淡出。按壓要指標偏離 5px 才變成平移，所以單純點擊仍會切換——而平移留下的那次點擊被吞掉正好一次，所以拖曳永不意外切換面向。手機上軌道放鬆回換行群組，那裡不需要平移。

軌道貼合藥丸而不是填滿泳道，所以窄表格格裡的兩選項群組框住自己的寬度，而不是一個帶框線的空盒。`disabled` 讓每顆藥丸無作用，全選藥丸也包括——停用的編輯器不該提供宿主會拒絕的開關。

`renderTrailing` 在藥丸標籤之後附加你自己的節點——每顆已渲染藥丸呼叫一次，全選藥丸得到 `null`，其餘得到該選項的 `value`。它每次渲染都重新求值，所以節點跟隨宿主所持有的任何狀態：一個排序方向箭頭、一個計數、一個小徽章。

```hikari tsx
import { HkPillToggleGroup, type HkPillToggleGroupOption } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const lane: CSSProperties = { maxWidth: "240px" };

const regions: HkPillToggleGroupOption[] = [
  { value: "north", label: "North" },
  { value: "south", label: "South" },
  { value: "east", label: "East" },
  { value: "west", label: "West" },
  { value: "central", label: "Central" },
  { value: "remote", label: "Remote" },
];

export default () => (
  <div style={lane}>
    <HkPillToggleGroup label="Regions" options={regions} selected={new Set(["east", "west"])} />
  </div>
);
```

<!-- api:start -->
## API

### Vue

**屬性**

| 名稱 | 類型 | 預設值 | 必填 |
| --- | --- | --- | --- |
| `label` | `String` | — | ✓ |
| `options` | `Array as PropType<HkPillToggleGroupOption[]>` | `() => []` | — |
| `selected` | `Object as PropType<Set<string>>` | `() => new Set<string>()` | — |
| `allLabel` | `String` | `undefined` | — |
| `disabled` | `Boolean` | `false` | — |
| `renderTrailing` | <code>Function as PropType&lt;(value: string &#124; null) =&gt; VNode &#124; undefined&gt;</code> | `undefined` | — |

**事件**

| 事件 | 負載 |
| --- | --- |
| `toggle` | `string` |
| `all` | — |

<!-- api:end -->

## 無障礙

- 軌道是 `role="group"`，其無障礙名稱是 `label`——必填，因為一組無標籤藥丸對它切換什麼什麼都沒說。
- 每顆藥丸是原生 `<button type="button">` 並發布 `aria-pressed`，所以它的開關狀態被播報而不是從淡染推斷；全選藥丸在同一意義上是切換，什麼都沒選時為按下。
- 每顆藥丸都可用 Tab 到達並用 Enter 或 Space 啟動；軌道本身不取焦點，而平移是指標手勢，永不把藥丸移出 Tab 順序。
- 圖示是標籤的裝飾添加：藥丸的名稱永遠是它的文字，所以純圖示選項無法表達——請給每個選項 `label`。
- `disabled` 在所有藥丸上設原生 `disabled` 屬性，那把它們移出 Tab 順序並告訴輔助技術不可用。

## 相關元件

- [HkCheckbox](./checkbox.md) —— 各自帶說明的獨立選取。
- [HkRadio](./radio.md) —— 從短清單挑一個。
- [HkSwitch](./switch.md) —— 表單列裡的單一開關。
- [HkSlider](./slider.md) —— 沿連續軌道的一個值。
- [HkSelect](./select.md) —— 開啟表面的較長清單。
- [HkButton](./button.md) —— 動作而不是狀態。
