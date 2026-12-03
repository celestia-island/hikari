---
title: AuthSsoButton 单点登录按钮
icon: key-round
component:
  layer: layer1
  group: buttons
  order: 80
  vue: HkAuthSsoButton
---

# AuthSsoButton 单点登录按钮

`HkAuthSsoButton` 是认证屏上单一提供方的登录按钮，整个通道就是一次跳转：一个带提供方标志的大方形色块，提供方的名字清清楚楚地写在下面。色块是点击目标；文字放在色块外面，这样目标保持一个干净的方块，名字在静止时也读得清。

- 向自己的后端提交的登录表单用 [HkAuthSubmitButton](./auth-submit-button.md)。
- 提供多个提供方时，每个提供方并排渲染一个按钮——它们彼此独立，不构成一个组。

## 导入

```tsx
import { HkAuthSsoButton } from "@celestia-island/hikari";
```

这个组件只在 Vue 库里提供，没有 Rust 镜像。

## 品牌标志

`label` 必填：它既是说明文字，也是按钮的无障碍名称。`icon` 是任何可渲染节点——品牌 SVG、`<img>`、图标组件。在 Vue JSX 里 SVG 的属性写成短横线形式（`stroke-width`，而不是 `strokeWidth`）。按钮从不与后端通信，也不拼 OAuth URL：跳转由使用方负责，在 `click` 里处理。

```hikari tsx
import { HkAuthSsoButton } from "@celestia-island/hikari";

const mark = (
  <svg viewBox="0 0 24 24" width="28" height="28" aria-hidden="true">
    <circle cx="12" cy="12" r="10" fill="#4f46e5" />
    <path
      d="M8 12.5l2.5 2.5L16 9.5"
      fill="none"
      stroke="#ffffff"
      stroke-width="2"
      stroke-linecap="round"
      stroke-linejoin="round"
    />
  </svg>
);

export default () => <HkAuthSsoButton label="Continue with Celestia" icon={mark} />;
```

## 回退与状态

没有 `icon` 时色块显示 label 的首字母。`loading` 是外部的进行中状态——跳转已经开始，页面正在等导航落地——`disabled` 是额外的保护；两者任一都会禁用色块。

```hikari tsx
import { HkAuthSsoButton } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "24px", alignItems: "flex-start" };

export default () => (
  <div style={row}>
    <HkAuthSsoButton label="Workspace" />
    <HkAuthSsoButton label="Passkey" loading />
    <HkAuthSsoButton label="Recovery code" disabled />
  </div>
);
```

## 交互

按下或 Enter / 空格时触发 `click`。这个示例把色块切到进行中状态；真实的宿主在同一个处理器里启动跳转。

```hikari tsx
import { ref } from "vue";
import { HkAuthSsoButton } from "@celestia-island/hikari";

const mark = (
  <svg viewBox="0 0 24 24" width="28" height="28" aria-hidden="true">
    <circle cx="12" cy="12" r="10" fill="#4f46e5" />
    <path
      d="M8 12.5l2.5 2.5L16 9.5"
      fill="none"
      stroke="#ffffff"
      stroke-width="2"
      stroke-linecap="round"
      stroke-linejoin="round"
    />
  </svg>
);

export default () => {
  const leaving = ref(false);
  return (
    <HkAuthSsoButton
      label="Continue with Celestia"
      icon={mark}
      loading={leaving.value}
      onClick={() => {
        leaving.value = true;
      }}
    />
  );
};
```

<!-- api:start -->
## API

### Vue

**属性**

| 名称 | 类型 | 默认值 | 必填 |
| --- | --- | --- | --- |
| `label` | `String` | — | ✓ |
| `icon` | `null` | `undefined` | — |
| `disabled` | `Boolean` | `false` | — |
| `loading` | `Boolean` | `false` | — |

**事件**

| 事件 | 载荷 |
| --- | --- |
| `click` | — |

<!-- api:end -->

## 无障碍

- 色块是一个 `<button type="button">`，无障碍名称就是 `label`；图标是装饰，应当带 `aria-hidden`。
- 色块下方的文字是一个独立的文本节点，不属于按钮，所以名称不会被播报两次。
- `loading` 或 `disabled` 期间会设置原生的 `disabled` 属性。

## 相关组件

- [HkAuthSubmitButton](./auth-submit-button.md)——凭据表单的提交控件。
