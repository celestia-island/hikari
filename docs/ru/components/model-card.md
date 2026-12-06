---
title: Карточка модели
icon: bot
component:
  layer: layer3
  group: onboarding-system
  order: 330
  vue: HkModelCard
---

# ModelCard Карточка модели

`HkModelCard` — плотная карточка модели для сетки моделей, сгруппированной по уровням. Это презентационная оболочка с четырьмя дорожками: ведущая дорожка идентичности (слот `title`), необязательная дорожка действий (`actions`), необязательная подпись (`caption`, обычно о том, от какого провайдера пришла объединённая карточка) и необязательный подвал (`footer`, подсказки об использовании и возможностях). Уровень возможностей едет на карточке как встроенная ведущая полоса в одном из трёх цветов; это единственное, что карточка толкует.

- Обращайтесь к ней, когда список моделей показан сеткой и каждая запись несёт собственные элементы управления — канонический пример — переключатель обслуживания. Карточка держится в стороне: она владеет рамкой, акцентом и наведением, а не содержимым.
- `disabled` приглушает карточку и снимает акцент, но **намеренно оставляет элементы управления работоспособными**, потому что переключатель обслуживания внутри карточки — именно то, что её снова включает. Это не `pointer-events: none`.
- Модель с собственной полноценной страницей-деталью — это [PageHeader](./page-header.md) плюс любое тело, которым владеет та страница; доля использования одной модели — [GaugeRing](./gauge-ring.md).

## Импорт

```tsx
import { HkModelCard, type ModelCardTier } from "@celestia-island/hikari";
```
У `HkModelCard` **нет аналога в Rust** — поищите в крейте функцию `ModelCard`, и её нет, — поэтому три раздела ниже — только блоки TSX.

## Полоса уровня и четыре дорожки

`tier` — одно из `deep`, `normal`, `basic`, и оно управляет только `--hk-model-card-accent`, встроенной полосой в 2px вдоль ведущего края: primary, success и приглушённая заливка 45%. Опустите его, и полоса не рисуется вовсе — карточка без уровня это законное состояние, а не отсутствующее значение. Критерий приёмки на стороне списка — забота хоста (список `HkUsageFlow`, например, совсем другой формы).

Все дорожки — слоты, и каждая исчезает, когда не рендерит ничего: `actions` справа от заголовка, `caption` под верхним рядом, `footer` внизу. Карточка только с заголовком — это карточка только с заголовком: пустой полосы нет.

```hikari tsx
import { HkModelCard, HkTag, type ModelCardTier } from "@celestia-island/hikari";

const tiers: { tier: ModelCardTier; name: string; caption: string; footer: string }[] = [
  { tier: "deep", name: "opus", caption: "edge-eu · merged", footer: "200k context · vision" },
  { tier: "normal", name: "sonnet", caption: "edge-us", footer: "200k context" },
  { tier: "basic", name: "haiku", caption: "edge-apac", footer: "32k context" },
];

export default () => (
  <div style={{ display: "grid", gap: "8px", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", width: "640px" }}>
    {tiers.map((entry) => (
      <HkModelCard
        key={entry.name}
        tier={entry.tier}
        v-slots={{
          title: () => <strong style={{ fontFamily: "var(--font-mono, monospace)" }}>{entry.name}</strong>,
          actions: () => <HkTag size="sm">{entry.tier}</HkTag>,
          caption: () => <span style={{ fontSize: "12px" }}>{entry.caption}</span>,
          footer: () => <span style={{ fontSize: "12px" }}>{entry.footer}</span>,
        }}
      />
    ))}
  </div>
);
```
## Отключение, наведение и интерактивность

Три флага меняют то, как карточка *выглядит*, и один — то, на что она *претендует*:

- `hoverable` (по умолчанию `true`) — только цвет рамки при наведении. Карточка никогда не трансформируется, поэтому наведение никогда не сдвигает соседа и не перекомпоновывает сетку — это записанное продуктовое решение, а не упущение.
- `disabled` приглушает карточку (`opacity: 0.5`), убирает акцент и снимает и `data-hoverable`, и `data-interactive` — но оставляет указатели в покое.
- `interactive` добавляет кликабельную подачу: `cursor: pointer`, `user-select: none` и контур `:focus-visible`. Он **не** добавляет ни роли, ни tabindex, ни обработки клавиш — карточка остаётся `div`, поэтому интерактивная карточка достижима и управляема, только если хост это подключит.

```hikari tsx
import { HkModelCard } from "@celestia-island/hikari";

const cell = { display: "grid", gap: "8px", width: "220px" } as const;

export default () => (
  <div style={{ display: "flex", gap: "12px" }}>
    <div style={cell}>
      <HkModelCard
        tier="deep"
        v-slots={{ title: () => <strong>serving</strong> }}
      />
      <span style={{ fontSize: "12px" }}>default</span>
    </div>
    <div style={cell}>
      <HkModelCard tier="deep" disabled v-slots={{ title: () => <strong>paused</strong> }} />
      <span style={{ fontSize: "12px" }}>disabled</span>
    </div>
    <div style={cell}>
      <HkModelCard
        tier="normal"
        hoverable={false}
        v-slots={{ title: () => <strong>pinned</strong> }}
      />
      <span style={{ fontSize: "12px" }}>hoverable=false</span>
    </div>
  </div>
);
```
## Событие щелчка и почему `interactive` — только презентация

`HkModelCard` объявляет ровно одно событие, `click`, и оно срабатывает при **каждом** нажатии, задан `interactive` или нет — флаг меняет только курсор, поведение выделения и кольцо фокуса. Событие несёт сырой `MouseEvent`, поэтому хост, циклически меняющий состояние по щелчку, держит семантику (и проводку доступности) на своей стороне.

Это заявлено в самой документации свойства, и это стоит понимать буквально: интерактивная карточка без роли — не кнопка. Безопасные формы: (а) оставить `interactive` выключенным и положить настоящий элемент управления в слот `actions` или (б) дать окружающему хосту настоящую кнопку и пусть карточка будет декорацией. Не используйте `interactive` как замену ни тому, ни другому: `interactive` не делает карточку элементом управления.

```hikari tsx
import { HkModelCard } from "@celestia-island/hikari";
import { ref } from "vue";

const order = ["serving", "draining", "paused"];
const state = ref(0);

export default () => (
  <div style={{ display: "flex", alignItems: "center", gap: "12px", width: "420px" }}>
    <div style={{ flex: "1 1 auto" }}>
      <HkModelCard
        tier="normal"
        interactive
        onClick={() => { state.value = ((state.value ?? 0) + 1) % order.length; }}
        v-slots={{
          title: () => <strong>sonnet</strong>,
          caption: () => <span style={{ fontSize: "12px" }}>{order[state.value]}</span>,
        }}
      />
    </div>
    <button
      type="button"
      onClick={() => { state.value = ((state.value ?? 0) + 1) % order.length; }}
    >
      Cycle state
    </button>
  </div>
);
```
Нажатая карточка и кнопка выше ставят один и тот же `ref`; только кнопка управляема с клавиатуры. Это и есть честная демонстрация флага: `interactive` даёт вам курсор и кольцо, настоящий элемент управления даёт взаимодействие.

<!-- api:start -->
## API

### Vue

**Свойства**

| Имя | Тип | По умолчанию | Обязательный |
| --- | --- | --- | --- |
| `tier` | `String as PropType<ModelCardTier>` | `undefined` | — |
| `disabled` | `Boolean` | `false` | — |
| `hoverable` | `Boolean` | `true` | — |
| `interactive` | `Boolean` | `false` | — |

**События**

| Событие | Полезная нагрузка |
| --- | --- |
| `click` | `MouseEvent` |

<!-- api:end -->
## Доступность

- Карточка рендерит `div` без роли, имени и tabindex в любом режиме, включая `interactive`. О ней не объявляется ничего, кроме текста в её слотах.
- `data-interactive` поставляет контур `:focus-visible`, но ни один путь кода никогда не фокусирует карточку — контур появляется, только если хост сам сделает элемент фокусируемым.
- `disabled` — визуальное состояние (`data-disabled`, прозрачность, отсутствие акцента); оно никуда не ставит `aria-disabled`, поэтому вспомогательные технологии не знают, что модель выключена. Видимая подпись должна сказать это словами («paused») по той же причине.
- Полоса уровня — единственное различие между `deep`, `normal` и `basic`, канал только цвета. Выводите уровень текстом в слот, когда различие несёт нагрузку.
- Обработчик щелчка карточки срабатывает на всей поверхности, поэтому хост, кладущий настоящую `<button>` в слот `actions`, получает две перекрывающиеся цели нажатия; остановите всплытие в кнопке или опустите `interactive`.

## Связанные компоненты

- [GaugeRing](./gauge-ring.md) — показатель на модель, который живёт рядом со списком таких карточек, когда вопрос, на который намекает подвал карточки, — «сколько квоты».
