---
title: PillToggleGroup 药丸切换组
icon: pill
component:
  layer: layer1
  group: choice-controls
  order: 70
  vue: HkPillToggleGroup
---

# PillToggleGroup 药丸切换组

`HkPillToggleGroup` 是分段药丸轨道：一排共用同一层外壳的小切换按钮，每一颗都可以同时处于开启状态。它是标签栏的多选对应物——标签的滑动指示器说的是"这些里只有一个"，而药丸自己的底色说的是"这颗开着，旁边那颗也可能开着"。当几个互不相干的切面要一起开关时用它：筛选栏、显示列集合、视图叠加层。

- 短列表里选一个用 [HkRadio](./radio.md) 组，或分段控件；五项以上、必须展开列表来选的值属于 [HkSelect](./select.md)。
- 需要各自标题的独立开关用 [HkCheckbox](./checkbox.md)；表单行里一个普通的开关是 [HkSwitch](./switch.md)。
- 一条轨道上的单个取值是 [HkSlider](./slider.md)。

## 导入

```tsx
import { HkPillToggleGroup, type HkPillToggleGroupOption, type HkPillTone } from "@celestia-island/hikari";
```

这个组刻意做得很薄：`selected` 是唯一真相，组件从不改动它——按一下只报告 `toggle(value)`，由你的状态把新的集合写回去。可选的前导"全部"药丸报告 `all()`，至于它意味着什么由宿主决定：清空筛选，或者全选。

## 选择与"全部"药丸

`options` 是列表，每一项一个 `value`、一个 `label`，以及可选的 `icon`（组件或现成的 vnode）与 `tone`。`selected` 是已选中值的 `Set`；某个值在其中时那颗药丸就是开启的，而 `allLabel` 药丸恰好在什么都没选时开启——正是"不设限制"这个切面需要的行为。不传 `allLabel` 就完全不渲染前导药丸。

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

## 色调

`tone` 决定药丸开启时穿什么颜色。省略——或写 `primary`——就是默认的主色浅染；`success`、`secondary`、`warning`、`error`、`muted` 只给开启状态的药丸重新上色，于是筛选栏里的每个切面可以保留自己的色相身份，而所有药丸仍共用同一层外壳。不论 `tone` 写的是什么，未开启的药丸都保持灰淡，轨道一半亮着时依然清爽可读。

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

## 可拖动的一行轨道

轨道是一行，宽度紧贴自己的药丸，溢出时可以平移：滚轮让它横向移动（竖直的滚动量会换算到水平轴），鼠标拖动可以平移，触摸滑动走原生滚动。溢出时轨道会挂一个 `data-h-overflow` 标记供宿主样式使用——组件自身并没有边缘渐隐。指针偏移达到 5px 才算平移，所以普通点击仍然切换——而平移带出的那一次点击会被吞掉且只吞一次，拖动因此不会误切换切面。手机上轨道放松回换行的组，平移也就用不上了。

轨道紧贴药丸而不铺满整条通道，所以窄表格单元格里只有两个选项的组框住的是自己的宽度，而不是右边一整个带边框的空盒子。`disabled` 让每一颗药丸失活，"全部"那颗也一样——被禁用的编辑器不该给出宿主会拒绝的开关。

`renderTrailing` 在药丸文案之后追加你自己的节点——每一颗渲染出的药丸调用一次，"全部"那颗传 `null`，其余传该选项的 `value`。它每次渲染都会重新求值，所以节点始终跟着宿主当前的状态走：排序方向箭头、计数、小徽标。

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

**属性**

| 名称 | 类型 | 默认值 | 必填 |
| --- | --- | --- | --- |
| `label` | `String` | — | ✓ |
| `options` | `Array as PropType<HkPillToggleGroupOption[]>` | `() => []` | — |
| `selected` | `Object as PropType<Set<string>>` | `() => new Set<string>()` | — |
| `allLabel` | `String` | `undefined` | — |
| `disabled` | `Boolean` | `false` | — |
| `renderTrailing` | <code>Function as PropType&lt;(value: string &#124; null) =&gt; VNode &#124; undefined&gt;</code> | `undefined` | — |

**事件**

| 事件 | 载荷 |
| --- | --- |
| `toggle` | `string` |
| `all` | — |

<!-- api:end -->

## 无障碍

- 轨道是 `role="group"`，可访问名字取自 `label`——它是必填的，因为一组没有名字的药丸说明不了自己开关的是什么。
- 每颗药丸都是原生 `<button type="button">` 并发布 `aria-pressed`，所以开 / 关状态是被播报的，而不是从色调上猜出来的；"全部"那颗同样是一个开关，什么都没选时处于按下状态。
- 每颗药丸都能用 Tab 到达，用 Enter 或空格激活；轨道本身不占焦点，平移是指针手势，绝不会把某颗药丸移出 Tab 顺序。
- 图标只是文案之外的装饰：药丸的名字永远是它的文字，所以做不出只有图标没有文字的选项——请给每个选项都写 `label`。
- `disabled` 给所有药丸设上原生 `disabled` 属性，它们因此离开 Tab 顺序，辅助技术也会读出它不可用。

## 相关组件

- [HkCheckbox](./checkbox.md) — 每个都带自己标题的独立选择。
- [HkRadio](./radio.md) — 短列表里选一个。
- [HkSwitch](./switch.md) — 表单行里的单个开 / 关。
- [HkSlider](./slider.md) — 沿连续轨道取一个值。
- [HkSelect](./select.md) — 更长、需要展开一层面板的列表。
- [HkButton](./button.md) — 动作，而不是状态。
