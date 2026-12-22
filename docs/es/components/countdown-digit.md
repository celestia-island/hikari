---
title: Dígito de cuenta atrás
icon: timer
component:
  layer: layer1
  group: data-display
  order: 120
  vue: HkCountdownDigit
  rust: CountdownDigit
---

# CountdownDigit Dígito de cuenta atrás

`HkCountdownDigit` es una única celda de cuenta atrás rodante —`5s`, `4s`, `3s`— que voltea el dígito saliente hacia arriba y fuera mientras el entrante se desliza desde abajo. Cada cambio recrea el par de volteo, lo que reinicia ambos keyframes desde cero, así que la rodada se lee como un tic y no como un re-renderizado. Es autónomo: los dos keyframes van en el propio elemento `<style>` en línea del componente, así que el dígito funciona en cualquier sitio sin importar una hoja de estilos.

- Es una *celda*, no un reloj: una cuenta atrás `HH:MM:SS` completa es una fila de estas celdas, una por cifra, cada una gobernada por su propio valor. Pase `unit={null}` a todas las celdas salvo la última para que la fila se lea como una sola duración en lugar de repetir la unidad.
- La unidad `s` final se pinta al 0.75em y con un 60% de opacidad, así que la celda se lee como una duración sin competir con el dígito.
- Cuando el tiempo restante deba leerse con exactitud en lugar de sentirse, ponga junto a ella una lectura de texto plano: la rodada es decoración sobre un número que el host ya conoce.

## Importación

```tsx
import { HkCountdownDigit } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // CountdownDigit
use hikari_components::prelude::*; // rsx!, VNode
```

## Pasos estáticos

La celda renderiza `String(value)`: un entero, un decimal simple, `0`. El ejemplo de Vue de abajo está en vivo: cuenta atrás desde 5 una vez por segundo y rueda en cada cambio. El fence de Rust renderiza los mismos valores como una fila fija, porque la instantánea captura un único fotograma y no puede llevar el volteo de 0,3 s; cada celda muestra su dígito en reposo.

```hikari tsx
import { onUnmounted, ref } from "vue";
import { HkCountdownDigit } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const remaining = ref(5);
const timer = setInterval(() => {
  remaining.value = remaining.value > 0 ? remaining.value - 1 : 0;
}, 1000);
onUnmounted(() => clearInterval(timer));

const row: CSSProperties = { display: "flex", alignItems: "center", gap: "12px", fontSize: "28px" };

export default () => (
  <div style={row}>
    <HkCountdownDigit value={remaining.value} />
    <span>until the next retry</span>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;align-items:center;gap:12px;font-size:28px",
        CountdownDigit { value: 5.0, instance_key: "step-5".to_string() }
        CountdownDigit { value: 4.0, instance_key: "step-4".to_string() }
        CountdownDigit { value: 3.0, instance_key: "step-3".to_string() }
        CountdownDigit { value: 0.0, instance_key: "step-0".to_string() }
    }
}
```

## Un fotograma de una rodada

Un fotograma es una pareja: la rebanada saliente (`hk-flip-out`, animada hacia arriba y fuera) y la entrante (`hk-flip-in`, en absoluto dentro de la ventana de `1ch` y animada desde abajo). El primer renderizado empareja el valor consigo mismo, así que nada se mueve; un cambio se lleva la etiqueta anterior y sube la generación de la ranura; un valor repetido no hace nada. El espejo de Rust indexa la ranura por esa generación, que es el incremento de `:key` de Vue expresado mediante el diff de hijos con clave.

En Rust la memoria de volteo vive en un registro por hilo indexado por `instance_key`, porque el espejo no tiene estado de componente por instancia: dos dígitos en una pantalla necesitan dos claves distintas. El ejemplo de Vue de abajo está en vivo (una pulsación reinicia la rodada cambiando el valor); el fence de Rust renderiza el valor con una clave distinta y, como el control lo renderiza una vez, muestra el fotograma en reposo.

```hikari tsx
import { ref } from "vue";
import { HkCountdownDigit, HkButton } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const step = ref(3);
const row: CSSProperties = { display: "flex", alignItems: "center", gap: "12px", fontSize: "28px" };

export default () => (
  <div style={row}>
    <HkCountdownDigit value={step.value} />
    <HkButton onClick={() => { step.value = step.value > 0 ? step.value - 1 : 3; }}>Next</HkButton>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;align-items:center;gap:12px;font-size:28px",
        CountdownDigit { value: 3.0, instance_key: "retry-cell".to_string() }
        span { style: "font-size:0.5em", "Every change restarts the roll." }
    }
}
```

<!-- api:start -->
## API

### Vue

**Propiedades**

| Nombre | Tipo | Predeterminado | Obligatorio |
| --- | --- | --- | --- |
| `value` | `Number` | `0` | — |
| `unit` | <code>String as PropType&lt;string &#124; null&gt;</code> | `"s"` | — |

### Rust

**Propiedades** — `CountdownDigit`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `value` | `f64` | `0.0` | The countdown value (Vue: `value`, Number, default 0). |
| `instance_key` | `String` | `""` | Mirror-only: instance identity for the flip registry (see the header state note). |

<!-- api:end -->

## Accesibilidad

- La celda es un `span` de texto: el dígito y la unidad `s` se leen ambos, en ese orden. Nada se oculta a la tecnología de asistencia y nada se anuncia con cortesía: la celda no declara región viva.
- Una cuenta atrás que marca cada segundo inundará un lector de pantalla si la envuelve en una región viva. Anuncie el *plazo* (una frase fuera de la celda) o un hito grueso en su lugar, y deje la celda rodante como respuesta visual silenciosa.
- El volteo es solo animación; un lector que detiene las animaciones (`prefers-reduced-motion`) sigue viendo el dígito en reposo, que es el mismo valor en el que acaba el movimiento.
- El espejo conserva su memoria de volteo durante toda la vida del hilo sin gancho de desmontaje, así que una instancia remontada reutiliza su ranura en lugar de empezar desde una nueva. Eso es invisible para un lector, pero es la razón por la que dos celdas en una pantalla no deben compartir `instance_key`.

## Componentes relacionados

- [HkDateTag](./date-tag.md) — un instante fijo, formateado para el idioma activo, en lugar de una duración que se mueve.
- [HkStatusPill](./status-pill.md) — la lectura compacta junto a una cuenta atrás cuando un estado de servicio importa más que los segundos.
- [HkSpinner](./spinner.md) — el indicador de espera indefinida, para cuando no hay ningún número que descontar.
