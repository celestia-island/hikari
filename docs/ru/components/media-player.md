---
title: Медиаплеер
icon: play
component:
  layer: layer3
  group: media-viewer
  order: 620
  vue: HkMediaPlayer
  rust: MediaPlayer
---

# MediaPlayer Медиаплеер

- транспорт — [MediaControlBar](./media-control-bar.md): воспроизведение, перемотка, время, звук, скорость и (только для видео) полный экран;
- дорожка под ним, и в слоте перемотки, и в слоте громкости, — [MediaSlider](./media-slider.md);
- визуал аудио — [MediaVisualizer](./media-visualizer.md), смонтированный над элементом для `type="audio"` и нигде для видео.

- Прибегай к нему, когда странице нужно воспроизводить медиа, а тебе нужен транспорт семейства вместо встроенных элементов управления браузера.
- Если поверхность — «показать дорожку», а не «проиграть что-то», это обычная карточка, а не этот компонент; если поверхность — изображение, это дело [HkImageViewer](./image-viewer.md).
- Плеер намеренно маленький: всё интерактивное живёт в панели и слайдере, поэтому замена одной части не означает переписать оболочку.

## Импорт

```tsx
import { HkMediaPlayer, MEDIA_RATES } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // MediaPlayer, MediaPlayerKind, media_player_progress_pct
use hikari_components::prelude::*; // MediaPlayerProps, rsx!, VNode
```

Vue требует `src` и `type`; `poster` необязателен. `type` — это `"video" | "audio"`, а `MEDIA_RATES` — экспортируемый предустановленный список `[0.5, 1, 1.25, 1.5, 2]`, по которому переключается кнопка скорости. Форма Rust — обычная функция, `MediaPlayer(MediaPlayerProps { … })`, где `type` — это `kind: MediaPlayerKind::{Audio, Video}`.

## Две оболочки и элемент

`type` решает, какая оболочка. `"video"` рендерит `<video>` с `poster` (клик по нему переключает воспроизведение) и показывает глагол полного экрана в панели; `"audio"` рендерит визуализатор поверх голого `<audio>` и скрывает кнопку полного экрана, потому что полный экран — глагол видео. Корень несёт `hk-media-player` плюс модификатор `--audio` / `--video` и `is-fullscreen`, пока элемент в полном экране.

Оболочка подписывается на собственные события элемента `timeupdate`, `durationchange`, `loadedmetadata`, `volumechange`, `play`, `pause` и `ended` и отписывается от всех при размонтировании, поэтому реактивное состояние (`playing`, `current`, `duration`, `buffered`, `volume`, `muted`) всегда — правда самого элемента, а не догадка.

```hikari tsx
import { HkMediaPlayer } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "24px", width: "480px" };

export default () => (
  <div style={column}>
    <HkMediaPlayer type="video" src="https://example.com/clip.mp4" poster="https://example.com/clip.png" />
    <HkMediaPlayer type="audio" src="https://example.com/recording.mp3" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:24px;width:480px",
        MediaPlayer {
            kind: MediaPlayerKind::Video,
            src: "https://example.com/clip.mp4".to_string(),
            poster: Some("https://example.com/clip.png".to_string()),
            playing: false,
            current: 0.0,
            duration: 128.0,
            buffered: 96.0,
        }
        MediaPlayer {
            kind: MediaPlayerKind::Audio,
            src: "https://example.com/recording.mp3".to_string(),
            playing: true,
            current: 42.0,
            duration: 180.0,
            buffered: 150.0,
            volume: 0.6,
            rate_index: 2,
        }
    }
}
```

`[D]` Rust рендерит только оболочку — в стеке хоста нет медиаэлемента, поэтому там ничего нельзя ни создать, ни вести. Элементом и воспроизведением владеет хост, и он же подаёт состояние; `src` и `poster` несутся для этого элемента хоста и **не рендерятся**. Для `kind: Video` хост монтирует собственную поверхность плеера через слот `stage`, которая садится внутрь же `div.hk-media-player-video`, что занимает `<video>` во Vue. Полный экран тоже на стороне хоста: `is_fullscreen` — свойство, а `on_toggle_fullscreen` просит хоста его переключить.

## Состояние воспроизведения и производные числа

Панель никогда не получает сырое состояние; она получает два производных процента, которые вычисляет оболочка: `progress = current / duration * 100` и `bufferedPct = buffered / duration * 100`, оба нулевые, пока длительность нулевая или неизвестна. Rust-зеркало экспортирует эти computed как `media_player_progress_pct` и `media_player_buffered_pct` — с одним намеренным отличием: они зажимаются в `0..=100`, потому что управляемый `current` может прийти за пределом длительности, которую хост ещё не перечитал, тогда как собственный `timeupdate` элемента — нет.

`volume` при записи зажимается в `0..1`, а нулевая громкость **означает** беззвучность: `setVolume` прибивает `muted` к `val === 0`. `rate` берётся из `MEDIA_RATES`, а `rateIdx` стартует с 1, чтобы начальная скорость была `1x`; кнопка скорости перебирает его по модулю длины списка.

```hikari tsx
import { HkMediaPlayer, MEDIA_RATES } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "24px", width: "480px" };

export default () => (
  <div style={column}>
    <HkMediaPlayer type="audio" src="https://example.com/recording.mp3" />
    <p style={{ margin: 0, fontSize: "13px" }}>Speed presets: {MEDIA_RATES.join(", ")}</p>
  </div>
);
```

```hikari rust
let playable = MEDIA_PLAYER_RATES[2];
rsx! {
    div { style: "display:grid;gap:24px;width:480px",
        MediaPlayer {
            kind: MediaPlayerKind::Audio,
            src: "https://example.com/recording.mp3".to_string(),
            playing: true,
            current: 90.0,
            duration: 180.0,
            buffered: 120.0,
            volume: 0.0,
            muted: true,
            rate_index: 2,
        }
        p { style: "margin:0;font-size:13px", "Rate at index 2: ", {playable.to_string()} }
    }
}
```

Аудиокарточка выше — это наполовину проигранная, беззвучная дорожка со скоростью 1.25×: состояние, которое ей передала бы настоящая пара `volumechange` + `timeupdate`. `MEDIA_PLAYER_RATES` — написание того же предустановленного списка в Rust.

## Как возвращаются намерения

Оболочка выполняет свои намерения локально: проигрывает и приостанавливает элемент, перематывает, записывая `currentTime`, применяет громкость и скорость к элементу и переключает полный экран на корне. Шесть событий панели подключены прямо к этим локальным обработчикам, а сам плеер не объявляет испусканий вовсе — хост, которому нужно реагировать на воспроизведение, наблюдает элемент, до которого дотягивается через собственный ref, а не этот компонент.

```hikari tsx
import { HkMediaPlayer } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";
import { ref } from "vue";

const wrap: CSSProperties = { display: "grid", gap: "12px", width: "480px" };
const src = ref("https://example.com/recording.mp3");

export default () => (
  <div style={wrap}>
    <HkMediaPlayer type="audio" src={src.value} />
    <div style={{ display: "flex", gap: "8px" }}>
      <button type="button" onClick={() => { src.value = "https://example.com/recording-2.mp3"; }}>
        Load another track
      </button>
    </div>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;width:480px",
        MediaPlayer {
            kind: MediaPlayerKind::Audio,
            src: "https://example.com/recording.mp3".to_string(),
            playing: false,
            current: 0.0,
            duration: 0.0,
            on_toggle_play: Some(event_handler(move |_unit: ()| {})),
            on_seek: Some(event_handler(move |ratio: f64| { let _ = ratio; })),
        }
    }
}
```

Пара в Rust показывает управляемый контракт: каждое намерение, которое Vue выполняет локально, здесь — обратный вызов (`on_toggle_play`, `on_seek`, `on_set_volume`, `on_toggle_mute`, `on_cycle_rate`, `on_toggle_fullscreen`), а работу делает хост. Управляемый `current` ниже `duration` при заполненном `buffered` — это и есть то, что заставляет полосу перемотки одновременно показывать заливку проигранного и дорожку буфера; снимок никогда не исполняет ни одного из переданных ему обработчиков.

**Ограничение снимка.** Фрагмент Rust рендерит один неподвижный кадр: транспорт показывает числа, которые несут свойства (`0:42 / 3:00`), полоса перемотки отключена, когда `duration` равно нулю, и никакого медиаэлемента за ней нет. Это задуманный контракт — зеркало есть чистая функция своих свойств — а не сломанный предпросмотр.

## Отданные наружу часы, seek и захват кадра

Экземпляр отдаёт поверхность, на которой строится аннотация сегмента / кадра:

- `currentTime` и `duration` — живые часы, в секундах;
- `seekTo(time)` — абсолютный seek, ограниченный длительностью;
- `captureFrame()` — только видео: рисует текущий кадр на canvas в собственном размере элемента и возвращает blob PNG («оригинал», по которому рисуют аннотацию кадра); аудио рисовать нечего, вернётся `null`; межисточниковое видео без CORS загрязняет canvas, и промис ОТКЛОНЯЕТС с браузерным SecurityError — перехватите его.
- `media` и `playing` — исходный медиаэлемент (для того, что семейство не оборачивает) и живое состояние воспроизведения.

```hikari tsx
import { HkMediaPlayer } from "@celestia-island/hikari";
import { ref } from "vue";

/** What a frame annotation needs from the player. */
type SegmentSurface = {
  seekTo(t: number): void;
  captureFrame(): Promise<Blob | null>;
};

export default () => {
  const player = ref<SegmentSurface | null>(null);
  const frame = ref<Blob | null>(null);
  const annotateThisFrame = async () => {
    frame.value = await player.value?.captureFrame() ?? null;
  };
  return (
    <div>
      <HkMediaPlayer ref={player} src="/clip.mp4" type="video" />
      <button type="button" onClick={annotateThisFrame}>
        {frame.value ? "Frame grabbed" : "Grab this frame"}
      </button>
    </div>
  );
};
```

Аннотации кадра не нужна исходная `<video>`: плеер отдаёт картинку, а отрезок сегмента едет на диапазонной форме [MediaSlider](./media-slider.md).

<!-- api:start -->
## API

### Vue

**Свойства**

| Имя | Тип | По умолчанию | Обязательный |
| --- | --- | --- | --- |
| `src` | `String` | — | ✓ |
| `type` | `String as PropType<MediaKind>` | — | ✓ |
| `poster` | `String` | `undefined` | — |

### Rust

**Свойства** — `MediaPlayer`

| Свойство | Тип | По умолчанию | Описание |
| --- | --- | --- | --- |
| `kind` | `MediaPlayerKind` | `MediaPlayerKind::Audio` | Which shell to render (Vue: `type`, required there). |
| `src` | `String` | `""` | Media source, carried for the host's media element (not rendered). |
| `poster` | `Option<String>` | `None` | Poster image, carried for the host's media element (not rendered). |
| `playing` | `bool` | `false` | Whether playback is running (Vue: internal `playing`). |
| `current` | `f64` | `0.0` | Elapsed seconds (Vue: internal `current`). |
| `duration` | `f64` | `0.0` | Total seconds (Vue: internal `duration`). |
| `buffered` | `f64` | `0.0` | Buffered seconds (Vue: internal `buffered`). |
| `volume` | `f64` | `1.0` | Volume in `0..1` (Vue initialises it from the element, `1` before load). |
| `muted` | `bool` | `false` | — |
| `rate_index` | `usize` | `1` | Index into `MEDIA_PLAYER_RATES` (Vue: internal `rateIdx`, starts at 1 so the initial rate is `1x`). |
| `is_fullscreen` | `bool` | `false` | — |
| `spectrum` | `Vec<u8>` | `[]` | Frequency-bin frame for the audio visualizer (Vue: the analyser's `getByteFrequencyData` bytes; empty = not playing). |
| `stage` | `Option<Element>` | `None` | Host media surface for the video shell (see the file header deltas). |
| `class` | `String` | `""` | Vue attribute fallthrough onto the root `<div>`. |
| `on_toggle_play` | `Option<EventHandler<()>>` | `None` | Vue: `togglePlay` — the host starts/stops its element. |
| `on_seek` | `Option<EventHandler<f64>>` | `None` | Vue: `seekToRatio` — `0..1` across the duration. |
| `on_set_volume` | `Option<EventHandler<f64>>` | `None` | Vue: `setVolume` — `0..1`. |
| `on_toggle_mute` | `Option<EventHandler<()>>` | `None` | Vue: `toggleMute`. |
| `on_cycle_rate` | `Option<EventHandler<()>>` | `None` | Vue: `cycleRate` — the host advances `rate_index`. |
| `on_toggle_fullscreen` | `Option<EventHandler<()>>` | `None` | Vue: `toggleFullscreen`. |

<!-- api:end -->

## Доступность

- Каждый элемент управления транспортом — нативный `<button>`: кнопки воспроизведения/паузы и звука несут локализованный `aria-label` («Play» / «Pause», «Mute» / «Unmute»), меняющийся вместе с состоянием, а глифы — декорация: подпись и есть всё имя.
- Обе дорожки — `role="slider"` с `aria-valuemin="0"`, `aria-valuemax="100"`, `aria-valuenow` из отношения и `aria-label` («Seek», «Volume»). Они рендерятся с `tabindex="-1"`, поэтому **не** входят в порядок Tab: перетаскивание — жест указателем или касанием, и клавиатурный пользователь не может прокручивать стрелками. Хост, которому нужна перемотка с клавиатуры, управляет элементом из своих собственных элементов управления.
- Дорожка перемотки отключает себя, пока длительность нулевая или панель `disabled`, поэтому недогруженный поток нельзя прокрутить; кнопка звука отражает собственные громкость и состояние беззвучности нативного элемента.
- Показание прошедшего времени — обычный текст («0:42 / 3:00»), а не живой регион: скринридер не получает порцию текста каждую прошедшую секунду, а `aria-valuenow` слайдера — программный источник позиции.
- Визуализатор аудио — это `canvas` без текстовой альтернативы и без роли; он не несёт информации, нужной пользователю, поэтому его отсутствие в дереве доступности корректно.
- Кнопка полного экрана существует только для `type="video"` — у аудиоплеера нет глагола полного экрана, который можно объявить.

## Связанные компоненты

- [MediaControlBar](./media-control-bar.md) — транспорт, который эта оболочка рендерит внизу обеих своих оболочек.
