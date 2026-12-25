---
title: Inserción complementaria
icon: list-indent-increase
component:
  layer: layer1
  group: buttons
  order: 60
  vue: HkSupplementInset
---

# SupplementInset Inserción complementaria

`HkSupplementInset` es el slot complementario de una superficie de botón: un segundo control —un botón de menú «…», un glifo de ajustes— que no ocupa espacio mientras la superficie está en reposo y se desliza abierto junto al control principal cuando el usuario pasa por encima o lo enfoca, o cuando el host lo revela.

- No es un botón por sí mismo. Dispone dos controles hermanos que aporta el host; para un botón de icono autónomo use [HkIconButton](./icon-button.md).
- Para ocultar todo un grupo de acciones hasta que se pasa sobre una fila, use [HkHoverRevealAction](./hover-reveal-action.md), que superpone su extensión en lugar de empujar el contenido a un lado.

## Importación

```tsx
import { HkSupplementInset } from "@celestia-island/hikari";
```

Este componente solo se incluye en la biblioteca de Vue; no tiene espejo en Rust.

## Estructura

El componente tiene dos slots. `default` es el control principal; `supplement` es el extra. Acaban como controles hermanos dentro de una sola superficie: el complemento nunca debe anidarse dentro del botón principal, ya que un botón no puede contener otro botón. El ancho al que se abre el complemento se mide desde su contenido, así que el host nunca declara un píxel.

## Revelación por hover y foco

`revealOnHover` está activo por defecto: mover el puntero sobre la inserción, o enfocar dentro de ella, abre la columna del complemento: el contenido principal se desplaza a la izquierda y el complemento aparece con un fundido. La transición va sobre el contexto de animación, así que los usuarios de movimiento reducido reciben estados instantáneos.

```hikari tsx
import { HkButton, HkIconButton, HkSupplementInset } from "@celestia-island/hikari";

export default () => (
  <HkSupplementInset
    v-slots={{
      default: () => <HkButton variant="secondary">Filter</HkButton>,
      supplement: () => <HkIconButton icon="Settings" aria-label="Filter settings" />,
    }}
  />
);
```

## Clic para alternar

`revealed` es la fuente controlada: el host lo alterna —al pulsar la opción ya activa, que es también la vía táctil donde no existe el hover—. `closed` es el estado de pulsación-desactivada del host: mantiene el complemento cerrado incluso bajo un hover persistente, así que desactivar en una pantalla táctil es observable en lugar de quedar deshecho por el hover pegajoso que deja un toque.

```hikari tsx
import { ref } from "vue";
import { HkButton, HkIconButton, HkSupplementInset } from "@celestia-island/hikari";

export default () => {
  const open = ref(false);
  return (
    <HkSupplementInset
      revealed={open.value}
      closed={!open.value}
      v-slots={{
        default: () => (
          <HkButton
            onClick={() => {
              open.value = !open.value;
            }}
          >
            {open.value ? "Hide details" : "Details"}
          </HkButton>
        ),
        supplement: () => <HkIconButton icon="Pencil" aria-label="Edit details" />,
      }}
    />
  );
};
```

<!-- api:start -->
## API

### Vue

**Propiedades**

| Nombre | Tipo | Predeterminado | Obligatorio |
| --- | --- | --- | --- |
| `revealed` | `Boolean` | `false` | — |
| `closed` | `Boolean` | `false` | — |
| `revealOnHover` | `Boolean` | `true` | — |
| `reserve` | `Boolean` | `false` | — |

<!-- api:end -->

## Accesibilidad

- En reposo el complemento está en `visibility: hidden`: queda fuera del árbol de accesibilidad y no se puede tabular hasta él. Revelarlo cambia la visibilidad al instante: solo se animan el ancho y la opacidad.
- Los usuarios de teclado llegan al complemento mediante `focus-within`: tabular desde el control principal revela la columna antes de que el foco se mueva hacia dentro.
- Dé a un complemento solo de icono su propio `aria-label`.

## Componentes relacionados

- [Button](./button.md) — el ocupante habitual del slot principal.
- [HkIconButton](./icon-button.md) — el ocupante habitual del slot del complemento.
- [HkHoverRevealAction](./hover-reveal-action.md) — una alternativa superpuesta para acciones de fila.
