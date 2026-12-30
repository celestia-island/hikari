---
title: 分区页头
icon: heading
component:
  layer: layer2
  group: scroll-layout
  order: 70
  vue: HkSectionHeader
---

# SectionHeader 分区页头

`HkSectionHeader` 是分区的标准页头：一行小号半粗标题，下面可带一行描述，右侧一组尾随动作，还可以在前面加一个图标、在标题旁加一个计数。它之所以存在，是因为同一套结构在调用方里被手写了无数次，尺寸与间距还略有出入；一个组件取代了整个家族，所以它只发布一种 Vue 形态、没有 Rust 镜像。

- 同时拥有正文的页头——自带边框与页脚的有内边距面板——是 [HkSectionCard](./section-card.md)；这个组件只是那一行说明本身，用于宿主已经画好镶边的面板。
- 自带标题、描述与正文的完整内容块，在 Rust 一侧是 `Section`。
- 标题层级由 `level` 决定；当这行说明根本不该进入文档大纲时，传 `level="div"`。

## 导入

```tsx
import { HkSectionHeader } from "@celestia-island/hikari";
```

没有 Rust 对应物：`packages/components/src` 里没有 `SectionHeader`，Rust 宿主需要用自己的 `h3` 加一行 flex 自行拼出同一行。

## 变体

三个变体：`default`（占主导的惯用形态）、`micro`（供密集面板使用的极小型大写眉标）和 `mono`（账本与详情侧栏所用的等宽说明惯用形态）。每个变体都是根上的一个类，`hk-section-header-{variant}`，而且只给标题行换样式——那一行、描述与动作在三者中位置都不变。

```hikari tsx
import { HkSectionHeader } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "20px", maxWidth: "360px" };

export default () => (
  <div style={column}>
    <HkSectionHeader title="Token usage" description="Per model, this billing range." />
    <HkSectionHeader title="Environment" variant="micro" description="Read-only facts." />
    <HkSectionHeader title="request_id / 8f21" variant="mono" description="Copied from the gateway log." />
  </div>
);
```

## 描述、计数与动作

`description` 渲染成标题行下方的独立段落，`description` 插槽用节点做同一件事——两者都给时 prop 优先。`count` 是渲染在标题旁的尾随数字（「共 12 条」那种惯用写法），在 `mono` 变体下会换成等宽字体。`actions` 插槽被推到标题行的尾端，是小按钮或开关该放的地方；只有用了插槽才会渲染。`dense` 收紧标题行与描述之间的间距，适合紧凑面板。

`icon` prop 接收一个组件，渲染在 15px 的弱化 span 里，所以页头能带一个小前置标记，而宿主不必自己画这一行。这个 prop 要的是组件而不是图标名：示例传了一个小的渲染函数，lucide 的导出也一样可用。

```hikari tsx
import { HkSectionHeader, HkButton } from "@celestia-island/hikari";
import { Layers } from "lucide-vue-next";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "20px", maxWidth: "420px" };

export default () => (
  <div style={column}>
    <HkSectionHeader
      title="Members"
      count="12 total"
      description="Everyone with access to this workspace."
      v-slots={{ actions: () => <HkButton size="sm" variant="secondary">Invite</HkButton> }}
    />
    <HkSectionHeader
      title="Deployments"
      dense
      icon={Layers}
      v-slots={{ actions: () => <HkButton size="sm">Redeploy</HkButton> }}
    />
  </div>
);
```

## 标题层级

`level` 选标题用哪个元素绘制：`h2`、`h3`（默认）或 `div`。前两者让这行说明留在文档大纲里——请选适合页面自身标题之下的一级——而 `div` 保留视觉样式、把说明移出大纲，当周围区域已经带有可访问名时，这是对的选择。

```hikari tsx
import { HkSectionHeader } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "20px", maxWidth: "360px" };

export default () => (
  <div style={column}>
    <HkSectionHeader level="h2" title="Account" description="Outline level two." />
    <HkSectionHeader level="h3" title="Sessions" description="Outline level three, the default." />
    <HkSectionHeader level="div" title="Metadata" description="Styled as a heading, not one in the outline." />
  </div>
);
```

## 交互

页头不持有状态，它唯一自己的事件是局部添加动词：`add` 在标准加号按钮被按下时发出 `add`。`actions` 插槽里的动作仍是宿主自己的控件，由宿主接线。下面这个舞台在那里放了一个普通 `HkButton`，并在调用处统计它的按下次数——这就是这个插槽全部的交互契约。

```hikari tsx
import { ref } from "vue";
import { HkSectionHeader, HkButton } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "20px", maxWidth: "420px" };

export default () => {
  const exportsRun = ref(0);
  return (
    <div style={column}>
      <HkSectionHeader
        title="Exports"
        count={exportsRun.value === 0 ? undefined : `${exportsRun.value} run`}
        dense
        v-slots={{
          actions: () => (
            <HkButton size="sm" onClick={() => { exportsRun.value += 1; }}>
              Export
            </HkButton>
          ),
        }}
      />
    </div>
  );
};
```

## 局部添加动词

`add` 渲染标准化的局部添加动词：actions 簇前端的 24px ghost 加号纯图标按钮，按下时发出 `add`。纯图标按钮必须播报它作用于什么，所以它的可访问名默认取分区标题 `title`（`addLabel` 可覆盖），`addDisabled` 负责禁用。自定义 `actions` 渲染在它之后。这就是编辑器、对话框、向导和卡片里列表「加一行」的语法——列表下方的带标题添加按钮是已退役的形态。页面级主创建仍属页面动作区，永远不在这里。

```hikari tsx
import { ref } from "vue";
import { HkSectionHeader } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "20px", maxWidth: "420px" };

export default () => {
  const templates = ref(["https://example.com/a.css"]);
  return (
    <div style={column}>
      <HkSectionHeader
        title="Mirror URL templates"
        variant="micro"
        add
        addDisabled={templates.value.length >= 8}
        onAdd={() => { templates.value.push("https://example.com/new.css"); }}
      />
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
| `title` | `String` | — | ✓ |
| `level` | <code>String as PropType&lt;"h2" &#124; "h3" &#124; "div"&gt;</code> | `"h3"` | — |
| `description` | `String` | `undefined` | — |
| `icon` | `[Object, Function] as PropType<Component>` | `undefined` | — |
| `count` | `String` | `undefined` | — |
| `variant` | `String as PropType<SectionHeaderVariant>` | `"default"` | — |
| `dense` | `Boolean` | `false` | — |
| `add` | `Boolean` | `false` | — |
| `addDisabled` | `Boolean` | `false` | — |
| `addLabel` | `String` | `undefined` | — |

**事件**

| 事件 | 载荷 |
| --- | --- |
| `add` | `MouseEvent` |

<!-- api:end -->

**事件** —— `add`：标准添加动词被按下（仅在设置 `add` 时渲染）。

## 无障碍

- 默认情况下标题是真正的 `h2` / `h3`，所以它就是屏幕阅读器用户跳来跳去的那个东西；请让层级与页面自身的大纲保持一致，只有区域已经由别的东西命名时才用 `level="div"`。
- `count` 是标题元素里的一个 `span`，所以计数会作为标题名的一部分读出（「Members 12 total」）。请保持简短，别把标题淹没。
- `description` 是标题旁的 `<p>` 而不是它的一部分，所以较长的辅助文字不会拉长标题名；`description` 插槽的行为相同。
- 前置图标是没有文本、没有角色的装饰标记，所以它永远不是「这个分区是什么」的唯一提示：含义由标题承载。
- 添加动词是纯图标按钮，其可访问名默认取分区标题，因此它会播报自己作用于哪个分区；当动词的名字必须与标题不同时用 `addLabel` 覆盖。

## 相关组件

- [SectionCard](./section-card.md)——同一套说明结构，外面包着带页头与页脚镶边的有内边距正文。
- [Card](./card.md)——朴素表面；当说明属于卡片自己的页头时，给它一个 `title`。
- `Section`——Rust 一侧对应整个带标题块的组件，带 `title` 与 `description` prop。
