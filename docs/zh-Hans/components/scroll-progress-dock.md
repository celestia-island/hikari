---
title: 滚动进度停靠
icon: gauge
component:
  layer: layer2
  group: scroll-layout
  order: 30
  vue: HkScrollProgressDock
---

# ScrollProgressDock 滚动进度停靠

`HkScrollProgressDock` 在滚动的列表上浮起一颗小药丸，标出读者当前看得见的那些行——「Rows 11 → 20 of 340」——并把药丸变成跳转控件。它默认开启、独立成件：它坐在滚动区域与列表之间，感知区域，描述屏幕上任何一个已注册的列表，而列表并不需要知道这个停靠的存在。

- 列表下方的滚动区域请用 [HkScrollContainer](./scroll-container.md)；想要这颗药丸的列表，只要渲染在停靠的子树里即可。
- 要在同一个视口上钉住工具栏，用 [HkScrollPin](./scroll-pin.md)——那是另一种提示件，不是药丸的第二版本。
- 要说明某条边之外还藏着内容，那是 [HkEdgeGlow](./edge-glow.md)。

## 导入

```tsx
import { HkScrollProgressDock } from "@celestia-island/hikari";
```

本页只记录 Vue 实现：`packages/components/src` 不提供 Rust 版滚动进度停靠，所以下面每个示例都是 TSX。

## 药丸所在的位置

`HkScrollContainer` 无条件地提供它的视口与宿主元素，所以容器里的停靠会感知那个视口，并把药丸传送到宿主上——绝对定位、底部居中，永不随内容滚走。独立使用、不在任何容器里时，停靠没有可感知的对象，会一直偷懒到被交给一个 `viewport`：非空元素胜过容器提供的那一个，省略或显式传 `null` 则交给上层容器。停靠自己的作用域完全没有盒子，所以独立使用时得由调用方自己给药丸定位——因此下面几个示例都把停靠放进容器里，让传送落在一个 relative 的宿主上。

药丸只在三个前提同时成立时出现：有东西注册到了停靠、视口确实在纵向溢出、当前活动的列表至少有一行。行段是可见的行范围，部分露出的行也计入；分母是注册的总数，而当声明的总数缺失、不是有限数、小于一，或比实际在场的行还少时，分母改取 DOM 里的实时行数——所以一个装载了比声明更多行的列表，永远不会显示超出自己末端的行段。

```hikari tsx
import { HkScrollContainer } from "@celestia-island/hikari";
import { HkScrollProgressDock } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const box: CSSProperties = { maxHeight: "200px", maxWidth: "360px", border: "1px solid var(--hi-color-border)" };
const body: CSSProperties = { height: "480px", padding: "8px" };

export default () => (
  <HkScrollContainer style={box}>
    <HkScrollProgressDock>
      <div style={body}>
        <p>Row one.</p>
        <p>Row two.</p>
        <p>Row three.</p>
        <p>Row four.</p>
        <p>Row five.</p>
        <p>Row six.</p>
        <p>Row seven.</p>
        <p>Row eight.</p>
      </div>
    </HkScrollProgressDock>
  </HkScrollContainer>
);
```

上面那个示例的药丸在首次渲染时是隐藏的：药丸需要有列表注册，而裸插槽什么也不注册。即使有列表注册，它起初也是隐藏的，只在滚动偏移变化时亮起，随后在空闲窗口里淡出——空闲时它仍然可以悬停，所以不必先滚动一次也能用到跳转面。

因此下面的示例改用停靠的 `selector` 来描述自己的行：任何列表组件都带有更完整的接线——它注入停靠提供的注册器，交出带根元素和权威总数的句柄——`HkTable` 正是这么做的。裸插槽没有这套基础设施，但对手写名单来说，选择器语法已经足够。

## 行、总数与选择器

两个旋钮决定什么算一行。`selector`（默认 `tbody tr`）挑出计入行段和回退总数的后代；默认值刻意只匹配表体行，因为朴素的 `tr` 会把表头行也算成一行，从而让每个序号都偏掉。自己掌握行语法的列表改为交给停靠一个带 `getRows()` 的句柄，它胜过选择器，传 `undefined` 则回落到选择器——分区条虽是表体 `<tr>` 却不是数据行的表格，正是靠这一点保持诚实。注册与注销同样立即生效，所以一个挂进溢出视口的列表不必等滚动就可被描述。

```hikari tsx
import { ref } from "vue";
import { HkScrollContainer } from "@celestia-island/hikari";
import { HkScrollProgressDock } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const box: CSSProperties = { maxHeight: "200px", maxWidth: "360px", border: "1px solid var(--hi-color-border)" };
const body: CSSProperties = { display: "grid", gap: "4px", padding: "8px" };
const row: CSSProperties = { padding: "8px", border: "1px solid var(--hi-color-border)" };

const list = ref<HTMLElement | null>(null);
const total = 340;

export default () => (
  <HkScrollContainer style={box}>
    <HkScrollProgressDock selector=".roster-row" idle={1200}>
      <div ref={list} style={body}>
        {Array.from({ length: 8 }, (_, index) => (
          <div key={index} class="roster-row" style={row}>
            Card {index + 1} of {total}
          </div>
        ))}
      </div>
    </HkScrollProgressDock>
  </HkScrollContainer>
);
```

对裸插槽来说，`selector` 就是全部的开关：把它指向「一行就是一个元素」的那个元素，停靠就会在这些元素上计数、划分行段并跳转——但药丸仍只在有列表注册之后才出现，所以请把它与一个会注册的列表组件搭配，或者配一个你自己的句柄。

停靠也会主动让位而不是与另一个竞争：`disabled` 关掉它；外壳关闭了允许开关时，这一面上所有停靠都关掉；而嵌套在一个已启用停靠之下的停靠，只把它的插槽渲染成一个裸片段，什么也不提供、也不安装任何监听器。一串停靠里，最外层启用的那个服务整个子树，所以默认同一时刻只有一颗药丸——手写组合时每棵子树保留一个停靠，也是同一个道理。

`takeover` 是唯一被认可的例外，用于**有界的内层滚动区**。设 `takeover: true` 时，即使外层停靠已启用，这个停靠也服务自己的子树：文档外壳的兜底停靠继续描述整页，这个停靠描述它包住的固定高度区域，两者各画各的药丸。它是显式、限定作用域的——[`HkDataTable`](./data-table.md) 为自己的 `scrollDock` 视口设置它——而且绝不绕过外壳的允许开关或 `disabled`：外壳已关闭停靠的面，依然一个都不显示。

## 跳转面

药丸是真正的控件，不是装饰：它带 `role="button"`、本地化的无障碍名和 popover 接线。支持悬停的指针悬停即打开面板、没有延迟；点击或轻触则以固定方式打开，指针离开也仍在。`Esc`、点击外部、再次按下药丸，或完成一次跳转，都会收起它。在移动端视口上，同一个面会作为底部升起的面板出现，而不是锚定在药丸上方。

面板显示当前行段、一个每格都会即时跳转的拖动滑块，以及一个带 Go 按钮的行号输入框。一次跳转把第 N 行放到视口行段的顶部。跳转被夹在已加载的行里——声明总数大于实际交付行数时，在那些行出现之前无法滚到——而且是瞬时而非平滑的，因为拖动每格都会发出，平滑滚动会落在手势后面。

```hikari tsx
import { ref } from "vue";
import { HkButton } from "@celestia-island/hikari";
import { HkScrollProgressDock } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const box: CSSProperties = { maxHeight: "200px", maxWidth: "360px", border: "1px solid var(--hi-color-border)" };
const column: CSSProperties = { display: "grid", gap: "8px", maxWidth: "360px" };
const body: CSSProperties = { display: "grid", gap: "4px", padding: "8px" };

export default () => {
  const page = ref(0);
  return (
    <div style={column}>
      <HkScrollProgressDock viewport={null} idle={600}>
        <div style={box}>
          <div style={body}>
            <p>Rows of page {page.value + 1} scroll under the pill.</p>
            <p>Row two.</p>
            <p>Row three.</p>
            <p>Row four.</p>
            <p>Row five.</p>
            <p>Row six.</p>
            <p>Row seven.</p>
            <p>Row eight.</p>
            <p>Row nine.</p>
            <p>Row ten.</p>
          </div>
        </div>
      </HkScrollProgressDock>
      <HkButton size="sm" onClick={() => { page.value += 1; }}>
        Load the next page
      </HkButton>
    </div>
  );
};
```

<!-- api:start -->
## API

### Vue

**属性**

| 名称 | 类型 | 默认值 | 必填 |
| --- | --- | --- | --- |
| `disabled` | `Boolean` | `false` | — |
| `takeover` | `Boolean` | `false` | — |
| `viewport` | <code>Object as PropType&lt;HTMLElement &#124; null&gt;</code> | `undefined` | — |
| `idle` | `Number` | `900` | — |
| `selector` | `String` | `"tbody tr"` | — |

<!-- api:end -->

## 无障碍

- 行段数字是药丸里装饰性的 span：触发器的无障碍名是本地化的「Jump to row」标签，而不是这些数字，所以屏幕阅读器播报的是一个按钮，不是一串数字。
- 药丸是可聚焦的按钮：键盘上 `Enter` 与 `Space` 切换面板，`Esc` 关闭它。面板通过触发器上的 `aria-haspopup` 与 `aria-expanded` 报告自身状态。
- 跳转面板通过一个 polite 的 live region 报告当前行段，于是拖动或跳转都会读出新的范围，而不是让用户猜自己落到了哪里。
- 滑块自带无障碍标签，数字输入框自带字段标签，所以面板上的两个控件都有名字。
- 药丸的跳转只改变滚动偏移、不移动焦点，所以跳转过的键盘用户仍握着自己刚才在操作的那个控件。

## 相关组件

- [HkScrollContainer](./scroll-container.md)——提供停靠所感知、并传送药丸上去的那个视口与宿主。
- [HkScrollPin](./scroll-pin.md)——同一视口边缘上的粘性内容，用于内容该留下而不是被描述的时候。
- `HkTable`——把自身行语法注册给停靠的大型列表组件。
