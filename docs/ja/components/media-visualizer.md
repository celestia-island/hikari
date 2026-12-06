---
title: メディアビジュアライザー
icon: audio-waveform
component:
  layer: layer3
  group: media-viewer
  order: 623
  vue: HkMediaVisualizer
  rust: MediaVisualizer
  parent: media-player
---

# MediaVisualizer

- メディア要素の ref を指せば、あとは自分で配線します。WebAudio のソースは要素ごとに 1 回だけ遅延生成され、描画ループは独自の `requestAnimationFrame` ではなく hikari の共有フレームバスに乗ります。
- 想定されたホストはプレーヤーです。ホストが `<audio>` 要素を所有し、トランスポートなしでビジュアルだけを求める場合は単体でマウントしてください。その場合は [MediaControlBar](./media-control-bar.md) が別個の外装です。
- 静止した波形画像はこのコンポーネントではありません。これはライブのアナライザーで、何も再生していないときは語ることがありません。

## インポート

```tsx
import { HkMediaVisualizer } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // MediaVisualizer, media_visualizer_bin_count
use hikari_components::prelude::*; // MediaVisualizerProps, rsx!, VNode
```

Vue はプロップを 1 つ、`mediaRef` を必須とします。これは要素ではなく `Ref<HTMLMediaElement | null>` です。Rust の形式はプレーンな関数 `MediaVisualizer(MediaVisualizerProps { … })` で、唯一のデータプロップは `levels: Vec<u8>`、周波数ビンあたり 1 バイトです。

## キャンバスとアナライザー

Vue ではコンポーネントが単一の `<canvas class="hk-media-visualizer">` を描画します。要素の `play` イベントで `AudioContext`、`fftSize = 128` の `AnalyserNode`、与えられた要素からの `MediaElementAudioSourceNode` を作成（または再利用）し、停止した context を再開し、バッキングストアを `clientWidth * 2` に合わせ、`fillRect` で描画します。ビンごとに 1 本のバー、高さは `v * h * 0.85`、色相は `200` から `280` へ掃引し、バーの間には 1 デバイスピクセルの溝を空けます。`pause` と `ended` でループを止め、アンマウント時にソースとアナライザーを切断し context を閉じます。

その連鎖のどこかで失敗した場合（`AudioContext` がない、context が再開を拒む、アナライザーの生成が例外を投げる）は握りつぶされ、コンポーネントは単に何も描画しません。ビジュアルが再生を壊すことは決して許されません。

```hikari tsx
import { HkMediaVisualizer } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";
import { ref, type Ref } from "vue";

const wrap: CSSProperties = { display: "grid", gap: "12px", width: "420px" };
const media: Ref<HTMLAudioElement | null> = ref(null);

export default () => (
  <div style={wrap}>
    <HkMediaVisualizer mediaRef={media} />
    <audio ref={media} src="https://example.com/recording.mp3" controls />
  </div>
);
```

```hikari rust
let levels: Vec<u8> = (0..16).map(|i| (i * 16) as u8).collect();
rsx! {
    div { style: "display:grid;gap:12px;width:420px",
        MediaVisualizer { levels }
        p { style: "margin:0;font-size:13px", "16 bins" }
    }
}
```

`[D]` Rust のミラーはキャンバスを再現できません。ホストのスタックには `AudioContext` もアナライザーも 2D コンテキストもなく、そちらのコンポーネントはフレームの購読を所有できないからです。そのためアナライザーとループはホスト側にとどまり、ミラーは**バイトフレーム**を制御されたプロップとして受け取ります。`getByteFrequencyData` が描画ループに渡したであろうもの、そのままです。各ビンは絶対配置の `div[data-el="bar"]` になり、`fillRect` が使ったのと同じジオメトリを運びます。ボックスはインラインで `position: relative; overflow: hidden` を得るので、スタイルシートの角丸がバーを引き続きクリップします。

## フレーム、ビン、停止状態

`levels` は `frequencyBinCount` バイトです。デフォルトの `fftSize` 128 なら 64 で、`media_visualizer_bin_count(128)` が返し、`MEDIA_VISUALIZER_FFT_SIZE` が名付ける値です。レベル 255 はボックスの 85% の高さのバー、0 はベースライン上の平らなバーです。色相はビンのインデックスだけに依存するので、掃引はどのフレームでも同じ形になります。

空の `levels` は停止状態です。ボックスはバーなしで描画され、Vue でクリアされたキャンバスが見せるのと同じです。

```hikari rust
let frame: Vec<u8> = vec![0, 64, 128, 200, 255, 255, 200, 128, 64, 0];
let bins = media_visualizer_bin_count(MEDIA_VISUALIZER_FFT_SIZE);
rsx! {
    div { style: "display:grid;gap:12px;width:420px",
        MediaVisualizer { levels: frame }
        MediaVisualizer { levels: Vec::new() }
        p { style: "margin:0;font-size:13px", {format!("frequencyBinCount for fftSize 128: {bins}")} }
    }
}
```

1 つ目のボックスは実際のスペクトラムらしい形（上昇、フラットな頂部、下降）のフレームで、2 つ目はその隣の停止状態です。どちらも何も実行しません。数値が入力のすべてです。

## サイズとフレームループ

Vue はキャンバス自身のジオメトリを所有します。開始のたびに `clientWidth` を測り、バッキングストアのために 2 倍にします。これで HiDPI 画面上でもバーが鮮明に保たれます。またアニメーションバスのライフサイクルを共有するので、バスがアイドルになればこの描画ループも一緒に止まり、停止中やスクロールで画面外に出たプレーヤーは何もコストをかけません。Rust のボックスにはバッキングストアもループもなく、`fft_size` は公開定数とビン数ヘルパーとしてだけ残ります。

```hikari tsx
import { HkMediaVisualizer } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";
import { ref, type Ref } from "vue";

const column: CSSProperties = { display: "grid", gap: "24px", width: "420px" };
const first: Ref<HTMLAudioElement | null> = ref(null);
const second: Ref<HTMLAudioElement | null> = ref(null);

export default () => (
  <div style={column}>
    <div style={{ display: "grid", gap: "8px" }}>
      <HkMediaVisualizer mediaRef={first} />
      <audio ref={first} src="https://example.com/short.mp3" controls />
    </div>
    <div style={{ display: "grid", gap: "8px" }}>
      <HkMediaVisualizer mediaRef={second} />
      <audio ref={second} src="https://example.com/full.mp3" controls />
    </div>
  </div>
);
```

```hikari rust
let playing = vec![12, 40, 96, 160, 220, 255, 210, 150, 90, 44, 20, 8];
let quiet = vec![4, 6, 5, 9, 7, 5, 6, 4];
rsx! {
    div { style: "display:grid;gap:24px;width:420px",
        div { style: "display:grid;gap:8px",
            MediaVisualizer { levels: playing }
        }
        div { style: "display:grid;gap:8px",
            MediaVisualizer { levels: quiet }
        }
    }
}
```

Vue ではそれぞれ自分の要素に結び付き、Rust ではそれぞれ自分のフレームを渡される 2 つのビジュアライザーです。ソースノードは**要素ごとに** 1 回だけ作成されるので、1 つのページが 1 つの要素の音声を別のアナライザーに付け替えることはありません。静かなフレームの上の大きなフレームはホスト自身のサンプリングです。ミラーはフレームに対する純粋な関数であり、サンプリングレートと同じくらいサンプリングされた値もホストが所有します。**スナップショットの制約。** Rust のフェンスは 1 フレームの静止フレームを描画し、アニメーションも背後のアナライザーもなく、スナップショットの中では何もハンドラーを実行しません。それは欠けている機能ではなく契約です。

<!-- api:start -->
## API

### Vue

**プロップ**

| 名前 | 型 | デフォルト | 必須 |
| --- | --- | --- | --- |
| `mediaRef` | <code>Object as PropType&lt;Ref&lt;HTMLMediaElement &#124; null&gt;&gt;</code> | — | ✓ |

### Rust

**プロップ** — `MediaVisualizer`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `levels` | `Vec<u8>` | `[]` | One byte per frequency bin, `0..=255` (Vue: the analyser's `getByteFrequencyData` frame). |
| `class` | `String` | `""` | Vue attribute fallthrough onto the root box. |

<!-- api:end -->

## アクセシビリティ

- ビジュアルはどちらの形式でも装飾です。Vue の `<canvas>` には代替テキストもロールも `aria-label` もなく、ミラーのバーボックスは空の子を持つプレーンな `div` です。スペクトラムについて何も通知されません。それがユーザーのできることを変えることはないからです。
- インタラクティブな部分を持ちません。フォーカスも Tab の停止点もポインタのターゲットもありません。バーが見えないユーザーが失うのは装飾であり情報ではありません。経過時間と再生状態は [MediaControlBar](./media-control-bar.md) にあります。
- バーは視覚的な隙間だけでなく `calc(… - 1px)` の溝で間隔を空けるので、強制カラーモードや高倍率ズームでもチャートは読みやすく保たれます。そこでは色相の掃引はビンごとに 1 色に平坦化されます。
- 動きの抑制の設定は描画内容だけが尊重します。何も再生していないときボックスは空です。静的フレームをサンプリングするホストは、それをフレームレートで再レンダリングするのを避けてください。絶えず再描画される装飾的なチャートは、動きに敏感なユーザーにとってノイズだからです。

## 関連コンポーネント

- [MediaPlayer](./media-player.md) — 音声再生のためにこのビジュアルを自身のメディア要素に結び付けるシェルです。
