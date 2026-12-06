---
title: 使用指南（舊件）
icon: graduation-cap
component:
  layer: layer3
  group: onboarding-system
  order: 350
  rust: UserGuide
---

# UserGuide 使用指南（舊件）

`UserGuide` 是 Rust crate 的導覽疊加層：一個變暗的全螢幕層加上一張工具提示卡，顯示腳本式導引的當前步驟——標題、計數、描述、Skip 按鈕、Back / Next 導覽與一排進度點。它讓既有 Rust 頁面繼續建得起來；新表面應該改用 [StepGuide](./step-guide.md)。

- 本頁記載一個**舊版遷移表面**。它僅限 Rust、沒有 Vue 雙胞胎、沒有鏡像樣式表，也沒有自己的 Hikari 樣式表——它的 CSS 是 `display::user_guide` 裡的字串字面量，而它的類別名來自 `hikari_palette` 的 `UserGuideClass`，不是元件樣式表。
- 它沒有東西是錨定的：`GuideStep.target` 在結構裡攜帶而渲染**永不讀它**，所以卡片是角落裡的 `position: fixed`，而 `placement` 只翻轉箭頭裝飾坐在哪一側。必須指向元素的導覽是宿主自己的彈出層加步驟清單。
- 一連串圖解步驟屬於 [StepGuide](./step-guide.md)：真的 `<ol>` 語意、容器查詢版面與完成清單，而且兩側都渲染。

## 匯入

```rust
use hikari_components::*;          // UserGuide, GuideStep, GuidePlacement
use hikari_components::prelude::*; // UserGuideProps, EventHandler, rsx!, VNode
```

`UserGuide` 是普通函式 `UserGuide(UserGuideProps { … })`。`GuideStep` 與 `GuidePlacement` 來自 crate 根（`display::user_guide` 再匯出兩者，而 `pub use display::*` 把它們提上來）；`UserGuideProps` 在 prelude。在 `rsx!` 裡每個 prop 都可以省略，而預設渲染是**什麼都沒有**——`visible` 預設 `true` 但 `steps` 預設空，而空清單回傳空 vnode。

## 步驟、當前索引與夾限

一個步驟是 `{ target, title, description, placement }`。只有 `title` 與 `description` 被繪出；`target` 是無作用的，而 `placement`（`top` / `bottom` / `left` / `right`）選放置類別。

`current` 是純 `usize`，而它在使用前被**夾限**到最後一步：三步傳 `99`，你得到第三步。那個夾限是唯一的保護——沒有錯誤也沒有警告——所以擁有索引的宿主若想知道「最後一步」與「超出範圍」的差別，必須自己夾限。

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

印出的標記是一個片段帶兩個子節點：一個空的 `div.hk-user-guide-overlay` 與帶放置類別的卡片 `div.hk-user-guide-container`。疊加層是 `pointer-events: none` 且不帶處理器，所以它不變暗頁面上的任何東西，也不吞任何點擊——它是裝飾。

關於這個元件有四件事在這裡記為缺陷而不是功能，因為遷移頁面不該建在它們上面：

- **放置類別清單以一個多餘空格結尾。** `ClassesBuilder` 即使 `class` 是 `""` 也推它，所以容器渲染成 `class="hk-user-guide-container hk-user-guide-placement-right "`，帶尾端空格。DOM 裡無害，但那意味著宿主無法精確匹配 class 屬性。
- **進度點永不會出來是圓的。** `.hk-user-guide-progress-dot` 寫成 `border-radius: 50%`，但樣式表是原始 CSS 字串而不是編譯好的樣式表，所以印出的樣式失去百分比——點被畫成被裁切的楔形，不是圓。
- **`GuidePlacement` 與自己不一致。** 手寫的 `Default` 實作說 `Bottom`；derive 的預設說 `Top`。因為 `#[define_props]` 為 props 結構的字面預設用 derive 那個，而手建的 `GuideStep { ..Default::default() }` 用手寫那個，同一個步驟可能指上或指下，取決於它怎麼被建。
- **`target` 是死重。** 它在公開結構裡並記載為錨點，而沒有程式路徑讀它。錨定是宿主的工作。

把 `show_progress` 設 `false`，「1 / 3」計數隨點一起消失——兩者是一個開關，不是兩個。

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

第二張卡片一舉展示夾限與呼叫點類別：`current: 5` 渲染最後一步（「Then refine」、「Finish」、沒有雪佛龍）、`skippable: false` 拿掉 Skip 按鈕，而宿主類別接在放置類別之後——尾端空格包含在內。

<!-- api:start -->
## API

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
- Skip / Next / Finish 是帶可見文字的真 `<button>` 元素，所以它們是唯一可操作的部分；第一步上只有 Skip 與 Next，最後一步是 Skip 與 Finish。
- 進度點是沒有標籤也沒有 `aria-current` 的裝飾 `div`，所以讀者從它們得不到「三步中的第二步」；文字計數（`show_progress`）是螢幕閱讀器唯一聽得到的進度訊號。
- 略過與下一步的標籤是硬寫的英文字串（「Skip」、「Next」、「Finish」）——元件裡任何地方都沒有 i18n key，所以本地化頁面必須繞過它或取代它。

## 相關元件

- [StepGuide](./step-guide.md) —— 替代品：帶真清單語意與選填完成清單的圖解步驟卡，兩側都有。
