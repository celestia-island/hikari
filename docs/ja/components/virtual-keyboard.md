---
title: 仮想キーボード
icon: keyboard
component:
  layer: layer3
  group: window-desktop
  order: 160
  vue: HkVirtualKeyboard
---

# VirtualKeyboard

`HkVirtualKeyboard` はリモートセッションのオンスクリーンキーボードです。3 つのレイアウトが 1 つのキー契約を共有し、自分ではトランスポートを持ちません。ホストはセッション面の下にこれを描画し、`key` イベントをマシンまで運ぶものへ転送します。コンポーネントは接続もセッションも、修飾キーの意味も所有しません。

- 操作者のデバイスが他の方法でマシンに入力できないときに使います。スマートフォン、タブレット、キオスクなど。
- これはキーの**供給源**であり、キーボードのエミュレーターではありません。すべてのキーは DOM の `KeyboardEvent.code` の押下／解放の組を報告し、それを遠端がどう扱うかはホストが決めます。
- このコンポーネントは **Vue 専用**です。Rust クレートにリモート入力のサーフェスはありません。

## インポート

```tsx
import { HkVirtualKeyboard, type VirtualKeyboardLayout } from "@celestia-island/hikari";
```

`HkVirtualKeyboard` は 2 つのプロップと 1 つのイベントを受け取ります:

- `layout`（`"native"`、`"ergonomic"`、`"gaming"`、既定 `"native"`）がキーボードの形を選びます。
- `disabled`（既定 `false`）はすべてのキーをミュートします。
- `key` は DOM の `code` 名（`KeyW`、`ShiftLeft`、`Digit1`、`Numpad7` など）で `(code: string, down: boolean)` を報告します。
- `native` レイアウトは第 3 引数として、隠し入力欄が報告した `KeyboardEvent.key` を加えます。OS ソフトキーボードの Shift/Caps と非 US 配列はすべて `key` に現れ、`code` には決して現れません。印刷可能テキストを変換するホスト（X11 keysym レーン、テキストフィールド）は必ず `key` を優先し、ボタン レイアウトでは `code` にフォールバックしてください（ボタン レイアウトは 2 引数のみを発します）。

## 3 つのレイアウト

**native** は 1 行です。ボタンが隠し `<input>` にフォーカスし（モバイルブラウザーが OS キーボードを出す前に必ず必要になるもの）、Virtual Keyboard API がある環境では `navigator.virtualKeyboard.show()` を呼びます。その入力に打ち込まれたキーは他の押下と同じように `key` で報告されるので、どのレイアウトでもホストは 1 本の流れだけを消費します。

**ergonomic** は物理 104 キー配列を 5 つのゾーンに分けたものです。ファンクションキー列、左手キー、右手キー、ナビゲーションクラスター、テンキー。各ゾーンは単独で折りたため、ナビゲーションクラスターとテンキーは既定で折りたたまれます——3 つの主要グループだけでもスマートフォンのポップオーバーを満たすためです。Shift、ctrl、alt、meta はトグルロック式の修飾キーで、ラッチが目に見えます（`aria-pressed`）。1 回目のタップで `down` を 1 度だけ出し、2 回目のタップで `up` を出します。このレイアウトが描画するのは 104 キーのうち 98 キーです。うち 6 キー（ContextMenu、MetaRight、NumpadEnter、Pause、PrintScreen、ScrollLock）には専用のキーがなく、ナビゲーションクラスターとテンキーは既定で折りたたまれるため初期描画は 72 キーです。

**gaming** はゲームに必要なパッドです。左手の WASD、親指の下のワイドな Space、その横の Shift と Ctrl、上に数字 1–6。修飾キーはラッチではなく押している間**保持**されます。ゲームが消費するのは押された shift であり、キーを離せば修飾キーも離れます。

```hikari tsx
import { HkVirtualKeyboard, type VirtualKeyboardLayout } from "@celestia-island/hikari";
import { ref } from "vue";

const layouts: VirtualKeyboardLayout[] = ["native", "ergonomic", "gaming"];
const current = ref<VirtualKeyboardLayout>("gaming");
const log = ref<string[]>([]);

export default () => (
  <div>
    <div style={{ display: "flex", gap: "8px", marginBottom: "8px" }}>
      {layouts.map((layout) => (
        <button type="button" key={layout} onClick={() => { current.value = layout; }}>
          {layout}
        </button>
      ))}
    </div>
    <HkVirtualKeyboard
      layout={current.value}
      onKey={(code: string, down: boolean) => {
        log.value = [...log.value, `${code} ${down ? "down" : "up"}`].slice(-8);
      }}
    />
    <p>{log.value.join(" · ") || "no keys yet"}</p>
  </div>
);
```

## キー契約

すべてのキーは本物の `<button>` です。フォーカスでき、キー自身の名前で読み上げられ、キーボード利用者も起動できます。モメンタリーキー（文字、数字、Space、矢印）は `pointerdown` で押し、`pointerup`、`pointerleave`、`pointercancel` で離します。キーからドラッグして外れると離し、押しっぱなしで取り残しません。押している間の同じキーの重複押下は何も報告しません。押下／解放は釣り合っています。

ラッチ式の修飾キーは例外です。保持の経路がまったくありません。タップで `down` を 1 度だけ出して目に見える形でラッチし、2 回目のタップで `up` を出します。`aria-pressed` がラッチ状態を運ぶので、支援技術はトグルとして読み取ります。

`disabled` はキーボードをミュートします。すべてのキーが拒否され、`key` イベントは一切出ず、クラスターの見出しは折りたためます（折りたたみは何も出しません）。`disabled` をオンにしたとき、`layout` を切り替えたとき、またはコンポーネントをアンマウントしたときは、押されていたもの・ラッチされていたもの——フォーカス移動をまたいで追跡される native 入力のキーも含めて——を解放します。取り除かれたキーボードが遠端の修飾キーを押しっぱなしに残してはいけないからです。


ホストはこれらのイベントを変換します。RDP 系ホストは `code` をスキャンコードに直接対応付け、字形は無視します。コンソール レーン（X11 keysym）のホストは native レイアウトが付ける字形（すでに Shift 済み・配列どおりの文字）を優先し、字形を持たないボタン レイアウト（ボタンは物理位置）でのみ印刷可能な `code` を自分で対応付けます。字形がちょうど 1 つの印刷可能文字である場合にのみテキストとして扱ってください。native 入力は `Dead`、`Unidentified`、`Process`、`Enter` のような複数文字値も報告し、ホストはそれらを変換してはいけません。native レイアウトは OS キーボードが報告するすべてを転送します（固定研究の外の code も含む）。ホストは知らない code を無視します。

<!-- api:start -->
## API

### Vue

**プロップ**

| 名前 | 型 | デフォルト | 必須 |
| --- | --- | --- | --- |
| `layout` | `String as PropType<VirtualKeyboardLayout>` | `"native"` | — |
| `disabled` | `Boolean` | `false` | — |

**イベント**

| イベント | ペイロード |
| --- | --- |
| `key` | `string, boolean, string` |

<!-- api:end -->

## アクセシビリティ

- キーボード全体はラベル付きの `group`（「Virtual keyboard」）です。各クラスターはその中のラベル付き `group` で、各見出しは `aria-expanded` を持つ `<button>` です。
- キーはアクセシブルな名前を持つボタンです。1 文字キーはそのレジェンドを、名前付きキーはローカライズされた名前（`Escape`、`Page Up`、`Num Lock` など）を使います。
- ラッチ式の修飾キーは `aria-pressed` を露出します。押されているキーは露出しません。押しっぱなしはトグルではないからです。
- native レイアウトの隠し入力は OS キーボードを呼び出す唯一のターゲットです。視覚的に隠れ、Tab 順からも外れています（`tabindex="-1"`、呼び出しボタンからはプログラム的にフォーカスできます）。スクリーンリーダーとキーボードの利用者に届くのはラベル付きの呼び出しボタンで、隠し入力ではありません。
- 正直な限界: ergonomic と gaming の検討にはデッドキーもコンポーズも国際レイアウトもありません。キーボードは素の DOM code を送り、何が印字されるかは遠端のレイアウトが決めます。

## 関連コンポーネント

- [RemoteInputDock](./remote-input-dock.md) — 通常このキーボードをポップオーバーで載せるドックバー。
- [VirtualMousePad](./virtual-mouse-pad.md) — 同じリモート操作サーフェスのポインター側。
