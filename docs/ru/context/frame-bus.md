# Шины кадров и таймеров: общие планировщики

hikari гоняет свои анимации и периодическую работу на общих контекстах уровня модуля,
а не в частных циклах `requestAnimationFrame` и таймерах `setInterval`: шина
анимационных кадров планирует каждую поверхность, движимую кадрами, её CSS-регистратор
анимаций рядом переключает чистый CSS-выключатель анимаций, шина cron несёт
одноразовые и повторяющиеся таймеры, а интервальная шина, чувствительная к видимости,
ставит на паузу опрос данных, пока страница скрыта. Контекст жизненного цикла страницы
— единственный источник `visible` и `online`, который читают они и любой другой
наблюдатель. Эта страница владеет рантайм-формами этих планировщиков; библиотека
анимации и её пресеты живут в [Система анимации](../guides/01-animation-system.md) и
[Система анимации](../system/animation.md).

## Шина кадров

`onFrame(callback, priority?)` регистрирует колбэк, который получает `FrameContext`
(`delta`, `elapsed`, `now`) на каждом кадре, и возвращает `AnimationHandle`, чей
`disconnect()` его удаляет. Три ступени делят один цикл rAF: `sync` идёт на каждом
анимационном кадре и является умолчанием; `normal` идёт с бюджетом ≈30 fps; `idle`
идёт с бюджетом ≈0.5 fps для дешёвого фонового сэмплирования. Дельта каждой ступени
измеряет собственное прошедшее время колбэка, зажатое на `normal`/`idle`, чтобы сбой
тормозил движение, а не телепортировал его; `origin` и `prev` продвигаются только
пока у шины есть работа, поэтому пауза простоя никогда не становится одной гигантской
дельтой.

`onceFrame(callback)` выполняется один раз на следующем кадре. `scheduleFrame(callback)`
возвращает дескриптор того же одноразового вызова с отключением;
`scheduleEvery(callback, intervalMs)` и `scheduleAfter(callback, delayMs)` идут на тех
же часах rAF (поэтому они встают на паузу, пока вкладка скрыта, и паркуются
уменьшенным движением), а `reportTransition(durationMs)` держит шину бодрой на
длительность перехода, которым не владеет ни один колбэк. `setReducedMotion(flag)`
паркует каждый кадровый колбэк и заново утверждает переключатель CSS-анимаций одним
вызовом; `isAnimationParked()` отвечает, могут ли кадры приходить вообще;
`notifyScrollStart()` придерживает колбэки `normal` на время успокоения прокрутки.
`onFrame` — не частный цикл: компонент, которому нужен покадровый колбэк, присоединяется
к этой шине или держит состояние на компонентном композабле анимации.

## Таймеры, жизненный цикл страницы и выключатель CSS-анимаций

Шина cron — голая поверхность таймеров: `scheduleCron(cb, intervalMs)` и
`scheduleCronAfter(cb, delayMs)` возвращают дескриптор с `disconnect()` и оборачивают
`setInterval`/`setTimeout` без кадровых часов и без паузы по видимости. Она существует
для вызывающих уровня cron вроде авто-закрытия тостов и не предоставляет инспектируемого
состояния, кроме живости. Интервальная шина — поверхность опроса данных:
`scheduleInterval(cb, intervalMs)` (нижний порог 16 ms) и `scheduleIntervalAfter(cb, delayMs)`
ставят на паузу свои слоты, пока `document.hidden`, срабатывают один раз немедленно,
когда положенный по расписанию вызов пережил скрытый период (догон), и продолжают
каденцию — и, поскольку это данные, а не анимация, уменьшенное движение их не паркует.
Бросающий колбэк интервала получает отчёт и теряет собственный слот, а не роняет общую
машинерию.

Контекст жизненного цикла страницы — единственный источник подписки под этой машинерией:
`usePageLifecycle()` возвращает readonly-ref `visible` и `online`,
`onPageLifecycle(listener)` возвращает функцию отписки для колбэка без фреймворка, а
`pageLifecycleState()` — императивный зонд-снимок. Один ленивый набор слушателей для
`visibilitychange`, `online` и `offline` разветвляется во всех потребителей; SSR читает
умолчания и никогда не устанавливает слушатели.

CSS-регистратор анимаций дополняет шину кадров для keyframes-анимаций:
`listCssAnimations()` возвращает зарегистрированные записи `name`/`infinite`,
отсортированные по имени, `isCssAnimationsEnabled()` читает `html[data-css-animations]`,
а `setCssAnimationsEnabled(enabled)` его переключает. `setReducedMotion(true)` вызывает
тот же выключатель, поэтому кадровый планировщик и чистые CSS-анимации паркуются вместе;
загрузочная защёлка `useReducedMotion(getUserPref?)` — одноразовый помощник, который
вплетает системную настройку в оба и переключает класс `reduce-motion` на `<html>`.
Компонент, который гейтит собственную анимацию по настройке, использует вместо этого
по-запросную подписку `useMediaQuery`. `composables/useAnimationLoop` — более старый
rAF-цикл только для подпути (`onAnimationFrame`/`useAnimationLoop`) без вызывающих в
библиотеке; это не второй публичный планировщик — новые колбэки присоединяются к этой
шине.

## Работающий пример: подсчёт кадров

Карточка подписывается на шину кадров на ступени `normal`, планирует один `onceFrame` и
один `scheduleFrame` и отключает каждый дескриптор при размонтировании; `elapsed` —
собственные часы шины, а не локальный таймер. Ступень по умолчанию — `sync`; `normal`
держит карточку лёгкой, пока счётчик кадров остаётся живым.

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

Карточка тикает около тридцати раз в секунду, пока смонтирована, и останавливается в
момент размонтирования секции: нечего чистить и нет оставшегося колбэка на шине. Когда
включено уменьшенное движение, счётчик замирает вместе с каждым другим кадровым
колбэком на странице.

## Работающий пример: опрос, таймеры и жизненный цикл

Вторая карточка комбинирует чувствительную к видимости интервальную шину, одноразовый
cron и общие ref жизненного цикла. Счётчик тиков встаёт на паузу, пока вкладка скрыта,
и догоняет при возвращении, а обратный отсчёт `scheduleCronAfter` идёт на голом таймере;
строка статуса читает флаг парковки, выключатель CSS-анимаций и число зарегистрированных
анимаций, ничего из этого не меняя.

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

`visible` и `online` перерисовывают карточку в момент, когда браузер стреляет событием
жизненного цикла, а `disconnect()` при размонтировании удаляет оба слота из их шин.
Строка никогда не вызывает `setReducedMotion` или `setCssAnimationsEnabled`; это
глобальные выключатели, принадлежащие загрузчику хоста.

## Кто его потребляет

- **Компоненты и композаблы, движимые кадрами** — `HkMediaVisualizer`, `HkSerpentineUnlock`,
  `HkPasswordSurface`, `HkSettingsDialog`, `HkScrollContainer`, `HkWindowedItem`,
  `HkTable`, `HkPopover`, `HkModal`, `HkWaterfall` и `HkStepFlow`, плюс `useApproachEnd`,
  `useOverlayScrollbar`, `useSizeMorph` и `useReportedTransition`, читают шину кадров
  (`onFrame`, `onceFrame`, `scheduleFrame`, `reportTransition`).
- **Потребители шины кадров в семействе темы** — `useBackgroundLuminance` сэмплирует на
  ступени `idle`, а `wallpaperShaderRenderer` рисует на ступени `normal`; контракт хоста
  `Minimap3DEngine` подключает `addPostRender` к `onFrame`.
- **Потребители таймеров** — авто-закрытие хранилища тостов использует `scheduleCronAfter`;
  оверлейная полоса прокрутки, отчитываемые переходы и часы темы используют
  `scheduleCronAfter` и `scheduleInterval`; `useAutoRefresh`, `useWallpaper` и
  `HkPasswordSurface` опрашивают через `scheduleInterval`, поэтому каждая подключённая
  поверхность перестаёт опрашивать, пока вкладка скрыта.
- **Потребители жизненного цикла** — `intervalBus` подписывается через `onPageLifecycle`;
  chest реэкспортирует контекст, а поверхности хоста читают `usePageLifecycle`,
  `onPageLifecycle` и `pageLifecycleState`.
- **Рантайм-реестр** — шина анимации, шина cron, интервальная шина и жизненный цикл
  страницы сообщают о себе как `animationBus`, `cronBus`, `intervalBus` и `pageLifecycle` (`readHkRuntime`);
  шина анимации показывает живые счётчики ступеней и операцию
  `writeHkRuntime("animationBus", { type: "setReducedMotion", value })`.

## Что сюда не принадлежит

Новый частный цикл `requestAnimationFrame` или `setInterval` — развилка этих контекстов:
он заново выучивает ступенчатый троттлинг, парковку уменьшенного движения, паузу скрытой
вкладки и дисциплину очистки, которые уже существуют. Опрос данных принадлежит
`scheduleInterval`, никогда не `scheduleEvery` (который паркуется уменьшенным движением) и
не голому cron-таймеру (который продолжает стрелять на скрытой вкладке). API анимации и
пресеты принадлежат [Система анимации](../guides/01-animation-system.md) и
[Система анимации](../system/animation.md); эта страница задаёт только формы общих
планировщиков. Rust-зеркала этих шин нет: `AnimationProvider` из `hikari-animation` —
другой API, и рабочее пространство фенсов от него не зависит, поэтому Rust-фенс здесь не
появляется.

## Связанные страницы

- [Система анимации](../guides/01-animation-system.md) — руководство по анимации и пресеты.
- [Система анимации](../system/animation.md) — Rust-система анимации.
- [TransitionContainer](../components/transition-container.md) — бюджет перехода и
  выключатель CSS-анимаций в компонентной поверхности.
- [WallpaperBackdrop](../components/wallpaper-backdrop.md) — слой обоев, который сэмплирует
  на ступени `idle`.
- [Toast](../components/toast.md) — стопка тостов, чьё авто-удаление едет на `cronBus`.
- [Прокрутка: одна область, один арбитр](./scroll.md) — контекст прокрутки, использующий
  `notifyScrollStart`.
