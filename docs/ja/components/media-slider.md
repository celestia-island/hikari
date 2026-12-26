---
title: メディアスライダー
icon: audio-lines
component:
  layer: layer3
  group: media-viewer
  order: 622
  vue: HkMediaSlider
  rust: MediaSlider
  parent: media-player
---

# MediaSlider

- 値が時刻上の位置やレベルであり、視覚的な文法をプレーヤーに合わせたいときは、これを直接使ってください。サーバー側のストリームカーソルの上に重ねるスクラバー、固定比率でのプレビュー、読み取り専用の塗りなどです。
- フォームのラベルとキーボードの矢印操作を備えた汎用の数値スライダーには、ライブラリ独自のスライダーがあります。このトラックはメディア向けに調整されています。ラベルの行も目盛りもなく、12px のつまみを中心としたレールのジオメトリを持ちます。
- これを組み立てるバーは [MediaControlBar](./media-control-bar.md) で、音声プレーヤーの上に載るビジュアライザーは [MediaVisualizer](./media-visualizer.md) です。

## インポート

```tsx
import { HkMediaSlider } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // MediaSlider, MediaSliderSize
use hikari_components::prelude::*; // MediaSliderProps, rsx!, VNode
```

Vue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。VVue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。uVue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。eVue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。 Vue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。でVue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。はVue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。 Vue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。`Vue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。rVue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。aVue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。tVue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。iVue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。oVue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。`Vue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。 Vue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。がVue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。必Vue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。須Vue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。でVue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。、Vue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。`Vue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。bVue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。uVue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。fVue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。fVue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。eVue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。rVue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。eVue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。dVue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。`Vue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。、Vue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。`Vue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。dVue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。iVue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。sVue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。aVue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。bVue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。lVue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。eVue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。dVue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。`Vue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。、Vue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。`Vue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。aVue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。rVue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。iVue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。aVue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。LVue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。aVue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。bVue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。eVue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。lVue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。`Vue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。、Vue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。`Vue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。sVue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。iVue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。zVue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。eVue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。`Vue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。 Vue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。はVue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。任Vue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。意Vue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。でVue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。すVue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。。Vue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。RVue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。uVue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。sVue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。tVue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。 Vue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。のVue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。形Vue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。式Vue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。はVue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。プVue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。レVue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。ーVue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。ンVue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。なVue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。関Vue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。数Vue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。 Vue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。`Vue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。MVue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。eVue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。dVue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。iVue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。aVue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。SVue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。lVue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。iVue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。dVue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。eVue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。rVue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。(Vue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。MVue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。eVue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。dVue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。iVue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。aVue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。SVue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。lVue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。iVue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。dVue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。eVue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。rVue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。PVue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。rVue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。oVue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。pVue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。sVue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。 Vue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。{Vue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。 Vue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。…Vue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。 Vue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。}Vue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。)Vue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。`Vue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。 Vue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。でVue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。、Vue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。`Vue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。sVue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。iVue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。zVue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。eVue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。`Vue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。 Vue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。はVue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。 Vue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。`Vue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。MVue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。eVue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。dVue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。iVue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。aVue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。SVue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。lVue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。iVue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。dVue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。eVue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。rVue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。SVue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。iVue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。zVue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。eVue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。:Vue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。:Vue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。{Vue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。MVue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。dVue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。,Vue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。 Vue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。SVue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。mVue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。}Vue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。`Vue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。（Vue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。mVue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。dVue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。 Vue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。がVue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。デVue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。フVue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。ォVue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。ルVue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。トVue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。）Vue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。、Vue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。`Vue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。rVue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。aVue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。tVue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。iVue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。oVue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。`Vue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。 Vue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。のVue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。デVue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。フVue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。ォVue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。ルVue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。トVue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。はVue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。 Vue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。`Vue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。0Vue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。.Vue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。0Vue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。`Vue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。 Vue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。でVue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。すVue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。。Vue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。RVue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。uVue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。sVue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。tVue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。 Vue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。のVue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。プVue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。ロVue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。ッVue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。プVue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。はVue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。すVue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。べVue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。てVue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。引Vue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。数Vue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。なVue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。しVue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。でVue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。構Vue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。築Vue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。でVue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。きVue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。なVue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。けVue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。れVue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。ばVue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。なVue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。らVue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。なVue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。いVue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。かVue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。らVue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。でVue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。すVue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。。Vue は `ratio` を必須とし、`ratioEnd`、`buffered`、`disabled`、`ariaLabel`、`size` は任意です。

## レールと 2 つの塗り

描画可能なレールは両端がつまみの半径だけ内側に寄ります（6px です。つまみはどのサイズでも 12px だからです）。インラインの `--hk-media-slider-rail-inset` 変数を通じて行われます。これによって 0 や 1 にあるつまみがレールからはみ出さず**レールの端の上**に静止します。塗りとバッファも両端がレールの丸い端に揃うカプセル形です。

塗りとバッファのレーンは `calc(F% - Npx)` として、つまみは `calc(F% ± Npx)` として描画されます。`inset + (100% - 2·inset)·f` の線形な展開で、レイアウトの読み取りなしにジオメトリを正確に保ちます。

```hikari tsx
import { HkMediaSlider } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "24px", width: "420px" };

export default () => (
  <div style={column}>
    <HkMediaSlider ratio={0.42} buffered={0.6} ariaLabel="Seek" />
    <HkMediaSlider ratio={0.42} ariaLabel="Seek" />
    <HkMediaSlider ratio={1} ariaLabel="Seek" />
    <HkMediaSlider ratio={0} ariaLabel="Seek" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:24px;width:420px",
        MediaSlider { ratio: 0.42, buffered: 0.6, aria_label: Some("Seek".to_string()) }
        MediaSlider { ratio: 0.42, aria_label: Some("Seek".to_string()) }
        MediaSlider { ratio: 1.0, aria_label: Some("Seek".to_string()) }
        MediaSlider { ratio: 0.0, aria_label: Some("Seek".to_string()) }
    }
}
```

上の 4 つのトラックは両端と中間の 1 点を表します。バッファ済みかつ再生済み、再生済みのみ、終端で静止、先端で静止です。レンダリング時にクランプは行われません。Vue は `ratio * 100`% をそのまま描画し、クランプはポインタ経路とそれを所有するプレーヤーに任せます。そのため `0..1` の範囲外の比率は、このコンポーネントではなく呼び出し側が直す必要があります。

## サイズ、無効化、アクセシブルな値

`size` は `"md"`（シークバーの高さ）または `"sm"`（ボリュームラダーの高さ）で、ルートの `data-size` として現れ、残りはスタイルシートが行います。`disabled` は `is-disabled` を加え、すべてのポインタハンドラーを不活性にします。`ariaLabel` はトラックを名付け（バーは「Seek」または「Volume」を渡します）、値は常にパーセントとして公開されます。`aria-valuenow` は `aria-valuemin="0"` と `aria-valuemax="100"` の間の `Math.round(ratio * 100)` です。

```hikari tsx
import { HkMediaSlider } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "24px", width: "420px" };

export default () => (
  <div style={column}>
    <HkMediaSlider ratio={0.35} size="md" ariaLabel="Seek" />
    <HkMediaSlider ratio={0.35} size="sm" ariaLabel="Volume" />
    <HkMediaSlider ratio={0.35} disabled ariaLabel="Seek" />
    <HkMediaSlider ratio={0.5} ariaLabel="Stream position" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:24px;width:420px",
        MediaSlider { ratio: 0.35, size: MediaSliderSize::Md, aria_label: Some("Seek".to_string()) }
        MediaSlider { ratio: 0.35, size: MediaSliderSize::Sm, aria_label: Some("Volume".to_string()) }
        MediaSlider { ratio: 0.35, disabled: true, aria_label: Some("Seek".to_string()) }
        MediaSlider { ratio: 0.5, instance_key: "stream-position".to_string(), aria_label: Some("Stream position".to_string()) }
    }
}
```

`[D]` Rust のトラックは Vue にはないプロップを 1 つ加えます。`instance_key` はドラッグをモジュールレベルのセットに登録するので、1 つのページ上の 2 つのスライダーがドラッグを共有することはありません。シークのドラッグがボリュームバーの上を滑っても、ボリュームの比率を emit してはいけないからです。Vue では各インスタンスがクロージャの中に独自のフラグを持つため、これは不要です。

## ドラッグと、ポインタが行ける場所

Vue は押下時にポインタをキャプチャし、`window` 上で `pointermove` / `pointerup` / `pointercancel` を追跡するので、トラックを離れるドラッグもリリースまで emit し続けます。ミラーはルートに**マウス**ファミリー（`mousedown` / `mousemove` / `mouseup`）をバインドします。そちらのコンポーネントは window のリスナーを所有できないからです。その結果は隠さずに明記します。トラックを離れるドラッグはポインタが戻るまで emit を止め、トラック外でのリリースはボタンの状態から復帰し（`buttons == 0` でドラッグが終わります）、タッチスクリーンでは `mousemove` のシーケンスが発生しないため**タッチでのドラッグは使えません**。タップは引き続きシークできます。

得られる比率は、要素の幅の比率ではなく、計測されたレールから計算されます。Vue では `ratioFrom(clientX)`、Rust では `media_slider_ratio_from_pointer` で、どちらも `0..1` にクランプし、退化したレールに対しては位置を捏造せず現在値（Vue）または何も返さない（Rust）のどちらかになります。

```hikari tsx
import { HkMediaSlider } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";
import { ref } from "vue";

const wrap: CSSProperties = { display: "grid", gap: "12px", width: "420px" };
const position = ref(0.25);

export default () => (
  <div style={wrap}>
    <HkMediaSlider
      ratio={position.value}
      buffered={0.8}
      ariaLabel="Stream position"
      onUpdate:ratio={(ratio: number) => { position.value = ratio; }}
    />
    <p style={{ margin: 0, fontSize: "13px" }}>{Math.round(position.value * 100)}%</p>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;width:420px",
        MediaSlider {
            instance_key: "stream-position".to_string(),
            ratio: 0.25,
            buffered: 0.8,
            aria_label: Some("Stream position".to_string()),
            on_update_ratio: Some(event_handler(move |ratio: f64| { let _ = ratio; })),
        }
        p { style: "margin:0;font-size:13px", "25%" }
    }
}
```

`update:ratio` は押下そのもので発火し、その後はドラッグ中に継続的に発火するので、ホストはライブにスクラブできます。`ratio` はどちらの形式でも制御されます。スライダーが自分の塗りを動かすことはなく、比率を報告してホストがそれを書き戻します。Rust の組の上の `on_update_ratio` がインタラクションの契約のすべてであるのも、これが理由です。

**スナップショットの制約。** Rust のフェンスは渡された比率の静止フレームを描画して何も実行しません。上の組の `on_update_ratio` クロージャーは決して呼ばれず、スナップショットは進行中のドラッグを表示できません。

## レンジ形態：区間を挟む二つのつまみ

`ratioEnd` を渡すとトラックがレンジになります。薄い選択帯がフィルに代わり、`ratio` と `ratioEnd` の位置にフォーカス可能なつまみ（「開始」「終了」）が二つ現れます。つまみをドラッグしても他方を越えることはなく、開始は終了に、終了は開始で止まります。トラックを押すと近い方の端を掴みます。矢印キーはフォーカス中の端を 5%（Shift で 1%）動かします。`ratioEnd` を渡さなければ、上の単一つまみの契約はそのままです。

```hikari tsx
import { HkMediaSlider } from "@celestia-island/hikari";
import { ref } from "vue";

export default () => {
  const from = ref(0.2);
  const to = ref(0.8);
  return (
    <div style={{ width: 320 }}>
      <HkMediaSlider
        ratio={from.value}
        ratioEnd={to.value}
        ariaLabel="Segment"
        onUpdate:ratio={(v) => (from.value = v)}
        onUpdate:ratioEnd={(v) => (to.value = v)}
      />
    </div>
  );
};
```

メディア区間（注釈付きの `from–to`）はこの形に乗ります。両端の読み込み先となる時計は [MediaPlayer](./media-player.md) が公開しています。

<!-- api:start -->
## API

### Vue

**プロップ**

| 名前 | 型 | デフォルト | 必須 |
| --- | --- | --- | --- |
| `ratio` | `Number` | — | ✓ |
| `ratioEnd` | `Number` | `undefined` | — |
| `buffered` | `Number` | `0` | — |
| `disabled` | `Boolean` | `false` | — |
| `ariaLabel` | `String` | `undefined` | — |
| `size` | <code>String as () =&gt; "md" &#124; "sm"</code> | `"md"` | — |

**イベント**

| イベント | ペイロード |
| --- | --- |
| `update:ratio` | `number` |
| `update:ratioEnd` | `number` |

### Rust

**プロップ** — `MediaSlider`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `instance_key` | `String` | `""` | Registry slot for the drag flag — one entry per slider instance (see the module header's state contract). |
| `ratio` | `f64` | `0.0` | Controlled position across the track, `0..1` (required upstream; `0.0` here because Rust props need a `Default`). |
| `buffered` | `f64` | `0.0` | Secondary (buffered) fill behind the played fill, `0..1`; the bar is only rendered above zero, exactly like Vue. |
| `ratio_end` | `Option<f64>` | `None` | The end of a selected range; `Some` turns the track into the range form (two thumbs and a selection band instead of the fill), exactly like Vue's `ratioEnd`. |
| `disabled` | `bool` | `false` | — |
| `aria_label` | `Option<String>` | `None` | `aria-label` (Vue: `ariaLabel`); omitted when `None`. |
| `size` | `MediaSliderSize` | `MediaSliderSize::Md` | — |
| `class` | `String` | `""` | Vue attribute fallthrough onto the root `<div>`: the control bar's `.hk-media-controls-seek` / `.hk-media-controls-vol` hooks ride here. |
| `on_update_ratio` | `Option<EventHandler<f64>>` | `None` | Emitted continuously while dragging (Vue: `update:ratio`). |
| `on_update_ratio_end` | `Option<EventHandler<f64>>` | `None` | Emitted while the END thumb of a range moves (Vue: `update:ratioEnd`). |

<!-- api:end -->

## アクセシビリティ

- ルートは `role="slider"` で、`aria-valuemin="0"`、`aria-valuemax="100"`、比率から導かれた `aria-valuenow` を持ち、`ariaLabel` が渡されればそれで名付けられ、そうでなければ名前を持ちません。ラベルは必ず渡してください。
- 単一トラックの `tabindex` は `-1` です。トラックはポインタ用のサーフェスであり、Tab の停止点では**なく**、矢印キーによるステップもありません。レンジ形態では二つのつまみが Tab の停止点（`tabindex="0"`、`role="slider"`）となり、矢印キーを受け付けます。キーボードユーザーはそれ以外、所有するバーのボタンやホスト自身のコントロールから同じ意図に達します。
- `disabled` は `is-disabled` クラスと不活性なハンドラーで表現されます。`div` にはネイティブの無効状態がなく、コンポーネントは `aria-disabled` も設定しないため、スクリーンリーダーはトラックを有効として聞きます。トラックを無効にするホストは、その隣で理由も説明してください。
- バッファのレーンは装飾です。テキストもロールもアクセシブル名も持たないので、スクリーンリーダーが聞くのは再生位置だけです。それはユーザーが操作する位置そのものです。
- つまみはスタイルシートが描画する `aria-hidden` の装飾です。ユーザーが聞く値は、ピクセルのジオメトリではなく `aria-valuenow` のパーセントです。

## 関連コンポーネント

- [MediaControlBar](./media-control-bar.md) — このトラックをシークバーとして、またボリュームラダーとして 2 回マウントするトランスポートです。
