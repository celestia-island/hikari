---
title: Dato de eliminación
icon: highlighter
component:
  layer: layer3
  group: status-feedback
  order: 611
  vue: HkDeleteFact
  parent: delete-gate-window
---

# DeleteFact Dato de eliminación

- Use un chip por cada dato que el lector necesitaría para reconocer su objetivo: nombre (y alias si existe), propietario, tamaño o contadores, y los nombres de los recursos asociados.
- El chip es deliberadamente diminuto y no tiene estado: es un par de `<span>` con una parte de etiqueta y una parte de valor, nada que enfocar, nada que descartar.
- La puerta que lo aloja es [DeleteGateWindow](./delete-gate-window.md); el control que confirma realmente la eliminación es [SerpentineUnlock](./serpentine-unlock.md).

## Importación

```tsx
import { HkDeleteFact } from "@celestia-island/hikari";
```

`HkDeleteFact` es solo de Vue: `packages/components/src` no tiene ningún `delete_fact.rs` ni ningún `pub fn DeleteFact`, así que el lado de Rust de esta página no tiene contrapartida en esta oleada. Ambas props son cadenas obligatorias: `label` es el nombre del dato («Name», «Owner», «Repositories») y `value` es lo que ese dato es («ml-lab», «demiurge», «7»).

## Etiqueta y valor

El componente renderiza exactamente dos spans dentro de su propio envoltorio: `.hk-delete-fact-label` para el nombre del dato y `.hk-delete-fact-value` para el valor. No hay separador, ni icono, ni slot: la separación visual entre los dos es asunto de la hoja, así que el chip sigue siendo una frase de dos palabras en mitad del mensaje en lugar de una tarjeta propia.

```hikari tsx
import { HkDeleteFact } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", flexWrap: "wrap", gap: "8px" };

export default () => (
  <div style={row}>
    <HkDeleteFact label="Name" value="ml-lab" />
    <HkDeleteFact label="Alias" value="机器学习实验室" />
    <HkDeleteFact label="Owner" value="demiurge" />
    <HkDeleteFact label="Repositories" value="7" />
  </div>
);
```

Ambos valores de arriba son cadenas simples, que es toda la superficie de props: un chip no puede renderizar marcado, ni una etiqueta anidada, ni un enlace. Un dato cuyo valor es en sí una lista («ci-cache, datasets, checkpoints») se escribe como una sola cadena, y la redacción propia del mensaje hace el resto.

## Dentro del mensaje de la puerta

El hogar real del chip es el slot predeterminado de la ventana de eliminación. Esa ventana renderiza ella misma el envoltorio del mensaje, así que los chips entran directamente —sin nombre de clase, sin preocupación de disposición— y cada uno pasa a formar parte de la frase que el usuario lee antes de tocar el mango.

```hikari tsx
import { HkDeleteGateWindow, HkDeleteFact } from "@celestia-island/hikari";

export default () => (
  <HkDeleteGateWindow
    open
    title="Delete workspace"
    label="this workspace"
    grabHint="Hold the handle and follow the lane"
    trackingHint="Keep going"
    seed={5}
  >
    <HkDeleteFact label="Name" value="ml-lab" />
    <HkDeleteFact label="Owner" value="demiurge" />
    <HkDeleteFact label="Attached" value="ci-cache, datasets, checkpoints" />
  </HkDeleteGateWindow>
);
```

## Un chip por dato

La regla que justifica que la etiqueta sea un componente: una puerta de eliminación no debe dejar nada en el anonimato. Un alias por el que el usuario conoce el objetivo, el propietario que lo notará, los contadores que puede comprobar de un vistazo y los nombres de las cosas que van con él: cada dato recibe su propio chip, porque un chip es algo en lo que el ojo puede posarse, y un párrafo de prosa es algo que el ojo se salta de camino al botón.

```hikari tsx
import { HkDeleteGateWindow, HkDeleteFact } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const wrap: CSSProperties = { display: "grid", gap: "12px", fontSize: "14px" };

export default () => (
  <div style={wrap}>
    <p style={{ margin: 0 }}>You are about to delete</p>
    <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
      <HkDeleteFact label="Name" value="ml-lab" />
      <HkDeleteFact label="Owner" value="demiurge" />
    </div>
    <p style={{ margin: 0 }}>
      <HkDeleteFact label="Repositories" value="7" /> and{" "}
      <HkDeleteFact label="Snapshots" value="12" /> will be removed with it.
    </p>
  </div>
);
```

El segundo párrafo muestra la etiqueta haciendo el trabajo para el que se construyó: los chips se sitúan *dentro* de una frase, así que el orden de lectura es el de la frase, no el de una tabla. **Solo de Vue.** No hay réplica en Rust de este componente, así que todo ejemplo de esta página es solo TSX; una puerta de eliminación de Rust renderiza los mismos datos como spans simples junto a su propio control de confirmación.

<!-- api:start -->
## API

### Vue

**Propiedades**

| Nombre | Tipo | Predeterminado | Obligatorio |
| --- | --- | --- | --- |
| `label` | `String` | — | ✓ |
| `value` | `String` | — | ✓ |

<!-- api:end -->

## Accesibilidad

- Un chip son dos `<span>`s simples dentro de un `<span>` envoltorio: no hay rol, ni `aria-label`, ni parte enfocable, así que se lee como el texto que es —«Name ml-lab»— dentro de la frase circundante.
- Como la etiqueta y el valor están visualmente separados pero no se anuncian como pareja, la etiqueta debería ser un sustantivo corto («Name», «Owner») y no una frase completa; un lector oye las dos palabras seguidas y el envoltorio no le dice nada.
- Nada dentro del chip es interactivo, así que nunca llega a ser una parada de tabulación, y no puede robarle una pulsación al mango de la puerta que está debajo.
- El chip no lleva ninguna señal solo de color: el énfasis es tipográfico, y la distinción etiqueta/valor sobrevive al modo de colores forzados porque ambas siguen siendo texto.
- Un chip no es un título ni un referente: una puerta con varios datos sigue teniendo una sola estructura accesible, el título de la ventana y el slot del mensaje.

## Componentes relacionados

- [DeleteGateWindow](./delete-gate-window.md) — la ventana de confirmación para la que existe este chip; su slot de mensaje es el único hogar previsto del chip.
