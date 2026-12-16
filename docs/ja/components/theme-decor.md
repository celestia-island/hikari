---
title: テーマ装飾
icon: shapes
component:
  layer: layer3
  group: window-desktop
  order: 360
  vue: HkThemeDecor
  rust: ThemeDecor
---

# ThemeDecor

`HkThemeDecor` は装飾**スロット**を周囲のテーマに対して解決し、そのテーマが（あるいは `"*"` フォールバックが、あるいは hikari の内蔵下限が）そのスロットに登録しているものを描画するだけです。契約の全体は*内容のみ、配置はしない*です。**ラッパー要素を描画せず**（解決されたコンポーネントのルートがレイアウトに見えるノードです）、自分で `position` を設定することもありません。

- ページの中の穴の内容がテーマ側の判断であるときに使います。フッターのステータストレイ、セクションのプレースホルダー、背景などです。そうすればホストが各テーマのウィジェットをインポートしなくても、テーマがそこを埋められます。
- `size` は `size` プロップを宣言している装飾に**のみ**転送されます。段階は契約側のもの（`xs` / `sm` / `md` / `lg`）で、既定テーマのトレイが実装しているのは `sm` / `md` / `lg` だけです。
- 未登録のスロットは何も描画しません。プレースホルダーもなく、例外も投げません。「このテーマにトレイはない」は正当な状態で、しかも静かな状態です。 ただし hikari の内蔵下限は `placeholder.screen`、`placeholder.section`、`empty`、`divider`、`emergency.icon`（緊急バンドのグリフ — [EmergencyAlert](./emergency-alert.md)）を登録します。 さらにバンドはこのグリフをフォールバックとして描くため、`initTheme()` なしでも表示されます。
- ページ全体を覆う壁紙は [WallpaperBackdrop](./wallpaper-backdrop.md) で、これ自体がホストが `backdrop` スロットに登録するコンポーネントです。

## インポート

```tsx
import { HkThemeDecor, type HkThemeDecorSize } from "@celestia-island/hikari";
import { registerThemeDecor, registerStandardThemeDecor } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;
use hikari_components::prelude::*; // ThemeDecorProps, rsx!, VNode, Callback
use hikari_components::theme::{ThemeDecor, ThemeDecorRecord};
```

Rust の `ThemeDecor` はクレートのルートではなく **`theme::`** の中にあるので、裸の名前はプレリュードのスコープに入りません。`rsx! { ThemeDecor { … } }` だけでは ``cannot find function `ThemeDecor` in this scope``（E0425）で失敗します。このツリーに対して 4 とおりの書き方をコンパイルしてみました。

| 書き方 | 結果 |
| --- | --- |
| クレート・プレリュードの glob だけを伴う `rsx! { ThemeDecor { … } }` | **失敗** — `E0425: cannot find function, tuple struct or tuple variant \`ThemeDecor\` in this scope` |
| `rsx! { theme::ThemeDecor { … } }` | **失敗** — `error: unexpected token`（`rsx!` のタグは識別子で、パスにはできません） |
| `use hikari_components::theme::ThemeDecor;` の後に `rsx! { ThemeDecor { … } }` | **コンパイル成功** |
| `use hikari_components::theme::theme_decor::{ThemeDecor, ThemeDecorRecord};` の後に裸のタグ | **コンパイル成功** |

うまくいくどちらの形も、同じブロックの中で `rsx!` 式の**前に**置く名前付きインポートです。以下の例がサブツリー形（`theme::theme_decor::…`）を使っているのは、2 つの項目が実際に住んでいるモジュールであり、`ThemeDecorRecord` も一緒に持ち込めるからです。

## レコード、解決の順序、`render` が受け取るもの

Rust 側では登録は `ThemeDecorRecord` です。レジストリはホストが所有し、プロップとして渡すので、コンポーネント自体は純粋です。

```text
ThemeDecorRecord { theme_id, slot, builtin, declares_size, render }
```

解決は 3 段のはしごで、段階は区別されたままです。まず**完全一致**のテーマ id、次に `"*"` ワイルドカード、そして `builtin` の下限です。スロットに何もなければ何にも解決されません。`render` は `Callback<Option<String>, Element>` で、受け取るのは**実際に転送されたサイズ**です。プロップの組み立て（登録された既定値にホストの上書きをマージする）はその中で行われるので、Vue の優先規則「明示的な `size` は対象がそれを宣言しているときだけ届く」が保たれます。

```hikari tsx
import { HkThemeDecor } from "@celestia-island/hikari";

export default () => (
  <div style={{ display: "flex", gap: "16px", alignItems: "center", minHeight: "48px" }}>
    <HkThemeDecor slot="status.tray" size="sm" />
    <HkThemeDecor slot="status.tray" size="md" />
    <HkThemeDecor slot="placeholder.section" />
  </div>
);
```

```hikari rust
use hikari_components::theme::theme_decor::{ThemeDecor, ThemeDecorRecord};

// One registry, host-owned: an exact-theme tray and a wildcard placeholder.
let registry = vec![
    ThemeDecorRecord {
        theme_id: "night".to_string(),
        slot: "status.tray".to_string(),
        builtin: false,
        declares_size: true,
        render: Callback::new(|size: Option<String>| {
            let size = size.unwrap_or_else(|| "md".to_string());
            rsx! { div { class: "host-tray", {format!("status tray ({size})")} } }
        }),
    },
    ThemeDecorRecord {
        theme_id: "*".to_string(),
        slot: "placeholder.section".to_string(),
        builtin: false,
        declares_size: false,
        render: Callback::new(|_size: Option<String>| {
            rsx! { div { class: "host-placeholder", "Nothing here yet" } }
        }),
    },
];
rsx! {
    div { style: "display:flex;gap:16px;align-items:center;min-height:48px",
        ThemeDecor {
            slot: "status.tray".to_string(),
            theme_id: "night".to_string(),
            registry: registry.clone(),
            size: Some("sm".to_string()),
        }
        ThemeDecor {
            slot: "placeholder.section".to_string(),
            theme_id: "day".to_string(),
            registry,
            size: None,
        }
    }
}
```

2 つ目の装飾はワイルドカード段階が働いている例です。`theme_id: "day"` はどの完全一致のレコードにも当たらないので、代わりに `"*"` のプレースホルダーが解決されます。その `declares_size` は `false` なので、ホストが渡した `size` が DOM ノードに漏れることはありません。

## サイズ、上書き、2 つのリアクティブな軸

Vue の `decorProps` は登録された既定値より優先されるホストの上書きです。`size` との関係は対象によります。装飾が `size` プロップを**宣言している**ときは、明示的な `size` が勝ち、`decorProps.size` は無視されます。**宣言していない**ときは、明示的な `size` は捨てられ、`decorProps` がそのまま転送されます。そのため `decorProps` の中の `size` キーは、プロップとは違って Vue の属性フォールスルーにより対象の DOM ノードに届きます。Rust ミラーも同じ優先順位を保ち、Vue の内省（`declaresSize`）の代わりをレコード上の `declares_size` が務めます。

Vue では解決が両方の軸でリアクティブです。`useTheme().currentTheme` を切り替えるとその場で再解決され、初回描画の後に登録が届いても再解決されます（`themeDecorVersion`）。要素が再マウントされるのは、新しいテーマが別のコンポーネントに解決されるときだけです。これは Vue 自身の vnode 型の規則であり、このコンポーネントが付け加えたものではありません。

**[D]** Rust ミラーにはリアクティブ性がまったくありません。テーマの切り替えや遅れて届いた登録による再解決は、**ホストが新しいプロップで再描画する**ことで起きます。これが文書化された差分であり、そちらでレジストリが明示的なプロップになっている理由です。

```hikari tsx
import { HkThemeDecor } from "@celestia-island/hikari";
import { ref } from "vue";

const slots = ["status.tray", "status.tray", "placeholder.section"] as const;
const sizes = ["sm", "lg", undefined] as const;
const showTray = ref(true);

export default () => (
  <div style={{ display: "grid", gap: "12px", width: "360px" }}>
    {slots.map((slot, index) => (
      <div key={`${slot}-${index}`} style={{ minHeight: "40px", borderTop: "1px solid rgb(var(--color-text) / 10%)" }}>
        <HkThemeDecor slot={slot} size={sizes[index]} decorProps={{ "data-host": "demo" }} />
      </div>
    ))}
    <button type="button" onClick={() => { showTray.value = !showTray.value; }}>
      {showTray.value ? "Unmount the tray" : "Mount the tray"}
    </button>
    {showTray.value ? <HkThemeDecor slot="status.tray" size="md" /> : null}
  </div>
);
```

```hikari rust
use hikari_components::theme::theme_decor::{ThemeDecor, ThemeDecorRecord};

// A decor that does NOT declare `size`: the forwarded size is dropped, so
// no stray `size` attribute reaches its DOM node.
let plain = ThemeDecorRecord {
    theme_id: "*".to_string(),
    slot: "placeholder.section".to_string(),
    builtin: false,
    declares_size: false,
    render: Callback::new(|size: Option<String>| {
        let marker = size.unwrap_or_else(|| "none".to_string());
        rsx! { div { class: "host-placeholder", {format!("forwarded size: {marker}")} } }
    }),
};
let registry = vec![plain];
rsx! {
    div { style: "display:grid;gap:12px;width:360px",
        // Asks for lg, but `declares_size` is false — nothing is forwarded.
        ThemeDecor {
            slot: "placeholder.section".to_string(),
            theme_id: "day".to_string(),
            registry: registry.clone(),
            size: Some("lg".to_string()),
        }
        // An unregistered slot renders nothing at all: no wrapper, no gap.
        ThemeDecor {
            slot: "status.tray".to_string(),
            theme_id: "day".to_string(),
            registry,
            size: None,
        }
    }
}
```

2 枚目のカードは空スロットの契約を 1 行で示しています。スロットは何にも解決されず、コンポーネントは空の vnode を返すので、グリッドの行は穴を残さずに潰れます。

<!-- api:start -->
## API

### Vue

**プロップ**

| 名前 | 型 | デフォルト | 必須 |
| --- | --- | --- | --- |
| `slot` | `String as PropType<ThemeDecorSlot>` | — | ✓ |
| `size` | <code>String as PropType&lt;HkThemeDecorSize &#124; undefined&gt;</code> | `undefined` | — |
| `decorProps` | <code>Object as PropType&lt;Record&lt;string, unknown&gt; &#124; undefined&gt;</code> | `undefined` | — |
| `fallback` | <code>Object as PropType&lt;Component &#124; undefined&gt;</code> | `undefined` | — |

### Rust

**プロップ** — `ThemeDecor`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `slot` | `String` | `""` | The decor slot to resolve (Vue: required, e.g. `status.tray`). |
| `theme_id` | `String` | `""` | The ambient theme id (Vue: `useTheme().currentTheme`). |
| `registry` | `Vec<ThemeDecorRecord>` | `Vec::new()` | The registry snapshot (Vue: the module-level reactive table; the host re-renders on registration or theme change). |
| `size` | `Option<String>` | `None` | Forwarded to the decor when its record declares a `size` prop (Vue: string-only ladder <code>xs&#124;sm&#124;md&#124;lg</code>, default undefined). |

<!-- api:end -->

## アクセシビリティ

- コンポーネント自身の要素を描画しないので、role も名前もランドマークも提供しません。支援技術が見るのは、解決された装飾そのものです。アクセシブル名が必要な装飾は、自分でそれを備える必要があります。
- 未登録のスロットは何も描画しません。「空のトレイ」のプレースホルダーを読み上げることも、捕まえるべきエラーもありません。別のものを示す必要のあるホストは `fallback` コンポーネントを HkThemeDecor に渡します。何も登録されていないとき、スロット内にそれが描画されます（緊急バンドは床グリフでこうしています）。
- `size` はそのプロップを宣言している装飾にだけ転送されるので、サイズを間違って渡した装飾が DOM ノードに余計な `size="md"` 属性を載せることはありません。転送規則がもたらすアクセシビリティ寄りの利点はこれだけです。
- `backdrop` スロットは [WallpaperBackdrop](./wallpaper-backdrop.md) が登録する場所で、そのコンポーネントはルートに `aria-hidden="true"` を付けます。それ以外のスロットに登録された装飾を隠すか名付けるかは、ホスト自身の責任です。
- `backdrop` スロットに登録された装飾は、ビューポート固定の層なので、transform や filter が掛かった祖先の中にマウントしてはいけません。

## 関連コンポーネント

- [WallpaperBackdrop](./wallpaper-backdrop.md) — `backdrop` スロットに出荷済みのインストーラーであり、hikari がホストに明示的な登録を期待する唯一の装飾です。
