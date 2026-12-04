---
title: AuthSsoButton Botón de inicio de sesión SSO
icon: key-round
component:
  layer: layer1
  group: buttons
  order: 80
  vue: HkAuthSsoButton
---

# AuthSsoButton Botón de inicio de sesión SSO

`HkAuthSsoButton` es el botón de inicio de sesión de proveedor único para una pantalla de autenticación cuyo canal entero es una redirección: un mosaico cuadrado grande con la marca del proveedor y el nombre del proveedor a la vista debajo. El mosaico es el objetivo de clic; la etiqueta vive fuera de él para que el objetivo siga siendo un cuadrado limpio y el nombre siga siendo legible en reposo.

- Un formulario de inicio de sesión que se envía a su propio backend usa [HkAuthSubmitButton](./auth-submit-button.md).
- Cuando se ofrecen varios proveedores, renderice un botón por proveedor lado a lado: son independientes, no un grupo.

## Importación

```tsx
import { HkAuthSsoButton } from "@celestia-island/hikari";
```

Este componente solo se incluye en la biblioteca de Vue; no tiene espejo en Rust.

## Una marca de marca

`label` es obligatoria: es a la vez la leyenda y el nombre accesible del botón. `icon` es cualquier nodo renderizable: un SVG de marca, un `<img>`, un componente de icono. En JSX de Vue los atributos de un SVG se escriben en kebab case (`stroke-width`, no `strokeWidth`). El botón nunca habla con un backend y nunca construye una URL de OAuth: el consumidor posee la redirección y maneja `click`.

```hikari tsx
import { HkAuthSsoButton } from "@celestia-island/hikari";

const mark = (
  <svg viewBox="0 0 24 24" width="28" height="28" aria-hidden="true">
    <circle cx="12" cy="12" r="10" fill="#4f46e5" />
    <path
      d="M8 12.5l2.5 2.5L16 9.5"
      fill="none"
      stroke="#ffffff"
      stroke-width="2"
      stroke-linecap="round"
      stroke-linejoin="round"
    />
  </svg>
);

export default () => <HkAuthSsoButton label="Continue with Celestia" icon={mark} />;
```

## Reserva y estados

Sin `icon` el mosaico muestra la primera letra de la etiqueta. `loading` es el estado externo en curso: la redirección se inició y la página espera a que la navegación llegue. `disabled` es una protección extra; cualquiera de los dos deshabilita el mosaico.

```hikari tsx
import { HkAuthSsoButton } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "24px", alignItems: "flex-start" };

export default () => (
  <div style={row}>
    <HkAuthSsoButton label="Workspace" />
    <HkAuthSsoButton label="Passkey" loading />
    <HkAuthSsoButton label="Recovery code" disabled />
  </div>
);
```

## Interacción

`click` se dispara con una pulsación o con Enter / Espacio. El ejemplo cambia el mosaico a su estado en curso; un host real inicia la redirección en el mismo manejador.

```hikari tsx
import { ref } from "vue";
import { HkAuthSsoButton } from "@celestia-island/hikari";

const mark = (
  <svg viewBox="0 0 24 24" width="28" height="28" aria-hidden="true">
    <circle cx="12" cy="12" r="10" fill="#4f46e5" />
    <path
      d="M8 12.5l2.5 2.5L16 9.5"
      fill="none"
      stroke="#ffffff"
      stroke-width="2"
      stroke-linecap="round"
      stroke-linejoin="round"
    />
  </svg>
);

export default () => {
  const leaving = ref(false);
  return (
    <HkAuthSsoButton
      label="Continue with Celestia"
      icon={mark}
      loading={leaving.value}
      onClick={() => {
        leaving.value = true;
      }}
    />
  );
};
```

<!-- api:start -->
## API

### Vue

**Propiedades**

| Nombre | Tipo | Predeterminado | Obligatorio |
| --- | --- | --- | --- |
| `label` | `String` | — | ✓ |
| `icon` | `null` | `undefined` | — |
| `disabled` | `Boolean` | `false` | — |
| `loading` | `Boolean` | `false` | — |

**Eventos**

| Evento | Argumento |
| --- | --- |
| `click` | — |

<!-- api:end -->

## Accesibilidad

- El mosaico es un `<button type="button">` cuyo nombre accesible es `label`; el icono es decoración y debería llevar `aria-hidden`.
- La leyenda bajo el mosaico es un nodo de texto separado, no parte del botón, así que el nombre no se anuncia dos veces.
- Mientras `loading` o `disabled` está activo se fija el atributo nativo `disabled`.

## Componentes relacionados

- [HkAuthSubmitButton](./auth-submit-button.md) — el control de envío de un formulario de credenciales.
