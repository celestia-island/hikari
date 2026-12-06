---
title: 登入渠道列表
icon: rows-2
component:
  layer: layer3
  group: auth-identity
  order: 603
  vue: HkAuthChannelList
  parent: login-flow
---

# AuthChannelList 登入渠道列表

- 只要有目的地是被指名、而不是被猜的，就用它：這一列說出渠道的名稱，而它所取代的小方形圖示磚把那個名稱藏在懸停提示後面。
- 控制契約與認證套件的其餘部分相同——這份清單從不與後端對話。宿主注入 `methods` 並處理 `select(key)`，或給某一列 `href` 讓它自己導覽。
- 它的父元件其他內容體是給憑證的 [SignInCard](./sign-in-card.md)，與給升級驗證的 [MfaVerifyCard](./mfa-verify-card.md)。

## 匯入

```tsx
import { HkAuthChannelList, type HkAuthChannelListEntry } from "@celestia-island/hikari";
```

`HkAuthChannelList` 僅限 Vue：`packages/components/src` 沒有 `AuthChannelList` 鏡像，也沒有 `pub fn AuthChannelList`，所以本頁的 Rust 一側在這個波次裡沒有對應物。一個條目是 `{ key, label, icon?, disabled?, href? }`。

## 列、名稱與標記

每個條目變成一個列。標記是選填的預先建好 vnode——品牌 SVG、`<img>`、宿主渲染的任何東西——而且是 `aria-hidden`，所以缺少圖示時插槽是空的，標籤仍撐住這一列。標籤既是可見名稱，也是這一列的無障礙名稱。

沒有 `href` 的列是 `<button type="button">`：按下它會發出 `select(key)`，由宿主自己導覽。有 `href` 的列是真正的 `<a>` 元素，所以中鍵點擊、ctrl 點擊與爬蟲都能正常運作；`select(key)` 先觸發——同步地、在瀏覽器跟隨連結之前——而預設導覽**不會**被阻止。

```hikari tsx
import { HkAuthChannelList } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", width: "360px" };
const methods = [
  { key: "cloud", label: "Celestia Cloud", href: "https://example.com/oauth/cloud" },
  { key: "github", label: "GitHub", href: "https://example.com/oauth/github" },
  { key: "feishu", label: "Feishu", disabled: true },
];

export default () => (
  <div style={column}>
    <HkAuthChannelList methods={methods} />
  </div>
);
```

這份清單刻意是素樸的外觀：每個渠道一列帶框線的列，由 token 驅動並支援深色模式，沒有方形框，也沒有懸停顯現。它取代了小圖示磚，成為登入流程目的地按鈕的形態，因為磚把渠道名稱藏在提示後面，而列會把它說出來。

## 停用的目的地

條目上的 `disabled` 會讓這一列失去作用，卻不讓它消失——部署可能想在飛書（Feishu）還在接線時就先展示它存在。停用的按鈕列帶原生 `disabled` 屬性；停用的*連結*列不能帶（錨點沒有原生停用狀態），所以它完全失去 `href`，並保留 `aria-disabled="true"`，好讓狀態仍被播報。兩種情形下，按壓處理器都是無作用的。

```hikari tsx
import { HkAuthChannelList } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { width: "360px" };
const methods = [
  { key: "passkey", label: "Passkey", disabled: true },
  { key: "totp", label: "Authenticator app", disabled: true },
  { key: "recovery", label: "Recovery code" },
];

export default () => (
  <div style={column}>
    <HkAuthChannelList methods={methods} />
  </div>
);
```

## 一列或多列

這份清單在兩種形狀裡都是同一個元件，所以 [LoginFlow](./login-flow.md) 不需要第二個。單一提供者的 `sso` 渠道只傳一個條目——這一列說出目的地，`sso-click` 讓宿主去組它的 OAuth URL。多提供者的渠道把每個提供者對映到一個條目，`provider-select` 帶 `(channel, provider)`。

```hikari tsx
import { HkAuthChannelList } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", width: "360px" };

export default () => (
  <div style={column}>
    <HkAuthChannelList methods={[{ key: "org", label: "Continue to your organization" }]} />
    <HkAuthChannelList
      methods={[
        { key: "github", label: "GitHub" },
        { key: "qq", label: "QQ" },
      ]}
    />
  </div>
);
```

**僅限 Vue。** 這個元件沒有 Rust 對應件，所以本頁每個範例都只有 TSX；需要同樣清單的 Rust 宿主自行建出各列，並回頭參照 [SignInCard](./sign-in-card.md) 與 [MfaVerifyCard](./mfa-verify-card.md)，那是確實存在的兩個認證鏡像。

<!-- api:start -->
## API

### Vue

**屬性**

| 名稱 | 類型 | 預設值 | 必填 |
| --- | --- | --- | --- |
| `methods` | `Array as () => HkAuthChannelListEntry[]` | — | ✓ |

**事件**

| 事件 | 負載 |
| --- | --- |
| `select` | `string` |

<!-- api:end -->

## 無障礙

- 每一列的無障礙名稱是它的 `label`，設為控制項本身的 `aria-label`，所以可見文字與唸出的名稱不會漂移。
- 提供者標記包在 `aria-hidden` 的 span 裡：品牌圖記對名稱沒有任何貢獻，所以沒有標記的列與有標記的列讀起來完全一樣。
- 一列就是原生控制項——`<button type="button">` 或 `<a href>`——所以它在 Tab 順序中，對 Enter 與 Space（按鈕）或 Enter（連結）有反應，也能透過瀏覽器自己的連結手勢在新分頁開啟。
- 停用的列要嘛是原生 `disabled`（按鈕），要嘛是無 `href` 並帶 `aria-disabled="true"`（連結）；兩種形狀裡按壓都是無作用的，但這一列仍可讀，所以狀態是被播報的，而不是意味著這一列消失了。
- 這份清單是一欄素樸的控制項，不是 `role="list"`：沒有清單語意可播報，在這裡這是對的——這些列是彼此替代的選項，不是一個序列，而螢幕閱讀器使用者在它們之間用 Tab 移動時，聽到的是一個接一個的目的地。

## 相關元件

- [LoginFlow](./login-flow.md) —— 為每個 `sso` 渠道渲染這份清單的面板，單一提供者與多提供者皆然。
