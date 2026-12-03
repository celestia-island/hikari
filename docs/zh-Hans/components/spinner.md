---
title: Spinner 加载指示
icon: loader
component:
  layer: layer1
  group: feedback
  order: 40
  vue: HkSpinner
  rust: Spinner
---

# Spinner 加载指示

`HkSpinner` 是小尺寸的转圈忙碌指示：五档具名尺寸或一个明确的像素直径、圆圈旁可选的一句说明，外加一个居中模式——它把指示器变成标准的「这块区域正在加载」区块。

- 等待有可测量的份额时就显示出来：用 [HkProgressBar](./progress-bar.md) 或 [HkProgressRing](./progress-ring.md) 告诉用户还剩多少，而不是只说有东西在跑。
- 等待阻塞的是整个界面而不是某一块区域时，用 [HkLoadingVeil](./loading-veil.md)，它画出压暗、不可交互的遮罩，自带转圈指示。
- 内容的形状已经知道时，用 [HkSkeleton](./skeleton.md) 占住那个形状，而不是转圈。

## 导入

```tsx
import { HkSpinner, type SpinnerSize } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Spinner, SpinnerSize, SpinnerTone
use hikari_components::prelude::*; // rsx!, VNode
```

## 尺寸

五个具名档是 `xs`、`sm`、`md`（默认）、`lg` 与 `xl`。传数字则读作像素直径并覆盖具名档——在行内对齐某个字形时很方便——数字会胜出，因为两者只会输出一个。

```hikari tsx
import { HkSpinner } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "20px", alignItems: "center" };

export default () => (
  <div style={row}>
    <HkSpinner size="xs" />
    <HkSpinner size="sm" />
    <HkSpinner />
    <HkSpinner size="lg" />
    <HkSpinner size="xl" />
    <HkSpinner size={28} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:20px;align-items:center",
        Spinner { size: SpinnerSize::Xs }
        Spinner { size: SpinnerSize::Sm }
        Spinner {}
        Spinner { size: SpinnerSize::Lg }
        Spinner { size: SpinnerSize::Xl }
        Spinner { size_px: Some(28.0) }
    }
}
```

## 说明与墨色

`text` 在圆圈旁放一句短说明——正在发生什么，由调用方自行本地化。`tone="current"` 让指示器用 `currentcolor` 上色，嵌在实心按钮、彩色横幅或任何希望与文字同色的表面里时该选它；默认的 `primary` 保持主题主色。

```hikari tsx
import { HkSpinner, HkButton } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "20px", alignItems: "center" };

export default () => (
  <div style={row}>
    <HkSpinner text="Loading reports" />
    <HkSpinner size="sm" text="Syncing" tone="current" />
    <HkButton variant="primary" loading>
      Saving
    </HkButton>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:20px;align-items:center",
        Spinner { text: Some("Loading reports".to_string()) }
        Spinner { size: SpinnerSize::Sm, text: Some("Syncing".to_string()), tone: SpinnerTone::Current }
    }
}
```

## 在区域里居中

`center` 让外层切到共享的加载态摆放规则：纵向布局加一层最小高度下限，这样列表或面板把主体换成指示器时不会塌下去。`minHeight` 为紧凑容器覆盖这个下限——字符串原样透传，数字读作像素——并且只在和 `center` 一起时才起作用。

```hikari tsx
import { HkSpinner } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px" };

export default () => (
  <div style={column}>
    <HkSpinner center text="Loading invoices" />
    <HkSpinner center minHeight="120px" text="Reloading the chart" />
    <HkSpinner center minHeight={64} size="sm" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px",
        Spinner { center: true, text: Some("Loading invoices".to_string()) }
        Spinner { center: true, min_height: Some("120px".to_string()), text: Some("Reloading the chart".to_string()) }
        Spinner { center: true, min_height: Some("64px".to_string()), size: SpinnerSize::Sm }
    }
}
```

## 无障碍

- 指示器是装饰性的：圆圈本身没有文字、没有角色、没有标签，因此它自己永远不会播报「忙碌」。
- 在它旁边说明在做什么——传 `text`，或者把它放进一个已经被播报为忙碌区域的容器，并在请求期间给该区域挂 `aria-busy`。
- 慢请求的指示器要配一句说明发生什么，而不是只给裸动画，因为单靠运动传达不了原因。
- 在「减少动态效果」偏好下如何处理动画属于样式表的事，不归调用方：不要自造第二个指示器来控制它。

<!-- api:start -->
## API

### Vue

**属性**

| 名称 | 类型 | 默认值 | 必填 |
| --- | --- | --- | --- |
| `size` | <code>[String, Number] as PropType&lt;SpinnerSize &#124; number&gt;</code> | `"md"` | — |
| `text` | `String` | `undefined` | — |
| `center` | `Boolean` | `false` | — |
| `tone` | <code>String as PropType&lt;"primary" &#124; "current"&gt;</code> | `"primary"` | — |
| `minHeight` | <code>[String, Number] as PropType&lt;string &#124; number&gt;</code> | `undefined` | — |

### Rust

**属性** — `Spinner`

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `size` | `SpinnerSize` | `SpinnerSize::Md` | Named size; emits the `hk-spinner-<size>` modifier class. |
| `size_px` | `Option<f64>` | `None` | Vue's numeric `size`: a px diameter override emitted as an inline `width`/`height` style (takes precedence over the named class). |
| `text` | `Option<String>` | `None` | Optional label rendered next to the circle (`hk-spinner-text`). |
| `center` | `bool` | `false` | Center the spinner on both axes inside its container (the shared loading-state placement contract: column layout, min-height floor). |
| `tone` | `SpinnerTone` | `SpinnerTone::Primary` | Ink: theme primary (default) or `currentcolor`. |
| `min_height` | `Option<String>` | `None` | The `--hk-loading-min-height` override; only meaningful with `center` (Vue: `minHeight`, string or px number). |
| `class` | `String` | `""` | — |
| `style` | `String` | `""` | — |

<!-- api:end -->

## 相关组件

- [HkLoadingVeil](./loading-veil.md)——通屏阻塞等待，自带转圈指示。
- [HkProgressBar](./progress-bar.md)——份额已知的等待。
- [HkProgressRing](./progress-ring.md)——同一个份额的圆环形态。
- [HkSkeleton](./skeleton.md)——已知布局的占位形状。
- [HkEmptyState](./empty-state.md)——加载结束却什么都没有时，区域显示的面板。
- [Button](./button.md)——提交期间带指示器的文字按钮。
