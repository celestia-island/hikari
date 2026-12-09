---
title: Видеоплеер
icon: video
component:
  layer: layer3
  group: media-viewer
  order: 170
  vue: HkVideoPlayer
  rust: VideoPlayer
---

# VideoPlayer Видеоплеер

`HkVideoPlayer` во Vue и `VideoPlayer` в Rust — один и тот же компонент по обе стороны границы крейта: рамка с тенью вокруг нативного HTML5-элемента видео, видео во всю ширину на чёрной подложке, а под ним — собственные средства браузера. Ничего из транспорта не принадлежит библиотеке. Поверхность пропсов — те же восемь полей в обеих половинах (`src`, `poster`, `autoplay`, `controls`, `loop_`, `muted`, `class`, `style`).

- Заголовок самого файла говорит то же, что и страница: он оборачивает нативный элемент плоско и минимально, а собственные элементы управления должны жить в хосте или в стороннем плеере. Если странице нужен ползунок с метками глав, переключатель «картинка в картинке» или выбор качества, это работа хоста вокруг голого видеоэлемента.
- Неподвижное изображение со встроенными состояниями загрузки и ошибки — это [ImagePreview](./image-preview.md); неподвижное изображение, открываемое во весь экран поверх страницы, — это [ImageLightbox](./image-lightbox.md). Ни один из них не воспроизводит медиа.
- Аудиополовина той же устаревшей пары — это [Аудиоплеер](./audio-player.md).

## Импорт

```tsx
import { HkVideoPlayer } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // VideoPlayer
use hikari_components::prelude::*; // VideoPlayerProps, rsx!, VNode
```

`VideoPlayer` — обычная функция, `VideoPlayer(VideoPlayerProps { … })`; внутри `rsx!` элементная форма — `VideoPlayer { … }`. `#[define_props]` даёт значение по умолчанию каждому полю — `src` — пустая строка, ровно как печатает таблица API ниже, — так что в элементной форме можно опустить любое поле; только без `src` воспроизводить нечего, и хост всегда передаёт его явно.

Форма Rust — обычная функция, `VideoPlayer(VideoPlayerProps { … })`; `#[define_props]` даёт значение по умолчанию каждому полю (`src` — пустая строка), и в элементной форме их можно опускать. Хост всегда передаёт `src` явно. Форма Vue принимает те же поля в написании Vue: `poster` — простая строка в обеих половинах (поле Rust — `String`, а не опция — пустая строка по умолчанию всё равно пишет атрибут, и большинство браузеров читают это как «нет постера»), а `loop_` сохраняет хвостовое подчёркивание в обеих половинах — `loop` ключевое слово Rust, и Vue несёт то же написание, чтобы два имени пропса оставались одним.

## Рамка и видео

Корень — один `div.hk-video-player` с видео в качестве единственного ребёнка. Таблица стилей задаёт корню фон контейнера, рамку 1px, радиус 8px, `overflow: hidden` (поэтому углы видео обрезаются по рамке) и мягкую тень; видео имеет `width: 100%`, `display: block` и рисуется на `#000`, из-за чего клип с полосами по бокам читается как одна тёмная полоса с кинолентой в ней. Свойства соотношения сторон нет: элемент принимает собственное соотношение файла, поэтому клипы 16:9 и 4:3 в одной колонке дают разную высоту.

```hikari tsx
import { HkVideoPlayer } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "8px", maxWidth: "480px" };

export default () => (
  <div style={frame}>
    <HkVideoPlayer
      src="https://example.com/video/product-tour.mp4"
      poster="https://example.com/video/product-tour.jpg"
    />
  </div>
);
```

```hikari rust
rsx! {
    VideoPlayer {
        src: "https://example.com/video/product-tour.mp4".to_string(),
        poster: "https://example.com/video/product-tour.jpg".to_string(),
    }
}
```

## Флаги воспроизведения

Четыре флага переносятся на нативные атрибуты без изменений: `autoplay` (`false`), `controls` (`true`), `muted` (`false`) и `loop_` (`false` — завершающее подчёркивание удерживает ключевое слово Rust вне идентификатора; атрибут, который оно питает, — `loop`). При `controls: false` поверхность показывает постер или первый кадр и больше ничего: компонент не рисует собственного элемента запуска, поэтому файл без постера с выключенными элементами управления выглядит как неподвижное изображение.

`muted` здесь важнее, чем для аудио: видео с `autoplay` браузер пропускает, только когда оно без звука (или пользователь разрешил воспроизведение), поэтому практичная пара для автовоспроизведения — `autoplay` вместе с `muted`, а пользователь включает звук через нативные элементы управления.

```hikari tsx
import { HkVideoPlayer } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "520px" };

export default () => (
  <div style={column}>
    <HkVideoPlayer
      src="https://example.com/video/ambient-loop.mp4"
      autoplay
      muted
      loop_
    />
    <HkVideoPlayer
      src="https://example.com/video/poster-only.mp4"
      poster="https://example.com/video/poster-only.jpg"
      controls={false}
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:520px",
        VideoPlayer {
            src: "https://example.com/video/ambient-loop.mp4".to_string(),
            autoplay: true,
            muted: true,
            loop_: true,
        }
        VideoPlayer {
            src: "https://example.com/video/poster-only.mp4".to_string(),
            poster: "https://example.com/video/poster-only.jpg".to_string(),
            controls: false,
        }
    }
}
```

## Аварийные выходы контейнера и область действия таблицы стилей

`class` добавляется после `hk-video-player`, а `style` записывается на контейнер, поэтому хост может ограничить ширину, задать рамке фиксированное соотношение сторон через обёртку или добавить свой отступ, не форкая таблицу стилей. Таблица стилей также несёт два правила только для WebKit, которые перекрашивают нативную панель управления (`::-webkit-media-controls-panel`) и два индикатора времени, используя `--hi-color-bg-elevated` и `--hi-color-text-primary` — в Firefox и в Safari до появления этих псевдоэлементов элементы управления сохраняют собственные цвета браузера, и перекраска просто инертна.

```hikari tsx
import { HkVideoPlayer } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "16px", alignItems: "flex-start", flexWrap: "wrap" as const };

export default () => (
  <div style={row}>
    <HkVideoPlayer src="https://example.com/video/clip-a.mp4" class="host-video" style="max-width:240px" />
    <HkVideoPlayer src="https://example.com/video/clip-b.mp4" style="max-width:240px;border-radius:16px" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:16px;align-items:flex-start;flex-wrap:wrap",
        VideoPlayer {
            src: "https://example.com/video/clip-a.mp4".to_string(),
            class: "host-video".to_string(),
            style: "max-width:240px".to_string(),
        }
        VideoPlayer {
            src: "https://example.com/video/clip-b.mp4".to_string(),
            style: "max-width:240px;border-radius:16px".to_string(),
        }
    }
}
```

## Дефекты исходного кода, о которых важно знать

- **Заметка "видео не поддерживается" — не текст.** В рендере внутри элемента видео есть комментарий `// Your browser does not support the video tag.`, который ничего не отрисовывает: запасной текст, который читатель увидел бы в древнем браузере, — это комментарий в исходнике, а не разметка. Если этот запасной вариант важен, его пишет хост.
- **`title` не является свойством, и доступного имени нет.** Компонент вообще не предоставляет канала для подписи, поэтому доступное имя видео приходит из `aria-label` на обёртке хоста — сам элемент браузер объявляет как безымянное "video".
- **`poster` — это `String`, а не `Option<String>`.** При пустой строке по умолчанию атрибут всё равно записывается (`poster=""`), что большинство браузеров трактует как "без постера", но хост, читающий отрисованную разметку, увидит пустой атрибут, а не его отсутствие. Обе половины ведут себя одинаково — если эта запасная фраза важна, её пишет хост. Половина Vue отражает поле простой строкой по той же причине.

Это дефекты, а не особенности; не переносите их в замену.

<!-- api:start -->
## API

### Vue

**Свойства**

| Имя | Тип | По умолчанию | Обязательный |
| --- | --- | --- | --- |
| `src` | `String` | — | ✓ |
| `poster` | `String` | `""` | — |
| `autoplay` | `Boolean` | `false` | — |
| `controls` | `Boolean` | `true` | — |
| `loop_` | `Boolean` | `false` | — |
| `muted` | `Boolean` | `false` | — |
| `class` | `String` | `""` | — |
| `style` | `String` | `""` | — |

### Rust

**Свойства** — `VideoPlayer`

| Свойство | Тип | По умолчанию | Описание |
| --- | --- | --- | --- |
| `src` | `String` | `""` | — |
| `poster` | `String` | `String::default()` | — |
| `autoplay` | `bool` | `false` | — |
| `controls` | `bool` | `true` | — |
| `loop_` | `bool` | `false` | — |
| `muted` | `bool` | `false` | — |
| `class` | `String` | `String::default()` | — |
| `style` | `String` | `String::default()` | — |

<!-- api:end -->

## Доступность

- Управление воспроизведением — браузерное: `controls` даёт виджет, управляемый с клавиатуры, объявляемый и локализованный, а компонент не добавляет ни подписей, ни дорожки субтитров, ни расшифровки. Субтитры нужно писать как дочерние элементы `<track>`, а этот компонент не принимает детей.
- При `controls: false` видео не получает фокус, и запустить его с клавиатуры невозможно; такое сочетание уместно только для декоративного цикла `autoplay` + `muted`.
- Цикл `autoplay` + `muted` удовлетворяет ожиданию "без неожиданного звука"; `autoplay` со звуком блокируется браузером, а там, где не блокируется, нарушает его. Зацикленная анимация — это ещё и движение, которое продолжает двигаться: учитывайте настройку пользователя об уменьшении движения на уровне хоста, поскольку у компонента для этого нет переключателя.
- Рамка — это обычный div без роли, поэтому она не добавляет ориентира; следовательно, галерея клипов не имеет группировки, пока её не обеспечит хост.

## Связанные компоненты

- [Аудиоплеер](./audio-player.md) — аудио-половина той же устаревшей медиапары, построенная так же.