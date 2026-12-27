---
title: メディアプレーヤー
icon: play
component:
  layer: layer3
  group: media-viewer
  order: 620
  vue: HkMediaPlayer
  rust: MediaPlayer
---

# MediaPlayer

- トランスポートは [MediaControlBar](./media-control-bar.md) です。再生、シーク、時間、ミュート、速度、そして（動画のみ）フルスクリーンです。
- その下、シークスロットとボリュームスロットの両方にあるトラックは [MediaSlider](./media-slider.md) です。
- 音声のビジュアルは [MediaVisualizer](./media-visualizer.md) で、`type="audio"` では要素の上にマウントされ、動画ではどこにもマウントされません。

- ページでメディアを再生する必要があり、ブラウザ自身のコントロールではなくファミリーのトランスポートを使いたいときに選びます。
- サーフェスが「何かを再生する」ではなく「トラックを表示する」なら、それはプレーンなカードでありこのコンポーネントではありません。サーフェスが画像なら [HkImageViewer](./image-viewer.md) の領分です。
- プレーヤーは意図的に小さく、インタラクティブなものはすべてバーとスライダーにあります。そのため 1 つの部品を差し替えても、シェルを書き直す必要はありません。

## インポート

```tsx
import { HkMediaPlayer, MEDIA_RATES } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // MediaPlayer, MediaPlayerKind, media_player_progress_pct
use hikari_components::prelude::*; // MediaPlayerProps, rsx!, VNode
```

Vue では `src` と `type` が必須で、`poster` は任意です。`type` は `"video" | "audio"` で、`MEDIA_RATES` は速度ボタンが循環する、エクスポートされたプリセットリスト `[0.5, 1, 1.25, 1.5, 2]` です。Rust の形式はプレーンな関数 `MediaPlayer(MediaPlayerProps { … })` で、`type` は `kind: MediaPlayerKind::{Audio, Video}` になります。

## 2 つのシェルと要素

`type` がシェルを決めます。`"video"` は `poster` 付きの `<video>` を描画し（これをクリックすると再生が切り替わります）、バーにフルスクリーンの動詞を表示します。`"audio"` は素の `<audio>` の上にビジュアライザーを描画し、フルスクリーンのボタンを隠します。フルスクリーンは動画の動詞だからです。ルートは `hk-media-player` に `--audio` / `--video` の修飾子を伴い、要素がフルスクリーンの間は `is-fullscreen` も持ちます。

シェルは要素自身の `timeupdate`、`durationchange`、`loadedmetadata`、`volumechange`、`play`、`pause`、`ended` イベントを購読し、アンマウント時にそれらすべてを解除します。そのためリアクティブな状態（`playing`、`current`、`duration`、`buffered`、`volume`、`muted`）は常に推測ではなく要素の真実です。

```hikari tsx
import { HkMediaPlayer } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "24px", width: "480px" };

export default () => (
  <div style={column}>
    <HkMediaPlayer type="video" src="https://example.com/clip.mp4" poster="https://example.com/clip.png" />
    <HkMediaPlayer type="audio" src="https://example.com/recording.mp3" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:24px;width:480px",
        MediaPlayer {
            kind: MediaPlayerKind::Video,
            src: "https://example.com/clip.mp4".to_string(),
            poster: Some("https://example.com/clip.png".to_string()),
            playing: false,
            current: 0.0,
            duration: 128.0,
            buffered: 96.0,
        }
        MediaPlayer {
            kind: MediaPlayerKind::Audio,
            src: "https://example.com/recording.mp3".to_string(),
            playing: true,
            current: 42.0,
            duration: 180.0,
            buffered: 150.0,
            volume: 0.6,
            rate_index: 2,
        }
    }
}
```

`[D]` Rust はシェルのみを描画します。ホストのスタックにはメディア要素がないので、そこでは何も作成も駆動もできません。要素と再生はホストが所有して状態を流し込み、`src` と `poster` はそのホスト要素のために運ばれるだけで**描画されません**。`kind: Video` では、ホストが `stage` スロットを通じて自前のプレーヤーサーフェスをマウントし、それが Vue の `<video>` が占めるのと同じ `div.hk-media-player-video` の席に収まります。フルスクリーンも同様にホスト側です。`is_fullscreen` はプロップで、`on_toggle_fullscreen` はそれを実行するようホストに頼みます。

## 再生状態と導出される数値

バーが生の状態を受け取ることはありません。シェルが計算した 2 つの導出パーセント、`progress = current / duration * 100` と `bufferedPct = buffered / duration * 100` を受け取ります。どちらも duration がゼロか不明の間はゼロです。Rust のミラーはそれらの computed を `media_player_progress_pct` と `media_player_buffered_pct` としてエクスポートしますが、意図的な違いが 1 つあります。それらは `0..=100` にクランプされます。制御された `current` は、ホストがまだ読み直していない duration を越えて届くことがある一方、要素自身の `timeupdate` ではそれが起きないからです。

`volume` は書き込み時に `0..1` にクランプされ、ボリュームがゼロであることは**ミュートである**ことでもあります（`setVolume` は `muted` を `val === 0` に固定します）。`rate` は `MEDIA_RATES` から来て、`rateIdx` は 1 から始まるので初期の速度は `1x` です。速度ボタンはリストの長さで剰余をとりながらこれを循環します。

```hikari tsx
import { HkMediaPlayer, MEDIA_RATES } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "24px", width: "480px" };

export default () => (
  <div style={column}>
    <HkMediaPlayer type="audio" src="https://example.com/recording.mp3" />
    <p style={{ margin: 0, fontSize: "13px" }}>Speed presets: {MEDIA_RATES.join(", ")}</p>
  </div>
);
```

```hikari rust
let playable = MEDIA_PLAYER_RATES[2];
rsx! {
    div { style: "display:grid;gap:24px;width:480px",
        MediaPlayer {
            kind: MediaPlayerKind::Audio,
            src: "https://example.com/recording.mp3".to_string(),
            playing: true,
            current: 90.0,
            duration: 180.0,
            buffered: 120.0,
            volume: 0.0,
            muted: true,
            rate_index: 2,
        }
        p { style: "margin:0;font-size:13px", "Rate at index 2: ", {playable.to_string()} }
    }
}
```

上の音声カードは半分再生済みで、ミュートされ、1.25× のトラックです。実際の `volumechange` と `timeupdate` の組が渡す状態です。`MEDIA_PLAYER_RATES` は同じプリセットリストの Rust 側の綴りです。

## 意図を配線し直す

シェルは自分自身の意図をローカルに実行します。要素を再生・一時停止し、`currentTime` を書いてシークし、ボリュームと速度を要素に適用し、ルートでフルスクリーンを切り替えます。バーの 6 つのイベントはそれらのローカルハンドラーに直接配線され、プレーヤー自身は emit を宣言しません。再生に反応する必要があるホストは、自前の ref を通じて届く要素を観察します。このコンポーネントではありません。

```hikari tsx
import { HkMediaPlayer } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";
import { ref } from "vue";

const wrap: CSSProperties = { display: "grid", gap: "12px", width: "480px" };
const src = ref("https://example.com/recording.mp3");

export default () => (
  <div style={wrap}>
    <HkMediaPlayer type="audio" src={src.value} />
    <div style={{ display: "flex", gap: "8px" }}>
      <button type="button" onClick={() => { src.value = "https://example.com/recording-2.mp3"; }}>
        Load another track
      </button>
    </div>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;width:480px",
        MediaPlayer {
            kind: MediaPlayerKind::Audio,
            src: "https://example.com/recording.mp3".to_string(),
            playing: false,
            current: 0.0,
            duration: 0.0,
            on_toggle_play: Some(event_handler(move |_unit: ()| {})),
            on_seek: Some(event_handler(move |ratio: f64| { let _ = ratio; })),
        }
    }
}
```

Rust の組は制御された契約を示します。Vue がローカルに実行するすべての意図が、ここではコールバックです（`on_toggle_play`、`on_seek`、`on_set_volume`、`on_toggle_mute`、`on_cycle_rate`、`on_toggle_fullscreen`）。実際の仕事はホストが行います。`duration` より小さい制御された `current` と埋まった `buffered` があれば、シークバーは再生済みの塗りとバッファ済みのレーンを同時に表示します。スナップショットは与えられたハンドラーのどれも実行しません。

**スナップショットの制約。** Rust のフェンスは 1 つの静止フレームを描画します。トランスポートはプロップが運ぶ数値（`0:42 / 3:00`）を表示し、シークバーは `duration` がゼロのときは無効になり、その背後にメディア要素は存在しません。これは意図された契約であり、壊れたプレビューではありません。ミラーはプロップに対する純粋な関数です。

## 公開される時計・シーク・フレーム取得

インスタンスは区間 / フレーム注釈の土台となる面を公開します。

- `currentTime` と `duration`——ライブの時計（秒）；
- `seekTo(time)`——絶対シーク。尺に挟まれます；
- `captureFrame()`——動画のみ：現在のフレームを要素の固有サイズで canvas に描き、PNG blob を返します（フレーム注釈が描かれる「元画像」）。音声には描くものがなく `null` を返します。CORS のないクロスオリジン動画では canvas が汚染され、promise はブラウザの SecurityError で**拒否**されます——捕捉してください。
- `media` と `playing` —— 生のメディア要素（ファミリーがラップしない部分向け）とライブの再生状態。

```hikari tsx
import { HkMediaPlayer } from "@celestia-island/hikari";
import { ref } from "vue";

/** What a frame annotation needs from the player. */
type SegmentSurface = {
  seekTo(t: number): void;
  captureFrame(): Promise<Blob | null>;
};

export default () => {
  const player = ref<SegmentSurface | null>(null);
  const frame = ref<Blob | null>(null);
  const annotateThisFrame = async () => {
    frame.value = await player.value?.captureFrame() ?? null;
  };
  return (
    <div>
      <HkMediaPlayer ref={player} src="/clip.mp4" type="video" />
      <button type="button" onClick={annotateThisFrame}>
        {frame.value ? "Frame grabbed" : "Grab this frame"}
      </button>
    </div>
  );
};
```

フレーム注釈に生の `<video>` は不要です。プレーヤーが画像を渡し、区間は [MediaSlider](./media-slider.md) のレンジ形態に乗ります。

<!-- api:start -->
## API

### Vue

**プロップ**

| 名前 | 型 | デフォルト | 必須 |
| --- | --- | --- | --- |
| `src` | `String` | — | ✓ |
| `type` | `String as PropType<MediaKind>` | — | ✓ |
| `poster` | `String` | `undefined` | — |

### Rust

**プロップ** — `MediaPlayer`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `kind` | `MediaPlayerKind` | `MediaPlayerKind::Audio` | Which shell to render (Vue: `type`, required there). |
| `src` | `String` | `""` | Media source, carried for the host's media element (not rendered). |
| `poster` | `Option<String>` | `None` | Poster image, carried for the host's media element (not rendered). |
| `playing` | `bool` | `false` | Whether playback is running (Vue: internal `playing`). |
| `current` | `f64` | `0.0` | Elapsed seconds (Vue: internal `current`). |
| `duration` | `f64` | `0.0` | Total seconds (Vue: internal `duration`). |
| `buffered` | `f64` | `0.0` | Buffered seconds (Vue: internal `buffered`). |
| `volume` | `f64` | `1.0` | Volume in `0..1` (Vue initialises it from the element, `1` before load). |
| `muted` | `bool` | `false` | — |
| `rate_index` | `usize` | `1` | Index into `MEDIA_PLAYER_RATES` (Vue: internal `rateIdx`, starts at 1 so the initial rate is `1x`). |
| `is_fullscreen` | `bool` | `false` | — |
| `spectrum` | `Vec<u8>` | `[]` | Frequency-bin frame for the audio visualizer (Vue: the analyser's `getByteFrequencyData` bytes; empty = not playing). |
| `stage` | `Option<Element>` | `None` | Host media surface for the video shell (see the file header deltas). |
| `class` | `String` | `""` | Vue attribute fallthrough onto the root `<div>`. |
| `on_toggle_play` | `Option<EventHandler<()>>` | `None` | Vue: `togglePlay` — the host starts/stops its element. |
| `on_seek` | `Option<EventHandler<f64>>` | `None` | Vue: `seekToRatio` — `0..1` across the duration. |
| `on_set_volume` | `Option<EventHandler<f64>>` | `None` | Vue: `setVolume` — `0..1`. |
| `on_toggle_mute` | `Option<EventHandler<()>>` | `None` | Vue: `toggleMute`. |
| `on_cycle_rate` | `Option<EventHandler<()>>` | `None` | Vue: `cycleRate` — the host advances `rate_index`. |
| `on_toggle_fullscreen` | `Option<EventHandler<()>>` | `None` | Vue: `toggleFullscreen`. |

<!-- api:end -->

## アクセシビリティ

- トランスポートのコントロールはすべてネイティブの `<button>` です。再生/一時停止とミュートのボタンは、状態に応じて変化するローカライズ済みの `aria-label`（「Play」/「Pause」、「Mute」/「Unmute」）を持ち、グリフは装飾です。ラベルが名前のすべてです。
- 両方のトラックは `role="slider"` で、`aria-valuemin="0"`、`aria-valuemax="100"`、比率から設定される `aria-valuenow` と `aria-label`（「Seek」「Volume」）を持ちます。`tabindex="-1"` 付きで描画されるため、Tab 順には**入りません**。ドラッグはポインタまたはタッチのジェスチャーで、キーボードユーザーは矢印キーでスクラブできません。キーボードによるシークが必要なホストは、自前のコントロールから要素を駆動します。
- シークトラックは duration がゼロのとき、またはバーが `disabled` のときに自身を無効にするので、読み込まれていないストリームをスクラブすることはできません。ミュートボタンが反映するのは、ネイティブ要素自身のボリュームとミュート状態です。
- 経過時間の表示はプレーンなテキスト（「0:42 / 3:00」）で、ライブリージョンではありません。1 秒進むたびにスクリーンリーダーが邪魔されず、位置のプログラム的な情報源はスライダーの `aria-valuenow` です。
- 音声のビジュアライザーは代替テキストもロールも持たない `canvas` です。ユーザーが必要とする情報を運ばないため、アクセシビリティツリーに現れないのが正しい挙動です。
- フルスクリーンのボタンは `type="video"` のときだけ存在します。音声プレーヤーには告知すべきフルスクリーンの動詞がないからです。

## 関連コンポーネント

- [MediaControlBar](./media-control-bar.md) — このシェルが両方のシェルの下部に描画するトランスポートです。
