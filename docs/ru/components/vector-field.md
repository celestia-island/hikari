---
title: Векторное поле
icon: orbit
component:
  layer: layer3
  group: canvas-visualization
  order: 330
  vue: HkVectorField
---

# VectorField

`HkVectorField` превращает один реальный вектор вложения в сравнимую картину: каждое измерение становится точкой внутри сферы или куба, а фиксированный орфографический вид проецирует эту форму на двумерный canvas.

Положительные, отрицательные и нулевые значения используют разные тематические чернила, а восьмиступенчатая шкала размера и непрозрачности следует `|value| / max|value|`, поэтому строки на 768, 1024 и 3072 измерений различимы с первого взгляда.

- Подпись под графиком собирается из свойства `model` и числа измерений (`"DeepSeek Embedding · 768 dims"`), отделяя исходный вектор от его метки.
- Раскладка детерминирована для заданного числа измерений и `shape`: без случайных чисел и выдуманных значений, поэтому один и тот же вектор всегда рисует одно и то же поле.
- `null` и `[]` показывают пустое состояние (локализованный текст и пунктирный контур), а значения `NaN` и бесконечности пропускаются и не входят в статистику.

## Импорт

```tsx
import {
  HkVectorField,
  HVectorField,
  vectorFieldStats,
  vectorFieldPoints,
  vectorFieldFrame,
  type VectorFieldShape,
} from "@celestia-island/hikari";
```

Компонент есть только во Vue (без аналога на Rust), и та же точка входа пакета экспортирует чистые помощники `vectorFieldStats`, `vectorFieldPoints` и `vectorFieldFrame`, а также псевдоним `HVectorField`.

## Как строится поле

Сфера размещает измерение `i` из `n` на сферической решётке Фибоначчи (золотоугольная спираль Фогеля 1979 года, к которой вернулся Робертс в 2018 году), а куб — на трёхмерной последовательности Халтона с основаниями 2, 3 и 5 (Халтон, 1960). Оба вида используют одну фиксированную орфографическую проекцию (поворот по рысканью 45°, затем тангаж `atan(1 / sqrt(2))`), вписывающую куб в тот же единичный круг, что и сферу.

- Значение не сдвигает точку; его несут знак (отрицательные, нулевые и положительные чернила) и восьмиступенчатая шкала величины, поэтому сильные измерения читаются поверх слабых.
- В строке таблицы можно поставить один `HkVectorField` с `size={40}` и `:show-caption="false"`; панель подробностей может взять больший `size` и оставить подпись по умолчанию.
- Canvas читает `--hk-vector-field-ink-positive`, `--hk-vector-field-ink-negative`, `--hk-vector-field-ink-zero` и `--hk-vector-field-ink-frame`, поэтому рисунок следует светлой и тёмной темам без захардкоженных цветов.

```hikari tsx
import { HkVectorField } from "@celestia-island/hikari";

const wave = (dimensions: number, scale: number): number[] =>
  Array.from({ length: dimensions }, (_, index) => scale * Math.cos(index * 1.7));

const samples = [
  { model: "DeepSeek Embedding", vector: wave(1024, 2), shape: "sphere" as const },
  { model: "Qwen Embedding", vector: wave(768, 1.2), shape: "cube" as const },
  { model: "Unembedded", vector: null, shape: "sphere" as const },
];

export default () => (
  <div style={{ display: "flex", flexWrap: "wrap", gap: "12px", alignItems: "flex-start" }}>
    {samples.map((sample) => (
      <HkVectorField
        key={sample.model}
        vector={sample.vector}
        model={sample.model}
        shape={sample.shape}
        size={140}
      />
    ))}
  </div>
);
```

Передача `vector={null}` или `vector={[]}` даёт пунктирный пустой контур с локализованной подписью пустого состояния и не создаёт элемент `canvas`.

<!-- api:start -->
## API

### Vue

**Свойства**

| Имя | Тип | По умолчанию | Обязательный |
| --- | --- | --- | --- |
| `vector` | <code>Array as PropType&lt;readonly number[] &#124; null&gt;</code> | `null` | — |
| `model` | <code>String as PropType&lt;string &#124; null&gt;</code> | `null` | — |
| `shape` | `String as PropType<VectorFieldShape>` | `"sphere"` | — |
| `size` | `Number` | `64` | — |
| `ariaLabel` | <code>String as PropType&lt;string &#124; null&gt;</code> | `null` | — |
| `showCaption` | `Boolean` | `true` | — |
| `formatValue` | `Function as PropType<(value: number) => string>` | `(value: number) => value.toFixed(3)` | — |

<!-- api:end -->

## Доступность

- График имеет `role="img"`, и его доступное имя — `ariaLabel`, если он передан, иначе локализованная сводка: число измерений, минимум, максимум, среднее и норма L2.
- Подпись и сводка берутся из одиннадцати локалей hikari под `hikari::vectorField.*`; хост может переопределить имя графика через `ariaLabel` и форматировать числа сводки через `formatValue`.
- Сам canvas помечен `aria-hidden="true"`, а в пустом состоянии подпись тоже скрыта от вспомогательных технологий, потому что доступное имя графика уже описывает пустое состояние.
- Все измерения одной строки делят один canvas, поэтому десятки строк по сотни-тысячи измерений не добавляют DOM-узлов на измерение; `ResizeObserver` и снятие слушателей держат перерисовку в пределах видимой раскладки.

## Связанные компоненты

- [CalendarHeatmap](./calendar-heatmap.md) показывает сетку значений во времени; векторное поле — та же идея, применённая к измерениям одного вектора.
- [GaugeRing](./gauge-ring.md) — компактное показание одного значения для статистики, которую этот компонент резюмирует текстом.
