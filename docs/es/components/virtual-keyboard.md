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
import { HkVirtualKeyboard, type VirtualKeyboardLayout, type VirtualKeyboardPlatform } from "@celestia-island/hikari";
```

`HkVirtualKeyboard` toma cinco props, dos eventos y un método expuesto:

- `layout` (`"native"`, `"virtual"` o `"gaming"`, por defecto `"native"`) elige la forma del teclado;
- `disabled` (por defecto `false`) silencia todas las teclas;
- `key` informa `(code: string, down: boolean)` con los nombres de `code` del DOM — `KeyW`, `ShiftLeft`, `Digit1`, `Numpad7`, …
- El diseno native anade un tercer argumento, el KeyboardEvent.key que reporto la entrada oculta: el Shift/Caps del teclado suave del SO y toda distribucion no estadounidense viven en key, nunca en code, asi que un anfitrion que traduce texto imprimible (un carril keysym X11, un campo de texto) debe preferirlo y recurrir a code en los disenos de botones, que emiten dos argumentos.
- `openSystemKeyboard()` (expuesto en la ref del componente) enfoca el `<input>` oculto y llama a `navigator.virtualKeyboard.show()` cuando existe la Virtual Keyboard API. Es un no-op con `disabled`. El componente no dibuja ningún botón de invocación: el host renderiza el disparador en su propio pie (un `HkIconButton` es el control de la casa) y llama a este método cuando `layout` es `native`.

Tres props y un evento más configuran la plataforma y la entrada de acordes: `platform` elige los nombres de las teclas modificadoras, `chordMode` elige si los modificadores se bloquean o se mantienen, `zones` controla qué zonas adicionales están abiertas (v-model:zones), y `update:zones` informa la siguiente lista cuando cambia una zona. Las secciones siguientes describen el comportamiento exacto; las props y eventos existentes conservan su significado.

## Las tres disposiciones

**native** es solo un `<input>` visualmente oculto — lo que todo navegador móvil necesita antes de mostrar el teclado del sistema. El botón de pie del host llama a `openSystemKeyboard()` para enfocarlo. Las pulsaciones escritas en ese input se reportan por `key` como cualquier otra presión, así que el host consume un solo flujo sea cual sea el layout.

**virtual** es un teclado en pantalla estándar de estilo ANSI. Sus cinco filas base (dígitos, QWERTY, fila central, Shift, fila inferior) están siempre visibles y siguen el teclado físico. Las zonas extra — fila de función (`Esc` + `F1`–`F12`), grupo de navegación (`Ins`/`Home`/`PgUp`, `Del`/`End`/`PgDn` y flechas) y teclado numérico — se alternan con un `HkIconButtonGroup` de botones de icono con tooltips estándar y por defecto están **apagadas**. La fila de función se renderiza encima de las filas base; la navegación y el teclado numérico debajo, lado a lado cuando el popover es ancho y apilados cuando es estrecho. Cada fila y bloque es una pista flex/grid encogible, así que el teclado cabe en un popover del ancho de un teléfono sin desplazamiento horizontal. Las teclas modificadoras (`Shift`/`Ctrl`/`Alt`/`Meta`; `Caps Lock` sigue siendo un toque momentáneo) siguen una máquina de mantener/bloquear: `pointerdown` emite `down` de inmediato y captura el puntero (deslizar el dedo fuera no pierde la pulsación), `pointerup`/`pointercancel` la termina; mantener un modificador con un dedo mientras se toca otra tecla forma un **acorde** — el `down`/`up` de la tecla sigue al `down` ya emitido, y el `up` del modificador llega al soltar su puntero, sin bloquear; un toque corto sin otra tecla **bloquea** el modificador (`aria-pressed="true"`, `data-latched`) hasta que se completa la siguiente tecla no modificadora, cuyo `up` se emite primero y luego todos los modificadores bloqueados en orden inverso; tocar de nuevo el mismo modificador lo desbloquea; `pointercancel` y la pérdida de captura cancelan sin bloquear.

**gaming** es el panel que un juego necesita: WASD bajo la mano izquierda, una Space ancha bajo el pulgar, Shift y Ctrl al lado, y los dígitos 1–6 encima. Sus modificadores se **mantienen** mientras se pulsan en lugar de bloquearse, porque un juego consume un shift mantenido — soltar la tecla suelta el modificador. La disposición gaming se conserva solo por compatibilidad.

```hikari tsx
import { HkVirtualKeyboard, type VirtualKeyboardLayout } from "@celestia-island/hikari";
import { ref } from "vue";

const layouts: VirtualKeyboardLayout[] = ["native", "virtual", "gaming"];
const current = ref<VirtualKeyboardLayout>("virtual");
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

Cada tecla es un `<button>` real: enfocable, anunciada con su propio nombre y activable por un usuario de teclado. Cada tecla muestra su leyenda física (`Shift`, `Ctrl`, `Esc`, `Space`, …) mientras su nombre accesible es el nombre localizado de la tecla. Una tecla momentánea (letras, dígitos, espacio, flechas) pulsa en `pointerdown` y suelta en `pointerup`, `pointercancel` y pérdida de captura; el puntero se captura al pulsar, así que deslizar fuera de la tecla mantiene la pulsación hasta soltar. Varias pulsaciones de la misma tecla mientras está mantenida no reportan nada — el par down/up queda equilibrado.

Un modificador sigue la máquina de mantener/bloquear descrita para `virtual` cuando esa máquina está activa: con la máquina de bloqueo (el valor por defecto de la disposición virtual, o `chordMode=true`), un toque corto lo bloquea, mantenerlo acorda la siguiente tecla, tocarlo de nuevo lo desbloquea, y la siguiente tecla no modificadora completada libera todos los bloqueos después de su propio `up`; con `chordMode=false`, los modificadores solo se mantienen y nunca se bloquean. `aria-pressed` lleva el estado de bloqueo, así que las tecnologías de asistencia leen un modificador bloqueado como un toggle; un modificador mantenido no es un toggle y no lo expone.

`disabled` silencia el teclado: toda tecla se rechaza, no sale ningún evento `key` del componente, y las alternancias de zona siguen operables — alternar nunca emite `key`, pero sí emite `update:zones` con la lista siguiente (en modo controlado o no, e incluso con `disabled`). Activar `disabled`, cambiar `layout` o desmontar el componente libera todo lo mantenido o bloqueado — incluidas las teclas mantenidas en el input nativo, seguidas a través de un movimiento de foco — porque un teclado retirado nunca debe dejar un modificador remoto atascado. Cambiar de layout también cierra las zonas extra: la lista no controlada se reinicia vacía en silencio, y un host controlado recibe `update:zones` con una lista vacía.


Los anfitriones traducen estos eventos. Un anfitrión tipo RDP asigna `code` directamente a un código de exploración e ignora el glifo. Un anfitrión de carril de consola (keysyms X11) prefiere el glifo que añade el diseño NATIVO —el carácter ya con mayúscula y correcto para la distribución— y solo asigna los `code` imprimibles por sí mismo en los diseños de BOTONES, que no llevan glifo (un botón es una posición física). Trate el glifo como texto solo cuando sea exactamente un carácter imprimible: la entrada nativa también informa `Dead`, `Unidentified`, `Process` y valores de varios caracteres como `Enter`, y un anfitrión no debe traducirlos. El diseño nativo reenvía todo lo que informa el teclado del SO, incluidos códigos fuera del estudio fijo; un anfitrión ignora los códigos que no conoce.

## Teclas modificadoras por plataforma

`platform` cambia solo las teclas modificadoras y sus nombres accesibles: "windows" (por defecto) muestra Ctrl / Alt / Win, "macos" muestra Control / Option / Command, y "linux" muestra Ctrl / Alt / Super. Los valores de `code` del DOM emitidos son idénticos en todas las plataformas — ControlLeft, AltLeft, MetaLeft y el resto — así que el mapeo de teclas del host nunca depende de la plataforma elegida.

## Modo acorde y zonas

`chordMode` selecciona la máquina de estado de los modificadores: sin definir mantiene el valor por defecto de la disposición (la disposición virtual bloquea, la disposición gaming mantiene), `true` hace que un toque corto de modificador bloquee para la entrada de acordes en cualquier disposición, y `false` hace que los modificadores siempre se mantengan — down al pulsar, up al soltar, sin bloqueo ni `aria-pressed`. Cambiar `chordMode` mientras algo está pulsado suelta todo lo que el teclado tiene, como un cambio de disposición.

`zones` convierte la lista de zonas adicionales en un valor controlado `v-model:zones`: el host pasa los nombres de las zonas abiertas — `function`, `navigation` y `numpad` — y recibe `update:zones` con la siguiente lista cuando cambia la barra de herramientas. Cuando `zones` no está definido el componente posee la lista y empieza con todas las zonas cerradas, así que los hosts existentes no necesitan cambios. Cambiar `layout` cierra las zonas adicionales: la lista no controlada se reinicia vacía sin emitir `update:zones`, y un host controlado recibe `update:zones` con una lista vacía.

<!-- api:start -->
## API

### Vue

**Propiedades**

| Nombre | Tipo | Predeterminado | Obligatorio |
| --- | --- | --- | --- |
| `layout` | `String as PropType<VirtualKeyboardLayout>` | `"native"` | — |
| `disabled` | `Boolean` | `false` | — |
| `platform` | `String as PropType<VirtualKeyboardPlatform>` | `"windows"` | — |
| `chordMode` | <code>Boolean as PropType&lt;boolean &#124; undefined&gt;</code> | `undefined` | — |
| `zones` | `Array as PropType<string[]>` | `undefined` | — |

**Eventos**

| Evento | Argumento |
| --- | --- |
| `key` | `string, boolean, string` |
| `update:zones` | `string[]` |

<!-- api:end -->

## Accesibilidad

- Todo el teclado es un `group` etiquetado ("Virtual keyboard"); las zonas extra son `group` etiquetados y el grupo de alternancia de zonas es un `HkIconButtonGroup` (modo multiple) cuyos botones de icono llevan tooltips estándar y `aria-pressed`.
- Las teclas son botones con nombre accesible: las de un carácter usan su leyenda, las nombradas su nombre localizado (`Escape`, `Page Up`, `Num Lock`, …).
- Un modificador bloqueado expone `aria-pressed`; una tecla o modificador mantenido no lo expone, porque un mantenimiento no es un toggle.
- El input oculto del layout native es el único objetivo que invoca el teclado del sistema; está visualmente oculto y fuera del orden de tabulación (`tabindex="-1"`, aún enfocable por programa mediante `openSystemKeyboard()`). El botón de pie del host es el control visible; el componente no renderiza ninguno.
- Límites honestos: no hay teclas muertas, ni secuencias de composición, ni disposiciones internacionales en el estudio virtual y gaming — el teclado envía códigos DOM simples y la disposición del remoto decide qué imprimen.

## Componentes relacionados

- [RemoteInputDock](./remote-input-dock.md) — la barra de dock que suele alojar este teclado en un popover.
- [VirtualMousePad](./virtual-mouse-pad.md) — la mitad puntero de la misma superficie de control remoto.
