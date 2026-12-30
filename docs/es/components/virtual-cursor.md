---
title: Cursor virtual
icon: mouse-pointer-2
component:
  layer: layer3
  group: window-desktop
  order: 150
  vue: HkVirtualCursor
---

# VirtualCursor Cursor virtual

`HkVirtualCursor` es la mitad renderizada de un ratón remoto: una superposición de puntero que se sienta encima de la caja de visualización de una pantalla remota y dibuja el glifo del puntero en las coordenadas **remotas** del puntero, más dos objetivos táctiles reales —los lóbulos de botón izquierdo y derecho— que dejan hacer clic a un teléfono sin botones de ratón.

- Recurra a él cuando un host posea el estado del puntero (un bucle `useVirtualPointer`, o todo el acople que arma una página de control remoto) y necesite pintarlo sobre la superficie remota; el componente mismo es presentación más lóbulos y nunca habla con un transporte.
- Las coordenadas son porcentajes de la ventana, así que las transformaciones de letterbox o de relleno del lienzo subyacente llevan el glifo junto con los píxeles; las posiciones llegan como píxeles remotos y el mapeo es del componente.
- Una barra de control remoto completa —pad de flechas, muesca de rueda, conmutador de teclado— es el acople, `HkRemoteInputDock`; esta página solo cubre la superficie del cursor.

## Importación

```tsx
import { HkVirtualCursor, MASK_LEFT, MASK_MIDDLE, MASK_RIGHT } from "@celestia-island/hikari";
import type { RemoteViewport, VirtualCursorSize } from "@celestia-island/hikari";
```

`MASK_LEFT` (`0b001`), `MASK_MIDDLE` (`0b010`) y `MASK_RIGHT` (`0b100`) son la misma máscara de botón que usa el cable remoto; `buttons` toma la máscara viva y `press` informa de un solo bit que baja o sube.

## Posición y el mapeo porcentual

`x` y `y` son obligatorios y son **píxeles remotos**, no píxeles CSS. El glifo se coloca con porcentajes `left` / `top` de la caja de superposición.

```text
left% = viewport.width  > 0 ? (x / viewport.width)  * 100 : 0
top%  = viewport.height > 0 ? (y / viewport.height) * 100 : 0
```

Una `viewport` de ancho o alto cero colapsa ambos a `0%` en lugar de dividir por cero, así que pase el tamaño real de la pantalla remota (`{ width, height }`) y no la caja de la página. La superposición misma es `position: absolute; inset: 0` sobre lo que sea dentro de lo que se monte, con `pointer-events: none`: la superficie bajo el puntero sigue recibiendo sus propios gestos.

```hikari tsx
import { HkVirtualCursor } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stage: CSSProperties = {
  position: "relative",
  width: "320px",
  height: "180px",
  background: "#0b0d12",
  borderRadius: "8px",
};
const viewport = { width: 1280, height: 720 };

export default () => (
  <div style={stage}>
    <HkVirtualCursor x={640} y={360} viewport={viewport} label="Remote pointer" />
  </div>
);
```

El glifo cuelga hacia abajo y a la derecha del punto caliente: la hoja dibuja una flecha de 18×27 y desplaza la caja un píxel en cada dirección, así que un puntero en el centro exacto de la pantalla remota pinta ligeramente por debajo-derecha del centro. Esa es la forma real del puntero, no un desplazamiento erróneo. La flecha es deliberadamente tinta clara fija con contorno oscuro en lugar de tinta de tema, porque la superficie remota es oscura en todo tema de aplicación: la misma doctrina que el terminal, donde un lienzo remoto no sigue la paleta de la página.

## Los dos lóbulos y el estado pulsado

Los dos lóbulos son elementos de botón reales (`type="button"`) bajo la cola de la flecha: enfocables, pulsables y cancelables. Un lóbulo se renderiza como mantenido (`data-held`) siempre que **su bit esté definido en `buttons`**, ya sea porque esta superficie lo pulsó o porque lo hizo otra.

```text
leftHeld  = (buttons & MASK_LEFT)  !== 0
rightHeld = (buttons & MASK_RIGHT) !== 0
```

Así que la máscara del host es la única verdad sobre cómo *se ve* el cursor. El estilo mantenido del shell repinta el lóbulo en el acento de marca, que es como un usuario ve que hay un arrastre en curso.

```hikari tsx
import { HkVirtualCursor, MASK_LEFT, MASK_RIGHT } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stage: CSSProperties = {
  position: "relative",
  width: "320px",
  height: "180px",
  background: "#0b0d12",
  borderRadius: "8px",
  overflow: "hidden",
};
const viewport = { width: 1280, height: 720 };

export default () => (
  <div style={stage}>
    <HkVirtualCursor
      x={300}
      y={200}
      viewport={viewport}
      buttons={MASK_LEFT | MASK_RIGHT}
      label="Remote pointer, both buttons held"
    />
  </div>
);
```

Ambos lóbulos se renderizan encendidos en el ejemplo porque ambos bits están en la máscara. Un valor `buttons` fuera de rango (una máscara obsoleta, un valor de cable con bits que esta superficie nunca define) no enciende nada extra en silencio: solo se leen los dos bits de arriba; el bit central nunca se consulta aquí.

## Propiedad de la pulsación, el evento y el desmontaje

El componente posee exactamente una pieza de estado más allá de sus props: `pressedHere`, el conjunto de bits que **esta superficie** bajó. La regla es que un lóbulo solo suelta un botón que pulsó, así que un arrastre mantenido por otra superficie (el pad del acople, una retención del lado del host) sobrevive a un `pointerleave` aquí.

- `lobeDown(mask)`: no-op si el bit ya lo mantiene otro (`(buttons & mask) !== 0 && (pressedHere & mask) === 0`); si no, reclama el bit y emite `press(mask, true)`. Un lóbulo nunca se apropia de un bit que posea otro mantenedor: su suelta no podría saber que el otro mantenedor sigue ahí, y una suelta temprana perdería un arrastre en curso.
- `lobeUp(mask)`: no-op salvo que esta superficie posea el bit; entonces lo limpia y emite `press(mask, false)`.

`pointerup`, `pointerleave` y `pointercancel` en un lóbulo lo sueltan todos, y el `pointerdown` de cada lóbulo llama a `preventDefault()` para que el arrastre o la selección propia del navegador no se trague la pulsación. Al desmontar (`onBeforeUnmount`) ambos bits se sueltan por el mismo `lobeUp`, así que un cambio de modo o una sesión caída nunca puede dejar un botón remoto enganchado.

```hikari tsx
import { HkVirtualCursor, MASK_LEFT, MASK_RIGHT } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const stage: CSSProperties = {
  position: "relative",
  width: "320px",
  height: "180px",
  background: "#0b0d12",
  borderRadius: "8px",
  overflow: "hidden",
};
const viewport = { width: 1280, height: 720 };
const mask = ref(0);
const log = ref<string[]>([]);

const column: CSSProperties = { display: "grid", gap: "12px" };

export default () => (
  <div style={column}>
    <div style={stage}>
      <HkVirtualCursor
        x={420}
        y={260}
        viewport={viewport}
        buttons={mask.value}
        label="Remote pointer, interactive"
        onPress={(button: number, down: boolean) => {
          mask.value = down ? mask.value | button : mask.value & ~button;
          const name = button === MASK_LEFT ? "left" : button === MASK_RIGHT ? "right" : "other";
          log.value = [...log.value.slice(-3), `${name} ${down ? "down" : "up"}`];
        }}
      />
    </div>
    <p>{log.value.length === 0 ? "Hold a lobe to press that remote button." : log.value.join(" · ")}</p>
  </div>
);
```

El ejemplo es el interactivo: mantenga un lóbulo y la máscara viaja de ida y vuelta por el host, así que el lóbulo se queda encendido mientras se mantiene, y un lóbulo soltado en otro sitio de la página (un `pointerleave` mientras se pulsa) emite su propio `false`. Soltar el bit izquierdo no toca el derecho.
<!-- api:start -->
## API

### Vue

**Propiedades**

| Nombre | Tipo | Predeterminado | Obligatorio |
| --- | --- | --- | --- |
| `x` | `Number` | — | ✓ |
| `y` | `Number` | — | ✓ |
| `viewport` | `Object as PropType<RemoteViewport>` | — | ✓ |
| `buttons` | `Number` | `0` | — |
| `label` | `String` | `""` | — |
| `middle` | `Boolean` | `false` | — |
| `size` | `[String, Number] as PropType<VirtualCursorSize>` | `"md"` | — |

**Eventos**

| Evento | Argumento |
| --- | --- |
| `press` | `number, boolean` |

<!-- api:end -->

## Tamaño del cursor

`size` fija la escala del cursor: «sm», «md» (por defecto), «lg», o un número usado como multiplicador de la geometría md (1 = md, así que 1.5 es una vez y media mayor). La base md es la flecha histórica de 18×27 sobre lóbulos de 30×24; el valor md por defecto no cambia ningún píxel renderizado.

El componente solo escribe una propiedad personalizada `--hk-virtual-cursor-scale` en el glifo cuando la escala resuelta difiere de md (la hoja de estilos recae en 1), y tanto la flecha como sus lóbulos multiplican por ella sus dimensiones, el texto de leyenda y el radio de los lóbulos, de modo que todo el puntero escala junto. Un número no finito o no positivo recae en md en lugar de colapsar el cursor.

## Accesibilidad

- Los lóbulos son elementos de botón reales con `aria-label`s de la tabla de i18n (`hikari::remoteInput.btn.left` / `.right`, con reserva «left button» / «right button»), así que son alcanzables con la tecla Tab y se anuncian por su nombre. Son las únicas partes enfocables de la superficie: el glifo es decoración.
- La raíz de la superposición lleva `role="presentation"` y `aria-label={label}`. Un rol de presentación quita el nombre del árbol de accesibilidad, así que la prop `label` no pasa a ser el nombre accesible de nada: nombre la cosa alrededor del cursor (la región de pantalla remota) si la superficie necesita uno. Pasar `label` es inocuo pero no etiqueta la superposición.
- El svg de la flecha es `aria-hidden="true"`, y los lóbulos no llevan texto visible, así que ninguno introduce ruido.
- En táctil no hay hover: un `pointerleave` se dispara cuando el dedo se desliza fuera de un lóbulo, lo que suelta el botón, deliberadamente, porque un botón remoto enganchado que el usuario no puede ver es peor que un arrastre perdido.
- Desmontar suelta los botones mantenidos, así que navegar fuera nunca deja el remoto atascado a mitad de arrastre.

## Componentes relacionados

- [ImagePreview](./image-preview.md) — el mosaico de imagen resistente a fallos, cuando lo que hay bajo el cursor es una sola imagen en lugar de toda una pantalla remota.
