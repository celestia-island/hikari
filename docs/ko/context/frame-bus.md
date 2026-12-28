# 프레임과 타이머 버스: 공유 스케줄러

hikari는 모션과 주기적 작업을 사설 `requestAnimationFrame` 루프와 `setInterval` 타이머가
아니라 공유 모듈 스코프 컨텍스트에서 돌린다: 애니메이션 프레임 버스가 프레임으로 구동되는
모든 표면을 스케줄링하고, 그 CSS 애니메이션 등록자가 옆에서 순수 CSS 애니메이션 스위치를
뒤집으며, cron 버스가 일회성 및 반복 타이머를 나르고, 가시성을 따르는 간격 버스가 페이지가
숨겨진 동안 데이터 폴링을 일시정지한다. 페이지 생명주기 컨텍스트는 그것들과 다른 모든
관찰자가 읽는 `visible`과 `online`의 유일한 출처다. 이 페이지는 그 스케줄러들의 런타임
모양을 소유한다; 애니메이션 라이브러리와 프리셋은 [애니메이션 시스템](../guides/01-animation-system.md)과
[Animation 시스템](../system/animation.md)에 있다.

## 프레임 버스

`onFrame(callback, priority?)`는 모든 프레임에서 `FrameContext`(`delta`, `elapsed`, `now`)를
받는 콜백을 등록하고, `disconnect()`로 그것을 제거하는 `AnimationHandle`을 반환한다. 세 티어가
하나의 rAF 루프를 공유한다: `sync`는 모든 애니메이션 프레임에서 돌고 기본값이다; `normal`은
약 30 fps 예산으로 돈다; `idle`은 값싼 백그라운드 샘플링을 위해 약 0.5 fps 예산으로 돈다.
모든 티어의 delta는 그 콜백 자신의 경과 시간을 측정하고, `normal`/`idle`에서는 클램프되므로
한 번의 훅컵이 모션을 순간이동시키는 대신 멈추게 한다; `origin`과 `prev`는 버스에 작업이 있는
동안에만 전진하므로, 유휴 간격이 결코 하나의 거대한 delta가 되지 않는다.

`onceFrame(callback)`는 다음 프레임에서 한 번 돈다. `scheduleFrame(callback)`은 disconnect를
갖춘 같은 일회성 작업의 핸들을 반환한다; `scheduleEvery(callback, intervalMs)`와
`scheduleAfter(callback, delayMs)`는 같은 rAF 시계에서 돈다(그래서 탭이 숨겨진 동안
일시정지되고 reduced motion에 의해 파킹된다). `reportTransition(durationMs)`는 어느 콜백도
소유하지 않은 전환의 길이만큼 버스를 깨워 둔다. `setReducedMotion(flag)`는 모든 프레임
콜백을 파킹하고 같은 호출에서 CSS 애니메이션 스위치를 다시 주장한다; `isAnimationParked()`는
프레임이 도달할 수 있는지 답한다; `notifyScrollStart()`는 스크롤 정착 중에 `normal` 콜백을
붙잡아 둔다. `onFrame`은 사설 루프가 아니다: 프레임당 콜백이 필요한 컴포넌트는 이 버스에
합류하거나, 상태를 컴포넌트 스코프의 애니메이션 컴포저블에 둔다.

## 타이머, 페이지 생명주기, CSS 애니메이션 스위치

cron 버스는 벌거벗은 타이머 표면이다: `scheduleCron(cb, intervalMs)`와
`scheduleCronAfter(cb, delayMs)`는 `disconnect()`가 있는 핸들을 반환하고, 프레임 시계도
가시성 일시정지도 없이 `setInterval`/`setTimeout`을 감싼다. 토스트 자동 해제 같은 cron급
호출자를 위해 존재하며, 생존 여부 말고는 들여다볼 수 있는 상태를 제공하지 않는다. 간격
버스는 데이터 폴링 표면이다: `scheduleInterval(cb, intervalMs)`(하한 16ms)와
`scheduleIntervalAfter(cb, delayMs)`는 `document.hidden`인 동안 슬롯을 일시정지하고, 숨김
기간을 버틴 예정된 일정이 있으면 돌아오는 즉시 한 번 발화(따라잡기)한 뒤 박자를 이어 간다 —
그리고 이것은 애니메이션이 아니라 데이터이므로 reduced motion이 파킹하지 않는다. 던지는 간격
콜백은 보고되고, 공유 기계 전체를 무너뜨리는 대신 자기 슬롯만 버린다.

페이지 생명주기 컨텍스트는 그 기계 아래의 유일한 구독 출처다: `usePageLifecycle()`은 읽기
전용 `visible`과 `online` ref를 반환하고, `onPageLifecycle(listener)`는 프레임워크 없는
콜백을 위해 구독 해제 함수를 반환하며, `pageLifecycleState()`는 명령형 스냅샷 탐침이다.
`visibilitychange`, `online`, `offline`을 위한 하나의 지연 리스너 세트가 모든 소비자로
부챗살처럼 퍼진다; SSR은 기본값을 읽고 결코 리스너를 설치하지 않는다.

CSS 애니메이션 등록자는 키프레임 애니메이션에 대해 프레임 버스를 보완한다:
`listCssAnimations()`는 이름순으로 정렬된 등록된 `name`/`infinite` 항목을 반환하고,
`isCssAnimationsEnabled()`는 `html[data-css-animations]`를 읽으며,
`setCssAnimationsEnabled(enabled)`가 그것을 뒤집는다. `setReducedMotion(true)`는 같은 스위치를
호출하므로 프레임 스케줄러와 순수 CSS 애니메이션이 함께 파킹된다;
`useReducedMotion(getUserPref?)` 부팅 래치는 시스템 선호를 둘 다에 연결하고 `<html>`의
`reduce-motion` 클래스를 토글하는 일회성 헬퍼다. 자기 모션을 그 선호에 걸어 두는 컴포넌트는
대신 쿼리별 `useMediaQuery` 구독을 쓴다. `composables/useAnimationLoop`는 라이브러리 안에
호출자가 없는, 오래된 하위 경로 전용 rAF 루프(`onAnimationFrame`/`useAnimationLoop`)다; 두 번째
공개 스케줄러가 아니다 — 새 콜백은 이 버스에 합류한다.

## 동작하는 예제: 프레임 세기

카드는 `normal` 티어로 프레임 버스에 구독하고, `onceFrame` 하나와 `scheduleFrame` 하나를
예약하며, 언마운트 때 모든 핸들을 disconnect한다; `elapsed`는 로컬 타이머가 아니라 버스
자신의 시계다. 기본 티어는 `sync`다; `normal`은 프레임 수가 계속 살아 있으면서 카드를 가볍게
유지한다.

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

카드는 마운트되어 있는 동안 초당 약 서른 번 뛰고, 섹션이 언마운트되는 순간 멈춘다: 지울
타이머도 없고 버스에 남는 콜백도 없다. reduced motion이 켜져 있으면 이 수는 페이지의 다른
모든 프레임 콜백과 함께 얼어붙는다.

## 동작하는 예제: 폴링, 타이머, 생명주기

두 번째 카드는 가시성을 따르는 간격 버스, cron 일회성 작업, 공유 생명주기 ref를 조합한다.
tick 수는 탭이 숨겨진 동안 일시정지하고 돌아오면 따라잡으며, `scheduleCronAfter` 카운트다운은
벌거벗은 타이머에서 돈다; 상태 줄은 파킹 플래그, CSS 애니메이션 스위치, 등록된 애니메이션
수를 어느 것도 바꾸지 않고 읽는다.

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

`visible`과 `online`은 브라우저가 생명주기 이벤트를 발화하는 순간 카드를 다시 렌더링하고,
언마운트 때의 `disconnect()`는 두 슬롯을 자기 버스에서 제거한다. 이 줄은 `setReducedMotion`이나
`setCssAnimationsEnabled`를 결코 호출하지 않는다; 그것들은 호스트 부팅이 소유하는 전역
스위치다.

## 누가 소비하는가

- **프레임으로 구동되는 컴포넌트와 컴포저블** — `HkMediaVisualizer`, `HkSerpentineUnlock`,
  `HkPasswordSurface`, `HkSettingsDialog`, `HkScrollContainer`, `HkWindowedItem`,
  `HkTable`, `HkPopover`, `HkModal`, `HkWaterfall`, `HkStepFlow`와 `useApproachEnd`,
  `useOverlayScrollbar`, `useSizeMorph`, `useReportedTransition`이 프레임 버스(`onFrame`,
  `onceFrame`, `scheduleFrame`, `reportTransition`)를 읽는다.
- **테마 패밀리의 프레임 버스 소비자** — `useBackgroundLuminance`는 `idle` 티어에서
  샘플링하고 `wallpaperShaderRenderer`는 `normal` 티어에서 렌더링한다; `Minimap3DEngine`의
  호스트 계약은 `addPostRender`를 `onFrame`에 배선한다.
- **타이머 소비자** — 토스트 저장소의 자동 해제는 `scheduleCronAfter`를 쓴다; 오버레이
  스크롤바, 보고된 전환, 테마 시계는 `scheduleCronAfter`와 `scheduleInterval`을 쓰며;
  `useAutoRefresh`, `useWallpaper`, `HkPasswordSurface`는 `scheduleInterval`로 폴링하므로
  연결된 모든 표면이 탭이 숨겨진 동안 폴링을 멈춘다.
- **생명주기 소비자** — `intervalBus`는 `onPageLifecycle`을 통해 구독한다; 그 컨텍스트는
  chest가 재export하며, 호스트 표면은 `usePageLifecycle`, `onPageLifecycle`,
  `pageLifecycleState`를 읽는다.
- **런타임 레지스트리** — 애니메이션 버스, cron 버스, 간격 버스, 페이지 생명주기는
  `animationBus`, `cronBus`, `intervalBus`, `pageLifecycle`로 스스로 보고한다(`readHkRuntime`);
  애니메이션 버스는 살아 있는 티어 수와
  `writeHkRuntime("animationBus", { type: "setReducedMotion", value })` 연산을 노출한다.

## 여기에 속하지 않는 것

새 사설 `requestAnimationFrame` 루프나 `setInterval`은 이 컨텍스트들의 분기다: 이미 존재하는
티어 스로틀링, reduced-motion 파킹, 숨김 탭 일시정지, 정리 규율을 다시 배운다. 데이터 폴링은
`scheduleInterval`의 몫이고, 결코 `scheduleEvery`(reduced motion이 파킹한다)도 벌거벗은 cron
타이머(숨김 탭에서 계속 발화한다)도 아니다. 애니메이션 API와 프리셋은
[애니메이션 시스템](../guides/01-animation-system.md)과 [Animation 시스템](../system/animation.md)의
몫이다; 이 페이지는 공유 스케줄러 모양만 진술한다. 이 버스들의 Rust 미러는 없다:
`hikari-animation`의 `AnimationProvider`는 다른 API이고 펜스 워크스페이스가 그것에 의존하지
않으므로, 여기에는 Rust 펜스가 없다.

## 관련 페이지

- [애니메이션 시스템](../guides/01-animation-system.md) — 애니메이션 가이드와 프리셋.
- [Animation 시스템](../system/animation.md) — Rust 애니메이션 시스템.
- [전환 컨테이너](../components/transition-container.md) — 컴포넌트 표면의 전환 예산과 CSS
  애니메이션 스위치.
- [배경화면 백드롭](../components/wallpaper-backdrop.md) — `idle` 티어에서 샘플링하는 배경화면
  레이어.
- [토스트](../components/toast.md) — 자동 해제가 `cronBus`를 타는 토스트 스택.
- [스크롤: 하나의 스코프, 하나의 중재자](./scroll.md) — `notifyScrollStart`를 쓰는 스크롤
  컨텍스트.
