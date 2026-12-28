# El selector de archivos: una sola superficie para la familia

La familia del selector de archivos tiene UNA sola superficie de navegación: `HkFilePicker`.
El host suministra un `RemoteFsAdapter` y todo el navegador — al estilo de un gestor de archivos
del sistema — se renderiza en el lenguaje de UI del propio hikari: la barra de migas de pan, las
chips de enlaces rápidos, la barra de herramientas de portapapeles/renombrar sobre la tira de
botones de icono estándar, el conmutador lista/cuadrícula de solo iconos y las acciones del pie.
Ningún select, botón, slider o input nativo del host aparece dentro de la superficie.

## La frontera del adaptador

El componente es agnóstico del transporte: `adapter.list(path)` es el único método requerido;
`mkdir` / `rename` / `copy` / `move` son opcionales. Cada operación de la barra de herramientas
sin su manejador se oculta o se desactiva — un host de solo lectura obtiene un navegador de solo
lectura. Nada en la superficie va a buscar datos por otro camino: el adaptador es la ÚNICA
fuente de datos.

`HkFileBrowserDialog` es la exportación de compatibilidad del mismo componente: cada prop,
evento y slot del antiguo diálogo sigue funcionando sin cambios, y el código nuevo importa
`HkFilePicker`. `HkFilePickerField` monta el componente canónico para su backend `remote`.

## Lista y cuadrícula: el conmutador de solo iconos

El conmutador de diseño es el selector estándar de solo iconos (HkIconButtonGroup, modo
single): dos glifos cuyo nombre llevan tooltips al hover en lugar de etiquetas de texto
visibles (decisión 2026-12-28). El modo de vista es controlado o no controlado: el host puede
poseer `viewMode` o simplemente escuchar `update:viewMode` y persistir la preferencia.

El encabezado de la lista se fija: al desplazar un directorio largo, el encabezado
Nombre/Tamaño/Modificado sigue visible — viaja con el contrato compartido de scroll-pin, y la
lista solo recorta sus esquinas sin volverse un contenedor de scroll (informe 2026-12-28: una
lista con `overflow: hidden` atrapaba el fijado en una caja que nunca se desplaza, y el
encabezado se iba con el contenido).

## La escalera discreta de tamaño de cuadrícula

A la derecha del conmutador de diseño hay un botón ⋯ persistente — FUERA del grupo, así el
grupo nunca se redistribuye bajo el puntero (decisión 2026-12-27; sustituyó a la acción ⋯
revelada al hover adjunta a la opción de cuadrícula, que deformaba el grupo al hover). El botón
es pulsable en AMBAS vistas (decisión 2026-12-28): en lista edita el tamaño que la cuadrícula
usará al volver. Abre un popover real (una hoja inferior en móviles) que alberga un slider que
conduce el tamaño de cuadrícula por una escalera DISCRETA — nunca un valor de píxeles
arbitrario:

```text
small → medium → large → xlarge   (FILE_PICKER_GRID_SIZES)
```

El slider se indexa en esa escalera (min = 0, max = paradas − 1, step = 1, un tick por parada):
cada valor emitido es una parada válida, y el componente informa del NOMBRE de la parada vía
`update:gridSize` para que el host la persista. La parada elegida aterriza como
`data-grid-size` en la raíz de la superficie; la hoja de estilos la resuelve en tres propiedades
personalizadas de tokens de diseño (ancho de mosaico, alto de mosaico, escala de icono). La
gramática de columnas sigue siendo un auto-fill responsive: ninguna parada puede desbordar el
marco móvil más estrecho.

Cerrar el popover o cerrar el diálogo desmonta la superficie a través del gestor de popups —
ningún popover huérfano sobrevive a su ancla. El ancla del ⋯ persiste en ambas vistas: un
cambio de vista impulsado por el host conserva un popover abierto, mientras que pulsar el
propio conmutador lo cierra por el contrato estándar de clic externo — ⋯ lo reabre en la
nueva vista.

## El contrato en una línea

El host conecta un adaptador y (opcionalmente) persiste dos preferencias — el modo de vista y la
parada de tamaño de cuadrícula; hikari posee todo lo demás.