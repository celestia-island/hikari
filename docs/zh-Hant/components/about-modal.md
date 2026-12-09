---
title: 關於對話框
icon: info
component:
  layer: layer3
  group: onboarding-system
  order: 670
  vue: HkAboutModal
  rust: AboutModal
---

# AboutModal 關於對話框

`HkAboutModal` 是這個函式庫的版本／「關於此版本」視窗：一個 30rem 的置中對話框，整個內容就是那張品牌卡片——標誌方塊或圖片、應用名稱與版本、致謝語句、元件版本規格卡片、授權與站點連結列、法律聲明，以及版權行。那張卡片就是 `AboutBody`，而這個對話框不過是一個把它掛載起來的 [Modal](./modal.md)，所以「關於」對話框與桌機設定面板渲染的是同一個內容體，而不是兩份各自漂移的副本。

- 從選單的「About」列、頁腳的版本徽章，或每個主控台終究會長出來的說明按鈕呼叫它。這個表面是唯讀的：沒有表單，只有一條出去的路。
- 當宿主已經自帶框架時——設定面板、kiosk 覆蓋層、抽屜——直接組合 `AboutBody`。視窗外觀、關閉路徑與寬度都歸 [Modal](./modal.md)；本頁記載的是這個對話框自己的 props 與卡片的契約。
- 用來開啟這個視窗的版本徽章不屬於這個元件：它是頁首或某條帶上的一個按鈕，例如 [StatusBar](./status-bar.md) 的版本格。

## 匯入

```tsx
import {
  HkAboutModal,
  type HAboutComponentVersion,
  type HAboutCredit,
  type HAboutLink,
  type HAboutLinkFace,
  type HAboutLinkIcon,
} from "@celestia-island/hikari";
```

```rust
use hikari_components::prelude::*; // AboutModalProps, VNode, VText
use tairitsu_vdom::VElement;
```

`HkAboutModal` 以全名、以及 `HAboutModal` 別名出現在 Vue barrel 中。Rust 鏡像是 `theme::` 的成員：既不在 crate 根，也不在 prelude 裡，而圍欄檢查器把這一點釘得很死，值得寫出來。在這棵樹上編譯三種最直觀的寫法：

- `use hikari_components::theme::AboutModal;` + `rsx! { AboutModal { … } }` → `error: could not find AboutModal in this scope`，並註明最接近的名字是 `AboutModalProps`。`rsx!` 是經由 prelude 的 props 集合解析元件區塊的，而 prelude 裡只有 `*Props` 型別。
- `rsx! { theme::AboutModal { … } }`，以及 `use hikari_components::theme as th;` + `th::AboutModal` → `error: unexpected token`，指向那個 `::`。元件區塊接受的是裸**識別字**，永遠不是路徑。
- 晚到的 `use hikari_components::theme::AboutBody;`（或 `AboutModal`）也趕不走 prelude：每個範例都以全域的 `use hikari_components::*;` 開頭，`rsx!` 巨集仍會查詢 prelude 的 props 集合，而對同一葉名的第二次 `use` 會被它遮蔽。

所以圍欄的寫法是帶完整路徑的函式呼叫——`hikari_components::theme::AboutModal(hikari_components::theme::AboutModalProps { … })`——放在回傳 `VNode` 的輔助函式裡，包裝元素由 `tairitsu_vdom::VElement` 建出，輔助函式再當成 `{expr}` 子節點嵌入真實元素。`AboutModalProps` 本身*就*在 prelude 裡，所以單純的 `AboutModalProps { … }` 形狀可用；需要路徑的只是「指名元件」這件事。

## 預設關閉，以及「關閉」意味著什麼

`open` 是受控旗標，預設 `false`，關閉狀態的對話框回傳空 vnode——宿主掛載一次，然後翻旗標。內部沒有任何東西管理自己的可見性，也沒有命令式的 `show()`。

唯一的出口通道是 `on_open_change`：標題列上的 ✕ 與對遮罩的按壓都會帶著 `false` 呼叫它，宿主再把 `open` 寫回去。內容體裡沒有任何東西發出事件，而卡片裡每個連結都在新分頁開啟（`target="_blank"`、`rel="noopener noreferrer"`）而不是在視窗內跳轉——所以讀一個連結永遠不會意外關掉卡片。Escape 與遮罩按壓屬於鏡像的 `Modal`；完整的關閉與焦點契約見 [Modal](./modal.md)。

```hikari rust
fn closed_by_default() -> VNode {
    let about = hikari_components::theme::AboutModal(hikari_components::theme::AboutModalProps {
        app_name: "Celestia Island".to_string(),
        version: "0.12.3".to_string(),
        ..Default::default()
    });
    tairitsu_vdom::VNode::Fragment(vec![about])
}
rsx! { div { {closed_by_default()} } }
```

上面那張卡片是靜止狀態——`open` 未設定，所以片段是空的，畫面上只有這個頁面。接下來的 Rust 卡片傳 `open: true`，展示宿主把旗標寫回去之後渲染的內容。

## 身分、致謝與規格卡片

頁首是固定且有順序的：標誌圖記（`logoSrc` 作為帶 `alt=""` 的 `img`，否則是一塊放著應用名稱首字、轉大寫的方塊）、作為 `h2` 的應用名稱，然後是由本地化的「Version」字樣加上 `version` 組成的版本行。`tagline` 會隔著一個 `aria-hidden` 的 `·` 分隔符接到那一行。

致謝區塊在 `credits` 非空、或 `description` 非空時開啟，否則關閉。一則致謝要嘛是字面 `text` 片段，要嘛是 `name`；帶 `href` 的 `name` 是真連結，沒有的則是單純的 `.s-about-modal-credit-name` span，兩者皆無的零件會被丟掉。規格卡片是每個元件一列的標籤／值：`value` 渲染在等寬儲存格，`meta` 是另外的語氣藥丸，而**空的 `value` 會把等寬儲存格整個拿掉**——這就是「沒有東西可報」的元件讀起來是一顆紅色的 `danger` 標籤、而不是一個 `unknown` 版本字串的方式。

```hikari rust
fn with_versions() -> VNode {
    let about = hikari_components::theme::AboutModal(hikari_components::theme::AboutModalProps {
        open: true,
        app_name: "Celestia Island".to_string(),
        version: "0.12.3".to_string(),
        tagline: Some("The island console".to_string()),
        component_versions: vec![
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
        ],
        ..Default::default()
    });
    tairitsu_vdom::VNode::Fragment(vec![about])
}
rsx! { div { {with_versions()} } }
```

```hikari tsx
import { HkAboutModal, type HAboutComponentVersion } from "@celestia-island/hikari";

const versions: HAboutComponentVersion[] = [
  { label: "WebUI", value: "0.12.3", meta: "production", metaTone: "positive" },
  { label: "Node engine", value: "", meta: "not wired up", metaTone: "danger" },
];

export default () => (
  <HkAboutModal
    modelValue
    appName="Celestia Island"
    version="0.12.3"
    tagline="The island console"
    componentVersions={versions}
    onUpdate:modelValue={() => {}}
  />
);
```
列的契約在這裡兩支都看得到：一支是版本配上正面的環境藥丸，另一支是尚未接上的引擎，其空值把等寬儲存格拿掉。語氣是受控值（`meta_tone`），從不由文字推斷——傳入 `"unknown"` 這個字的宿主，會在等寬字體裡得到那個字，而不是「只剩標籤」的形狀。

## 連結、法律聲明與框架的差異

授權與外部連結共用同一個渲染器。每個非空的清單都變成一個晶片群組（`data-slot="licenses"` / `"links"`），既沒有 `label` 也沒有 `icon` 的條目會被過濾掉——這個過濾存在的目的，正是確保不可能出貨一個「看不見卻可聚焦、唯一名字是原始 URL」的錨點——而 `face` 選擇外觀：`chip`（預設的 ghost 標籤）、`plain`（純文字）或 `accent`（主色純文字）。無障礙名稱依單一順序解析：明確的 `aria_label`，然後標籤，然後純圖示條目的品牌名，最後是原始 `href`。

`filings_as_chips` 把法律連結（`footer_links`）從單純的頁腳文字列移出，放進它們自己的 `data-slot="filings"` 晶片群組；桌機表面的既定方向是晶片，對話框的預設則是單純的文字列。版權頁腳永遠渲染為低調的 `Badge`，寫著 `© {year} {holder}`，其中 holder 回落到應用名稱。

**[D]** Vue 對話框與 Rust 鏡像之間有四處差異，全部是刻意的：

- **沒有品牌圖記。** 打包的 lucide 集沒有 GitHub 標記，所以開頭的圖示永遠不會渲染，`s-about-modal-link-has-icon` 也永遠不會出現。純圖示的連結就會變成看不見卻可聚焦，因此鏡像把品牌*名*（「GitHub」）印成它的可見文字——與 Vue 用作無障礙名稱的是同一個字串。
- **`backdrop` 是 `Element`，不是工廠函式。** Vue 取 `() => unknown`，好讓這一層能重建活的子樹；鏡像直接取子樹本身，仍然只負責裁切與對指標不作用。
- **年份由時鐘轉換而來。** Vue 讀 `new Date().getFullYear()`；鏡像讓 `platform::now_timestamp()` 經過純民用曆轉換器，所以測試下值可預期，在瀏覽器裡又仍是即時的。
- **標題回落是 i18n bundle。** 鏡像經由 `hikari-i18n` 讀 `components.hk.aboutModal.title`，而不是走 Vue 的 context；框架本身是鏡像的 `Modal`，這就是為什麼這裡沒有 `content_class`、頁首插槽與視窗層的材質插槽。

```hikari tsx
import { HkAboutModal, type HAboutCredit, type HAboutLink } from "@celestia-island/hikari";

const credits: HAboutCredit[] = [
  { text: "Built by " },
  { name: "Celestia Island", href: "https://example.com", face: "plain" },
];
const licenses: HAboutLink[] = [{ label: "SySL-1.0", href: "https://example.com/license" }];
const links: HAboutLink[] = [{ href: "https://example.com/home", icon: "github", ariaLabel: "Project home" }];
const filings: HAboutLink[] = [{ label: "Privacy", href: "https://example.com/privacy", face: "accent" }];

export default () => (
  <HkAboutModal
    modelValue
    appName="Celestia Island"
    version="0.12.3"
    credits={credits}
    licenses={licenses}
    links={links}
    footerLinks={filings}
    filingsAsChips
    onUpdate:modelValue={() => {}}
  />
);
```

```hikari rust
fn fully_furnished() -> VNode {
    let link = hikari_components::theme::AboutLink {
        label: Some("SySL-1.0".to_string()),
        href: "https://example.com/license".to_string(),
        face: Some(hikari_components::theme::AboutLinkFace::Chip),
        ..Default::default()
    };
    let home = hikari_components::theme::AboutLink {
        label: None,
        href: "https://example.com/home".to_string(),
        icon: Some(hikari_components::theme::AboutLinkIcon::Github),
        aria_label: Some("Project home".to_string()),
        ..Default::default()
    };
    let about = hikari_components::theme::AboutModal(hikari_components::theme::AboutModalProps {
        open: true,
        app_name: "Celestia Island".to_string(),
        version: "0.12.3".to_string(),
        credits: vec![hikari_components::theme::AboutCredit {
            text: Some("Built by ".to_string()),
            ..Default::default()
        }],
        licenses: vec![link],
        links: vec![home],
        footer_links: vec![hikari_components::theme::AboutLink {
            label: Some("Privacy".to_string()),
            href: "https://example.com/privacy".to_string(),
            ..Default::default()
        }],
        filings_as_chips: true,
        ..Default::default()
    });
    tairitsu_vdom::VNode::Fragment(vec![about])
}
rsx! { div { {fully_furnished()} } }
```

```hikari tsx
import { HkAboutModal, type HAboutCredit, type HAboutLink } from "@celestia-island/hikari";

const credits: HAboutCredit[] = [
  { text: "Built by " },
  { name: "Celestia Island", href: "https://example.com", face: "plain" },
];
const licenses: HAboutLink[] = [{ label: "SySL-1.0", href: "https://example.com/license" }];
const links: HAboutLink[] = [{ href: "https://example.com/home", icon: "github", ariaLabel: "Project home" }];
const filings: HAboutLink[] = [{ label: "Privacy", href: "https://example.com/privacy", face: "accent" }];

export default () => (
  <HkAboutModal
    modelValue
    appName="Celestia Island"
    version="0.12.3"
    credits={credits}
    licenses={licenses}
    links={links}
    footerLinks={filings}
    filingsAsChips
    onUpdate:modelValue={() => {}}
  />
);
```

純圖示的條目把「GitHub」印成連結文字（即上述鏡像差異），同時帶著 `aria-label="Project home"`；有標籤的條目則以自己的文字作為無障礙名稱，與 Vue 解析的結果完全一致。法律聲明以 `filings` 晶片群組出現，因為設了 `filings_as_chips`；致謝行讀起來是一句話，因為 `text` 片段與名稱接在一起。

<!-- api:start -->
## API

### Vue

**屬性**

| 名稱 | 類型 | 預設值 | 必填 |
| --- | --- | --- | --- |
| `modelValue` | `Boolean` | `false` | — |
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
| `title` | `String` | `undefined` | — |

**事件**

| 事件 | 負載 |
| --- | --- |
| `update:modelValue` | `boolean` |

### Rust

**屬性** — `AboutModal`

| 屬性 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `open` | `bool` | `false` | Controlled open state (Vue: `modelValue`). |
| `title` | `Option<String>` | `None` | Modal title override (Vue: `title`, defaulting to "About"). |
| `app_name` | `String` | `""` | Every `HkAboutBody` branding prop, passed through verbatim. |
| `version` | `String` | `""` | — |
| `logo_src` | `Option<String>` | `None` | — |
| `tagline` | `Option<String>` | `None` | — |
| `description` | `Option<String>` | `None` | — |
| `credits` | `Vec<AboutCredit>` | `[]` | — |
| `licenses` | `Vec<AboutLink>` | `[]` | — |
| `component_versions` | `Vec<AboutComponentVersion>` | `[]` | — |
| `copyright` | `Option<String>` | `None` | — |
| `links` | `Vec<AboutLink>` | `[]` | — |
| `footer_links` | `Vec<AboutLink>` | `[]` | — |
| `filings_as_chips` | `bool` | `false` | — |
| `backdrop` | `Option<Element>` | `None` | — |
| `children` | `Option<Element>` | `None` | — |
| `on_open_change` | `Option<EventHandler<bool>>` | `None` | Fired when the user asks to close (Vue: `update:modelValue`); the shell only ever requests `false`. |

<!-- api:end -->

## 無障礙

- 視窗就是鏡像的 `Modal`：`role="dialog"`、`aria-modal="true"`，以及取目標題（`title`，或本地化的「About」回落）的 `aria-label`。因此沒有標題的對話框就沒有無障礙名稱——保留回落，或傳一個進去。
- 卡片以一個放著應用名稱的 `h2` 開始，並由含徽章的 `footer` 元素收尾。螢幕閱讀器可以直接跳到標題，而不必走完致謝文字。
- 每個連結都是真正的 `<a href>`，帶 `target="_blank"` 與 `rel="noopener noreferrer"`。有標籤的連結以標籤為名；純圖示的連結取明確的 `aria_label`，否則取品牌名；既無標籤也無圖示的條目會在渲染前被移除，所以永遠不會有可聚焦的匿名目標。
- 規格卡片是列標記（`span`），不是表格也不是定義清單，所以沒有任何東西把它宣告成群組。需要把版本當成一組來介紹的宿主，應該在視窗內容上方放自己的具名標題。
- `tagline` 的分隔符是 `aria-hidden`，所以版本行讀作「Version 0.12.3, The island console」，而不是把那個點念出來；標誌 `img` 帶 `alt=""`，字母回落則是沒有標籤的內文文字。
- 鏡像框架提供 `role`、`aria-modal` 與 `tabindex="-1"`，但**沒有焦點陷阱，也沒有焦點回復**：Rust 宿主在視窗開啟時放置焦點，並在 `on_open_change(false)` 觸發時把它還給開啟者。

## 相關元件

- [Modal](./modal.md) —— 這個對話框所包裝的視窗，也是寬度、✕、遮罩按壓、Escape 與焦點機制這些委派目標的擁有者。
