---
title: 使用指南
icon: graduation-cap
component:
  layer: layer3
  group: onboarding-system
  order: 350
  vue: HkUserGuide
  rust: UserGuide
---

# UserGuide 使用指南

Vue 側的 `HkUserGuide` 與 Rust 側的 `UserGuide` 是 crate 邊界兩側的同一個元件：引導式導覽疊層——一個壓暗全螢幕的層加上一張展示腳本化上手流程目前步驟的提示卡，帶標題、計數器、描述、跳過按鈕、後退 / 下一步導覽和一排進度點。兩側的 prop 表面是同樣的九個欄位（`steps`、`current`、`visible`、`showProgress` / `show_progress`、`skippable`、`class`、`onStepChange` / `on_step_change`、`onFinish` / `on_finish`、`onSkip` / `on_skip`），而且卡片在兩側都是完全受控的：它從不自己前進，按鈕只負責回呼。

- 它沒有東西是錨定的：`GuideStep.target` 在結構裡攜帶而渲染**永不讀它**，所以卡片是角落裡的 `position: fixed`，而 `placement` 只翻轉箭頭裝飾坐在哪一側。必須指向元素的導覽是宿主自己的彈出層加步驟清單。
- 一連串圖解步驟屬於 [StepGuide](./step-guide.md)：真的 `<ol>` 語意、容器查詢版面與完成清單，而且兩側都渲染。

## 匯入

```tsx
import { HkUserGuide } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // UserGuide, GuideStep, GuidePlacement
use hikari_components::prelude::*; // UserGuideProps, EventHandler, rsx!, VNode
```

`UserGuide` 是普通函式 `UserGuide(UserGuideProps { … })`。`GuideStep` 與 `GuidePlacement` 來自 crate 根（`display::user_guide` 再匯出兩者，而 `pub use display::*` 把它們提上來）；`UserGuideProps` 在 prelude。在 `rsx!` 裡每個 prop 都可以省略，而預設渲染是**什麼都沒有**——`visible` 預設 `true` 但 `steps` 預設空，而空清單回傳空 vnode。

Rust 形態是普通函式 `UserGuide(UserGuideProps { … })`；`GuideStep` 與 `GuidePlacement` 來自 crate 根。在 `rsx!` 裡每個 prop 都可省略，預設轉譯是**什麼都不轉譯**——`visible` 預設 `true` 但 `steps` 預設為空，空列表回傳空 vnode。Vue 形態用 Vue 的拼寫接收同樣的欄位：`steps` 是 `{ target, title, description, placement }` 物件的陣列，placement 用小寫名（`"top"` / `"bottom"` / `"left"` / `"right"`），三個回報是函式 prop（`onStepChange`、`onFinish`、`onSkip`，Rust 讀 `Option<EventHandler<_>>`），而 `showProgress` 是 `show_progress` 的 camel 形式。

## 步驟、當前索引與夾限

一個步驟是 `{ target, title, description, placement }`。只有 `title` 與 `description` 被繪出；`target` 是無作用的，而 `placement`（`top` / `bottom` / `left` / `right`）選放置類別。

`current` 是純 `usize`，而它在使用前被**夾限**到最後一步：三步傳 `99`，你得到第三步。那個夾限是唯一的保護——沒有錯誤也沒有警告——所以擁有索引的宿主若想知道「最後一步」與「超出範圍」的差別，必須自己夾限。

```hikari tsx
import { HkUserGuide } from "@celestia-island/hikari";
import type { HkUserGuideStep } from "@celestia-island/hikari";

const steps: HkUserGuideStep[] = [
  { target: "sidebar", title: "Your sidebar", description: "Every project lives here.", placement: "right" },
  { target: "toolbar", title: "The toolbar", description: "Create, filter and search.", placement: "bottom" },
  { target: "footer", title: "The footer", description: "Instance status and the build number.", placement: "top" },
];

export default () => <HkUserGuide steps={steps} current={1} />;
```

```hikari rust
let steps = vec![
    GuideStep {
        target: "sidebar".to_string(),
        title: "Your sidebar".to_string(),
        description: "Every project lives here.".to_string(),
        placement: GuidePlacement::Right,
    },
    GuideStep {
        target: "toolbar".to_string(),
        title: "The toolbar".to_string(),
        description: "Create, filter and search.".to_string(),
        placement: GuidePlacement::Bottom,
    },
    GuideStep {
        target: "footer".to_string(),
        title: "The footer".to_string(),
        description: "Instance status and the build number.".to_string(),
        placement: GuidePlacement::Top,
    },
];
rsx! {
    UserGuide { steps, current: 1 }
}
```

## 略過、下一步、完成與受控索引

卡片完全受控：它永不自己前進。兩個按鈕回呼，別的沒有。

- **Next / Finish** 在除最後一步之外的每步呼叫 `on_step_change(current + 1)`，在最後一步呼叫 `on_finish(())`——標籤在那最後一步切成「Finish」，而尾端雪佛龍消失。
- **Back** 呼叫 `on_step_change(current - 1)`，在原第一步單純不渲染。
- **Skip** 在 `skippable`（預設 `true`）時渲染並無條件呼叫 `on_skip(())`；它不隱藏指南——宿主以翻 `visible` 或卸載來反應。

### 兩個旗標切換什麼

`show_progress`（預設 `true`）做兩件事：它在標題旁加上計數（`1 / 3`）並渲染點列——點只在超過一個步驟時出現。`visible: false` 或空 `steps` 回傳空 vnode，所以「隱藏」與「還沒建」是同樣的 DOM。

三個按鈕標籤是唯一不是 prop 的文案，兩側的填充方式不同：Vue 讀取目錄鍵 `hikari::userGuide.skip` / `next` / `finish`，標籤跟隨頁面語言；Rust 寫死英文字面量 `"Skip"` / `"Next"` / `"Finish"`。如果 Rust 側也要一致，請透過宿主自建的卡片傳入你自己的頁尾。

```hikari tsx
import { ref } from "vue";
import { HkUserGuide } from "@celestia-island/hikari";
import type { HkUserGuideStep } from "@celestia-island/hikari";

const steps: HkUserGuideStep[] = [
  { target: "sidebar", title: "Your sidebar", description: "Every project lives here.", placement: "right" },
  { target: "toolbar", title: "The toolbar", description: "Create, filter and search.", placement: "bottom" },
];

export default () => {
  const index = ref(0);
  const visible = ref(true);
  return (
    <HkUserGuide
      steps={steps}
      current={index.value}
      visible={visible.value}
      showProgress
      skippable
      onStepChange={(next: number) => {
        index.value = next;
      }}
      onFinish={() => {
        index.value = 0;
      }}
      onSkip={() => {
        visible.value = false;
      }}
    />
  );
};
```

```hikari rust
let steps = vec![
    GuideStep {
        target: "sidebar".to_string(),
        title: "Your sidebar".to_string(),
        description: "Every project lives here.".to_string(),
        placement: GuidePlacement::Right,
    },
    GuideStep {
        target: "toolbar".to_string(),
        title: "The toolbar".to_string(),
        description: "Create, filter and search.".to_string(),
        placement: GuidePlacement::Bottom,
    },
];
// A controlled tour: the host owns the index and the visibility, and the
// component only reports what the reader pressed. Both closures get their
// own clone of the signal — one per `on_*` prop.
let step_index = use_signal(|| 0_usize);
let visible = use_signal(|| true);
let step_sink = step_index.clone();
let finish_sink = step_index.clone();
let skip_sink = visible.clone();
rsx! {
    UserGuide {
        steps,
        current: step_index.read(),
        visible: visible.read(),
        show_progress: true,
        skippable: true,
        on_step_change: Some(event_handler(move |next: usize| step_sink.set(next))),
        on_finish: Some(event_handler(move |_unit: ()| finish_sink.set(0))),
        on_skip: Some(event_handler(move |_unit: ()| skip_sink.set(false))),
    }
}
```

## 鏡像實際渲染什麼——以及它已知的缺陷

印出的標記是一個片段帶兩個子節點：一個空的 `div.hk-user-guide-overlay` 與帶放置類別的卡片 `div.hk-user-guide-container`。疊加層是 `pointer-events: none` 且不帶處理器，所以它不變暗頁面上的任何東西，也不吞任何點擊——它是裝飾。 兩側現在編譯的是同一份 vendored 鏡像樣式表（`HkUserGuide.scss`），繪製只有一個來源；卡片的入場淡入（`hi-user-guide-fade-in`，300ms）也隨這張樣式表在兩側一起出貨。

關於這個元件有四件事在這裡記為缺陷而不是功能，因為遷移頁面不該建在它們上面：

- **放置類別清單在 Rust 半側以一個多餘空格結尾。** `ClassesBuilder` 即使 `class` 是 `""` 也推它，所以 Rust 卡片渲染成帶尾隨空格的 `class="hk-user-guide-container hk-user-guide-placement-right "`。在 DOM 裡無害，但宿主沒法精確匹配 class 屬性；Vue 半側會丟棄空的 `class` 而不是附加它。
- **`GuidePlacement` 在 Rust 側自相矛盾。** `GuideStep` 手寫的 `Default` 實作說 `Bottom`；列舉派生的預設說 `Top`。`#[define_props]` 不參與這場分歧：它給 `steps` 的預設是空 `Vec`，從不構建步驟——哪個預設生效只取決於宿主怎麼構建這個值：`GuideStep::default()` 朝下，直接呼叫 `GuidePlacement::default()` 朝上。Vue 的 step 型別沒有任何 placement 預設；每一步的 `placement` 都是必填。
- **`target` 是死重。** 它在公開結構體裡、被文件寫成錨點，但兩側的任何程式碼路徑都不讀它。錨定是宿主的事。
- **Rust 的標籤是寫死的英文。** `"Skip"` / `"Next"` / `"Finish"` 在 Rust 元件裡沒有任何 i18n 鍵；Vue 半側讀 `hikari::userGuide.skip` / `next` / `finish`，標籤在那一側會在地化，在 crate 裡不會。

把 `show_progress` 設 `false`，「1 / 3」計數隨點一起消失——兩者是一個開關，不是兩個。

```hikari tsx
import { HkUserGuide } from "@celestia-island/hikari";
import type { HkUserGuideStep } from "@celestia-island/hikari";

const steps: HkUserGuideStep[] = [
  { target: "canvas", title: "Start here", description: "Draw your first region.", placement: "top" },
  { target: "canvas", title: "Then refine", description: "Drag any edge to reshape it.", placement: "top" },
];

export default () => (
  <div style={{ display: "grid", gap: "12px" }}>
    <HkUserGuide steps={steps} current={0} showProgress={false} />
    <HkUserGuide steps={steps} current={5} skippable={false} class="host-guide" />
  </div>
);
```

```hikari rust
let steps = vec![
    GuideStep {
        target: "canvas".to_string(),
        title: "Start here".to_string(),
        description: "Draw your first region.".to_string(),
        placement: GuidePlacement::Top,
    },
    GuideStep {
        target: "canvas".to_string(),
        title: "Then refine".to_string(),
        description: "Drag any edge to reshape it.".to_string(),
        placement: GuidePlacement::Top,
    },
];
rsx! {
    div { style: "display:grid;gap:12px",
        UserGuide { steps: steps.clone(), current: 0, show_progress: false }
        UserGuide { steps, current: 5, skippable: false, class: "host-guide".to_string() }
    }
}
```

第二張卡片一舉展示夾限與呼叫點類別：`current: 5` 渲染最後一步（「Then refine」、「Finish」、沒有雪佛龍）、`skippable: false` 拿掉 Skip 按鈕，而宿主類別接在放置類別之後——尾端空格包含在內。 那段尾隨空格是 Rust 半側的行為；Vue 半側會丟棄空類。

<!-- api:start -->
## API

### Vue

**屬性**

| 名稱 | 類型 | 預設值 | 必填 |
| --- | --- | --- | --- |
| `steps` | `Array as PropType<HkUserGuideStep[]>` | — | ✓ |
| `current` | `Number` | `0` | — |
| `visible` | `Boolean` | `true` | — |
| `showProgress` | `Boolean` | `true` | — |
| `skippable` | `Boolean` | `true` | — |
| `class` | `String` | `""` | — |
| `onStepChange` | `Function as PropType<(step: number) => void>` | `undefined` | — |
| `onFinish` | `Function as PropType<() => void>` | `undefined` | — |
| `onSkip` | `Function as PropType<() => void>` | `undefined` | — |

### Rust

**屬性** — `UserGuide`

| 屬性 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `steps` | `Vec<GuideStep>` | `[]` | — |
| `current` | `usize` | `0` | — |
| `visible` | `bool` | `true` | — |
| `show_progress` | `bool` | `true` | — |
| `skippable` | `bool` | `true` | — |
| `class` | `String` | `""` | — |
| `on_step_change` | `Option<EventHandler<usize>>` | `None` | — |
| `on_finish` | `Option<EventHandler<()>>` | `None` | — |
| `on_skip` | `Option<EventHandler<()>>` | `None` | — |

<!-- api:end -->

## 無障礙

- 卡片**沒有角色也沒有無障礙名稱**，而裡面沒有東西被一起播報：疊加層是裸 `div`、標題是 `span`、描述是 `div`。到達卡片的螢幕閱讀器讀到三段無關的文字。
- 沒有東西鎖焦點，也沒有東西在卡片出現時把焦點移進去，所以鍵盤使用者可能永到達不了它；而因為疊加層是 `pointer-events: none`，底下的頁面仍完全可操作——那正是導覽想要的相反。
- Skip / Next / Finish 是帶可見文字的真 `<button>` 元素，所以它們是唯一可操作的部分；第一步上只有 Skip 與 Next，最後一步是 Skip 與 Finish。 標籤在 Vue 半側透過 `hikari::userGuide` 鍵在地化，在 Rust 半側保持英文。
- 進度點是沒有標籤也沒有 `aria-current` 的裝飾 `div`，所以讀者從它們得不到「三步中的第二步」；文字計數（`show_progress`）是螢幕閱讀器唯一聽得到的進度訊號。

## 相關元件

- [StepGuide](./step-guide.md) —— 替代品：帶真清單語意與選填完成清單的圖解步驟卡，兩側都有。
