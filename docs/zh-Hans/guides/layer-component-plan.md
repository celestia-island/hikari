# Layer 分层组件计划：三层次组件体系

## 目录

- [概述](#概述)
- [设计理念](#设计理念)
- [分层架构](#分层架构)
- [Layer 1: 基础组件](#layer-1-基础组件)
- [Layer 2: 复合组件](#layer-2-复合组件)
- [Layer 3: 生产级组件](#layer-3-生产级组件)
- [开发优先级](#开发优先级)
- [技术说明](#技术说明)

## 概述

Hikari 采用三层次组件体系，从基础到复杂逐步构建。Layer 1 提供原子级组件，Layer 2 组合 Layer 1 构建复合组件，Layer 3 基于 Layer 2 实现生产级复杂功能。

## 设计理念

### 核心原则

1. **渐进式增强** - 从简单到复杂
2. **可复用性** - 高层组件可复用低层组件
3. **单一职责** - 每个组件只做一件事
4. **组合优于继承** - 通过组合构建复杂功能

### 分层原则

```mermaid
graph TB
    subgraph "Layer 3: 生产级组件"
        L3A[视频/音频播放器]
        L3B[富文本编辑器]
        L3C[代码高亮器]
        L3D[时间线]
        L3E[用户引导组件]
    end

    subgraph "Layer 2: 复合组件"
        L2A[Menu]
        L2B[Tabs]
        L2C[Table]
        L2D[Tree]
        L2E[Form]
        L2F[Dropdown]
        L2G[Modal]
    end

    subgraph "Layer 1: 基础组件"
        L1A[Button]
        L1B[Input]
        L1C[Card]
        L1D[Badge]
        L1E[Alert]
        L1F[Toast]
        L1G[Tooltip]
    end

    L3A --> L2E
    L3A --> L2G
    L3B --> L2E
    L3B --> L2G

    L2A --> L1A
    L2B --> L1A
    L2C --> L1A
    L2D --> L1A
    L2E --> L1A
    L2F --> L1A
    L2G --> L1A
```

### 职责划分

| Layer | 职责 | 复杂度 | 状态管理 |
|-------|------|--------|---------|
| **Layer 1** | 原子级 UI 元素 | 低 | 局部状态 |
| **Layer 2** | 复合 UI 模式 | 中 | 局部状态 + Context |
| **Layer 3** | 完整业务功能 | 高 | 全局状态 + 复杂逻辑 |

## 分层架构

### Layer 1: 基础组件

**定义**：不可再分的原子级 UI 元素

**特点**：
- 单一职责，功能简单
- 无复杂状态管理
- 高度可复用
- 完整的文档和测试

**示例**：Button、Input、Card、Badge、Alert、Toast、Tooltip

### Layer 2: 复合组件

**定义**：由多个 Layer 1 组件组合而成的复合组件

**特点**：
- 组合多个基础组件
- 有一定的状态管理
- 提供常见 UI 模式
- 支持 Context 状态共享

**示例**：Menu、Tabs、Table、Tree、Form、Dropdown、Modal

### Layer 3: 生产级组件

**定义**：基于 Layer 2 构建的完整业务功能

**特点**：
- 复杂状态管理
- 完整业务逻辑
- 高性能优化
- 生产环境验证

**示例**：视频/音频播放器、富文本编辑器、代码高亮器、时间线、用户引导组件

## Layer 1: 基础组件

### 已完成的组件

| 组件 | 路径 | 状态 |
|------|------|------|
| Button | `packages/components/src/basic/button.rs` | yes 已完成 |
| Input | `packages/components/src/basic/input.rs` | yes 已完成 |
| Card | `packages/components/src/basic/card.rs` | yes 已完成 |
| Badge | `packages/components/src/basic/badge.rs` | yes 已完成 |
| Alert | `packages/components/src/feedback/alert.rs` | yes 已完成 |
| Toast | `packages/components/src/feedback/toast.rs` | yes 已完成 |
| Tooltip | `packages/components/src/feedback/tooltip.rs` | yes 已完成 |
| Select | `packages/components/src/basic/select.rs` | yes 已完成 |
| Checkbox | `packages/components/src/basic/checkbox.rs` | yes 已完成 |
| Radio | `packages/components/src/basic/radio_group.rs` | yes 已完成 |
| Switch | `packages/components/src/basic/switch.rs` | yes 已完成 |
| Avatar | `packages/components/src/basic/avatar.rs` | yes 已完成 |
| Image | `packages/components/src/basic/image.rs` | yes 已完成 |
| Slider | `packages/components/src/basic/slider.rs` | yes 已完成 |
| Progress | `packages/components/src/feedback/progress.rs` | yes 已完成 |
| Spin (加载动画) | `packages/components/src/feedback/spin.rs` | yes 已完成 |
| FormField | `packages/components/src/basic/form_field.rs` | yes 已完成 |

### 待开发的组件

| 组件 | 优先级 | 功能描述 |
|------|--------|---------|
| **Divider** | 低 | 分割线 |
| **Skeleton** | 低 | 骨架屏 |

### 组件接口规范

```rust
/// Layer 1 基础组件接口规范
pub trait Layer1Component {
    /// Props 结构体（必须 derive Clone, PartialEq）
    type Props;

    /// 渲染组件
    fn render(props: Self::Props) -> Element;

    /// 注册样式
    fn register_styles(registry: &mut StyleRegistry);

    /// 默认 Props
    fn default_props() -> Self::Props;
}
```

## Layer 2: 复合组件

### 已完成的组件

| 组件 | 路径 | 依赖的 Layer 1 | 状态 |
|------|------|---------------|------|
| Menu | `packages/components/src/navigation/menu.rs` | Button, Card | yes 已完成 |
| Tabs | `packages/components/src/navigation/tabs.rs` | Button | yes 已完成 |
| Breadcrumb | `packages/components/src/navigation/breadcrumb.rs` | Button | yes 已完成 |
| Table | `packages/components/src/data/table.rs` | Button, Card, Input | yes 已完成 |
| Tree | `packages/components/src/data/tree.rs` | Button | yes 已完成 |
| Pagination | `packages/components/src/data/pagination.rs` | Button | yes 已完成 |
| Dropdown | `packages/components/src/feedback/dropdown.rs` | Button, Menu | yes 已完成 |
| Modal | `packages/components/src/feedback/modal.rs` | Card, Button | yes 已完成 |
| Drawer | `packages/components/src/feedback/drawer.rs` | Card, Button | yes 已完成 |
| Steps → Stepper | `packages/components/src/navigation/stepper.rs` | Button, Badge | yes 已完成（`Steps` 为已弃用别名） |
| Form | `packages/components/src/utils/form.rs` | Input, Select, Checkbox, Radio | yes 已完成 |

### 待开发的复合组件

| 组件 | 优先级 | 功能描述 | 依赖的 Layer 1 |
|------|--------|---------|---------------|
| **Collapse** | 中 | 可折叠面板 | Button, Card |
| **Tabs** | 中 | 标签页 | Button |
| **Upload** | 中 | 文件上传 | Button, Progress |
| **Calendar** | 中 | 日历选择器 | Button, Input |
| **Carousel** | 低 | 轮播图 | Button, Card |
| **Timeline** | 低 | 时间轴 | Card, Badge |

### 组件接口规范

```rust
/// Layer 2 复合组件接口规范
pub trait Layer2Component {
    /// Props 结构体（必须 derive Clone, PartialEq）
    type Props;

    /// Context 类型（可选）
    type Context: Clone + 'static;

    /// 渲染组件
    fn render(props: Self::Props) -> Element;

    /// 提供的 Context
    fn provide_context(&self) -> Option<Self::Context>;

    /// 注册样式
    fn register_styles(registry: &mut StyleRegistry);

    /// 默认 Props
    fn default_props() -> Self::Props;
}
```

### 示例：Form 组件

```rust
/// Form 组件（Layer 2）
/// 依赖：Input, Select, Checkbox, Radio（Layer 1）
#[component]
pub fn Form(
    children: Element,
    #[props(default = false)] disabled: bool,
    #[props(default = FormValidationMode::OnChange)]
    validation_mode: FormValidationMode,
    on_submit: EventHandler<FormSubmitEvent>,
) -> Element {
    let form_context = FormContext {
        disabled,
        validation_mode,
    };

    rsx! {
        form {
            onsubmit: move |e| {
                e.prevent_default();
                on_submit.call(FormSubmitEvent::new());
            },
            ContextProvider { value: form_context,
                {children}
            }
        }
    }
}
```

## Layer 3: 生产级组件

### 计划中的组件

| 组件 | 优先级 | 功能描述 | 依赖的 Layer 2 | 复杂度 |
|------|--------|---------|---------------|--------|
| **视频/音频播放器** | 高 | 支持播放控制、字幕、播放列表 | Card, Button, Form, Menu | 高 |
| **富文本编辑器** | 高 | 支持富文本编辑、Markdown、插件 | Form, Dropdown, Modal, Toolbar | 高 |
| **代码高亮器** | 高 | 语法高亮、行号、主题切换 | Card, Tabs, Form | 中 |
| **时间线** | 中 | 事件时间线、里程碑、时间轴 | Card, Badge, Collapse | 中 |
| **用户引导组件** | 中 | 新手引导、功能介绍、步骤提示 | Modal, Button, Badge | 中 |
| **数据可视化** | 低 | 图表、仪表盘、报表 | Card, Tabs, Form | 高 |
| **代码编辑器** | 低 | 完整代码编辑、智能提示、调试 | Card, Tabs, Form, Menu | 高 |
| **即时通讯** | 低 | 聊天界面、消息列表、表情 | Card, Form, Menu, Badge | 高 |

### 组件接口规范

```rust
/// Layer 3 生产级组件接口规范
pub trait Layer3Component {
    /// Props 结构体（必须 derive Clone, PartialEq）
    type Props;

    /// State 结构体（必须 derive Clone）
    type State: Clone + 'static;

    /// 初始化 State
    fn init_state(props: &Self::Props) -> Self::State;

    /// 渲染组件
    fn render(props: Self::Props, state: &Signal<Self::State>) -> Element;

    /// 生命周期：组件挂载
    fn on_mount(state: &Signal<Self::State>) {
        // 默认空实现
    }

    /// 生命周期：组件卸载
    fn on_unmount(state: &Signal<Self::State>) {
        // 默认空实现
    }

    /// 注册样式
    fn register_styles(registry: &mut StyleRegistry);

    /// 默认 Props
    fn default_props() -> Self::Props;
}
```

### 示例：视频播放器

```rust
/// 视频播放器组件（Layer 3）
/// 依赖：Card, Button, Form, Menu（Layer 2）
#[component]
pub fn VideoPlayer(
    src: String,
    #[props(default = false)] autoplay: bool,
    #[props(default = false)] muted: bool,
    #[props(default = 0)] volume: u8,
    #[props(default = 1.0)] playback_rate: f64,
) -> Element {
    let is_playing = use_signal(|| autoplay);
    let current_time = use_signal(|| 0.0);
    let duration = use_signal(|| 0.0);
    let show_controls = use_signal(|| true);

    // 播放/暂停
    let toggle_play = move |_| {
        is_playing.toggle();
    };

    // 音量控制
    let set_volume = move |new_volume| {
        // 更新音量
    };

    rsx! {
        Card {
            class: "hi-video-player",
            div { class: "hi-video-container",
                video {
                    src: "{src}",
                    autoplay: autoplay,
                    muted: muted,
                    // 事件监听器
                }

                // 控制栏
                if show_controls() {
                    div { class: "hi-video-controls",
                        Button { icon: MdiIcon::Play, on_click: toggle_play }
                        Button { icon: MdiIcon::VolumeHigh }
                        // 进度条
                        // 时间显示
                    }
                }
            }
        }
    }
}
```

### 示例：富文本编辑器

```rust
/// 富文本编辑器组件（Layer 3）
/// 依赖：Form, Dropdown, Modal, Toolbar（Layer 2）
#[component]
pub fn RichTextEditor(
    #[props(default = "")] initial_content: String,
    #[props(default = EditorMode::Wysiwyg)]
    mode: EditorMode,
    on_change: EventHandler<String>,
) -> Element {
    let content = use_signal(|| initial_content);
    let is_bold = use_signal(|| false);
    let is_italic = use_signal(|| false);

    // 格式化文本
    let toggle_bold = move |_| {
        is_bold.toggle();
        // 应用粗体格式
    };

    rsx! {
        Card { class: "hi-rich-text-editor",
            // 工具栏
            div { class: "hi-editor-toolbar",
                Button { icon: MdiIcon::FormatBold, on_click: toggle_bold }
                Button { icon: MdiIcon::FormatItalic }
                Button { icon: MdiIcon::FormatUnderline }
                Dropdown {
                    trigger: rsx! { Button { icon: MdiIcon::FormatHeader1 } },
                    // 标题选项
                }
            }

            // 编辑区域
            div { class: "hi-editor-content",
                contenteditable: "true",
                dangerous_inner_html: "{content}",
                // 输入事件
            }

            // Markdown 模式切换
            if mode == EditorMode::Markdown {
                div { class: "hi-editor-mode-switch",
                    Button { "WYSIWYG" }
                    Button { "Markdown" }
                }
            }
        }
    }
}
```

## 开发优先级

### 阶段 1：完善 Layer 1

**目标**：完成所有基础组件

**优先级排序**：
1. Divider（低）
2. Skeleton（低）

**预计时间**：1 周

### 阶段 2：完善 Layer 2

**目标**：完成所有复合组件

**优先级排序**：
1. Collapse（中）
2. Tabs（中）
3. Upload（中）
4. Calendar（中）
5. Carousel（低）
6. ~~Stepper（低）~~ — 已实现为 `Stepper`；`Steps` 为已弃用别名
7. Timeline（低）

**预计时间**：2-3 周

### 阶段 3：实现 Layer 3

**目标**：实现生产级组件

**优先级排序**：
1. 代码高亮器（高）
2. 用户引导组件（中）
3. 时间线（中）
4. 视频/音频播放器（高）
5. 富文本编辑器（高）

**预计时间**：4-6 周

### 阶段 4：优化与完善

**目标**：性能优化、文档完善、测试覆盖

**任务**：
1. 性能优化（虚拟滚动、懒加载）
2. 文档完善（Storybook、示例代码）
3. 测试覆盖（单元测试、集成测试）
4. 无障碍访问（ARIA 标签、键盘导航）

**预计时间**：2-3 周

## 组件依赖图

```mermaid
graph TB
    subgraph "Layer 3"
        V[视频播放器]
        R[富文本编辑器]
        C[代码高亮器]
        T[时间线]
        G[用户引导]
    end

    subgraph "Layer 2"
        F[Form]
        D[Dropdown]
        M[Modal]
        TB[Toolbar]
        TB2[Tabs]
    end

    subgraph "Layer 1"
        B[Button]
        I[Input]
        C2[Card]
        S[Select]
        CB[Checkbox]
        R2[Radio]
        SW[Switch]
        P[Progress]
    end

    V --> F
    V --> M
    V --> B

    R --> F
    R --> D
    R --> TB
    R --> M

    C --> TB2
    C --> F

    T --> C2
    T --> B

    G --> M
    G --> B

    F --> I
    F --> S
    F --> CB
    F --> R2
    F --> SW

    D --> M
    D --> B

    M --> C2
    M --> B
```

## 技术说明

### 图标系统

Hikari 使用 Material Design Icons (MDI) 而非 Lucide Icons。

**原因**：
- MDI 提供更丰富的图标集（7000+ 图标）
- 与 Material Design 规范一致
- 更适合设计风格

> **已被取代（2026-12，#1840）。** 上面这段保留为「为何当初选 MDI」的记录。该决定已反转：
> Hikari 现在画的是 **lucide** 字形——用户裁定与 Vue 的 lucide twins 逐字形对齐，打包的 `LUC1`
> 归档携带 93 个 lucide 字形，以 `MdiIcon` 的 Display 字符串为键（枚举名是 API 表面，故 `MdiIcon`
> 保留）。
>
> **「MDI 提供更丰富的图标集（7000+ 图标）」这条已不再成立。** MDI 根本不在 crate 里；而且
> 「图标集更丰富」本来就不是关键：crate 只发布封闭的 93 字形选集，不是整个图库，上游图库更大
> 换不来任何东西。「与 Material Design 规范一致」这条同样不再适用——字形逐个取自 Vue 包所钉的
> lucide 版本。下面的「用法」仍是**现役 API**，不是 MDI 声明。

**用法**：
```rust
use _icons::{Icon, MdiIcon};

rsx! {
    Icon {
        icon: MdiIcon::Search,
        size: 24,
    }
}
```

### 路由系统

网站使用 Tairitsu 的 Routable derive 宏。

**App 组件结构**：
```rust
#[component]
pub fn App() -> Element {
    rsx! {
        ThemeProvider { initial_palette: "hikari".to_string(),
            PortalProvider {
                Router::<Route> {}
            }
        }
    }
}
```

**路由示例**：
```rust
#[derive(Clone, Debug, PartialEq, Routable)]
pub enum Route {
    #[route("/")]
    Home {},

    #[route("/components/layer1/basic")]
    Layer1Basic {},

    #[route("/demos/layer1/form")]
    FormDemo {},
}
```

### 构建系统

使用 `just build` 构建整个项目。

**构建命令**：
```bash
# 构建所有包（Release 模式）
just build

# 构建所有包（Debug 模式）
just build-dev

# 运行开发服务器
just dev

# 构建网站
just build-website
```

## 总结

Hikari 的三层次组件体系提供了清晰的开发路径：

1. **Layer 1** - 原子组件，高可复用性
2. **Layer 2** - 复合组件，常见 UI 模式
3. **Layer 3** - 生产级组件，完整业务功能

通过渐进式增强，从简单到复杂，确保每一层都有完整的测试和文档，为生产环境提供可靠的组件体系。
