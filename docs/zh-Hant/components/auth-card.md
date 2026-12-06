---
title: 認證卡片
icon: id-card-lanyard
component:
  layer: layer3
  group: auth-identity
  order: 10
  vue: HkAuthCard
  rust: AuthCard
---

# AuthCard 認證卡片

`HkAuthCard` 是每個 Celestia 登入表面所用的外殼：置中的頁首（選填的標誌、標題、選填的副標題）疊在直欄表單內容體上，再加一條選填的頁腳條，放表單底下的那些列——記住我、協議同意、「建立帳號」連結。它擁有卡片框架與平滑高度過渡，從不擁有欄位。

`AuthCard` 是那個外殼的 Rust 鏡像，位於 `hikari_components::auth`（與 `theme::` 鏡像不同，它可以從 crate 根到達）。

- 當表面*就是*表單時用它：登入、註冊、首次設定。沒有表單的畫面——轉接啟動屏、回呼交換、終端成功頁——是 [AuthHandoff](./auth-handoff.md)，它在 [AuthScreen](./auth-screen.md) 裡畫出同樣的 `.s-auth-card` 文法。
- 這張卡片是框架，不是表單系統：欄位、驗證橫幅與送出按鈕都是宿主的標記，而卡片的插槽版面就是全部的契約（頁首 / 內容體 / 頁腳，見下）。
- 這張卡片**不附自己的樣式表**。它的幾何來自 `packages/vue/src/styles/admin-tokens.scss` 的 `s-*` 認證詞彙；渲染 Rust 形態的宿主必須載入 `vue-admin-tokens` 外觀層，卡片才畫得出來。

## 匯入

```tsx
import { HkAuthCard } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // AuthCard
use hikari_components::prelude::*; // AuthCardProps, rsx!, VNode
```

Rust 形態是普通函式 `AuthCard(AuthCardProps { … })`；在 `rsx!` 裡元素形式是 `AuthCard { … }`。四個插槽一一對應：Vue 的 `logo` 插槽是 `logo`，預設插槽是 `children`（它帶預設值，所以是裸 `Element`——寫 `children: rsx! { … }`，而不是 `Some(…)`），而 `footer` 是 `footer`，型別為 `Option<Element>`，所以那一個要 `Some(rsx! { … })`。

## 框架，以及每個插槽拿到什麼

根是包在 `div.s-auth-card` 外面的包裝 `div.s-auth-card-height`——這個包裝只為下一節所述的高度契約而存在，別無其他。卡片內各列是固定的：`div.s-auth-header`（標誌、`h1.s-auth-title`，以及只在副標題非空時的 `p.s-auth-subtitle`）、作為內容體的 `div.s-auth-form`，以及有給頁腳插槽時的 `div.s-auth-footer`。

`footer` 是一個 flex **直欄**，寬度配合最寬的一列並在卡片中置中：每個插槽子節點都是自己的一列，各列共用同一條左邊。必須讀成同一行的列，就得是單一子元素——兩個頂層子節點永遠不會共用一行。表單與頁腳之間已退役的 `methods` 區塊已移除（方式選擇住在流程的分段群組裡，絕不在表單底下堆疊成列）。

寬度上限是一個自訂屬性 `--hk-auth-card-max-width`（回落 `28rem`）：設在任何祖先上，就能一次限制所有認證表面的寬度。

```hikari tsx
import { HkAuthCard, HkButton, HkCheckbox, HkInput } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const field: CSSProperties = { display: "grid", gap: "12px" };
const row: CSSProperties = { display: "flex", gap: "8px", alignItems: "center" };

export default () => (
  <HkAuthCard
    title="Sign in"
    subtitle="Continue to your workspace"
    v-slots={{
      logo: () => <span style={{ fontWeight: "700" }}>Celestia</span>,
      default: () => (
        <div style={field}>
          <HkInput label="Email" type="email" placeholder="you@example.com" />
          <HkButton variant="primary" block>Continue</HkButton>
        </div>
      ),
      footer: () => [
        <span style={row}>
          <HkCheckbox modelValue={false} label="Remember me" />
        </span>,
        <a href="#reset">Forgot your password?</a>,
      ],
    }}
  />
);
```

```hikari rust
rsx! {
    AuthCard {
        title: "Sign in".to_string(),
        subtitle: Some("Continue to your workspace".to_string()),
        logo: Some(rsx! { span { style: "font-weight:700", "Celestia" } }),
        children: rsx! {
            div { style: "display:grid;gap:12px",
                Input {
                    label: Some("Email".to_string()),
                    input_type: Some("email".to_string()),
                    placeholder: Some("you@example.com".to_string()),
                }
                Button { variant: ButtonVariant::Primary, block: true, "Continue" }
            }
        },
        footer: Some(rsx! {
            span { style: "display:flex;gap:8px;align-items:center",
                Checkbox { checked: false, label: Some("Remember me".to_string()) }
            }
            a { href: "#reset", "Forgot your password?" }
        }),
    }
}
```

## 平滑高度契約

卡片的內容由消費者驅動——頻道標籤頁會換內容體、驗證橫幅會出現、切換語言會讓標籤重排——它的高度否則會在兩種版面之間猛跳。包裝擁有明確的 `height`，並朝卡片的自然高度做動畫：

- **掛載**：在量測狀態不可能發生的情況下，包裝用 `offsetHeight` 種下自己的高度，所以首次繪製永遠不會動畫；
- 卡片上（不是包裝上）的 `ResizeObserver` 在內容驅動的變更時觸發；低於 1px 的變更會被忽略，好讓取整的噪音無法啟動一個循環；
- 真實的變更會加上 `s-auth-card--measuring`——唯一套用 `overflow: hidden` 的地方——然後改寫高度，由 CSS 過渡為包裝做動畫；
- 裁切由包裝自己的 `transitionend`（`propertyName === "height"`）解除，若它始終未到，則由 450 ms 的保底計時器解除。兩次動畫之間卡片不帶裁切，所以它的陰影、焦點環與彈出層在靜止時永遠不會被切掉；
- `prefers-reduced-motion: reduce` 會停用過渡，所以觀察器直接寫入高度，而**不**開啟量測視窗（為保底而持有的裁切會切掉陰影，卻沒有任何動畫來掩飾）。

`smoothHeight: false` 完全退出：包裝仍會渲染（DOM 形狀保持穩定），但不裝高度樣式、不裝觀察器、不裝監聽器。這個 prop 在**掛載時只讀一次**——執行期切換會被忽略，所以要用變更後的 `:key` 重新掛載才會套用新值。沒有 `ResizeObserver` 時，元件以同樣方式降級。

`[D]` Rust 的 `AuthCard` 接受 `smooth_height`，而它是**無作用的**：鏡像沒有逐元素的 ref 加觀察器配對，所以不會種下高度，高度的變化是猛跳的。`.s-auth-card-height` 包裝仍會渲染，所以把 `.s-auth-card` 指名為直接子節點的宿主選擇器照常運作；沒有它時，樣式表的過渡與 reduced-motion 退出也仍是無害的。

```hikari tsx
import { HkAuthCard } from "@celestia-island/hikari";

export default () => (
  <div style={{ display: "grid", gap: "16px" }}>
    <HkAuthCard title="Animated" subtitle="The wrapper tracks the natural height">
      <p>Short body.</p>
    </HkAuthCard>
    <HkAuthCard smoothHeight={false} title="Static" subtitle="Height changes snap">
      <p>Short body.</p>
    </HkAuthCard>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px",
        AuthCard {
            title: "Animated".to_string(),
            subtitle: Some("The wrapper tracks the natural height".to_string()),
            children: rsx! { p { "Short body." } },
        }
        AuthCard {
            title: "Static".to_string(),
            subtitle: Some("Height changes snap".to_string()),
            smooth_height: false,
            children: rsx! { p { "Short body." } },
        }
    }
}
```

## 寬度上限：一個屬性，三種預設

Vue **只**以自訂屬性的形式發布這個上限。Rust 形態另外加了 `max_width`，接受 `sm`（22rem）、`md`（慣例的 `28rem`）或 `lg`（36rem），也接受任何逐字傳入的 CSS `max-width` 值；鏡像解析預設值並把同一個 `--hk-auth-card-max-width` 行內發布在包裝上，所以包裝與卡片依構造就落在同一個數字上。空白或只有空白的 `max_width` 視為未設定：完全不發出 `style` 屬性，由樣式表的 `28rem` 回落決定——與 Vue 把屬性設成空值的形狀相同。

`class` 是明確的 Rust prop，接在包裝上（Vue 把 `attrs.class` 穿透到同一處）；已退役的原樣 `style` 穿透由 `max_width` 取代。

```hikari tsx
import { HkAuthCard } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const three: CSSProperties = { display: "grid", gap: "16px", gridTemplateColumns: "repeat(3, minmax(0, 1fr))" };

export default () => (
  <div style={three}>
    <HkAuthCard title="Default" subtitle="28rem">
      <p>Body.</p>
    </HkAuthCard>
    <HkAuthCard title="Capped" subtitle="The sheet's own cap">
      <p>Body.</p>
    </HkAuthCard>
    <HkAuthCard title="Footer" subtitle="Rows share one left edge" v-slots={{ footer: () => <span>Terms</span> }}>
      <p>Body.</p>
    </HkAuthCard>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;grid-template-columns:repeat(3,minmax(0,1fr))",
        AuthCard {
            title: "Default".to_string(),
            subtitle: Some("28rem".to_string()),
            children: rsx! { p { "Body." } },
        }
        AuthCard {
            title: "Capped".to_string(),
            subtitle: Some("18rem via the property".to_string()),
            max_width: Some("18rem".to_string()),
            children: rsx! { p { "Body." } },
        }
        AuthCard {
            title: "Footer".to_string(),
            subtitle: Some("Rows share one left edge".to_string()),
            children: rsx! { p { "Body." } },
            footer: Some(rsx! { span { "Terms" } }),
        }
    }
}
```

<!-- api:start -->
## API

### Vue

**屬性**

| 名稱 | 類型 | 預設值 | 必填 |
| --- | --- | --- | --- |
| `title` | `String` | — | ✓ |
| `subtitle` | `String` | `""` | — |
| `smoothHeight` | `Boolean` | `true` | — |

### Rust

**屬性** — `AuthCard`

| 屬性 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `title` | `String` | `""` | Header title (Vue: `title`, required). |
| `subtitle` | `Option<String>` | `None` | Header subtitle; empty/absent renders no line. |
| `logo` | `Option<Element>` | `None` | Header logo slot (Vue: the `logo` slot), rendered before the title inside `.s-auth-header`. |
| `children` | `Element` | `(empty)` | Card body — Vue's default slot, rendered inside `.s-auth-form`. |
| `footer` | `Option<Element>` | `None` | The `footer` slot: one centered row per child under the card body. |
| `smooth_height` | `bool` | `true` | Vue: `smoothHeight` (default true). |
| `max_width` | `Option<String>` | `None` | Card cap: a preset name (`sm` / `md` / `lg`) or any CSS `max-width` value; unset keeps the sheet's own `28rem` fallback. |
| `class` | `String` | `""` | Host class, appended to the `.s-auth-card-height` wrapper (Vue falls `attrs.class` through to the root element). |

<!-- api:end -->

## 無障礙

- 頁首就是卡片的標題：`title` 變成 `h1`，所以只有一個認證卡片的頁面恰好有一個頂層標題。已經擁有 `h1` 的表面（自帶頁面標題的外殼）會得到第二個——卡片沒有調整標題層級的旋鈕。
- `subtitle` 是 `<p>`，不是標題，且在空時整個略過，所以空字串永遠不會在無障礙樹裡留下空段落。
- 卡片不加自己的地標，也不加 ARIA 角色：命名與分組來自宿主放進去的東西。把內容體包進真正的 `<form>` 才會有表單語意；頁腳是普通的 `div`，它的列就是宿主寫的任何東西。
- 標誌插槽渲染在同一個頁首裡 `h1` **之前**，所以文字標誌會先於標題被讀到。`<img>` 標誌需要自己的 `alt`；裝飾性標記應取 `alt=""`，好讓它被略過。
- `--hk-auth-card-max-width` 只改變畫出來的寬度；它不帶重排契約，而卡片從不在內部滾動——很長的頁腳只會讓卡片變高，不會讓它可滾動。
- 平滑高度的包裝是帶過渡的普通 `div`。它的量測裁切最多持續一次過渡（或 450 ms），且從不在靜止時套用，所以它無法在超過動畫時間之外，把可聚焦元素從無障礙樹或指標中藏起來。

## 相關元件

- [AuthScreen](./auth-screen.md) —— 把這張卡片置中於頁首條與合規頁腳之間的整頁外殼。
- [AuthHandoff](./auth-handoff.md) —— 沒有表單的登入畫面（轉向、完成中、成功、失敗、已過期）。
- [AuthSubmitButton](./auth-submit-button.md) —— 屬於卡片內容體的送出控制項。
