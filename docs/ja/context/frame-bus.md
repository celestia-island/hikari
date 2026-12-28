# フレームバスとタイマーバス：共有スケジューラー

hikari は動きと周期的な仕事を、私有の `requestAnimationFrame` ループや `setInterval`
タイマーではなく、共有のモジュールスコープのコンテキストの上で走らせます：アニメーションフレーム
バスがあらゆるフレーム駆動のサーフェスをスケジュールし、その CSS アニメーションレジストラが
隣で純 CSS アニメーションのスイッチを切り替え、cron バスが一度きりと繰り返しのタイマーを
運び、可視性を感知する interval バスがページが隠れている間にデータポーリングを止めます。
ページライフサイクルコンテキストは、それらと他のあらゆる観察者が読む `visible` と
`online` の唯一の供給源です。このページはそれらのスケジューラーの実行時の形を所有します。
アニメーションライブラリとそのプリセットは
[アニメーションシステム](../guides/01-animation-system.md) と
[アニメーション](../system/animation.md) にあります。

## フレームバス

`onFrame(callback, priority?)` は毎フレーム `FrameContext`（`delta`、`elapsed`、
`now`）を受け取るコールバックを登録し、`disconnect()` でそれを外す
`AnimationHandle` を返します。3 つのティアが 1 つの rAF ループを共有します：`sync` は
毎アニメーションフレーム動き、既定です。`normal` は約 30 fps の予算で動きます。`idle`
は安価なバックグラウンドサンプリングのために約 0.5 fps の予算で動きます。どのティアの
delta もそのコールバック自身の経過時間を測り、`normal`/`idle` ではクランプされるので、
一時的な詰まりは動きを瞬間移動させるのではなく止めます。`origin` と `prev` はバスに
仕事がある間だけ進むので、アイドルの隙間が 1 つの巨大な delta になることはありません。

`onceFrame(callback)` は次のフレームで 1 回だけ走ります。`scheduleFrame(callback)` は
disconnect 付きの同じ一度きりのハンドルを返します。`scheduleEvery(callback, intervalMs)`
と `scheduleAfter(callback, delayMs)` は同じ rAF の時計の上で走ります（なのでタブが
隠れている間は止まり、reduced motion によってパークされます）。`reportTransition(durationMs)`
は、どのコールバックも所有していないトランジションの長さだけバスを起こしておきます。
`setReducedMotion(flag)` はすべてのフレームコールバックをパークし、CSS アニメーション
スイッチを同じ呼び出しで再適用します。`isAnimationParked()` はフレームがそもそも届く
かどうかを答えます。`notifyScrollStart()` はスクロールが落ち着く間 `normal` の
コールバックを抑えます。`onFrame` は私有のループではありません：フレームごとの
コールバックが要るコンポーネントは、このバスに参加するか、自分の状態をコンポーネント
スコープのアニメーションコンポーザブルに置きます。

## タイマー、ページライフサイクル、CSS アニメーションスイッチ

cron バスは素のタイマー面です：`scheduleCron(cb, intervalMs)` と
`scheduleCronAfter(cb, delayMs)` は `disconnect()` 付きのハンドルを返し、フレームの
時計も可視性の一時停止も持たない `setInterval`/`setTimeout` を包みます。トーストの
自動消滅のような cron 級の呼び出し側のために存在し、生存以外に検分できる状態は提供しません。
interval バスはデータポーリングの面です：`scheduleInterval(cb, intervalMs)`（下限 16 ms）
と `scheduleIntervalAfter(cb, delayMs)` は `document.hidden` の間スロットを止め、
隠れていた期間を越えて期限が来たスケジュールがあれば戻ったときにすぐ 1 回だけ発火し
（キャッチアップ）、それからリズムを続けます——そしてこれはアニメーションではなくデータ
なので、reduced motion はそれらをパークしません。例外を投げる interval のコールバックは
報告され、共有の仕組みを落とすのではなく自分のスロットを落とします。

ページライフサイクルコンテキストは、その仕組みの下の唯一の購読源です：
`usePageLifecycle()` は読み取り専用の `visible` と `online` の ref を返し、
`onPageLifecycle(listener)` はフレームワーク非依存のコールバック向けに購読解除関数を返し、
`pageLifecycleState()` は命令的なスナップショットプローブです。`visibilitychange`、
`online`、`offline` に対する 1 組の遅延リスナーが、すべての消費者へ扇状に配られます。
SSR は既定値を読み、リスナーを決してインストールしません。

CSS アニメーションレジストラは、キーフレームアニメーションのためにフレームバスを補完します：
`listCssAnimations()` は登録済みの `name`/`infinite` エントリを名前順に返し、
`isCssAnimationsEnabled()` は `html[data-css-animations]` を読み、
`setCssAnimationsEnabled(enabled)` はそれを切り替えます。`setReducedMotion(true)` は
同じスイッチを呼ぶので、フレームスケジューラーと純 CSS アニメーションは一緒にパークします。
`useReducedMotion(getUserPref?)` のブートラッチは、システムの好みを両方に配線し
`<html>` 上の `reduce-motion` クラスを切り替える一度きりのヘルパーです。自分の動きを
好みに従って制御するコンポーネントは、代わりにクエリごとの `useMediaQuery` 購読を
使います。`composables/useAnimationLoop` はサブパスだけに公開された古い rAF ループ
（`onAnimationFrame`/`useAnimationLoop`）で、ライブラリに呼び出し側はいません。それは
2 つ目の公開スケジューラーではありません——新しいコールバックはこのバスに参加します。

## 動作する例：フレームを数える

カードは `normal` ティアでフレームバスに購読し、`onceFrame` を 1 つと
`scheduleFrame` を 1 つスケジュールし、アンマウントですべてのハンドルを disconnect
します。`elapsed` はバス自身の時計であり、ローカルのタイマーではありません。既定の
ティアは `sync` です。`normal` はフレームカウントを生きたまま、カードを軽く保ちます。

```hikari tsx
import { onMounted, onUnmounted, ref } from "vue";
import { onceFrame, onFrame, scheduleFrame, type AnimationHandle } from "@celestia-island/hikari";

export default {
  setup() {
    const frames = ref(0);
    const elapsed = ref(0);
    const onceTicks = ref(0);
    const scheduledTicks = ref(0);
    let frameHandle: AnimationHandle | null = null;
    let scheduledHandle: AnimationHandle | null = null;

    onMounted(() => {
      frameHandle = onFrame((ctx) => {
        frames.value += 1;
        elapsed.value = ctx.elapsed;
      }, "normal");
      onceFrame(() => {
        onceTicks.value += 1;
      });
      scheduledHandle = scheduleFrame(() => {
        scheduledTicks.value += 1;
      });
    });
    onUnmounted(() => {
      frameHandle?.disconnect();
      scheduledHandle?.disconnect();
    });

    return () => (
      <div style={{ display: "grid", gap: "8px" }}>
        <p>{`frames=${frames.value} elapsed=${elapsed.value.toFixed(2)}s`}</p>
        <p>{`onceFrame=${onceTicks.value} scheduleFrame=${scheduledTicks.value}`}</p>
      </div>
    );
  },
};
```

カードはマウントされている間 1 秒に約 30 回刻み、セクションがアンマウントされた瞬間に
止まります：片付けるタイマーも、バスに残るコールバックもありません。reduced motion が
オンのときは、カウントはページ上のほかのあらゆるフレームコールバックと一緒に凍ります。

## 動作する例：ポーリング、タイマー、ライフサイクル

2 つ目のカードは、可視性を感知する interval バス、cron の一度きりのタイマー、共有の
ライフサイクル ref を組み合わせます。tick のカウントはタブが隠れている間止まり、戻ると
キャッチアップします。`scheduleCronAfter` のカウントダウンは素のタイマーの上で走ります。
ステータス行はパークのフラグ、CSS アニメーションスイッチ、登録済みアニメーション数を
読みますが、どれも変えません。

```hikari tsx
import { onMounted, onUnmounted, ref } from "vue";
import {
  isAnimationParked,
  isCssAnimationsEnabled,
  listCssAnimations,
  scheduleCronAfter,
  scheduleInterval,
  usePageLifecycle,
  type CronHandle,
  type IntervalHandle,
} from "@celestia-island/hikari";

export default {
  setup() {
    const { visible, online } = usePageLifecycle();
    const ticks = ref(0);
    const delayed = ref(0);
    let timer: IntervalHandle | null = null;
    let late: CronHandle | null = null;

    onMounted(() => {
      timer = scheduleInterval(() => {
        ticks.value += 1;
      }, 1000);
      late = scheduleCronAfter(() => {
        delayed.value += 1;
      }, 1500);
    });
    onUnmounted(() => {
      timer?.disconnect();
      late?.disconnect();
    });

    return () => (
      <div style={{ display: "grid", gap: "8px" }}>
        <p>{`visible=${String(visible.value)} online=${String(online.value)}`}</p>
        <p>{`interval ticks=${ticks.value} cron after=${delayed.value}`}</p>
        <p>
          {`parked=${String(isAnimationParked())} css=${String(isCssAnimationsEnabled())} registered=${listCssAnimations().length}`}
        </p>
      </div>
    );
  },
};
```

ブラウザがライフサイクルイベントを発火した瞬間に `visible` と `online` がカードを
再描画し、アンマウント時の `disconnect()` が両方のスロットをそれぞれのバスから取り除き
ます。この行は `setReducedMotion` も `setCssAnimationsEnabled` も決して呼びません。
それらはホストのブートストラップが所有するグローバルスイッチです。

## 誰が消費するか

- **フレーム駆動のコンポーネントとコンポーザブル** —— `HkMediaVisualizer`、
  `HkSerpentineUnlock`、`HkPasswordSurface`、`HkSettingsDialog`、
  `HkScrollContainer`、`HkWindowedItem`、`HkTable`、`HkPopover`、`HkModal`、
  `HkWaterfall`、`HkStepFlow`、加えて `useApproachEnd`、`useOverlayScrollbar`、
  `useSizeMorph`、`useReportedTransition` がフレームバス（`onFrame`、`onceFrame`、
  `scheduleFrame`、`reportTransition`）を読みます。
- **テーマファミリーのフレームバス消費者** —— `useBackgroundLuminance` は `idle`
  ティアでサンプリングし、`wallpaperShaderRenderer` は `normal` ティアで描きます。
  `Minimap3DEngine` のホスト契約は `addPostRender` を `onFrame` に配線します。
- **タイマー消費者** —— トーストストアの自動消滅は `scheduleCronAfter` を使います。
  オーバーレイスクロールバー、報告されるトランジション、テーマの時計は
  `scheduleCronAfter` と `scheduleInterval` を使います。`useAutoRefresh`、
  `useWallpaper`、`HkPasswordSurface` は `scheduleInterval` を通じてポーリングする
  ので、接続されたあらゆるサーフェスはタブが隠れている間ポーリングを止めます。
- **ライフサイクル消費者** —— `intervalBus` は `onPageLifecycle` を通じて購読します。
  chest はこのコンテキストを再エクスポートし、ホストのサーフェスは
  `usePageLifecycle`、`onPageLifecycle`、`pageLifecycleState` を読みます。
- **ランタイムレジストリ** —— アニメーションバス、cron バス、interval バス、
  ページライフサイクルは `animationBus`、`cronBus`、`intervalBus`、`pageLifecycle`
  として自己申告します（`readHkRuntime`）。アニメーションバスは生きたティアのカウントと
  `writeHkRuntime("animationBus", { type: "setReducedMotion", value })` の操作を公開します。

## ここに属さないもの

新しい私有の `requestAnimationFrame` ループや `setInterval` は、これらのコンテキストの
分岐です：すでにあるティアのスロットル、reduced-motion のパーク、隠れたタブの一時停止、
片付けの規律を学び直すことになります。データポーリングは `scheduleInterval` に属し、
`scheduleEvery`（reduced motion がパークする）には決して属さず、素の cron タイマー
（隠れたタブでも発火し続ける）にも属しません。アニメーション API とプリセットは
[アニメーションシステム](../guides/01-animation-system.md) と
[アニメーション](../system/animation.md) に属します。このページは共有スケジューラーの形
だけを述べます。これらのバスに Rust のミラーはありません：`hikari-animation` の
`AnimationProvider` は別の API で、フェンスのワークスペースはそれに依存しないので、
Rust のフェンスはここに現れません。

## 関連

- [アニメーションシステム](../guides/01-animation-system.md) —— アニメーションガイドと
  プリセット。
- [アニメーション](../system/animation.md) —— Rust のアニメーションシステム。
- [トランジションコンテナ](../components/transition-container.md) —— トランジションの
  予算と CSS アニメーションスイッチのコンポーネント面。
- [壁紙バックドロップ](../components/wallpaper-backdrop.md) —— `idle` ティアで
  サンプリングする壁紙レイヤー。
- [トースト](../components/toast.md) —— 自動消滅が `cronBus` に乗るトーストスタック。
- [スクロール：1 つのスコープ、1 つのアービター](./scroll.md) —— `notifyScrollStart` を
  使うスクロールコンテキスト。
