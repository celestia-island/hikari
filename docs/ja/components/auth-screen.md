---
title: 認証画面
icon: monitor
component:
  layer: layer3
  group: auth-identity
  order: 20
  vue: HkAuthScreen
---

# AuthScreen

`HkAuthScreen` は Celestia のすべての認証ページ（ログイン、登録、OAuth の承認）のページレベルのシェルです。積み重ねた 3 つの flex 行からなります。ヘッダー帯、認証カードを収めるステージ、そしてコンプライアンスの行を載せるフッターです。伸縮する行はステージだけなので、垂直方向の中央寄せは構造で決まります。ヘッダーとフッターがどれだけ伸びても、カードは残りの中央に位置します。

- サーフェスがパネルではなくページ全体であるときに使います。`min-height: 100dvh` を確保し、フォームカードが持つべきでないヘッダー／フッターの幾何を所有します。
- 中央寄せの契約こそがこのシェルの存在理由です。ホスト側はこれまで逸脱していました（あるアプリは `2rem auto 0` のマージンでカードを上に固定し、別のアプリは自前のクロームから `calc(100dvh - footer - strip)` の式を導いていました）。ファミリー共通の幾何はここに置きます。
- ステージは子の幅を決して制限しません。カード自身が上限を持ちます（`--hk-auth-card-max-width`。[AuthCard](./auth-card.md) 参照）。ステージが子を狭めてしまうシェルは、この契約を分岐させることになります。
- このコンポーネントは **Vue 専用** です。Rust クレートには `AuthScreen` のミラーがないので、Rust で描画するサインインページは 3 つの行を自分で組み立てます。

## インポート

```tsx
import { HkAuthScreen, type HkAuthScreenComplianceEntry } from "@celestia-island/hikari";
```

`HkAuthScreen` はプロップ 2 つとスロット 3 つを持ち、そのどれも省略できます。空の `<HkAuthScreen />` もヘッダーもフッターもない、中央寄せされた有効なステージです。

## 3 つの行と、行が描画される条件

行はそれぞれ独立に決まります。

- `div.hk-auth-screen-header` は `header` スロットが渡されたとき **だけ** 描画されます。全幅の素の帯で、ブランドの行、ロケール選択、ホストが置くもの何でもが入ります。
- `main.hk-auth-screen-stage` は常に描画されます。伸縮する中央の行（`flex: 1 1 auto`）で、`align-items: center` と `justify-content: center` を持ち、`var(--space-24, 1.5rem)` のパディングが付きます。デフォルトスロットを保持します。
- `div.hk-auth-screen-footer` は `footer` スロットが渡されたとき **または** `compliance` に項目があるときに描画されます。フッタースロットの中身が先、コンプライアンスのブロックが後に来ます。

知っておく価値があるのは最後の条件です。コンプライアンスの行だけでもフッターは生成され、フッタースロットだけでも生成されます。どちらもない場合はフッター要素がまったく存在しません。ビューポートの底に空白パディングの帯が残ることはありません。

```hikari tsx
import { HkAuthCard, HkAuthScreen } from "@celestia-island/hikari";

export default () => (
  <div style={{ height: "420px", overflow: "hidden", border: "1px solid var(--border-faint, #e5e5e5)", borderRadius: "8px" }}>
    <HkAuthScreen
      v-slots={{
        header: () => <div style={{ padding: "12px 16px", fontWeight: "700" }}>Celestia</div>,
        default: () => (
          <HkAuthCard title="Sign in" subtitle="Continue to your workspace">
            <p>The stage centres whatever the card is.</p>
          </HkAuthCard>
        ),
      }}
    />
  </div>
);
```

この例ではシェルを枠で囲っています。シートがルートに `min-height: 100dvh` を要求するからです。ドキュメントのステージでは、シェルはその中に収まるのではなくプレビュー領域全体を取ってしまいます。ツリー内での唯一の利用者である [AuthHandoff](./auth-handoff.md) は逆の使い方、つまり枠で囲まずページ全体として使っており、それが意図された使い方です。枠で囲んだ実例がそれでも動くのは `min-height` のおかげです。ルートはコンテナから逃げずにコンテナまで伸びるので、境界のあるペインの中でシェルをマウントするホストは、ページサイズのオーバーレイではなく、ペインと同じ高さのシェルを得ます。

## コンプライアンスフッター

`compliance` は `{ title, url? }` の項目のリストです。ICP の登録番号、公安の届出、システム名などが入ります。各項目は `0.75rem` の控えめなテキストの 1 行として、中央寄せで自前の列に描画されるので、登録番号が途中で折り返されることはありません。

`url` を持つ項目は `rel="noopener noreferrer"` 付きで新しいタブで開く `<a>` として描画され、持たない項目は `<span>` として描画されます。リスト全体は `nav.hk-auth-screen-compliance` で、そのアクセシブルな名前は `complianceAriaLabel` から来ます。プロップが未設定のときはランドマークは名前なしのままです。これは意図的なもので（届出リンクの nav は自己説明的です）、自前のローカライズ文言を持つスクリーンリーダー向けホストが渡すべき唯一のものです。

デプロイ先は値を自前の設定から用意します。hikari は与えられたものを描画するだけで、何も検証しません。

```hikari tsx
import { HkAuthScreen, type HkAuthScreenComplianceEntry } from "@celestia-island/hikari";

const filings: HkAuthScreenComplianceEntry[] = [
  { title: "Example ICP filing 12345-1", url: "https://example.com/registry" },
  { title: "Example public-security filing 67890" },
];

export default () => (
  <div style={{ height: "300px", overflow: "hidden", border: "1px solid var(--border-faint, #e5e5e5)", borderRadius: "8px" }}>
    <HkAuthScreen complianceAriaLabel="Filings" compliance={filings}>
      <p>Stage content sits between the two strips.</p>
    </HkAuthScreen>
  </div>
);
```

## サインインページの組み立て

完全な認証ページは、シェルに加えてステージ内の [AuthCard](./auth-card.md)、そして帯にホストが望むクロームです。フッタースロットは「アカウントをお持ちでない方」のリンクやロケール選択を、届出の上に置く場所です。

flex モデルからは 2 つの帰結があります。

- ステージの高さは「残り」なので、非常に高いカードはページをスクロールさせます。カードが圧縮されることはありません。シェル自身のスクロールコンテナはありません。
- `100vh` ではなく `100dvh` を使うことで、モバイルブラウザーのクロームがフッターを切り取るのを防ぎます。アドレスバーが畳まれると、シェルはビジュアルビューポートに追従します。

```hikari tsx
import { HkAuthCard, HkAuthScreen, HkButton, HkInput } from "@celestia-island/hikari";

export default () => (
  <div style={{ height: "420px", overflow: "hidden", border: "1px solid var(--border-faint, #e5e5e5)", borderRadius: "8px" }}>
    <HkAuthScreen
      v-slots={{
        header: () => <div style={{ padding: "12px 16px", fontWeight: "700" }}>Celestia</div>,
        default: () => (
          <HkAuthCard
            title="Sign in"
            subtitle="Continue to your workspace"
            v-slots={{ footer: () => <a href="#register">Need an account?</a> }}
          >
            <div style={{ display: "grid", gap: "12px" }}>
              <HkInput label="Email" type="email" placeholder="you@example.com" />
              <HkButton variant="primary" block>Continue</HkButton>
            </div>
          </HkAuthCard>
        ),
        footer: () => <span style={{ opacity: "0.7" }}>Example deployment</span>,
      }}
    />
  </div>
);
```

<!-- api:start -->
## API

### Vue

**プロップ**

| 名前 | 型 | デフォルト | 必須 |
| --- | --- | --- | --- |
| `compliance` | `Array as PropType<HkAuthScreenComplianceEntry[]>` | `() => []` | — |
| `complianceAriaLabel` | `String` | `undefined` | — |

<!-- api:end -->

## アクセシビリティ

- ステージは本物の `<main>` 要素なので、シェルをルートにしたページは自動的に `main` ランドマークを得ます。1 つのページに 2 つのシェルをマウントすると `main` ランドマークが 2 つになりますが、そうすべきページはありません。シェルは 1 文書に 1 つです。
- ヘッダー帯は `<header>`、フッターは `<footer>` です。文書のトップレベルではこれらは `banner` と `contentinfo` のランドマークに対応します。シェルを article や section の中で入れ子にすると対象が限定されるので、シェルは他のランドマーク領域の外に保ってください。
- コンプライアンスのブロックは `complianceAriaLabel` を渡さない限り名前のない `nav` です。複数の `nav` ランドマークを持つページ（届出とヘッダーメニュー）では、ランドマーク間の移動で区別できるようこちらに名前を付けるべきです。
- 届出リンクは新しいタブで開く普通のアンカーです。リンクテキストで新しいタブを告げるものは何もありません。`rel="noopener noreferrer"` はセキュリティの契約であってヒントではありません。文言が重要な場合は `title` に入れてください（「新しいタブで登録簿を開きます」）。
- フッター全体は `color-mix(in srgb, rgb(var(--color-text)) 55%, transparent)` で塗られます。弱いインク専用のトークンではなく、控えめなインクです。背景自体が淡い色のページでは、画面で最も静かなテキストになります。届出を訪問者が読むべきものなら、コントラストを確認してください。
- シェルはフォーカス管理もキーボード処理も追加しません。フォーカス順は単に 3 つの行の読み上げ順であり、それは視覚的な順序でもあります。

## 関連コンポーネント

- [AuthCard](./auth-card.md) — ステージに入るカード。
- [AuthHandoff](./auth-handoff.md) — フォームのないサインイン画面で、すでにこのシェルを組み合わせています。
- [CornerText](./corner-text.md) — アプリ内ページのヘッダーやフッターの隅に向けた、同じクローム控えめのテキスト用レーン。
