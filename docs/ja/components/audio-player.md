---
title: オーディオプレーヤー（旧）
icon: music
component:
  layer: layer3
  group: media-viewer
  order: 160
  rust: AudioPlayer
---

# オーディオプレーヤー（旧）

`AudioPlayer` は Rust 専用のメディアカードです。任意のカバー画像の脇に任意のタイトルとアーティストを置き、その下にブラウザー自身のコントロールを持つネイティブの HTML5 audio 要素を敷きます。Rust のページで「ここに曲がある」を示す最小のものです。

このページは **旧来の移行用サーフェス** を扱います。`AudioPlayer` はコンポーネントページができる前に Rust クレートへ定着したもので、**Vue の双子はありません**。`packages/vue/src` は `HkAudioPlayer` を出荷しておらず、Vue のバレルからエクスポートされることもないので、他のページが説明している共有スタイルシートのミラーにもここには対応物がありません。Rust ホストが使い続けられるように、また置き換えが移行元として明示的な契約を持てるように、ここで文書化しています。その形は凍結されたものとして扱い、新しいオーディオ UI の標準パターンとは見なさないでください。

- プレーヤー全体が 1 つの audio 要素です。再生操作、シーク、音量、経過時間はライブラリのものではなくブラウザーのものです。カスタムのトランスポートバー（スクラバー、波形、音量のラダー）が必要なページでは、素の audio 要素を囲むホストのマークアップであり、このコンポーネントのプロップではありません。
- リストの項目として描画される曲（カバー、タイトル、再生時間を持つ行）はリストの行であって、このカードではありません。Vue 側の静止画像ファミリーは [ImagePreview](./image-preview.md)（読み込みとエラーの状態を持つタイル）と [ImageLightbox](./image-lightbox.md)（全ウィンドウ表示）を参照してください。
- このクレートがまだ持っている素のキャンバス要素は [Canvas (legacy)](./canvas.md) です。2 つは「ネイティブ要素を包む」という同じ姿勢を共有しています。

## インポート

```rust
use hikari_components::*;          // AudioPlayer, AudioPlayerSize
use hikari_components::prelude::*; // AudioPlayerProps, rsx!, VNode
```

`AudioPlayer` は通常の関数 `AudioPlayer(AudioPlayerProps { … })` で、`rsx!` の中では要素形式 `AudioPlayer { … }` になります。`src` と `size` を除くすべてのフィールドに既定値があります。`AudioPlayerProps` はプロップ構造体なので、必須フィールドの省略は実行時の驚きではなくビルドエラーになります。`src` はメディアの URL で、`size` は `AudioPlayerSize::Small` / `::Medium` / `::Large` のいずれかです。

## カバー、タイトル、アーティスト

ヘッダーの行は常に描画され、その 2 つの半分はそれぞれ条件付きです。`cover` は画像の URL で、固定の正方形の箱の中の画像要素になり、alt テキストは `title` から取り、なければ文字どおり `"Audio cover"` になります。`title` と `artist` は情報列の 2 つのテキスト行で、それぞれ存在するときだけ描画されるので、どちらも持たないプレーヤーはトランスポートの上に空のヘッダー帯を表示します。ヘッダーがまったくなくなるわけではありません。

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

- **`loop_` は属性にきれいに届きません。** 描画は `r#loop: props.loop_` を書きます。つまり生の識別子 `r#loop` の直後に props のフィールド `loop_` が続き、シートもそのどちらも読み戻しません。スナップショットが属性を示すまでは `loop_: true` を未検証として扱ってください。ループが必要なホストは audio 要素自体を所有すべきです。
- **`size` はクラス一覧を変えるだけで、シートのサイズ規則はコンテナ自身のクラスにスコープされています。** `Sm` / `Md` / `Lg` は `.hk-audio-player-sm` などに対する子孫セレクターで `max-width` とヘッダーの寸法を変えるので、コンテナで `class` を上書きするホストはサイズのクラスと上書きを両立できますが、`style` だけを変えるホストはサイズの寸法を得ても幅は得られません。
- **`style` はコンテナの属性にすぎません。** パーツごとのスタイルフックはなく、カバーの箱と 2 つのテキスト行はシートだけでサイズが決まります。

<!-- api:start -->
## API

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

- トランスポートはブラウザー自身の `<audio controls>` ウィジェットです。キーボードで操作でき、ブラウザーが読み上げ、ブラウザーがローカライズするもので、このコンポーネントはラベルを何も加えません。`controls: false` では要素はまったくフォーカスできません。
- カバー画像の alt テキストは `title` から取り、なければ汎用の `"Audio cover"` になります。したがって装飾的なカバーが曲名として読み上げられます。画像が純粋な装飾なら `cover` を渡さないか、名前の重複を受け入れてください。
- `title` と `artist` はただの `div` で見出しではないので、カードはページに項目を追加しません。
- `autoplay` と `muted: false` の組み合わせは、すべての現代ブラウザーの自動再生ポリシーでブロックされます。現実的に動く組み合わせは `autoplay` と `muted` で、ユーザーがネイティブのコントロールからミュートを解除します。

## 関連コンポーネント

- [Canvas (legacy)](./canvas.md) — このクレートの、単一のネイティブ要素を包むもう 1 つの旧来のラッパー。
