---
title: Alert 警告条
icon: triangle-alert
component:
  layer: layer1
  group: feedback
  order: 10
  vue: HkAlert
  rust: Alert
---

# Alert 警告条

`HkAlert` 是静态消息条：一个字形、可选的一行粗体标题和一段正文，用四种语义变体之一的上色呈现。它待在页面、卡片或表单的文档流里——不浮起、不过期、不抢焦点。

- 自己冒出来、从角落滑入又自己消失的东西是瞬时通知，不是警告条。
- 需要用户先做决定、页面才能继续的动作属于 [HkConfirmDialog](./confirm-dialog.md) 或 [HkModal](./modal.md)，不属于消息条。

## 导入

```tsx
import { HkAlert, type AlertVariant, type AlertSize } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Alert, AlertVariant, AlertSize
use hikari_components::prelude::*; // rsx!, VNode, Icon, MdiIcon
```

## 变体

`variant` 同时决定墨色与播报语气：`error`（默认）、`warning`、`info` 与 `success`。每个变体也自带字形——`error` 与 `warning` 用三角，`info` 用信息标，`success` 用对勾——所以在颜色被辨认出来之前，消息已经读得懂了。

```hikari tsx
import { HkAlert } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px" };

export default () => (
  <div style={column}>
    <HkAlert variant="error" message="The card was declined by the bank." />
    <HkAlert variant="warning" message="Your session expires in 5 minutes." />
    <HkAlert variant="info" message="Nightly backups run at 02:00 UTC." />
    <HkAlert variant="success" message="Your changes have been saved." />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px",
        Alert { variant: AlertVariant::Error, message: "The card was declined by the bank.".to_string() }
        Alert { variant: AlertVariant::Warning, message: "Your session expires in 5 minutes.".to_string() }
        Alert { variant: AlertVariant::Info, message: "Nightly backups run at 02:00 UTC.".to_string() }
        Alert { variant: AlertVariant::Success, message: "Your changes have been saved.".to_string() }
    }
}
```

## 标题、尺寸与横幅

`title` 在正文上方加一行粗体标题。`size` 让字级从 `sm`、`md`（默认）走到 `lg`；`banner` 把消息条变成通栏呈现，紧贴页面标题之下。`padding` 用共享的容器间距档（`none`、`xs`、`sm`、`md`、`lg`）覆盖盒子自身的留白，写进所有容器都消费的同一个 `--hk-pad` 自定义属性——所以一份样式表同时服务两种渲染器。下面的 Rust 示例只演示尺寸档：镜像上确实有 `padding` 字段（`Option<HkPad>`），但 `HkPad` 类型无法通过文档约定的 `use hikari_components::*` 加 prelude 导入拿到，示例写不出来——这是值得上游补再导出的缺口，不属于这几页能修的范围。

```hikari tsx
import { HkAlert } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px" };

export default () => (
  <div style={column}>
    <HkAlert
      variant="error"
      title="We could not reach the server"
      message="Your draft is kept locally. Retry once the network is back."
    />
    <HkAlert variant="info" message="Compact step" size="sm" padding="xs" />
    <HkAlert variant="warning" message="The database is read-only for maintenance." banner />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px",
        Alert {
            variant: AlertVariant::Error,
            title: Some("We could not reach the server".to_string()),
            message: "Your draft is kept locally. Retry once the network is back.".to_string(),
        }
        Alert {
            variant: AlertVariant::Info,
            message: "Compact step".to_string(),
            size: AlertSize::Sm,
        }
        Alert {
            variant: AlertVariant::Warning,
            message: "The database is read-only for maintenance.".to_string(),
            banner: true,
        }
    }
}
```

## 关闭与自定义内容

给 `closable` 后消息条在尾端多一个 ✕，按下时发出 `close`。Vue 一侧按下即把该实例自身隐藏——没有 `v-model`，想再显示就得在调用处重新挂载。Rust 镜像没有可以躲起来的本地状态：只要 `visible` 为 `true` 就继续渲染，按下发出 `on_close`，由宿主翻转 `visible`（或卸载该警告条）——下面的第二个示例正是这个形状。`icon` 插槽（Rust：`icon` 元素属性）替换变体字形，默认插槽（Rust：`body`）替换 `message` 正文。

```hikari tsx
import { HkAlert } from "@celestia-island/hikari";
import { HkIcon } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px" };

export default () => (
  <div style={column}>
    <HkAlert
      variant="info"
      closable
      message="A new version is available."
      onClose={() => {}}
      v-slots={{ icon: () => <HkIcon name="Package" size={20} /> }}
    />
    <HkAlert variant="success" title="Import finished" message="312 rows added, 4 skipped." />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px",
        Alert {
            variant: AlertVariant::Info,
            message: "A new version is available.".to_string(),
            closable: true,
            icon: Some(rsx! { Icon { icon: MdiIcon::Package, size: 18 } }),
        }
        Alert {
            variant: AlertVariant::Success,
            title: Some("Import finished".to_string()),
            message: String::new(),
            body: Some(rsx! { span { "312 rows added, 4 skipped." } }),
        }
    }
}
```

## 无障碍

- 除非主动退出，根节点就是一块实时区域：`error` 与 `warning` 发布 `role="alert"` 配 `aria-live="assertive"`，`info` 与 `success` 发布 `role="status"` 配 `aria-live="polite"`。整条消息是同一块区域，所以标题与正文会被一起播报。
- 实时区域只会播报它注册之后插入或变化的内容；挂载时就已存在的警告条会像静态文本一样按文档顺序被读取。请在条件出现时再挂载——仓内消费者也正是这么用的。
- `ownsLiveRegion={false}` 去掉 `role` / `aria-live` 这一对而保留外观，用于嵌在已经拥有实时区域的容器里的警告条；不退出的话，嵌套的警告条会播报两次。
- 不要只靠颜色：变体字形与墨色承载同样的含义。
- ✕ 是带无障碍名的标准图标按钮（`hikari::alert.close`，回落为 "Close"），也是整条消息里唯一可聚焦的部分。

<!-- api:start -->
## API

### Vue

**属性**

| 名称 | 类型 | 默认值 | 必填 |
| --- | --- | --- | --- |
| `variant` | `String as PropType<AlertVariant>` | `"error"` | — |
| `message` | `String` | — | ✓ |
| `title` | `String` | `undefined` | — |
| `closable` | `Boolean` | `false` | — |
| `banner` | `Boolean` | `false` | — |
| `size` | `String as PropType<AlertSize>` | `"md"` | — |
| `padding` | `String as PropType<HkPad>` | `undefined` | — |
| `ownsLiveRegion` | `Boolean` | `true` | — |

**事件**

| 事件 | 载荷 |
| --- | --- |
| `close` | — |

### Rust

**属性** — `Alert`

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `variant` | `AlertVariant` | `AlertVariant::Error` | Semantic variant; also picks the default icon and the ink color. |
| `message` | `String` | `""` | Body text (Vue: `message`, required). |
| `title` | `Option<String>` | `None` | Optional bold heading above the body (`hk-alert-title`). |
| `closable` | `bool` | `false` | Render the ✕ button; clicking hides this instance and fires `AlertProps::on_close`. |
| `banner` | `bool` | `false` | Full-width banner presentation (`hk-alert-banner`). |
| `size` | `AlertSize` | `AlertSize::Md` | Size step (`hk-alert-{size}`). |
| `padding` | `Option<HkPad>` | `None` | Shared container-padding override (`--hk-pad`; see `utils::pad`). |
| `owns_live_region` | `bool` | `true` | Mirror of the Vue `ownsLiveRegion` prop (default `true`): `false` drops the root's `role`/`aria-live` pair while keeping the visuals, for an alert nested inside a container that already owns the live region (the failed `HkAuthHandoff` card). |
| `icon` | `Option<Element>` | `None` | Icon slot: replaces the per-variant default icon. |
| `body` | `Option<Element>` | `None` | Body slot (Vue: the default slot). |
| `visible` | `bool` | `true` | Keep rendering the alert (Vue: the uncontrolled local dismissal flag; see the file-header delta — the host owns this on the Rust side). |
| `on_close` | `Option<EventHandler<MouseEvent>>` | `None` | Fired when the ✕ button is clicked; the host flips `visible`. |
| `class` | `String` | `""` | — |

<!-- api:end -->

## 相关组件

- [HkSpinner](./spinner.md)——不带文案的行内忙碌指示。
- [HkEmptyState](./empty-state.md)——区域尚无内容时的占位面板，含它的加载变体。
- [HkLoadingVeil](./loading-veil.md)——跨导航等待用的阻塞遮罩。
- [Button](./button.md)——警告条常常指向的文字动作。
- [HkConfirmDialog](./confirm-dialog.md)——不可逆操作之前的确认。
