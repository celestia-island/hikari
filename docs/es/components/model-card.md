---
title: Tarjeta de modelo
icon: bot
component:
  layer: layer3
  group: onboarding-system
  order: 330
  vue: HkModelCard
---

# ModelCard Tarjeta de modelo

`HkModelCard` es la tarjeta densa de modelo para una cuadrícula de modelos agrupada por niveles. Es un envoltorio de presentación con cuatro carriles: un carril inicial de identidad (slot `title`), un carril de acciones opcional (`actions`), una leyenda opcional (`caption`, normalmente de qué proveedor vino una tarjeta fusionada) y un pie opcional (`footer`, pistas de uso y capacidad). El nivel de capacidad viaja en la tarjeta como una franja inicial hundida en uno de tres colores; es lo único que la tarjeta interpreta.

- Recurra a ella cuando un conjunto de modelos se muestra como cuadrícula y cada entrada lleva sus propios controles, siendo el conmutador de servicio el ejemplo canónico. La tarjeta se mantiene aparte: posee el marco, el acento y el hover, no el contenido.
- `disabled` atenúa la tarjeta y descarta el acento pero **deliberadamente mantiene los controles operables**, porque el conmutador de servicio de dentro de la tarjeta es exactamente lo que la vuelve a habilitar. No es `pointer-events: none`.
- Un modelo con su propia página de detalle completa es una [PageHeader](./page-header.md) más el cuerpo que posea esa página; la parte de uso de un solo modelo es [GaugeRing](./gauge-ring.md).

## Importación

```tsx
import { HkModelCard, type ModelCardTier } from "@celestia-island/hikari";
```

`HkModelCard` **no tiene contrapartida en Rust**: busque en el crate una función `ModelCard` y no hay ninguna; así que las tres secciones de abajo son solo fences TSX.

## La franja de nivel y los cuatro carriles

`tier` es uno de `deep`, `normal`, `basic` y solo gobierna `--hk-model-card-accent`, la franja hundida de 2px en el borde inicial: primario, éxito y un lavado atenuado del 45%. Omítalo y no se pinta ninguna franja: una tarjeta sin nivel es un estado legítimo, no un valor que falte. El criterio de aceptación del lado del conjunto es del host (el conjunto de `HkUsageFlow`, por ejemplo, tiene una forma del todo distinta).

Los carriles son todos slots, y cada uno desaparece cuando no renderiza nada: `actions` a la derecha del título, `caption` bajo la fila superior, `footer` abajo. Una tarjeta con solo un título es una tarjeta con solo un título: no hay banda vacía.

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

## Deshabilitada, con hover e interactiva

Tres marcas cambian el *aspecto* de la tarjeta y una cambia lo que *afirma*:

- `hoverable` (predeterminado `true`) es solo color de borde al pasar por encima. La tarjeta nunca se transforma, así que un hover nunca desplaza a una vecina ni refluye la cuadrícula: es una decisión de producto registrada, no un descuido.
- `disabled` atenúa la tarjeta (`opacity: 0.5`), le quita el acento y limpia tanto `data-hoverable` como `data-interactive`, pero deja los punteros en paz.
- `interactive` añade la presentación clicable: `cursor: pointer`, `user-select: none` y un contorno `:focus-visible`. **No** añade rol, ni tabindex, ni manejo de teclas: la tarjeta sigue siendo un `div`, así que una tarjeta interactiva solo es alcanzable y operable si el host la cablea.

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

## El evento de clic, y por qué `interactive` es solo presentación

`HkModelCard` declara exactamente un emit, `click`, y se dispara en **cada** pulsación tanto si `interactive` está definido como si no: la marca solo cambia el cursor, el comportamiento de selección y el anillo de foco. El evento transporta el `MouseEvent` en crudo, así que un host que alterna estado con el clic mantiene la semántica (y el cableado de accesibilidad) de su lado.

Esto se dice en la documentación propia de la prop y merece tomarse al pie de la letra: una tarjeta `interactive` sin rol no es un botón. Las formas seguras son (a) poner un control real en el slot `actions` y dejar `interactive` desactivado, o (b) dar al host circundante un botón real y dejar que la tarjeta sea decoración. No use `interactive` como sustituto de ninguna de las dos.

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

La tarjeta pulsada y el botón de arriba fijan el mismo `ref`; solo el botón es operable con teclado. Esa es la demostración honesta de la marca: `interactive` te da el cursor y el anillo, el control real te da la interacción.

<!-- api:start -->
## API

### Vue

**Propiedades**

| Nombre | Tipo | Predeterminado | Obligatorio |
| --- | --- | --- | --- |
| `tier` | `String as PropType<ModelCardTier>` | `undefined` | — |
| `disabled` | `Boolean` | `false` | — |
| `hoverable` | `Boolean` | `true` | — |
| `interactive` | `Boolean` | `false` | — |

**Eventos**

| Evento | Argumento |
| --- | --- |
| `click` | `MouseEvent` |

<!-- api:end -->

## Accesibilidad

- La tarjeta renderiza un `div` sin rol, sin nombre y sin tabindex en todos los modos, incluido `interactive`. Nada de ella se anuncia más allá del texto de sus slots.
- `data-interactive` trae un contorno `:focus-visible`, pero ninguna ruta de código enfoca jamás la tarjeta: el contorno solo aparece si el host hace enfocable el elemento él mismo.
- `disabled` es un estado visual (`data-disabled`, opacidad, sin acento); no pone `aria-disabled` en nada, así que la tecnología de asistencia no sabe que el modelo está apagado. La leyenda visible debería decirlo con palabras («paused») por la misma razón.
- La franja de nivel es la única diferencia entre `deep`, `normal` y `basic`: un canal solo de color. Exponga el nivel como texto en un slot cuando la distinción sea determinante.
- El manejador de clic de la tarjeta se dispara en toda la superficie, así que un host que ponga un `<button>` real en el slot `actions` obtiene dos objetivos de impacto superpuestos; detenga la propagación en el botón u omita `interactive`.

## Componentes relacionados

- [GaugeRing](./gauge-ring.md) — la cifra por modelo que pertenece junto a un conjunto de estas tarjetas, cuando «cuánto de la cuota» es la pregunta que insinúa el pie de la tarjeta.
