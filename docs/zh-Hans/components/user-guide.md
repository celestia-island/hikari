---
title: UserGuide 用户引导（旧件）
icon: graduation-cap
component:
  layer: layer3
  order: 350
  rust: UserGuide
---

# UserGuide 用户引导（旧件）

`UserGuide` 是 Rust crate 里的导览浮层：一层压暗的全屏遮罩，加上一张显示脚本化新手引导当前步骤的提示卡片——标题、计数器、描述、一个 Skip 按钮、Back / Next 导航，以及一行进度圆点。它让既有的 Rust 页面继续构建；新表面应当改用 [StepGuide](./step-guide.md)。

- 本页记录的是一个**旧件迁移面**。它仅限 Rust，没有 Vue 孪生件，没有镜像样式表，也没有自己的 Hikari 样式表——它的 CSS 是 `display::user_guide` 里的一个字符串字面量，类名来自 `hikari_palette` 的 `UserGuideClass`，而不是来自某个组件样式表。
- 它没有任何东西是锚定的：`GuideStep.target` 被带着放在结构体里，渲染却**从不读取**它，所以卡片以 `position: fixed` 停在某个角落，`placement` 只翻转箭头装饰落在哪一侧。一份必须指向某个元素的引导，是宿主自己的弹层加一份步骤列表。
- 一串带插图的步骤归 [StepGuide](./step-guide.md)：真正的 `<ol>` 语义、容器查询布局和一份完成清单，而且两边都渲染。

## 导入

```rust
use hikari_components::*;          // UserGuide, GuideStep, GuidePlacement
use hikari_components::prelude::*; // UserGuideProps, EventHandler, rsx!, VNode
```

`UserGuide` 是普通函数 `UserGuide(UserGuideProps { … })`。`GuideStep` 与 `GuidePlacement` 来自 crate 根（`display::user_guide` 重新导出两者，`pub use display::*` 把它们抬上来）；`UserGuideProps` 在 prelude 里。在 `rsx!` 里每个 prop 都可以省略，而默认渲染是**什么都不渲染**——`visible` 默认 `true`，但 `steps` 默认为空，空列表返回一个空 vnode。

## 步骤、当前索引与夹取

一个步骤是 `{ target, title, description, placement }`。只有 `title` 与 `description` 会被画出来；`target` 是惰性的，`placement`（`top` / `bottom` / `left` / `right`）选择定位类。

`current` 是一个普通 `usize`，并且在使用之前被**夹取**到最后一步：三步的引导传 `99`，你得到第三步。这个夹取就是唯一的保护——没有报错、也没有警告——所以想在「最后一步」与「越界」之间区分开来的宿主，必须自己夹取。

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

打印出来的标记是一个片段、两个子节点：一个空的 `div.hk-user-guide-overlay`，以及带着定位类的卡片 `div.hk-user-guide-container`。遮罩是 `pointer-events: none` 且不携带任何处理器，所以它既不会压暗页面上任何东西，也不会吞掉任何点击——它是装饰。

这个组件有四件事在这里被记为缺陷而不是特性，因为迁移中的页面不应建立在它们之上：

- **定位类列表以一段多余的空格结尾。** 即使 `class` 是 `""`，`ClassesBuilder` 也会把它压进去，所以容器渲染出 `class="hk-user-guide-container hk-user-guide-placement-right "`，末尾带一个空格。在 DOM 里无害，但这意味着宿主无法精确匹配这个 class 属性。
- **进度圆点从来不是圆的。** `.hk-user-guide-progress-dot` 写的是 `border-radius: 50%`，但样式表是裸 CSS 字符串而不是编译过的表，所以打印出来的样式丢掉了百分号——圆点被画成一个被裁过的扇形，而不是圆。
- **`GuidePlacement` 自己跟自己不一致。** 手写的 `Default` 实现说 `Bottom`；派生出来的默认值说 `Top`。因为 `#[define_props]` 给 props 结构体的字面默认值用的是派生那个，而手搭的 `GuideStep { ..Default::default() }` 用的是手写那个，同一个步骤可以指向向上或向下，取决于它是怎么构造的。
- **`target` 是死重。** 它在公开结构体里，文档也说它是锚点，而没有任何代码路径读取它。锚定是宿主的活。

把 `show_progress` 设成 `false`，"1 / 3" 计数器与圆点一起消失——这两样是一个开关，而不是两个。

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

第二张卡片一口气展示了夹取与调用点类：`current: 5` 渲染出最后一步（"Then refine"、"Finish"、无雪佛龙），`skippable: false` 去掉了 Skip 按钮，而宿主类追加在定位类之后——多余的那个尾随空格也在。

<!-- api:start -->
## API

### Rust

**Props** — `UserGuide`

| Prop | Type | Default | Description |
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
- Skip / Next / Finish 是带可见文字的真 `<button>`，所以它们是唯一可操作的部分；在第一步上只有 Skip 与 Next，在最后一步上只有 Skip 与 Finish。
- 进度圆点是装饰性的 `div`，没有标签也没有 `aria-current`，所以读者从它们那里得不到「第 2 步，共 3 步」；文本计数器（`show_progress`）是屏幕阅读器唯一听得到的进度信号。
- skip 与 next 的标签是写死的英文字符串（"Skip"、"Next"、"Finish"）——组件里任何地方都没有 i18n 键，所以本地化页面必须绕着它翻译，或者把它替换掉。

## 相关组件

- [StepGuide](./step-guide.md)——替代者：带插图的步骤卡片，具备真正的列表语义与可选的完成清单，两边都有。
