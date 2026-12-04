---
title: PlaceholderMarquee Заглушка-бегущая строка
icon: type-outline
component:
  layer: layer1
  group: text-inputs
  order: 120
  vue: HkPlaceholderMarquee
---

# PlaceholderMarquee Заглушка-бегущая строка

`HkPlaceholderMarquee` — стратегия переполнения для заглушки, которая не помещается в своё поле ввода. В режиме `marquee` оверлей остаётся в DOM невидимым измерительным зондом, пока текст помещается, а поле ввода хоста показывает свою нативную заглушку; как только текст переполняет, оверлей становится видимым, отрисовывает текст трижды подряд внутри обрезающего окна и циклически сдвигает полосу. Режим `truncate` вместо этого жёстко обрезает текст по краю контейнера.

У этого компонента нет зеркала Rust; он только для Vue.

- Бюджет токенов с выбором единицы — это [HkTokenInput](./token-input.md); поле тегов — [HkTagInput](./tag-input.md).
- Денежная сумма — [HkMoneyInput](./money-input.md).

## Импорт

```tsx
import { HkPlaceholderMarquee, type PlaceholderVariant } from "@celestia-island/hikari";
```

Компонент отрисовывает только оверлей; поле ввода принадлежит хосту, который слушает `overflowChange` и подменяет свою нативную заглушку этим оверлеем на этой границе.

## Бегущая строка и обрезка

`variant="marquee"` (по умолчанию) прокручивает переполнение; `variant="truncate"` ставит многоточие. `text` — строка заглушки, а пустой `text` не отрисовывает ничего вовсе.

```hikari tsx
import { type CSSProperties } from "vue";
import { HkPlaceholderMarquee } from "@celestia-island/hikari";

const stage: CSSProperties = {
  display: "grid",
  gap: "8px",
  padding: "12px 0",
  maxWidth: "240px",
  border: "1px solid #d4d4d8",
  borderRadius: "8px",
  color: "#71717a",
  overflow: "hidden",
};

export default () => (
  <div style={stage}>
    <HkPlaceholderMarquee text="Search across every indexed document" />
    <HkPlaceholderMarquee text="Search across every indexed document" variant="truncate" />
  </div>
);
```

## Скорость и направление

`speed` — это ход полосы в пикселях в секунду, по умолчанию 24. Отрицательная скорость прокручивает вправо (цикл играет в обратную сторону), а нулевая скорость закрепляет полосу как статичный текст — как и неконечная скорость, которая откатывается к скорости по умолчанию. Движение — чистый CSS: одна зарегистрированная бесконечная анимация ключевых кадров, чьи дистанция цикла и длительность живут во встроенных пользовательских свойствах, измеряемые один раз на каждое изменение геометрии, а не на каждый кадр.

```hikari tsx
import { type CSSProperties } from "vue";
import { HkPlaceholderMarquee } from "@celestia-island/hikari";

const stage: CSSProperties = {
  display: "grid",
  gap: "6px",
  padding: "12px 0",
  maxWidth: "200px",
  border: "1px solid #d4d4d8",
  borderRadius: "8px",
  color: "#71717a",
  overflow: "hidden",
};

export default () => (
  <div style={stage}>
    <HkPlaceholderMarquee text="Slow, left to right" speed={8} />
    <HkPlaceholderMarquee text="Fast, right to left" speed={-64} />
    <HkPlaceholderMarquee text="Parked in place" speed={0} />
  </div>
);
```

## Размещение внутри поля ввода

Оверлей реагирует на геометрию, а не на набор: `ResizeObserver` на элементе хоста переизмеряет при каждом изменении размера, а изменения `text` переизмеряют после следующей отрисовки. Собственный край оверлея стоит на полпикселя за хостом — эпсилон сохраняет точное попадание статичным — и он предоставляет `setActive(active)`, чтобы хост парковал полосу, пока его поле ввода в фокусе, и `measure()`, чтобы принудительно прогнать измерение. Оверлей — `aria-hidden`, поэтому он никогда не конкурирует с собственным доступным именем поля ввода.

<!-- api:start -->
## API

### Vue

**Свойства**

| Имя | Тип | По умолчанию | Обязательный |
| --- | --- | --- | --- |
| `text` | `String` | `""` | — |
| `variant` | `String as PropType<PlaceholderVariant>` | `"marquee"` | — |
| `speed` | `Number` | `24` | — |

**События**

| Событие | Полезная нагрузка |
| --- | --- |
| `overflowChange` | `boolean` |

<!-- api:end -->

## Доступность

- Оверлей — `aria-hidden="true"`: заглушка накладывается поверх текста, она никогда не становится именем или описанием поля.
- Прокручиваемая полоса — только визуальное средство; пользователь указателя или клавиатуры читает `placeholder` / `aria-label` поля точно так же, как раньше.
- Анимация живёт на композиторе, и компонент паркует её, пока поле ввода хоста в фокусе, поэтому она не идёт под активной кареткой; переключатель контекста анимаций (`html[data-css-animations="0"]` и уменьшенное движение) тоже её паркует.

## Связанные компоненты

- [HkMoneyInput](./money-input.md) — денежная сумма поверх канонического десятичного текста.
- [HkTokenInput](./token-input.md) — бюджет токенов с выбором единицы.
- [HkTagInput](./tag-input.md) — упорядоченное поле тегов с каталогом с поиском.
- [HkTemplateField](./template-field.md) — редактор шаблонов заполнения `{{ token }}`.
