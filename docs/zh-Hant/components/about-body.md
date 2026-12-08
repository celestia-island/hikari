---
title: 關於內容
icon: notebook-text
component:
  layer: layer3
  group: onboarding-system
  order: 671
  parent: about-modal
  vue: HkAboutBody
  rust: AboutBody
---

# AboutBody 關於內容

`HkAboutBody` 是 [AboutModal](./about-modal.md) 裡的品牌卡片：標誌圖記、應用名稱與版本行、致謝語句、元件版本列、授權與連結群組、法律聲明，以及版權頁腳。它之所以單獨匯出，是因為已經自帶框架的宿主——桌機設定面板就是現成的例子——會直接掛載這個內容體，而不是開一個視窗；於是對話框與面板渲染的是同一份實作，而不是兩份各自漂移的副本。

- 當所在的表面已經是面板、抽屜或 kiosk 覆蓋層，只需要*內容*時，掛載它。當宿主同時需要置中視窗與它的關閉機制時，掛載 [AboutModal](./about-modal.md)。
- 內容體本身不帶任何開啟狀態：給它什麼就畫什麼，決定它住在哪裡、何時消失，都是呼叫方的事。
- 若需要的是「僅開啟這個對話框」的版本徽章，請看 [StatusBar](./status-bar.md) 的 `footer` 帶——本頁講的是卡片本身。

## 匯入

```tsx
import { HkAboutBody, type HAboutComponentVersion, type HAboutCredit, type HAboutLink } from "@celestia-island/hikari";
```

```rust
use hikari_components::prelude::*;   // AboutBodyProps, AboutLink, AboutCredit, AboutComponentVersion, AboutMetaTone…
use tairitsu_vdom::{VElement, VNode, VText}; // the wrapper and the vnode plumbing
```

`HkAboutBody` 以這個名字、以及 `HAboutBody` 的形式出現在 Vue barrel 中，並附上它各陣列所接受的 `HAbout*` 介面。在 Rust 一側，`AboutBody` 是 **`theme::` 的成員**，而這個位置就是整個匯入問題的關鍵：prelude 只發布 props 型別，也僅發布 props 型別。在這棵樹上編譯各種看似合理的寫法：

- `use hikari_components::theme::AboutBody;` + `rsx! { AboutBody { … } }` → `error: could not find AboutBody in this scope`，編譯器把 `AboutModalProps` 指為最接近的名字，因為 `rsx!` 區塊是經由 prelude 解析的，而 prelude 裡只有 `AboutBodyProps`。
- `rsx! { theme::AboutBody { … } }` 以及 `use hikari_components::theme as th;` + `th::AboutBody` → 在 `::` 上報 `error: unexpected token`：元件區塊只接受裸識別字，不接受路徑。
- 寫在全域 `use hikari_components::*;` 之後的 `use` 會被遮蔽，所以補一個晚到的匯入也救不了這兩種寫法。

能編譯、也是本頁每個圍欄所用的，是**帶完整路徑的函式呼叫**：在一個回傳 `VNode` 的輔助函式裡寫 `hikari_components::theme::AboutBody(hikari_components::theme::AboutBodyProps { … })`，再把這個輔助函式當成 `{expr}` 子節點，嵌進以 `tairitsu_vdom::VElement` 建出的真實元素中。`AboutBodyProps` 型別本身就在 prelude 裡，所以只在型別註記上用到它的宿主不需要那條路徑。

## 身分區塊

卡片永遠從頁首開始：標誌圖記——`logoSrc` 會渲染帶 `src` 與 `alt=""` 的 `img`，否則是一塊放著 `app_name` 首字（轉大寫）的方塊，而名稱若為空，這塊方塊就空著——接著是作為 `h2` 的應用名稱與版本行。版本行是本地化的「Version」字樣加上 `version`；`tagline` 在設定且非空時，會隔著一個 `aria-hidden` 的 `·` 接在後面。

在鏡像裡，`app_name` 與 `version` 都預設為空字串，儘管 Vue 把它們標為必填，所以粗心的 Rust 宿主拿到的是空標題而不是編譯錯誤——兩者都要傳。`description` 是致謝區塊下方第二行、置中的文字，與頁首彼此獨立。

```hikari tsx
import { HkAboutBody } from "@celestia-island/hikari";

export default () => (
  <HkAboutBody
    appName="Celestia Island"
    version="0.12.3"
    tagline="The island console"
    description="A general-purpose host for the island's services."
  />
);
```

```hikari rust
fn identity_card() -> VNode {
    let card = hikari_components::theme::AboutBody(hikari_components::theme::AboutBodyProps {
        app_name: "Celestia Island".to_string(),
        version: "0.12.3".to_string(),
        tagline: Some("The island console".to_string()),
        description: Some("A general-purpose host for the island's services.".to_string()),
        ..Default::default()
    });
    tairitsu_vdom::VNode::Fragment(vec![card])
}
rsx! { div { {identity_card()} } }
```

只有 `description`、完全沒有致謝項目時，也會開啟致謝區塊——開關條件是 `credits.len() > 0 || description is non-empty`，所以空的 description 字串不貢獻任何東西，而非空的 description 本身就會渲染整個區塊。

## 致謝、規格列與連結

致謝行是由零件組成的句子，好讓宿主能依語言調整措辭與順序：一個零件要嘛是字面 `text` 片段，要嘛是 `name`；帶 `href` 的 `name` 會變成帶該零件自身 `face` 的真連結，沒有 href 的那種則渲染為 `.s-about-modal-credit-name` 純文字。兩個欄位都沒有的零件會在組句之前被丟掉，而一個沒剩任何零件的行完全不會渲染。

規格卡片是 `component_versions`：每個元件一列，由標籤與值儲存格組成。值儲存格放等寬的 `value`，以及設定時的 `meta` 語氣藥丸；**空的 `value` 會把等寬儲存格整個拿掉**，這是「元件沒有版本可報」時刻意採用的形狀——該列就只剩下語氣藥丸的標籤。`meta_tone` 可為 `neutral`（預設）、`positive`、`caution` 或 `danger`，且從不由文字推斷。

```hikari tsx
import { HkAboutBody, type HAboutComponentVersion, type HAboutCredit } from "@celestia-island/hikari";

const credits: HAboutCredit[] = [
  { text: "Built by " },
  { name: "Celestia Island", href: "https://example.com", face: "plain" },
  { text: ", maintained by " },
  { name: "the island team" },
];
const versions: HAboutComponentVersion[] = [
  { label: "WebUI", value: "0.12.3", meta: "production", metaTone: "positive" },
  { label: "Gateway", value: "control-7c1e2a4", meta: "staging", metaTone: "caution" },
  { label: "Node engine", value: "", meta: "not wired up", metaTone: "danger" },
];

export default () => (
  <HkAboutBody appName="Celestia Island" version="0.12.3" credits={credits} componentVersions={versions} />
);
```

```hikari rust
fn credits_card() -> VNode {
    let credits = vec![
        hikari_components::theme::AboutCredit {
            text: Some("Built by ".to_string()),
            ..Default::default()
        },
        hikari_components::theme::AboutCredit {
            name: Some("Celestia Island".to_string()),
            href: Some("https://example.com".to_string()),
            face: Some(hikari_components::theme::AboutLinkFace::Plain),
            ..Default::default()
        },
        hikari_components::theme::AboutCredit {
            text: Some(", maintained by ".to_string()),
            ..Default::default()
        },
        hikari_components::theme::AboutCredit {
            name: Some("the island team".to_string()),
            ..Default::default()
        },
    ];
    let versions = vec![
        hikari_components::theme::AboutComponentVersion {
            label: "WebUI".to_string(),
            value: "0.12.3".to_string(),
            meta: Some("production".to_string()),
            meta_tone: Some(hikari_components::theme::AboutMetaTone::Positive),
        },
        hikari_components::theme::AboutComponentVersion {
            label: "Node engine".to_string(),
            value: String::new(),
            meta: Some("not wired up".to_string()),
            meta_tone: Some(hikari_components::theme::AboutMetaTone::Danger),
        },
    ];
    let card = hikari_components::theme::AboutBody(hikari_components::theme::AboutBodyProps {
        app_name: "Celestia Island".to_string(),
        version: "0.12.3".to_string(),
        credits,
        component_versions: versions,
        ..Default::default()
    });
    tairitsu_vdom::VNode::Fragment(vec![card])
}
rsx! { div { {credits_card()} } }
```

兩張卡片用同樣的零件組成同樣的句子。唯一可見的差別來自鏡像：純圖示的連結會把品牌名印成文字（見下方差異），這也是上面那些致謝名除非 `face` 另有要求、否則都是純文字而不是晶片的原因。

## 連結、法律聲明、背景，以及鏡像的差異

`licenses` 與 `links` 各在其原始清單非空時渲染為一個晶片群組，可見性過濾套用於每個群組之內：既沒有 `label` 也沒有 `icon` 的條目會被丟掉，所以不可能出貨一個「看不見卻可聚焦、名字是原始 URL」的錨點。`face` 決定外觀——`chip`（預設，ghost 標籤）、`plain`（純文字）或 `accent`（主色純文字）——而無障礙名稱依序解析為 `aria_label`、標籤、圖示的品牌名、原始 `href`。

`footer_links` 是法律聲明，有兩種形狀：`filings_as_chips` 會把它們渲染成自己的 `data-slot="filings"` 晶片群組（桌機方向），預設則渲染成單純的 `.s-about-modal-footer-links` 文字列（對話框方向）。版權是無條件的：一個低調的 `Badge` 寫著 `© {year} {holder}`，其中 holder 取自 `copyright`，否則取 `app_name`。

**[D]** 鏡像刻意偏離 Vue 的地方：**沒有品牌圖記**——打包的 lucide 集沒有 GitHub 標記，所以純圖示的連結把「GitHub」顯示成它的文字，而不是一個標記；`backdrop` 是 `Element`（Vue 取的是工廠函式），並且掛在一個被裁切、對指標不作用、帶 `aria-hidden` 的兄弟層上；年份是由 `platform::now_timestamp()` 經純曆法轉換器算出，而不是 `new Date().getFullYear()`；可見性／aria／語氣規則則匯出成純函式（`about_visible_links`、`about_link_aria_label`、`about_meta_tone`、…），好讓宿主預先算出同樣的判斷。還有一處不對稱值得直說：`children`（宿主的尾端內容，即 Vue 的預設插槽）在鏡像裡是 `Option<Element>`，接在版權頁腳之後。

```hikari tsx
import { HkAboutBody, type HAboutLink } from "@celestia-island/hikari";

const licenses: HAboutLink[] = [
  { label: "SySL-1.0", href: "https://example.com/license" },
  { label: "BUSL-1.1", href: "https://example.com/busl", face: "plain" },
];
const links: HAboutLink[] = [
  { label: "celestia.example", href: "https://example.com", face: "accent" },
  { href: "https://example.com/home", icon: "github", ariaLabel: "Project home" },
];
const filings: HAboutLink[] = [{ label: "Privacy", href: "https://example.com/privacy", face: "accent" }];

export default () => (
  <HkAboutBody
    appName="Celestia Island"
    version="0.12.3"
    copyright="Celestia Island contributors"
    licenses={licenses}
    links={links}
    footerLinks={filings}
    filingsAsChips
  />
);
```

```hikari rust
fn links_card() -> VNode {
    let licenses = vec![
        hikari_components::theme::AboutLink {
            label: Some("SySL-1.0".to_string()),
            href: "https://example.com/license".to_string(),
            ..Default::default()
        },
        hikari_components::theme::AboutLink {
            label: Some("BUSL-1.1".to_string()),
            href: "https://example.com/busl".to_string(),
            face: Some(hikari_components::theme::AboutLinkFace::Plain),
            ..Default::default()
        },
    ];
    let links = vec![
        hikari_components::theme::AboutLink {
            label: Some("celestia.example".to_string()),
            href: "https://example.com".to_string(),
            face: Some(hikari_components::theme::AboutLinkFace::Accent),
            ..Default::default()
        },
        hikari_components::theme::AboutLink {
            label: None,
            href: "https://example.com/home".to_string(),
            icon: Some(hikari_components::theme::AboutLinkIcon::Github),
            aria_label: Some("Project home".to_string()),
            ..Default::default()
        },
    ];
    let card = hikari_components::theme::AboutBody(hikari_components::theme::AboutBodyProps {
        app_name: "Celestia Island".to_string(),
        version: "0.12.3".to_string(),
        copyright: Some("Celestia Island contributors".to_string()),
        licenses,
        links,
        footer_links: vec![hikari_components::theme::AboutLink {
            label: Some("Privacy".to_string()),
            href: "https://example.com/privacy".to_string(),
            face: Some(hikari_components::theme::AboutLinkFace::Accent),
            ..Default::default()
        }],
        filings_as_chips: true,
        ..Default::default()
    });
    tairitsu_vdom::VNode::Fragment(vec![card])
}
rsx! { div { {links_card()} } }
```

鏡像的純圖示條目把「GitHub」印在 Vue 會畫標記的位置；其餘一切——兩種晶片外觀、法律聲明的晶片群組、版權持有者的覆寫——渲染結果都相同。兩張卡片都刻意省掉了 `backdrop`：它是裝飾性子樹，在靜態快照裡看不見任何東西。

<!-- api:start -->
## API

### Vue

**屬性**

| 名稱 | 類型 | 預設值 | 必填 |
| --- | --- | --- | --- |
| `appName` | `String` | — | ✓ |
| `version` | `String` | — | ✓ |
| `logoSrc` | `String` | `undefined` | — |
| `tagline` | `String` | `undefined` | — |
| `description` | `String` | `undefined` | — |
| `credits` | `Array as PropType<HAboutCredit[]>` | `() => []` | — |
| `licenses` | `Array as PropType<HAboutLink[]>` | `() => []` | — |
| `componentVersions` | `Array as PropType<HAboutComponentVersion[]>` | `() => []` | — |
| `copyright` | `String` | `undefined` | — |
| `links` | `Array as PropType<HAboutLink[]>` | `() => []` | — |
| `footerLinks` | `Array as PropType<HAboutLink[]>` | `() => []` | — |
| `filingsAsChips` | `Boolean` | `false` | — |
| `backdrop` | `Function as PropType<() => unknown>` | `undefined` | — |

### Rust

**屬性** — `AboutBody`

| 屬性 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `app_name` | `String` | `""` | Application display name (Vue: required). |
| `version` | `String` | `""` | Application version (e.g. "0.1.4"; Vue: required). |
| `logo_src` | `Option<String>` | `None` | Optional logo image URL — replaces the first-letter tile. |
| `tagline` | `Option<String>` | `None` | Optional one-liner beside the version (the app tagline). |
| `description` | `Option<String>` | `None` | Optional centered small line under the credits (organization blurb). |
| `credits` | `Vec<AboutCredit>` | `[]` | Credits sentence: text runs and linked names. |
| `licenses` | `Vec<AboutLink>` | `[]` | License links (e.g. SySL-1.0 / BUSL-1.1), rendered centered. |
| `component_versions` | `Vec<AboutComponentVersion>` | `[]` | Software-component version rows (WebUI / engines). |
| `copyright` | `Option<String>` | `None` | Copyright holder in the footer (defaults to the app name). |
| `links` | `Vec<AboutLink>` | `[]` | External links (site domains, the project's GitHub home). |
| `footer_links` | `Vec<AboutLink>` | `[]` | Legal links above the copyright (ICP filings). |
| `filings_as_chips` | `bool` | `false` | Render the legal filings as a chip group instead of the bare footer-text row (the desktop surface's standing direction). |
| `backdrop` | `Option<Element>` | `None` | Decorative backdrop subtree, rendered behind the content inside a clipped, pointer-inert layer (Vue: a factory; see the header delta). |
| `children` | `Option<Element>` | `None` | Host tail content, appended after the copyright footer (Vue: the default slot). |

<!-- api:end -->

## 無障礙

- 卡片以一個放著應用名稱的 `h2` 開頭，並以帶版權徽章的 `footer` 元素收尾；版本行是 `p`。讀者可以按標題直接跳到身分區，而不必先聽完致謝文字。
- 每個連結都是真正的 `<a href>`，帶 `target="_blank"` 與 `rel="noopener noreferrer"`。有標籤的連結以其標籤為名稱；純圖示的連結取明確的 `aria_label`，否則取圖示的品牌名；既無標籤也無圖示的條目會被過濾掉，所以不存在名字只有原始 URL 的可聚焦目標。
- tagline 前的 `·` 是 `aria-hidden`，所以版本行讀作「Version 0.12.3, The island console」。標誌 `img` 帶 `alt=""`，字母方塊是裝飾性文字。
- 規格卡片是 `div` 列裡的 `span` 標記——既不是表格也不是描述清單——所以沒有任何東西把它宣告成一組。需要把版本列當成一個群組來介紹的宿主，應該在卡片上方放自己的具名標題，而不是依賴這些列。
- 設定 `backdrop` 時，它會在一個被裁切、對指標不作用的層裡以 `aria-hidden="true"` 渲染，所以裝飾性圖稿永遠不會進入無障礙樹或 Tab 順序。
- 內容體本身不帶地標、角色或名稱：它就是內容，包住它的東西（對話框、設定面板）才擁有地標與無障礙名稱。

## 相關元件

- [AboutModal](./about-modal.md) —— 掛載這個內容體的置中視窗；標題、✕、遮罩按壓與寬度都歸它管。
