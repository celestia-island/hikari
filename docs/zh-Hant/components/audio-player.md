---
title: 音訊播放器
icon: music
component:
  layer: layer3
  group: media-viewer
  order: 160
  vue: HkAudioPlayer
  rust: AudioPlayer
---

# AudioPlayer 音訊播放器

Vue 側的 `HkAudioPlayer` 與 Rust 側的 `AudioPlayer` 是 crate 邊界兩側的同一個元件：一張選填封面圖在選填標題與演出者旁邊的媒體卡片，底層是帶瀏覽器原生控制項的 HTML5 `<audio>` 元素。它是頁面上展示「這裡有一首曲目」的最小元件。兩側的 prop 表面是同樣的十一個欄位（`src`、`title`、`artist`、`cover`、`autoplay`、`controls`、`loop_`、`muted`、`size`、`class`、`style`），而且哪一側都不擁有傳輸控制：播放、跳轉、音量與已過時間都是瀏覽器的，不是函式庫的。

- 整個播放器就是一個音訊元素：播放控制、拖曳位置、音量與已播時間都是瀏覽器的，不是函式庫的。若頁面需要自訂的播放控制列（拖曳條、波形、音量階梯），那是在裸音訊元素外面套宿主標記，不是這個元件的 prop。
- 呈現為清單條目的曲目——帶封面、標題與時長的一列——是清單列，不是這張卡片。Vue 一側的靜態圖家族見 [ImagePreview](./image-preview.md)（帶載入與錯誤狀態的方塊）與 [ImageLightbox](./image-lightbox.md)（滿視窗檢視）。
- 兩半都出貨的裸 canvas 元素是 [Canvas](./canvas.md)；兩者共有同一種「包裝一個原生元素」的姿態。

## 匯入

```tsx
import { HkAudioPlayer } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // AudioPlayer, AudioPlayerSize
use hikari_components::prelude::*; // AudioPlayerProps, rsx!, VNode
```

`AudioPlayer` 是普通函式 `AudioPlayer(AudioPlayerProps { … })`；在 `rsx!` 裡元素形式是 `AudioPlayer { … }`。`#[define_props]` 為每個欄位都提供了預設值——`src` 預設空字串、`size` 預設 `AudioPlayerSize::Medium`，與下方 API 表所印一致——嚴格說沒有必填欄位；實務上宿主總會顯式傳 `src`（空字串什麼都播不了），通常也傳 `size`。`src` 是媒體 URL，`size` 是 `AudioPlayerSize::Small` / `::Medium` / `::Large` 之一。

Rust 形態是普通函式 `AudioPlayer(AudioPlayerProps { … })`，`#[define_props]` 讓每個欄位都有預設值（`src` 預設空字串、`size` 預設 `AudioPlayerSize::Medium`），沒有嚴格意義的必填欄位——宿主通常會顯式傳入 `src` 與 `size`。Vue 形態用 Vue 的拼寫接收同樣的欄位：`title`、`artist`、`cover` 是 Rust 讀 `Option<String>` 之處的普通字串（空字串就是兩側的「缺省」），`size` 是小寫的檔位名（`"small"` / `"medium"` / `"large"`，Rust 列舉是 `AudioPlayerSize::Small` / `::Medium` / `::Large`），而 `loop_` 在兩側都保留尾部底線——`loop` 在 Rust 是關鍵字，Vue 攜帶同樣的拼寫，讓兩個 prop 名保持同一個。

## 封面、標題與演出者

頁首列永遠渲染；它的兩半則各自有條件。`cover` 是圖片 URL，會變成固定方形盒裡的圖片元素，alt 文字取自 `title`，否則回落到字面的 `"Audio cover"`。`title` 與 `artist` 是資訊欄裡的兩行文字；各自只在存在時渲染，所以兩者皆無的播放器，會在播放控制上方顯示一條空的頁首帶，而不是完全沒有頁首。

```hikari tsx
import { HkAudioPlayer } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "8px", maxWidth: "380px" };

export default () => (
  <div style={frame}>
    <HkAudioPlayer
      src="https://example.com/audio/field-recording-01.mp3"
      title="Field recording 01"
      artist="Ada"
      cover="https://example.com/covers/field-01.png"
    />
  </div>
);
```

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

```hikari tsx
import { HkAudioPlayer } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "16px", alignItems: "flex-start", flexWrap: "wrap" as const };

export default () => (
  <div style={row}>
    <HkAudioPlayer src="https://example.com/audio/a.mp3" title="Small" size="small" />
    <HkAudioPlayer src="https://example.com/audio/b.mp3" title="Medium" size="medium" />
    <HkAudioPlayer src="https://example.com/audio/c.mp3" title="Large" size="large" />
  </div>
);
```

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

```hikari tsx
import { HkAudioPlayer } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "380px" };

export default () => (
  <div style={column}>
    <HkAudioPlayer
      src="https://example.com/audio/loop.mp3"
      title="Looping bed"
      artist="Ambience"
      autoplay
      loop_
      muted
      size="small"
    />
    <HkAudioPlayer
      src="https://example.com/audio/silent.mp3"
      title="Controls off"
      controls={false}
      class="host-audio"
      style="max-width:320px"
      size="small"
    />
  </div>
);
```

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

- **[RESOLVED 2026-12-17] Rust 側的 `loop_` 到不了屬性上。** Rust 轉譯寫的是 `r#loop: props.loop_`——裸識別字 `r#loop` 緊跟 prop 欄位 `loop_`——而樣式表兩者都不回讀。在快照真正顯示該屬性之前，把 Rust 半側的 `loop_: true` 當作未證實；需要循環的宿主應當自己持有 audio 元素。Vue 半側用宿主的方式綁定同一個開關，所以 loop 屬性只在那一側得到證實。 **Resolved**: the Rust render now writes the attribute through `boolean_attr` under the plain key `loop`, so it lands as `loop=""` when true and is omitted when false — the same presence form as Vue; pinned by `audio_boolean_attributes_use_the_presence_form`.

<!-- api:start -->
## API

### Vue

**屬性**

| 名稱 | 類型 | 預設值 | 必填 |
| --- | --- | --- | --- |
| `src` | `String` | — | ✓ |
| `title` | `String` | `""` | — |
| `artist` | `String` | `""` | — |
| `cover` | `String` | `""` | — |
| `autoplay` | `Boolean` | `false` | — |
| `controls` | `Boolean` | `true` | — |
| `loop_` | `Boolean` | `false` | — |
| `muted` | `Boolean` | `false` | — |
| `size` | `String as unknown as PropType<HkAudioPlayerSize>` | `"medium"` | — |
| `class` | `String` | `""` | — |
| `style` | `String` | `""` | — |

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

- 封面圖的 alt 文字取自 `title`，缺省時落到通用封面文案（Vue 半側是 `hikari::audioPlayer.coverAlt`，Rust 半側是英文字面量）。因此純裝飾性的封面會被讀成曲名——圖像只是裝飾時就不要傳 `cover`，或者接受這個重複的名字。

## 相關元件

- [視訊播放器](./video-player.md) —— 同一對媒體組合的視訊半件，以同樣的方式構建。

- [Canvas](./canvas.md) —— 另一個包裝單一原生元素的包裝，在兩半上鏡像（`HkCanvas` / `Canvas`）。
