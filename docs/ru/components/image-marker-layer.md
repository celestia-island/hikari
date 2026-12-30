---
title: ImageMarkerLayer
icon: message-square-dot
component:
  layer: layer3
  group: media-viewer
  order: 632
  vue: HkImageMarkerLayer
---

# ImageMarkerLayer

`HkImageMarkerLayer` — «данмаку»-половина аннотирования изображения: каждая форма с `note` получает маркер в своей точке значка — той самой, которую нумерует экспортёр — свёрнутый в точку, пока пользователь не наведёт или не коснётся. Открытый маркер показывает заметку в [Popover](./popover.md): на компьютере он заякорен рядом с точкой, на телефоне поднимается нижней панелью, а тело заметки лежит в контейнере прокрутки с ограниченной высотой. Слот `editor` — место, где хост монтирует свой ввод; слой владеет только состоянием «открыто» и обменом `update`.

- Маркеры — это `<circle>` в пикселях изображения внутри слота `overlay` просмотрщика; размер точки остаётся постоянным на экране благодаря `zoom`. Форма без заметки маркера не получает — заметка и есть маркер.
- Клик, Enter или пробел переключает маркер; `openOnHover` (по умолчанию на компьютере) открывает его при наведении после короткой задержки; Escape, фон или клик снаружи закрывают. Открытая точка растёт до 18 экранных пикселей (или сохраняет `dotSize`, если хост задал больше) и меняет цвет.
- Заголовок поповера — печатный номер формы (порядок в массиве), поэтому заметка читается под тем же номером, что и в экспортированном растре.
- Поповер несёт внутренний отступ содержимого — `popoverPadding`, общий шаг контейнерного отступа, по умолчанию `sm` (8px), — а не 4px-отступ меню стеклянного оформления: слот `editor` обычно представляет собой обведённую рамкой коробку ввода, и при 4px его углы сталкивались с углами панели, тогда как 12px читался как свободный зазор вокруг (отчёт пользователя 2026-12-30). Хост перенастраивает шаг для каждого экземпляра.
- Тело заметки прокручивается внутри `HkScrollContainer` (компьютер: не выше `min(40vh, 14rem)`; форму-панель ограничивает собственный max-height поповера). Заметки длиннее `maxNoteLength` обрезаются с многоточием.
- Слот `editor` получает `{ shape, note, commit, close }`: вызовите `commit(text)`, чтобы испустить `update(id, text)`; пустая заметка просит хоста её очистить — маркер закрывается, когда хост записывает пустую заметку обратно. Массив форм принадлежит хосту, он и применяет обновление.
- Маркер, чья форма исчезла или потеряла заметку, закрывается сам — в том числе внутри задержки наведения; изменение размера изображения (`width` / `height`) закрывает слой. Изменение зума заново заякоривает открытый поповер на новой позиции его точки (хост не видит пары закрыть/открыть).
- Доступное имя поповера (и заголовок панели на телефоне) — печатный номер или то, что вернёт `markerTitle(index, note)`; слой не несёт собственного текста. Доступное имя точки — первая строка заметки, обрезанная до `ariaExcerptLength`.
- При монтировании рядом с родственным редактором в том же оверлее просмотрщика слой маркеров уступает указатель, пока у редактора есть выделение (`.hk-image-viewer-overlay:has(.hk-image-annotator.is-selecting) .hk-image-marker { pointer-events: none }`), поэтому угол с точкой и ручкой остаётся перетаскиваемым; маркер снова кликабелен сразу после снятия выделения. Селектору `:has()` нужен вечнозелёный движок (Chrome/Edge 105+, Firefox 121+, Safari 15.4+) — тот же минимум, что и у других листов hikari с `:has()`.
- Экземпляр открывает `open(id)` (заякоривается на точке этой формы; отклоняются форма без заметки и форма, чья точка ещё не отрисована — вызывайте после рендера), `close()` и `openId`, чтобы хост управлял слоем со своей панели инструментов.
- `[D]` Только Vue: у этого компонента нет Rust-зеркала.

## Import

```tsx
import { HkImageMarkerLayer } from "@celestia-island/hikari";
```

## Композиция с просмотрщиком

Слот overlay передаёт слою его систему координат изображения; хост хранит список форм и записывает заметки обратно.

```hikari tsx
import { ref } from "vue";
import {
  HkImageMarkerLayer,
  HkImageViewer,
  type HkImageAnnotationShape,
  type HkImageViewerOverlaySlotProps,
} from "@celestia-island/hikari";

const src = "https://example.com/screenshot.png";
const shapes = ref<HkImageAnnotationShape[]>([
  { id: "s1", kind: "rect", x: 120, y: 80, width: 300, height: 200, color: "#e11d48", strokeWidth: 3, note: "This total does not add up" },
]);

export default {
  setup() {
    return () => (
      <HkImageViewer src={src} alt="Screenshot">
        {{ overlay: ({ width, height, zoom }: HkImageViewerOverlaySlotProps) => (
          <HkImageMarkerLayer
            width={width}
            height={height}
            zoom={zoom}
            shapes={shapes.value}
            onUpdate={(id: string, note: string) => {
              shapes.value = shapes.value.map((shape) => (shape.id === id ? { ...shape, note } : shape));
            }}
          />
        ) }}
      </HkImageViewer>
    );
  },
};
```

## Редактирование заметки во вводе хоста

Слот editor ничем не обусловлен: здесь текстовая область и две кнопки, в chest — композер разговора (с голосом).

```hikari tsx
import { ref } from "vue";
import { HkButton, HkImageMarkerLayer, HkTextarea } from "@celestia-island/hikari";
import type { HkImageAnnotationShape } from "@celestia-island/hikari";

const shapes = ref<HkImageAnnotationShape[]>([]);
const draft = ref("");

export default {
  setup() {
    return () => (
      <div style={{ position: "relative", width: "800px", height: "600px" }}>
        <HkImageMarkerLayer
          width={800}
          height={600}
          shapes={shapes.value}
          onUpdate={(id: string, note: string) => {
            shapes.value = shapes.value.map((shape) => (shape.id === id ? { ...shape, note } : shape));
          }}
        >
          {{
            editor: ({ note, commit, close }: { note: string; commit: (next: string) => void; close: () => void }) => (
              <div>
                <HkTextarea modelValue={note} onUpdate:modelValue={(v: string) => (draft.value = v)} rows={3} />
                <HkButton size="sm" variant="primary" onClick={() => commit(draft.value)}>Save</HkButton>
                <HkButton size="sm" variant="ghost" onClick={close}>Cancel</HkButton>
              </div>
            ),
          }}
        </HkImageMarkerLayer>
      </div>
    );
  },
};
```

<!-- api:start -->
## API

### Vue

**Свойства**

| Имя | Тип | По умолчанию | Обязательный |
| --- | --- | --- | --- |
| `shapes` | `Array as PropType<HkImageAnnotationShape[]>` | `() => []` | — |
| `width` | `Number` | — | ✓ |
| `height` | `Number` | — | ✓ |
| `zoom` | `Number` | `1` | — |
| `dotSize` | `Number` | `14` | — |
| `maxNoteLength` | `Number` | `2000` | — |
| `label` | `String` | `undefined` | — |
| `openOnHover` | `Boolean` | `true` | — |
| `markerTitle` | `Function as PropType<(index: number, note: string) => string>` | `undefined` | — |
| `ariaExcerptLength` | `Number` | `80` | — |
| `popoverPadding` | `String as PropType<HkPad>` | `"sm"` | — |

**События**

| Событие | Полезная нагрузка |
| --- | --- |
| `update` | `string, string` |
| `open` | <code>string &#124; null</code> |

<!-- api:end -->
