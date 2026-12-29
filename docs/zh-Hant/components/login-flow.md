---
title: 登入流程
icon: log-in
component:
  layer: layer3
  group: auth-identity
  order: 600
  vue: HkLoginFlow
---

# LoginFlow 登入流程

- 憑證內容體是 [HkSignInCard](./sign-in-card.md)，以 `bare` 模式掛載，好讓只有內容體改變時框架、頁首與標籤頁永不溶解；
- 升級驗證內容體是 [HkMfaVerifyCard](./mfa-verify-card.md)，也是 `bare` 模式，承載已宣告的因素階梯；
- 單一提供者與多提供者的 `sso` 渠道都渲染 [HkAuthChannelList](./auth-channel-list.md)——每個目的地一列滿寬的列，永不把列疊在表單底下。

- 當部署讓使用者經由多個入口登入（雲端帳號、組織漏斗、OAuth 提供者）並想要家族統一的卡片而不是逐應用登入畫面時，用它。
- 元件擁有**所有視覺、不擁有後端**：沒有端點、沒有 URL 組建、沒有因素政策。宿主保留自己的認證客戶端，並經由 props 與事件驅動面板。
- 若卡片獨立存在——設定對話框再次要求密碼、邀請接受表單——單獨掛載 [HkSignInCard](./sign-in-card.md)；流程額外的機制只在有渠道或第二因素要排序時才划算。

## 匯入

```tsx
import {
  HkLoginFlow,
  type HkLoginChannel,
  type HkLoginCredentialsChannel,
  type HkLoginSsoChannel,
  type HkLoginSsoProvider,
} from "@celestia-island/hikari";
```

`HkLoginFlow` 僅限 Vue：`packages/components/src` 沒有 `LoginFlow` 鏡像，所以 Rust 一側在這個波次沒有對應物（見頁尾備註）。`HkLoginChannel` 是以 `mode` 辨別的聯合：`"credentials"` 取卡片形狀的欄位，`"sso"` 取列形狀的欄位外加選填的 `providers` 清單。

## 渠道與分段群組

只有一個條目的渠道清單渲染沒有分段群組的單純卡片——孤單一段讀起來像壞掉的切換。兩個以上的條目在內容體上方渲染藥丸群組，而群組是**唯一**的切換器：每個非主要入口都是自己的渠道，永不是表單底下的列。選取由 `modelValue` 控制；按壓以被按的 key 發出 `update:modelValue`，而流程自己從不改變它。配不到任何渠道的 key 回落到第一個，而不是什麼都不渲染。

分段標籤永遠來自面板自己的詞彙，永不來自伺服器提供的顯示名稱：明確的 `label`，否則為慣例 `cloud` / `org` key 的 `hikari::loginFlow.channelCloud` / `channelOrg` 語言字串，否則原始 key。

```hikari tsx
import { HkLoginFlow, type HkLoginChannel } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "420px" };
const channels: HkLoginChannel[] = [
  {
    key: "cloud",
    mode: "credentials",
    title: "Sign in",
    subtitle: "Continue with your Celestia account",
    usernamePlaceholder: "name@example.com",
    usernameType: "email",
    usernameAutocomplete: "email",
    initialUsername: "ada",
    passwordField: false,
    submitLabel: "Continue",
  },
  {
    key: "org",
    mode: "sso",
    title: "Organization login",
    icon: null,
    buttonLabel: "Continue to your organization",
    href: "https://example.com/oauth/org",
  },
];

export default () => (
  <div style={frame}>
    <HkLoginFlow channels={channels} modelValue="cloud" />
  </div>
);
```

`credentials` 渠道逐欄對映到 [HkSignInCard](./sign-in-card.md)：`usernameType`、`usernamePlaceholder`、`usernameAutocomplete`、`submitLabel`、`passwordField` 與 `disabled` 被轉發，而 `account-submit` 帶 `(channel, username, password)`。`passwordField` 預設 **false**——帳號優先是不家族的姿態，所以開場卡片收集帳號名稱，而密碼在升級驗證時作為已宣告因素中的一項被證明。

`sso` 渠道經由 [HkAuthChannelList](./auth-channel-list.md) 渲染一列並發出 `sso-click(channel)`；有 `providers` 時，它改為每個提供者一列並發出 `provider-select(channel, provider)`。帶 `href` 的列是真連結：事件先觸發，導覽不被阻止。

## 步驟與升級驗證內容體

`step` 是宿主的階梯狀態：`"account"` 顯示渠道內容體，`"verify"` 把卡片自己的內容換成 [HkMfaVerifyCard](./mfa-verify-card.md)。這個替換以步驟為 key，所以整個面板——頁首文案與內容體——在一個永不重新掛載的框架內交叉淡入，而頁首文案切換成升級驗證的詞彙（`hkMfaVerifyTitle` / `hkMfaVerifySubtitle`）。當帳號步驟的 `title` / `subtitle` 會讀起來像卡住的登入頁時，`verifyTitle` / `verifySubtitle` 重新品牌那個頁首。

`credentials` 渠道永遠有第二步。`sso` 渠道依構造沒有——`step="verify"` 渲染帳號內容體作為失效保護，**除非**宿主傳了因素表，那是只有 SSO 的部署處理 `mfa_pending` 交接的方式。階梯回答之前，傳空的 `verifyFactors`；一旦回答，同一張卡片在任何渠道上都渲染真正的升級驗證。

`verifyFactors` 是已宣告的階梯，`verifyProven` 為雙證明帳號釘住已證明的因素，`verifyLoading` / `verifyResending` 是進行中旗標，而 `passkeyRetryHint` / `verifyShowFactorPicker` 原樣轉發。事件往上一層回來：`verify(kind, proof)`、`verify-resend`、`verify-back`。`logoSrc` 餵給頁首的標誌盒。

```hikari tsx
import { HkLoginFlow, type HkLoginChannel } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "420px" };
const channels: HkLoginChannel[] = [
  {
    key: "cloud",
    mode: "credentials",
    title: "Sign in",
    subtitle: "Continue with your Celestia account",
    usernameType: "email",
    initialUsername: "ada",
    passwordField: false,
  },
];

export default () => (
  <div style={frame}>
    <HkLoginFlow
      channels={channels}
      modelValue="cloud"
      step="verify"
      verifyFactors={["totp", "password"]}
      verifyAccountName="ada"
    />
  </div>
);
```

上面兩個範例是流程的兩代。第二個是使用者的帳號名稱被接受之後所看到的：同樣的框架、同樣的卡片，不同的頁首（「Verify account」），以及憑證表單原本所在的因素選擇器。

## 進行中的送出

`loading` 是憑證送出的進行中狀態，它往下傳進 [HkSignInCard](./sign-in-card.md)，後者停用兩個欄位並驅動送出按鈕的忙碌外觀——流程自己不多畫轉圈。`initialUsername` 是憑證內容體的種子，而它活過帳號 → 驗證 → 返回的往返：使用者走回來時內容體會重新掛載，所以打過的名稱經由 prop 旅行，而不是隨內容體死去。逐渠道的 `initialUsername` 覆寫流程層級的種子，那讓組織漏斗可以從空開始，而雲端渠道保留記住的名稱。

為了焦點與版面，流程在任一次替換之前也會讓離開的那一代失焦：渠道切換只讓被替換的內容體失焦（被啟用的標籤頁保留焦點），而步驟切換讓整個面板失焦，因為進來的升級驗證內容體自己以 `autofocus` 佔下插入點。

```hikari tsx
import { HkLoginFlow, type HkLoginChannel } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "420px" };
const channels: HkLoginChannel[] = [
  { key: "cloud", mode: "credentials", usernameType: "email", initialUsername: "ada", passwordField: false },
  { key: "sso", mode: "sso", icon: null, buttonLabel: "Continue with the central login" },
];

export default () => (
  <div style={frame}>
    <HkLoginFlow channels={channels} modelValue="cloud" loading />
  </div>
);
```

## 一次完整登入

互動範例把整個契約放在一處：宿主保留渠道、步驟與進行中旗標；面板回報意圖。`account-submit` 是宿主呼叫自己的認證端點的地方；`verify` 是它證明因素並決定是否前進的地方。流程裡沒有任何東西知道後端是什麼。

```hikari tsx
import { HkLoginFlow, type HkLoginChannel, type HkMfaFactor } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";
import { ref } from "vue";

const frame: CSSProperties = { width: "420px" };
const channels: HkLoginChannel[] = [
  { key: "cloud", mode: "credentials", title: "Sign in", initialUsername: "ada", passwordField: false },
  { key: "org", mode: "sso", title: "Organization login", icon: null, buttonLabel: "Continue to your organization" },
];

const channel = ref("cloud");
const step = ref<"account" | "verify">("account");
const pending = ref(false);
const account = ref("");
const factors = ref<string[]>([]);

function begin(_channel: string, username: string, _password: string): void {
  account.value = username;
  factors.value = ["totp"];
  step.value = "verify";
}

function verify(_kind: HkMfaFactor, _proof: string): void {
  pending.value = true;
  step.value = "account";
  pending.value = false;
}

export default () => (
  <div style={frame}>
    <HkLoginFlow
      channels={channels}
      modelValue={channel.value}
      onUpdate:modelValue={(key: string) => { channel.value = key; }}
      step={step.value}
      loading={pending.value}
      initialUsername={account.value}
      verifyFactors={factors.value}
      verifyAccountName={account.value}
      onAccount-submit={begin}
      onVerify={verify}
      onVerify-back={() => { step.value = "account"; }}
    />
  </div>
);
```

`logo` 是插槽（頁首的標記），`top` 與 `below` 渲染在卡片自己的框架之外——上面一則通知、下面一行法律聲明——而 `usernameIcon` / `footer` 只在宿主傳它們時才轉發給憑證內容體，因為無條件轉發會遮蔽內容體自己的回落。

外層已經擁有框線的宿主——例如把本流程放進對話框主體的宿主——傳 `framed={false}`：卡片保留自己的寬度上限、置中與內間距，只去掉自身的背景、框線、圓角、陰影與進場動畫。

**僅限 Vue。** `HkLoginFlow` 沒有 Rust 對應件：`packages/components/src` 沒有 `login_flow.rs`、也沒有 `pub fn LoginFlow`，所以 Rust 宿主用 [SignInCard](./sign-in-card.md) 與 [MfaVerifyCard](./mfa-verify-card.md)——確實存在的兩個鏡像——自己組成同樣的畫面。因此本頁每一對 Rust 範例都是因事實而缺席，不是因省略，而上面的行為只描述 Vue 實作。

<!-- api:start -->
## API

### Vue

**屬性**

| 名稱 | 類型 | 預設值 | 必填 |
| --- | --- | --- | --- |
| `channels` | `asPropType<HkLoginChannel[]>(Array)` | — | ✓ |
| `modelValue` | `String` | — | ✓ |
| `step` | <code>String as PropType&lt;"account" &#124; "verify"&gt;</code> | `"account"` | — |
| `loading` | `Boolean` | `false` | — |
| `logoSrc` | `String` | `undefined` | — |
| `title` | `String` | `undefined` | — |
| `subtitle` | `String` | `undefined` | — |
| `verifyTitle` | `String` | `undefined` | — |
| `verifySubtitle` | `String` | `undefined` | — |
| `initialUsername` | `String` | `""` | — |
| `verifyFactors` | `Array as PropType<readonly string[]>` | `() => []` | — |
| `verifyProven` | `String` | `undefined` | — |
| `verifyAccountName` | `String` | `""` | — |
| `verifyLoading` | `Boolean` | `false` | — |
| `verifyResending` | `Boolean` | `false` | — |
| `passkeyRetryHint` | `String` | `undefined` | — |
| `verifyShowFactorPicker` | `Boolean` | `true` | — |
| `framed` | `Boolean` | `true` | — |

**事件**

| 事件 | 負載 |
| --- | --- |
| `update:modelValue` | `string` |
| `account-submit` | `string, string, string` |
| `sso-click` | `string` |
| `provider-select` | `string, string` |
| `verify` | `HkMfaFactor, string` |
| `verify-resend` | — |
| `verify-back` | — |

<!-- api:end -->

## 無障礙

- 分段群組是 HkTabs 的藥丸條：帶方向鍵導覽的 `tablist`，而跨渠道切換時被啟用的標籤頁保留焦點，因為切換只讓內容體失焦。
- 卡片是一個 `<div>` 框架，沒有自己的 `role`。螢幕閱讀器遇到頁首（`h1.s-auth-title`），然後是表單或階梯——沒有地標把面板分組，所以需要地標的宿主把流程包進自己的具名區域。
- 步驟切換會讓面板內持有焦點的任何東西失焦，然後進來的升級驗證內容體佔下插入點。純通行金鑰帳號沒有文字欄位，所以流程聚焦通行金鑰動作，而不是把焦點留在 `<body>`。
- 頁首文案是推導的，永不跨步驟繼承：凍結在升級驗證內容體上方的登入標題，正是驗證步驟詞彙要防的事。為面板設定品牌的宿主也該傳 `verifyTitle` / `verifySubtitle`，好讓兩代讀起來像同一個產品。
- 渠道列在渠道帶 `href` 時是真正的 `<a>` 元素，所以中鍵點擊、ctrl 點擊與爬蟲都能運作；停用的列失去 `href` 並保留 `aria-disabled="true"`，因為錨點無法原生停用。

## 相關元件

- [SignInCard](./sign-in-card.md) —— 每個 `credentials` 渠道背後的憑證內容體，也是這個面板以 `bare` 模式掛載的卡片。
