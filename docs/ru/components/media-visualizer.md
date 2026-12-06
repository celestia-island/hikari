---
title: Визуализатор медиа
icon: audio-waveform
component:
  layer: layer3
  group: media-viewer
  order: 623
  vue: HkMediaVisualizer
  rust: MediaVisualizer
  parent: media-player
---

# MediaVisualizer Визуализатор медиа

- Наведи его на ref медиаэлемента — и он подключится сам: источник WebAudio создаётся лениво, по одному на элемент, а цикл отрисовки едет на общей шине кадров hikari, а не на приватном `requestAnimationFrame`.
- Плеер — предполагаемый хост; монтируй его отдельно, когда хост владеет элементом `<audio>` и хочет визуал без транспорта — [MediaControlBar](./media-control-bar.md) — отдельная обвязка для этого случая.
- Неподвижное изображение осциллограммы — не этот компонент: этот — живой анализатор, и ему нечего сказать, когда ничего не играет.

## Импорт

```tsx
import { HkMediaVisualizer } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // MediaVisualizer, media_visualizer_bin_count
use hikari_components::prelude::*; // MediaVisualizerProps, rsx!, VNode
```

Vue требует одно свойство, `mediaRef` — `Ref<HTMLMediaElement | null>`, а не элемент. Форма Rust — обычная функция `MediaVisualizer(MediaVisualizerProps { … })`, единственное данные-свойство которой — `levels: Vec<u8>`, по одному байту на частотный бин.

## Canvas и анализатор

Во Vue компонент рендерит один `<canvas class="hk-media-visualizer">`. По событию `play` элемента он создаёт (или переиспользует) `AudioContext`, `AnalyserNode` с `fftSize = 128` и `MediaElementAudioSourceNode` из данного элемента, возобновляет приостановленный контекст, подгоняет буфер хранения под `clientWidth * 2` и рисует через `fillRect`: один столбец на бин, высота `v * h * 0.85`, оттенок меняется от `200` до `280`, между столбцами желоб в один пиксель устройства. По `pause` и `ended` он останавливает цикл; при размонтировании отключает источник и анализатор и закрывает контекст.

Любой сбой в этой цепочке — нет `AudioContext`, контекст отказался возобновиться, создание анализатора бросило ошибку — проглатывается, и компонент просто ничего не рисует. Визуалу никогда не позволено ломать воспроизведение.

```hikari tsx
import { HkMediaVisualizer } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";
import { ref, type Ref } from "vue";

const wrap: CSSProperties = { display: "grid", gap: "12px", width: "420px" };
const media: Ref<HTMLAudioElement | null> = ref(null);

export default () => (
  <div style={wrap}>
    <HkMediaVisualizer mediaRef={media} />
    <audio ref={media} src="https://example.com/recording.mp3" controls />
  </div>
);
```

```hikari rust
let levels: Vec<u8> = (0..16).map(|i| (i * 16) as u8).collect();
rsx! {
    div { style: "display:grid;gap:12px;width:420px",
        MediaVisualizer { levels }
        p { style: "margin:0;font-size:13px", "16 bins" }
    }
}
```

`[D]` Rust-зеркало не может воспроизвести canvas: в стеке хоста нет ни `AudioContext`, ни анализатора, ни 2D-контекста, а компонент там не может владеть подпиской на кадры. Поэтому анализатор и цикл остаются на стороне хоста, а зеркало принимает **байтовый кадр** как управляемое свойство — ровно то, что `getByteFrequencyData` отдал бы циклу отрисовки. Каждый бин становится абсолютно позиционированным `div[data-el="bar"]`, несущим ту же геометрию, что использовал `fillRect`, внутри рамки, которая получает инлайн `position: relative; overflow: hidden`, чтобы скруглённые углы таблицы стилей всё ещё обрезали столбцы.

## Кадры, бины и остановленное состояние

`levels` — это `frequencyBinCount` байт, то есть 64 для `fftSize` по умолчанию 128, что возвращает `media_visualizer_bin_count(128)` и называет `MEDIA_VISUALIZER_FFT_SIZE`. Уровень 255 — столбец на всю высоту, то есть 85% рамки; 0 — плоский столбец на базовой линии; оттенок зависит только от индекса бина, поэтому переход имеет одинаковую форму в каждом кадре.

Пустой `levels` — это остановленное состояние: рамка рендерится без столбцов, что и показывает очищенный canvas во Vue.

```hikari rust
let frame: Vec<u8> = vec![0, 64, 128, 200, 255, 255, 200, 128, 64, 0];
let bins = media_visualizer_bin_count(MEDIA_VISUALIZER_FFT_SIZE);
rsx! {
    div { style: "display:grid;gap:12px;width:420px",
        MediaVisualizer { levels: frame }
        MediaVisualizer { levels: Vec::new() }
        p { style: "margin:0;font-size:13px", {format!("frequencyBinCount for fftSize 128: {bins}")} }
    }
}
```

Первая рамка — кадр, по форме похожий на настоящий спектр — рост, плоская вершина, спад, — а вторая рядом с ней — остановленное состояние. Ни одна ничего не исполняет; числа и есть весь вход.

## Размеры и цикл кадров

Геометрией canvas владеет Vue: он измеряет `clientWidth` при каждом старте и удваивает его для буфера хранения, что сохраняет столбцы чёткими на экранах HiDPI. Он также разделяет жизненный цикл шины анимации: когда шина простаивает и останавливается, этот цикл отрисовки уходит вместе с ней, поэтому приостановленный или уведённый прокруткой плеер ничего не стоит. У рамки Rust нет ни буфера хранения, ни цикла — `fft_size` выживает только как публичные константы и помощник подсчёта бинов.

```hikari tsx
import { HkMediaVisualizer } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";
import { ref, type Ref } from "vue";

const column: CSSProperties = { display: "grid", gap: "24px", width: "420px" };
const first: Ref<HTMLAudioElement | null> = ref(null);
const second: Ref<HTMLAudioElement | null> = ref(null);

export default () => (
  <div style={column}>
    <div style={{ display: "grid", gap: "8px" }}>
      <HkMediaVisualizer mediaRef={first} />
      <audio ref={first} src="https://example.com/short.mp3" controls />
    </div>
    <div style={{ display: "grid", gap: "8px" }}>
      <HkMediaVisualizer mediaRef={second} />
      <audio ref={second} src="https://example.com/full.mp3" controls />
    </div>
  </div>
);
```

```hikari rust
let playing = vec![12, 40, 96, 160, 220, 255, 210, 150, 90, 44, 20, 8];
let quiet = vec![4, 6, 5, 9, 7, 5, 6, 4];
rsx! {
    div { style: "display:grid;gap:24px;width:420px",
        div { style: "display:grid;gap:8px",
            MediaVisualizer { levels: playing }
        }
        div { style: "display:grid;gap:8px",
            MediaVisualizer { levels: quiet }
        }
    }
}
```

Два визуализатора, каждый привязан к собственному элементу во Vue и каждый получает собственный кадр в Rust: узел-источник создаётся один раз **на элемент**, поэтому страница никогда не переносит аудио одного элемента во второй анализатор. Громкий кадр поверх тихого — это собственная выборка хоста, а зеркало есть чистая функция кадра — ставкой выборки владеет хост так же, как и значениями. **Ограничение снимка.** Фрагмент Rust рисует неподвижный кадр одного кадра; анимации нет, анализатора за ним нет, и ничто в снимке не исполняет обработчик — это контракт, а не недостающая возможность.

<!-- api:start -->
## API

### Vue

**Свойства**

| Имя | Тип | По умолчанию | Обязательный |
| --- | --- | --- | --- |
| `mediaRef` | <code>Object as PropType&lt;Ref&lt;HTMLMediaElement &#124; null&gt;&gt;</code> | — | ✓ |

### Rust

**Свойства** — `MediaVisualizer`

| Свойство | Тип | По умолчанию | Описание |
| --- | --- | --- | --- |
| `levels` | `Vec<u8>` | `[]` | One byte per frequency bin, `0..=255` (Vue: the analyser's `getByteFrequencyData` frame). |
| `class` | `String` | `""` | Vue attribute fallthrough onto the root box. |

<!-- api:end -->

## Доступность

- Визуал декоративен в обеих формах: у `<canvas>` во Vue нет текстовой альтернативы, роли и `aria-label`, а рамка столбцов зеркала — простой `div` с пустыми потомками. О спектре ничего не объявляется, потому что ничто в нём не меняет того, что пользователь может сделать.
- Он не несёт интерактивной части: ни фокуса, ни точки Tab, ни цели указателя. Пользователь, который не видит столбцов, теряет оформление, а не информацию — прошедшее время и состояние воспроизведения живут в [MediaControlBar](./media-control-bar.md).
- Столбцы разделены желобом `calc(… - 1px)`, а не только визуальным зазором, поэтому диаграмма остаётся читаемой при настройках принудительных цветов и при сильном увеличении, где переход оттенка уплощается до одного цвета на бин.
- Предпочтения уменьшенного движения учитывает только нарисованное содержимое: когда ничего не играет, рамка пуста; хост, выбирающий статичный кадр, должен избегать его перерисовки с частотой кадров, потому что постоянно перерисовывающаяся декоративная диаграмма — шум для пользователей, чувствительных к движению.

## Связанные компоненты

- [MediaPlayer](./media-player.md) — оболочка, которая привязывает этот визуал к собственному медиаэлементу для воспроизведения аудио.
