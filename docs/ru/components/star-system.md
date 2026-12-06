---
title: Звёздная система
icon: orbit
component:
  layer: layer3
  group: canvas-visualization
  order: 662
  parent: board-3d
  vue: HkStarSystem
  rust: StarSystem
---

# StarSystem Звёздная система

`HkStarSystem` — готовая 3D-сцена для бизнеса: хабы стоят в начале координат и на кольце золотого угла как солнца системы, узлы обращаются вокруг них как планеты, а каждое тело несёт чип-подпись со своим именем, статусом и деталью. Он принадлежит композиту board-3d, потому что отрисовывает [Board3D](./board-3d.md) и ничего больше — корень, слот холста, слой подписей и оверлей — всё принадлежит доске.

Ростер и выделение принадлежат хосту; компонент владеет детерминированной **раскладкой**: к какой звезде принадлежит планета, её радиус орбиты, период и вращение. Это разделение и есть суть — раскладка никогда не угадывает топологию, она выводит позиции из стабильных хешей идентификаторов, поэтому один и тот же ростер всегда рисует одну и ту же сцену.

### Когда использовать

- Прибегай к нему, когда страница показывает флот, кластер или любую топологию «звезда-и-спицы», которая читается лучше как система, чем как граф.
- Одна доска с собственными объектами страницы — [Board3D](./board-3d.md); миникарта в углу, которую она пристёгивает, — [Minimap3D](./minimap-3d.md).
- 2D-топология — [Board](./board.md); этот компонент — сцена, а не редактор графа.

## Импорт

```tsx
import { HkStarSystem, type HkStarSystemBodyInput } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // StarSystem, StarSystemBodyInput, StarSystemRole
use hikari_components::prelude::*; // StarSystemProps, rsx!, VNode, Element, EventHandler
```

`bodies` обязателен на обеих сторонах и является единственным входом, нужным раскладке. На стороне Vue каждое тело — `{ id, label, role, status, online, endpointCount?, detail? }`, где `role` — либо `"star"`, либо `"planet"`; на стороне Rust это `StarSystemBodyInput` с `role: StarSystemRole` и теми же полями, с позиционными `endpoint_count: u32` и `detail: String`. Каждое поле, кроме id, — это данные, которые раскладка копирует на чипы, а не что-то, что она интерпретирует — кроме `role`, который решает солнце или планету, и `endpoint_count`, который рисует систему лун.

`minimap_slot` обязателен в зеркале Rust и монтирует [Minimap3D](./minimap-3d.md) хоста; `children` — слой оверлея.

## Грамматика раскладки

Один хаб стоит в начале координат как солнце системы. Несколько хабов занимают кольцо золотого угла — зазор достаточно широк, чтобы никакие два солнца не наложились. Планета назначается звезде стабильным хешем собственного id, и это только раскладка, никогда не топология; радиус её орбиты берётся из её порядка в выводке этой звезды, поэтому радиусы никогда не сталкиваются внутри одной системы. Периоды сделаны в духе Кеплера (`T ∝ r^1.5`), а вращения масштабируются с уровнем, поэтому внешняя планета видимо обращается дольше внутренней.

Хеш перенесён байт в байт из исходника Vue, включая ту деталь, что его последнее умножение — это умножение double в JavaScript, чей округлённый результат решает младшие биты. Это важно: «более чистый» целочисленный хеш назначил бы планеты другим солнцам, чем сцена Vue, и два предпросмотра разошлись бы насчёт одного и того же ростера.

Луны ограничены по количеству на тело — хаб с шестьюдесятью станциями не должен заваливать сцену галькой, — в то время как чип-подпись всё равно сообщает истинное число.

```hikari tsx
import { HkStarSystem, type HkStarSystemBodyInput } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stage: CSSProperties = { width: "480px", height: "280px", position: "relative" };
const bodies: HkStarSystemBodyInput[] = [
  { id: "hub-a", label: "Hub A", role: "star", status: "Online", online: true, endpointCount: 3, detail: "10 nodes" },
  { id: "node-1", label: "Node 1", role: "planet", status: "Online", online: true, endpointCount: 0, detail: "" },
  { id: "node-2", label: "Node 2", role: "planet", status: "Degraded", online: true, endpointCount: 2, detail: "1 alert" },
];

export default () => (
  <div style={stage}>
    <HkStarSystem bodies={bodies} />
  </div>
);
```

```hikari rust
let bodies = vec![
    StarSystemBodyInput { id: "hub-a".to_string(), label: "Hub A".to_string(), role: StarSystemRole::Star, status: "Online".to_string(), online: true, endpoint_count: 3, detail: "10 nodes".to_string() },
    StarSystemBodyInput { id: "node-1".to_string(), label: "Node 1".to_string(), role: StarSystemRole::Planet, status: "Online".to_string(), online: true, endpoint_count: 0, detail: String::new() },
];
rsx! {
    div { style: "width:480px;height:280px",
        StarSystem {
            bodies: bodies,
            width: 480.0,
            height: 280.0,
            minimap_slot: rsx! { span { "" } },
        }
    }
}
```

## Подписи, выделение и камера

Чип каждого тела показывает `label · status · detail`, соединяя средним точкой и пропуская пустые части; основной чип ростера по умолчанию говорит "Core". Чипы — DOM-двойник CSS2D-подписей доски, поэтому они лежат в дереве доступности страницы как текст, и по ним можно щёлкать, чтобы выделить. Выделение испускает `update:selectedId`; явный щелчок по уже выделенному телу всё равно перецентрирует камеру, и только **снятие выделения** идемпотентно. Выделение, чьё тело уходит из ростера, очищается и испускается как `null`.

Камера — камера доски, закреплённая этим компонентом: `fov` 45, окно расстояния 3 … 420, прозрачный фон и начальный глаз в `[22, -19, 34]`. Сцена совершает полёт, когда выделение явное, но **перемонтирование восстанавливает курсор без полёта** — круговой маршрут сцена → список → сцена не должен уводить камеру. Vue ещё и предоставляет `focusBody(id)` и `frameFleet(ms)` для хоста, который хочет управлять этими полётами напрямую.

`[D]` Две стороны несут сцену по-разному. Vue строит `holographicFleetScene` на движке доски — многогранники, короны, луны, кольца орбит, источники света — и сам освобождает каждый ресурс GPU. Зеркало Rust компонует зеркальную поверхность доски и передаёт ей камеру, которую использовал бы флот, плюс проецированные чипы; всё, что нужно хосту, чтобы нарисовать тела, экспортировано (`star_system_build_spec`, `star_system_body_position_at`, `star_system_satellite_orbit`, `star_system_fleet_enclosure`, `star_system_focus_flight_pose`, `star_system_apply_follow`).

```hikari tsx
import { HkStarSystem, type HkStarSystemBodyInput } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const stage: CSSProperties = { width: "480px", height: "280px", position: "relative" };
const selected = ref<string | null>("node-1");
const bodies: HkStarSystemBodyInput[] = [
  { id: "hub-a", label: "Hub A", role: "star", status: "Online", online: true, endpointCount: 3 },
  { id: "node-1", label: "Node 1", role: "planet", status: "Online", online: true },
];

export default () => (
  <div style={stage}>
    <HkStarSystem
      bodies={bodies}
      selectedId={selected.value}
      onUpdate:selectedId={(id: string | null) => { selected.value = id; }}
    />
  </div>
);
```

```hikari rust
let bodies = vec![
    StarSystemBodyInput { id: "hub-a".to_string(), label: "Hub A".to_string(), role: StarSystemRole::Star, status: "Online".to_string(), online: true, endpoint_count: 3, detail: String::new() },
    StarSystemBodyInput { id: "node-1".to_string(), label: "Node 1".to_string(), role: StarSystemRole::Planet, status: "Online".to_string(), online: true, endpoint_count: 0, detail: String::new() },
];
rsx! {
    div { style: "width:480px;height:280px",
        StarSystem {
            bodies: bodies,
            selected_id: Some("node-1".to_string()),
            width: 480.0,
            height: 280.0,
            minimap_slot: rsx! { span { "" } },
        }
    }
}
```

## Часы, форматтер чипа и что принадлежит хосту

Сцена Vue идёт на анимационном цикле доски и позирует каждое тело в `elapsed`; кадры приходят от рендерера, поэтому единственная работа хоста — ростер. `makeLabel` и `makeCoreLabel` позволяют хосту чеканить собственные элементы чипов — локализованные, обогащённые, со своим поведением щелчка, — а по умолчанию строится `div.hk-star-system-chip` с соединённым текстом.

`[D]` Зеркало Rust заменяет все три: `t` — **управляемое свойство** (секунды с начала сцены), поэтому проекция, якоря и обрамление — чистые функции от `(bodies, t)`; а `label_formatter` — обратный вызов тело → строка, потому что рендерер WASI не может чеканить узлы DOM. Оформление чипа (`.hk-star-system-chip[.is-core]`) — из таблицы стилей на обеих сторонах и идентично.

`[D]` Наблюдатель исчезнувшего выделения становится на стороне Rust чистым предикатом (`star_system_selected_still_exists`), поэтому собственный редьюсер хоста применяет его без наблюдателя. `[D]` Список `bodies` в Rust раскладывается заново при каждом рендере — детерминированная раскладка делает это дешёвым, — тогда как Vue перестраивает сцену только когда меняется ссылка на ростер.

```hikari tsx
import { HkStarSystem, type HkStarSystemBodyInput } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stage: CSSProperties = { width: "480px", height: "280px", position: "relative" };
const bodies: HkStarSystemBodyInput[] = [
  { id: "hub-a", label: "Hub A", role: "star", status: "Online", online: true, endpointCount: 2 },
];

export default () => (
  <div style={stage}>
    <HkStarSystem bodies={bodies} selectedId={null} onUpdate:selectedId={() => {}} />
  </div>
);
```

```hikari rust
let bodies = vec![
    StarSystemBodyInput { id: "hub-a".to_string(), label: "Hub A".to_string(), role: StarSystemRole::Star, status: "Online".to_string(), online: true, endpoint_count: 2, detail: String::new() },
];
rsx! {
    div { style: "width:480px;height:280px",
        StarSystem {
            bodies: bodies,
            t: 12.0,
            core_label: "Registry core".to_string(),
            width: 480.0,
            height: 280.0,
            minimap_slot: rsx! { span { "" } },
        }
    }
}
```

<!-- api:start -->
## API

### Vue

**Свойства**

| Имя | Тип | По умолчанию | Обязательный |
| --- | --- | --- | --- |
| `bodies` | `Array as PropType<readonly StarSystemBodyInput[]>` | — | ✓ |
| `selectedId` | <code>String as PropType&lt;string &#124; null&gt;</code> | `null` | — |
| `makeLabel` | `Function as PropType<(body: FleetBodySpec) => HTMLElement>` | `undefined` | — |
| `makeCoreLabel` | `Function as PropType<() => HTMLElement>` | `undefined` | — |

**События**

| Событие | Полезная нагрузка |
| --- | --- |
| `update:selectedId` | <code>string &#124; null</code> |

### Rust

**Свойства** — `StarSystem`

| Свойство | Тип | По умолчанию | Описание |
| --- | --- | --- | --- |
| `bodies` | `Vec<StarSystemBodyInput>` | `[]` | The host's roster — every field is caller-owned data. |
| `selected_id` | `Option<String>` | `None` | Controlled selection. |
| `t` | `f64` | `0.0` | Seconds since scene start (Vue: the board's `elapsed`). |
| `core_label` | `String` | `STAR_SYSTEM_CORE_LABEL.to_string()` | The registry core chip's text (Vue's `defaultCoreLabel` writes "Core"). |
| `label_formatter` | `Option<Callback<StarSystemBody, String>>` | `None` | The mirror of `makeLabel`: a body → the chip's TEXT (Vue returns an element). |
| `camera_position` | `[f64; 3]` | `STAR_SYSTEM_INITIAL_POSITION` | The controlled camera eye (Vue passes `initialPosition={[22, -19, 34]}`). |
| `camera_target` | `[f64; 3]` | `STAR_SYSTEM_INITIAL_TARGET` | The controlled orbit pivot. |
| `width` | `f64` | `0.0` | Canvas WIDTH in CSS px (Vue measures the board; the mirror cannot). |
| `height` | `f64` | `0.0` | Canvas HEIGHT in CSS px (see `width`). |
| `canvas_id` | `Option<String>` | `None` | The canvas element's DOM id (the host canvas slot). |
| `ready` | `bool` | `false` | The host has attached its renderer (gates the board's minimap dock). |
| `minimap` | `bool` | `true` | Dock the host's minimap (Vue mounts `HkMinimap3D`; only docked when a slot is actually supplied). |
| `instance_key` | `String` | `""` | The gesture registry key passed through to the board. |
| `children` | `Element` | `(empty)` | Page chrome laid over the sky (Vue: `slots.default`). |
| `minimap_slot` | `Element` | `(empty)` | The host's minimap. |
| `fallback` | `Option<Element>` | `None` | The board's no-WebGL fallback (Vue: `slots.fallback`). |
| `on_select` | `Option<EventHandler<Option<String>>>` | `None` | A body (or the core) asked to be selected; `None` clears the selection (Vue: `update:selectedId`). |

<!-- api:end -->

## Доступность

- Сцена наследует доступность доски: **ни роли, ни имени, ни tabindex** на корне, и всё взаимодействие с камерой только указателем. Чипы — единственное содержимое, до которого доходит скринридер.
- Чипы — настоящий текст DOM (`label · status · detail`), поэтому читатель слышит идентичность и состояние каждого тела, хотя сами тела — 3D-меши. `makeLabel` в Vue позволяет хосту положить туда более сильную форму (заголовок, кнопку); `label_formatter` в Rust возвращает только текст, поэтому его чипы не могут нести собственную роль.
- По чипам можно щёлкать, чтобы выделить, что делает их средствами указателя без пути с клавиатуры; хост, которому нужно выделение с клавиатуры, должен отрисовать собственный ростер в слоте оверлея и управлять `selectedId` из него.
- Нет live-региона, объявляющего о смене выделения или об уходе тела в офлайн — `online` только меняет рисунок. Хост, который сообщает о переходах статуса, должен делать это в собственном оформлении, внутри оверлея.
- Миникарта, которую пристёгивает доска, несёт собственные имена на каждой кнопке; см. [Minimap3D](./minimap-3d.md).
- При `failed` доска переключается на свой запасной слот, который поставляет хост; сделай этот слот настоящим сообщением, а не пустым элементом, поскольку о переключении ничего не объявляется.

## Связанные компоненты

- [Board3D](./board-3d.md) — 3D-поверхность, на которой отрисовывается эта сцена, и страница, документирующая камеру, слой подписей и контракт выбора.
