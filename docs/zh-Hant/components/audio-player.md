---
title: 音訊播放器（舊版）
icon: music
component:
  layer: layer3
  group: media-viewer
  order: 160
  rust: AudioPlayer
---

# AudioPlayer 音訊播放器（舊版）

`AudioPlayer` 是僅限 Rust 的媒體卡片：選填的封面圖在選填的標題與演出者旁邊，底層是帶瀏覽器原生控制項的 HTML5 音訊元素。它是在 Rust 頁面上表達「這裡有一首曲目」的最小東西。

本頁記載的是一個**舊版遷移表面**。`AudioPlayer` 在元件頁存在之前就落腳在 Rust crate 裡，而且**沒有 Vue 對應件**——`packages/vue/src` 沒有 `HkAudioPlayer`，所以 Vue barrel 裡沒有任何東西匯出它，其他頁所描述的共用樣式表鏡像在這裡也沒有對應。記載這個元件，是為了讓 Rust 宿主能繼續使用它，也為了讓替代品有一個明確的契約可以遷移；請把它的形狀當成已凍結，而不是新音訊介面的既定樣式。

- 整個播放器就是一個音訊元素：播放控制、拖曳位置、音量與已播時間都是瀏覽器的，不是函式庫的。若頁面需要自訂的播放控制列（拖曳條、波形、音量階梯），那是在裸音訊元素外面套宿主標記，不是這個元件的 prop。
- 呈現為清單條目的曲目——帶封面、標題與時長的一列——是清單列，不是這張卡片。Vue 一側的靜態圖家族見 [ImagePreview](./image-preview.md)（帶載入與錯誤狀態的方塊）與 [ImageLightbox](./image-lightbox.md)（滿視窗檢視）。
- 這個 crate 同時仍帶著的裸 canvas 元素是 [Canvas (legacy)](./canvas.md)；兩者共有同一種「包裝一個原生元素」的姿態。

## 匯入

```rust
use hikari_components::*;          // AudioPlayer, AudioPlayerSize
use hikari_components::prelude::*; // AudioPlayerProps, rsx!, VNode
```

`AudioPlayer` 是普通函式 `AudioPlayer(AudioPlayerProps { … })`；在 `rsx!` 裡元素形式是 `AudioPlayer { … }`。除了 `src` 與 `size`，每個欄位都有預設值——`AudioPlayerProps` 是 props 結構，所以省略必填欄位是建置錯誤，而不是執行期意外。`src` 是媒體 URL，`size` 是 `AudioPlayerSize::Small` / `::Medium` / `::Large` 之一。

## 封面、標題與演出者

頁首列永遠渲染；它的兩半則各自有條件。`cover` 是圖片 URL，會變成固定方形盒裡的圖片元素，alt 文字取自 `title`，否則回落到字面的 `"Audio cover"`。`title` 與 `artist` 是資訊欄裡的兩行文字；各自只在存在時渲染，所以兩者皆無的播放器，會在播放控制上方顯示一條空的頁首帶，而不是完全沒有頁首。

```hikari rust
rsx! {
    AudioPlayer {
        src: "https://example.com/audio/field-recording-01.mp3".to_string(),
        title: Some("Field recording 01".to_string()),
        artist: Some("Ada".to_string()),
        cover: Some("https://example.com/covers/field-01.png".to_string()),
        size: AudioPlayerSize::Medium,
    }
}
```

## 尺寸

`size` 選的是類別清單的第三段，它改變卡片的 `max-width` 與頁首的各項度量：`Small` 是 280px 寬、48px 封面與 12px 頁首內縮，`Medium` 是 360px、64px 封面與 16px，`Large` 是 480px、80px 封面與 20px。標題與演出者的字級也隨之提升。寬度是容器上的 `max-width`，所以卡片在窄欄裡仍會縮小。

```hikari rust
rsx! {
    div { style: "display:flex;gap:16px;align-items:flex-start;flex-wrap:wrap",
        AudioPlayer {
            src: "https://example.com/audio/a.mp3".to_string(),
            title: Some("Small".to_string()),
            size: AudioPlayerSize::Small,
        }
        AudioPlayer {
            src: "https://example.com/audio/b.mp3".to_string(),
            title: Some("Medium".to_string()),
            size: AudioPlayerSize::Medium,
        }
        AudioPlayer {
            src: "https://example.com/audio/c.mp3".to_string(),
            title: Some("Large".to_string()),
            size: AudioPlayerSize::Large,
        }
    }
}
```

## 播放旗標、`loop_`，以及 class/style 逃生口

四個播放旗標對應到原生屬性：`autoplay`（`false`）、`controls`（`true`）、`muted`（`false`）與 `loop_`（`false`，尾端加底線是因為 `loop` 是 Rust 關鍵字——它寫出的屬性是 `loop`）。關掉 `controls` 會留下一個**完全沒有使用者可及的播放控制**的播放器：元件裡沒有任何東西畫出播放按鈕，所以只有從外部驅動該元素的宿主才啟動得了它。

`class` 接在尺寸類別之後，`style` 寫到容器上，所以宿主可以為單一實例設定主題或尺寸，而不必分叉樣式表。樣式表讀 `--hi-*` 變數家族，卡片上用 `--hi-color-bg-container` / `--hi-surface`，兩行文字上用 `--hi-text-primary` / `--hi-text-secondary`。

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:380px",
        AudioPlayer {
            src: "https://example.com/audio/loop.mp3".to_string(),
            title: Some("Looping bed".to_string()),
            artist: Some("Ambience".to_string()),
            autoplay: true,
            loop_: true,
            muted: true,
            size: AudioPlayerSize::Small,
        }
        AudioPlayer {
            src: "https://example.com/audio/silent.mp3".to_string(),
            title: Some("Controls off".to_string()),
            controls: false,
            class: "host-audio".to_string(),
            style: "max-width:320px".to_string(),
            size: AudioPlayerSize::Small,
        }
    }
}
```

## 需要知道的原始碼缺陷

這裡有三件事在元件本身是錯的。列出來是為了讓遷移能把它們釘住，不是要照抄的行為：

- **`loop_` 並未乾淨地到達屬性。** 渲染寫的是 `r#loop: props.loop_`，也就是原始識別字 `r#loop` 緊接著 props 欄位 `loop_`，而樣式表從不把兩者讀回去。在快照顯示出該屬性之前，請把 `loop_: true` 當成未證實；必須循環播放的宿主應該自己擁有音訊元素。
- **`size` 只改變類別清單，而樣式表的尺寸規則是限定在容器自身類別下的。** `Sm` / `Md` / `Lg` 透過 `.hk-audio-player-sm` 之類的後代規則改變 `max-width` 與頁首度量，所以在容器上覆寫 `class` 的宿主會把尺寸類別與覆寫一起保留——但只改 `style` 的宿主會得到尺寸的度量，卻得不到它的寬度。
- **`style` 只是容器的屬性。** 沒有逐部位的樣式鉤子；封面盒與兩行文字的大小完全由樣式表決定。

<!-- api:start -->
## API

### Rust

**屬性** — `AudioPlayer`

| 屬性 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `src` | `String` | `""` | — |
| `title` | `Option<String>` | `None` | — |
| `artist` | `Option<String>` | `None` | — |
| `cover` | `Option<String>` | `None` | — |
| `autoplay` | `bool` | `false` | — |
| `controls` | `bool` | `true` | — |
| `loop_` | `bool` | `false` | — |
| `muted` | `bool` | `false` | — |
| `size` | `AudioPlayerSize` | `AudioPlayerSize::Medium` | — |
| `class` | `String` | `String::default()` | — |
| `style` | `String` | `String::default()` | — |

<!-- api:end -->

## 無障礙

- 播放控制是瀏覽器自己的 `<audio controls>` 元件：它可以用鍵盤操作、由瀏覽器播報、由瀏覽器本地化，而這個元件不對它加任何標籤。`controls: false` 時該元素完全無法聚焦。
- 封面圖的 alt 文字取自 `title`，否則回落到通用的 `"Audio cover"`。所以裝飾性封面會被播報成曲目名稱——當圖片純屬裝飾時請不要傳 `cover`，或接受重複的名稱。
- `title` 與 `artist` 是普通的 `div`，不是標題，所以卡片不會給頁面增加大綱條目。
- `autoplay` 搭配 `muted: false` 會被所有現代瀏覽器的自動播放政策擋下；常見可行的組合是 `autoplay` 加 `muted`，再由使用者透過原生控制項取消靜音。

## 相關元件

- [Canvas (legacy)](./canvas.md) —— 這個 crate 另一個包裝單一原生元素的舊版包裝。
