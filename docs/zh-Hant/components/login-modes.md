---
title: 登入模式
icon: git-fork
component:
  layer: layer3
  group: auth-identity
  order: 604
  vue: HkLoginFlow
  parent: login-flow
---

# 登入模式

Hikari 提供同一套登入流程（`HkLoginFlow`），並在它周圍提供三樣東西，讓每個 Celestia 前端都能從服務端的登入策略文件掛載相同的登入介面：發現介面卡、跳轉螢幕，以及可以成為真實連結的頻道行。

```mermaid
flowchart LR
  D[登录策略文档] --> A[hkLoginPlanFromDiscovery]
  A -->|local / federated| F[HkLoginFlow]
  A -->|relay| S[HkAuthHandoff status=redirecting]
  S --> R[中央登录]
  R -->|回调| C[HkAuthHandoff status=completing]
  C -->|成功| O[HkAuthHandoff status=success]
  C -->|失败| X[HkAuthHandoff status=failed / expired]
```

## 三種模式

| 模式 | 密碼錶單 | 提供方行 | 宿主掛載的內容 |
| --- | --- | --- | --- |
| `local` | 一個憑據頻道 | `oauth` 以外的所有入口型別（目前為 `passkey`、`custom`） | 單頻道的 `HkLoginFlow`，沒有分段組 |
| `federated`，`password: true` | 一個憑據頻道 | 表單下方是全部方法（`oauth`、`passkey`、`custom`） | 單頻道的 `HkLoginFlow` |
| `federated`，`password: false` | 無 | 每個方法各自成為一個 `sso` 頻道 | 每個方法一個頻道的 `HkLoginFlow` |
| `relay` | 無 | 無 | **不掛載 `HkLoginFlow`**——由 `HkAuthHandoff` 跳轉到中央登入 |

## 發現介面卡

`loginDiscovery.ts` 是一組純函式：沒有響應式、不請求介面、不拼接 URL。型別與線上文件逐欄位對應（`version`、`mode`、`password`、`methods[]`、`relay`）。

```tsx
import {
  hkLoginPlanFromDiscovery, hkRelayEntryHref,
  HkAuthHandoff, HkLoginFlow,
} from "@celestia-island/hikari/vue";

const plan = hkLoginPlanFromDiscovery(policy, {
  credentialsKey: "cloud",          // 默认 "cloud"
  credentialsLabel: "Celestia",     // 可选的分段标签
  divider: "其他方式登录",           // 可选；不传则不渲染
});
const channel = ref(plan.defaultChannel ?? "");
```

| 匯出 | 結果 |
| --- | --- |
| `hkLoginPlanFromDiscovery(doc, copy?)` | `{ mode, channels, defaultChannel }`；relay 模式下 `channels` 為 `[]`、`defaultChannel` 為 `null` |
| `hkRelayEntryHref(doc, returnTo?)` | 非 relay 模式返回 `null`；否則返回入口 URL，僅當返回地址是同源路徑時才追加 |
| `hkIsSameOriginPath(raw)` | `/x` 為 `true`；`//host`、`/`、相對或絕對 URL，以及含反斜槓、控制字元或改變顯示的格式字元的路徑為 `false`（與 kirino 對導航目標的規則相同） |

未知方法型別以及 `id` 為空的方法會被忽略——介面卡絕不會因為看不懂文件而拋錯。

## 跳轉螢幕

`HkAuthHandoff` 是"不是表單"的登入螢幕：relay 啟動頁、回呼交換，以及終態。它構建在 `HkAuthScreen` 之上，並沿用認證卡片的語法（logo、標題、描述）。

```tsx
<HkAuthHandoff
  status={state}                 // "redirecting" | "completing" | "success" | "failed" | "expired"
  logoSrc="/logo.svg"
  href={entryHref ?? undefined}  // redirecting：跳转目标
  delayMs={600}
  onRedirect={(href) => allow(href)}  // 返回 false 可取消
  onRetry={() => restart()}
  onBack={() => router.push("/login")}
/>
```

| 屬性 | 預設值 | 效果 |
| --- | --- | --- |
| `status` | 必填 | `redirecting` / `completing`：載入指示器與禮貌的實時區域；`failed` / `expired`：`role="alert"` |
| `title` / `description` | `undefined` | 覆寫 `hikari::authHandoff.*` 中的狀態文案；預設沒有描述 |
| `logoSrc` | `undefined` | 不顯示 logo |
| `href` | `undefined` | 傳入時元件在 `delayMs` 後跳轉；不傳時由宿主在 `redirect` 時跳轉 |
| `delayMs` | `0` | 啟動頁展示多久後再跳轉 |
| `actions` | `failed` / `expired` 為 `["back"]`，其餘為 `[]` | 內建按鈕；`actions` 插槽會替換它們 |

事件：`redirect(href)`、`retry()`、`back()`。插槽：`header`、`footer`（轉發給 `HkAuthScreen`）、`actions`。

## 連結行

`HkAuthChannelListEntry`——以及轉發它的 `HkLoginSsoChannel`——可以帶 `href`。此時該行渲染為真實的 `<a href>`：中鍵、Ctrl 點選可用，爬蟲也能看到目標。`select(key)`（或 `sso-click`）仍會先觸發，且絕不會阻止導航。停用的連結沒有 `href`，與停用按鈕一樣被跳過，並帶有 `aria-disabled="true"`。不傳 `href` 時該行仍是 `<button type="button">`，與之前一致。

## 宿主職責

- 在服務端校驗登入策略文件；hikari 信任傳入的內容。
- relay 模式下不要掛載 `HkLoginFlow`——掛載 `HkAuthHandoff`。
- 只傳同源路徑作為返回地址；可使用 `hkIsSameOriginPath` 或你自己的白名單。
- 行的 `href` 同樣必須是同源路徑（文件在服務端校驗）；hikari 不做檢查。

## 內建中央身份提供方行的預設呈現

中央身份提供方（登入策略文件裡的 `provider: "erp"`）線上上協議裡沒有自己的名字和圖示，於是每個宿主各寫各的——行裡一個裸 `erp`，或者手寫一個「Celestia ID」卻沒有圖示。hikari 把這兩樣預設值一併提供：

- **名字** —— `hkCentralAuthName()`，或你手寫的那句 `t(HK_CENTRAL_AUTH_NAME_KEY, HK_CENTRAL_AUTH_NAME_EN)`（`hikari::loginFlow.providerCelestiaAuth`，11 種語言均已提供）。優先用 `hkCentralAuthName()`：它讀的是 hikari 自己的語言上下文，即使宿主的 i18n 目錄沒有合併 `hikari::` 鍵也照樣是本地語言。請在渲染函式或 `computed` 裡呼叫，不要在模組頂層取值。
- **圖示** —— `hkCentralAuthMarkSrc`，一條 64×64 的內嵌 WebP data URI。按 16×16 渲染；源圖自帶邊距，保證與周圍圖示視覺大小一致。

運營者的自設永遠優先：部署設定裡給出的 provider `label` 或 `icon` 不會被替換。只有當 label 退化為 id 時才用內建名（判斷用 `hkProviderLabelIsId`），只有服務端沒給 icon 時才用內建圖示。沒有設定該 provider 的部署毫無變化——自部署預設仍是本地賬密登入。

另有一條渲染規則來自 hand-off：跳轉（sso）通道本來沒有第二步，所以對它傳 `step="verify"` 會作為兜底渲染賬號主體。宿主若從 OAuth 回呼收到了二次驗證因子表並傳入 `verifyFactors`，該 sso 通道便會像賬密通道一樣渲染驗證步驟——否則「僅 SSO + 啟用 MFA」的部署會走死。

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
