---
title: PersistentToast 永続トースト
icon: bell-ring
component:
  layer: layer2
  group: popovers
  order: 200
  vue: HkPersistentToast
  rust: PersistentToast
---

# PersistentToast

`HkPersistentToast` はクロームバー用の永続的なステータスチップです。色調のアイコン（またはスピナー）と、折り返さずに切り詰めるラベル、その脇の任意の ✕、そして `detail` スロットがあるときは、ホバーまたはフォーカスでチップの下に開き、クリックで固定できるリッチなカードを描画します。自動で消えることはなく、ホストが条件の成り立つ間（実行中の読み込み、上流の障害）マウントし、条件が解消したらアンマウントします。

- ステータスがページの内容ではなく**バー**に属するとき（タイトルバーの読み込みチップ、ステータス帯の障害表示器）、詳細がツールチップ以上の価値を持つのに使います。
- 自ら消えるべき一時的なメッセージは [Toast](./toast.md)、フローが待つ問いかけは [BlockingToast](./blocking-toast.md)、「+N」のあふれのあるこれらのチップの行は [PersistentToastGroup](./persistent-toast-group.md) です。
- `detail` スロットがなければチップは素の `span` で、アイコン付きのステータスのテキストであり、ホバーするものもフォーカスするものもありません。

## インポート

```tsx
import { HkPersistentToast } from "@celestia-island/hikari";
import type { PersistentToastTone } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // PersistentToast, PersistentToastTone, use_portal, PersistentToastComponent,
                                   // persistent_toast_card_style, persistent_toast_wrap_style,
                                   // persistent_toast_is_escape
use hikari_components::prelude::*; // PersistentToastProps, rsx!, VNode, EventHandler
```

Vue のコンポーネントは 2 つの名前でエクスポートされています。非推奨の `HPersistentToast` と `HkPersistentToast` ですが、`Hk` の綴りをインポートしてください。Rust の形は `PersistentToast(PersistentToastProps { … })` です。

フェンスの外ではチップを直接呼びます。`PersistentToast(PersistentToastProps { … })` です。`rsx!` のブロックの中では `PersistentToast { … }` がコンパイルされるのは `detail` を渡さないときだけです。カードはポインターがチップに届いたときに開かれ、その経路は `use_portal()` を呼び、それがチップの上の `PortalProvider` を `expect()` します。したがってプロバイダーのないフェンスは実行時に `called `Option::unwrap()` on a `None` value` で失敗します（パニックの場所は `use_context::<PortalContext>().expect("PortalContext not found")` です）。

## 色調、ラベル、✕

Vue は 5 つの色調を宣言し、Rust は 4 つを宣言します。`loading` はスタイルシートの CSS スピナーを、`warning` / `error` はアラートの三角を、`info` は情報の字形を描画します。ラベルは切り詰められ、決して折り返しません。チップはクロームであり、長いテキストがタイトルバーのレイアウトを変えてはいけません。`iconOnly` はラベルのスパンを丸ごと落とし、ラベルをチップのアクセシブル名へ移します。狭いバー用です。`dismissible` は ✕ をチップの**兄弟**のボタンとして描画し（ボタンの中のボタンは死んだマークアップです）、決して子にはせず、`dismiss` を emit します。

```hikari tsx
import { HkPersistentToast } from "@celestia-island/hikari";

export default () => (
  <div>
    <HkPersistentToast tone="loading" label="Loading stats" />
    <HkPersistentToast tone="success" label="All services healthy" />
    <HkPersistentToast tone="warning" label="Upstream fault" dismissible />
    <HkPersistentToast tone="error" label="Persistence unavailable" dismissible />
  </div>
);
```

```hikari rust
rsx! {
    div {
        PersistentToast { tone: PersistentToastTone::Loading, label: "Loading stats".to_string() }
        PersistentToast { tone: PersistentToastTone::Info, label: "All services healthy".to_string() }
        PersistentToast {
            tone: PersistentToastTone::Warning,
            label: "Upstream fault".to_string(),
            dismissible: true,
        }
        PersistentToast {
            tone: PersistentToastTone::Error,
            label: "Persistence unavailable".to_string(),
            dismissible: true,
        }
    }
}
```

どちらのカードにも同じ 4 つのチップがあります。スピナー、2 つの情報の字形、アラートの三角で、閉じられる 2 つには ✕ が付きます。TSX のカードで ✕ を押してもチップには何も起きません。閉じるかどうかは**ホスト**の決定で（`dismiss` は利用者が求めたことを伝えるだけです）、ドキュメントのページにはホストがありません。

## 詳細カード：ホバー、固定、Escape

`detail` スロットがあるとチップは**ボタン**になります。`openDelay`（150 ms）の間ホバーするかフォーカスすると、チップの下に末端側へそろえてアンカーされたカードが開きます。ポインターをカードへ移すと閉じるタイマーが取り消され、離れると `closeGrace`（250 ms）で再び構えられます。クリックはカードを**固定**し、固定されたカードはホバーアウトを無視し、自分の Escape、チップのクリック、外側のクリックでのみ閉じます。ラッパーは `role="status"` + `aria-live="polite"` を運ぶので、ラベルの変化はフォーカスを奪わずにアナウンスされます。これがタイトルバーの読み込みチップが頼りにする性質です。

```hikari tsx
import { HkPersistentToast } from "@celestia-island/hikari";

export default () => (
  <HkPersistentToast
    tone="error"
    label="Upstream fault"
    dismissible
    detailLabel="Fault detail"
    v-slots={{ detail: () => <p>Retrying in 30 seconds.</p> }}
  />
);
```

```hikari rust
rsx! {
    div {
        PersistentToast {
            tone: PersistentToastTone::Error,
            label: "Upstream fault".to_string(),
            dismissible: true,
            detail_label: "Fault detail".to_string(),
            detail: Some(rsx! {
                p { "Retrying in 30 seconds." }
            }),
        }
    }
}
```

どちらのカードも**閉じた**面（✕ 付きのチップ）を示します。カードの開いた状態はマークアップではなくインタラクションだからです。TSX のチップにホバーするかクリックするとカードが見られ、そのカードは `detail` スロットから描画されます。Rust のカードは `detail` を同じドキュメントに保ち、スナップショットはそれを開けません。

> **ソースで宣言されている Rust の差。** ミラーはレイアウトの読み取りではなく CSS でカードを位置付けます。ラッパーは `position: relative`、カードは `position: absolute; top: calc(100% + 6px); inset-inline-end: 0` なので、末端側へそろえた 6 px の間隔が `getBoundingClientRect` なしで保たれ、8 px のビューポートへのクランプとリサイズのリスナーはありません。カードはオーバーレイルートへテレポートするのではなくチップのラッパーの内側に残り、そのためラッパーの `span` の中に `div` が入れ子になります。**ドキュメントレベルのリスナーの継ぎ目がない**ので、固定されたカードはチップのクリック、チップがフォーカスされている間の Escape、またはチップのフォーカスアウトで閉じ、外側のクリックでは閉じません。カードは Vue の `hii-dropdown-content` クラスを保ちますが、それが名指すガラスのサーフェスは保ちません（そのスタイルシートは Vue 側です）。したがって描画はこのスタイルシートの形状だけになります。またチップの字形は lucide の svg のように `aria-hidden` を運べません。

> **Rust の欠落。** `.to_string()` や enum のフィールドだけを設定する `rsx!` の行（上下のチップ）はビルドできます。`detail:` も渡す行はコンパイルされますが、チップの上に `PortalProvider` がない限りそのカードには到達できません。`PersistentToastTone` には `Success` のバリアントがありません。Vue の `tone="success"`（チェックの字形と `hk-persistent-toast--success` のスタイルシートのルール）に Rust の双子がないので、success のチップはそちらでは `Info` で描かれます。インタラクションの状態は `instance_key` をキーとするモジュールレジストリに住み（`tone|label` にフォールバックします）、描画のたびのシグナルでは描画を引き起こしたまさにその状態がリセットされてしまうからです。1 つのバーで色調**かつ**ラベルが同じ 2 つのチップは開閉・固定の状態を共有し、カードが開いている間にラベルが変わるチップはその開いた状態を失います。そうなり得るときは `instance_key` を渡してください。また `PersistentToast` には `icon_only` の対応物がありません。`iconOnly` は Vue 専用のプロップです。

```hikari rust
rsx! {
    div {
        PersistentToast {
            tone: PersistentToastTone::Loading,
            label: "Loading stats".to_string(),
            instance_key: "stats".to_string(),
        }
        PersistentToast {
            tone: PersistentToastTone::Loading,
            label: "Loading stats".to_string(),
            instance_key: "stats-archive".to_string(),
        }
    }
}
```

色調もラベルも同じ 2 つのチップを、`instance_key` で離しています。これがなければ、1 つ目へのホバーが両方のカードを開いてしまいます。Vue にはそのような継ぎ目がありません。各チップが自分のコンポーネントのインスタンスを持つからです。

<!-- api:start -->
## API

### Vue

**プロップ**

| 名前 | 型 | デフォルト | 必須 |
| --- | --- | --- | --- |
| `tone` | `String as PropType<PersistentToastTone>` | `"info"` | — |
| `label` | `String` | `""` | — |
| `detailLabel` | `String` | `""` | — |
| `dismissible` | `Boolean` | `false` | — |
| `openDelay` | `Number` | `150` | — |
| `closeGrace` | `Number` | `250` | — |
| `iconOnly` | `Boolean` | `false` | — |

**イベント**

| イベント | ペイロード |
| --- | --- |
| `dismiss` | — |

### Rust

**プロップ** — `PersistentToast`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `tone` | `PersistentToastTone` | `PersistentToastTone::Info` | Chip tone: `loading` renders the spinner, the rest a static glyph. |
| `label` | `String` | `""` | Text beside the icon (truncates, never wraps). |
| `detail_label` | `String` | `""` | `aria-label` of the detail card (Vue: `detailLabel`). |
| `dismissible` | `bool` | `false` | Render the ✕ affordance beside the chip and fire `Self::on_dismiss`. |
| `open_delay` | `u32` | `150` | Hover delay before the card opens (ms). |
| `close_grace` | `u32` | `250` | Grace period before the card closes after a hover-out (ms). |
| `detail` | `Option<Element>` | `None` | The card content (Vue: the `detail` slot). |
| `on_dismiss` | `Option<EventHandler<MouseEvent>>` | `None` | Fired when the ✕ is clicked (Vue: the `dismiss` emit). |
| `instance_key` | `String` | `""` | Interaction-state identity (see the STATE HOME delta). |

<!-- api:end -->

## アクセシビリティ

- ラッパーはライブリージョンです（`role="status"`、`aria-live="polite"`）。チップがバーにある間に変わるラベルは、フォーカスを動かさずに 1 回、丁寧にアナウンスされます。
- インタラクティブなチップは本物の `button` で、`aria-expanded`、`aria-haspopup`、そしてカードの id を指す `aria-controls` を持つので、コントロールの種類、開閉状態、所有するポップアップがすべて述べられます。インタラクティブでないチップは `span` で、正しくフォーカスできません。
- `iconOnly` モードではラベルが `aria-label` へ移るので、チップは字形だけを示しながら名前を保ちます。
- ✕ は i18n の `Dismiss` という名前を持つ兄弟のアイコンボタンで、カードは名前が `detailLabel`（与えられたとき）である `role="group"` です。インタラクションを決して閉じ込めないので、ダイアログではなくグループです。
- カードはホバー**と**フォーカスで開き、クリックで固定されるので、キーボードとタッチの利用者もマウスの利用者と同じカードを得ます。
- 色調の字形は装飾で、意味はラベルが運びます。色調だけに頼らず、条件が何であるかをラベルで述べてください。

## 関連コンポーネント

- [PersistentToastGroup](./persistent-toast-group.md) — これらのチップの行で、「+N」のあふれを伴います。
- [Toast](./toast.md) — 自ら退役するメッセージのための一時的なスタックです。
- [BlockingToast](./blocking-toast.md) — 答えを待つ問いかけです。
- [IconButton](./icon-button.md) — 閉じるが乗るゴーストの ✕ です。
