# El portapapeles: un solo contexto para la familia

Una escritura en el portapapeles aterriza o no aterriza — y la respuesta debe
decir cuál de las dos. La familia tiene UN solo contexto de portapapeles: el
clipboard hub de hikari. Todo camino de copia — hooks de Vue, shells de
documentación delegados al DOM, runtimes embebidos — escribe a través de él,
comparte su historial y nunca se escribe su propia secuencia privada de
`navigator.clipboard` / `execCommand`.

## El contrato de escritura honesta

Una escritura solo informa éxito cuando aterrizó VERIFICABLEMENTE:

- `navigator.clipboard.writeText` se espera; una promesa cumplida es la
  declaración del propio navegador: el portapapeles ya contiene el texto.
- Fuera de contextos seguros corre el respaldo de textarea +
  `execCommand("copy")`, y el FALSE que devuelve `execCommand` se lee como
  el fallo que es.

El defecto que esto mata — para siempre: escrituras fire-and-forget que no
esperan nada y devuelven true (`writeText(text).catch(() => {});
return true`), y respaldos que ignoran el retorno falsy. Ambos se enviaron de
verdad — el `lagrangeCopy` de lagrange reportó éxito de escrituras rechazadas
durante meses, y el propio respaldo de hikari hizo lo mismo hasta #409. Un
toast «Copiado» para un portapapeles que nunca cambió es una mentira sobre la
que el lector actúa; no vuelve a enviarse nunca.

El límite del booleano síncrono: un slot cuya firma no puede cargar un
resultado posterior (`ClipboardOps::copy_to_clipboard -> bool` en la
frontera de tairitsu) no puede ser honesto sobre la escritura asíncrona —
ahí, `true` significa «entregado al navegador», y la documentación del slot
lo dice. Los contratos nuevos toman la forma asíncrona.

## El único contexto

`getClipboardHub()` es el singleton a nivel de módulo que comparte todo
llamador del bundle:

- `copy(text, { source, record })` — la única secuencia de escritura, con
  las opciones de historial por llamada.
- `history()` — las escrituras confirmadas, de la más reciente a la más
  antigua: un anillo (50 por defecto) de `{ text, at, source }`. Los
  duplicados consecutivos se colapsan (gana la marca de tiempo más fresca);
  una escritura fallida jamás se registra.
- `configureClipboardHub({ historyLimit, recordHistory })` — las perillas de
  página. `recordHistory: false` apaga el registro entero: cuando el
  contenido del portapapeles es demasiado sensible para quedarse en memoria,
  no es decisión de cada escritor por separado.
  Un `historyLimit` de cero es el mismo interruptor global: un
  `record: true` por llamada no puede sortearlo.
- `subscribe(listener)` — notificado en cada escritura confirmada y en cada
  purga, para que un host exponga una interfaz de «qué se copió» sin polling.
- `clearHistory()` — descarta todas las entradas registradas.
- `writeClipboardText(text)` — la secuencia de escritura cruda, sin tocar el historial (exportada para pruebas y para el raro llamador que no lo necesita).
- `clipboardHubConfig()` — una vista de solo lectura de la configuración activa.

## Quién lo consume

- **Hosts Vue** — `useClipboard` / `useClipboardWithToast` delegan en el hub
  internamente; la superficie pública de los hooks no cambia, y los
  consumidores existentes heredan el historial y la escritura honesta sin
  editar una línea.
- **Consumidores fuera de Vue** — importan `getClipboardHub` directamente y
  obtienen la misma instancia que cada hook Vue de la página: un historial,
  una secuencia de escritura. (Los manejadores delegados al DOM del shell de
  documentación de lagrange llegan al mismo singleton a través del hook
  `useClipboardWithToast` — el hub lo respalda —; un host puede entrar por
  cualquiera de las dos puertas.)
- **Runtimes vanilla embebidos** (scripts inline incapaces de importar un
  bundle) — embeben la misma secuencia de escritura con el mismo contrato, y
  la divergencia queda documentada en ambos extremos (véase
  `src/comments/clipboard.ts` de lagrange).

## Qué no pertenece aquí

Un host que importa `navigator.clipboard.writeText` o
`document.execCommand("copy")` directamente es una bifurcación del camino de
escritura: reaprende las rarezas del navegador que el hub ya maneja, rodea el
historial y rearma el defecto de falso éxito con cada nuevo llamador. La
excepción es una frontera de host que no puede alcanzar el bundle de ningún
modo (el caso del runtime embebido de arriba) — y también esa copia el
contrato, a gritos.
