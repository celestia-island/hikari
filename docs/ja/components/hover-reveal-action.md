---
title: HoverRevealAction ホバー表示アクション
icon: eye-closed
component:
  layer: layer1
  group: buttons
  order: 90
  vue: HkHoverRevealAction
  rust: HoverRevealAction
---

# HoverRevealAction

`HkHoverRevealAction` は、行の副次的なアクションを求められるまで見えないままにします。ホストのコンテンツはいつも通りデフォルトスロットにあり、行がホバー・押下・フォーカスされたときに拡張スロット——アイコンボタンのインラインのまとまり——がその脇から滑り出します。静止状態では拡張部分は何も見えず、クリックもできません。

- 1 つのボタン面の中でメインのコントロールを押しのける 2 つ目のコントロールは [HkSupplementInset](./supplement-inset.md) です。このコンポーネントは、ホストに続くものの上に拡張部分を重ねます。
- 常に見えているアクションは、ただの [HkIconButton](./icon-button.md) です。

## インポート

```tsx
import { HkHoverRevealAction } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // HoverRevealAction, HoverRevealPlacement, …
use hikari_components::prelude::*; // rsx!, VNode, Icon, MdiIcon
```

## ホバーで現す

デフォルトスロットがホストで、`extension` スロットが現れるまとまりです。ルート要素は `as` が別のタグを指定しない限り `span` です。行をホバーするか、そこへタブで入ると、2 つのアクションが右から滑り込みます。ポインタを離すと、少し遅れて消えます。Rust 形式は静止画を描画するので、拡張部分を示す例は下の `forceRevealed` を使います。

```hikari tsx
import { HkHoverRevealAction, HkIconButton } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = {
  display: "flex",
  gap: "12px",
  alignItems: "center",
  padding: "8px 12px",
  border: "1px solid #e4e4e7",
  borderRadius: "6px",
  maxWidth: "420px",
};

export default () => (
  <div style={row}>
    <HkHoverRevealAction
      v-slots={{
        default: () => <span>budget-2026.tsv · 24 KB</span>,
        extension: () => (
          <>
            <HkIconButton icon="Copy" size={24} aria-label="Copy name" />
            <HkIconButton icon="Pencil" size={24} aria-label="Rename" />
          </>
        ),
      }}
    />
  </div>
);
```

## 配置

`placement` は拡張部分がどちら側から滑り出すかを決めます。`right`（デフォルト）、`left`、`top`、`bottom` のいずれかです。`forceRevealed` は拡張部分を固定します。これが設定されている間は隠すタイマーが走らないので、一度現れたまとまりはそのまま残ります。Rust のスナップショットは描画時にこれを適用し、4 方向の拡張をすべて開いた状態で示します。Vue のプレビューでは、行をホバーして方向を確かめてください。Vue 形式では `extension` スロットは `{ revealed }` も受け取ります。まとまりが画面に出ているかを知る必要がある場合に使えます。

```hikari tsx
import { HkHoverRevealAction, HkIconButton } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "flex", flexDirection: "column", gap: "48px", alignItems: "flex-start" };
const row: CSSProperties = {
  display: "flex",
  gap: "12px",
  alignItems: "center",
  padding: "8px 12px",
  border: "1px solid #e4e4e7",
  borderRadius: "6px",
};
const placements = [
  { placement: "right", caption: "Expands to the right (the default)" },
  { placement: "left", caption: "Expands to the left" },
  { placement: "top", caption: "Expands upward" },
  { placement: "bottom", caption: "Expands downward" },
] as const;

export default () => (
  <div style={column}>
    {placements.map(({ placement, caption }) => (
      <div key={placement} style={row}>
        <HkHoverRevealAction
          placement={placement}
          forceRevealed
          v-slots={{
            default: () => <span>{caption}</span>,
            extension: () => <HkIconButton icon="Pencil" size={24} aria-label="Edit" />,
          }}
        />
      </div>
    ))}
  </div>
);
```

```hikari rust
let edit = || rsx! {
    IconButton { icon: Some(MdiIcon::Pencil), size: IconButtonSize::S24, aria_label: Some("Edit".to_string()) }
};
rsx! {
    div { style: "display:flex;flex-direction:column;gap:48px;align-items:flex-start",
        div { style: "display:flex;gap:12px;align-items:center;padding:8px 12px;border:1px solid #e4e4e7;border-radius:6px",
            HoverRevealAction {
                force_revealed: true,
                main: rsx! { span { "Expands to the right (the default)" } },
                extension: Some(edit()),
            }
        }
        div { style: "display:flex;gap:12px;align-items:center;padding:8px 12px;border:1px solid #e4e4e7;border-radius:6px",
            HoverRevealAction {
                placement: HoverRevealPlacement::Left,
                force_revealed: true,
                main: rsx! { span { "Expands to the left" } },
                extension: Some(edit()),
            }
        }
        div { style: "display:flex;gap:12px;align-items:center;padding:8px 12px;border:1px solid #e4e4e7;border-radius:6px",
            HoverRevealAction {
                placement: HoverRevealPlacement::Top,
                force_revealed: true,
                main: rsx! { span { "Expands upward" } },
                extension: Some(edit()),
            }
        }
        div { style: "display:flex;gap:12px;align-items:center;padding:8px 12px;border:1px solid #e4e4e7;border-radius:6px",
            HoverRevealAction {
                placement: HoverRevealPlacement::Bottom,
                force_revealed: true,
                main: rsx! { span { "Expands downward" } },
                extension: Some(edit()),
            }
        }
    }
}
```

## タイミングとタッチ

`hideDelay` はポインタが離れてから拡張部分が残る時間です（デフォルト 140ms）。タッチデバイスにホバーはありません。`touchRevealMode="tap"` ならタッチで開き `touchHideDelay` の間残ります。`"longpress"` ならまず指を `longPressDelay` だけ止める必要があるので、何気ないタップやスワイプでアクションがちらつくことはありません。

```hikari tsx
import { HkHoverRevealAction, HkIconButton } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = {
  display: "flex",
  gap: "12px",
  alignItems: "center",
  padding: "8px 12px",
  border: "1px solid #e4e4e7",
  borderRadius: "6px",
  maxWidth: "420px",
};

export default () => (
  <div style={row}>
    <HkHoverRevealAction
      hideDelay={400}
      touchRevealMode="longpress"
      longPressDelay={600}
      forceRevealed
      v-slots={{
        default: () => <span>Press and hold on a touch screen</span>,
        extension: () => <HkIconButton icon="Pencil" size={24} aria-label="Edit" />,
      }}
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:12px;align-items:center;padding:8px 12px;border:1px solid #e4e4e7;border-radius:6px;max-width:420px",
        HoverRevealAction {
            hide_delay: 400.0,
            touch_reveal_mode: HoverRevealTouchMode::LongPress,
            long_press_delay: 600.0,
            force_revealed: true,
            main: rsx! { span { "Press and hold on a touch screen" } },
            extension: Some(rsx! {
                IconButton { icon: Some(MdiIcon::Pencil), size: IconButtonSize::S24, aria_label: Some("Edit".to_string()) }
            }),
        }
    }
}
```

<!-- api:start -->
## API

### Vue

**プロップ**

| 名前 | 型 | デフォルト | 必須 |
| --- | --- | --- | --- |
| `hideDelay` | `Number` | `140` | — |
| `touchHideDelay` | `Number` | `3000` | — |
| `touchRevealMode` | <code>String as PropType&lt;"tap" &#124; "longpress"&gt;</code> | `"tap"` | — |
| `longPressDelay` | `Number` | `500` | — |
| `as` | `String` | `"span"` | — |
| `placement` | `String as PropType<HoverRevealPlacement>` | `"right"` | — |
| `forceRevealed` | `Boolean` | `false` | — |

**イベント**

| イベント | ペイロード |
| --- | --- |
| `revealChange` | `boolean` |

### Rust

**プロップ** — `HoverRevealAction`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `hide_delay` | `f64` | `140.0` | Mouse-leave hide delay in ms (Vue default 140). |
| `touch_hide_delay` | `f64` | `3000.0` | How long a touch-revealed extension lingers after the finger lifts (Vue default 3000). |
| `touch_reveal_mode` | `HoverRevealTouchMode` | `HoverRevealTouchMode::Tap` | When a touch reveals the extension (Vue default `tap`). |
| `long_press_delay` | `f64` | `500.0` | Rest duration before a `longpress` reveal fires (Vue default 500). |
| `as_tag` | `String` | `"span".to_string()` | The host tag (Vue prop `as`, default `"span"`). |
| `placement` | `HoverRevealPlacement` | `HoverRevealPlacement::Right` | Placement side of the extension (Vue default `right`). |
| `force_revealed` | `bool` | `false` | Pin the extension open (Vue default false). |
| `main` | `Element` | `(empty)` | The main slot. |
| `extension` | `Option<Element>` | `None` | The extension slot (the revealed action cluster). |
| `on_reveal_change` | `Option<EventHandler<bool>>` | `None` | Vue's `revealChange` emit. |

<!-- api:end -->

## 注意

- `revealChange` はまとまりが画面に出ているかを知る必要のあるホストのために、各遷移を新しい状態とともに報告します。
- Vue 形式では `forceRevealed` はそれが変わったときに適用され、それと共にマウントしたときには適用されません。固定状態でマウントされた行は最初のホバーで開き、以降は開いたままです。
- Rust のミラーは状態をプロップではなく DOM ノードに保持し、マウス系のイベントだけを束ねます。タッチ用のノブは、エクスポートされたタッチマシンを自分で動かすホストが読みます。
- 拡張部分は表示されるまで `pointer-events: none` なので、見えないアクションにクリックが当たることはありません。

## アクセシビリティ

- キーボードユーザーは `:focus-within` を通じて拡張部分に届きます。ホストへタブを進めると、フォーカスが移る前に開きます。
- アクションへの唯一の到達経路をホバーの裏に隠さないでください。タッチ画面にホバーはないので、同じアクションをメニューにも用意するか、`touchRevealMode="tap"` のままにしてください。

## 関連コンポーネント

- [HkIconButton](./icon-button.md) — 拡張スロットの通常の中身。
- [HkSupplementInset](./supplement-inset.md) — 1 つのボタン面の内側の補助コントロール。
