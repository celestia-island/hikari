---
title: AddTile Ajout
icon: square-dashed
component:
  layer: layer1
  group: buttons
  order: 50
  vue: HkAddTile
---

# AddTile Ajout

`HkAddTile` est la tuile en pointillés qui invite à une action — l'état vide d'une liste ou d'un panneau, la ligne « en ajouter un » à la fin d'une liste, la zone de dépôt pour des fichiers. C'est un seul élément à trois formes : le bloc centré (par défaut), la ligne allégée `compact`, et la zone `droppable` qui accepte aussi le glisser-déposer de fichiers.

- L'action principale d'une page est un [Button](./button.md) ou un [HkFab](./fab.md) ; la tuile d'ajout sert à faire croître le contenu déjà à l'écran.
- Pour un menu de plusieurs choses à ajouter, utilisez un bouton avec menu ; la tuile ne porte qu'une action.

## Importation

```tsx
import { HkAddTile } from "@celestia-island/hikari";
```

Ce composant est livré uniquement dans la bibliothèque Vue ; il n'a pas de miroir Rust.

## État vide

La tuile par défaut est un bloc centré — glyphe au-dessus du libellé — et toute la tuile est la cible de clic. `disabled` la désactive entièrement.

```hikari tsx
import { HkAddTile } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" };

export default () => (
  <div style={row}>
    <HkAddTile>Add your first source</HkAddTile>
    <HkAddTile disabled>Unavailable in read-only mode</HkAddTile>
  </div>
);
```

## Fin de liste

`compact` transforme la tuile en une ligne allégée alignée au début, qui se lit comme le dernier membre d'une liste plutôt que comme un bouton flottant en dessous.

```hikari tsx
import { HkAddTile } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const item: CSSProperties = { padding: "8px 12px", border: "1px solid #e4e4e7", borderRadius: "6px" };
const list: CSSProperties = { display: "flex", flexDirection: "column", gap: "8px", maxWidth: "360px" };

export default () => (
  <div style={list}>
    <div style={item}>Field: Title</div>
    <div style={item}>Field: Owner</div>
    <HkAddTile compact>Add another field</HkAddTile>
  </div>
);
```

## Interaction

`click` se déclenche depuis toute la tuile. L'exemple ajoute une ligne à chaque pression.

```hikari tsx
import { ref } from "vue";
import { HkAddTile } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const item: CSSProperties = { padding: "8px 12px", border: "1px solid #e4e4e7", borderRadius: "6px" };
const list: CSSProperties = { display: "flex", flexDirection: "column", gap: "8px", maxWidth: "360px" };

export default () => {
  const fields = ref(["Title", "Owner"]);
  return (
    <div style={list}>
      {fields.value.map((field, index) => (
        <div key={index} style={item}>
          Field: {field}
        </div>
      ))}
      <HkAddTile
        compact
        onClick={() => {
          fields.value.push(`Field ${fields.value.length + 1}`);
        }}
      >
        Add another field
      </HkAddTile>
    </div>
  );
};
```

## Zone de dépôt

`droppable` accepte les glissers de fichiers : la tuile prend un voile de survol pendant que des fichiers la survolent, et un dépôt comportant au moins un fichier émet `drop-files` avec le `File[]` et l'événement natif. Les dépôts d'autre chose que des fichiers sont ignorés, si bien que l'événement porte toujours au moins un fichier. L'hôte décide du sens des fichiers. Notez le nom du gestionnaire : l'événement est déclaré `drop-files`, donc en TSX son prop est `onDrop-files`.

```hikari tsx
import { ref } from "vue";
import { HkAddTile } from "@celestia-island/hikari";

export default () => {
  const names = ref<string[]>([]);
  return (
    <div>
      <HkAddTile
        droppable
        onDrop-files={(files) => {
          names.value = files.map((file) => file.name);
        }}
      >
        Drop files here, or click to browse
      </HkAddTile>
      <p>{names.value.length === 0 ? "No files yet." : `Dropped: ${names.value.join(", ")}`}</p>
    </div>
  );
};
```

<!-- api:start -->
## API

### Vue

**Propriétés**

| Nom | Type | Défaut | Obligatoire |
| --- | --- | --- | --- |
| `disabled` | `Boolean` | `false` | — |
| `droppable` | `Boolean` | `false` | — |
| `compact` | `Boolean` | `false` | — |
| `icon` | `[Object, Function] as PropType<Component>` | `undefined` | — |

**Événements**

| Événement | Argument |
| --- | --- |
| `click` | `MouseEvent` |
| `drop-files` | `File[], DragEvent` |

<!-- api:end -->

## Accessibilité

- La tuile est un vrai `<button type="button">` : elle est focalisable et réagit à Entrée et à Espace ; le libellé est son nom accessible.
- Une tuile désactivée refuse aussi bien les glissers que les clics — elle n'annule jamais `dragover`, si bien que le navigateur interdit le dépôt.
- `icon` prend un composant (style lucide) ; un slot `icon` remplace le glyphe par défaut par n'importe quel nœud affichable.

## Composants associés

- [Button](./button.md) — une action qui n'est pas liée à une liste.
- [HkFab](./fab.md) — l'action « créer » à l'échelle de la page.
