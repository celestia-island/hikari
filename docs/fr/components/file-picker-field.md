---
title: File Picker Field Champ de sélection de fichier
icon: folder-open
component:
  layer: layer2
  group: fields
  order: 80
  vue: HkFilePickerField
  rust: FilePickerField
---

# File Picker Field Champ de sélection de fichier

`HkFilePickerField` est le frère à valeur de chemin de [HkFileField](./file-field.md) : une pastille de dossier, un champ de texte modifiable, et un bouton Parcourir épinglé au bord droit dans une même boîte bordée, avec une légende au-dessus et une ligne de message en dessous. Là où le champ fichier renvoie des entrées, celui-ci tient une **chaîne de chemin** que l'opérateur peut aussi taper à la main.

- Utilisez-le quand la valeur est un emplacement, pas une charge utile : une racine d'espace de travail, un répertoire d'export, un chemin de fichier de configuration.
- Le champ n'ouvre jamais un sélecteur lui-même côté Vue — il demande au backend de le faire. Trois backends sont adressables par `backend` : `hook` (l'hôte résout un chemin), `remote` (le [HkFileBrowserDialog](./file-browser-dialog.md) embarqué par-dessus un adaptateur) et `native` (les sélecteurs FS Access du navigateur). `auto`, la valeur par défaut, résout hook → remote → native depuis les props présents.
- Pour une vraie sélection de fichier avec des objets de fichier, utilisez [HkFileField](./file-field.md) ; pour le dialogue seul, [HkFileBrowserDialog](./file-browser-dialog.md).

## Importation

```tsx
import { HkFilePickerField } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // FilePickerField
use hikari_components::prelude::*; // rsx!, VNode, EventHandler
```

La forme Rust est une fonction ordinaire, `FilePickerField(FilePickerFieldProps { … })`. Chaque prop peut être omise dans `rsx!`. `[D]` Le miroir replie les trois backends en un seul canal de demande : `backend` n'est pas miré du tout, parce que chaque backend a besoin de quelque chose que cet hôte ne peut pas faire (attendre une promesse d'hôte, monter un adaptateur asynchrone, appeler l'API FS Access). Ce qui reste est le même DOM — une pression qui demande à l'hôte d'ouvrir le sélecteur qu'il a — et `directory` survit parce qu'il choisit encore le texte du substitut et dit à l'hôte quel genre de cible il veut.

## Cibles de répertoire et le chemin tapé

`directory` vaut `true` par défaut, et il décide de deux choses : le texte du substitut (« Choose a folder… » contre « Choose a file… »), et, dans le backend distant de Vue, le `pickDirectory` du dialogue. Le champ lui-même est du texte libre avec `spellcheck="false"` ; chaque frappe émet toute la valeur. `mono` vaut `true` par défaut et ne publie qu'un marqueur sur la boîte (`.hk-file-picker-box[data-mono]`), que la feuille partagée utilise pour la face monospace — les chemins sont du code, donc c'est actif sauf si vous le coupez.

```hikari tsx
import { HkFilePickerField } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const root = ref("/srv/data/atlas");
const cover = ref("cover.webp");
const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "420px" };

export default () => (
  <div style={column}>
    <HkFilePickerField
      label="Data root"
      modelValue={root.value}
      hint="Projects are created under this folder."
      onUpdate:modelValue={(value: string) => { root.value = value; }}
    />
    <HkFilePickerField
      label="Cover image"
      modelValue={cover.value}
      directory={false}
      placeholder="Pick the tile art"
      onUpdate:modelValue={(value: string) => { cover.value = value; }}
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:420px",
        FilePickerField {
            model_value: "/srv/data/atlas".to_string(),
            id: Some("root-path".to_string()),
            label: Some("Data root".to_string()),
            hint: Some("Projects are created under this folder.".to_string()),
        }
        FilePickerField {
            model_value: "cover.webp".to_string(),
            directory: false,
            id: Some("cover-file".to_string()),
            label: Some("Cover image".to_string()),
            placeholder: Some("Pick the tile art".to_string()),
        }
    }
}
```

La carte Rust est une image fixe : les deux champs montrent leur `model_value`, la copie de dossier est sur le premier, et le substitut personnalisé du second l'emporte sur la copie. Notez les boutons Parcourir : le miroir en désactive un dès qu'aucun gestionnaire `on_browse` n'est câblé, et aucun champ de cette barrière n'en câble un, donc les deux se rendent désactivés là. C'est la barrière documentée — le bouton s'arme une fois que l'hôte a quelque chose à ouvrir.

## Backends, la barrière de Parcourir et le dialogue

En Vue, la pression sur parcourir exécute le backend résolu : `hook` attend votre `pick()` et réécrit la chaîne résolue si elle est vraie ; `remote` ouvre [HkFileBrowserDialog](./file-browser-dialog.md) et écrit le `path` de l'entrée confirmée ; `native` appelle `showDirectoryPicker` / `showOpenFilePicker` et ne peut lire que le nom de feuille du descripteur — très bien pour une cible relative, inutile pour une cible absolue, et c'est pourquoi les installateurs utilisent le hook. Un sélecteur natif écarté est avalé en silence.

Le bouton Parcourir est désactivé tant que le champ est désactivé **ou** que le backend résolu ne peut pas s'exécuter (`canBrowse`) : le hook sans `pick`, le backend distant sans `adapter`. Le miroir garde exactement cette barrière, `on_browse` tenant lieu de « a un backend ».

```hikari tsx
import { HkFilePickerField } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "420px" };

export default () => (
  <div style={column}>
    <HkFilePickerField
      label="Export folder"
      modelValue="/srv/exports/2026-12"
      directory
      onUpdate:modelValue={() => {}}
    />
    <HkFilePickerField
      label="Manifest"
      modelValue="auto"
      directory={false}
      error="Point at a real file before saving."
      onUpdate:modelValue={() => {}}
    />
    <HkFilePickerField label="Locked by policy" modelValue="/var/lib/atlas" disabled mono={false} onUpdate:modelValue={() => {}} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:420px",
        FilePickerField {
            model_value: "/srv/exports/2026-12".to_string(),
            id: Some("export-folder".to_string()),
            label: Some("Export folder".to_string()),
            on_browse: Some(EventHandler::new(|_: ()| {})),
        }
        FilePickerField {
            model_value: "auto".to_string(),
            directory: false,
            id: Some("manifest".to_string()),
            label: Some("Manifest".to_string()),
            error: Some("Point at a real file before saving.".to_string()),
        }
        FilePickerField {
            model_value: "/var/lib/atlas".to_string(),
            disabled: true,
            mono: false,
            id: Some("locked".to_string()),
            label: Some("Locked by policy".to_string()),
        }
    }
}
```

Le premier champ Rust est le seul dont le bouton Parcourir se rend armé — c'est le seul avec `on_browse`. Les deux autres sont désactivés pour les deux raisons différentes que la barrière peut avoir : un canal manquant et un champ désactivé.

## Interaction

Taper et parcourir finissent dans le même prop. La carte Vue garde le chemin dans une `ref` ; le hook `pick` ci-dessous tient lieu d'un vrai dialogue d'hôte, si bien que presser Parcourir écrit un chemin directement dans le champ sans aucun dialogue propre au composant.

```hikari tsx
import { HkFilePickerField } from "@celestia-island/hikari";
import { ref } from "vue";

const path = ref("/srv/data/atlas");

const pick = (): Promise<string | null> =>
  Promise.resolve("/srv/data/atlas/_incoming");

export default () => (
  <div style={{ display: "grid", gap: "12px", maxWidth: "420px" }}>
    <HkFilePickerField
      label="Destination"
      modelValue={path.value}
      backend="hook"
      pick={pick}
      onUpdate:modelValue={(value: string) => { path.value = value; }}
    />
    <p style={{ margin: 0, fontSize: "12px" }}>Value: {path.value || "empty"}</p>
  </div>
);
```

Le canal Rust est les deux mêmes écritures : `oninput` porte tout le texte du champ, `on_browse` rapporte la pression, et l'hôte ouvre son sélecteur et réécrit la réponse par `model_value`. Rien dans le miroir ne détient un chemin.

## Accessibilité

- La légende est un vrai `<label>` pointant vers l'input : Vue génère l'identifiant par `useId()` quand `id` est omis. `[D]` Le miroir n'écrit `for` que quand vous passez `id`, donc passez-en un chaque fois que la légende doit être liée par programme.
- La pastille de dossier est une décoration `aria-hidden="true"` — elle répète ce que disent déjà la légende et le substitut, et le nom du champ vient encore du libellé.
- Le bouton Parcourir est le bouton standard de la crate (ghost, petit) rendant le texte i18n `hikari::filePicker.browse` (« Browse… »), si bien que c'est un contrôle atteignable au clavier dans l'ordre de tabulation juste après l'input ; son état désactivé dit à un utilisateur de lecteur d'écran qu'aucun sélecteur n'est disponible.
- `error` et `hint` partagent une classe de paragraphe ; la variante d'erreur est celle qui porte `data-error`. Ni l'une ni l'autre n'est une région live — câblez votre propre `aria-describedby` si le message doit être annoncé au changement.
- L'input garde `spellcheck="false"`, ce qui empêche les navigateurs de souligner en rouge des chemins qui ne sont pas des mots.

## Composants associés

- [HkFileField](./file-field.md) — le frère à valeur d'entrée : des objets de fichier au lieu d'une chaîne de chemin.
- [HkFileBrowserDialog](./file-browser-dialog.md) — la surface de navigation distante que monte le backend `remote`.
- [File Upload (legacy)](./file-upload.md) — l'ancienne zone de dépôt en pointillés Rust autour d'un input fichier natif.
- [HkInput](./input.md) — le champ textuel simple quand aucune pastille ni bouton Parcourir n'est nécessaire.
- [HkSliderField](./slider-field.md) — la ligne encadrée avec un contrôle vivant dedans, pour une valeur qui est un nombre plutôt qu'un chemin.

<!-- api:start -->
## API

### Vue

**Propriétés**

| Nom | Type | Défaut | Obligatoire |
| --- | --- | --- | --- |
| `modelValue` | `String` | `""` | — |
| `backend` | `String as () => FilePickerBackend` | `"auto"` | — |
| `directory` | `Boolean` | `true` | — |
| `pick` | `Function as PropType<FilePickerHook>` | `undefined` | — |
| `adapter` | `Object as () => RemoteFsAdapter` | `undefined` | — |
| `quickLinks` | `Array as () => FileQuickLink[]` | `() => []` | — |
| `initialPath` | `String` | `"/"` | — |
| `dialogTitle` | `String` | `undefined` | — |
| `label` | `String` | `undefined` | — |
| `placeholder` | `String` | `undefined` | — |
| `hint` | `String` | `undefined` | — |
| `error` | `String` | `undefined` | — |
| `disabled` | `Boolean` | `false` | — |
| `mono` | `Boolean` | `true` | — |
| `id` | `String` | `undefined` | — |

**Événements**

| Événement | Argument |
| --- | --- |
| `update:modelValue` | `string` |

### Rust

**Propriétés** — `FilePickerField`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `model_value` | `String` | `""` | The current path (Vue: `modelValue`, default `""`). |
| `directory` | `bool` | `true` | Directory target (Vue default `true`): picks the placeholder copy and is the host's `pick_directory` hint for its own dialog. |
| `label` | `Option<String>` | `None` | Caption above the box (Vue: `label`). |
| `placeholder` | `Option<String>` | `None` | Input placeholder; falls back to the localized default. |
| `hint` | `Option<String>` | `None` | Secondary message line, shown only without an error. |
| `error` | `Option<String>` | `None` | Error ink + message line; wins over `hint`. |
| `disabled` | `bool` | `false` | — |
| `mono` | `bool` | `true` | Render the path in the mono face (Vue: `mono`, default `true`). |
| `id` | `Option<String>` | `None` | Input id and the caption's `for` target (Vue generates one). |
| `oninput` | `Option<EventHandler<String>>` | `None` | Fires with the new path text as the operator types (Vue: `update:modelValue`, which reads `target.value` — the convention the crate's other field mirrors use). |
| `on_browse` | `Option<EventHandler<()>>` | `None` | Fires on a Browse press: the host opens its picker / mounts the browser dialog (see the header delta). |

<!-- api:end -->
- [HkSliderField](./slider-field.md) — une page sœur de la famille des champs à la même surface à deux faces.
