---
title: ProgressDialog Dialogue de progression
icon: loader-circle
component:
  layer: layer2
  group: dialogs
  order: 50
  vue: HkProgressDialog
  rust: ProgressDialog
---

# ProgressDialog Dialogue de progression

`HkProgressDialog` est la fenêtre de tâche **singleton** : une surface globale unique, ouverte par un appel de service plutôt que par un prop, montrant un titre, soit une barre déterminée soit un indicateur indéterminé, et une queue de journal défilante. Elle se rend au-dessus de [HkModal](./modal.md) avec `closable: false` — une tâche que l'utilisateur ne peut pas écarter en pressant Échap à mi-chemin.

- Recourez-y quand une opération longue rapporte sa progression en mots autant qu'en pourcentage : un import, une compilation, une migration, un téléversement par lot.
- Il en existe exactement **une** dans une application. C'est tout l'intérêt : un appelant ne rend pas un composant, il appelle `showProgressDialog({ title })` et reçoit un descripteur pour y pousser des lignes et des valeurs. Deux tâches concurrentes se disputeraient la même surface, donc mettez-les en file ou donnez à la seconde son propre corps.
- Pour un petit indicateur en ligne, utilisez la barre elle-même — [ProgressBar](./progress-bar.md) — ou un [Spinner](./spinner.md). Pour un dialogue modal que l'utilisateur *peut* écarter, utilisez [Modal](./modal.md).

## Importation

```tsx
import { HkProgressDialog } from "@celestia-island/hikari";
import { showProgressDialog, useProgressDialog } from "@celestia-island/hikari/composables/useProgressDialog";
```

```rust
use hikari_components::*;          // ProgressDialog, use_progress_dialog, show_progress_dialog,
                                   // ProgressDialogHandle, ProgressDialogState, MAX_LOG_LINES
use hikari_components::prelude::*; // rsx!, VNode
```

Les deux implémentations ne sont pas exportées de la même façon, et c'est la plus grande chose à savoir avant d'écrire du code contre cette page :

- **Vue** exporte le composant de surface (`HkProgressDialog`) depuis le barillet du paquet, mais le service — `showProgressDialog`, `useProgressDialog` et le type `ProgressDialogHandle` — n'est **pas** réexporté depuis `@celestia-island/hikari` ; il n'est atteignable que par le sous-chemin `./composables/*` du paquet, comme dans l'importation ci-dessus.
- **Rust** exporte le composant (`ProgressDialog`) et tout le service (`show_progress_dialog`, `use_progress_dialog`, `ProgressDialogHandle`, `ProgressDialogState`, `MAX_LOG_LINES`) depuis la racine de la crate, si bien que le glob habituel les ramasse tous.

Le `ProgressDialog` Rust est l'exception à la règle « chaque prop peut être omise » de cette famille : **il ne prend aucun prop.** Tout ce qu'il rend vient du magasin singleton, et c'est pourquoi une barrière Rust ne peut pas peindre une fenêtre ouverte en passant des arguments — l'exemple ci-dessous doit d'abord ouvrir le magasin.

## Un magasin, trois verbes

`showProgressDialog({ title })` (Rust : `show_progress_dialog(title)`) crée ou **réinitialise** le magasin — titre posé, journaux vidés, `value` revenue à `null`, `max` revenue à `100`, `open` vrai — et renvoie un descripteur. Le descripteur a exactement trois verbes des deux côtés :

- `log(line)` ajoute une ligne. Au-delà de 200 lignes, la tête est rognée (`MAX_LOG_LINES` de Vue, `MAX_LOG_LINES` public de Rust), pour qu'une tâche bavarde ne fasse pas croître le DOM sans borne.
- `setProgress(done, total?)` règle la valeur et, quand un total est donné, le dénominateur. Un total absent garde le `max` précédent — la même règle des deux côtés.
- `close()` bascule `open` à faux.

**Chaque appel à `showProgressDialog` réinitialise tout le magasin**, pas seulement son titre : le journal est vidé et la progression revient à l'indéterminé. Une tâche à deux étapes qui veut garder ses lignes précédentes doit donc réutiliser le premier descripteur au lieu d'en ouvrir un second. Il y a un magasin par application, si bien qu'un second appelant qui l'ouvre en pleine tâche prend silencieusement la fenêtre du premier.

Tant que `value` est `null`, le corps montre l'indicateur centré ; dès que `setProgress` a tourné, il montre une petite barre de progression avec son libellé de pourcentage. Les journaux sous l'indicateur reposent dans `.s-progress-dialog-log`, un volet monospace, et ne se rendent du tout qu'une fois qu'il y a au moins une ligne.

```hikari tsx
import { HkProgressDialog } from "@celestia-island/hikari";
import { showProgressDialog } from "@celestia-island/hikari/composables/useProgressDialog";

// The service is a module singleton: opening it here paints the surface on
// this very card, which keeps the preview self-contained.
const handle = showProgressDialog({ title: "Importing records" });
handle.log("Reading people.csv");
handle.log("12 columns detected");
handle.setProgress(42, 120);

export default () => <HkProgressDialog />;
```

```hikari rust
// The store is a thread-local singleton: `show_progress_dialog` resets it and
// returns the handle the fence below reads its state from.
let handle = show_progress_dialog("Importing records");
handle.log("Reading people.csv");
handle.log("12 columns detected");
handle.set_progress(42.0, Some(120.0));
rsx! {
    ProgressDialog {}
}
```

Les deux cartes montrent la même fenêtre : titre, une barre 42/120 avec son libellé, et les deux lignes de journal. Il n'y a aucun prop à passer — la surface lit le singleton, donc l'état doit être amorcé d'abord.

## Le journal, le défilement et les deux formes

Le volet de journal **n'est pas** sa propre région de défilement. Il grandit sans plafond dans le défileur de corps du dialogue modal, qui est l'unique barre de défilement de la fenêtre (un audit du 2026-09-08 a retiré le rail imbriqué que le volet portait auparavant). Vue garde ensuite la dernière ligne visible en faisant défiler cette fenêtre vers le bas chaque fois qu'une ligne arrive. Cet observateur de queue a besoin d'une mesure du DOM, et le miroir Rust l'omet : le journal grandit simplement, et le défilement est l'affaire de l'hôte.

`close()` est la seule façon dont la fenêtre s'en va, parce que le dialogue modal est rendu `closable: false` et que le gestionnaire `update:modelValue` du composant est une inaction délibérée. Cela a une conséquence que l'appelant doit prévoir : **le ✕ n'est jamais rendu, et ni Échap ni une pression sur la surcouche ne ferment la fenêtre.** Si une tâche peut se bloquer, donnez à l'utilisateur une autre issue — un bouton d'annulation dans la page autour, un chien de garde qui appelle `close()`.

**[D]** `use_progress_dialog()` (Rust) / `useProgressDialog()` (Vue) renvoient tous deux le magasin brut plutôt qu'une copie — en Rust un `Signal<ProgressDialogState>` ; chaque appel renvoie un clone du même descripteur, si bien que deux composants qui le lisent voient le même état. En Vue, le magasin est un objet `reactive`, donc un composant qui lit `state.logs` se re-rend à mesure que les lignes arrivent ; en Rust, la lecture est une capture prise quand `ProgressDialog` se rend, et c'est l'hôte qui re-rend au changement du signal.

```hikari tsx
import { HkProgressDialog } from "@celestia-island/hikari";
import { showProgressDialog, useProgressDialog } from "@celestia-island/hikari/composables/useProgressDialog";

const handle = showProgressDialog({ title: "Rebuilding index" });
handle.log("Scanning 1 of 4 shards");

// Reading the store directly is the escape hatch for a page that wants to
// render its own status line beside the window.
const state = useProgressDialog();

export default () => (
  <div>
    <HkProgressDialog />
    <p>{`Open: ${String(state.open)} — ${state.logs.length} line(s) buffered`}</p>
  </div>
);
```

```hikari rust
let handle = show_progress_dialog("Rebuilding index");
handle.log("Scanning 1 of 4 shards");
// No `set_progress` call: `value` stays `None`, so the surface draws the
// indeterminate spinner instead of the bar.
let state = use_progress_dialog();
let buffered = state.read().logs.len();
rsx! {
    div { style: "display:grid;gap:8px",
        ProgressDialog {}
        p { {format!("{buffered} line(s) buffered")} }
    }
}
```

La branche indéterminée : sans appel à `setProgress`, la fenêtre montre un indicateur et le journal, ce qui est la bonne forme pour une tâche qui ne peut pas rapporter de pourcentage.

## Ce qui n'existe qu'en Vue, et ce que le miroir omet

- **Titre, largeur, fermabilité.** Les deux formes épinglent le même habillage : `closable: false` et une largeur de `30rem`. Ni l'un ni l'autre n'est configurable, donc une tâche à long titre est tronquée plutôt que d'élargir la fenêtre.
- **Queue.** Vue fait défiler la fenêtre vers la ligne la plus récente à chaque ajout ; le miroir Rust n'a aucune passe de mesure, donc son journal grandit simplement et c'est l'hôte qui fait défiler.
- **Enregistrement à l'exécution.** Le service de Vue s'enregistre dans le registre d'exécution (`readHkRuntime("progressDialog")`) au premier usage, pour que l'arbre de dialogue vivant puisse être inspecté ; le magasin Rust n'a pas de pendant.
- **Ni `afterLeave`, ni garde de retour.** La surface n'expose aucun événement de sortie des deux côtés. Le dialogue modal de Vue pousserait une entrée d'historique pour le geste retour, mais la garde est conditionnée par `closable`, qui vaut `false` ici, donc la fenêtre ne consomme jamais une pression retour ; le cadre Rust n'a ni l'un ni l'autre.

```hikari tsx
import { HkProgressDialog } from "@celestia-island/hikari";
import { showProgressDialog } from "@celestia-island/hikari/composables/useProgressDialog";

const handle = showProgressDialog({ title: "Exporting archive" });
handle.setProgress(0, 3);
handle.log("Packing documents");
handle.log("Packing images");

export default () => <HkProgressDialog />;
```

```hikari rust
let handle = show_progress_dialog("Exporting archive");
handle.set_progress(0.0, Some(3.0));
handle.log("Packing documents");
handle.log("Packing images");
rsx! {
    ProgressDialog {}
}
```

Une tâche qui n'a qu'un compte d'étapes : `setProgress(0, 3)` fixe le dénominateur d'avance, si bien que chaque appel ultérieur à `setProgress(n)` sans total garde la barre à trois parties et ne déplace que le remplissage.

<!-- api:start -->
## API

### Vue

### Rust

**Propriétés** — `ProgressDialog`

<!-- api:end -->

Les deux tableaux ci-dessus sont vides à dessein : les deux formes se lisent ici comme sans props, et le
bloc généré le dit en n'imprimant que les en-têtes. **`ProgressDialog` ne déclare aucun prop du tout** — pas
même une structure vide — et la surface Vue n'en déclare aucun non plus. Tout leur contrat est le
service singleton et son descripteur, documentés dans « Un magasin, trois verbes » ; le comportement final
`setProgress` / `close` est la seule API que ces deux composants ont.

## Accessibilité

- La fenêtre est le `role="dialog"` du dialogue modal avec `aria-modal="true"`, et elle **est nommée** : le titre du magasin atteint l'`aria-label` du cadre autant que son titre visible, si bien que le balisage rendu porte `aria-label="<title>"` (vérifié contre la capture construite). Le titre est le seul nom qui existe — une tâche qui a besoin de plus de contexte appartient aux lignes de journal.
- Rien ici n'est une région live. Ni `log()` ni `setProgress()` n'annoncent quoi que ce soit aux technologies d'assistance, si bien qu'un utilisateur aveugle n'apprend la progression qu'en naviguant dans le dialogue. Une page qui a besoin de progression parlée devrait mirer l'état du descripteur dans sa propre ligne de statut `aria-live="polite"` — le magasin est lisible exactement pour cela.
- Il n'y a **aucune affaire de fermeture** : ni ✕, ni Échap, ni pression sur la surcouche. C'est correct pour une tâche qui doit s'achever, mais cela signifie que l'appelant possède la sortie de secours. Associez toujours une fenêtre de progression à un chemin d'annulation (un bouton dans la page environnante, un délai qui appelle `close()`), sinon une tâche bloquée laisse l'utilisateur avec une fenêtre qu'il ne peut pas quitter.
- Le volet de journal est monospace et simple : chaque entrée est un `<li>` nu sans rôle ni style propre, si bien qu'une ligne disant « failed » ou « skipped » se lit comme du texte ordinaire dans le dialogue. Tout ce qu'il faut *dire* à l'utilisateur plutôt que lui permettre de trouver doit passer par la ligne de statut ci-dessous, pas par la couleur ou la position dans la queue.
- La surface Rust ne prend aucun prop et ne rend rien tant que le magasin est fermé, si bien qu'un hôte qui la monte une fois à la racine de l'application et ne la pilote que par `show_progress_dialog` correspond exactement au contrat Vue.

## Composants associés

- [Modal](./modal.md) — le cadre sur lequel repose cette fenêtre, et le choix quand l'utilisateur doit pouvoir l'écarter.
- [ProgressBar](./progress-bar.md) — la piste dans cette fenêtre, et l'indicateur en ligne pour tout ce qui est plus petit.
- [Spinner](./spinner.md) — l'état indéterminé qu'une tâche montre avant sa première mesure.
- [ConfirmDialog](./confirm-dialog.md) — la décision qui *lance* habituellement une tâche comme celle-ci.
- [Toast](./toast.md) — l'avis éphémère pour une tâche qui s'est terminée pendant que l'utilisateur était ailleurs.
