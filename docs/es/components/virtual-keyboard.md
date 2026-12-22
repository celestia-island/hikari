---
title: Teclado virtual
icon: keyboard
component:
  layer: layer3
  group: window-desktop
  order: 160
  vue: HkVirtualKeyboard
---

# VirtualKeyboard

`HkVirtualKeyboard` es el teclado en pantalla de una sesión remota: tres disposiciones sobre un solo contrato de teclas, y sin transporte propio. El host lo renderiza bajo la superficie de la sesión y reenvía los eventos `key` a lo que los lleva hasta la máquina — el componente nunca posee una conexión, una sesión ni el significado de un modificador.

- Úsalo cuando el dispositivo del operador no puede escribir en la máquina de otra forma: un teléfono, una tableta, un kiosco.
- Es una **fuente** de teclas, no un emulador de teclado: cada tecla informa un par pulsación/liberación de `KeyboardEvent.code` del DOM, y qué hace el remoto con él es decisión del host.
- Este componente es **solo Vue** — la crate de Rust no tiene superficie de entrada remota.

## Importación

```tsx
import { HkVirtualKeyboard, type VirtualKeyboardLayout } from "@celestia-island/hikari";
```

`HkVirtualKeyboard` toma dos props y un evento:

- `layout` (`"native"`, `"ergonomic"` o `"gaming"`, por defecto `"native"`) elige la forma del teclado;
- `disabled` (por defecto `false`) silencia todas las teclas;
- `key` informa `(code: string, down: boolean)` con los nombres de `code` del DOM — `KeyW`, `ShiftLeft`, `Digit1`, `Numpad7`, …
- El diseno native anade un tercer argumento, el KeyboardEvent.key que reporto la entrada oculta: el Shift/Caps del teclado suave del SO y toda distribucion no estadounidense viven en key, nunca en code, asi que un anfitrion que traduce texto imprimible (un carril keysym X11, un campo de texto) debe preferirlo y recurrir a code en los disenos de botones, que emiten dos argumentos.

## Las tres disposiciones

**native** ocupa una fila: un botón que enfoca un `<input>` oculto — lo que todo navegador móvil exige antes de mostrar el teclado del sistema — y llama a `navigator.virtualKeyboard.show()` donde existe la API Virtual Keyboard. Las pulsaciones escritas en ese input se informan por `key` como cualquier otra, así que el host consume un solo flujo sea cual sea la disposición.

**ergonomic** es el teclado físico de 104 teclas dividido en cinco zonas: la fila de función, el bloque de la mano izquierda, el bloque de la mano derecha, el grupo de navegación y el teclado numérico. Cada zona se pliega por su cuenta, y el grupo de navegación y el teclado numérico se pliegan por defecto — los tres grupos principales ya llenan el popover de un teléfono. Shift, ctrl, alt y meta son modificadores de bloqueo con un pestillo visible (`aria-pressed`): el primer toque emite `down` una vez y el segundo emite `up`. El estudio renderiza 98 de las 104 teclas del teclado; seis de ellas (ContextMenu, MetaRight, NumpadEnter, Pause, PrintScreen, ScrollLock) no tienen tecla dedicada, y como el grupo de navegación y el teclado numérico se pliegan por defecto, se renderizan 72 al inicio.

**gaming** es el panel que un juego necesita: WASD bajo la mano izquierda, una Space ancha bajo el pulgar, Shift y Ctrl al lado, y los dígitos 1–6 encima. Sus modificadores se **mantienen** mientras se pulsan en lugar de bloquearse, porque un juego consume un shift mantenido — soltar la tecla suelta el modificador.

```hikari tsx
import { HkVirtualKeyboard, type VirtualKeyboardLayout } from "@celestia-island/hikari";
import { ref } from "vue";

const layouts: VirtualKeyboardLayout[] = ["native", "ergonomic", "gaming"];
const current = ref<VirtualKeyboardLayout>("gaming");
const log = ref<string[]>([]);

export default () => (
  <div>
    <div style={{ display: "flex", gap: "8px", marginBottom: "8px" }}>
      {layouts.map((layout) => (
        <button type="button" key={layout} onClick={() => { current.value = layout; }}>
          {layout}
        </button>
      ))}
    </div>
    <HkVirtualKeyboard
      layout={current.value}
      onKey={(code: string, down: boolean) => {
        log.value = [...log.value, `${code} ${down ? "down" : "up"}`].slice(-8);
      }}
    />
    <p>{log.value.join(" · ") || "no keys yet"}</p>
  </div>
);
```

## El contrato de las teclas

Cada tecla es un `<button>` real: recibe foco, se anuncia con el nombre de la tecla y un usuario de teclado puede activarla. Una tecla momentánea (letras, dígitos, espacio, flechas) pulsa en `pointerdown` y suelta en `pointerup`, `pointerleave` y `pointercancel`, así que arrastrar fuera de una tecla la suelta en lugar de dejarla atascada. Pulsar varias veces la misma tecla mientras se mantiene no informa nada — el par pulsación/liberación está equilibrado.

Un modificador con pestillo es la excepción: no tiene ninguna ruta de mantenimiento. Un toque emite `down` una vez y bloquea a la vista; un segundo toque emite `up`. `aria-pressed` lleva el pestillo, así que la tecnología de asistencia lo lee como un interruptor.

`disabled` silencia el teclado: toda tecla se rechaza, no sale ningún evento `key`, y las cabeceras de zona siguen plegándose (plegar no emite nada). Activar `disabled`, cambiar la `layout` o desmontar el componente suelta lo que estuviera mantenido o bloqueado — incluidas las teclas mantenidas en el input nativo, seguidas a través de un cambio de foco — porque un teclado retirado nunca debe dejar el modificador del remoto pulsado.


Los anfitriones traducen estos eventos. Un anfitrión tipo RDP asigna `code` directamente a un código de exploración e ignora el glifo. Un anfitrión de carril de consola (keysyms X11) prefiere el glifo que añade el diseño NATIVO —el carácter ya con mayúscula y correcto para la distribución— y solo asigna los `code` imprimibles por sí mismo en los diseños de BOTONES, que no llevan glifo (un botón es una posición física). Trate el glifo como texto solo cuando sea exactamente un carácter imprimible: la entrada nativa también informa `Dead`, `Unidentified`, `Process` y valores de varios caracteres como `Enter`, y un anfitrión no debe traducirlos. El diseño nativo reenvía todo lo que informa el teclado del SO, incluidos códigos fuera del estudio fijo; un anfitrión ignora los códigos que no conoce.

<!-- api:start -->
## API

### Vue

**Propiedades**

| Nombre | Tipo | Predeterminado | Obligatorio |
| --- | --- | --- | --- |
| `layout` | `String as PropType<VirtualKeyboardLayout>` | `"native"` | — |
| `disabled` | `Boolean` | `false` | — |

**Eventos**

| Evento | Argumento |
| --- | --- |
| `key` | `string, boolean, string` |

<!-- api:end -->

## Accesibilidad

- El teclado entero es un `group` etiquetado ("Virtual keyboard"); cada zona es un `group` etiquetado dentro, y cada cabecera de zona es un `<button>` con `aria-expanded`.
- Las teclas son botones con nombre accesible: las de un carácter usan su leyenda, las nombradas su nombre localizado (`Escape`, `Page Up`, `Num Lock`, …).
- Un modificador con pestillo expone `aria-pressed`; una tecla mantenida no, porque un mantenimiento no es un interruptor.
- El input oculto de la disposición native es el único objetivo que convoca el teclado del sistema; está oculto a la vista y fuera del orden de tabulación (`tabindex="-1"`, aún enfocable por programa desde el botón de llamada). Los lectores de pantalla y los usuarios de teclado reciben el botón etiquetado, no el input.
- Límites honestos: no hay teclas muertas, ni secuencias de composición, ni disposiciones internacionales en el estudio ergonomic y gaming — el teclado envía códigos DOM simples y la disposición del remoto decide qué imprimen.

## Componentes relacionados

- [RemoteInputDock](./remote-input-dock.md) — la barra de dock que suele alojar este teclado en un popover.
- [VirtualMousePad](./virtual-mouse-pad.md) — la mitad puntero de la misma superficie de control remoto.
