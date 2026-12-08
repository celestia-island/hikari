---
title: Карусель
icon: gallery-horizontal
component:
  layer: layer3
  group: canvas-visualization
  order: 250
  vue: HkCarousel
  rust: Carousel
---

# Carousel

`HkCarousel` во Vue и `Carousel` в Rust — это один и тот же компонент по обе стороны границы крейта: слайдер изображений/контента — горизонтально перемещаемая дорожка из переданных детей, пара круглых стрелочных кнопок, точки или линия индикатора и таймер автовоспроизведения с переключателем паузы. Это единственный компонент слайд-шоу в крейте, и это зеркало наследия с сохранением паритета: оно существует, чтобы Rust-страница и Vue-страница рисовали одну и ту же ленту, а не для того, чтобы новые поверхности его выбирали.

- Модель слайдов — «дети дорожки, один ребёнок — один слайд»: число слайдов — это число переданных детей, а компонент не задаёт слайду никакой ширины — ребёнок, не заполняющий дорожку, ломает математику `translateX`. Это делает его неверной основой для галереи, управляемой данными — хосту с массивом картинок лучше нарисовать ленту самому.
- Один неподвижный кадр, который должен пережить медленную или сломанную загрузку, — [ImagePreview](./image-preview.md); один кадр, открытый во весь экран поверх страницы, — [ImageLightbox](./image-lightbox.md). Лента карточек, разложенных по дорожкам, — [Kanban](./kanban.md).
- Аудио- и видео-половины того же наследия медиасемейства — [AudioPlayer (legacy)](./audio-player.md) и [VideoPlayer (legacy)](./video-player.md).

## Импорт

```tsx
import { HkCarousel } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Carousel, CarouselIndicatorPosition, CarouselIndicatorType
use hikari_components::prelude::*; // CarouselProps, rsx!, VNode
```

Обе половины принимают одну и ту же поверхность из восьми полей. Форма Rust — `Carousel(CarouselProps { … })`, внутри `rsx!` — элементная форма `Carousel { … }`, а её дети — слайды: слот по умолчанию, поэтому число переданных детей *и есть* число слайдов. Форма Vue пишет те же поля как `autoplay`, `showArrows`, `indicatorPosition`, `indicatorType`, `showPause`, `infinite` и `initialPaused`, а слайды кладёт в слот по умолчанию.

**[D]** Одно намеренное отклонение зеркала: половина Rust считает детей `VNode::Fragment`, поэтому единственный нефрагментный ребёнок (голый элемент или текстовый узел) считается за ноль слайдов; половина Vue считает детей слота по умолчанию — каждый ребёнок один слайд, каков бы ни был тип узла. Скармливайте обеим половинам список элементов, и они совпадут.

## Слайды и дорожка

Корень — `div.hk-carousel` (relative, `overflow: hidden`, небольшой радиус, фон контейнера); внутри него `div.hk-carousel-track` — flex-строка, чей встроенный стиль — `translateX` от `-100% × currentIndex`. Каждый ребёнок дорожки поэтому имеет ширину в один слайд, **только если ребёнок сам заполняет дорожку** — компонент не задаёт слайду ширины, и именно эта ловушка превращает наивный список `<div>` в стопку блоков во всю ширину, а не в ряд карточек. Давайте каждому ребёнку явную ширину или `flex: 0 0 100%`.

```hikari tsx
import { HkCarousel } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { maxWidth: "360px" };
const slide: CSSProperties = {
  flex: "0 0 100%",
  height: "140px",
  display: "grid",
  placeItems: "center",
  color: "#c9d1d9",
};

export default () => (
  <div style={frame}>
    <HkCarousel autoplay={0} showPause={false}>
      <div style={{ ...slide, background: "#1d232c" }}>Slide one</div>
      <div style={{ ...slide, background: "#161b22" }}>Slide two</div>
      <div style={{ ...slide, background: "#0d1117" }}>Slide three</div>
    </HkCarousel>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "max-width:360px",
        Carousel {
            autoplay: 0,
            show_pause: false,
            div { style: "height:140px;background:#1d232c;color:#c9d1d9;display:grid;place-items:center", "Slide one" }
            div { style: "height:140px;background:#161b22;color:#c9d1d9;display:grid;place-items:center", "Slide two" }
            div { style: "height:140px;background:#0d1117;color:#c9d1d9;display:grid;place-items:center", "Slide three" }
        }
    }
}
```

С `autoplay: 0` таймер никогда не вооружается, поэтому и кнопка паузы не рендерится (`show_pause && autoplay > 0 && total > 1`).

## Стрелки, индикатор и переключатель паузы

`show_arrows` (по умолчанию `true`) рендерит две абсолютно позиционированные круглые кнопки, `‹` и `›`, 40px поперёк, в 16px от каждого края и по вертикали по центру. Обе `disabled`, когда слайдов не больше одного. `indicator_type` выбирает `Dots` (центрированный ряд 8px-кнопок в 16px над низом), `Line` (полоса 4px во всю ширину — в которой ряд точек *всё же сидит*, потому что контейнер полосы строится один раз, а точки раскладываются в него в обеих половинах) или `Hidden`; `indicator_position` назначает `Bottom` / `Top` / `Left` / `Right`, но до листа на деле добираются только bottom и top — left и right сворачивают полосу в `hk-carousel-indicators-hidden`, ведь классы индикатора — это ряд точек или нижняя линия, и у переключателя позиции нет CSS для вертикальных случаев.

Точки — настоящие элементы button с `aria-label="Slide {n}"`, `disabled`, когда слайдов не больше одного, и активная получает `hk-carousel-dot-active`. Нажатие каждой точки пишет индекс напрямую. Один локализационный разлом: половина Vue читает тексты полосы из каталога (`hikari::carousel.slideLabel`, `hikari::carousel.play`, `hikari::carousel.pause`), поэтому имена следуют за языком страницы; половина Rust пишет английские литералы. Глифы стрелок — голый текст `‹` / `›` без доступного имени в обеих половинах.

```hikari tsx
import { HkCarousel } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "24px", maxWidth: "360px" };
const slide: CSSProperties = {
  flex: "0 0 100%",
  height: "120px",
  display: "grid",
  placeItems: "center",
  color: "#c9d1d9",
};

export default () => (
  <div style={column}>
    <HkCarousel autoplay={0} showPause={false}>
      <div style={{ ...slide, background: "#1d232c" }}>Dots</div>
      <div style={{ ...slide, background: "#161b22" }}>Second</div>
    </HkCarousel>
    <HkCarousel autoplay={0} showPause={false} showArrows={false} indicatorType="line">
      <div style={{ ...slide, background: "#1d232c" }}>Line, no arrows</div>
      <div style={{ ...slide, background: "#161b22" }}>Second</div>
    </HkCarousel>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:24px;max-width:360px",
        Carousel {
            autoplay: 0,
            show_pause: false,
            indicator_type: CarouselIndicatorType::Dots,
            div { style: "height:120px;background:#1d232c;color:#c9d1d9;display:grid;place-items:center", "Dots" }
            div { style: "height:120px;background:#161b22;color:#c9d1d9;display:grid;place-items:center", "Second" }
        }
        Carousel {
            autoplay: 0,
            show_pause: false,
            show_arrows: false,
            indicator_type: CarouselIndicatorType::Line,
            div { style: "height:120px;background:#1d232c;color:#c9d1d9;display:grid;place-items:center", "Line, no arrows" }
            div { style: "height:120px;background:#161b22;color:#c9d1d9;display:grid;place-items:center", "Second" }
        }
    }
}
```

## Автовоспроизведение, `infinite` и `initial_paused`

`autoplay` — **интервал в миллисекундах** (`5000` по умолчанию; `0` отключает таймер, а с ним и кнопку паузы). Таймер в обеих половинах **одноразовый**: каждое вооружение срабатывает через `autoplay` миллисекунд, продвигает **один** слайд и само по себе больше не вооружается — цикл пауза/снятие паузы вооружает его ещё раз. В Rust вооружающий эффект автоотслеживает только флаг паузы (интервал и число слайдов там — захваченные копии); зеркало Vue следит за всеми тремя, поэтому изменившиеся интервал или число перевооружают и его таймер — задокументированное расхождение половин. Пауза **не** отменяет вооружённый тик: у эффекта Rust нет очистки (обработчик таймаута выбрасывается), поэтому вооружённый до паузы тик всё равно приземлится после неё и продвинет ещё один слайд, прежде чем карусель замолчит. Зеркало Vue сохраняет эту особенность намеренно; его прочие точки перевооружения (новый интервал, новое число, снятие паузы) сначала сбрасывают оставшийся таймер, так что в полёте никогда не бывает больше одного тика.

`infinite` решает, что делает выстрел в конце: с `infinite` следующий индекс заворачивает, без него движение останавливается на последнем слайде — но вооружённый тик всё равно срабатывает, так что повторные перевооружения лишь копят холостые выстрелы. Для негалереи-без-цикла ставьте `autoplay: 0`. Стрелочные кнопки заворачивают с обоих концов в обеих половинах независимо от `infinite`.

`initial_paused` засеивает флаг паузы; кнопка паузы (показывается только при `show_pause && autoplay > 0 && total > 1`) переключает его и меняет глиф воспроизведения на глиф паузы с `aria-label` "Play" / "Pause" (каталожные ключи выше во Vue, литералы в Rust).

```hikari tsx
import { HkCarousel } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { maxWidth: "360px" };
const slide: CSSProperties = {
  flex: "0 0 100%",
  height: "130px",
  display: "grid",
  placeItems: "center",
  color: "#c9d1d9",
};

export default () => (
  <div style={frame}>
    <HkCarousel autoplay={4000} infinite initialPaused indicatorType="line">
      <div style={{ ...slide, background: "#1d232c" }}>Paused at start</div>
      <div style={{ ...slide, background: "#161b22" }}>Second</div>
    </HkCarousel>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "max-width:360px",
        Carousel {
            autoplay: 4000,
            infinite: true,
            initial_paused: true,
            indicator_type: CarouselIndicatorType::Line,
            div { style: "height:130px;background:#1d232c;color:#c9d1d9;display:grid;place-items:center", "Paused at start" }
            div { style: "height:130px;background:#161b22;color:#c9d1d9;display:grid;place-items:center", "Second" }
        }
    }
}
```

Снимок показывает состояние паузы: кнопка паузы несёт глиф воспроизведения и подпись "Play". Снимок никогда не запускает таймер, поэтому слайд, на котором он припаркован, — первый, что бы ни говорил интервал.

## Примечания к источнику: что миграция не должна наследовать

- **У слайда нет ширины.** Дорожка — flex-строка ваших детей, и компонент не назначает никому из них ширину слайда; ребёнок, не заполняющий дорожку, уплывает из согласия с математикой `translateX`. Это главная причина построить галерею, а не обернуть её.
- **`indicator_position` частично инертен.** `Top` и `Bottom` оба отображаются в один список классов ряда точек, а `Left` / `Right` сворачивают полосу в `hk-carousel-indicators-hidden`, потому что в листе нет правила вертикального индикатора.
- **Один тик за вооружение.** Таймер автовоспроизведения продвигает ровно один слайд за вооружение и перевооружается только переключателем паузы — это не интервальный цикл — и пауза не отменяет вооружённый тик: тик, вооружённый до паузы, приземляется с опозданием на один слайд. Странице, которой нужно непрерывное автовоспроизведение, нужен собственный настоящий таймер, ведущий индекс (стрелки и точки этого зеркала — путь записи).
- **У карусели нет пропов `class` и `style`**: хост не может задать размер или тему корня без селектора предка.

<!-- api:start -->
## API

### Vue

**Свойства**

| Имя | Тип | По умолчанию | Обязательный |
| --- | --- | --- | --- |
| `autoplay` | `Number` | `5000` | — |
| `showArrows` | `Boolean` | `true` | — |
| `indicatorPosition` | `String as PropType<HkCarouselIndicatorPosition>` | `"bottom"` | — |
| `indicatorType` | `String as PropType<HkCarouselIndicatorType>` | `"dots"` | — |
| `showPause` | `Boolean` | `true` | — |
| `infinite` | `Boolean` | `false` | — |
| `initialPaused` | `Boolean` | `false` | — |

### Rust

**Свойства** — `Carousel`

| Свойство | Тип | По умолчанию | Описание |
| --- | --- | --- | --- |
| `children` | `Element` | `(empty)` | — |
| `autoplay` | `u64` | `5000` | — |
| `show_arrows` | `bool` | `true` | — |
| `indicator_position` | `CarouselIndicatorPosition` | `CarouselIndicatorPosition::Bottom` | — |
| `indicator_type` | `CarouselIndicatorType` | `CarouselIndicatorType::Dots` | — |
| `show_pause` | `bool` | `true` | — |
| `infinite` | `bool` | `false` | — |
| `initial_paused` | `bool` | `false` | — |

<!-- api:end -->

## Доступность

- Стрелки несут только глиф (`‹` / `›`) без `aria-label` в обеих половинах, поэтому скринридер объявляет их как «кнопка» дважды. У точек имена есть («Slide 1», «Slide 2» — локализованы во Vue, английские литералы в Rust), и именно это делает ряд точек более пригодным управлением.
- Нет `role="region"`, нет `aria-roledescription="carousel"`, нет live region: смена слайдов не объявляется, и пользователь, не смотревший на ленту, не узнает, что она двигалась.
- Автовоспроизведение — источник движения и смены контента без уважения настройки reduced-motion и без автопаузы по наведению или фокусу. `initial_paused: true` (или `autoplay: 0`) — единственное безопасное умолчание, пока хост не подключит свою паузу, — а таймер «один тик за вооружение» означает, что непрерывное движение и так требует управляемого хостом цикла.
- Каждый слайд — то, что вы отрендерили: если это изображение, дайте ему настоящий alt-текст; карусель не добавляет ничего.
- Содержимое слайдов в DOM независимо от того, на экране ли оно (дорожка сдвигается, а не фильтруется), поэтому скринридер прочитает каждый слайд, а порядок табуляции пройдёт по всем.

## Связанные компоненты

- [ImagePreview](./image-preview.md) — плитка одного изображения с состояниями загрузки, ошибки и повтора, для одной картинки, а не ленты.
- [ImageLightbox](./image-lightbox.md) — полноэкранный просмотрщик одного кадра, открытого поверх страницы.
