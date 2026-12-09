---
title: メディアコントロールバー
icon: skip-forward
component:
  layer: layer3
  group: media-viewer
  order: 621
  vue: HkMediaControlBar
  rust: MediaControlBar
  parent: media-player
---

# MediaControlBar

- ホストがすでにメディア要素を所有していて、ファミリーの外装を求めるときにマウントします。ホストが何も所有したくないときは [MediaPlayer](./media-player.md) をマウントします。
- シークとボリュームのトラックはどちらも [MediaSlider](./media-slider.md) です。ライブラリがこれらを自分で組み立てるのは、このバーだけです。
- プレーヤーの下にないバーでも十分に役立ちます。サーバー側のストリームカーソルの上に重ねるスクラバー、あるいは「デフォルトでミュート」ポリシーのプレビュー、読み取り専用の進捗表示として使えます。

## インポート

```tsx
import { HkMediaControlBar, formatMediaTime } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // MediaControlBar, format_media_time
use hikari_components::prelude::*; // MediaControlBarProps, rsx!, VNode
```

Rust の形式はプレーンな関数 `MediaControlBar(MediaControlBarProps { … })` で、Vue のヘルパー `formatMediaTime` は `format_media_time` としてエクスポートされます。どちらも分を詰めず秒を常に 2 桁にして `mm:ss` を整形し、非有限や負の入力は `0:00` として整形します。

## トランスポートの行

行は 1 本の flex ラインです。再生ボタン（`playing` に応じて「Play」または「Pause」と名付けられます）、比率と副次の塗りを `progress / 100` と `bufferedPct / 100` とするシークトラック、`current / duration` の表示、ボリュームのグループ（ミュートボタンと `muted ? 0 : volume` の小さなトラック）、表示テキストが `{rate}x` の速度ボタン、そして `showFullscreen` のときだけフルスクリーンのトグルが並びます。すべてのコントロールはローカライズ済みの `aria-label` を持つネイティブの `<button>` で、グリフは装飾です。

```hikari tsx
import { HkMediaControlBar } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "24px", width: "520px" };

export default () => (
  <div style={column}>
    <HkMediaControlBar playing current={42} duration={180} progress={23.3} bufferedPct={60} volume={0.6} rate={1.25} />
    <HkMediaControlBar playing={false} current={0} duration={0} progress={0} bufferedPct={0} volume={1} rate={1} showFullscreen />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:24px;width:520px",
        MediaControlBar {
            playing: true,
            current: 42.0,
            duration: 180.0,
            progress: 23.3,
            buffered_pct: 60.0,
            volume: 0.6,
            rate: 1.25,
            show_fullscreen: true,
        }
        MediaControlBar {
            playing: false,
            current: 0.0,
            duration: 0.0,
            progress: 0.0,
            buffered_pct: 0.0,
            volume: 1.0,
            rate: 1.0,
        }
    }
}
```

`[D]` 2 つの形式は同じ `.hk-btn*` / `.hk-media-*` のマークアップを描画しますが、グリフデータの交換以降は同じ lucide ジオメトリを描画します。Vue は `lucide-vue-next` のノードを使い、ミラーはクレートの型付き `MdiIcon` セット（パックされた本体は lucide ジオメトリを運ぶ）を素の `span.hk-icon` の中に使い、その `<svg>` が明示的な `width`/`height` を運びます。ボタンの順序とクラス、グリフの形状、サイズは一致します。Rust の `format_media_time` は `formatMediaTime` を `0:00` の下限も含めて正確に再現します。

## 無効化、ミュート、シークの下限

シークトラックは `disabled` が設定されているか、duration が `<= 0` のときに自身を無効にします。読み込まれていないストリームはスクラブできず、長さの分からないライブストリームはスクラブできるふりをしてはいけません。ボリュームトラックは決して無効になりませんが、`muted` の間はゼロを表示するので、ミュートは記憶されたボリュームを壊さずに見えるレベルを固定します。スピーカーのグリフは `muted || volume === 0` に従います。

```hikari tsx
import { HkMediaControlBar } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "24px", width: "520px" };

export default () => (
  <div style={column}>
    <HkMediaControlBar playing current={12} duration={180} progress={6.7} bufferedPct={100} volume={0.8} rate={1} disabled />
    <HkMediaControlBar playing={false} current={0} duration={180} progress={0} bufferedPct={0} volume={0} muted rate={1} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:24px;width:520px",
        MediaControlBar {
            playing: true,
            current: 12.0,
            duration: 180.0,
            progress: 6.7,
            buffered_pct: 100.0,
            volume: 0.8,
            disabled: true,
        }
        MediaControlBar {
            playing: false,
            current: 0.0,
            duration: 180.0,
            progress: 0.0,
            volume: 0.0,
            muted: true,
        }
    }
}
```

2 つ目のバーは、Vue の「ボリュームがゼロならミュート」の規則が反対側からやってくる姿です。プレーヤーはボリュームがゼロになると `muted` を固定するので、`volume: 0` と `muted: true` は常に一緒に動き、ユーザーが見るのは打ち消し線付きのスピーカーです。

## 意図の配線

すべてのコントロールは emit するだけで、それ以外のことはしません。`togglePlay`、`seek(ratio)`、`setVolume(v)`、`toggleMute`、`cycleRate`、`toggleFullscreen` は一方向の意図です。ホストがそれらを自前の要素に適用し、次のレンダーでプロップを通じて新しい状態を戻します。これによってバーは、バーが知らないコントローラーの上でも使えるのです。

```hikari tsx
import { HkMediaControlBar } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";
import { ref } from "vue";

const wrap: CSSProperties = { display: "grid", gap: "12px", width: "520px" };
const playing = ref(false);
const volume = ref(1);
const rate = ref(1);
const last = ref("—");

function cycle(current: number): number {
  const presets = [0.5, 1, 1.25, 1.5, 2];
  return presets[(presets.indexOf(current) + 1) % presets.length] ?? 1;
}

export default () => (
  <div style={wrap}>
    <HkMediaControlBar
      playing={playing.value}
      current={0}
      duration={180}
      progress={0}
      bufferedPct={0}
      volume={volume.value}
      rate={rate.value}
      onTogglePlay={() => { playing.value = !playing.value; last.value = "play toggled"; }}
      onSeek={(ratio: number) => { last.value = `seek ${Math.round(ratio * 100)}%`; }}
      onSetVolume={(value: number) => { volume.value = value; last.value = "volume set"; }}
      onToggleMute={() => { volume.value = volume.value === 0 ? 1 : 0; }}
      onCycleRate={() => { rate.value = cycle(rate.value); }}
    />
    <p style={{ margin: 0, fontSize: "13px" }}>{last.value}</p>
  </div>
);
```

```hikari rust
rsx! {
    MediaControlBar {
        playing: true,
        current: 42.0,
        duration: 180.0,
        progress: 23.3,
        buffered_pct: 60.0,
        rate: 1.5,
        on_toggle_play: Some(event_handler(move |_unit: ()| {})),
        on_seek: Some(event_handler(move |ratio: f64| { let _ = ratio; })),
        on_cycle_rate: Some(event_handler(move |_unit: ()| {})),
    }
}
```

Rust の各ハンドラーはそれぞれ独立した `move` クロージャーで、`Some(event_handler(…))` として渡されます。バーの内部では同じ `Callback` が保存される前にリスナーごとにクローンされるため、ミラーされたプレーヤーは 1 つの意図をバーと自身の要素状態の両方へ転送でき、最初の消費側が使い切ってしまうことはありません。

**スナップショットの制約。** Rust のフェンスは与えられたプロップから 1 つの静止フレームを描画します。ハンドラーは実行されないため、上の `seek` コールバックはスナップショットでは決して発火しません。`duration: 0` で描画されたバーは無効なシークトラックを表示しますが、それはプレビューの不具合ではなく正直な静止状態です。

<!-- api:start -->
## API

### Vue

**プロップ**

| 名前 | 型 | デフォルト | 必須 |
| --- | --- | --- | --- |
| `playing` | `Boolean` | `false` | — |
| `current` | `Number` | `0` | — |
| `duration` | `Number` | `0` | — |
| `progress` | `Number` | `0` | — |
| `bufferedPct` | `Number` | `0` | — |
| `volume` | `Number` | `1` | — |
| `muted` | `Boolean` | `false` | — |
| `rate` | `Number` | `1` | — |
| `isFullscreen` | `Boolean` | `false` | — |
| `showFullscreen` | `Boolean` | `false` | — |
| `disabled` | `Boolean` | `false` | — |

**イベント**

| イベント | ペイロード |
| --- | --- |
| `togglePlay` | — |
| `seek` | `number` |
| `setVolume` | `number` |
| `toggleMute` | — |
| `cycleRate` | — |
| `toggleFullscreen` | — |

### Rust

**プロップ** — `MediaControlBar`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `playing` | `bool` | `false` | — |
| `current` | `f64` | `0.0` | Elapsed seconds (Vue: `current`). |
| `duration` | `f64` | `0.0` | Total seconds (Vue: `duration`); `<= 0` disables the seek track. |
| `progress` | `f64` | `0.0` | Seek position in percent of the duration (Vue: `progress`). |
| `buffered_pct` | `f64` | `0.0` | Buffered share in percent of the duration (Vue: `bufferedPct`). |
| `volume` | `f64` | `1.0` | Volume in `0..1` (Vue default 1). |
| `muted` | `bool` | `false` | — |
| `rate` | `f64` | `1.0` | Playback rate preset currently active (Vue default 1). |
| `is_fullscreen` | `bool` | `false` | — |
| `show_fullscreen` | `bool` | `false` | Render the fullscreen verb (Vue: `showFullscreen`, set by the video player only). |
| `disabled` | `bool` | `false` | — |
| `on_toggle_play` | `Option<EventHandler<()>>` | `None` | Vue: `togglePlay`. |
| `on_seek` | `Option<EventHandler<f64>>` | `None` | Vue: `seek` — the `0..1` ratio picked on the seek track. |
| `on_set_volume` | `Option<EventHandler<f64>>` | `None` | Vue: `setVolume` — the `0..1` volume picked on the volume track. |
| `on_toggle_mute` | `Option<EventHandler<()>>` | `None` | Vue: `toggleMute`. |
| `on_cycle_rate` | `Option<EventHandler<()>>` | `None` | Vue: `cycleRate`. |
| `on_toggle_fullscreen` | `Option<EventHandler<()>>` | `None` | Vue: `toggleFullscreen`. |

<!-- api:end -->

## アクセシビリティ

- 各ボタンはネイティブの `<button type="button">` で、アクセシブル名はローカライズ済みの `aria-label`（「Play」/「Pause」、「Mute」/「Unmute」、「Playback speed」、「Fullscreen」/「Exit fullscreen」）です。中のグリフは `aria-hidden` です。
- 両方のトラックは `role="slider"` で、`aria-valuemin="0"`、`aria-valuemax="100"`、比率から計算された `aria-valuenow` を持ち、「Seek」と「Volume」と名付けられています。`tabindex="-1"` を伴うため、ポインタでは到達できますが Tab では**到達できません**。キーボードユーザーはボタンを押せてもスクラブはできません。
- 速度ボタンの表示テキスト（`1.25x`）はアクセシブル名ではありません。ラベルはローカライズ済みの「Playback speed」なので、値ではなく動作が通知されます。スクリーンリーダーのユーザーは次のレンダーで表示から値を知ります。
- 経過/合計のテキストはプレーンなスパンで、ライブリージョンではありません。再生中は毎秒変わり、毎秒通知するとスクリーンリーダーではバーが使えなくなるからです。
- `disabled` はコントロールごとに適用されます。シークトラックは長さが不明なときに自身を無効にするので、その上のボタン行は生き続けます。読み込まれていないストリームにも再生ボタンはあります。
- フルスクリーンのボタンは `showFullscreen` が設定されたときだけ現れます。プレーヤーは動画のときだけそう設定するため、音声のバーにはキーボード操作を戸惑わせるフルスクリーンの手がかりはありません。

## 関連コンポーネント

- [MediaPlayer](./media-player.md) — 要素を所有し、両方のモードの下にこのバーを描画するシェルです。
