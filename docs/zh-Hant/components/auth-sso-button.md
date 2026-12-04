---
title: AuthSsoButton 單點登入按鈕
icon: key-round
component:
  layer: layer1
  group: buttons
  order: 80
  vue: HkAuthSsoButton
---

# AuthSsoButton 單點登入按鈕

`HkAuthSsoButton` 是認證畫面的單一提供者登入按鈕，其整個渠道就是一次轉向：一塊帶提供者標記的大方磚，提供者的名稱就平鋪在它下面。方磚是點擊目標；標籤住在外面，好讓目標維持乾淨的方形，名稱在靜止時也保持可讀。

- 送出到自己後端的登入表單用 [HkAuthSubmitButton](./auth-submit-button.md)。
- 提供多個提供者時，為每個提供者並排渲染一個按鈕——它們彼此獨立，不是一個群組。

## 匯入

```tsx
import { HkAuthSsoButton } from "@celestia-island/hikari";
```

這個元件只在 Vue 函式庫中提供，沒有 Rust 鏡像。

## 品牌標記

`label` 是必填的：它既是說明文字，也是按鈕的無障礙名稱。`icon` 是任何可渲染節點——品牌 SVG、`<img>`、圖示元件。在 Vue JSX 裡，SVG 的屬性寫成 kebab 大小寫（`stroke-width`，而不是 `strokeWidth`）。按鈕從不與後端對話，也從不組 OAuth URL：轉向由消費者負責，並處理 `click`。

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

## 回落與狀態

沒有 `icon` 時，方磚顯示標籤的首字。`loading` 是外部的進行中狀態——轉向已啟動、頁面正在等導覽落地——而 `disabled` 是額外的防護；任一個都會停用方磚。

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

## 互動

`click` 在按壓或 Enter / Space 時觸發。範例把方磚切到它的進行中狀態；真實的宿主在同一個處理器裡啟動轉向。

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

**屬性**

| 名稱 | 類型 | 預設值 | 必填 |
| --- | --- | --- | --- |
| `label` | `String` | — | ✓ |
| `icon` | `null` | `undefined` | — |
| `disabled` | `Boolean` | `false` | — |
| `loading` | `Boolean` | `false` | — |

**事件**

| 事件 | 負載 |
| --- | --- |
| `click` | — |

<!-- api:end -->

## 無障礙

- 方磚是 `<button type="button">`，無障礙名稱是 `label`；圖示是裝飾，應該帶 `aria-hidden`。
- 方磚下方的說明文字是獨立的文字節點，不是按鈕的一部分，所以名稱不會被播報兩次。
- `loading` 或 `disabled` 期間會設定原生 `disabled` 屬性。

## 相關元件

- [HkAuthSubmitButton](./auth-submit-button.md) —— 憑證表單的送出控制項。
