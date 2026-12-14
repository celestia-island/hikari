---
title: アダプティブダイアログ
icon: panel-top-close
component:
  layer: layer2
  group: dialogs
  order: 20
  vue: HkAdaptiveDialog
  rust: AdaptiveDialog
---

# AdaptiveDialog

`HkAdaptiveDialog` は 2 つのシェルを持つ 1 つのダイアログ契約です。768px より広いときは [HkModal](./modal.md)（中央寄せの枠）をレンダリングし、それより狭いときは下端にドッキングした [HkDrawer](./drawer.md)、つまりスマートフォンのシートをレンダリングします。呼び出し側は 1 つの `modelValue`、1 つのタイトル、1 つのフッター、1 つの本文を渡すだけで、サーフェスは自分で適応します。オーバーレイ、z バンド、本文のスクロールロック、フォーカス処理、Escape はすべてマウントされた内側のコンポーネントから来て、ラッパーで再実装されることはありません。

- 同じフォームや概要がノート PC でもスマートフォンでも使える必要があり、スマートフォン側の答えが全画面ではなく本当にシートであるときに使ってください。
- ラッパーは**シェルの選択に加えて 4 つの継ぎ目**であり、3 つ目のダイアログではありません。モーダルの幅のプリセットの連鎖、ドラッグハンドル、自動追従する本文、ウィンドウのスタックは、すべて依然として内側のコンポーネントの仕事です。
- デザインが側面のパネルを求めているなら [Drawer](./drawer.md) をそのまま使い、サーフェスが常に中央寄せの枠なら [HkModal](./modal.md) を使ってください。余分なブレークポイントのコストは、スマートフォンのレイアウトが異なるときにだけ払う価値があります。

## インポート

```tsx
import { HkAdaptiveDialog, type ModalAction } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // AdaptiveDialog, adaptive_dialog_mode, adaptive_dialog_shell_class,
                                   // AdaptiveDialogMode, ADAPTIVE_DIALOG_BREAKPOINT
use hikari_components::prelude::*; // AdaptiveDialogProps, ModalAction, ModalActionVariant, rsx!, VNode
```

Rust の形式は通常の関数 `AdaptiveDialog(AdaptiveDialogProps { … })` です。`rsx!` の中ではどのプロップも省略でき、閉じたダイアログは何もレンダリングしません。Vue が持たない唯一のプロップは `viewport_width` で、Vue のライブなブレークポイントの読み取りの、写しでの代役です（3 番目の節を参照）。

## 1 つの契約、2 つのシェル

分岐は `useBreakpoint().isMobile`、つまり `width < 768` です。ちょうど 768px はすでにデスクトップのモーダルです。ラッパーが正規化する 4 つのものは次のとおりです。

- **本文** — デフォルトスロットがモーダルの本文かドロワーの本文に渡されます。
- **ヘッダー** — モーダルではタイトルバーの下のサブヘッダーの帯になります。ドロワーではシェル自身が `title + slot` を組み立てます。HkDrawer のヘッダースロットはそのタイトルの span を*置き換える*からです。
- **フッター** — どちらのシェルでも `footer` スロットが `footerActions` に勝ち、これは HkModal が単独で適用するのと同じ優先順位です。HkDrawer は `footerActions` プロップを持たないので、ラッパーが同等の小さなボタンの行をドロワーのフッター帯の内側にレンダリングします。
- **閉じる操作** — `update:modelValue` と `afterLeave` が、マウントされたシェルから転送されます。

`mobileSize` はドロワーのドッキング軸の長さで、デフォルトは `70vh` です。これは HkDrawer のボトムパネルの上限でもあるので、より高いシートには独自の `max-height` を持つ `panelClass` が必要です。`panelClass` はモバイルのパネルにだけ適用されます。デスクトップのモーダルには同等のフックがありません（teleport されたパネルには属性も届きません）。

```hikari tsx
import { HkAdaptiveDialog, type ModalAction } from "@celestia-island/hikari";

const actions: ModalAction[] = [
  { label: "Cancel", variant: "secondary" },
  { label: "Save", variant: "primary" },
];

export default () => (
  <HkAdaptiveDialog
    modelValue
    title="Notification settings"
    width="md"
    mobileSize="70vh"
    footerActions={actions}
    onUpdate:modelValue={() => {}}
    v-slots={{
      header: () => <span>Changes apply to this device only</span>,
      default: () => <p>Choose which events raise a banner while the app is in the background.</p>,
    }}
  />
);
```

```hikari rust
let actions = vec![
    ModalAction { label: "Cancel".to_string(), variant: ModalActionVariant::Secondary, ..Default::default() },
    ModalAction { label: "Save".to_string(), variant: ModalActionVariant::Primary, ..Default::default() },
];
rsx! {
    AdaptiveDialog {
        open: true,
        title: Some("Notification settings".to_string()),
        width: "md".to_string(),
        mobile_size: "70vh".to_string(),
        footer_actions: Some(actions),
        header: Some(rsx! { span { "Changes apply to this device only" } }),
        "Choose which events raise a banner while the app is in the background."
    }
}
```

TSX のプレビューは、読み取り中のビューポートに合うシェルをライブに選んで表示します。Rust のフェンスは `viewport_width` を渡さないのでプロップのデフォルト `1280.0` を取り、上のカードはターミナルのウィンドウが実際に何であっても**モーダル**のシェル（`div.hk-modal-root` で、内側の `Modal` がレンダリングするフッターのアクション行を含みます）を描きます。それが次の節の要点です。次の例はシートを明示的に求めます。

`footerActions` はどちらのシェルでもレンダリングされます。Vue では、マウントされたどちらかのフッター帯の内側の `HButton` です。Rust ではクレート自身の `Button` で、押下は不活性です（下の「小さな差異」を参照）。

## Rust 側ではブレークポイントはプロップ

**[D]** Vue はビューポートをライブに読みます。コンポーネントは `useBreakpoint()` を購読し、ウィンドウが 768px を越えた瞬間にもう一方のシェルに再レンダリングします。Rust の形式は代わりに `viewport_width: f64` を取り、純粋な `adaptive_dialog_mode` で解決します。`>= 768.0` がモーダルで、それ未満（負数と `NaN` を含む）はすべてシートです。リサイズのリスナーはありません。ダイアログが開いているあいだにブレークポイントを越えたウィンドウは、シェルを切り替え**ません**。ホストが測り、新しい幅で再レンダリングし、次の描画がもう一方のシェルを選びます。デフォルトは `1280.0` で、意図的にデスクトップの幅です。プロップを忘れたホストが不意のシートではなく枠を得るようにするためです。

`adaptive_dialog_shell_class(mode)` は各分岐が描く帯（`hk-modal-content` / `hk-drawer-panel`）を返し、`AdaptiveDialogMode::token()` は `"modal"` / `"sheet"` の綴りを返します。どちらも純粋なヘルパーで、ホストがルールを再導出せずに自身の文言を分岐させるのに使えます。

`[D]` シートの分岐では、Rust の行が 5 つの Vue のアクションのバリアントを `outline` を含めて `ButtonVariant` にそのまま対応させます。内側の `Modal` の写しは自身のフッター行で `outline` を `secondary` に畳みますが、ラッパーは畳まないので、同じ `ModalAction` がどちらのシェルが描いたかで違って見えることがあります。

```hikari tsx
import { HkAdaptiveDialog } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px" };

export default () => (
  <div style={column}>
    <HkAdaptiveDialog modelValue title="Desktop frame" onUpdate:modelValue={() => {}}>
      <p>This is a centred dialog above 768px and a bottom sheet below it.</p>
    </HkAdaptiveDialog>
  </div>
);
```

```hikari rust
let desktop = adaptive_dialog_mode(1280.0);
let phone = adaptive_dialog_mode(390.0);
rsx! {
    div { style: "display:flex;gap:12px;align-items:center;flex-wrap:wrap",
        span { {format!("{desktop:?} → {}", adaptive_dialog_shell_class(desktop))} }
        span { {format!("{phone:?} → {}", adaptive_dialog_shell_class(phone))} }
        AdaptiveDialog {
            open: true,
            title: Some("Phone sheet".to_string()),
            viewport_width: 390.0,
            "This is a centred dialog above 768px and a bottom sheet below it."
        }
    }
}
```

Rust のカードは、スマートフォンの幅で開いたダイアログの脇に 2 つの解決結果を印字するので、シート（`div.hk-drawer-panel.hk-drawer-bottom`）を描きます。一方 TSX のカードは、そのビューポートが解決するシェルを描きます。

## 知っておく価値のある小さな差異

`closable`、`footerActions`、本文はそのまま通過します。通過**しない**ものは列挙する価値があります。プロップを黙って落とすラッパーは、典型的なダイアログのバグだからです。

- `draggable` はデスクトップのモーダルには届きますが、スマートフォンでは無視されます（HkDrawer にドラッグはありません）。Rust の形式はそれをまったく写しません。`Modal` の写しにドラッグハンドルはありません。
- Vue の `width` はモーダルだけの関心事です。ドロワーは常にドッキング軸に `mobileSize` を取り、側面のパネルでは `max-width: 85vw`、ボトムのパネルでは `max-height: 70vh` です。
- **`afterLeave` にはラッパー自身が文書化している Vue の注意点があります**。離脱のトランジションが進行中のあいだにビューポートがブレークポイントを越えると、内側のトランジションは after-leave のフックを発火させずにアンマウントされるので、その 1 回の閉じる操作は `afterLeave` もモーダルのフォーカスの復元も転送しません。リソースとしては健全です（ポップアップのハンドルとスクロールロックはアンマウントで解放されます）が、`afterLeave` でフォーカスを渡す呼び出し側は、ライブなシェルの切り替えのあいだそれに依存してはなりません。Rust の形式には `afterLeave` が一切ありません。どちらのシェルの写しにも離脱の縁がありません。
- `footerActions` は Rust 側ではデータとして届き（`label` / `variant` / `loading` / `disabled`）、押下は不活性です。フッターが動作しなければならない Rust のダイアログは `footer` スロットを渡し、それが両方のシェルで `footer_actions` に勝つのは Vue とまったく同じです。

```hikari tsx
import { HkAdaptiveDialog } from "@celestia-island/hikari";

export default () => (
  <HkAdaptiveDialog
    modelValue
    title="Custom footer"
    onUpdate:modelValue={() => {}}
    v-slots={{
      default: () => <p>The footer slot wins over footerActions in either shell.</p>,
      footer: () => <button type="button">Dismiss</button>,
    }}
  />
);
```

```hikari rust
rsx! {
    AdaptiveDialog {
        open: true,
        title: Some("Custom footer".to_string()),
        footer: Some(rsx! { Button { "Dismiss" } }),
        "The footer slot wins over footerActions in either shell."
    }
}
```

<!-- api:start -->
## API

### Vue

**プロップ**

| 名前 | 型 | デフォルト | 必須 |
| --- | --- | --- | --- |
| `modelValue` | `Boolean` | — | ✓ |
| `title` | `String` | `undefined` | — |
| `closable` | `Boolean` | `true` | — |
| `width` | `String as PropType<ModalWidth>` | `"32rem"` | — |
| `draggable` | `Boolean` | `false` | — |
| `mobileSize` | `String` | `"70vh"` | — |
| `footerActions` | `Array as PropType<ModalAction[]>` | `undefined` | — |
| `panelClass` | `String` | `undefined` | — |
| `backGuard` | `Boolean` | `true` | — |

**イベント**

| イベント | ペイロード |
| --- | --- |
| `update:modelValue` | `boolean` |
| `afterLeave` | — |

### Rust

**プロップ** — `AdaptiveDialog`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `open` | `bool` | `false` | Controlled open state (Vue: `modelValue`); closed renders nothing. |
| `title` | `Option<String>` | `None` | Dialog title (both shells' title bar + the accessible name). |
| `closable` | `bool` | `true` | Render the ✕ and allow overlay/Escape dismissal (Vue default true). |
| `width` | `String` | `"32rem".to_string()` | Desktop modal width — a preset or any CSS max-width (Vue: `width`). |
| `mobile_size` | `String` | `"70vh".to_string()` | Mobile drawer height (Vue: `mobileSize`; HkDrawer clamps at 70vh). |
| `panel_class` | `String` | `""` | Extra classes for the mobile drawer panel (Vue: `panelClass`; the desktop modal has no equivalent hook, like Vue). |
| `viewport_width` | `f64` | `1280.0` | HOST-MEASURED viewport width in px — the mirror's stand-in for Vue's live `useBreakpoint()`. |
| `footer_actions` | `Option<Vec<ModalAction>>` | `None` | Footer buttons rendered when no `footer` slot is given (Vue: `footerActions`; see the header delta — the verbs are inert). |
| `children` | `Element` | `(empty)` | Body content (Vue: the default slot). |
| `header` | `Option<Element>` | `None` | Header slot (Vue: the `header` slot — the modal's sub-header, or the content stacked under the drawer title). |
| `footer` | `Option<Element>` | `None` | Footer slot (Vue: the `footer` slot; wins over `footer_actions`). |
| `on_close` | `Option<EventHandler<MouseEvent>>` | `None` | Fired when the user asks to close (✕ / overlay click / Esc). |

<!-- api:end -->

## アクセシビリティ

- アクセシブルな契約はマウントされたシェルのものです。デスクトップの分岐はモーダルの `role="dialog"` + `aria-modal="true"` + タイトルからの `aria-label` です。モバイルの分岐はドロワーのパネルで、`role="dialog"` に `aria-modal` が `overlay` に従い、`aria-label` はタイトルから来ます。ラッパーは `overlay` プロップを決して設定しないので、ドロワーは常に `overlay: true` で作られ、スマートフォンのダイアログは常にモーダルとして告知されます。`title` のないダイアログはどちらのシェルでも**名前のない**サーフェスになるので、必ず 1 つ渡してください。
- Escape、✕、マスク、Tab の循環は内側のコンポーネントがするままです。モーダルは Tab をトラップして閉じたときにフォーカスを復元し、ドロワーはパネルの中で Tab をトラップします。ラッパー自身はキー処理を一切加えません。
- **[D]** ラッパーは `panelClass` とは独立した本文のパディング、`padding` のフック、`surfaceTitle` のどれもどちらのシェルに渡しません。名指しのチャネルは `title` だけなので、モーダルの `aria-label` とスタックのラベルは常に表示上の見出しと同じになります。
- 操作の最中にシェルが切り替わるとサブツリー全体が移動します。ラッパーはフォーカスの仕事をシェルに転送するので、上記の離脱時だけの注意点が、フォーカスが飛ばされ得る唯一の箇所です。ビューポートがその下で変わり得るあいだ、`afterLeave` の上にアクセシビリティの流れ（フィールドへのフォーカスの引き渡しや告知）を組み立てないでください。
- Rust 側ではどちらのシェルもフォーカストラップを出荷しないので、ホストが自分でフォーカスを置き復元する必要があります。ラッパーはまさにその隙間を引き継ぎます。

## 関連コンポーネント

- [Modal](./modal.md) — デスクトップのシェルで、サーフェスが適応する必要のないときに使うコンポーネント。
- [Drawer](./drawer.md) — モバイルのシェルで、パネルを意図的に側面にドッキングさせるべきときに使うコンポーネント。
- [ConfirmDialog](./confirm-dialog.md) — どの幅でもコンパクトな枠に留まる短い確認。
- [ProgressDialog](./progress-dialog.md) — 同じ枠の上の、閉じられない進捗のウィンドウ。
- [Popover](./popover.md) — 自力でスマートフォンのシートに切り替わる、アンカー付きのレイヤー。
