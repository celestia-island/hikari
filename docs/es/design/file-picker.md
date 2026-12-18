# El selector de archivos: una sola superficie para la familia

La familia del selector de archivos tiene UNA sola superficie de navegación: `HkFilePicker`.
El host suministra un `RemoteFsAdapter` y todo el navegador — al estilo de un gestor de archivos
del sistema — se renderiza en el lenguaje de UI del propio hikari: la barra de migas de pan, las
chips de enlaces rápidos, la barra de herramientas de portapapeles/renombrar sobre la tira de
botones de icono estándar, el conmutador lista/cuadrícula segmentado y las acciones del pie.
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

## Lista y cuadrícula: la gramática segmentada

El conmutador de diseño es el control segmentado estándar (HkTabs, `variant="segmented"`) — la
misma familia de componentes que el grupo de modo de color del panel de tema. El modo de vista
es controlado o no controlado: el host puede poseer `viewMode` o simplemente escuchar
`update:viewMode` y persistir la preferencia.

## La escalera discreta de tamaño de cuadrícula

Cuando la CUADRÍCULA está activa, la opción de cuadrícula lleva una acción ⋯ más revelada al
hover, exactamente como la opción AUTO del panel de tema. La acción abre un popover real (una
hoja inferior en móviles) que alberga un slider que conduce el tamaño de cuadrícula por una
escalera DISCRETA — nunca un valor de píxeles arbitrario:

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

Cerrar el popover, volver a lista o cerrar el diálogo desmonta la superficie a través del gestor
de popups — ningún popover huérfano sobrevive a su ancla.

## El contrato en una línea

El host conecta un adaptador y (opcionalmente) persiste dos preferencias — el modo de vista y la
parada de tamaño de cuadrícula; hikari posee todo lo demás.