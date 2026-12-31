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
import { HkVirtualKeyboard, type VirtualKeyboardLayout, type VirtualKeyboardPlatform } from "@celestia-island/hikari";
```

`HkVirtualKeyboard` は 5 つのプロップ、2 つのイベント、1 つの露出メソッドを受け取ります:

- `layout`（`"native"`、`"virtual"`、`"gaming"`、既定 `"native"`）がキーボードの形を選びます。
- `disabled`（既定 `false`）はすべてのキーをミュートします。
- `key` は DOM の `code` 名（`KeyW`、`ShiftLeft`、`Digit1`、`Numpad7` など）で `(code: string, down: boolean)` を報告します。
- `native` レイアウトは第 3 引数として、隠し入力欄が報告した `KeyboardEvent.key` を加えます。OS ソフトキーボードの Shift/Caps と非 US 配列はすべて `key` に現れ、`code` には決して現れません。印刷可能テキストを変換するホスト（X11 keysym レーン、テキストフィールド）は必ず `key` を優先し、ボタン レイアウトでは `code` にフォールバックしてください（ボタン レイアウトは 2 引数のみを発します）。
- `openSystemKeyboard()`（コンポーネントの ref に露出）は隠し `<input>` をフォーカスし、Virtual Keyboard API がある場合は `navigator.virtualKeyboard.show()` を呼び出します。`disabled` のときは何もしません。コンポーネント自身は呼び出しボタンを描きません。ホストが自前のフッターにトリガーボタン（`HkIconButton` が標準コントロール）を描き、`layout` が `native` のときにこのメソッドを呼びます。

さらに 3 つのプロップと 1 つのイベントがプラットフォームとコード入力を設定します。`platform` が修飾キーのキーキャップ名を選び、`chordMode` が修飾キーをラッチするかホールドするかを選び、`zones` が開いている追加ゾーンを制御し（v-model:zones）、`update:zones` がゾーンの切り替え時に次のゾーン一覧を報告します。以下の各節が正確な挙動を説明します。既存のプロップとイベントの意味は変わりません。

## 3 つのレイアウト

**native** は視覚的に隠された `<input>` だけです——モバイルブラウザーが OS キーボードを表示する前に必要になるものです。ホスト自身のフッターボタンが `openSystemKeyboard()` を呼んでフォーカスします。その入力欄に打たれたキーは他の押下と同じく `key` で報告されるので、どのレイアウトでもホストは 1 本のストリームを消費します。

**virtual** は標準的な ANSI 風オンスクリーンキーボードです。5 本の基本行（数字行、QWERTY 行、ホーム行、Shift 行、最下行）が常に表示され、物理キーボードの配置に従います。追加ゾーン——ファンクション行（`Esc` + `F1`–`F12`）、ナビゲーションクラスター（`Ins`/`Home`/`PgUp`、`Del`/`End`/`PgDn` と矢印）、テンキー——は、標準ツールチップ付きの `HkIconButtonGroup` アイコンボタン群で切り替え、既定は**オフ**です。ファンクション行は基本行の上に、ナビゲーションとテンキーは基本行の下に表示され、ポップオーバーが広ければ並び、狭ければ縦に積みます。すべての行とブロックは縮められる flex / grid トラックなので、スマートフォン幅のポップオーバーに収まり横スクロールは出ません。修飾キー（`Shift`/`Ctrl`/`Alt`/`Meta`、`Caps Lock` は一時的なタップのまま）はホールド/ラッチ状態機械に従います。`pointerdown` は即座に `down` を出しポインターをキャプチャします（指がキーから滑っても保持を失わない）。`pointerup`/`pointercancel` で終了します。修飾キーを指で押さえながら別のキーを叩くと**コード**になり、そのキーの `down`/`up` が先に出た修飾キーの `down` に続き、修飾キーの `up` は自分のポインター解放時に届きます。ラッチはしません。他のキーを押さない短いタップは修飾キーを**ラッチ**し（`aria-pressed="true"`、`data-latched`）、次の非修飾キーの完了時に、そのキーの `up` を先に出してからラッチした全修飾キーを逆順に解放します。同じラッチ済み修飾キーをもう一度タップすると解除されます。`pointercancel` とキャプチャ喪失はラッチせずにキャンセルします。

**gaming** はゲームに必要なパッドです。左手の WASD、親指の下のワイドな Space、その横の Shift と Ctrl、上に数字 1–6。修飾キーはラッチではなく押している間**保持**されます。ゲームが消費するのは押された shift であり、キーを離せば修飾キーも離れます。 gaming レイアウトは互換性のためだけに維持されています。

```hikari tsx
import { HkVirtualKeyboard, type VirtualKeyboardLayout } from "@celestia-island/hikari";
import { ref } from "vue";

const layouts: VirtualKeyboardLayout[] = ["native", "virtual", "gaming"];
const current = ref<VirtualKeyboardLayout>("virtual");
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

すべてのキーは本物の `<button>` です。フォーカス可能で、キー自身のアクセシブル名を持ち、キーボード利用者も起動できます。各キーは物理レジェンド（`Shift`、`Ctrl`、`Esc`、`Space` など）を表示し、アクセシブル名はローカライズされたキー名です。モメンタリーキー（文字、数字、Space、矢印）は `pointerdown` で押し、`pointerup`・`pointercancel`・ポインターキャプチャ喪失で離します。押下時にポインターをキャプチャするので、指がキーから滑っても解放まで保持が続きます。同じキーを保持中に重ねて押しても何も報告されません——down/up は常に対になります。

修飾キーはその状態機械が有効なとき `virtual` で説明したホールド/ラッチ機械に従います。ラッチ機械（virtual レイアウトの既定、または `chordMode=true`）では短いタップでラッチし、押さえると次のキーとコードをなし、もう一度タップすると解除され、次に完了する非修飾キーがそのキーの `up` の後にすべてのラッチを解放します。`chordMode=false` では修飾キーはホールドのみでラッチしません。`aria-pressed` はラッチ状態を表すので、支援技術はラッチした修飾キーをトグルとして読みます。押さえている修飾キーはトグルではないので露出しません。

`disabled` はキーボードをミュートします。すべてのキーが拒否され、コンポーネントから `key` イベントは一切出ません。ゾーンの切り替えは操作可能なままで、切り替えは `key` を出しませんが、次の一覧を持つ `update:zones` を出します（制御・非制御のどちらでも、`disabled` 中でも）。`disabled` をオンにすること、`layout` を変えること、コンポーネントをアンマウントすることは、保持またはラッチしたすべて——フォーカス移動を追跡する native 入力のキーも含む——を解放します。消えたキーボードがリモートの修飾キーを押しっぱなしにしてはならないからです。レイアウト切り替えは追加ゾーンも閉じます。非制御の一覧は何も出さずに空へ戻り、制御されたホストは空の一覧を持つ `update:zones` を受け取ります。


ホストはこれらのイベントを変換します。RDP 系ホストは `code` をスキャンコードに直接対応付け、字形は無視します。コンソール レーン（X11 keysym）のホストは native レイアウトが付ける字形（すでに Shift 済み・配列どおりの文字）を優先し、字形を持たないボタン レイアウト（ボタンは物理位置）でのみ印刷可能な `code` を自分で対応付けます。字形がちょうど 1 つの印刷可能文字である場合にのみテキストとして扱ってください。native 入力は `Dead`、`Unidentified`、`Process`、`Enter` のような複数文字値も報告し、ホストはそれらを変換してはいけません。native レイアウトは OS キーボードが報告するすべてを転送します（固定研究の外の code も含む）。ホストは知らない code を無視します。

## プラットフォームの修飾キー

`platform` は修飾キーのキーキャップとアクセシブル名だけを変えます。"windows"（既定）は Ctrl / Alt / Win、"macos" は Control / Option / Command、"linux" は Ctrl / Alt / Super を表示します。発行される DOM の `code` はどのプラットフォームでも同一で、ControlLeft、AltLeft、MetaLeft などは変わりません。したがってホストのキー対応付けは選んだプラットフォームに依存しません。

## コードモードとゾーン

`chordMode` は修飾キーの状態機械を選びます。未設定ならレイアウト既定（virtual はラッチ、gaming はホールド）のままで、`true` はどのレイアウトでも修飾キーの短いタップをコード入力のためにラッチし、`false` は修飾キーを常にホールドにします——押すと down、離すと up、ラッチなしで `aria-pressed` も出しません。何かを保持している間に `chordMode` を変えると、レイアウト切り替えと同様にキーボードが保持するすべてを解放します。

`zones` は追加ゾーンの一覧を制御された `v-model:zones` の値にします。ホストは開いているゾーン名——`function`、`navigation`、`numpad`——を渡し、ツールバーが変わったときに次の一覧を持つ `update:zones` を受け取ります。`zones` が未設定のときはコンポーネントが一覧を所有し、すべてのゾーンが閉じた状態から始まるので、既存のホストに変更は不要です。`layout` を変えると追加ゾーンを閉じます。非制御の一覧は `update:zones` を出さずに空へ戻り、制御されたホストは空の一覧を持つ `update:zones` を受け取ります。

<!-- api:start -->
## API

### Vue

**プロップ**

| 名前 | 型 | デフォルト | 必須 |
| --- | --- | --- | --- |
| `layout` | `String as PropType<VirtualKeyboardLayout>` | `"native"` | — |
| `disabled` | `Boolean` | `false` | — |
| `platform` | `String as PropType<VirtualKeyboardPlatform>` | `"windows"` | — |
| `chordMode` | <code>Boolean as PropType&lt;boolean &#124; undefined&gt;</code> | `undefined` | — |
| `zones` | `Array as PropType<string[]>` | `undefined` | — |

**イベント**

| イベント | ペイロード |
| --- | --- |
| `key` | `string, boolean, string` |
| `update:zones` | `string[]` |

<!-- api:end -->

## アクセシビリティ

- キーボード全体はラベル付き `group`（「Virtual keyboard」）です。追加ゾーンはラベル付き `group` で、ゾーントグル群は `HkIconButtonGroup`（multiple モード）のアイコンボタンで、標準ツールチップと `aria-pressed` を持ちます。
- キーはアクセシブルな名前を持つボタンです。1 文字キーはそのレジェンドを、名前付きキーはローカライズされた名前（`Escape`、`Page Up`、`Num Lock` など）を使います。
- ラッチした修飾キーは `aria-pressed` を露出します。押さえているキーや修飾キーは、押しっぱなしはトグルではないので露出しません。
- native レイアウトの隠し入力は OS キーボードを呼び出す唯一のターゲットです。視覚的に隠れ、Tab 順からも外れています（`tabindex="-1"`、`openSystemKeyboard()` によりプログラムからはフォーカス可能）。ホスト自身のフッターボタンが可視のコントロールで、コンポーネントは描きません。
- 正直な限界: virtual と gaming の検討にはデッドキーもコンポーズも国際レイアウトもありません。キーボードは素の DOM code を送り、何が印字されるかは遠端のレイアウトが決めます。

## 関連コンポーネント

- [RemoteInputDock](./remote-input-dock.md) — 通常このキーボードをポップオーバーで載せるドックバー。
- [VirtualMousePad](./virtual-mouse-pad.md) — 同じリモート操作サーフェスのポインター側。
