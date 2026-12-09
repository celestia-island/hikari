---
title: 用户引导
icon: graduation-cap
component:
  layer: layer3
  group: onboarding-system
  order: 350
  vue: HkUserGuide
  rust: UserGuide
---

# UserGuide 用户引导

Vue 侧的 `HkUserGuide` 与 Rust 侧的 `UserGuide` 是 crate 边界两侧的同一个组件：引导式导览遮罩——一个压暗全屏的层加上一张展示脚本化上手流程当前步骤的提示卡，带标题、计数器、描述、跳过按钮、后退 / 下一步导航和一排进度点。两侧的 prop 表面是同样的九个字段（`steps`、`current`、`visible`、`showProgress` / `show_progress`、`skippable`、`class`、`onStepChange` / `on_step_change`、`onFinish` / `on_finish`、`onSkip` / `on_skip`），而且卡片在两侧都是完全受控的：它从不自己前进，按钮只负责回调。

- 它没有任何东西是锚定的：`GuideStep.target` 被带着放在结构体里，渲染却**从不读取**它，所以卡片以 `position: fixed` 停在某个角落，`placement` 只翻转箭头装饰落在哪一侧。一份必须指向某个元素的引导，是宿主自己的弹层加一份步骤列表。
- 一串带插图的步骤归 [StepGuide](./step-guide.md)：真正的 `<ol>` 语义、容器查询布局和一份完成清单，而且两边都渲染。

## 导入

```tsx
import { HkUserGuide } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // UserGuide, GuideStep, GuidePlacement
use hikari_components::prelude::*; // UserGuideProps, EventHandler, rsx!, VNode
```

`UserGuide` 是普通函数 `UserGuide(UserGuideProps { … })`。`GuideStep` 与 `GuidePlacement` 来自 crate 根（`display::user_guide` 重新导出两者，`pub use display::*` 把它们抬上来）；`UserGuideProps` 在 prelude 里。在 `rsx!` 里每个 prop 都可以省略，而默认渲染是**什么都不渲染**——`visible` 默认 `true`，但 `steps` 默认为空，空列表返回一个空 vnode。

Rust 形态是普通函数 `UserGuide(UserGuideProps { … })`；`GuideStep` 与 `GuidePlacement` 来自 crate 根。在 `rsx!` 里每个 prop 都可省略，默认渲染是**什么都不渲染**——`visible` 默认 `true` 但 `steps` 默认为空，空列表返回空 vnode。Vue 形态用 Vue 的拼写接收同样的字段：`steps` 是 `{ target, title, description, placement }` 对象的数组，placement 用小写名（`"top"` / `"bottom"` / `"left"` / `"right"`），三个上报是函数 prop（`onStepChange`、`onFinish`、`onSkip`，Rust 读 `Option<EventHandler<_>>`），而 `showProgress` 是 `show_progress` 的 camel 形式。

## 步骤、当前索引与夹取

一个步骤是 `{ target, title, description, placement }`。只有 `title` 与 `description` 会被画出来；`target` 是惰性的，`placement`（`top` / `bottom` / `left` / `right`）选择定位类。

`current` 是一个普通 `usize`，并且在使用之前被**夹取**到最后一步：三步的引导传 `99`，你得到第三步。这个夹取就是唯一的保护——没有报错、也没有警告——所以想在「最后一步」与「越界」之间区分开来的宿主，必须自己夹取。

```hikari tsx
import { HkUserGuide } from "@celestia-island/hikari";
import type { HkUserGuideStep } from "@celestia-island/hikari";

const steps: HkUserGuideStep[] = [
  { target: "sidebar", title: "Your sidebar", description: "Every project lives here.", placement: "right" },
  { target: "toolbar", title: "The toolbar", description: "Create, filter and search.", placement: "bottom" },
  { target: "footer", title: "The footer", description: "Instance status and the build number.", placement: "top" },
];

export default () => <HkUserGuide steps={steps} current={1} />;
```

```hikari rust
let steps = vec![
    GuideStep {
        target: "sidebar".to_string(),
        title: "Your sidebar".to_string(),
        description: "Every project lives here.".to_string(),
        placement: GuidePlacement::Right,
    },
    GuideStep {
        target: "toolbar".to_string(),
        title: "The toolbar".to_string(),
        description: "Create, filter and search.".to_string(),
        placement: GuidePlacement::Bottom,
    },
    GuideStep {
        target: "footer".to_string(),
        title: "The footer".to_string(),
        description: "Instance status and the build number.".to_string(),
        placement: GuidePlacement::Top,
    },
];
rsx! {
    UserGuide { steps, current: 1 }
}
```

## Skip、Next、Finish 与受控索引

这张卡片完全受控：它从不自己前进。两个按钮只负责回调，仅此而已。

- **Next / Finish** 在除最后一步之外的每一步调用 `on_step_change(current + 1)`，在最后一步调用 `on_finish(())`——标签在那最后一步切换成 "Finish"，尾部雪佛龙消失。
- **Back** 调用 `on_step_change(current - 1)`，并且在第一步根本不渲染。
- **Skip** 在 `skippable`（默认 `true`）时渲染，并无条件调用 `on_skip(())`；它不隐藏引导——宿主自己通过翻转 `visible` 或卸载来响应。

### 两个标志各自切换什么

`show_progress`（默认 `true`）做两件事：在标题旁加上计数器（`1 / 3`），并渲染那行圆点——圆点只在步骤多于一个时出现。`visible: false` 或空的 `steps` 返回空 vnode，所以「隐藏」和「还没建」是同一个 DOM。

三个按钮标签是唯一不是 prop 的文案，两侧的填充方式不同：Vue 读取目录键 `hikari::userGuide.skip` / `next` / `finish`，标签跟随页面语言；Rust 写死英文字面量 `"Skip"` / `"Next"` / `"Finish"`。如果 Rust 侧也要一致，请通过宿主自建的卡片传入你自己的页脚。

```hikari tsx
import { ref } from "vue";
import { HkUserGuide } from "@celestia-island/hikari";
import type { HkUserGuideStep } from "@celestia-island/hikari";

const steps: HkUserGuideStep[] = [
  { target: "sidebar", title: "Your sidebar", description: "Every project lives here.", placement: "right" },
  { target: "toolbar", title: "The toolbar", description: "Create, filter and search.", placement: "bottom" },
];

export default () => {
  const index = ref(0);
  const visible = ref(true);
  return (
    <HkUserGuide
      steps={steps}
      current={index.value}
      visible={visible.value}
      showProgress
      skippable
      onStepChange={(next: number) => {
        index.value = next;
      }}
      onFinish={() => {
        index.value = 0;
      }}
      onSkip={() => {
        visible.value = false;
      }}
    />
  );
};
```

```hikari rust
let steps = vec![
    GuideStep {
        target: "sidebar".to_string(),
        title: "Your sidebar".to_string(),
        description: "Every project lives here.".to_string(),
        placement: GuidePlacement::Right,
    },
    GuideStep {
        target: "toolbar".to_string(),
        title: "The toolbar".to_string(),
        description: "Create, filter and search.".to_string(),
        placement: GuidePlacement::Bottom,
    },
];
// A controlled tour: the host owns the index and the visibility, and the
// component only reports what the reader pressed. Both closures get their
// own clone of the signal — one per `on_*` prop.
let step_index = use_signal(|| 0_usize);
let visible = use_signal(|| true);
let step_sink = step_index.clone();
let finish_sink = step_index.clone();
let skip_sink = visible.clone();
rsx! {
    UserGuide {
        steps,
        current: step_index.read(),
        visible: visible.read(),
        show_progress: true,
        skippable: true,
        on_step_change: Some(event_handler(move |next: usize| step_sink.set(next))),
        on_finish: Some(event_handler(move |_unit: ()| finish_sink.set(0))),
        on_skip: Some(event_handler(move |_unit: ()| skip_sink.set(false))),
    }
}
```

## 镜像实际渲染了什么——以及它已知的缺陷

打印出来的标记是一个片段、两个子节点：一个空的 `div.hk-user-guide-overlay`，以及带着定位类的卡片 `div.hk-user-guide-container`。遮罩是 `pointer-events: none` 且不携带任何处理器，所以它既不会压暗页面上任何东西，也不会吞掉任何点击——它是装饰。 两侧现在编译的是同一份 vendored 镜像样式表（`HkUserGuide.scss`），绘制只有一个来源；卡片的入场淡入（`hi-user-guide-fade-in`，300ms）也随这张样式表在两侧一起出货。

这个组件有四件事在这里被记为缺陷而不是特性，因为迁移中的页面不应建立在它们之上：

- **定位类列表在 Rust 半侧以一段多余的空格结尾。** 即使 `class` 是 `""`，`ClassesBuilder` 也会把它压进去，所以 Rust 卡片渲染出带尾随空格的 `class="hk-user-guide-container hk-user-guide-placement-right "`。在 DOM 里无害，但宿主没法精确匹配 class 属性；Vue 半侧会丢弃空的 `class` 而不是追加它。
- **`GuidePlacement` 在 Rust 侧自相矛盾。** `GuideStep` 手写的 `Default` 实现说 `Bottom`；枚举派生的默认说 `Top`。`#[define_props]` 不参与这场分歧：它给 `steps` 的默认是空 `Vec`，从不构建步骤——哪个默认生效只取决于宿主怎么构建这个值：`GuideStep::default()` 朝下，直接调用 `GuidePlacement::default()` 朝上。Vue 的 step 类型没有任何 placement 默认；每一步的 `placement` 都是必填。
- **`target` 是死重。** 它在公开结构体里、被文档写成锚点，但两侧的任何代码路径都不读它。锚定是宿主的事。
- **Rust 的标签是写死的英文。** `"Skip"` / `"Next"` / `"Finish"` 在 Rust 组件里没有任何 i18n 键；Vue 半侧读 `hikari::userGuide.skip` / `next` / `finish`，标签在那一侧会本地化，在 crate 里不会。

把 `show_progress` 设成 `false`，"1 / 3" 计数器与圆点一起消失——这两样是一个开关，而不是两个。

```hikari tsx
import { HkUserGuide } from "@celestia-island/hikari";
import type { HkUserGuideStep } from "@celestia-island/hikari";

const steps: HkUserGuideStep[] = [
  { target: "canvas", title: "Start here", description: "Draw your first region.", placement: "top" },
  { target: "canvas", title: "Then refine", description: "Drag any edge to reshape it.", placement: "top" },
];

export default () => (
  <div style={{ display: "grid", gap: "12px" }}>
    <HkUserGuide steps={steps} current={0} showProgress={false} />
    <HkUserGuide steps={steps} current={5} skippable={false} class="host-guide" />
  </div>
);
```

```hikari rust
let steps = vec![
    GuideStep {
        target: "canvas".to_string(),
        title: "Start here".to_string(),
        description: "Draw your first region.".to_string(),
        placement: GuidePlacement::Top,
    },
    GuideStep {
        target: "canvas".to_string(),
        title: "Then refine".to_string(),
        description: "Drag any edge to reshape it.".to_string(),
        placement: GuidePlacement::Top,
    },
];
rsx! {
    div { style: "display:grid;gap:12px",
        UserGuide { steps: steps.clone(), current: 0, show_progress: false }
        UserGuide { steps, current: 5, skippable: false, class: "host-guide".to_string() }
    }
}
```

第二张卡片一口气展示了夹取与调用点类：`current: 5` 渲染出最后一步（"Then refine"、"Finish"、无雪佛龙），`skippable: false` 去掉了 Skip 按钮，而宿主类追加在定位类之后——多余的那个尾随空格也在。 那段尾随空格是 Rust 半侧的行为；Vue 半侧会丢弃空类。

<!-- api:start -->
## API

### Vue

**属性**

| 名称 | 类型 | 默认值 | 必填 |
| --- | --- | --- | --- |
| `steps` | `Array as PropType<HkUserGuideStep[]>` | — | ✓ |
| `current` | `Number` | `0` | — |
| `visible` | `Boolean` | `true` | — |
| `showProgress` | `Boolean` | `true` | — |
| `skippable` | `Boolean` | `true` | — |
| `class` | `String` | `""` | — |
| `onStepChange` | `Function as PropType<(step: number) => void>` | `undefined` | — |
| `onFinish` | `Function as PropType<() => void>` | `undefined` | — |
| `onSkip` | `Function as PropType<() => void>` | `undefined` | — |

### Rust

**属性** — `UserGuide`

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `steps` | `Vec<GuideStep>` | `[]` | — |
| `current` | `usize` | `0` | — |
| `visible` | `bool` | `true` | — |
| `show_progress` | `bool` | `true` | — |
| `skippable` | `bool` | `true` | — |
| `class` | `String` | `""` | — |
| `on_step_change` | `Option<EventHandler<usize>>` | `None` | — |
| `on_finish` | `Option<EventHandler<()>>` | `None` | — |
| `on_skip` | `Option<EventHandler<()>>` | `None` | — |

<!-- api:end -->

## 无障碍

- 卡片**没有角色，也没有可访问名**，里面没有任何东西被作为整体播报：遮罩是一个裸 `div`，标题是 `span`，描述是 `div`。屏幕阅读器走到卡片时，读到的是三段互不相关的文本。
- 没有东西困住焦点，卡片出现时也没有东西把焦点移进去，所以键盘用户可能永远到不了它；又因为遮罩是 `pointer-events: none`，底下的页面仍然完全可以操作——这恰恰与一份导览想要的相反。
- Skip / Next / Finish 是带可见文字的真 `<button>`，所以它们是唯一可操作的部分；在第一步上只有 Skip 与 Next，在最后一步上只有 Skip 与 Finish。 标签在 Vue 半侧通过 `hikari::userGuide` 键本地化，在 Rust 半侧保持英文。
- 进度圆点是装饰性的 `div`，没有标签也没有 `aria-current`，所以读者从它们那里得不到「第 2 步，共 3 步」；文本计数器（`show_progress`）是屏幕阅读器唯一听得到的进度信号。

## 相关组件

- [StepGuide](./step-guide.md)——替代者：带插图的步骤卡片，具备真正的列表语义与可选的完成清单，两边都有。
