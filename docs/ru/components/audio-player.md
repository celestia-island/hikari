---
title: Аудиоплеер
icon: music
component:
  layer: layer3
  group: media-viewer
  order: 160
  vue: HkAudioPlayer
  rust: AudioPlayer
---

# AudioPlayer Аудиоплеер

`HkAudioPlayer` во Vue и `AudioPlayer` в Rust — один и тот же компонент по обе стороны границы крейта: медиакарточка с необязательной обложкой рядом с необязательными названием и исполнителем, поверх нативного элемента audio HTML5 с собственными средствами браузера. Это самое малое, что показывает «вот трек» на странице. Поверхность пропсов — те же одиннадцать полей в обеих половинах (`src`, `title`, `artist`, `cover`, `autoplay`, `controls`, `loop_`, `muted`, `size`, `class`, `style`), и ни одна половина не владеет транспортом: воспроизведение, перемотка, громкость и прошедшее время — браузера, а не библиотеки.

- Весь плеер — это один элемент audio: транспорт, перемотка, громкость и прошедшее время принадлежат браузеру, а не библиотеке. Если странице нужна своя панель управления (ползунок перемотки, осциллограмма, ступенчатая шкала громкости), это разметка хоста вокруг голого элемента audio, а не свойство этого компонента.
- Трек, отрисованный как запись в списке — строка с обложкой, названием и длительностью, — это строка списка, а не эта карточка. О семействе статических изображений на стороне Vue см. [ImagePreview](./image-preview.md) (плитка с состояниями загрузки и ошибки) и [ImageLightbox](./image-lightbox.md) (просмотр на всё окно).
- Голый элемент canvas, поставляемый на обеих половинах, — это [Canvas](./canvas.md); у обоих одна и та же позиция «оборачивает нативный элемент».

## Импорт

```tsx
import { HkAudioPlayer } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // AudioPlayer, AudioPlayerSize
use hikari_components::prelude::*; // AudioPlayerProps, rsx!, VNode
```

`AudioPlayer` — обычная функция, `AudioPlayer(AudioPlayerProps { … })`; внутри `rsx!` элементная форма — `AudioPlayer { … }`. `#[define_props]` даёт значение по умолчанию каждому полю — `src` — пустая строка и `size` — `AudioPlayerSize::Medium`, ровно как печатает таблица API ниже, — так что строго обязательных полей нет; на практике хост всегда передаёт `src` явно (пустая строка ничего не воспроизводит) и обычно тоже `size`. `src` — URL медиафайла, а `size` — одно из `AudioPlayerSize::Small` / `::Medium` / `::Large`.

Форма Rust — обычная функция, `AudioPlayer(AudioPlayerProps { … })`, и `#[define_props]` даёт значение по умолчанию каждому полю (`src` — пустая строка, `size` — `AudioPlayerSize::Medium`); строго обязательных полей нет, и хост обычно передаёт `src` и `size` явно. Форма Vue принимает те же поля в написании Vue: `title`, `artist` и `cover` — простые строки там, где Rust читает `Option<String>` (пустая строка — случай «отсутствия» в обеих половинах), `size` — имя ступени в нижнем регистре (`"small"` / `"medium"` / `"large"`, где перечисление Rust — `AudioPlayerSize::Small` / `::Medium` / `::Large`), а `loop_` сохраняет хвостовое подчёркивание в обеих половинах — `loop` ключевое слово Rust, и Vue несёт то же написание, чтобы два имени пропса оставались одним.

## Обложка, название и исполнитель

Строка заголовка рендерится всегда; её две половины условны каждая по отдельности. `cover` — это URL изображения, он становится элементом изображения внутри квадратной коробки фиксированного размера, а альтернативный текст берётся из `title` и откатывается к буквальному `"Audio cover"`. `title` и `artist` — две текстовые строки в информационном столбце; каждая рендерится только при наличии, поэтому плеер без обеих показывает пустую полосу заголовка над транспортной панелью, а не отсутствие заголовка вовсе.

```hikari tsx
import { HkAudioPlayer } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "8px", maxWidth: "380px" };

export default () => (
  <div style={frame}>
    <HkAudioPlayer
      src="https://example.com/audio/field-recording-01.mp3"
      title="Field recording 01"
      artist="Ada"
      cover="https://example.com/covers/field-01.png"
    />
  </div>
);
```

```hikari rust
rsx! {
    AudioPlayer {
        src: "https://example.com/audio/field-recording-01.mp3".to_string(),
        title: Some("Field recording 01".to_string()),
        artist: Some("Ada".to_string()),
        cover: Some("https://example.com/covers/field-01.png".to_string()),
        size: AudioPlayerSize::Medium,
    }
}
```

## Размеры

`size` выбирает третий сегмент списка классов, который меняет `max-width` карточки и метрики заголовка: `Small` — 280px в ширину с обложкой 48px и внутренним отступом заголовка 12px, `Medium` — 360px с обложкой 64px и 16px, `Large` — 480px с обложкой 80px и 20px. Кегль названия и исполнителя увеличивается вместе с этим. Ширина — это `max-width` на контейнере, поэтому карточка всё равно сжимается внутри узкой колонки.

```hikari tsx
import { HkAudioPlayer } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "16px", alignItems: "flex-start", flexWrap: "wrap" as const };

export default () => (
  <div style={row}>
    <HkAudioPlayer src="https://example.com/audio/a.mp3" title="Small" size="small" />
    <HkAudioPlayer src="https://example.com/audio/b.mp3" title="Medium" size="medium" />
    <HkAudioPlayer src="https://example.com/audio/c.mp3" title="Large" size="large" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:16px;align-items:flex-start;flex-wrap:wrap",
        AudioPlayer {
            src: "https://example.com/audio/a.mp3".to_string(),
            title: Some("Small".to_string()),
            size: AudioPlayerSize::Small,
        }
        AudioPlayer {
            src: "https://example.com/audio/b.mp3".to_string(),
            title: Some("Medium".to_string()),
            size: AudioPlayerSize::Medium,
        }
        AudioPlayer {
            src: "https://example.com/audio/c.mp3".to_string(),
            title: Some("Large".to_string()),
            size: AudioPlayerSize::Large,
        }
    }
}
```

## Флаги воспроизведения, `loop_` и лазейки class/style

Четыре флага воспроизведения отображаются на нативные атрибуты: `autoplay` (`false`), `controls` (`true`), `muted` (`false`) и `loop_` (`false`, пишется с завершающим подчёркиванием, потому что `loop` — ключевое слово Rust; атрибут, который он выставляет, — `loop`). Отключение `controls` оставляет плеер **вообще без доступного пользователю транспорта**: в компоненте ничего не рисует кнопку воспроизведения, поэтому запустить его может только хост, управляющий элементом снаружи.

`class` добавляется после класса размера, а `style` записывается на контейнер, поэтому хост может задать тему или размер отдельному экземпляру, не форкая таблицу стилей. Таблица стилей читает семейство переменных `--hi-*`: `--hi-color-bg-container` / `--hi-surface` на карточке и `--hi-text-primary` / `--hi-text-secondary` на двух текстовых строках.

```hikari tsx
import { HkAudioPlayer } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "380px" };

export default () => (
  <div style={column}>
    <HkAudioPlayer
      src="https://example.com/audio/loop.mp3"
      title="Looping bed"
      artist="Ambience"
      autoplay
      loop_
      muted
      size="small"
    />
    <HkAudioPlayer
      src="https://example.com/audio/silent.mp3"
      title="Controls off"
      controls={false}
      class="host-audio"
      style="max-width:320px"
      size="small"
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:380px",
        AudioPlayer {
            src: "https://example.com/audio/loop.mp3".to_string(),
            title: Some("Looping bed".to_string()),
            artist: Some("Ambience".to_string()),
            autoplay: true,
            loop_: true,
            muted: true,
            size: AudioPlayerSize::Small,
        }
        AudioPlayer {
            src: "https://example.com/audio/silent.mp3".to_string(),
            title: Some("Controls off".to_string()),
            controls: false,
            class: "host-audio".to_string(),
            style: "max-width:320px".to_string(),
            size: AudioPlayerSize::Small,
        }
    }
}
```

## Дефекты исходного кода, о которых важно знать

Три вещи здесь неверны в самом компоненте. Они перечислены, чтобы миграция могла их зафиксировать, а не как поведение, которое стоит копировать:

- **[RESOLVED 2026-12-17] `loop_` в Rust не доходит до атрибута чисто.** Рендер Rust пишет `r#loop: props.loop_` — сырой идентификатор `r#loop`, сразу за которым следует поле пропсов `loop_`, — и лист не читает ни то ни другое. Считайте `loop_: true` недоказанным на половине Rust, пока снимок не покажет атрибут; хосту, которому там нужна цикличность, стоит владеть элементом audio самому. Половина Vue привязывает тот же флаг так, как это делал бы хост, поэтому атрибут цикла доказан только на той стороне. **Resolved**: the Rust render now writes the attribute through `boolean_attr` under the plain key `loop`, so it lands as `loop=""` when true and is omitted when false — the same presence form as Vue; pinned by `audio_boolean_attributes_use_the_presence_form`.

<!-- api:start -->
## API

### Vue

**Свойства**

| Имя | Тип | По умолчанию | Обязательный |
| --- | --- | --- | --- |
| `src` | `String` | — | ✓ |
| `title` | `String` | `""` | — |
| `artist` | `String` | `""` | — |
| `cover` | `String` | `""` | — |
| `autoplay` | `Boolean` | `false` | — |
| `controls` | `Boolean` | `true` | — |
| `loop_` | `Boolean` | `false` | — |
| `muted` | `Boolean` | `false` | — |
| `size` | `String as unknown as PropType<HkAudioPlayerSize>` | `"medium"` | — |
| `class` | `String` | `""` | — |
| `style` | `String` | `""` | — |

### Rust

**Свойства** — `AudioPlayer`

| Свойство | Тип | По умолчанию | Описание |
| --- | --- | --- | --- |
| `src` | `String` | `""` | — |
| `title` | `Option<String>` | `None` | — |
| `artist` | `Option<String>` | `None` | — |
| `cover` | `Option<String>` | `None` | — |
| `autoplay` | `bool` | `false` | — |
| `controls` | `bool` | `true` | — |
| `loop_` | `bool` | `false` | — |
| `muted` | `bool` | `false` | — |
| `size` | `AudioPlayerSize` | `AudioPlayerSize::Medium` | — |
| `class` | `String` | `String::default()` | — |
| `style` | `String` | `String::default()` | — |

<!-- api:end -->

## Доступность

- Изображение обложки берёт текст alt из `title` с откатом к общей обложечной фразе (`hikari::audioPlayer.coverAlt` на половине Vue, английский литерал на половине Rust). Поэтому декоративные обложки объявляются как название трека — не передавайте `cover`, когда изображение — чистая декорация, или примите дублирование имени.

## Связанные компоненты

- [Видеоплеер](./video-player.md) — видео-половина той же медиапары, построенная так же.

- [Canvas](./canvas.md) — другая обёртка вокруг одного нативного элемента, зеркало на обеих половинах (`HkCanvas` / `Canvas`).
