---
title: オーディオプレーヤー
icon: music
component:
  layer: layer3
  group: media-viewer
  order: 160
  vue: HkAudioPlayer
  rust: AudioPlayer
---

# オーディオプレーヤー

Vue の `HkAudioPlayer` と Rust の `AudioPlayer` は、クレート境界の両側にある同じコンポーネントです。任意のカバー画像の脇に任意のタイトルとアーティストを置き、その下にブラウザー自身のコントロールを持つネイティブの HTML5 audio 要素を敷くメディアカードで、ページに「ここに曲がある」を示す最小のものです。プロップの表面は両半分で同じ 11 フィールド（`src`、`title`、`artist`、`cover`、`autoplay`、`controls`、`loop_`、`muted`、`size`、`class`、`style`）で、どちらの半分もトランスポートを所有しません。再生、シーク、音量、経過時間はライブラリのものではなくブラウザーのものです。

- プレーヤー全体が 1 つの audio 要素です。再生操作、シーク、音量、経過時間はライブラリのものではなくブラウザーのものです。カスタムのトランスポートバー（スクラバー、波形、音量のラダー）が必要なページでは、素の audio 要素を囲むホストのマークアップであり、このコンポーネントのプロップではありません。
- リストの項目として描画される曲（カバー、タイトル、再生時間を持つ行）はリストの行であって、このカードではありません。Vue 側の静止画像ファミリーは [ImagePreview](./image-preview.md)（読み込みとエラーの状態を持つタイル）と [ImageLightbox](./image-lightbox.md)（全ウィンドウ表示）を参照してください。
- 両半分に出荷されている素のキャンバス要素は [Canvas](./canvas.md) です。2 つは「ネイティブ要素を包む」という同じ姿勢を共有しています。

## インポート

```tsx
import { HkAudioPlayer } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // AudioPlayer, AudioPlayerSize
use hikari_components::prelude::*; // AudioPlayerProps, rsx!, VNode
```

`AudioPlayer` は通常の関数 `AudioPlayer(AudioPlayerProps { … })` で、`rsx!` の中では要素形式 `AudioPlayer { … }` になります。`#[define_props]` はすべてのフィールドに既定値を与えます（`src` は空文字列、`size` は `AudioPlayerSize::Medium`。下の API 表のとおり）。厳密には必須フィールドはありません。実際にはホストは必ず `src` を明示的に渡し（空文字列では何も再生できません）、たいてい `size` も渡します。`src` はメディアの URL で、`size` は `AudioPlayerSize::Small` / `::Medium` / `::Large` のいずれかです。

Rust の形は通常の関数 `AudioPlayer(AudioPlayerProps { … })` で、`#[define_props]` によりすべてのフィールドに既定値があります（`src` は空文字列、`size` は `AudioPlayerSize::Medium`）。厳密な意味での必須フィールドはなく、ホストはたいてい `src` と `size` を明示的に渡します。Vue の形は同じフィールドを Vue のつづりで受けます。`title`、`artist`、`cover` は Rust が `Option<String>` を読むところの素の文字列で（空文字列が両半分の「不在」です）、`size` は小文字の段名（`"small"` / `"medium"` / `"large"`。Rust の列挙は `AudioPlayerSize::Small` / `::Medium` / `::Large`）、そして `loop_` は両半分で末尾アンダースコアを保ちます。`loop` は Rust のキーワードで、Vue が同じつづりを運ぶことで 2 つのプロップ名がひとつのままになります。

## カバー、タイトル、アーティスト

ヘッダーの行は常に描画され、その 2 つの半分はそれぞれ条件付きです。`cover` は画像の URL で、固定の正方形の箱の中の画像要素になり、alt テキストは `title` から取り、なければ文字どおり `"Audio cover"` になります。`title` と `artist` は情報列の 2 つのテキスト行で、それぞれ存在するときだけ描画されるので、どちらも持たないプレーヤーはトランスポートの上に空のヘッダー帯を表示します。ヘッダーがまったくなくなるわけではありません。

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

## サイズ

`size` はクラス一覧の 3 番目を選び、カードの `max-width` とヘッダーの寸法を変えます。`Small` は幅 280px でカバー 48px、ヘッダーのインセット 12px、`Medium` は 360px でカバー 64px と 16px、`Large` は 480px でカバー 80px と 20px です。タイトルとアーティストの文字もそれに合わせて一段上がります。幅はコンテナの `max-width` なので、狭い列の中でもカードは縮みます。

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

## 再生フラグ、`loop_`、class/style の逃げ道

4 つの再生フラグはネイティブの属性に対応します。`autoplay`（`false`）、`controls`（`true`）、`muted`（`false`）、`loop_`（`false`。`loop` は Rust のキーワードなので末尾にアンダースコアが付きますが、書き出す属性は `loop` です）。`controls` を切ると、**ユーザーが到達できるトランスポートがまったくない** プレーヤーが残ります。コンポーネントの中の何も再生ボタンを描画しないので、外から要素を駆動するホストだけが再生を始められます。

`class` はサイズのクラスのあとに追加され、`style` はコンテナに書き込まれるので、ホストはシートを分岐させずに 1 つのインスタンスをテーマ付けしたりサイズ指定したりできます。シートは `--hi-*` の変数ファミリーを読み、`--hi-color-bg-container` / `--hi-surface` をカードに、`--hi-text-primary` / `--hi-text-secondary` を 2 つのテキスト行に使います。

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

## 知っておくべきソースの不具合

ここにはコンポーネント自体が誤っている点が 3 つあります。移行のときに特定できるよう、またそのまま真似るべき挙動としてではなく、列挙しています。

- **[RESOLVED 2026-12-17] Rust の `loop_` は属性にきれいに届きません。** Rust の描画は `r#loop: props.loop_` を書きます。つまり生の識別子 `r#loop` の直後に props のフィールド `loop_` が続き、シートもそのどちらも読み戻しません。スナップショットが属性を示すまで、Rust 半分では `loop_: true` を未検証として扱ってください。そこでループが必要なホストは audio 要素自体を所有すべきです。Vue 半分は同じフラグをホストと同じ方法で結ぶので、loop 属性が証明されるのはその側だけです。 **Resolved**: the Rust render now writes the attribute through `boolean_attr` under the plain key `loop`, so it lands as `loop=""` when true and is omitted when false — the same presence form as Vue; pinned by `audio_boolean_attributes_use_the_presence_form`.

<!-- api:start -->
## API

### Vue

**プロップ**

| 名前 | 型 | デフォルト | 必須 |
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

**プロップ** — `AudioPlayer`

| プロップ | 型 | デフォルト | 説明 |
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

## アクセシビリティ

- カバー画像の alt テキストは `title` から取り、なければ汎用のカバー文言（Vue 半分では `hikari::audioPlayer.coverAlt`、Rust 半分では英語のリテラル）に落ちます。したがって装飾的なカバーが曲名として読み上げられます。画像が純粋な装飾なら `cover` を渡さないか、名前の重複を受け入れてください。

## 関連コンポーネント

- [ビデオプレーヤー](./video-player.md) — 同じメディアペアの動画半分で、同じ方法で作られています。

- [Canvas](./canvas.md) — 単一のネイティブ要素を包むもう 1 つのラッパー。両半分のミラー（`HkCanvas` / `Canvas`）。
