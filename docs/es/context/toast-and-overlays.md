# Toasts y superposiciones: los contextos de retroalimentación

La familia de retroalimentación son cuatro contextos a nivel de módulo que comparten un diario
y un registro de apilamiento: el almacén de toasts, la puerta de toast bloqueante, la banda de
alerta de emergencia y el diario del centro de notificaciones registran lo que se mostró,
mientras que el gestor de popups y el registro de superposiciones deciden cómo se apila y se
cierra cada popup. Un host monta cada mitad visual una vez y los dirige a todos con las funciones
exportadas; ninguna superficie posee una copia privada de la pila, del orden z ni del diario.

## La familia de toasts

`useToast()` devuelve la lista reactiva de slots `toasts` más `show`, `error`, `success`,
`warning`, `info`, `loading` y `remove`. Los pushes se agregan por tipo (o por una `key`
explícita) en un solo slot, se limitan a cinco mensajes apilados, colapsan un mensaje consecutivo
idéntico y reinician el reloj de descarte automático (`TOAST_DURATION`: error y warning 30 s,
success e info 3 s, loading nunca; los temporizadores corren por `cronBus`). Los slots de error y
warning se registran en el diario por defecto; `copyable`, `action` y `journal` son propiedades
por slot. `useBlockingToast()` devuelve `queue` y `show`;
`showBlockingToast(message, options)` resuelve `true` al confirmar y `false` al cancelar o
expirar, y `resolveBlockingToast(id, value)` / `clearBlockingToasts()` liquidan las peticiones
pendientes. `useEmergencyAlert()` devuelve `alerts`, `raise`, `clear` y `snooze`;
`raiseEmergencyAlert({ id, severity, title, ... })` vuelve a elevar en el sitio sin resucitar un
snooze, y los ids pospuestos persisten en sessionStorage. `useNotificationCenter()` devuelve el
diario (`entries`, `record`, `setState`, `forget`, `markAllRead`, `reset`); guarda 100 entradas
en sessionStorage, y abrir la campana es el recibo de lectura. Las mitades visuales son `HToast`,
`HBlockingToast` y `HEmergencyAlert`; monte cada una una vez a nivel de shell. El diseño de
notificaciones (qué se registra en el diario, retención, repetición y colocación) vive en
[Centro de notificaciones: la gramática del descarte](../design/notification-center.md); esta
página solo enuncia la forma de la API.

## Los contextos de superposición y popup

- **Gestor de popups** — `usePopupManager()` devuelve `registry` (mapa de solo lectura),
  `register(kind, locksScroll?, title?, blocking?, requestClose?)` que devuelve `{ id, zIndex }`,
  `setTitle`, `setBlocking`, `unregister`, `isOpen` y `closeAbove`. Las bandas vienen de
  `POPUP_Z_BANDS` y avanzan de `POPUP_Z_STEP`; los refs derivados `hasLiveWindow` y
  `topWindowZ` son lo que lee el cromo de diálogo, y el gestor publica `data-hk-window-open` en
  `<html>` mientras hay una ventana viva.
- **Registro de superposiciones** — `useOverlay({ name, group?, onCloseRequested? })` devuelve
  `{ isOpen, open, close, toggle, onUpdate }` y se registra mientras está abierto; `closeAll()`
  cierra cada superficie registrada e `isOverlayOpen(name)` las consulta. Las entradas se indexan
  por instancia, así que dos selects con el mismo nombre no pueden sobrescribirse.
- **Raíces de superposición y límites de popup** — Los Teleports apuntan a
  `ensureOverlayRoot()` (`OVERLAY_ROOT_SELECTOR`, `OVERLAY_Z`); las capas HUD cabalgan
  `#hk-hud-root`. `configurePopupInsets({ top, right, bottom, left } | null)` desde `/runtime`
  encoge la región que los popups posicionados por JS pueden ocupar, refleja `--hk-popup-inset-*`
  y alimenta `popupViewportRect()`.
- **El slot global de popup** — `HkPopupSelect` es una sola instancia activa a nivel de módulo;
  `isAnyPopupOpen()` y `closeAllPopups()` lo inspeccionan y lo cierran.
- **Mensajería** — `useMessaging()`, `registerTransport(transport)` y `registerNativeBridge()`
  encaminan la retroalimentación a los transportes integrados `toast` y `browser` más los
  registrados por el host; el transporte de toast empuja por el almacén de toasts.
- **Identificación de pantalla y diálogo de progreso** —
  `showScreenIdentify({ number, name?, durationMs? })` y `useScreenIdentify()` manejan
  `HkScreenIdentifyHost`; `showProgressDialog({ title })` desde `/runtime` devuelve un handle para
  `HkProgressDialog`. Ambas se reportan al registro del runtime.

## Un ejemplo en marcha: toast, diario y campana

La tarjeta empuja un toast de error (que se registra en el diario por defecto), un toast de éxito
(sin diario) y una entrada registrada por el host en el diario, luego monta la pila de toasts y la
campana. El toast de error y la entrada del host aterrizan en la campana; el toast de éxito nunca.

```hikari tsx
import { ref } from "vue";
import { HNotificationBell, HToast, recordNotification, useToast } from "@celestia-island/hikari";

export default {
  setup() {
    const toast = useToast();
    const uploads = ref(0);

    function pushError() {
      uploads.value += 1;
      toast.error(`Upload failed: 504 from storage (${uploads.value})`);
    }

    function pushSuccess() {
      toast.success("Config saved");
    }

    function recordEntry() {
      recordNotification({
        id: "docs-demo:quota",
        kind: "custom",
        tone: "warning",
        title: "Quota almost spent",
        code: "QUOTA_80",
        detail: "82% of the monthly quota is used.",
      });
    }

    return () => (
      <div style={{ display: "grid", gap: "8px", justifyContent: "start" }}>
        <button type="button" onClick={pushError}>Push an error toast</button>
        <button type="button" onClick={pushSuccess}>Push a success toast</button>
        <button type="button" onClick={recordEntry}>Record a journal entry</button>
        <HToast />
        <div style={{ display: "flex", justifyContent: "flex-end" }}>
          <HNotificationBell />
        </div>
      </div>
    );
  },
};
```

El error y el registro aterrizan en la campana; el toast de éxito solo vive en la pila de esquina
durante tres segundos. Pulsar el botón de copiar en el error escribe a través del hub del
portapapeles, y abrir la campana marca cada entrada como leída sin reproducir nada.

## Un ejemplo en marcha: un modal en el gestor de popups

El modal se registra en el gestor de popups mientras está abierto, y los refs derivados de abajo
leen la pila viva: `hasLiveWindow` pasa a true y `topWindowZ` nombra el slot de banda que ocupa la
ventana. La tarjeta nunca llama ella misma a `usePopupManager().register` — `HModal` posee el
registro.

```hikari tsx
import { ref } from "vue";
import { HModal, hasLiveWindow, topWindowZ } from "@celestia-island/hikari";

export default {
  setup() {
    const open = ref(false);
    return () => (
      <div style={{ display: "grid", gap: "8px", justifyContent: "start" }}>
        <button type="button" onClick={() => { open.value = true; }}>Open the modal</button>
        <p>{`hasLiveWindow=${String(hasLiveWindow.value)} topWindowZ=${String(topWindowZ.value)}`}</p>
        <HModal
          modelValue={open.value}
          title="Demo modal"
          onUpdate:modelValue={(value: boolean) => { open.value = value; }}
        >
          <p>This window is registered in the popup manager while it is open.</p>
        </HModal>
      </div>
    );
  },
};
```

Abrir el modal registra una entrada de ventana; la línea pasa a `hasLiveWindow=true` y
`topWindowZ` informa de su slot. Cerrarlo con la ✕, la máscara o Escape quita la entrada y la
línea vuelve a `false` y `null`.

## El lado de Rust: use_toast y Toast

El espejo de Rust es el almacén de toasts thread-local: `use_toast()` devuelve un handle
`ToastStore` copiable con `success`, `error`, `warning`, `info`, `loading`, `show`, `push`,
`remove`, `slots`, `displayed_message` y `clear`; `Toast { on_copy }` renderiza la pila y
`ToastItemView` renderiza un slot. El fence de abajo empuja dos mensajes y renderiza la pila en el
sitio — un slot de error y un slot de éxito.

```hikari rust
let toast = use_toast();
toast.error("Upload failed: 504 from storage");
toast.success("Config saved");
rsx! {
    Toast {}
}
```

> **Deltas de Rust, declarados en la fuente.** El `Toast` de Rust renderiza en el sitio
> (`.hk-toast-container` es `position: fixed`, así que escapa del diseño) y pierde la cerca de
> apilamiento de la raíz de superposición; el crate no expone ninguna operación de portapapeles,
> así que `on_copy` es un `Callback<String>` del host en lugar de un botón de copia integrado. El
> diario de notificaciones, las alertas de emergencia, los contextos de superposición y popup, los
> límites de popup y la mensajería no tienen espejo de Rust en el crate de componentes.

## Qué no pertenece aquí

Esta página posee la forma de la API de los contextos de retroalimentación y superposición; la
gramática de diseño de notificaciones, la retención y las reglas de colocación viven en
[Centro de notificaciones: la gramática del descarte](../design/notification-center.md), y las
props y slots de cada superficie viven en su página de componente. Un host no llama a
`usePopupManager().register` para un componente que ya se registra a sí mismo, no monta un segundo
`<HToast />`, y no llama a `closeAll()` cuando quiere cerrar su propio popup — `closeAll()` es la
salida de emergencia global.

## Páginas relacionadas

- [Centro de notificaciones: la gramática del descarte](../design/notification-center.md) — el
  propietario del diseño del diario de notificaciones.
- [Toast](../components/toast.md) — la pila transitoria junto a la que sientan estas tarjetas.
- [BlockingToast](../components/blocking-toast.md) — la puerta que bloquea un flujo.
- [EmergencyAlert](../components/emergency-alert.md) — la toma de control a pantalla completa.
- [Modal](../components/modal.md) — una de las superficies de ventana que apila el gestor de
  popups.
- [FloatingLayer](../components/floating-layer.md) — el componente que lee el registro y renderiza
  los popups a la profundidad correcta.
