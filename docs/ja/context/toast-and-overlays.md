# トーストとオーバーレイ：フィードバックコンテキスト

フィードバックファミリーは、1 つのジャーナルと 1 つのスタッキングレジストリを共有する
4 つのモジュールスコープのコンテキストです：トーストストア、ブロッキングトーストの
ゲート、緊急アラートバンド、通知センターのジャーナルが「何が表示されたか」を記録し、
ポップアップマネージャーとオーバーレイレジストリが「すべてのポップアップがどう積まれ、
どう閉じるか」を決めます。ホストは視覚的な半分をそれぞれ一度マウントし、エクスポート
された関数を通じて全体を駆動します。スタック、z オーダー、台帳の私有のコピーを持つ
サーフェスはありません。

## トーストファミリー

`useToast()` はリアクティブな枠のリスト `toasts` に加えて `show`、`error`、
`success`、`warning`、`info`、`loading`、`remove` を返します。押し込みは種類
（または明示的な `key`）ごとに 1 つの枠へ集約され、積めるメッセージを 5 件に制限し、
連続する同一メッセージを畳み、自動消滅の時計を再起動します（`TOAST_DURATION`：error と
warning は 30 秒、success と info は 3 秒、loading は無期限。タイマーは `cronBus` の上で
走ります）。error と warning の枠は既定でジャーナルに記録します。`copyable`、`action`、
`journal` は枠ごとのプロパティです。`useBlockingToast()` は `queue` と `show` を
返します。`showBlockingToast(message, options)` は確認で `true`、キャンセルまたは
タイムアウトで `false` を解決し、`resolveBlockingToast(id, value)` と
`clearBlockingToasts()` は保留中の問いを決着させます。`useEmergencyAlert()` は
`alerts`、`raise`、`clear`、`snooze` を返します。`raiseEmergencyAlert({ id, severity, title, ... })`
はスヌーズを復活させずにその場で再び raise し、スヌーズした id は sessionStorage に
永続化されます。`useNotificationCenter()` はジャーナル（`entries`、`record`、`setState`、
`forget`、`markAllRead`、`reset`）を返します。sessionStorage に 100 エントリを保ち、
ベルを開くことが既読の受領です。視覚的な半分は `HToast`、`HBlockingToast`、
`HEmergencyAlert` です。それぞれシェルレベルで一度マウントします。通知の設計（何が
ジャーナルに載るか、保持、再生、配置）は [通知センター：閉じる文法](../design/notification-center.md)
にあります。このページは API の形だけを述べます。

## オーバーレイとポップアップのコンテキスト

- **ポップアップマネージャー** —— `usePopupManager()` は `registry`（読み取り専用の
  Map）、`register(kind, locksScroll?, title?, blocking?, requestClose?)`（`{ id, zIndex }`
  を返す）、`setTitle`、`setBlocking`、`unregister`、`isOpen`、`closeAbove` を
  返します。バンドは `POPUP_Z_BANDS` から来て `POPUP_Z_STEP` ずつ進みます。派生 ref の
  `hasLiveWindow` と `topWindowZ` はダイヤルクロームが読むもので、マネージャーは
  ウィンドウが生きている間 `<html>` に `data-hk-window-open` を公開します。
- **オーバーレイレジストリ** —— `useOverlay({ name, group?, onCloseRequested? })` は
  `{ isOpen, open, close, toggle, onUpdate }` を返し、開いている間登録します。
  `closeAll()` は登録済みのすべてのサーフェスを閉じ、`isOverlayOpen(name)` はそれらを
  問い合わせます。エントリはインスタンスごとにキー付けされるので、同名の 2 つのセレクトが
  互いを上書きすることはありません。
- **オーバーレイルートとポップアップ境界** —— Teleport の宛先は `ensureOverlayRoot()`
  （`OVERLAY_ROOT_SELECTOR`、`OVERLAY_Z`）で、HUD レイヤーは `#hk-hud-root` に乗ります。
  `/runtime` からの `configurePopupInsets({ top, right, bottom, left } | null)` は、
  JS が位置決めするポップアップが占有してよい領域を縮め、`--hk-popup-inset-*` を
  ミラーし、`popupViewportRect()` に与えます。
- **グローバルポップアップスロット** —— `HkPopupSelect` はモジュールレベルの唯一の
  アクティブインスタンスです。`isAnyPopupOpen()` と `closeAllPopups()` がそれを
  問い合わせ、閉じます。
- **メッセージング** —— `useMessaging()`、`registerTransport(transport)`、
  `registerNativeBridge()` が、フィードバックを内蔵の `toast` と `browser` の
  トランスポート、およびホストが登録したトランスポートへルーティングします。toast
  トランスポートはトーストストアを通じて押し込みます。
- **画面識別とプログレスダイアログ** ——
  `showScreenIdentify({ number, name?, durationMs? })` と `useScreenIdentify()` が
  `HkScreenIdentifyHost` を駆動します。`/runtime` からの
  `showProgressDialog({ title })` は `HkProgressDialog` 用のハンドルを返します。
  どちらもランタイムレジストリに自己報告します。

## 動作する例：トースト、ジャーナル、ベル

このカードは、1 つの error トースト（既定でジャーナルに記録）、1 つの success トースト
（記録しない）、1 つのホストが記録したエントリを押し込み、それからトーストスタックと
ベルをマウントします。error トーストとホストのエントリはベルに着地し、success トーストは
決して着地しません。

```hikari tsx
import { ref } from "vue";
import { HNotificationBell, HToast, recordNotification, useToast } from "@celestia-island/hikari";

export default {
  setup() {
    const toast = useToast();
    const uploads = ref(0);

    function pushError() {
      uploads.value += 1;
      toast.error(`Upload failed: 504 from storage (${uploads.value})`);
    }

    function pushSuccess() {
      toast.success("Config saved");
    }

    function recordEntry() {
      recordNotification({
        id: "docs-demo:quota",
        kind: "custom",
        tone: "warning",
        title: "Quota almost spent",
        code: "QUOTA_80",
        detail: "82% of the monthly quota is used.",
      });
    }

    return () => (
      <div style={{ display: "grid", gap: "8px", justifyContent: "start" }}>
        <button type="button" onClick={pushError}>Push an error toast</button>
        <button type="button" onClick={pushSuccess}>Push a success toast</button>
        <button type="button" onClick={recordEntry}>Record a journal entry</button>
        <HToast />
        <div style={{ display: "flex", justifyContent: "flex-end" }}>
          <HNotificationBell />
        </div>
      </div>
    );
  },
};
```

error とそのレコードはベルに着地します。success トーストは隅のスタックに 3 秒だけ
生きています。error 上のコピーボタンを押すとクリップボードハブを通じて書き込み、ベルを
開くと何も再生せずにすべてのエントリを既読にします。

## 動作する例：ポップアップマネージャーの中のモーダル

モーダルは開いている間自分自身をポップアップマネージャーへ登録し、下の派生 ref が生きた
スタックを読みます：`hasLiveWindow` は true に切り替わり、`topWindowZ` はウィンドウが
占めるバンドのスロットを名指しします。カードは自分で `usePopupManager().register` を
呼ぶことは決してありません——登録は `HModal` が所有します。

```hikari tsx
import { ref } from "vue";
import { HModal, hasLiveWindow, topWindowZ } from "@celestia-island/hikari";

export default {
  setup() {
    const open = ref(false);
    return () => (
      <div style={{ display: "grid", gap: "8px", justifyContent: "start" }}>
        <button type="button" onClick={() => { open.value = true; }}>Open the modal</button>
        <p>{`hasLiveWindow=${String(hasLiveWindow.value)} topWindowZ=${String(topWindowZ.value)}`}</p>
        <HModal
          modelValue={open.value}
          title="Demo modal"
          onUpdate:modelValue={(value: boolean) => { open.value = value; }}
        >
          <p>This window is registered in the popup manager while it is open.</p>
        </HModal>
      </div>
    );
  },
};
```

モーダルを開くとウィンドウのエントリが登録され、その行は `hasLiveWindow=true` に
切り替わり、`topWindowZ` がそのスロットを報告します。✕、マスク、Escape のいずれかで
閉じるとエントリは外れ、その行は `false` と `null` に戻ります。

## Rust 側：use_toast と Toast

Rust のミラーはスレッドローカルのトーストストアです：`use_toast()` はコピー可能な
`ToastStore` ハンドルを返し、`success`、`error`、`warning`、`info`、`loading`、
`show`、`push`、`remove`、`slots`、`displayed_message`、`clear` を持ちます。
`Toast { on_copy }` がスタックを描き、`ToastItemView` が 1 つの枠を描きます。下の
フェンスは 2 つのメッセージを押し込み、その場でスタックを描きます——1 つの error 枠と
1 つの success 枠です。

```hikari rust
let toast = use_toast();
toast.error("Upload failed: 504 from storage");
toast.success("Config saved");
rsx! {
    Toast {}
}
```

> **Rust の差分は、ソースで宣言されている。** Rust の `Toast` はその場で描画し
> （`.hk-toast-container` は `position: fixed` なのでレイアウトを抜け出す）、
> オーバーレイルートのスタッキングフェンスを失います。クレートはクリップボード操作を
> 公開していないので、`on_copy` は内蔵のコピーボタンではなくホストの `Callback<String>`
> です。通知ジャーナル、緊急アラート、オーバーレイとポップアップのコンテキスト、
> ポップアップの境界、メッセージングには、コンポーネントクレートに Rust のミラーが
> ありません。

## ここに属さないもの

このページはフィードバックとオーバーレイのコンテキストの API の形を所有します。通知の
設計文法、保持、配置のルールは [通知センター：閉じる文法](../design/notification-center.md)
にあり、各サーフェスの props と slots はそれぞれのコンポーネントページにあります。ホストは、
すでに自分で登録するコンポーネントのために `usePopupManager().register` を呼ばず、
2 つ目の `<HToast />` をマウントせず、自分のポップアップを閉じたいだけのときに
`closeAll()` を呼びません——`closeAll()` はグローバルの緊急出口です。

## 関連

- [通知センター：閉じる文法](../design/notification-center.md) —— 通知ジャーナルの設計の
  所有ページ。
- [トースト](../components/toast.md) —— これらのカードのそばにいる一時的なスタック。
- [ブロッキングトースト](../components/blocking-toast.md) —— フローを塞ぐゲート。
- [緊急アラート](../components/emergency-alert.md) —— 全画面の引き継ぎ。
- [モーダル](../components/modal.md) —— ポップアップマネージャーが積むウィンドウ
  サーフェスの 1 つ。
- [フローティングレイヤー](../components/floating-layer.md) —— レジストリを読み、正しい
  深さでポップアップを描くコンポーネント。
