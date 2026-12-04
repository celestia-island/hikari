---
title: MenuPanel メニューパネル
icon: panel-right-open
component:
  layer: layer2
  group: menus-tabs
  order: 50
  vue: HkMenuPanel
  rust: MenuPanel
---

# MenuPanel

`HkMenuPanel` は切り離せるメニューのコンテナです。行を縦に並べる 1 つの `div` で、メニューのリストが繰り返し間違えてきた 1 つのレイアウトの制約を引き受けます。管理画面のドロワーは 3 つのパディング（ドロワーの本文、サイドバーのパネル、ナビゲーションの行）を入れ子にするので、手で組んだ footer のメニューは、上のナビゲーションの項目と左端を揃えるためにアプリごとの CSS が必要でした。パネルがそれを引き受けます。ナビゲーションの行と同じインセットでパディングし、その行はナビゲーションの行自身のパディングを運ぶので、メニューの行はパネルがどこに置かれてもナビゲーションのテキストの端に着地します。

- Vue の形式は純粋な殻です。ドロワーやポップオーバーへの依存も、状態も、emit もありません。ドロワーの footer、ポップアップの本文、ドロップダウン、その他の任意のホストに、行の縦のリストとして置いてください。
- 行は別のコンポーネントです。アクションには [MenuActionItem](./menu-action-item.md)、人物やワークスペースのヘッダーには [MenuIdentityItem](./menu-identity-item.md)、キャプション付きの連なりには [MenuSection](./menu-section.md) を使います。
- トリガーから開いてカスケードするメニューには [HkMenu](./menu.md) を使ってください。独自の行を描画し、このパネルは使いません。Rust クレートの古いインラインのメニューは [Menu (legacy)](./menu-legacy.md) です。

## インポート

```tsx
import { HkMenuPanel } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // MenuPanel
use hikari_components::prelude::*; // MenuPanelProps, rsx!, VNode
```

Rust の形式は通常の関数 `MenuPanel(MenuPanelProps { … })` です。`rsx!` の中ではどのプロップも省略できます。`label` のデフォルトは `None`（`aria-label` 属性がまったく付かず、Vue の `undefined` と一致します）で、`children` は空の vnode です。どちらの形式も同じスタイルシートを出荷するので、クラス名はリテラルで同一です。どちら側でも `.hk-menu-list` です。

殻と、スタイルシートが所有するもの

どちらの形式も同じ 3 つだけを描画し、それ以外は何もしません。クラス `hk-menu-list`、`role="menu"`、そして `aria-label`（`label` が nullish でないときにだけ書かれます）を持つ `div` が、ホストが渡した行を囲みます。

目に見えるものはすべてスタイルシートから来ます。

- パネルは 4px の間隔を持つ flex の列なので、ホストが余白を足さなくても行が詰まって積み重なります。
- そのインライン方向のパディングは `--hk-menu-panel-inset`（デフォルトは 12px、縦は 8px）で、これはナビゲーションのサイドバーの本文自身のインセットです。別のコンテナに対してパネルをアンカーし直すにはトークンを上書きしてください。
- パネルは `--hk-menu-section-gap` を自身の 4px の行のリズムで再公開するので、パネルに移された [MenuSection](./menu-section.md) はセクションの文法のより小さなデフォルトではなく、周りの行に揃います。

空の `label` は**保たれ**、落とされません。Vue は `""` に対して `aria-label=""` を書き、Rust の形式も `Some("")` に対して同じことをします。属性を省くのは `None` だけです。

```hikari tsx
import { HkMenuActionItem, HkMenuIdentityItem, HkMenuPanel, HkMenuSection } from "@celestia-island/hikari";
import { HelpCircle, LogOut, Settings, Shield } from "lucide-vue-next";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "272px", background: "#ffffff" };

export default () => (
  <div style={frame}>
    <HkMenuPanel label="Account menu">
      <HkMenuIdentityItem name="Ada Lovelace" subtitle="ada@example.com" />
      <HkMenuSection label="Workspace">
        <HkMenuActionItem label="Settings" icon={<Settings size={14} />} />
        <HkMenuActionItem label="Permissions" icon={<Shield size={14} />} />
      </HkMenuSection>
      <HkMenuSection label="Support">
        <HkMenuActionItem label="Help" icon={<HelpCircle size={14} />} />
        <HkMenuActionItem label="Log out" icon={<LogOut size={14} />} danger />
      </HkMenuSection>
    </HkMenuPanel>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:272px;background:#ffffff",
        MenuPanel {
            label: Some("Account menu".to_string()),
            MenuIdentityItem {
                name: "Ada Lovelace".to_string(),
                subtitle: "ada@example.com".to_string(),
            }
            MenuSection {
                label: "Workspace".to_string(),
                children: rsx! {
                    button { class: "hk-menu-action-item", role: "menuitem",
                        span { class: "hk-menu-action-item__label", "Settings" }
                    }
                    button { class: "hk-menu-action-item", role: "menuitem",
                        span { class: "hk-menu-action-item__label", "Permissions" }
                    }
                },
            }
            MenuSection {
                label: "Support".to_string(),
                children: rsx! {
                    button { class: "hk-menu-action-item", role: "menuitem",
                        span { class: "hk-menu-action-item__label", "Help" }
                    }
                    button { class: "hk-menu-action-item hk-menu-action-item--danger", role: "menuitem",
                        span { class: "hk-menu-action-item__label", "Log out" }
                    }
                },
            }
        }
    }
}
```

行: ミラーを提供するものと、そうでないもの

パネル自身の面はどちら側でも同一ですが、行はそうではありません。

- `MenuIdentityItem` と `MenuSection` はこのクレートに Rust のミラーがあり、これらのスタイルシートを共有するので、上の Rust の例はそれらを直接使い、2 つのプレビューは同じヘッダーの行と同じキャプション付きの帯を描きます。
- `MenuActionItem` には Rust のミラーが**ありません**。Rust のパネルではアクションの行はホストのマークアップです。アクションの行のクラスを運ぶ `button` で、上のフェンスが書いているのはそれです。これはパネルが埋められない隙間ではありません。パネルは行を並べるだけで、行は決して描きません。
- Vue の行は `click` を emit し、自身の `disabled` を扱います。Rust の行はホストが置いた任意の要素なので、そこの無効なアクションの行はホスト自身のボタンの `disabled` 属性（またはハンドラーの省略）を意味します。

```hikari tsx
import { HkMenuActionItem, HkMenuPanel } from "@celestia-island/hikari";
import { Archive, Copy, Star, Trash2 } from "lucide-vue-next";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "240px", background: "#ffffff" };

export default () => (
  <div style={frame}>
    <HkMenuPanel label="Row actions">
      <HkMenuActionItem label="Star" icon={<Star size={14} />} />
      <HkMenuActionItem label="Duplicate" icon={<Copy size={14} />} />
      <HkMenuActionItem label="Archive" icon={<Archive size={14} />} active />
      <HkMenuActionItem label="Delete" icon={<Trash2 size={14} />} danger />
      <HkMenuActionItem label="Restore" icon={<Archive size={14} />} disabled />
    </HkMenuPanel>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:240px;background:#ffffff",
        MenuPanel {
            label: Some("Row actions".to_string()),
            button { class: "hk-menu-action-item", role: "menuitem",
                span { class: "hk-menu-action-item__label", "Star" }
            }
            button { class: "hk-menu-action-item", role: "menuitem",
                span { class: "hk-menu-action-item__label", "Duplicate" }
            }
            button { class: "hk-menu-action-item", role: "menuitem", "data-active": "true",
                span { class: "hk-menu-action-item__label", "Archive" }
            }
            button { class: "hk-menu-action-item hk-menu-action-item--danger", role: "menuitem", "data-danger": "true",
                span { class: "hk-menu-action-item__label", "Delete" }
            }
            button { class: "hk-menu-action-item", role: "menuitem", disabled: true,
                span { class: "hk-menu-action-item__label", "Restore" }
            }
        }
    }
}
```

`active` / `danger` / `disabled` の面は、共有のメニュー項目の文法の `[data-active]` / `[data-danger]` / ネイティブの `disabled` 属性です。Rust ではそれらを刻むのはホストの仕事なので、フェンスはそれを手で書いています。

<!-- api:start -->
## API

### Vue

**プロップ**

| 名前 | 型 | デフォルト | 必須 |
| --- | --- | --- | --- |
| `label` | `String` | `undefined` | — |

### Rust

**プロップ** — `MenuPanel`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `label` | `Option<String>` | `None` | Accessible label for the menu list (Vue: `label`, default undefined). |
| `children` | `Element` | `(empty)` | The menu rows (Vue: the default slot — `HkMenuActionItem`, `HkMenuIdentityItem`, `HkMenuSection`…, in host order). |

<!-- api:end -->

## アクセシビリティ

- パネルはメニューの面です。`role="menu"` を持ち、渡されていれば `label` で名付けられます。名前のないパネルは名前のないメニューです。スクリーンリーダーが 1 つのページの複数のリストを見分けられるよう、ラベル（「Account menu」「Row actions」など）を渡してください。
- ロールはキーボードの契約を伴いますが、殻はそれを実装していません。矢印キーの移動も、`tabindex` の管理も、`aria-activedescendant` もありません。存在するキーボードの挙動を提供するのはホストの行であり、アクションの行が `div` ではなく本物の `button` であるべき理由でもあります。
- 空の `label` も `aria-label=""` を書き、メニューを名前なしのままにするのではなく空文字列で名付けます。言うことが何もないなら `""` を渡すのではなくプロップを省いてください。
- Rust 側でも殻はまったく同じ属性を描画するので、同じ 3 点が当てはまります。そこの行はホストのマークアップで、独自のロールを運びます。

## 関連コンポーネント

- [MenuActionItem](./menu-action-item.md) — パネルがたいてい詰められるアクションの行です。
- [MenuIdentityItem](./menu-identity-item.md) — 識別のヘッダーの行で、Rust でもミラーされています。
- [MenuSection](./menu-section.md) — キャプション付きの行の連なりで、パネルの `--hk-menu-section-gap` を拾います。
- [HkMenu](./menu.md) — カスケードするトリガー駆動のメニューで、このパネルの上には組まれていません。
