---
title: 認證畫面
icon: monitor
component:
  layer: layer3
  group: auth-identity
  order: 20
  vue: HkAuthScreen
---

# AuthScreen 認證畫面

`HkAuthScreen` 是每個 Celestia 認證頁——登入、註冊、OAuth 授權——的頁面層外殼。它是三列堆疊的 flex：一條頁首條、一個放認證卡片的舞台，以及一條帶合規行的頁腳。舞台是唯一有彈性的列，所以垂直置中是結構性的：不論頁首與頁腳長到多大，卡片都坐在剩下的那部分中間。

- 當表面是整頁而不是面板時用它：它聲稱 `min-height: 100dvh`，並擁有表單卡片不該擁有的頁首／頁腳幾何。
- 置中契約正是這個外殼存在的理由。宿主已經漂移過（一個應用把卡片用 `2rem auto 0` 邊距釘在頂端，另一個從自己的外觀推導 `calc(100dvh - footer - strip)` 公式）；全家族共用的幾何改放在這裡。
- 舞台從不限制子節點的寬度——卡片帶自己的上限（`--hk-auth-card-max-width`，見 [AuthCard](./auth-card.md)）。若外殼的舞台收窄其子節點，就會分叉那份契約。
- 這個元件**僅限 Vue**。Rust crate 沒有 `AuthScreen` 鏡像，所以 Rust 渲染的登入頁要自己建出這三列。

## 匯入

```tsx
import { HkAuthScreen, type HkAuthScreenComplianceEntry } from "@celestia-island/hikari";
```

`HkAuthScreen` 有兩個 props、三個插槽，每一個都是選填的——空的 `<HkAuthScreen />` 就是一個沒有頁首也沒有頁腳的合法置中舞台。

## 三列，以及一列何時渲染

各列是各自決定的：

- `div.hk-auth-screen-header` **只在**給了 `header` 插槽時渲染。它是單純的滿寬條：品牌列、語言選擇器，宿主想放什麼就放什麼。
- `main.hk-auth-screen-stage` 永遠渲染。它是中間那條有彈性的列（`flex: 1 1 auto`），帶 `align-items: center` 與 `justify-content: center`，外加 `var(--space-24, 1.5rem)` 內距，並持有預設插槽。
- `div.hk-auth-screen-footer` 在**給了** `footer` 插槽**或** `compliance` 有條目時渲染。頁腳插槽的內容在前，合規區塊在後。

最後那個條件值得知道：只有合規行也足以產生頁腳，只有頁腳插槽也一樣。兩者都沒有時，根本沒有頁腳元素——不是視窗區底部一條空的帶內距的條。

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

範例把外殼裝進框裡，因為樣式表在根上聲稱 `min-height: 100dvh`：在文件舞台裡，外殼會佔掉整個預覽區，而不是坐在其中。倉內唯一的消費者 [AuthHandoff](./auth-handoff.md) 反而是另一種用法——不加框，作為整個頁面——那才是預期的用途。`min-height` 正是一個裝框的實例仍能運作的原因：根會長到容器大小，而不是逃出去，所以在有界面板裡掛載外殼的宿主，得到的外殼恰好與面板同高，而不是一層頁面大小的覆蓋。

## 合規頁腳

`compliance` 是 `{ title, url? }` 條目的清單——ICP 備案號、公安備案、系統名稱。每個條目渲染成一行 `0.75rem` 的低調文字，置中，各佔一欄，所以備案號永遠不會在序列中間換行。

有 `url` 的條目渲染成在新分頁開啟的 `<a>`，帶 `rel="noopener noreferrer"`；沒有的渲染成 `<span>`。整份清單是 `nav.hk-auth-screen-compliance`，它的無障礙名稱來自 `complianceAriaLabel`——這個 prop 未設定時，地標保持無名，這是刻意的（一組備案連結的 nav 本身就說明了自己），也是自帶本地化措辭的螢幕閱讀器宿主唯一該傳的東西。

部署從自己的設定取值；hikari 只渲染被給的東西，什麼都不驗證。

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

## 組合一個登入頁

一個完整的認證頁，就是外殼加上舞台裡的 [AuthCard](./auth-card.md)，再加上宿主想在兩條條帶裡放的外觀。頁腳插槽是放「需要帳號？」連結或語言選擇器的地方，位於備案資訊之上。

flex 模型有兩個後果：

- 舞台的高度是「剩下的部分」，所以很高的卡片會讓頁面滾動，而不是壓縮卡片——外殼沒有自己的滾動容器；
- `100dvh`（不是 `100vh`）讓行動端瀏覽器外觀不會裁掉頁腳，所以當網址列收合時，外殼會跟著視覺視窗區。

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

**屬性**

| 名稱 | 類型 | 預設值 | 必填 |
| --- | --- | --- | --- |
| `compliance` | `Array as PropType<HkAuthScreenComplianceEntry[]>` | `() => []` | — |
| `complianceAriaLabel` | `String` | `undefined` | — |

<!-- api:end -->

## 無障礙

- 舞台是真正的 `<main>` 元素，所以以外殼為根的頁面免費得到一個 `main` 地標。在一個頁面上掛載兩個外殼會產生兩個 `main` 地標，那是任何頁面都不該有的——每份文件一個外殼。
- 頁首條是 `<header>`、頁腳是 `<footer>`：在文件的頂層，它們對應 `banner` 與 `contentinfo` 地標。把外殼嵌進 article 或 section 則會限定它們的作用域，所以請把外殼放在任何其他地標區之外。
- 合規區塊是沒有名稱的 `nav`，除非傳了 `complianceAriaLabel`。有數個 `nav` 地標的頁面（備案資訊加上頁首選單）應該為它命名，好讓地標跳轉能分辨它們。
- 備案連結是會開新分頁的普通錨點。連結文字裡沒有任何東西宣告這是新分頁——`rel="noopener noreferrer"` 是安全契約，不是提示。若措辭重要，請放進 `title`（「opens the registry in a new tab」）。
- 整個頁腳由 `color-mix(in srgb, rgb(var(--color-text)) 55%, transparent)` 上色——低調墨色，不是專屬的弱墨 token。在背景本身就是上色淡罩的頁面上，那是畫面上最安靜的文字——若備案資訊是訪客必須讀的東西，請檢查對比。
- 外殼不加焦點管理，也不加鍵盤處理：焦點順序就是三列的閱讀順序，那也是視覺順序。

## 相關元件

- [AuthCard](./auth-card.md) —— 屬於舞台的那張卡片。
- [AuthHandoff](./auth-handoff.md) —— 沒有表單的登入畫面，它們已經組好了這個外殼。
- [CornerText](./corner-text.md) —— 同樣安靜的文字通道，用於應用內頁面的頁首或頁腳角落。
