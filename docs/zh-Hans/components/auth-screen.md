---
title: 认证屏幕
icon: monitor
component:
  layer: layer3
  group: auth-identity
  order: 20
  vue: HkAuthScreen
---

# AuthScreen

`HkAuthScreen` 是 Celestia 每个认证页——登录、注册、OAuth 授权——的页面级外壳。它是三个依次堆叠的 flex 行：一条页头条、一个承载认证卡片的舞台、一条承载合规信息的页脚。舞台是唯一可伸缩的行，所以垂直居中来自结构本身：无论页头与页脚长到多大，卡片都落在剩余空间的中央。

- 当界面是整张页面而非某个面板时用它：它声明 `min-height: 100dvh`，并掌管表单卡片不该掌管的那套页头 / 页脚几何。
- 居中契约正是这层外壳存在的理由。宿主们以前各自漂移过（一个应用用 `2rem auto 0` 的外边距把卡片钉在顶部，另一个从自己的外观里推导出 `calc(100dvh - footer - strip)` 公式）；现在全家族统一的几何放在这里。
- 舞台从不限制子元素的宽度——卡片自带上限（`--hk-auth-card-max-width`，见 [AuthCard](./auth-card.md)）。若某层外壳的舞台收窄它的子元素，就等于分叉了那份契约。
- 本组件**仅 Vue**。Rust crate 没有 `AuthScreen` 镜像，所以用 Rust 渲染的登录页得自己搭这三行。

## 导入

`HkAuthScreen` 有两个 prop 和三个插槽，每一个都是可选的——一个空的 `<HkAuthScreen />` 就是一块合法的居中舞台，既没有页头也没有页脚。

```tsx
import { HkAuthScreen, type HkAuthScreenComplianceEntry } from "@celestia-island/hikari";
```

## 三行，以及每一行何时渲染

三行各自独立决定：

- `div.hk-auth-screen-header` **只在**给了 `header` 插槽时才渲染。它是一条普通的全宽条：品牌行、语言选择器，宿主想放什么就放什么。
- `main.hk-auth-screen-stage` 总是渲染。它是可伸缩的中间行（`flex: 1 1 auto`），带 `align-items: center` 与 `justify-content: center`，外加 `var(--space-24, 1.5rem)` 的内边距，并且承载默认插槽。
- `div.hk-auth-screen-footer` 在给了 `footer` 插槽**或** `compliance` 有条目时（两者任一）渲染。页脚插槽的内容在前，合规区块在后。

```hikari tsx
import { HkAuthCard, HkAuthScreen } from "@celestia-island/hikari";

export default () => (
  <div style={{ height: "420px", overflow: "hidden", border: "1px solid var(--border-faint, #e5e5e5)", borderRadius: "8px" }}>
    <HkAuthScreen
      v-slots={{
        header: () => <div style={{ padding: "12px 16px", fontWeight: "700" }}>Celestia</div>,
        default: () => (
          <HkAuthCard title="Sign in" subtitle="Continue to your workspace">
            <p>The stage centres whatever the card is.</p>
          </HkAuthCard>
        ),
      }}
    />
  </div>
);
```

最后这个条件才是真正值得知道的：光有合规信息就足以产生页脚，光有页脚插槽也一样。两者都没有时，根本不存在页脚元素——不是视口底部一条留白的内边距带。

## 合规页脚

`compliance` 是一组 `{ title, url? }` 条目——ICP 备案号、公安备案、系统名称。每个条目渲染成一行 `0.75rem` 的弱化文字，居中，独占一列，所以一个备案号绝不会在序列中间折行。

带 `url` 的条目渲染成 `<a>`，在新标签页打开，并带 `rel="noopener noreferrer"`；不带 `url` 的渲染成 `<span>`。整个列表是一个 `nav.hk-auth-screen-compliance`，它的无障碍名称来自 `complianceAriaLabel`——该 prop 未设置时这个地标保持未命名，这是刻意为之（一组备案链接本身就说明了用途），而这也正是自带本地化措辞的屏幕阅读器宿主应当传它的原因。

部署方从各自的配置里取这些值；hikari 只渲染交给它的东西，不做任何校验。

```hikari tsx
import { HkAuthScreen, type HkAuthScreenComplianceEntry } from "@celestia-island/hikari";

const filings: HkAuthScreenComplianceEntry[] = [
  { title: "Example ICP filing 12345-1", url: "https://example.com/registry" },
  { title: "Example public-security filing 67890" },
];

export default () => (
  <div style={{ height: "300px", overflow: "hidden", border: "1px solid var(--border-faint, #e5e5e5)", borderRadius: "8px" }}>
    <HkAuthScreen complianceAriaLabel="Filings" compliance={filings}>
      <p>Stage content sits between the two strips.</p>
    </HkAuthScreen>
  </div>
);
```

## 组合一个登录页

一个完整的认证页 = 这层外壳 + 舞台里的 [AuthCard](./auth-card.md) + 宿主想让两条条带携带的任何外观。页脚插槽是放「还没有账号？」链接或语言选择器的地方，位置在备案信息之上。

flex 模型带来两个后果：

- 舞台的高度是「剩下的部分」，所以卡片很高时页面会滚动，而不是把卡片压扁——外壳没有自己的滚动容器；
- 用 `100dvh`（而非 `100vh`）可以避免移动端浏览器外观裁掉页脚，于是地址栏收起时外壳会跟随视觉视口。

```hikari tsx
import { HkAuthCard, HkAuthScreen, HkButton, HkInput } from "@celestia-island/hikari";

export default () => (
  <div style={{ height: "420px", overflow: "hidden", border: "1px solid var(--border-faint, #e5e5e5)", borderRadius: "8px" }}>
    <HkAuthScreen
      v-slots={{
        header: () => <div style={{ padding: "12px 16px", fontWeight: "700" }}>Celestia</div>,
        default: () => (
          <HkAuthCard
            title="Sign in"
            subtitle="Continue to your workspace"
            v-slots={{ footer: () => <a href="#register">Need an account?</a> }}
          >
            <div style={{ display: "grid", gap: "12px" }}>
              <HkInput label="Email" type="email" placeholder="you@example.com" />
              <HkButton variant="primary" block>Continue</HkButton>
            </div>
          </HkAuthCard>
        ),
        footer: () => <span style={{ opacity: "0.7" }}>Example deployment</span>,
      }}
    />
  </div>
);
```

<!-- api:start -->
## API

### Vue

**属性**

| 名称 | 类型 | 默认值 | 必填 |
| --- | --- | --- | --- |
| `compliance` | `Array as PropType<HkAuthScreenComplianceEntry[]>` | `() => []` | — |
| `complianceAriaLabel` | `String` | `undefined` | — |

<!-- api:end -->

## 无障碍

- 舞台是真正的 `<main>` 元素，所以以外壳为根的页面白得一个 `main` 地标。一页挂两套外壳就会产生两个 `main` 地标，任何页面都不该如此——一个文档一套外壳。
- 页头条是 `<header>`，页脚是 `<footer>`：在文档顶层，它们映射到 `banner` 与 `contentinfo` 地标。把外壳嵌进 article 或 section 里会让它们的作用域受限，所以请把外壳放在任何其他地标区域之外。
- 合规区块是一个 `nav`，不传 `complianceAriaLabel` 时它没有名称。页面里有多个 `nav` 地标时（备案信息加一个页头菜单），应当给这一个命名，好让地标跳转能区分它们。
- 备案链接是普通的锚点，会在新标签页打开。链接文字里没有任何东西播报「新标签页」——`rel="noopener noreferrer"` 是安全契约，不是提示。如果这件事重要，就写进 `title`（"opens the registry in a new tab"）。
- 整条页脚用 `color-mix(in srgb, rgb(var(--color-text)) 55%, transparent)` 绘制——是弱化的墨色，而不是一个专用的弱墨色 token。在背景本身就是一层淡色调的页面上，这会是屏幕上最安静的文字——如果备案信息是访客必须读的内容，请检查对比度。
- 外壳不添加任何焦点管理，也不做键盘处理：焦点顺序就是这三行的阅读顺序，而它同时也是视觉顺序。

## 相关组件

- [AuthCard](./auth-card.md)——应当放在舞台里的那张卡片。
- [AuthHandoff](./auth-handoff.md)——无表单的登录屏，它已经组合了这层外壳。
- [CornerText](./corner-text.md)——同样的「安静外观」文字通道，用于应用内页面的页头或页脚角落。
