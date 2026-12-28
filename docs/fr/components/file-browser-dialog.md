---
title: Dialogue de navigation de fichiers
icon: folder-search
component:
  layer: layer2
  group: fields
  order: 90
  vue: HkFilePicker
  rust: FileBrowserDialog
---

# File Browser Dialog Dialogue de navigation de fichiers

`HkFileBrowserDialog` est la moitié distante de la famille des sélecteurs de fichiers : un dialogue large qui parcourt un système de fichiers derrière un `RemoteFsAdapter` — une barre de chemin en fil d'Ariane avec un bouton de copie du chemin, des puces de liens rapides, une barre d'outils d'opérations de fichiers, une bascule liste / grille, un filtre par type d'extension et un pied Annuler / Confirmer. L'adaptateur est la seule source de données ; rien n'est simulé à l'intérieur.

- Recourez-y quand la valeur est un chemin **distant** — une arborescence de répertoires côté serveur, un inventaire de stockage d'objets, un partage d'une autre machine — et que l'opérateur doit y naviguer plutôt que le taper.
- Il n'est habituellement pas monté à la main : [HkFileField](./file-field.md) le monte en mode distant, et [HkFilePickerField](./file-picker-field.md) le monte comme son backend `remote`. Montez-le directement quand le déclencheur vit ailleurs ou quand vous voulez la charge `confirm` du dialogue sans champ autour.
- Pour un sélecteur local de vrais objets `File`, utilisez [HkFileField](./file-field.md) ; la forme Rust du dialogue est documentée ci-dessous et n'est qu'une surface de lecture et de choix.

## Importation

```tsx
import { HkFileBrowserDialog, type RemoteFsAdapter, type RemoteFileEntry } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // FileBrowserDialog, FileBrowserLayout, FileBrowserGridSize, FileQuickLink,
                                   // RemoteFileEntry, RemoteEntryKind, PickedFile
use hikari_components::prelude::*; // rsx!, VNode, EventHandler
```

La forme Rust est une fonction ordinaire, `FileBrowserDialog(FileBrowserDialogProps { … })`. Chaque prop peut être omise dans `rsx!` ; le défaut fermé ne rend rien du tout. `[D]` Le plus grand écart de la famille est ici : **l'adaptateur a disparu** et c'est l'hôte qui fournit l'inventaire. Vue prend un `RemoteFsAdapter` et attend `adapter.list(path)` dans son propre état ; tairitsu ne peut pas attendre une promesse d'hôte, donc l'inventaire arrive comme `entries` avec le statut de chargement (`loading`, `load_error`), et chaque pièce de l'état interne de Vue (`currentPath`, `selected`, `viewMode`, `filterExt`) devient un prop contrôlé rapporté par `on_navigate`, `on_selection_change`, `on_view_mode_change` et `on_filter_change`. La réinitialisation de session par l'observateur d'ouverture de Vue devient donc aussi le travail de l'hôte : le miroir ne réinitialise jamais un prop.

## Parcourir : barre de chemin, liens rapides, disposition et le choix

Le contrat de l'adaptateur est une méthode obligatoire, `list(path)`, renvoyant le `path` normalisé et ses `entries` ; `mkdir` / `rename` / `copy` / `move` sont facultatifs, et chaque opération de la barre d'outils reste désactivée tant que le gestionnaire correspondant n'existe pas, si bien qu'un hôte en lecture seule obtient un navigateur en lecture seule. Les entrées trient les répertoires d'abord, puis par nom ; une ligne de répertoire y navigue, une ligne de fichier le sélectionne (`multiple` bascule, un second clic en sélection simple efface). Un double-clic sur un fichier le confirme seul et ferme, même en mode multiple.

`pickDirectory` transforme tout le dialogue en sélecteur de dossier : les lignes ne font que naviguer et Confirmer renvoie le répertoire actuellement listé, son nom de feuille comme nom d'affichage (`/` reste `/`). `accept` amorce le filtre de type — ses extensions deviennent les options de filtre et un fichier doit finir par celle qui est choisie, tandis que les répertoires passent toujours. `quickLinks` sont des puces de signets pour des sauts en un clic, et le bouton de copie de la barre de chemin écrit le chemin courant dans le presse-papiers avec une notification.

```hikari tsx
import { HkFileBrowserDialog, type RemoteFsAdapter } from "@celestia-island/hikari";
import { ref } from "vue";

const files = [
  { name: "reports", kind: "dir" as const },
  { name: "contract.pdf", kind: "file" as const, size: 820_000 },
];

const adapter: RemoteFsAdapter = {
  list: async (path: string) => ({ path, entries: files }),
};

const open = ref(true);

export default () => (
  <HkFileBrowserDialog
    modelValue={open.value}
    adapter={adapter}
    title="Attach a document"
    accept=".pdf,.csv"
    multiple
    onUpdate:modelValue={(value: boolean) => { open.value = value; }}
    onConfirm={() => {}}
  />
);
```

```hikari rust
let entries = vec![
    RemoteFileEntry { name: "reports".to_string(), kind: RemoteEntryKind::Dir, ..Default::default() },
    RemoteFileEntry { name: "contract.pdf".to_string(), kind: RemoteEntryKind::File, size: Some(820_000), ..Default::default() },
];
rsx! {
    FileBrowserDialog {
        open: true,
        title: Some("Attach a document".to_string()),
        current_path: "/srv/data".to_string(),
        entries: entries,
        multiple: true,
        accept: Some(".csv,.pdf".to_string()),
        selected: vec!["contract.pdf".to_string()],
    }
}
```

Les deux cartes sont des images fixes. La carte Vue liste réellement par son adaptateur quand elle se rend ; la carte Rust peint l'inventaire que vous lui avez remis, avec `contract.pdf` déjà sélectionné, et n'exécute rien — une capture n'exécute jamais les gestionnaires de ligne. Le filtre de type de la capture Rust est un `<select>` natif portant `All`, `.csv` et `.pdf`.

## Le sous-ensemble Rust : lire et choisir, piloté par l'hôte

Le miroir garde la surface de navigation — miettes, puces, barre d'outils, lignes ou tuiles, l'indicateur, la bande d'erreur avec Réessayer, l'indication vide, le pied — et abandonne les opérations de gestion de fichiers : couper, copier, coller et renommer demandent chacun une mutation asynchrone d'adaptateur plus un état de mise en attente (l'entrée du presse-papiers, l'invite de renommage en ligne et sa validation), et la zone des entrées reste en lecture seule avec seulement l'opération Rafraîchir toujours disponible. Le filtre de type dégénère en `<select>` natif dans la même boîte de filtre, parce que le `Select` miré demanderait deux props contrôlés de plus. Copier le chemin n'écrit plus dans le presse-papiers : il rapporte le chemin par `on_copy_path` et c'est votre hôte (et sa notification) qui décide.

`formatModified` ne peut pas localiser non plus — Vue rend les millisecondes d'époque par `formatDateTime`, le miroir passe votre chaîne telle quelle, donc donnez-lui des chaînes d'affichage. La fermeture d'habillage sans notification repose sur le [HkModal](./modal.md) miré : ✕, surcouche et Échap finissent tous dans `on_close`, et le cadre n'est pas fermable du tout quand aucun `on_close` n'est câblé.

```hikari rust
let entries = vec![
    RemoteFileEntry { name: "reports".to_string(), kind: RemoteEntryKind::Dir, ..Default::default() },
    RemoteFileEntry { name: "contract.pdf".to_string(), kind: RemoteEntryKind::File, size: Some(820_000), ..Default::default() },
];
rsx! {
    FileBrowserDialog {
        open: true,
        pick_directory: true,
        title: Some("Choose the export folder".to_string()),
        current_path: "/srv/exports/2026-12".to_string(),
        entries: entries,
        quick_links: vec![FileQuickLink { label: "Exports".to_string(), path: "/srv/exports".to_string() }],
    }
}
```

Ici le texte du pied bascule sur le libellé de dossier (« Choose this folder ») et le bouton Confirmer est armé sans aucune sélection, parce que le dossier listé est la réponse. Le Confirmer de la première carte est armé par le prop `selected` à la place.

## Interaction

Le dialogue est entièrement contrôlé en Vue aussi : `modelValue` est le seul état d'ouverture, et le ✕, la surcouche, Échap et Annuler émettent tous `false` par un seul canal `update:modelValue`. Confirmer émet `confirm` avec des entrées `{ name, path, size }` et se ferme ; un choix de dossier émet une seule entrée.

```hikari tsx
import { HkFileBrowserDialog, type RemoteFsAdapter } from "@celestia-island/hikari";
import { ref } from "vue";

const tree: Record<string, { name: string; kind: "file" | "dir"; size?: number }[]> = {
  "/": [{ name: "srv", kind: "dir" }],
  "/srv": [{ name: "exports", kind: "dir" }, { name: "contract.pdf", kind: "file", size: 820_000 }],
  "/srv/exports": [{ name: "2026-12", kind: "dir" }],
  "/srv/exports/2026-12": [{ name: "atlas.zip", kind: "file", size: 12_000_000 }],
};

const adapter: RemoteFsAdapter = {
  list: async (path: string) => ({ path, entries: tree[path] ?? [] }),
};

const open = ref(true);
const picked = ref("nothing yet");

export default () => (
  <div style={{ display: "grid", gap: "12px" }}>
    <button type="button" onClick={() => { open.value = true; }}>Open browser</button>
    <p style={{ margin: 0, fontSize: "12px" }}>Picked: {picked.value}</p>
    <HkFileBrowserDialog
      modelValue={open.value}
      adapter={adapter}
      title="Attach a document"
      initialPath="/srv"
      accept=".pdf,.zip"
      onUpdate:modelValue={(value: boolean) => { open.value = value; }}
      onConfirm={(files) => { picked.value = files.map((file) => file.path).join(", "); }}
    />
  </div>
);
```

Le côté Rust de cette boucle, ce sont les props qu'on lui a remis : `current_path`, `entries`, `selected`, `loading` et `load_error` sont l'état de l'hôte, réécrits par `on_navigate` / `on_selection_change` / `on_confirm`. Une image fixe n'en exécute aucun, donc la carte montre l'état que vous avez passé.

## Accessibilité

- Le dialogue est le cadre `Modal` miré : `role="dialog"`, `aria-modal="true"`, et le nom accessible retombe de `title` sur le « Browse files » / « Browse folders » localisé. Vue piège en plus la tabulation, entre le focus à l'ouverture et le restaure à la fermeture ; `[D]` le cadre Rust ne livre aucune gestion du focus, donc un hôte doit placer et restaurer le focus lui-même.
- La barre de chemin est un `<nav aria-label="Current path">` dont les ancêtres sont des boutons et dont le segment courant est un `<span data-current>` ; le bouton de copie du chemin est nommé « Copy path ».
- Chaque ligne de fichier est un vrai bouton avec `aria-pressed`, si bien qu'un lecteur d'écran annonce l'état de sélection ; la tête de colonne est `aria-hidden="true"`, les valeurs voyagent avec chaque ligne.
- En Vue, les opérations de la barre d'outils et la bascule de disposition empruntent les strips de groupe d'icônes standard — chaque élément porte `aria-label`, l'élément de disposition actif ajoute `aria-checked`, et le texte au survol appartient aux infobulles, pas à `title`. `[D]` La barre d'outils Rust ne porte que Rafraîchir, et son filtre de type est un `<select>` natif libellé « All » — un contrôle de formulaire ordinaire au lieu d'`HkSelect`.
- L'invite de renommage avale Entrée et Échap pour qu'elles n'atteignent jamais la fermeture sur Échap du dialogue modal ; seule Vue a cette invite, puisque le dialogue Rust ne mire pas les opérations de gestion de fichiers.
- Un échec de chargement est une bande `role="alert"` avec un bouton Réessayer — le seul endroit où le dialogue s'annonce sans changement de focus.

## Composants associés

- [HkFileField](./file-field.md) — le champ à valeur d'entrée qui monte ce dialogue en mode distant.
- [HkFilePickerField](./file-picker-field.md) — le champ de chemin dont le backend `remote` monte ce dialogue.
- [File Upload](./file-upload.md) — la boîte de sélection en pointillés, à nu, des deux moitiés, quand la cible est un fichier local.
- [HkModal](./modal.md) — le cadre de fenêtre dans lequel les deux implémentations mettent cette surface.
- [HkInput](./input.md) — le champ textuel ordinaire pour un chemin qui n'a pas besoin d'être parcouru.
- [HkSliderField](./slider-field.md) — la rangée encadrée de la famille des champs, quand l'entrée du dialogue est un réglage numérique.

<!-- api:start -->
## API

### Vue

**Propriétés**

| Nom | Type | Défaut | Obligatoire |
| --- | --- | --- | --- |
| `modelValue` | `Boolean` | — | ✓ |
| `title` | `String` | `undefined` | — |
| `adapter` | `Object as PropType<RemoteFsAdapter>` | — | ✓ |
| `multiple` | `Boolean` | `false` | — |
| `accept` | `String` | `undefined` | — |
| `initialPath` | `String` | `"/"` | — |
| `quickLinks` | `Array as PropType<FileQuickLink[]>` | `() => []` | — |
| `pickDirectory` | `Boolean` | `false` | — |
| `confirmLabel` | `String` | `undefined` | — |
| `cancelLabel` | `String` | `undefined` | — |
| `viewMode` | `String as PropType<FilePickerViewMode>` | `undefined` | — |
| `defaultViewMode` | `String as PropType<FilePickerViewMode>` | `"list"` | — |
| `gridSize` | `String as PropType<FilePickerGridSize>` | `undefined` | — |
| `defaultGridSize` | `String as PropType<FilePickerGridSize>` | `FILE_PICKER_DEFAULT_GRID_SIZE` | — |

**Événements**

| Événement | Argument |
| --- | --- |
| `update:modelValue` | `boolean` |
| `confirm` | `ConfirmedFile[]` |
| `update:viewMode` | `FilePickerViewMode` |
| `update:gridSize` | `FilePickerGridSize` |

### Rust

**Propriétés** — `FileBrowserDialog`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `open` | `bool` | `false` | Controlled open state (Vue: `modelValue`, required). |
| `title` | `Option<String>` | `None` | Header title; falls back to the localized default. |
| `current_path` | `String` | `"/".to_string()` | The directory currently listed (Vue: internal `currentPath`, seeded by `initialPath`). |
| `entries` | `Vec<RemoteFileEntry>` | `[]` | The listing, fetched by the host (see the header delta on the adapter). |
| `loading` | `bool` | `false` | Busy flag while the host fetches (Vue: `loading`). |
| `load_error` | `Option<String>` | `None` | Last lister failure message; `None`/empty = healthy (Vue: `loadError`). |
| `selected` | `Vec<String>` | `[]` | Selected entry NAMES (Vue: internal `Set`); directories never select. |
| `multiple` | `bool` | `false` | Allow multi-selection (a file click toggles instead of replacing). |
| `accept` | `Option<String>` | `None` | Native accept string driving the type filter (`.csv,.json`). |
| `filter_ext` | `String` | `""` | Active type filter: `""` = All, otherwise an extension (`.csv`). |
| `view_mode` | `FileBrowserLayout` | `FileBrowserLayout::List` | Entries layout (Vue: `viewMode` — the controlled list/grid switch). |
| `default_view_mode` | `FileBrowserLayout` | `FileBrowserLayout::List` | &#91;carrier&#93; Vue's uncontrolled starting layout (Vue: `defaultViewMode`, default `list`). |
| `grid_size` | `Option<FileBrowserGridSize>` | `None` | &#91;carrier&#93; Vue's controlled grid-size ladder stop (Vue: `gridSize`, default `undefined`). |
| `default_grid_size` | `FileBrowserGridSize` | `FileBrowserGridSize::Medium` | &#91;carrier&#93; Vue's uncontrolled starting grid-size stop (Vue: `defaultGridSize`, default `medium`). |
| `quick_links` | `Vec<FileQuickLink>` | `[]` | Bookmark chips above the toolbar. |
| `pick_directory` | `bool` | `false` | Directory-picking mode: confirm chooses the folder currently listed (entries only navigate) instead of selecting files. |
| `confirm_label` | `Option<String>` | `None` | — |
| `cancel_label` | `Option<String>` | `None` | — |
| `footer_form` | `Option<Element>` | `None` | Extra form fields rendered ABOVE the footer action buttons (Vue: the `#footerForm` slot). |
| `on_close` | `Option<EventHandler<MouseEvent>>` | `None` | Fired when the user asks to close (✕ / overlay / Esc / Cancel, and after a confirm). |
| `on_navigate` | `Option<EventHandler<String>>` | `None` | Fired with the requested directory (breadcrumb, chip, or a directory row click). |
| `on_selection_change` | `Option<EventHandler<Vec<String>>>` | `None` | Fired with the whole next selection (a file click). |
| `on_filter_change` | `Option<EventHandler<String>>` | `None` | Fired with the chosen extension filter (or `""` for All). |
| `on_view_mode_change` | `Option<EventHandler<FileBrowserLayout>>` | `None` | Fired with the requested layout. |
| `on_refresh` | `Option<EventHandler<()>>` | `None` | Fired on a Refresh press: the host re-lists the current path. |
| `on_copy_path` | `Option<EventHandler<String>>` | `None` | Fired with the path to copy (the mirror writes no clipboard). |
| `on_confirm` | `Option<EventHandler<Vec<PickedFile>>>` | `None` | Fired with the confirmed files (Vue: the `confirm` emit). |

<!-- api:end -->
- [HkSliderField](./slider-field.md) — une page sœur de la famille des champs avec la même surface à deux faces.
