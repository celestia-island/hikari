---
title: File Field Champ fichier
icon: file
component:
  layer: layer2
  group: fields
  order: 70
  vue: HkFileField
  rust: FileField
---

# File Field Champ fichier

`HkFileField` est le champ de saisie de fichier visible : une légende, une boîte bordée, un déclencheur qui dit ce que sa pression fait (un glyphe de fichier-plus plus le substitut ou la sélection courante), un bouton d'effacement une fois quelque chose choisi, la ligne de message sous la boîte, et en mode local son propre `<input type="file">` natif caché. Les hôtes ne rendent plus jamais un input de fichier nu

- `modelValue` est une liste de fichiers choisis, si bien que le champ est le même qu'une entrée soit permise ou plusieurs (`multiple`). Chaque entrée porte un `name`, et en mode distant un `path` distant ; l'entrée Vue porte aussi le `File` du navigateur quand un fichier a été choisi localement.
- Le champ nomme la sélection, il ne la transporte pas : Vue vous remet des objets `File`, FileUpload (ancien, voir [File Upload (ancien)](./file-upload.md)) dessine une zone clic / dépôt en pointillés, et une chaîne de chemin que l'opérateur peut aussi taper appartient à [HkFilePickerField](./file-picker-field.md).
- Pour une arborescence de dossiers sur le système de fichiers distant, le mode distant du champ monte lui-même [HkFileBrowserDialog](./file-browser-dialog.md).

## Importation

```tsx
import { HkFileField, type PickedFile } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // FileField, FileFieldMode, PickedFile
use hikari_components::prelude::*; // rsx!, VNode, EventHandler
```

La forme Rust est une fonction ordinaire, `FileField(FileFieldProps { … })`. Chaque prop peut être omise dans `rsx!`, et les défauts omis correspondent à ceux de Vue : aucune sélection, `mode: FileFieldMode::Local`, `multiple: false`. La sélection est contrôlée des deux côtés — Vue émet `update:modelValue`, le miroir appelle `on_files` — et la pression du déclencheur est un canal séparé, `on_pick` en Rust. `[D]` L'écart de l'en-tête le dit clairement : Vue ouvre son propre sélecteur (le `click()` de l'input natif, ou un dialogue monté en interne), le miroir ne peut pas, donc un déclencheur Rust ne rapporte que la pression et c'est l'hôte qui ouvre le sélecteur qu'il a.

## Mode local : le sélecteur natif et le résumé de sélection

En mode `local`, une pression appelle `click()` sur le `<input type="file">` propre au champ, que le composant garde dans la boîte. L'input est en `tabindex="-1"` et `aria-hidden="true"`, pour que les technologies d'assistance et l'ordre de tabulation n'y atterrissent jamais ; le déclencheur visible est l'affordance. Quand le changement arrive, Vue projette `input.files` sur des entrées (`name`, `size`, `file`), garde la première sauf si `multiple`, et remet la valeur de l'input à zéro pour que choisir deux fois le même fichier se redéclenche.

Le texte du déclencheur est le substitut tant que rien n'est choisi, et un résumé compact ensuite : un nom tel quel, plusieurs comme `first +N`. `accept` va droit sur l'input natif — le filtre du navigateur, le composant ne filtre rien.

```hikari tsx
import { HkFileField, type PickedFile } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const picked = ref<PickedFile[]>([]);
const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "360px" };

export default () => (
  <div style={column}>
    <HkFileField
      label="Contract"
      accept=".pdf,.docx"
      hint="PDF or Word, one file."
      modelValue={picked.value}
      onUpdate:modelValue={(value: PickedFile[]) => { picked.value = value; }}
    />
    <HkFileField
      label="Attachments"
      multiple
      placeholder="Choose one or more files…"
      modelValue={[
        { name: "invoice.csv" },
        { name: "contract.pdf" },
        { name: "notes.md" },
      ]}
      onUpdate:modelValue={() => {}}
    />
  </div>
);
```

```hikari rust
let picked = vec![
    PickedFile { name: "invoice.csv".to_string(), size: Some(4_096), ..Default::default() },
    PickedFile { name: "contract.pdf".to_string(), size: Some(820_000), ..Default::default() },
    PickedFile { name: "notes.md".to_string(), ..Default::default() },
];
rsx! {
    div { style: "display:grid;gap:16px;max-width:360px",
        FileField {
            id: Some("contract".to_string()),
            label: Some("Contract".to_string()),
            accept: Some(".pdf,.docx".to_string()),
            hint: Some("PDF or Word, one file.".to_string()),
        }
        FileField {
            model_value: picked,
            multiple: true,
            id: Some("attachments".to_string()),
            label: Some("Attachments".to_string()),
        }
    }
}
```

La carte Rust est une image fixe : rien dessus ne s'exécute, et le texte du déclencheur est le texte simple des props courantes plus le style de la feuille.

Le champ à l'état vide, à gauche, n'est pas un défaut — une image fixe n'a aucun événement de changement à rapporter. `[D]` Dans le miroir, le `change` de l'input natif rapporte la fausse chaîne de chemin du navigateur, pas une liste de `File` — `picked_files_from_change_value` récupère les noms de feuille (`C:\fakepath\a.csv` → `a.csv`, les entrées jointes par virgule sont découpées) et laisse tomber la taille et le chemin qu'il ne peut pas voir. Vue lit `input.files` et garde les deux.

## Chemins distants, états et la ligne de message

`mode="remote"` change trois choses en Vue : le déclencheur gagne `aria-haspopup="dialog"`, le substitut passe à la copie distante, et une pression ouvre [HkFileBrowserDialog](./file-browser-dialog.md) sur votre `adapter`, amorcé par `quickLinks`, `initialPath` et `dialogTitle`. Le `confirm` du dialogue devient la nouvelle sélection du champ comme `{ name, path, size }`, et un effacement externe (un reset de formulaire qui écrit `[]`) ferme aussi le dialogue. Un champ distant sans `adapter` est délibérément inerte — la pression ne fait rien plutôt que d'ouvrir un dialogue qui ne peut rien lister.

`disabled` atténue la boîte, désactive le déclencheur et l'input natif, et retire le bouton d'effacement. `error` met la boîte en rouge et remplace `hint` sur la ligne de message ; une chaîne vide pour l'un ou l'autre ne rend aucune ligne du tout. `required` ajoute `*` à la légende et expose `required` sur le contrôle.

```hikari tsx
import { HkFileField } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "360px" };

export default () => (
  <div style={column}>
    <HkFileField
      label="Evidence"
      modelValue={[{ name: "/srv/data/receipt.pdf", path: "/srv/data/receipt.pdf", size: 204_800 }]}
      mode="remote"
      hint="Opens the remote browser."
      onUpdate:modelValue={() => {}}
    />
    <HkFileField label="Signed contract" required modelValue={[]} error="Attach the signed PDF before submitting." onUpdate:modelValue={() => {}} />
    <HkFileField label="Template" disabled placeholder="Set by the workspace" modelValue={[]} onUpdate:modelValue={() => {}} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:360px",
        FileField {
            model_value: vec![PickedFile {
                name: "/srv/data/receipt.pdf".to_string(),
                path: Some("/srv/data/receipt.pdf".to_string()),
                size: Some(204_800),
            }],
            mode: FileFieldMode::Remote,
            id: Some("evidence".to_string()),
            label: Some("Evidence".to_string()),
            hint: Some("Opens the remote browser.".to_string()),
        }
        FileField {
            id: Some("signed".to_string()),
            label: Some("Signed contract".to_string()),
            required: true,
            error: Some("Attach the signed PDF before submitting.".to_string()),
        }
        FileField {
            id: Some("template".to_string()),
            label: Some("Template".to_string()),
            disabled: true,
            placeholder: Some("Set by the workspace".to_string()),
        }
    }
}
```

## Interaction

La carte Vue garde la sélection dans une `ref` et répond aux deux canaux : un choix réécrit les entrées, et le bouton d'effacement émet la liste vide. Le paragraphe sous le champ est une simple lecture de la même ref, si bien que la carte montre que le prop contrôlé est vraiment le seul état — le composant n'en garde aucun.

```hikari tsx
import { HkFileField, type PickedFile } from "@celestia-island/hikari";
import { ref } from "vue";

const picked = ref<PickedFile[]>([{ name: "old-invoice.csv" }]);

export default () => (
  <div style={{ display: "grid", gap: "12px", maxWidth: "360px" }}>
    <HkFileField
      label="Receipt"
      modelValue={picked.value}
      hint="Press the field to pick, the ✕ to clear."
      onUpdate:modelValue={(value: PickedFile[]) => { picked.value = value; }}
    />
    <p style={{ margin: 0, fontSize: "12px" }}>
      Selected: {picked.value.length === 0 ? "nothing" : picked.value.map((file) => file.name).join(", ")}
    </p>
  </div>
);
```

Le canal Rust a la même forme : `on_files` reçoit la sélection suivante (un changement natif, ou la liste vide du bouton d'effacement) et `on_pick` reçoit la pression. Une image fixe n'exécute ni l'un ni l'autre, donc un hôte Rust lit `model_value` comme la vérité et réécrit les rappels dans son propre état. Un seul des deux peut écrire : le miroir ne stocke rien, donc un hôte qui ignore le rappel montre la sélection périmée pour toujours.

Défaut de source à connaître avant de câbler le déclencheur : le bouton d'effacement du miroir est l'`IconButton` partagé, qui rend son propre `<button>`, et la classe `hk-file-clear` est remise à cet élément intérieur. L'affordance d'effacement arrive donc enveloppée (`span.hk-icon-button-icon > .hk-file-clear`) au lieu d'être le bouton frère de la boîte que rend Vue, si bien qu'une règle `.hk-file-box > .hk-file-clear` de votre cru ne correspondra pas.

Un second, plus petit : les marqueurs d'état présent sont écrits comme **valeurs** d'attribut plutôt que comme booléens nus : le moteur de rendu écrit la clé dans l'emplacement de valeur, si bien que le balisage se lit `data-filled="data-filled"` là où Vue écrit un `data-filled` sans valeur. Les sélecteurs de présence (`[data-filled]`) correspondent dans les deux cas ; une règle écrite contre une valeur précise non.

## Accessibilité

- La légende est un vrai `<label>` lié au déclencheur : Vue génère l'id avec `useId()` quand `id` est omis, donc `label` plus `for` marchent d'emblée. `[D]` Le miroir n'écrit `for` que si vous passez `id` — fournissez-en un chaque fois qu'une légende et son déclencheur doivent être liés programmatiquement.
- Le déclencheur est un `<button type="button">` nommé par son propre texte (le substitut ou le résumé de sélection), donc la copie visible est le nom accessible. `aria-haspopup="dialog"` n'est émis qu'en mode distant, où la pression ouvre vraiment un dialogue.
- L'input natif n'est pas une seconde cible : `tabindex="-1"` et `aria-hidden="true"` le gardent hors de l'ordre de tabulation et hors de l'arbre d'accessibilité. Les utilisateurs au clavier atteignent le déclencheur et le bouton d'effacement, tous deux des boutons ordinaires.
- Le bouton d'effacement est un `HkIconButton` nommé par la clé i18n `hikari::filePicker.fieldClear` (« Clear selection ») ; il n'est présent que tant que quelque chose est choisi et que le champ est actif.
- `error` est du texte visible sous la boîte, pas une région live : associez-le à votre propre `aria-describedby` si l'annonce doit survivre à un re-rendu, et gardez `required` sur le champ pour que l'exigence soit annoncée.

## Composants associés

- [HkFilePickerField](./file-picker-field.md) — le frère à chaîne de chemin : le même habillage autour d'un chemin tapé.
- [HkFileBrowserDialog](./file-browser-dialog.md) — le navigateur distant que ce champ monte en mode distant.
- [File Upload (ancien)](./file-upload.md) — la zone de dépôt en pointillés héritée de Rust ; préférez ce champ dans le nouveau code.
- [HkImagePreview](./image-preview.md) — quand le fichier choisi est une image qui devrait s'apercevoir sur place.
- [HkInput](./input.md) — le champ textuel ordinaire avec la même légende et la même ligne de message.
- [HkSliderField](./slider-field.md) — l'autre rangée encadrée de la famille des champs : un curseur vivant au lieu d'un déclencheur de fichier.

<!-- api:start -->
## API

### Vue

**Propriétés**

| Nom | Type | Défaut | Obligatoire |
| --- | --- | --- | --- |
| `modelValue` | `Array as () => PickedFile[]` | `() => []` | — |
| `mode` | <code>String as () =&gt; "local" &#124; "remote"</code> | `"local"` | — |
| `multiple` | `Boolean` | `false` | — |
| `accept` | `String` | `undefined` | — |
| `label` | `String` | `undefined` | — |
| `placeholder` | `String` | `undefined` | — |
| `hint` | `String` | `undefined` | — |
| `error` | `String` | `undefined` | — |
| `disabled` | `Boolean` | `false` | — |
| `required` | `Boolean` | `false` | — |
| `name` | `String` | `undefined` | — |
| `id` | `String` | `undefined` | — |
| `adapter` | `Object as () => RemoteFsAdapter` | `undefined` | — |
| `quickLinks` | `Array as () => FileQuickLink[]` | `() => []` | — |
| `initialPath` | `String` | `"/"` | — |
| `dialogTitle` | `String` | `undefined` | — |

**Événements**

| Événement | Argument |
| --- | --- |
| `update:modelValue` | `PickedFile[]` |

### Rust

**Propriétés** — `FileField`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `model_value` | `Vec<PickedFile>` | `[]` | The current selection (Vue: `modelValue`, default `[]`). |
| `mode` | `FileFieldMode` | `FileFieldMode::Local` | Which picker the trigger requests (see the header delta). |
| `multiple` | `bool` | `false` | Multi-selection toggle (also the native input's `multiple`). |
| `accept` | `Option<String>` | `None` | Native accept string (`.csv,.json`); omitted when unset. |
| `label` | `Option<String>` | `None` | Caption above the box (Vue: `label`). |
| `placeholder` | `Option<String>` | `None` | Trigger copy while empty; falls back to the localized default. |
| `hint` | `Option<String>` | `None` | Secondary message line, shown only without an error. |
| `error` | `Option<String>` | `None` | Error ink + message line; wins over `hint`. |
| `disabled` | `bool` | `false` | — |
| `required` | `bool` | `false` | Appends the `*` marker to the caption. |
| `name` | `Option<String>` | `None` | `name` for the internal native input (local mode). |
| `id` | `Option<String>` | `None` | Trigger id and the caption's `for` target (Vue generates one). |
| `on_files` | `Option<EventHandler<Vec<PickedFile>>>` | `None` | Fires with the new selection — a pick, a drop, a native change, or an empty vec for the clear button (Vue: `update:modelValue`). |
| `on_pick` | `Option<EventHandler<()>>` | `None` | Fires on a trigger press: the host opens its picker / mounts the browser dialog (see the header delta; Vue opens one internally). |

<!-- api:end -->
