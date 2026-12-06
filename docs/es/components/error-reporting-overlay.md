---
title: Superposición de reporte de errores
icon: bug
component:
  layer: layer3
  group: status-feedback
  order: 100
  vue: HkErrorReportingOverlay
---

# ErrorReportingOverlay Superposición de reporte de errores

`HkErrorReportingOverlay` es la toma de toda la ventana para los errores que nada más atrapó: una capa atenuada a pantalla completa que contiene una tarjeta [ErrorLanding](./error-landing.md) para un fallo en la aplicación de Vue, un error `window` no capturado, una promesa rechazada sin manejar, o un veredicto que el **servidor** inyectó en el documento antes de que la aplicación arrancara.

Rara vez lo monta a mano. La vía normal es una línea al instalar —`app.use(createErrorReporting())`—, que cablea los canales de captura y monta esta superposición en su propia instancia minúscula de aplicación sobre `document.body`, así que sigue mostrándose cuando es el propio árbol del host lo que ha fallado.

- Recurra a él cuando el requisito sea «que ningún error desnudo llegue a un visitante»: lo que falla tras el arranque, y lo que el servidor dijo antes.
- Una región que puede fallar por sí sola debería envolverse mejor en [ErrorBoundary](./error-boundary.md): una frontera cuesta un panel, la toma cuesta la página.
- La superposición es la mitad de tiempo de ejecución de la familia de errores; la tarjeta es [ErrorLanding](./error-landing.md), y el tercer miembro de la familia es [ErrorBoundary](./error-boundary.md).

Este componente es **solo de Vue**: el crate de Rust no tiene espejo del complemento de reporte ni de la superposición.

## Importación

```tsx
import {
  HkErrorReportingOverlay,
  createErrorReporting,
  reportGlobalError,
  clearGlobalError,
  type HkErrorReportingOptions,
  type HkReportedError,
} from "@celestia-island/hikari";
```

`HkErrorReportingOverlay` en sí **no acepta props**: renderiza desde el estado de reporte a nivel de módulo y las opciones de la instalación más reciente. Su superficie pública son las funciones que lo rodean.

## Instalar el complemento

`createErrorReporting(options)` devuelve un complemento de Vue normal, así que toda la pila de captura es un solo `app.use(...)`:

- `app.config.errorHandler` atrapa lo que lanzan los árboles de renderizado, los watchers, los ganchos de ciclo de vida y las cargas asíncronas de componentes. Un manejador preexistente se **encadena**, no se descarta: se ejecuta primero, y si lanza, el reporte se dispara igualmente.
- Los eventos `error` de `window` atrapan errores de script fuera de Vue. Un caso se descarta a propósito: un error que el navegador enmascaró como `"Script error."` con un objeto `error` nulo se registra como advertencia y se ignora, porque un script de otro origen (un userscript, una extensión del navegador) no es un fallo de esta página y el registro no llevaría nada accionable.
- `unhandledrejection` atrapa promesas que nada esperó.
- Instalar además **resuelve el veredicto del servidor sobre este documento**: cuando la navegación se respondió con un error, el servidor lo entrega mediante una isla JSON; la instalación la lee una vez, la consume y levanta la landing para ella de inmediato, antes de que el árbol del host pueda dibujar o redirigir nada.

Dos opciones estrechan los canales: `captureWindow` y `captureRejection` (ambas `true` por defecto), más `shouldReport(err, source)` para descartar un error por completo —sin superposición, sin `onError`— y `onError(err, source)` como gancho de telemetría, que se dispara para todo error aceptado, incluidos los que llegan mientras la landing ya está levantada.

El montaje en sí está protegido: un fallo al montar la superposición se registra y se limpia en lugar de recursar en otro reporte, y las escuchas de ventana se instalan una sola vez por documento.

```tsx
// Entry point — once, before the app mounts:
const app = createApp(Root);
app.use(createErrorReporting({ onError: (err, source) => report(err, source) }));
app.mount("#app");
```

El ejemplo es deliberadamente inerte: instalar el complemento desde una vista previa de documentación adjuntaría escuchas globales y montaría una aplicación a nivel de body, y la vista previa no puede limpiar con seguridad ninguna de las dos cosas. Las secciones de abajo muestran las llamadas que hace un host.

## Levantar, limpiar y reportar a mano

Tres funciones son el borde imperativo:

- `reportGlobalError(err, source = "manual")` levanta la landing desde cualquier sitio: una superficie de reserva fatal que decide cuando la SPA ya está arrancada puede enrutar aquí en lugar de montar una toma a mano.
- `clearGlobalError()` descarta la landing y desmonta la aplicación de la superposición.
- `resetErrorReportingForTests()` (solo para pruebas) restablece el singleton, las escuchas y la aplicación de la superposición. No la llame desde código de producto.

El reporte es **primero en ganar**: mientras la landing está levantada, los errores posteriores siguen registrándose y siguen llegando a `onError`, pero nunca cambian la tarjeta. Eso es lo que evita que una cascada de errores derivados haga parpadear una tarjeta de fallo por error.

Limpiar no desinstala nada: las escuchas siguen adjuntas, así que el siguiente error aceptado vuelve a levantar la landing.

```hikari tsx
import { clearGlobalError, reportGlobalError } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const trail = ref("nothing yet");
const stack: CSSProperties = { display: "grid", gap: "8px", justifyItems: "start" };

export default () => (
  <div style={stack}>
    <button type="button" onClick={() => { trail.value = "raised"; reportGlobalError(new TypeError("boom"), "manual"); }}>
      Raise the landing
    </button>
    <button type="button" onClick={() => { trail.value = "cleared"; clearGlobalError(); }}>
      Clear it
    </button>
    <span>{trail.value}</span>
  </div>
);
```
El primer botón solo registra, el segundo levanta la landing real y el tercero la limpia; la lista local hace visible la diferencia en una tarjeta.

## Qué muestra la tarjeta, y la tarjeta propia del host

La tarjeta incorporada es la landing en modo `page`, alimentada por el registro normalizado:

- `code` es el nombre del error, y `status` solo está presente para un traspaso del **servidor**: un chip `HTTP {n}` que un error de tiempo de ejecución nunca recibe, aunque el objeto lanzado lleve casualmente un campo `status`;
- `title` es `options.title` o «Something went wrong»; `description` es `options.describe(err)` o el mensaje propio del error, recurriendo a «An unhandled error occurred»;
- `copyText` es un registro de texto plano: un titular (prefijo `HTTP {status}` para un traspaso del servidor) más la pila, el origen y la cadena `info` de Vue, o el cuerpo de la respuesta impreso con formato para un traspaso del servidor;
- el panel de detalles contiene un [JsonTree](./json-tree.md) de `{ name, message, source, stack?, info? }`, o `{ status, code, message, response? }` para un traspaso del servidor;
- las acciones son «Back to home» y «Retry». Inicio recurre por defecto a `window.location.assign("/")` y se oculta con `homeHref: false`; reintentar recurre por defecto a un `window.location.reload()` completo. `onHome` / `onRetry` sustituyen a ambos.

El tono sigue al estado: un 4xx es problema de la petición más que un fallo, así que la tarjeta sale en `warning`; los 5xx y todo error de tiempo de ejecución sin estado se quedan en `error`.

`options.landing(err)` sustituye toda la tarjeta por la del host. El envoltorio de la toma, los canales de captura y el montaje que sobrevive al fallo se mantienen todos; la tarjeta incorporada y sus acciones se apartan por completo, y `title`, `describe`, `homeHref`, `onHome` y `onRetry` se ignoran.

`[D]` La superposición renderiza su propio `<HToast teleport={false} />` dentro de la toma, porque la toma se sitúa por encima de la raíz de superposición de la familia y un toast teletransportado pintaría debajo del telón opaco. Un `landing` compuesto por el host debe montar su propio toast en el sitio si su tarjeta empuja alguno.

```tsx
// Opting into a host card: the shell, the channels and the takeover stay hikari's.
app.use(
  createErrorReporting({
    landing: (err) => <ConsoleErrorCard report={err} />,
    onError: (err, source) => report(err, source),
  }),
);
```

<!-- api:start -->
## API

### Vue

<!-- api:end -->

## Accesibilidad

- La raíz de la toma es `div.hk-error-reporting-overlay` con `role="alertdialog"`, `aria-live="assertive"` y `aria-modal="true"`. No lleva `aria-label` ni `aria-labelledby`, así que el envoltorio no anuncia ningún nombre propio; el contenido que contiene empieza por el titular `h1` de la tarjeta.
- `aria-modal="true"` declara la página de detrás como inerte, y en la práctica la toma la cubre. Nada aquí se descarta con Escape ni con una pulsación en el telón: la salida son las acciones propias de la tarjeta, que son del host (o las predeterminadas: inicio y reintentar).
- La superposición no gestiona el foco: no lo mueve hacia dentro ni lo atrapa. Un usuario de teclado cuyo foco estaba en el árbol que falló queda sobre un elemento que puede que ya no exista, y el siguiente Tab empieza desde el documento. Un contrato de diálogo real, si se quiere, es asunto del host.
- La fila de acciones de la tarjeta es `aria-live="polite"` y vive dentro de un envoltorio cuya propia región es asertiva; un mensaje que aterrice en la fila de acciones lo anuncia por lo tanto la fila cortés mientras el envoltorio que la rodea ya está reclamando atención.
- El error de script enmascarado por origen cruzado se ignora a propósito; nada se anuncia para él, y la consola recibe una línea de advertencia.
- Los reportes son primero en ganar, así que una cascada de errores derivados no se vierte en la región asertiva: la tarjeta se levanta una vez por episodio.

## Componentes relacionados

- [ErrorLanding](./error-landing.md) — la tarjeta dentro de la toma.
- [ErrorBoundary](./error-boundary.md) — el guarda por subárbol, para errores que no deberían costar la página entera.
- [JsonTree](./json-tree.md) — el visor del panel de detalles en crudo.
