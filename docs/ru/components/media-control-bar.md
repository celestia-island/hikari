---
title: Панель управления медиа
icon: skip-forward
component:
  layer: layer3
  group: media-viewer
  order: 621
  vue: HkMediaControlBar
  rust: MediaControlBar
  parent: media-player
---

# MediaControlBar Панель управления медиа

- Монтируйте её, когда хост уже владеет медиаэлементом и хочет хром семейства; монтируйте [MediaPlayer](./media-player.md), когда хост не хочет владеть ничем.
- Дорожки перемотки и громкости — обе [MediaSlider](./media-slider.md): эта панель — единственное место, где библиотека складывает их сама.
- Панель без плеера под ней всё равно полезна: скруббер над курсором серверного потока, предпросмотр политики «по умолчанию без звука», дисплей прогресса только для чтения.

## Импорт

```tsx
import { HkMediaControlBar, formatMediaTime } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // MediaControlBar, format_media_time
use hikari_components::prelude::*; // MediaControlBarProps, rsx!, VNode
```
Rust-форма — обычная функция, `MediaControlBar(MediaControlBarProps { … })`, а помощник Vue `formatMediaTime` экспортируется как `format_media_time` — оба формируют `mm:ss` с неподложенной минутой и всегда двузначной секундой, и оба формируют не конечный или отрицательный вход как `0:00`.

## Ряд транспорта

Ряд — это одна flex-строка: кнопка воспроизведения (названная «Play» или «Pause» в зависимости от `playing`), дорожка перемотки с `progress / 100` как долей и `bufferedPct / 100` как вторичной заливкой, индикатор `current / duration`, группа громкости (кнопка отключения звука плюс маленькая дорожка при `muted ? 0 : volume`), кнопка скорости, чей видимый текст — `{rate}x`, и — только когда включён `showFullscreen` — переключатель полноэкранного режима. Каждый элемент управления — нативная `<button>` с локализованным `aria-label`; глифы — декорация.

```hikari tsx
import { HkMediaControlBar } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "24px", width: "520px" };

export default () => (
  <div style={column}>
    <HkMediaControlBar playing current={42} duration={180} progress={23.3} bufferedPct={60} volume={0.6} rate={1.25} />
    <HkMediaControlBar playing={false} current={0} duration={0} progress={0} bufferedPct={0} volume={1} rate={1} showFullscreen />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:24px;width:520px",
        MediaControlBar {
            playing: true,
            current: 42.0,
            duration: 180.0,
            progress: 23.3,
            buffered_pct: 60.0,
            volume: 0.6,
            rate: 1.25,
            show_fullscreen: true,
        }
        MediaControlBar {
            playing: false,
            current: 0.0,
            duration: 0.0,
            progress: 0.0,
            buffered_pct: 0.0,
            volume: 1.0,
            rate: 1.0,
        }
    }
}
```
`[D]` Обе формы рисуют одну и ту же разметку `.hk-btn*` / `.hk-media-*`, а после обмена данных глифов — одну и ту же геометрию lucide: Vue использует узлы `lucide-vue-next`, а зеркало — типизированный набор `MdiIcon` крейта (упакованные тела которого несут геометрию lucide) внутри голого `span.hk-icon`, чей `<svg>` несёт явные `width`/`height`, поэтому порядок кнопок, классы, формы глифов и размеры совпадают. `format_media_time` в Rust воспроизводит `formatMediaTime` точно, включая нижнюю границу `0:00`.

## Отключение, беззвучие и нижняя граница перемотки

Дорожка перемотки отключает себя, когда задан `disabled` **или** длительность `<= 0` — не загруженный поток нельзя скроллить, и живой поток без известной длины не должен делать вид, что может. Дорожка громкости никогда не отключается, но показывает ноль, пока включён `muted`, поэтому беззвучие фиксирует видимый уровень, не уничтожая запомненную громкость. Глиф динамика следует за `muted || volume === 0`.

```hikari tsx
import { HkMediaControlBar } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "24px", width: "520px" };

export default () => (
  <div style={column}>
    <HkMediaControlBar playing current={12} duration={180} progress={6.7} bufferedPct={100} volume={0.8} rate={1} disabled />
    <HkMediaControlBar playing={false} current={0} duration={180} progress={0} bufferedPct={0} volume={0} muted rate={1} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:24px;width:520px",
        MediaControlBar {
            playing: true,
            current: 12.0,
            duration: 180.0,
            progress: 6.7,
            buffered_pct: 100.0,
            volume: 0.8,
            disabled: true,
        }
        MediaControlBar {
            playing: false,
            current: 0.0,
            duration: 180.0,
            progress: 0.0,
            volume: 0.0,
            muted: true,
        }
    }
}
```
Вторая панель — это собственное правило Vue «нулевая громкость означает беззвучие», приходящее с другой стороны: плеер фиксирует `muted`, когда громкость падает до нуля, поэтому `volume: 0` и `muted: true` едут вместе, и пользователь видит перечёркнутый динамик.

## Подключение намерений

Каждый элемент управления порождает событие и больше ничего не делает. `togglePlay`, `seek(ratio)`, `setVolume(v)`, `toggleMute`, `cycleRate` и `toggleFullscreen` — односторонние намерения: хост применяет их к своему элементу и подаёт новое состояние обратно через свойства на следующем рендере. Именно это делает панель годной поверх контроллера, о котором панель никогда не слышала.

```hikari tsx
import { HkMediaControlBar } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";
import { ref } from "vue";

const wrap: CSSProperties = { display: "grid", gap: "12px", width: "520px" };
const playing = ref(false);
const volume = ref(1);
const rate = ref(1);
const last = ref("—");

function cycle(current: number): number {
  const presets = [0.5, 1, 1.25, 1.5, 2];
  return presets[(presets.indexOf(current) + 1) % presets.length] ?? 1;
}

export default () => (
  <div style={wrap}>
    <HkMediaControlBar
      playing={playing.value}
      current={0}
      duration={180}
      progress={0}
      bufferedPct={0}
      volume={volume.value}
      rate={rate.value}
      onTogglePlay={() => { playing.value = !playing.value; last.value = "play toggled"; }}
      onSeek={(ratio: number) => { last.value = `seek ${Math.round(ratio * 100)}%`; }}
      onSetVolume={(value: number) => { volume.value = value; last.value = "volume set"; }}
      onToggleMute={() => { volume.value = volume.value === 0 ? 1 : 0; }}
      onCycleRate={() => { rate.value = cycle(rate.value); }}
    />
    <p style={{ margin: 0, fontSize: "13px" }}>{last.value}</p>
  </div>
);
```

```hikari rust
rsx! {
    MediaControlBar {
        playing: true,
        current: 42.0,
        duration: 180.0,
        progress: 23.3,
        buffered_pct: 60.0,
        rate: 1.5,
        on_toggle_play: Some(event_handler(move |_unit: ()| {})),
        on_seek: Some(event_handler(move |ratio: f64| { let _ = ratio; })),
        on_cycle_rate: Some(event_handler(move |_unit: ()| {})),
    }
}
```
Каждый обработчик Rust — собственное `move`-замыкание, переданное как `Some(event_handler(…))`; внутри панели тот же `Callback` клонируется на каждого слушателя до того, как сохраниться, поэтому зеркалированный плеер может переслать одно намерение и в панель, и в состояние собственного элемента, не потеряв его у первого потребителя.

**Ограничение снимка.** Блок Rust рисует один застывший кадр из переданных свойств; ни один обработчик не запускается, поэтому обратный вызов `seek` выше в снимке никогда не срабатывает. Панель, отрендеренная с `duration: 0`, показывает отключённую дорожку перемотки — это честное состояние покоя, а не ошибка предпросмотра.

<!-- api:start -->
## API

### Vue

**Свойства**

| Имя | Тип | По умолчанию | Обязательный |
| --- | --- | --- | --- |
| `playing` | `Boolean` | `false` | — |
| `current` | `Number` | `0` | — |
| `duration` | `Number` | `0` | — |
| `progress` | `Number` | `0` | — |
| `bufferedPct` | `Number` | `0` | — |
| `volume` | `Number` | `1` | — |
| `muted` | `Boolean` | `false` | — |
| `rate` | `Number` | `1` | — |
| `isFullscreen` | `Boolean` | `false` | — |
| `showFullscreen` | `Boolean` | `false` | — |
| `disabled` | `Boolean` | `false` | — |

**События**

| Событие | Полезная нагрузка |
| --- | --- |
| `togglePlay` | — |
| `seek` | `number` |
| `setVolume` | `number` |
| `toggleMute` | — |
| `cycleRate` | — |
| `toggleFullscreen` | — |

### Rust

**Свойства** — `MediaControlBar`

| Свойство | Тип | По умолчанию | Описание |
| --- | --- | --- | --- |
| `playing` | `bool` | `false` | — |
| `current` | `f64` | `0.0` | Elapsed seconds (Vue: `current`). |
| `duration` | `f64` | `0.0` | Total seconds (Vue: `duration`); `<= 0` disables the seek track. |
| `progress` | `f64` | `0.0` | Seek position in percent of the duration (Vue: `progress`). |
| `buffered_pct` | `f64` | `0.0` | Buffered share in percent of the duration (Vue: `bufferedPct`). |
| `volume` | `f64` | `1.0` | Volume in `0..1` (Vue default 1). |
| `muted` | `bool` | `false` | — |
| `rate` | `f64` | `1.0` | Playback rate preset currently active (Vue default 1). |
| `is_fullscreen` | `bool` | `false` | — |
| `show_fullscreen` | `bool` | `false` | Render the fullscreen verb (Vue: `showFullscreen`, set by the video player only). |
| `disabled` | `bool` | `false` | — |
| `on_toggle_play` | `Option<EventHandler<()>>` | `None` | Vue: `togglePlay`. |
| `on_seek` | `Option<EventHandler<f64>>` | `None` | Vue: `seek` — the `0..1` ratio picked on the seek track. |
| `on_set_volume` | `Option<EventHandler<f64>>` | `None` | Vue: `setVolume` — the `0..1` volume picked on the volume track. |
| `on_toggle_mute` | `Option<EventHandler<()>>` | `None` | Vue: `toggleMute`. |
| `on_cycle_rate` | `Option<EventHandler<()>>` | `None` | Vue: `cycleRate`. |
| `on_toggle_fullscreen` | `Option<EventHandler<()>>` | `None` | Vue: `toggleFullscreen`. |

<!-- api:end -->
## Доступность

- Каждая кнопка — нативная `<button type="button">`, чьё доступное имя — её локализованный `aria-label` — «Play» / «Pause», «Mute» / «Unmute», «Playback speed», «Fullscreen» / «Exit fullscreen», — а глиф внутри `aria-hidden`.
- Обе дорожки — `role="slider"` с `aria-valuemin="0"`, `aria-valuemax="100"` и `aria-valuenow`, вычисленным из доли, с именами «Seek» и «Volume». Они несут `tabindex="-1"`, поэтому достижимы указателем, но **не** клавишей Tab; пользователь клавиатуры может нажимать кнопки, но не может скроллить.
- Видимый текст кнопки скорости (`1.25x`) не является её доступным именем: имя — локализованное «Playback speed», поэтому объявляется действие, а не значение. Пользователь скринридера узнаёт значение из индикатора на следующем рендере.
- Текст «прошло/всего» — простой span, а не live region: он меняется каждую секунду во время воспроизведения, и объявление каждого тика сделало бы панель непригодной со скринридером.
- `disabled` применяется к каждому элементу управления: дорожка перемотки отключает себя при неизвестной длительности, поэтому ряд кнопок над ней остаётся живым — у не загруженного потока всё равно есть кнопка воспроизведения.
- Кнопка полноэкранного режима появляется только когда задан `showFullscreen`, что плеер делает только для видео; поэтому у аудиопанели нет аффорданса полноэкранного режима, который смутил бы обход клавиатурой.

## Связанные компоненты

- [MediaPlayer](./media-player.md) — оболочка, которая владеет элементом и рендерит эту панель под обоими своими режимами.
