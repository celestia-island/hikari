---
title: Téléversement de fichier
icon: upload
component:
  layer: layer2
  group: fields
  order: 100
  vue: HkFileUpload
  rust: FileUpload
---

# File Upload

`HkFileUpload` en Vue et `FileUpload` en Rust sont le même composant : une boîte en pointillés autour d'un `<input type="file">` natif transparent, avec un glyphe de téléversement, une ligne de texte et une liste facultative des noms choisis. La boîte est la zone de frappe, l'input en dessous est le contrôle, et le seul comportement que l'une ou l'autre moitié possède est le chemin de changement — une pression ouvre le sélecteur du navigateur et les noms rapportés reviennent comme la valeur brute de l'input, découpée sur les virgules. Les deux moitiés prennent les mêmes neuf champs, et les deux ne gèrent délibérément **pas** de dépôt (voir « État, et le dépôt qui a été retiré »).

- Quand la boîte doit se comporter comme un champ — une légende, une ligne de message, un bouton d'effacement, des noms de feuille récupérés depuis le faux chemin du sélecteur — recourez à [HkFileField](./file-field.md) ; il couvre le même input avec un vrai habillage de champ dans les deux moitiés.
- Quand la valeur est une chaîne de chemin plutôt qu'un fichier, utilisez [HkFilePickerField](./file-picker-field.md).
- Quand le fichier vit sur un système de fichiers distant, utilisez [HkFileBrowserDialog](./file-browser-dialog.md).

## Importation

```tsx
import { HkFileUpload } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // FileUpload, FileUploadStatus
use hikari_components::prelude::*; // FileUploadProps, rsx!, VNode, EventHandler
```

La forme Rust est une fonction ordinaire, `FileUpload(FileUploadProps { … })`, et chaque champ peut être omis dans `rsx!`. Elle ne prend ni `id`, ni `label`, ni ligne de message — le texte dans la boîte est `uploadText` / `upload_text`, et les seuls canaux de rapport sont `onFiles` / `on_files` et l'`onError` / `on_error` déclaré mais inutilisé. La graphie de Vue est la forme camel des champs Rust : `maxSize`, `showPreview`, `uploadText`, `onFiles`, `onError`.

## La boîte, l'enveloppe et le texte

La boîte est `.hk-file-upload` (une bordure en pointillés de 2 px, 2 rem de marge intérieure, contenu centré) dans une `.hk-file-upload-wrapper` qui prend toute la largeur. `class` et `style` atterrissent sur cette **enveloppe**, pas sur la boîte en pointillés, donc un habillage d'hôte atteint la boîte par un sélecteur descendant. À l'intérieur se trouvent le glyphe de téléversement, la ligne `uploadText`, et — tant que `showPreview` est actif et que des noms ont été enregistrés — une ligne `.hk-file-upload-file` par nom.

`accept` est une chaîne ordinaire transmise directement à l'input natif (vide par défaut, donc aucun filtre — il n'y a de validation dans aucune des deux moitiés), et `multiple` est transmis à l'input. `maxSize` (10 Mo par défaut) est déclaré dans les deux moitiés et **jamais comparé** : rien dans l'un ou l'autre composant ne mesure un fichier, donc un hôte qui a besoin d'une limite la vérifie dans son propre gestionnaire `onFiles`.

Le texte par défaut est le littéral anglais de la crate elle-même des deux côtés (`"Click or drag file to upload"`), et non une clé de catalogue — c'est donc à l'appelant de passer un `uploadText` traduit, et à lui de juger si la phrase doit promettre un dépôt.

```hikari tsx
import { HkFileUpload } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "12px", maxWidth: "420px" };

export default () => (
  <div style={frame}>
    <HkFileUpload accept=".csv,.json" multiple uploadText="Click or drag a CSV export" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;max-width:420px",
        FileUpload {
            accept: ".csv,.json".to_string(),
            multiple: true,
            upload_text: "Click or drag a CSV export".to_string(),
        }
    }
}
```

La carte est une image fixe, donc la liste d'aperçu est absente : les noms sont enregistrés par le gestionnaire de changement, et une capture n'en exécute jamais.

## Le chemin de changement et la liste d'aperçu

L'input transparent couvre la boîte — positionné en absolu, `opacity: 0`, `cursor: pointer` — et la zone visible en dessous est en `pointer-events: none`, donc une pression n'importe où sur la boîte atterrit sur l'input et ouvre le sélecteur. Quand la valeur arrive, les deux moitiés font la même chose : découper sur les virgules, rogner chaque partie, écarter les vides, stocker la liste, la rapporter par `onFiles` / `on_files`, et poser l'état à `Success`. Une valeur vide sort tôt — rien n'est enregistré, rien n'est rapporté.

Les chaînes rapportées sont exactement ce que contenait la `value` de l'input : le faux chemin du navigateur (`C:\fakepath\\…` sur certaines plateformes, un nom préfixé par le répertoire sur d'autres), pas des noms de feuille. Un hôte qui n'a besoin que des noms devrait les analyser, ce que [HkFileField](./file-field.md) fait pour vous.

```hikari tsx
import { HkFileUpload } from "@celestia-island/hikari";
import { ref, type CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "8px", maxWidth: "420px" };
const readout: CSSProperties = { margin: 0, fontSize: "12px", opacity: 0.7 };

export default {
  setup() {
    const reported = ref<string[]>([]);

    return () => (
      <div style={frame}>
        <HkFileUpload
          multiple
          onFiles={(files: string[]) => {
            reported.value = files;
          }}
        />
        <p style={readout}>Reported: {reported.value.length}</p>
      </div>
    );
  },
};
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:8px;max-width:420px",
        FileUpload {
            multiple: true,
            on_files: Some(EventHandler::new(|files: Vec<String>| {
                let _ = files;
            })),
        }
        p { style: "margin:0;font-size:12px;opacity:0.7", "Reported: 0" }
    }
}
```

La moitié Rust est une capture, donc le gestionnaire est déclaré et jamais appelé ; la moitié Vue est vivante et la lecture bouge quand un fichier est choisi.

## État, et le dépôt qui a été retiré

`FileUploadStatus` a cinq variantes — `Idle` (par défaut), `Dragging`, `Uploading`, `Success` et `Error` — et chacune correspond à une classe modificatrice sur la boîte (`.hk-file-upload-dragging`, `-uploading`, `-success`, `-error`). Une seule est jamais écrite par l'un ou l'autre composant : un changement non vide pose `Success`. `Dragging`, `Uploading`, `Error` et `onError` / `on_error` sont de la surface déclarée qu'**aucun chemin de code n'écrit** — et aucun prop n'expose l'état : le fanion est privé dans les deux moitiés, si bien qu'un hôte ne peut pas piloter ces états par la surface déclarée du tout. Les variantes et les classes modificatrices restent là pour leur forme stable. Traitez-les comme inatteignables tant que quelque chose d'autre ne les pose pas.

La moitié dépôt est délibérément absente dans les deux moitiés, et le raisonnement vaut d'être connu parce que le texte la promet encore. La boîte liait autrefois `dragover` / `dragleave` / `drop`, mais la colle du navigateur route chaque événement `drag*` par un canal générique dont la charge utile ne porte que la chaîne de type : les gestionnaires typés ne s'exécutaient jamais, et `DataTransfer.files` — la seule source des noms déposés — n'est pas du tout sur ce canal. Restaurer la seule mise en avant a été rejeté, parce qu'une zone qui invite à un dépôt qu'elle ne peut pas honorer annonce une affordance que le composant ne peut pas satisfaire, et accepter le dépôt voudrait dire avaler le défaut propre au navigateur (naviguer vers le fichier déposé) pour écarter silencieusement le fichier de l'utilisateur. Choisir des fichiers fonctionne encore : l'événement `change` de l'input est un canal typé.

```hikari tsx
import { HkFileUpload } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "12px", maxWidth: "420px" };

export default () => (
  <div style={frame}>
    <HkFileUpload showPreview={false} uploadText="Choose the signed pages" />
    <HkFileUpload uploadText="Attach the manifest" showPreview />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;max-width:420px",
        FileUpload {
            upload_text: "Choose the signed pages".to_string(),
            show_preview: false,
        }
        FileUpload {
            upload_text: "Attach the manifest".to_string(),
            show_preview: true,
        }
    }
}
```

Avec `showPreview: false`, la boîte ne garde que le glyphe et la ligne, ce qui est la forme à utiliser quand la liste vit hors du composant.

## Accessibilité

- Le `<input type="file">` natif est l'élément interactif : il couvre la boîte à `opacity: 0`, donc il est atteignable à la tabulation, à Entrée et à Espace avec la sémantique de sélecteur de fichiers du navigateur.
- Il n'y a aucun élément `label`, aucune légende et aucun `aria-label` dans le balisage de l'une ou l'autre moitié. Le texte visible est un `<p>` hors de l'input, donc les technologies d'assistance n'obtiennent **aucun nom** pour le contrôle — associez la boîte à votre propre `<label for>` visible ou à un `aria-label`.
- La zone couverte est en `pointer-events: none`, ce qui garde la pression sur l'input ; le glyphe et le texte ne sont donc pas des cibles séparées.
- Le glyphe est décoratif : la moitié Vue le marque `aria-hidden="true"`, la moitié Rust passe la même classe et la même taille à `Icon` sans libellé. Les lignes d'aperçu sont de simples `div` sans sémantique de liste.
- Le texte par défaut promet un dépôt que le composant ne gère pas. C'est un problème de formulation autant que de comportement : passez votre propre `uploadText` si la promesse compte.
- Il n'y a aucune annonce d'erreur, d'indication ni d'occupation : `onError`, les variantes `Uploading` et `Error` sont inatteignables, et rien n'écrit d'`aria-live`.

<!-- api:start -->
## API

### Vue

**Propriétés**

| Nom | Type | Défaut | Obligatoire |
| --- | --- | --- | --- |
| `multiple` | `Boolean` | `false` | — |
| `accept` | `String` | `""` | — |
| `maxSize` | `Number` | `10485760` | — |
| `showPreview` | `Boolean` | `true` | — |
| `uploadText` | `String` | `"Click or drag file to upload"` | — |
| `class` | `String` | `""` | — |
| `style` | `String` | `""` | — |
| `onFiles` | `Function as PropType<(files: string[]) => void>` | `undefined` | — |
| `onError` | `Function as PropType<(message: string) => void>` | `undefined` | — |

### Rust

**Propriétés** — `FileUpload`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `multiple` | `bool` | `false` | — |
| `accept` | `String` | `""` | — |
| `max_size` | `usize` | `10485760` | — |
| `show_preview` | `bool` | `true` | — |
| `upload_text` | `String` | `"Click or drag file to upload".to_string()` | — |
| `class` | `String` | `""` | — |
| `style` | `String` | `""` | — |
| `on_files` | `Option<EventHandler<Vec<String>>>` | `None` | — |
| `on_error` | `Option<EventHandler<String>>` | `None` | — |

<!-- api:end -->

## Composants associés

- [HkFileField](./file-field.md) — le même input avec une légende, une ligne de message et un bouton d'effacement.
- [HkFilePickerField](./file-picker-field.md) — quand la valeur est un chemin plutôt qu'un fichier.
- [HkFileBrowserDialog](./file-browser-dialog.md) — quand le fichier vit sur un système de fichiers distant.
- [HkInput](./input.md) — le champ textuel ordinaire, quand rien n'est téléversé.
