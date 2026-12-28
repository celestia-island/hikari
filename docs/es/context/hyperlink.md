# Hiperenlaces: un coordinador para la familia

Una activación de enlace dentro de hikari no llama a `window.open` ni asigna `location.href`:
clasifica el href, deja que el host lo resuelva y lo entrega a un único abridor consciente del
entorno — este coordinador a nivel de módulo. La cara de navegador abre las URL externas en una
nueva pestaña y entrega `mailto:`/`tel:`/otros esquemas al SO; el shell nativo encamina las URL
externas al navegador del sistema y se niega a navegar la webview a su propio origen de aplicación.
Cada superficie de ancla de la familia pasa por la entrada única.

## El contexto

`openHyperlink(href, opts?)` es la entrada única: `classifyHyperlink(href)` devuelve uno de
`external`, `mailto`, `tel`, `internal` u `other`; `useHyperlinkCoordinator()` devuelve el par activo
`{ resolve, open }` con las sobrescrituras del host o los valores predeterminados integrados
rellenos; después corre el abridor. La función resuelve con la URL que realmente abrió (o `null`
cuando la activación se tragó — un resolvedor de host que devuelve null, un enlace interno del
mismo origen rechazado en el shell, un esquema peligroso, o un abridor que falló). El resolvedor
predeterminado devuelve el href sin cambios; `provideHyperlinkCoordinator(coordinator | null)`
registra una vez la mitad del host al arrancar, y `null` la devuelve a los valores predeterminados.

La clasificación sigue siendo estricta: cualquier cosa sin esquema explícito (`#section`, rutas
relativas o raíz) es `internal`; `http`/`https` son `external`; `mailto` y `tel` son sus propios
tipos; cualquier otro esquema es `other`, así que los protocolos personalizados (`vscode:`,
`zoommtg:`, …) llegan al gestor del SO. El abridor aplica una lista de bloqueo de esquemas
peligrosos en la entrada única antes de cualquier navegación — un esquema capaz de script, incluida
una grafía ofuscada, nunca llega a un `open` suministrado por el host — y el predicado que responde
a esa comprobación es interno al módulo (`isDangerousHref` no es una exportación del barrel).
`openExternalHyperlink(url)` es el abridor del shell nativo: intenta el abridor documentado
`__TAURI__`, el puente shell heredado, el IPC `plugin:opener|open_url`, y recae en `window.open` al
final.

Una activación porta un `source` opcional (`markdown`, `about`, o `host` por defecto) y una
etiqueta opaca opcional `linkContext`. Un resolvedor de host usa la etiqueta para acotar la
resolución: chest etiqueta sus documentos de protocolo embebidos como `protocol` y resuelve sus
enlaces relativos al sitio de documentación, dejando intacto cualquier otro enlace. La mitad del
host es un registro de arranque, no un asunto de componente, así que vive en un bloque `ts` plano
en lugar de una tarjeta viva:

```ts
import { provideHyperlinkCoordinator } from "@celestia-island/hikari";

provideHyperlinkCoordinator({
  resolve(info) {
    if (info.linkContext === "protocol") {
      return new URL(info.href, "https://docs.celestia.world/meta/").href;
    }
    return info.href;
  },
});
```

El resolvedor devuelve la URL a abrir, o `null` para tragarse la activación; la mitad opcional
`open(url, info)` sustituye al abridor mismo, y un veredicto falso o un error lanzado se reporta
como un enlace rechazado. Las tarjetas de demostración de abajo nunca llaman a este registro: es
global a la página y pertenece al arranque del host.

## Un ejemplo en marcha: clasificar hrefs

La tarjeta clasifica cinco hrefs de muestra con la función pura `classifyHyperlink` y ofrece un
botón de apertura vivo. El botón llama a `openHyperlink("https://example.com")`, que usa el abridor
web integrado del coordinador para abrir una nueva pestaña e informa en la línea de estado de la
URL que entregó; la tarjeta misma nunca deja la página.

```hikari tsx
import { ref } from "vue";
import { classifyHyperlink, openHyperlink } from "@celestia-island/hikari";

const samples = [
  "https://example.com/docs",
  "mailto:help@example.com",
  "tel:+12025550123",
  "./scroll.html",
  "vscode://file/example",
];

export default {
  setup() {
    const opened = ref<string | null>(null);

    function open() {
      void openHyperlink("https://example.com").then((url) => {
        opened.value = url;
      });
    }

    return () => (
      <div style={{ display: "grid", gap: "8px" }}>
        <table>
          <thead>
            <tr>
              <th>href</th>
              <th>kind</th>
            </tr>
          </thead>
          <tbody>
            {samples.map((href) => (
              <tr key={href}>
                <td>{href}</td>
                <td>{classifyHyperlink(href)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <button type="button" onClick={open}>Open https://example.com through the coordinator</button>
        <p>{`opened: ${opened.value ?? "nothing opened yet"}`}</p>
      </div>
    );
  },
};
```

`classifyHyperlink` es pura, así que la tabla se calcula en cada render sin efectos laterales; el
botón es el único abridor vivo, y abre `https://example.com` en una nueva pestaña del navegador.
`opened` muestra la URL que el coordinador informa haber entregado al abridor, o se queda en el
marcador cuando el navegador rechaza la ventana emergente.

## Quién lo consume

- **`HkAboutModal`** — sus anclas llaman a `openHyperlink(href, { source: "about" })` para que el
  entorno elija el destino en lugar de que la webview navegue.
- **`HkMarkdownRenderer`** — su manejador de clic delegado llama a
  `openHyperlink(href, { source: "markdown", linkContext })`; la prop `linkContext` etiqueta las
  anclas renderizadas y el modal de protocolo de chest pasa `protocol`.
- **El servicio de host de chest** — `services/hyperlinkCoordinator.ts` registra un resolvedor para
  enlaces etiquetados `protocol` mediante `provideHyperlinkCoordinator({ resolve })` y encamina los
  enlaces externos imperativos por `openHyperlink`.
- **El shell nativo** — el abridor predeterminado encamina las URL externas por
  `openExternalHyperlink`, que intenta los puentes abridores de Tauri antes de `window.open`.

## Qué no pertenece aquí

Un componente o host que llama a `window.open` o asigna `location.href` directamente es una
bifurcación del coordinador: se salta la clasificación, la comprobación de esquemas peligrosos y el
rechazo de mismo origen del shell nativo, y reabre el defecto de 404 de la ventana de inicio de
sesión. Un host que necesita destinos distintos registra `resolve`/`open` una vez al arrancar en
lugar de llamar a `provideHyperlinkCoordinator` desde un componente — el coordinador es un singleton
a nivel de página, y un segundo registro reemplaza silenciosamente al primero.

Esta página posee el coordinador del runtime; la forma de las props y los slots de las superficies
de ancla vive en sus páginas de componente. `isDangerousHref` es interno al módulo y no es una
exportación pública del barrel, así que se documenta aquí como comportamiento, no como una API que
importar. No hay espejo de Rust del coordinador de hiperenlaces, así que no aparece ningún fence de
Rust aquí.

## Páginas relacionadas

- [AboutModal](../components/about-modal.md) — la superficie de ancla que llama al coordinador con
  `source: "about"`.
- [MarkdownRenderer](../components/markdown-renderer.md) — la superficie de clic delegado con la
  prop `linkContext`.
- [ProtocolModal](../components/protocol-modal.md) — el modal de documento de protocolo cuyos
  enlaces un host etiqueta `protocol`.
- [Toasts y superposiciones: los contextos de retroalimentación](./toast-and-overlays.md) — los
  contextos de retroalimentación hermanos.
- [Descripción general](./overview.md) — el índice de la sección y la lista de comprobación del
  orden de arranque.
