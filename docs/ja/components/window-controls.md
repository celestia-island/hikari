---
title: ウィンドウコントロール
icon: app-window-mac
component:
  layer: layer3
  group: window-desktop
  order: 450
  vue: HkWindowControls
  rust: WindowControls
---

# WindowControls

`HkWindowControls` は、ウィンドウのクロームをすでに自前で持つホスト向けの、最小化 / 最大化 / 閉じるのクラスターです。枠線のないアイコンボタン 3 つを 1 つの `.hk-window-controls` div の中に描画し、シェルにアクションの実行を依頼し、シェルの最大化状態を読み直すことで、中央のグリフがローカルな推測ではなく実際のウィンドウに従います。

モードは**意図的に明示的**です。`variant` はデフォルトを持たない必須プロップで、値はちょうど 2 つのうちのどちらかです。`standard` はヘッダーのクロームと同じサイズ段のゴーストボタン 3 つで、コンテンツの高さに合わせたヘッダー向けです。正規の右端インセットはホストが保ちます。`flush` はホストの高さを埋める端寄せのスクエアで、閉じるボタンが枠に接するべき本当に薄いキャプション向けです。バリアントを省略すると何も描画されません。

タイトル、サブタイトル、そしてこれらのボタンを 1 本の帯にまとめた**キャプションバー**は [TitleBar](./title-bar.md) です。両者は兄弟で、どちらが他方をマウントすることもありません。
このクラスターはデスクトップシェルを前提としています。`resolveWindowApi()` は Tauri の `__TAURI__` ウィンドウ API、またはその `__TAURI_INTERNALS__` IPC サーフェスを探します。シェルがない場合、Apple プラットフォームの場合、あるいはバリアントが不正な場合、コンポーネントは `null` を描画します。
Rust 版の `WindowControls` は、この 3 つのゲートのうち 2 つをプロップとして保持し、違いを明示します。詳しくは「差分」を参照してください。

## インポート

```tsx
import { HkWindowControls, isApplePlatform, type WindowControlsVariant } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // WindowControls, WindowControlsVariant, WindowControlAction, WindowControlWiring
use hikari_components::prelude::*; // WindowControlsProps, rsx!, VNode
```

`HkWindowControls` はモジュールのデフォルトエクスポートで、バレルからもエクスポートされます。併せて `isApplePlatform`（描画ゲートに使う Apple 判定）と、`WindowControlsVariant` 型エイリアスもエクスポートされます。Rust 版は通常の関数 `WindowControls(WindowControlsProps { … })` で、`WindowControlsVariant` / `WindowControlAction` / `WindowControlWiring` はクレートルートの名前であり、プレリュードには**含まれません**。`hikari_components::*` からインポートしてください。

## 2 つのモード

`standard` は `button.hk-window-controls__btn` を 3 つ描画し、16px の Lucide グリフ（復元グリフだけは小さく 14px）、余裕のある間隔、そして閉じるボタンのホバー時に小さく角丸の赤いウォッシュを付けます。`flush` は `hk-window-controls--flush` 修飾子を追加し、角丸を外し、各ボタンをホストの高さまで伸ばし、グリフを 14 / 12 / 14px に縮めます。修飾子クラスを生成するのは `flush` だけです。`--standard` は存在しません。同じ終了用ウォッシュは、ホスト独自のキャプションにも使える標準修飾子です。`HkIconButton` に共有の `hk-window-close` と並べて `hk-window-close--exit` を付けると、このクラスタとタイトルバーの閉じるボタンが読むのと同じ `--hk-window-close-exit-*` トークンの組から赤い地と白いグリフを取ります。

ルートは `data-tauri-drag-region="false"` を帯びています。これにより、クラスター自身のクリックが周囲のキャプションバーによるウィンドウドラッグとして飲み込まれなくなります。

```hikari tsx
import { HkWindowControls } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "flex", gap: "16px", alignItems: "center" };

export default () => (
  <div style={frame}>
    <span>Rendered only inside a desktop shell.</span>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:16px;align-items:center",
        WindowControls { variant: Some(WindowControlsVariant::Standard) }
        WindowControls { variant: Some(WindowControlsVariant::Flush), maximized: true }
        WindowControls { variant: None }
    }
}
```

このページで唯一、Rust の双子が目に見えないカードですが、その理由は省略ではなく事実です。**Vue コンポーネントはブラウザタブでは描画できません。** 描画ゲートは `isApplePlatform()` → `resolveWindowApi()` → バリアント判定の順で、通常のページでは `resolveWindowApi()` が何も返さないため、TSX の例は `null` をマウントするだけになります。Rust のミラーにはそのようなプローブがないので、ホストが記述したとおりに描画されます。そのためカードには 3 つのケースがすべて表示されます。standard、最大化された flush クラスター、そして明示的な `variant: None` です。最後のものは何も描画しません（フレーム内の空の第 3 スロット）。

この非対称性がこのページで最も重要な点です。**Vue コンポーネントはシェルへの統合であり、Rust コンポーネントはシェルの状態の描画です。** ブラウザでページをプレビューするホストは、Vue からはコントロールを得られず、Rust からは完全なクラスターを得ます。

## 最大化状態と配線

`maximized` は、2 つの実装が正反対の道を取る箇所です。Vue 側は自分で所有します。ローカルの `ref` が `watchMaximizedState(win, …)` によって供給されます。これはシェルを一度読み、リサイズイベントのたびに読み直し、シェルがイベントを一切発行しない場合にだけ上限付きのポーリングにフォールバックする、共有ランタイムヘルパーです。そのウォッチャーが唯一の読み取り経路で、`toggleMaximize` は呼び出し後に `isMaximized()` を読み直すので、シェルが古いリサイズを発火してもグリフが嘘をつくことはありません。ミラーは `maximized` をプロップとして受け取り、3 つの意図を `on_minimize` / `on_toggle_maximize` / `on_close` で報告します。tairitsu にはウィンドウ API もシグナル状態もないからです。

```hikari tsx
import { HkWindowControls } from "@celestia-island/hikari";

export default () => (
  <div>
    <HkWindowControls variant="flush" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:16px;align-items:center",
        WindowControls {
            variant: Some(WindowControlsVariant::Standard),
            on_minimize: Some(event_handler(|_event: MouseEvent| {})),
            on_toggle_maximize: Some(event_handler(|_event: MouseEvent| {})),
        }
        WindowControls {
            variant: Some(WindowControlsVariant::Standard),
            on_close: Some(event_handler(|_event: MouseEvent| {})),
        }
    }
}
```

2 つの Rust クラスターは、無効化の導出ルールが目に見える形になったものとして読んでください（実際に描画して確認済みです。取得したマークアップでは、第 1 クラスターは閉じるボタンだけに、第 2 クラスターは最小化と最大化に `disabled=""` が付いています）。**[D]** ミラーはコールバックが `None` のボタンを無効化します。第 1 クラスターは最小化と最大化が有効で、**`disabled` な閉じるボタン**を持ちます。第 2 クラスターは閉じるが有効で、最小化と最大化が無効です。これがミラーの唯一の振る舞い上の追加で、Vue 自身のソースが「拒否されたシェル呼び出しは決して動作中のボタンのように見えてはならない」と述べていることに由来します。配線のないグリフは形を保ちつつも、稼働中として読まれてはならないのです。これに対し Vue は常に 3 つの有効なハンドラーを宣言し、拒否を `ignore(pending)` で飲み込みます。拒否されたシェル呼び出しがあってもボタンは有効なままで、グリフもそのまま残ります。

完全に配線されたクラスターは両者でバイト単位で同一です。3 つのコールバックがすべて揃っていれば、ミラーは `disabled` 属性をまったく出力せず、グリフのサイズ、`aria-label`、クラスの組も同じ Lucide マークアップになります。

上の TSX カードは最短の正直な形です。1 つの flush クラスターを、それが描画されるシェルの中で示しています。

## 差分

- **[D] 無効化の導出**（上記）が唯一の振る舞いの違いです。
- **[D] ラベルは i18n から読まれます。** Vue は英語リテラル `Minimize` / `Maximize` / `Restore` / `Close` をハードコードしています。ミラーは `components.hk.windowControls.{minimize,maximize,restore,close}` を解決し、同じ英単語をフォールバックに使います。そのため英語の DOM は同一で、4 つのキーを持つバンドルがあればクラスターがローカライズされます。
- **[D] `class`** はミラーが最後に追加します。Vue はフォールスルーした class を自分でマージします。
- 3 つのホスト上の事実、すなわち Apple プラットフォーム、不正なバリアント、シェルなしは、ミラーでは 1 つのプロップに集約されます。`variant: Option<WindowControlsVariant>` で、`None` は空のノードを返します。macOS（OS がトラフィックライトを所有します）や、シェルのないプレビューでは `None` を渡してください。
- ミラーは、ホストが再現したいと思うかもしれない純粋な判定関数を公開します。`window_controls_button_disabled`、`window_controls_label`、`window_controls_buttons`、`window_controls_root_classes` です。Vue 側は同じ知識を描画関数の中に保っていますが、例外として `isApplePlatform()` はエクスポートされています。

<!-- api:start -->
## API

### Vue

**プロップ**

| 名前 | 型 | デフォルト | 必須 |
| --- | --- | --- | --- |
| `variant` | `String as PropType<WindowControlsVariant>` | — | ✓ |

### Rust

**プロップ** — `WindowControls`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `variant` | `Option<WindowControlsVariant>` | `None` | REQUIRED — no default. |
| `maximized` | `bool` | `false` | Controlled maximized state (Vue: the local ref fed by `isMaximized` / `onResized`). |
| `class` | `String` | `""` | Extra class appended to the root. |
| `on_minimize` | `Option<EventHandler<MouseEvent>>` | `None` | Minimize intent (Vue: `win.minimize()`). |
| `on_toggle_maximize` | `Option<EventHandler<MouseEvent>>` | `None` | Maximize/restore intent (Vue: `win.toggleMaximize()` + an `isMaximized` re-read, which the host performs to keep `maximized` truthful). |
| `on_close` | `Option<EventHandler<MouseEvent>>` | `None` | Close intent (Vue: `win.close()`). |

<!-- api:end -->

## アクセシビリティ

- 各コントロールは `aria-label`（「Minimize」「Maximize」/「Restore」「Close」）を持つ `<button type="button">` で、中のグリフは `aria-hidden="true"` です。したがって名前はラベルであり、ラベルだけです。ロケールバンドルを持つランタイムでは、ミラーの名前はそのバンドルの翻訳になり、英語ではありません。
- 中央のボタンの名前は制御されている状態によって変わります。最大化されたウィンドウは「Maximize」ではなく「Restore」とアナウンスされます。両実装ともこれを同じプロップに固定しているので、`maximized` を反転し忘れたホストはラベルも誤ったままになります。ラベルはプロップが言っていることの正直な報告なのです。
- `disabled` なコントロール（ミラーが導出した状態）は Tab 順から外され、利用不可の `button` としてアナウンスされます。名前は保たれるので、スクリーンリーダーのユーザーは閉じる手段が存在するが使えないことを聞き取れます。何も見つからないということはありません。
- グリフは公開されません。クラスターがアクセシビリティツリーに寄与するのは 3 つの名前だけで、それ以外はありません。ルートにグループロールも `aria-label` もないため、3 つのボタンはまとまりとしてアナウンスされません。ウィンドウのクロームとして読めるのは、周囲のキャプションバーの文脈があってのことです。
- フォーカス順は描画順に左から右（最小化、最大化/復元、閉じる）で、閉じるが最後に来ます。これは OS の慣習です。コンポーネントはロービング tabindex もキーボードトラップも追加しません。
- ルートは `data-tauri-drag-region="false"` を帯びているので、ボタン上の押下はどこであっても押下であり、ウィンドウドラッグになることはありません。これはタッチ操作と、フレームのごく端をクリックするユーザーにとって重要です。

## 関連コンポーネント

- [TitleBar](./title-bar.md) — ホストがまだキャプション行を持っていないときに、自前の 3 つのボタンとタイトルを描くキャプションバーです。
