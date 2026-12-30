# Cromo de página: la gramática de la barra de acciones

Las páginas de administración y consola comparten UN contrato de cabecera: la
página posee el grupo de acciones de la esquina superior derecha mediante
slots de propósito declarado, y es en ese grupo — no en el cuerpo de la
página — donde viven sus affordances principales.

## Los slots canónicos

Cada registro declara un PROPÓSITO; el grupo renderiza los slots canónicos por
rango, sin importar el orden en que las vistas se registran:

```text
[crear | principal][filtrar][buscar][ventana]
```

El slot de refrescar está RETIRADO (2026-12-03): ninguna página lleva ya botón
de refrescar, así que nada se renderiza en ese rango. Un registro que todavía
se llame Refresh es un resto — se renderiza en la zona personalizada.

Los registros cuyo propósito no es uno de los slots canónicos son
personalizados: se renderizan DESPUÉS de la zona canónica, compactados de
derecha a izquierda en orden de registro inverso — la zona canónica nunca se
mueve.

## La regla de creación

La acción de creación principal de una página — la que crea una nueva entidad
de primer nivel (un proveedor, un canal, un grupo, una regla de acceso, un
tema en la línea compartida) — es un **botón sólido y rotulado** (`HkButton`
`primary`, `sm`: glifo más y título visible) en el **borde izquierdo del grupo
de la esquina superior derecha**. Nunca es un icono más desnudo, ni tampoco un
botón independiente dentro del cuerpo de la página.

La rotulación visible es el nombre del botón, y sigue siendo el nombre
accesible de la forma replegada; la página sigue siendo dueña de su propio
diálogo de creación.

Por debajo de 640 px la etiqueta se repliega en cuadro de icono
(`collapseLabel`), y el nombre accesible conserva la misma cadena.

**Las adiciones en contexto quedan fuera de la barra de acciones de la página.** Un más que añade una fila a una
sublista dentro de un editor, diálogo, asistente o tarjeta («añadir una fila
de modelo», «añadir un miembro», «añadir un montaje») forma parte de la
gramática local, no de la acción de creación de la página. Su forma estándar es el verbo de añadido del encabezado de sección: un `HkSectionHeader`
sobre la lista con `add` — un botón icono más fantasma de 24 px en el borde final del título de la sección, cuyo nombre accesible por defecto es el título, que emite `add`. Cuando el disparador necesita más de lo que el verbo lleva (el `aria-haspopup` / `aria-expanded` de un menú anclado, un ancla de span), mantén el mismo botón estándar en la ranura `actions` y lleva esos atributos; nunca vuelvas a un botón etiquetado bajo la lista.

## La regla de acción principal

Cuando la entrada principal de una página NO es un crear — conecta, abre una
sesión, ejecuta algo — esa acción se registra en el slot **principal** (`primary`): un
botón sólido y con título (`HkButton`, `primary`, `sm`) con el glifo PROPIO de
la página, sentado en el borde izquierdo del grupo igual que un crear (es el
mismo asiento: «la entrada principal de la página»). El más es la forma
exclusiva de crear; una acción principal nunca lo toma prestado, y tampoco
vive en el cuerpo de la página.

Una página declara un crear O una principal, nunca ambas: las dos comparten
el rango 0, así que declarar las dos las renderiza lado a lado en orden de
registro. Las tarjetas del cuerpo de la página no son una excepción: una
página que declara una acción principal no deja que sus tarjetas declaren
un crear.

Implementación de referencia: `usePagePrimaryAction` (el título y el glifo son
funciones resueltas en cada renderizado de la cabecera; `disabled` /
`loading` / `title` llevan los veredictos de la página). `title` es el canal de motivo del botón HABILITADO: un control deshabilitado de forma nativa se traga su tooltip, así que una página que debe explicar un rechazo mantiene el botón habilitado, escribe el veredicto en `title` y lo anuncia con un toast al pulsar; `disabled` es para "nada que hacer ahora mismo". Por debajo de 640px
el título se pliega al cuadro del icono, igual que un crear.

## Mantenerse al día (sin botón de refrescar)

Ninguna página de la familia lleva ya botón de refrescar.

Una página de lista o un panel de control se mantiene al día solo: llama a
`useAutoRefresh` con `PAGE_POLL_INTERVAL_MS` (30 s), el valor por defecto de la
familia. El sondeo sigue la visibilidad de la pestaña — aparcado mientras la
pestaña está oculta, una sola pasada de puesta al día al volver — y un tick se
SALTA mientras la carga propia de la página está en `loading`, nunca se
apila encima. Una página de formulario, de ajustes o de edición **nunca
sondea**: un sondeo borraría lo que el operador está escribiendo. Esas páginas
releen tras una reconexión y tras sus propios guardados.

Un sondeo que falla, que agota su plazo o que reporta la señal de error de la
propia página pone **la luz de estado de la esquina inferior izquierda en
amarillo** — mientras el enlace mismo sigue en pie. El popover que abre nombra
qué dato va por detrás y cuándo se actualizó por última vez; al recuperarse, la
luz vuelve a verde sola, con un destello de recuperación. Clicar la luz amarilla
vuelve a lanzar al momento los canales de datos atrasados: el navegador nunca
necesita recargar la página.

## El centro del pie

Un **conmutador de sujeto** de nivel de página — un solo control segmentado, o
un desplegable cuando las opciones son abundantes — se entrega al slot central
del pie de la carcasa mediante `useActionBar().setFooterCenter`. Nunca es una
columna ni una lista puesta encima del contenido que luego vuelva a
renderizarlo.

El slot central de la cabecera sigue siendo de la maqueta (subvistas
hermanas): un conmutador de sujeto de nivel de página no se lo disputa.

En anchos de teléfono el control conserva su forma adaptativa
(`HkAdaptiveTabs`, o `HkSelect` con `sheetOnMobile`).

## Geometría

El grupo es una sola fila de cromo: cada botón de icono sigue la misma escala
de tamaños (`useChromeActionSize`), con glifos de 16 px. Un botón de tamaño
fijo entre vecinos de tamaño de escala se lee como otra familia — monta el
grupo con los helpers compartidos, nunca tamaños clavados a mano.

El botón rotulado de crear o de la acción principal queda a la altura de sus hermanos de icono — el
mismo peldaño de la escala (28 o 32 px) — con un glifo de 16 px.

El botón rotulado de crear o de la acción principal queda a la altura de sus hermanos de icono — el
mismo peldaño de la escala (28 o 32 px) — con un glifo de 16 px.

## Implementación de referencia

hikari suministra el cromo: la fila de acciones de `HkAdminHeader`,
`HkIconButton` y `useChromeActionSize`. Los anfitriones se registran mediante
el par de composables `provideActionBar` / `useActionBar`, que renderiza los
slots de arriba; es la implementación de referencia de esta gramática.

## Replegado móvil

Un grupo de botones anclado en el slot central del encabezado o del pie
se replega en ventanas de anchura telefónica (<768, `useBreakpoint().isMobile`
— el umbral de la familia sheet): la tira se convierte en un disparador
tipo selector que nombra el elemento ACTIVO, y sus opciones abren como
hoja inferior (`HkSelectPanel` con `sheetOnMobile`). Un único contrato
de valor gobierna ambas formas — los enlaces profundos `?tab=` sobreviven
al punto de ruptura. `HkAdaptiveTabs` es la implementación por defecto;
los conmutadores de listas de proyectos dinámicas con filas propias (el selector de
plataforma) son el caso especial exento, no el modelo a copiar.

## Hojas de selector y búsqueda fijada

Una superficie desplegable (`HkSelectPanel`, bajo `HkSelect` / `HkMenu` / los
selectores con pastilla) tiene dos bandas de contenido, y a qué banda
pertenece cada cosa no se negocia:

- **`default` se desplaza.** Filas, tarjetas, catálogos — todo lo que puede
  superar la superficie.
- **`pinnedHeader` no se desplaza.** El cromo que debe seguir al alcance
  mientras la lista se desplaza: primero, el campo de filtrado en vivo. Se
  pinta fuera de la zona de desplazamiento en ambas formas — una banda bajo
  la fila de título de la hoja en el teléfono, la cabeza de la columna del
  popout en escritorio (cuyo cuerpo aloja entonces la única barra de
  desplazamiento). Un campo de búsqueda dentro del contenido desplazable se
  va con el primer gesto; es un defecto, no una elección de estilo
  (2026-11-27).

Las hojas de teléfono de la familia selector/menú se ajustan a su contenido
hasta el **80 % de la vista**; el contenido más largo se desplaza dentro. Un
tope ajustado para el popout de escritorio (`maxHeight`, p. ej.
`min(18rem, 45dvh)`) nunca llega a la hoja. La hoja también corta la
encadenación del desplazamiento: un gesto en el tirador, la fila de título o
la banda fijada nunca arrastra la página de atrás.

## Movimiento de listas

Siempre que cambien los elementos de una lista — añadidos, quitados,
reordenados — el desplazamiento pasa por `HkListTransition` de hikari (un
`TransitionGroup` con clave cuyo FLIP se informa al bus de animación del
runtime), nunca un tween hecho a mano. Un solo valor por defecto para toda
superficie con forma de lista (filas, tarjetas, cascadas): la pista de
movimiento dura 0,3 s, la entrada y la salida 0,15 s cada una y empiezan a la
vez que el movimiento. El anfitrión personaliza con las props `duration` /
`enterDuration` / `leaveDuration` (tiempos CSS; un `duration` solo deriva
las dos mitades). `surface` es la única excepción (las filas que son
ventanas conservan los tiempos de entrada/salida de la familia ventana).

Dos reglas permanentes para el anfitrión: una lista que vive directamente dentro de un viewport de desplazamiento mantiene `move` apagado (el fantasma saliente se fija al ancestro posicionado más cercano, y un scrollport no es la caja visual de la lista); y una fila de lista nunca lleva `transition: all` — las pistas del primitivo se hacen cargo del `transition` de la fila durante la duración de una sola coreografía, y una pista `all` perdería su cara de hover en esa ventana.

Un selector múltiple (`HkAffixPicker` en modo `multi`, `layout="rows"`) no
construye nada delante de la búsqueda para su selección: las filas marcadas
llevan la marca de verificación inicial y flotan arriba en orden de catálogo
tras un separador; un toque alterna la fila y ésta se desliza hacia o desde
su hueco. `layout="tags"` es la forma de editor de valores (un valor escrito
por entrada) y conserva la lista de pastillas sobre la búsqueda.

## Texto de las esquinas del pie

El texto en cualquiera de las seis esquinas de cabecera/pie (izquierda/centro/
derecha ×2) va a través de `HkCornerText` de hikari: una instancia = una vía de
texto para una esquina.

- `align` elige la esquina: `start` (esquinas izquierdas) / `center` (vía
  central) / `end` (esquinas derechas); las líneas envueltas se pegan al mismo
  borde — una vía de esquina derecha sigue alineada a la derecha tras el salto.
- Las entradas son átomos `nowrap`: la vía salta de línea ENTRE entradas,
  nunca dentro de una (un número de registro no debe cortarse a mitad).
- Por defecto, tinta cromo atenuada (`text-2xs` + opacidad 0.6); `muted: false`
  restaura la tinta completa.
- Varias líneas en una esquina (línea de identidad sobre la línea de
  registros): apilar instancias verticalmente — la banda de estado fija de
  3rem contiene dos líneas text-2xs.
- Una entrada de `items` es `{ key, text, href? }`: `key` es la identidad estable
  que usa el renderizador de lista, `text` es el texto visible (un número de
  registro, un nombre de sistema, …) y `href` es opcional — si se omite, la
  entrada se dibuja como un `<span>` simple; si se da, como un enlace.
- La entrada con `href` siempre abre en una pestaña nueva: `target="_blank"` más
  `rel="noopener noreferrer"` (el mismo contrato que el número de registro — un
  sitio ajeno nunca debe tener un asa sobre la ventana de la página de acceso).
  Eso es el comportamiento del componente: el anfitrión no debe envolver las
  entradas en su propio `<a>`.
- Las entradas-enlace (registros) usan `items` + `as="nav"` + `ariaLabel`; el
  contenido libre (chip de estado) va por el slot por defecto, tras `items`.

Los anfitriones no deben escribir a mano vías apretadas con
`flex-wrap: nowrap` ni dejar que el texto pinte fuera de una banda de altura
fija. Implementación de referencia: `HkCornerText`.

## Desbordamiento del clúster de acciones

Cuando el clúster de acciones de arriba a la derecha superaría su ala de la cabecera equilibrada compartida (dos alas `1fr` iguales, con min-content como suelo, alrededor de una columna central reducible), las acciones finales se pliegan en UN disparador de desbordamiento «…» en lugar de empujar la ranura central fuera del centro. `useActionCluster` mide las pistas de la cuadrícula resueltas: pliega desde el final del clúster hasta que la pista final no sea más ancha que la inicial (un pliegue que no estrecha la pista se revierte) y lo despliega cuando vuelve el espacio: no es una regla solo para móviles; cualquier ancho congestionado se pliega.

Las filas del menú de desbordamiento llevan el glifo propio de la acción cuando el disparador lo expone (su propia prop / slot de icono o una prop `icon` con valor de componente) y la misma etiqueta localizada que ya usa su tooltip / aria-label (una acción sin etiqueta nunca se pliega). En escritorio el menú se abre como el popout anclado habitual junto al disparador; en anchos de teléfono se abre como hoja inferior (la familia sheet de `HkMenu`). El orden del menú es el orden de plegado, así que la acción más a la derecha de la cabecera se lee primero. La acción de crear / principal de la página es la última en plegarse. El chrome fijo nunca se pliega — «fijo» es una POSICIÓN, no una lista: los VNodes de acción SIN etiqueta al final (la campana de notificaciones, el clúster de ajustes que un host pasa al final de `actions`), la parada de emergencia y la ranura de tema quedan fuera de la lista plegable porque un VNode sin etiqueta no puede nombrar una fila de menú; un VNode CON etiqueta pasado en `actions` es por contrato una acción de página y puede plegarse.

Implementación de referencia: `useActionCluster` + `actionClusterItemFromVNode` (HkAdminHeader lo usa directamente; los hosts con su propia cabecera pasan sus VNodes de acción y colocan `renderOverflow()` tras los elementos visibles).
