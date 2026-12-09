---
title: サイドバー
icon: panel-left-open
component:
  layer: layer2
  group: navigation
  order: 40
  vue: HkSidebar
---

# Sidebar

`HkSidebar` はナビゲーションリストが入るドッキングパネルです。`<aside>` の中の `<nav>` の中に、`<header>` の帯、スクロールする `<body>`、`<footer>` の帯が入ります。手作りのパネルが何度も間違えてきた 3 つのことを引き受けます。密度の変化を通じて本体を追従するオーバーレイスクロールバー、折りたたみを越えて残るスクロール位置、そして `collapsible` を付けたときのアイコンレール機能一式、つまりホバーで現れるトグル、ホバーで覗くドロワー、レールと全幅の密度の間の幅の受け渡しです。

- `mobile` を付けると同じパネルが全画面のドロワーになります。ホストが開閉し、オーバーレイ領域のクリックが `close` を emit します。
- 本体の中の行は [NavItem](./nav-item.md)、または [NavSidebar](./nav-sidebar.md) のバンド全体です。ページの上にあるパンくずの軌跡は [Breadcrumb](./breadcrumb.md) です。
- このページは Vue 専用です。Rust クレートの `Sidebar` は Rust クレートのネイティブコンポーネント（ミラー以前のオリジナル）で [Sidebar (Rust)](./sidebar-rust.md) に文書化されているため、このパネルのミラーは存在しません。レールの切り替え自体は [SidebarRailToggle](./sidebar-rail-toggle.md)、その内容の受け渡しは [SidebarRailSwap](./sidebar-rail-swap.md) を参照してください。

## インポート

```tsx
import { HkSidebar, type HkSidebarSlots, useSidebarRail } from "@celestia-island/hikari";
```

## 帯、幅、スロット

パネルを埋めるのは 3 つのスロットです。`header`（本体の上の固定の帯）、`default`（スクロールする本体）、`footer`（その下の固定の帯）です。いずれも省略でき、本体は存在する帯の間の空間を常に取ります。

`width` は全幅時のレイアウト幅（既定 `280px`）、`collapsedWidth` はアイコンレールの幅（既定 `56px`）です。ドッキング中はホストのインライン幅とパネル自身の幅の両方がインラインに書かれるので、パネルはホストが与える列の中で自分をサイズし、折りたたみはレイアウトを再マウントするのではなく幅をアニメーションさせます。レールの幅はスタイルシートの `--hk-sidebar-rail-w` トークンにも流れ込み、本体のインラインのパディングを計算するので、アイコンだけの行はどの幅を選んでも正確な正方形のままです。

```hikari tsx
import { HkSidebar, HkNavItem } from "@celestia-island/hikari";
import { Cable, LayoutDashboard, Settings } from "lucide-vue-next";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { height: "320px", display: "flex", background: "#eef2f7" };
const content: CSSProperties = { flex: 1, padding: "24px" };

export default () => (
  <div style={frame}>
    <HkSidebar width="248px">
      {{
        header: () => <strong>Acme</strong>,
        default: () => (
          <nav>
            <HkNavItem active to="/dashboard" v-slots={{ icon: () => <LayoutDashboard size={16} /> }}>
              Overview
            </HkNavItem>
            <HkNavItem to="/connections" v-slots={{ icon: () => <Cable size={16} /> }}>
              Connections
            </HkNavItem>
            <HkNavItem to="/settings" v-slots={{ icon: () => <Settings size={16} /> }}>
              Settings
            </HkNavItem>
          </nav>
        ),
        footer: () => <small>Signed in as ada@example.com</small>,
      }}
    </HkSidebar>
    <div style={content}>The content column keeps its own layout.</div>
  </div>
);
```

## 折りたたみ可能なレール

`collapsible` はレール機能のオプトインです。これがないパネルは素の静的なサイドバーで、`collapsed` はトグルも覗きもない、見た目だけの 56px のレール姿に切り替えるだけです。これを付けると、4 つのことが起こります。

- [SidebarRailToggle](./sidebar-rail-toggle.md) がパネルの内側にマウントされ、コンテンツ側の枠線をまたぎ、領域がホバーまたはフォーカスされるまで見えません。
- 折りたたまれている間、レール上で `peekDelay` ミリ秒（既定 400）ポインターを止めると、パネルが**ピーク**として開きます。コンテンツの上にスライドして出るオーバーレイで、レイアウトのボックスはレール幅のままなので、コンテンツの列は決してずれません。
- 領域を離れるとピークが閉じる前に `peekGrace`（既定 150）が始まり、その窓の中で入り直せば取り消されるので、斜めのポインター移動でちらつきません。Escape は開いているピークを即座に閉じます。
- `collapsed` が **v-model のチャネル**になります。トグルが内部状態を反転し、`update:collapsed` を emit します。外部からの変更が届くとプロップが状態を同期させるので、フラグを永続化するホストはそれを渡し続けられます。

本体のスロットはスコープ付きで、`{ collapsed, peeking, closePeek }` を受け取ります。`collapsed` は現在の世代を所有する密度で、true ならアイコンだけの行を、false なら全行を描画します。`closePeek` は、行のクリックでシェル自身のナビゲートハンドラーと同じようにピークを閉じるために使います。

`peekDelay` と `peekGrace` が 2 つのタイミングのつまみで、状態機械はどちらも 0 で下限を切ります。`peekDelay` が 0 ならポインターが構えた途端に待ち時間なしでピークが開き、`peekGrace` が 0 ならポインターが離れた瞬間に再入の窓なしで閉じます。

```hikari tsx
import { HkSidebar, HkNavItem } from "@celestia-island/hikari";
import { Cable, LayoutDashboard, Settings } from "lucide-vue-next";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { height: "320px", display: "flex", background: "#eef2f7" };
const content: CSSProperties = { flex: 1, padding: "24px" };

export default () => {
  const collapsed = ref(true);
  return (
    <div style={frame}>
      <HkSidebar
        collapsible
        width="240px"
        collapsedWidth="56px"
        collapsed={collapsed.value}
        onUpdate:collapsed={(value: boolean) => { collapsed.value = value; }}
      >
        {{
          header: () => <strong>{collapsed.value ? "A" : "Acme"}</strong>,
          default: (scope: { collapsed: boolean; peeking: boolean }) => (
            <nav>
              <HkNavItem active to="/dashboard" v-slots={{ icon: () => <LayoutDashboard size={16} /> }}>
                {scope.collapsed ? "" : "Overview"}
              </HkNavItem>
              <HkNavItem to="/connections" v-slots={{ icon: () => <Cable size={16} /> }}>
                {scope.collapsed ? "" : "Connections"}
              </HkNavItem>
              <HkNavItem to="/settings" v-slots={{ icon: () => <Settings size={16} /> }}>
                {scope.collapsed ? "" : "Settings"}
              </HkNavItem>
            </nav>
          ),
        }}
      </HkSidebar>
      <div style={content}>Hover the rail to peek; the content column never shifts.</div>
    </div>
  );
};
```

## スクロールとモバイルのドロワー

本体が唯一のスクロール領域です。ヘッダーとフッターは自然な高さを保ち、本体はその帯に付いたオーバーレイスクロールバーを持つので、外枠は他のすべてのスクロールコンテナと共有され、パネルごとの付け替えはありません。スクロール位置は本体が置き換わるときに保存され、入ってくる世代で復元されるので、折りたたみやピークで長いナビゲーションが先頭へ跳ね返ることがなくなりました。本体はスクロールの尾（既定 24px、`--hk-sidebar-scroll-tail`）で終わるので、最後までスクロールしたリストは端に接するのではなく、端の上で目に見えて終わります。

`mobile` はパネルを独自の背景を持つ固定の全ビューポートのドロワーに差し替えます。そのときコンポーネントはインライン幅を一切書かず、背景そのもののクリック（`event.target === event.currentTarget`）が `close` を emit します。モバイルの形が折りたたんで配置されることはありません。ドロワーがモバイルの形であり、レール機能はそこで半分だけ適用されるのではなく無視されます。

```hikari tsx
import { HkSidebar, HkNavItem } from "@celestia-island/hikari";
import { LayoutDashboard, Settings } from "lucide-vue-next";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "24px" };
const band: CSSProperties = { height: "220px", display: "flex", background: "#eef2f7" };
const pane: CSSProperties = { flex: 1, padding: "16px" };

export default () => (
  <div style={frame}>
    <div style={band}>
      <HkSidebar width="200px">
        {{
          default: () => (
            <nav>
              <HkNavItem active to="/dashboard" v-slots={{ icon: () => <LayoutDashboard size={16} /> }}>
                Overview
              </HkNavItem>
              <HkNavItem to="/settings" v-slots={{ icon: () => <Settings size={16} /> }}>
                Settings
              </HkNavItem>
            </nav>
          ),
          footer: () => <small>Body scrolls; bands stay put.</small>,
        }}
      </HkSidebar>
      <div style={pane}>Docked panel.</div>
    </div>
    <div style={band}>
      <HkSidebar width="200px" collapsed>
        {{
          default: () => (
            <nav>
              <HkNavItem active to="/dashboard" v-slots={{ icon: () => <LayoutDashboard size={16} /> }} />
              <HkNavItem to="/settings" v-slots={{ icon: () => <Settings size={16} /> }} />
            </nav>
          ),
        }}
      </HkSidebar>
      <div style={pane}>Presentational rail: no toggle, no peek.</div>
    </div>
  </div>
);
```

<!-- api:start -->
## API

### Vue

**プロップ**

| 名前 | 型 | デフォルト | 必須 |
| --- | --- | --- | --- |
| `collapsed` | `Boolean` | `false` | — |
| `mobile` | `Boolean` | `false` | — |
| `width` | `String` | `"280px"` | — |
| `collapsible` | `Boolean` | `false` | — |
| `collapsedWidth` | `String` | `"56px"` | — |
| `peekDelay` | `Number` | `400` | — |
| `peekGrace` | `Number` | `150` | — |

**イベント**

| イベント | ペイロード |
| --- | --- |
| `close` | — |
| `update:collapsed` | `boolean` |

<!-- api:end -->

## アクセシビリティ

- パネルは `<nav>` を含む `<aside>` です。どちらもコンポーネントからアクセシブル名を得ないので、ナビゲーションのランドマークは名前なしです。ナビゲーションが複数あるページでは、ホストが領域に名前を付けてください。
- レールのトグルは「Collapse sidebar」/「Expand sidebar」と名付けられ、`aria-expanded` を持つ本物のボタンです。`:focus-within` で現れるので、aside へ Tab すると描画され、次の Tab で到達します。フレームワークが閉じつつあるピークからフォーカスを出したときは、`<body>` へ落とすのではなくトグルへ渡します。
- Escape は開いているピークを閉じ、パネルはイベントを止めるので外側のレイヤーもそれを見ません。この結び付けは `collapsible` が有効でレイアウトがモバイルでない間だけ存在します。
- スクロールする本体は既定ではフォーカスできません。キーボードの利用者は行を通じて内容に到達しますが、本体をスクロールできるのはその中の何かにフォーカスしたときだけです。パネルは独自のスクロール停止点を追加しません。
- モバイルのドロワーは全ビューポートのオーバーレイで、フォーカストラップも、背後のページへの `aria-hidden` もありません。そのため下のページはアクセシビリティツリーにも Tab 順にも残ります。開いたときにフォーカスをドロワーへ移すこと、Escape で閉じることはホストの仕事で、コンポーネントは背景のクリックを `close` として報告するだけです。
- `collapsible` のない `collapsed` は見た目だけのものです。レール状態をアナウンスするものはなく、ラベルはホストが本体に描画したもの次第です。

## 関連コンポーネント

- [NavItem](./nav-item.md) — 本体を普通に埋める行で、アイコンと全幅の両方の密度を持ちます。
- [NavSidebar](./nav-sidebar.md) — 行を束ねた既製のバンドで、Vue ではこのパネルの内側にマウントされます。
- [SidebarRailToggle](./sidebar-rail-toggle.md) — `collapsible` が設定されたときにこのパネルがマウントする円形のトグルです。
- [SidebarRailSwap](./sidebar-rail-swap.md) — このパネルが内部で合成する、レールと全幅の内容の受け渡しです。
- [Breadcrumb](./breadcrumb.md) — このパネルが横にドッキングするコンテンツ列の上にある軌跡です。
