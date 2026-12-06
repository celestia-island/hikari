---
title: 認證交接
icon: log-out
component:
  layer: layer3
  group: auth-identity
  order: 30
  vue: HkAuthHandoff
---

# AuthHandoff 認證交接

`HkAuthHandoff` 是那個**不是**表單的登入畫面：瀏覽器離開去中央登入前的轉接啟動屏、回呼交換時的「完成中」狀態，以及四個終端狀態——成功、失敗、已過期、無權進入。它是認證卡片的文法（標誌、標題、說明），掛在 [AuthScreen](./auth-screen.md) 上，完全由一個 `status` prop 驅動。

- 只要某個登入步驟沒有欄位，就用它：單一登入轉向、OAuth 回呼處理、使用者在 token 交換早已完成後落地的那一頁。
- 它是**受控**元件：不組 URL、不讀 token。宿主傳 `href`（或在 `redirect` 事件時自己導覽），並決定 `retry` 與 `back` 意味著什麼。
- 有欄位的表面是 [AuthCard](./auth-card.md)；這個元件只畫狀態。

這個元件**僅限 Vue**——Rust crate 沒有 `AuthHandoff` 鏡像。

## 匯入

```tsx
import {
  HkAuthHandoff,
  type HkAuthHandoffAction,
  type HkAuthHandoffStatus,
} from "@celestia-island/hikari";
```

`status` 是唯一的必填 prop；其餘都有預設值，而正是這些預設值讓元件自足：`title` 回落到 `hikari::authHandoff.*` bundle 的狀態文案，`delayMs` 為 `0`，而 `actions` 在 `failed` / `expired` / `forbidden` 時回落到 `["back"]`，其他三種狀態則回落到沒有按鈕。

## 六種狀態

`status` 是 `"redirecting" | "completing" | "success" | "failed" | "expired" | "forbidden"`，它決定三件彼此獨立的事：

- **文案** —— 預設標題來自 bundle（「Redirecting to sign-in…」、「Completing sign-in…」、「Signed in」、「Sign-in could not be completed」、「Your session expired. Sign in to continue.」、「You do not have access to this page」）。傳 `title` 會整個取代它；傳 `description` 會在它底下加一行。
- **即時區域** —— `redirecting` 與 `completing` 是過渡態：根是 `role="status"` 配 `aria-live="polite"`，帶 `is-transient` 類別，內容體裡畫一個置中的轉圈。`success`、`failed`、`expired` 與 `forbidden` 是終端態：沒有轉圈，而三個拒絕狀態把根切換成 `role="alert"`。
- **內容體** —— 過渡態是轉圈；`success` 是成功徽章（以同一段 bundle 文案標示），且只在同時傳了 `title` 時才有；其餘則是動作列。

根同時帶 `hk-auth-handoff--<status>`，所以宿主樣式表可以針對單一狀態。被拒絕的 description（失敗、已過期、無權進入）不會渲染成副標題：它渲染成關掉即時區域的錯誤 [Alert](./alert.md)，因為根已經擁有這次播報。

### `forbidden`——已登入，但無權進入這一頁

`forbidden` 是給**已經登入**、卻仍然不能開啟這個表面的呼叫者的狀態：僅限管理員的頁面、別人的租戶、方案沒有涵蓋的功能。它刻意與 `failed` 共用同一個外殼與同一套卡片文法（一個元件，不另造第二個拒絕存取的表面），並遵循家族既有的錯誤文法：標題、一行可讀的說明、一個復原動作。它的預設動作集是 `["back"]`——重試無法授予權限，所以對「再試一次真的能過」的拒絕，重試要由宿主顯式選擇（`actions={["retry", "back"]}`）。

```hikari tsx
import { HkAuthHandoff } from "@celestia-island/hikari";

export default () => (
  <HkAuthHandoff
    status="forbidden"
    title="Administrators only"
    description="This page needs the admin role. Ask a workspace owner to grant it."
    onBack={() => { window.location.assign("/"); }}
  />
);
```

以供應商錯誤碼形式回來的拒絕，搭配共用的對照表讀起來更順：`description={oauthErrorLine(code, t)}`（見 [登入模式](./layer3/login-modes.md#sign-in-error-codes)）。

```hikari tsx
import { HkAuthHandoff } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stack: CSSProperties = { display: "grid", gap: "16px" };

export default () => (
  <div style={stack}>
    <HkAuthHandoff status="redirecting" title="Redirecting to sign-in…" />
    <HkAuthHandoff status="completing" title="Completing sign-in…" />
  </div>
);
```

因為外殼聲稱 `min-height: 100dvh`，那一欄裡的每張卡片都是頁面大小的一塊；宿主一次只掛載其中一個，只在像本文這樣的文件裡才把它們堆疊起來。

## 轉向契約

`redirecting` 是唯一會自己動作的狀態。掛載時——以及每次 `status`、`href` 或 `delayMs` 變更時——元件會為 `delayMs` 毫秒上一個計時器，然後：

1. 以目標（`href`，未給時為空字串）發出 `redirect`；
2. 讀取處理器回傳了什麼。`emit()` 無法交回回傳值，所以原始監聽器是從元件的 vnode 直接呼叫的，而 **`false` 是可否決**——處理器必須 `return false` 才會取消；
3. 若沒有任何東西否決、且 `href` 有設定，就指派 `window.location`。

沒有 `href` 時，元件不導覽任何東西，由宿主在自己的 `redirect` 處理器裡完成移動。計時器在卸載時清除，所以被導覽走的啟動屏不會稍後才觸發。

`[D]` `redirect` 的否決只對直接回傳的 `false` 有效：寫成區塊主體箭頭函式、什麼都不回傳的處理器不會否決，而經由吞掉回傳值的包裝註冊的處理器也失去否決權。
```hikari tsx
import { HkAuthHandoff } from "@celestia-island/hikari";
import { ref } from "vue";

const target = ref("/login");
const note = ref("Navigation is vetoed below, so this panel stays put.");

export default () => (
  <div style={{ display: "grid", gap: "12px" }}>
    <HkAuthHandoff
      status="redirecting"
      href={target.value}
      delayMs={60000}
      description={note.value}
      onRedirect={(href: string) => {
        note.value = `Would have navigated to ${href}`;
        return false;
      }}
    />
  </div>
);
```

範例用很長的 `delayMs`，好讓預覽不會在閱讀到一半時導覽走；否決機制則是讓它在計時器觸發後仍留在畫面上的原因。

## 動作、插槽與 retry/back 動詞

`actions` 是內建按鈕的清單，依渲染順序，取自 `"retry" | "back"`。每個都變成一個 [Button](./button.md)，標籤來自 bundle（「Try again」/「Back to sign in」）；只有失敗／過期／無權進入的預設形狀裡，第一個讀起來是 `primary`，其餘都是 `secondary`。

`actions` 插槽完全優先：宿主提供它時，內建清單完全不渲染。`header` 與 `footer` 轉發給外殼，品牌條或一組連結就是這樣加入交接頁的。

`retry` 與 `back` 是單純的事件。它們意味著什麼完全由宿主決定——retry 通常重跑交換，back 通常路由回登入頁。

```hikari tsx
import { HkAuthHandoff } from "@celestia-island/hikari";
import { ref } from "vue";

const status = ref<"failed" | "expired" | "forbidden">("failed");
const trail = ref("no action yet");

export default () => (
  <div style={{ display: "grid", gap: "12px" }}>
    <div style={{ display: "flex", gap: "8px" }}>
      <button type="button" onClick={() => { status.value = "failed"; }}>failed</button>
      <button type="button" onClick={() => { status.value = "expired"; }}>expired</button>
      <button type="button" onClick={() => { status.value = "forbidden"; }}>forbidden</button>
      <span>{trail.value}</span>
    </div>
    <HkAuthHandoff
      status={status.value}
      description="The provider did not return a usable assertion."
      onRetry={() => { trail.value = "retry"; }}
      onBack={() => { trail.value = "back"; }}
    />
  </div>
);
```

## The screen is optional

The component brings its own screen by default: `HkAuthScreen` around the card, which is where the `min-height: 100dvh`, the header strip and the footer come from. A host that **already** owns the page — an app shell with its own `<main>`, a login page that wraps the card in its own `AuthScreen`, a stage that swaps hand-off states in place — passes `screen={false}`; leaving the default on nests two shells, which is two `100dvh` rows and a second `<main>` landmark in one document (celestia-erp #403 R2/R3: 996px of page in a 900px viewport).

`screen={false}` renders the card and nothing else:

- the same state root — `hk-auth-handoff--<status>`, the `is-transient` class, `role="status"` / `role="alert"` and the polite live region — so every status, action and announcement behaves exactly as it does on the full screen;
- **no** `HkAuthScreen`, therefore **no** `<main>`, no header strip, no footer and no `100dvh` of its own; the card is the only element the component renders;
- the `header` and `footer` slots are not rendered — there is no shell to feed, so that chrome belongs on your screen. The `actions` slot still lands, because it belongs to the card.

The live region stays the card's own: the card is the element that changes when `status` changes, so the host screen needs none — and must not wrap a second one around it, or every flip is announced twice.

```hikari tsx
import { HkAuthHandoff, HkAuthScreen } from "@celestia-island/hikari";
import { ref } from "vue";

const status = ref<"failed" | "expired" | "forbidden">("failed");

export default () => (
  <HkAuthScreen>
    {{
      header: () => <strong>Workspace</strong>,
      default: () => (
        <HkAuthHandoff status={status.value} screen={false} onBack={() => { /* route away */ }} />
      ),
    }}
  </HkAuthScreen>
);
```

The same shape inside a host shell that brings its OWN landmark is the erp case — the host's `<main>` is the only one on the page:

```hikari tsx
import { HkAuthHandoff } from "@celestia-island/hikari";

export default () => (
  <main class="app-stage">
    <HkAuthHandoff status="forbidden" screen={false} description="This page needs the admin role." />
  </main>
);
```

<!-- api:start -->
## API

### Vue

**屬性**

| 名稱 | 類型 | 預設值 | 必填 |
| --- | --- | --- | --- |
| `status` | `String as PropType<HkAuthHandoffStatus>` | — | ✓ |
| `title` | `String` | `undefined` | — |
| `description` | `String` | `undefined` | — |
| `logoSrc` | `String` | `undefined` | — |
| `href` | `String` | `undefined` | — |
| `delayMs` | `Number` | `0` | — |
| `actions` | `Array as PropType<readonly HkAuthHandoffAction[]>` | `undefined` | — |
| `screen` | `Boolean` | `true` | — |

**事件**

| 事件 | 負載 |
| --- | --- |
| `redirect` | `string` |
| `retry` | — |
| `back` | — |

<!-- api:end -->

## 無障礙

- 即時區域在卡片的根上，它的禮貌等級跟隨狀態：過渡態是 `polite`，成功時不加額外的東西，失敗、已過期與無權進入則是 `role="alert"`（隱含強制）。失敗的 description 刻意**不**開啟第二個即時區域——裡面的錯誤警告帶 `ownsLiveRegion={false}`——所以一次狀態翻轉只播報一次。
- `role="status"` 與 `role="alert"` 在各種狀態下都來自同一個元素，所以狀態變更是該元素角色與文字同時的變更。在已掛載的實例上交換 `status` 的宿主，每次變更得到一次播報；每個狀態都重新掛載的宿主，每次都得到一個新的區域。
- 標誌依構造就是裝飾：它是帶 `alt=""` 與 `aria-hidden="true"` 的 `<img>`，所以它永遠不會與標題競爭卡片的無障礙名稱。
- 成功徽章是卡片內的純文字，不是即時區域，所以只有在焦點或閱讀順序到達它時，才作為卡片內容體的一部分被播報。
- 動作按鈕是內容體之後依閱讀順序排列的普通按鈕。沒有焦點管理：掛載時不聚焦任何東西，卸載時也不回復任何東西，所以以命令式導覽的宿主該考慮焦點會落在目標頁面的哪裡。
- 過渡態所畫的轉圈是沒有角色也沒有文字的 `<div>`：它是裝飾，播報來自卡片自己的即時區域。轉向待處理期間，卡片上沒有「忙碌」狀態。
- 轉向計時器對輔助技術是不可見的——沒有任何東西播報「N 秒後導覽」。想要這個的宿主，應該自己在 `description` 裡渲染倒數，並讓 `delayMs` 與它同步。

## 相關元件

- [AuthScreen](./auth-screen.md) —— 這個畫面所建於其上的外殼。
- [AuthCard](./auth-card.md) —— 同樣的卡片文法，用於有欄位的表面。
- [Alert](./alert.md) —— 失敗、已過期或無權進入的交接為其 description 所渲染的錯誤行。
- [登入模式](./layer3/login-modes.md#sign-in-error-codes) —— RFC 6749 / OIDC 錯誤碼對照表與 `oauthErrorText`。
- [Button](./button.md) —— 內建的 `retry` / `back` 動作所變成的按鈕。
