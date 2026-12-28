---
title: Notification
icon: bell
component:
  layer: layer2
  group: popovers
  order: 180
  vue: HkToast
  rust: Toast
  rust_parts: [ToastItemView]
---

# Toast Notification

`HkToast` rend la pile éphémère de coin : une carte par **type** dans la colonne fixe en haut de queue, chaque carte montrant un message (le plus récent dont l'échange est terminé), un glyphe par type, un compteur « N msgs » facultatif, un bouton d'action en ligne facultatif, un bouton de copie facultatif et un ✕ de fermeture. C'est le moteur de rendu du magasin `useToast()` / `use_toast()` ; le magasin décide de ce qui est empilé, la carte ne fait que le dessiner.

- Recourez-y quand une page doit dire quelque chose et continuer à travailler — « Saved », « Upload failed ». Poussez par le magasin (`toast.success("…")`), jamais en montant des cartes à la main : le magasin possède l'emplacement par type, les durées, le plafond de messages et les minuteurs.
- Une invite à laquelle il faut **répondre** avant que le flux ne continue est [BlockingToast](./blocking-toast.md) — il ne se ferme jamais tout seul.
- Une puce d'état qui vit dans une barre d'habillage à côté d'une condition (un chargement en vol, une panne amont) est [PersistentToast](./persistent-toast.md) ; une rangée de celles-ci avec débordement est [PersistentToastGroup](./persistent-toast-group.md).

## Importation

```tsx
import { HToast, useToast } from "@celestia-island/hikari";
import type { ToastAction, ToastItem, ToastMessage, ToastType } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Toast, ToastItemView, use_toast, ToastStore, ToastType,
                                   // ToastSlot, ToastMessage, ToastAction, ToastOptions,
                                   // toast_count_label, toast_auto_dismiss_ms
use hikari_components::prelude::*; // ToastProps, ToastItemViewProps, rsx!, VNode, Callback, Signal
```

Le composant Vue est exporté comme **`HToast`** ; `HkToast` (et `HkToastItem`) ne sont pas dans le barillet racine, donc `import { HkToast } from "@celestia-island/hikari"` ne se résout pas — utilisez `HToast`. Ses props sont `teleport`, `true` par défaut. La forme Rust est `Toast(ToastProps { … })`.

## Un emplacement par type, et comment les messages y atterrissent

Les poussées s'agrègent par **type** : `error`, `success`, `warning`, `info`, `loading` — au plus un emplacement chacun, dans l'ordre de première poussée. Chaque poussée suivante du même type s'ajoute à la liste de messages de cet emplacement, jusqu'à `MAX_TOASTS_PER_SLOT` (5) ; au-delà, le **message le plus ancien est écarté**. Un texte identique poussé deux fois de suite est un **doublon** : il remplace l'entrée précédente au lieu de s'y ajouter, en réutilisant son id, et relance l'horloge de fermeture. La carte montre `count > 1` comme un compteur « N msgs » tandis que le corps montre encore un message à la fois — le plus récent, une fois sa fenêtre d'échange refermée (voir plus bas).

```hikari tsx
import { ref, onMounted } from "vue";
import { HToast, useToast } from "@celestia-island/hikari";

const toast = useToast();
const mounted = ref(false);

onMounted(() => {
  mounted.value = true;
  toast.success("Config saved");
  toast.show("Export queued", { type: "info" });
  toast.error("Upload failed");
});

export default () => (
  <div>
    <HToast />
    <p>{`Slots: ${toast.toasts.length}`}</p>
  </div>
);
```

```hikari rust
fn ignore_copy(_text: String) {}

rsx! {
    div {
        Toast { on_copy: Some(Callback::new(ignore_copy)) }
    }
}
```

La carte TSX amorce trois emplacements au montage — un succès vert, une information bleue et une erreur rouge — chacun avec son propre glyphe et sa propre horloge. La carte Rust est une **image fixe** : rien n'est poussé, donc la pile est la colonne vide. L'API de magasin de ce côté est `use_toast()`, un descripteur `ToastStore` copiable avec `success`, `error`, `show`, `push`, `loading`, `remove` et `slots`.

## Le bouton d'action, le bouton de copie et le ✕ de fermeture

Une action en ligne (`action.label` + `action.onClick`, aujourd'hui « Undo » après une suppression) est **possédée par la dernière poussée** : chaque poussée la pose ou l'efface, donc un message ordinaire retire le bouton de l'emplacement partagé. L'action est à usage unique et la carte est fermée **d'abord**, le gestionnaire s'exécute **ensuite** — un gestionnaire qui lève ne peut pas garder à l'écran une notification déjà fermée. `copyable` est une mise à niveau monotone (un `true` explicite l'active pour tout l'emplacement et il ne se désactive jamais) et vaut `true` par défaut pour `error` / `warning` seulement ; la charge de copie est chaque message empilé joint par une ligne vide. Le ✕ retire toujours l'emplacement.

L'hôte Rust fournit lui-même le puits de presse-papiers : `Toast { on_copy }` est un `Callback<String>` qui reçoit ce texte joint, parce que la crate n'expose aucune opération de presse-papiers. Dans `ToastItemView`, la même couture est `on_copy`.

```hikari rust
rsx! {
    div {
        ToastItemView {
            slot: ToastSlot {
                id: 1,
                toast_type: ToastType::Error,
                messages: vec![
                    ToastMessage { id: 1, text: "Upload failed: 503 from storage".to_string() },
                    ToastMessage { id: 2, text: "Upload failed: 504 from storage".to_string() },
                ],
                duration: Some(30000),
                copyable: true,
                action: Some(ToastAction {
                    label: "Retry".to_string(),
                    on_click: None,
                }),
            },
            displayed: Some(ToastMessage {
                id: 2,
                text: "Upload failed: 504 from storage".to_string(),
            }),
        }
    }
}
```

```hikari tsx
import { onMounted } from "vue";
import { HToast, useToast } from "@celestia-island/hikari";

export default () => {
  const toast = useToast();
  onMounted(() => {
    toast.show("Upload failed: 503 from storage", {
      type: "error",
      copyable: true,
      action: { label: "Retry", onClick: () => {} },
    });
    toast.show("Upload failed: 504 from storage", { type: "error", copyable: true });
  });
  return <HToast />;
};
```

Un emplacement, deux messages, le plus récent affiché, le compteur lisant « 2 msgs ». La carte porte l'action en ligne, le bouton de copie et le ✕ — trois contrôles sur une rangée. La carte Vue est vivante : le ✕ retire du magasin de toasts — un singleton de module que la page de documentation partage —, le bouton de copie écrit dans le presse-papiers, et Retry exécute un rappel sans effet. La carte Rust est une image fixe — ses contrôles n'agissent pas.

## Minutage, rotation et écarts Rust

Chaque type a une durée par défaut : `error` / `warning` 30 s, `success` / `info` 3 s, `loading` jamais (`0`) ; une `duration` par appel la supplante et `0` signifie « attendre le ✕ ». L'horloge **redémarre à chaque poussée** sur l'emplacement. Quand plusieurs messages sont empilés, le corps bascule en out-in vers le plus récent (une fenêtre d'environ 150 ms) — la carte que montre une capture est une seule image de cette rotation, jamais l'animation.

> **Écarts Rust, déclarés dans la source.** Le magasin est un thread-local partagé par chaque hôte `Toast`, si bien que deux hôtes montés rendent la même pile ; les classes de transition `hk-toast-enter/leave/move` de la feuille et l'épinglage de géométrie de sortie ne sont pas reproduits (un emplacement retiré a disparu à la peinture suivante) ; le conteneur se rend sur place — c'est `position: fixed` qui fait le travail — et perd la clôture d'empilement de la racine de surcouche ; `error` utilise `MdiIcon::Alert` et `success` `MdiIcon::Check` parce que les `XCircle` / ces noms dessinent `circle-alert` et `check` de lucide, et non les jumeaux `XCircle` / `CheckCircle` de Vue.

> **Littéraux numériques.** Les exemples orthographient les durées sans séparateur de chiffres (`Some(30000)`), conformément à la lecture des défauts du type (30 s pour `error` / `warning`, 3 s pour `success` / `info`). C'est du style, pas une limite — des littéraux groupés comme `Some(30_000)` sont du Rust ordinaire et compilent.

> **Manque Rust.** `Toast` / `ToastItemView` ne prennent aucun prop d'icône en Rust : `ToastItemViewProps` vaut `slot`, `displayed`, `on_remove`, `on_copy`. Passer `icon: …` dans un bloc `rsx!` échoue avec `error[E0560]: struct 'hikari_components::ToastItemViewProps' has no field named 'icon'`. Rendre `Toast` lui-même compile bien — il monte le conteneur du magasin thread-local et imprime ce que le magasin détient déjà (`Toast {}` rend un `div.hk-toast-container` vide), ce qui est la capture honnête d'un hôte qui n'a encore rien poussé.

```hikari tsx
import { ref, onMounted } from "vue";
import { HToast, useToast } from "@celestia-island/hikari";

const toast = useToast();
const mounted = ref(false);

onMounted(() => {
  mounted.value = true;
  toast.show("Preparing export", { type: "info", action: { label: "Undo", onClick: () => toast.show("Export cancelled") } });
});

export default () => (
  <div>
    <HToast teleport={false} />
    <p>{`Slots: ${toast.toasts.length}`}</p>
  </div>
);
```

```hikari rust
rsx! {
    div {
        ToastItemView {
            slot: ToastSlot {
                id: 2,
                toast_type: ToastType::Warning,
                messages: vec![ToastMessage {
                    id: 3,
                    text: "Disk is 91% full".to_string(),
                }],
                duration: Some(30000),
                copyable: true,
                action: None,
            },
            displayed: Some(ToastMessage {
                id: 3,
                text: "Disk is 91% full".to_string(),
            }),
        }
    }
}
```

La carte TSX monte la pile avec `teleport: false`, la face pour les coquilles d'hôte qui possèdent leur propre contexte d'empilement — où la bande téléportée serait peinte par-dessus par l'arrière-plan de la coquille elle-même. La carte Rust est la forme à message unique : un avertissement, bouton de copie, pas de compteur, pas d'action.

<!-- api:start -->
## API

### Vue

**Propriétés**

| Nom | Type | Défaut | Obligatoire |
| --- | --- | --- | --- |
| `teleport` | `Boolean` | `true` | — |

### Rust

**Propriétés** — `Toast`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `on_copy` | `Option<Callback<String>>` | `None` | Copy sink for the per-item copy button: receives the slot's messages joined by a blank line (Vue: the item's own `useClipboard()`). |
| `class` | `String` | `""` | — |


**Propriétés** — `ToastItemView`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `slot` | `ToastSlot` | `Default::default()` | The aggregated slot (Vue: the item's `toast` prop). |
| `displayed` | `Option<ToastMessage>` | `None` | The message the rotation gate displays (Vue: `displayedMessage`); `None` renders empty text. |
| `on_remove` | `Option<Callback<u64>>` | `None` | Fired with the slot id when the ✕ or the inline action dismisses it (Vue: the `remove` emit). |
| `on_copy` | `Option<Callback<String>>` | `None` | Fired with the joined text when the copy button is clicked. |

<!-- api:end -->

## Accessibilité

- Chaque carte est sa propre région live : `role="alert"` + `aria-live="assertive"` pour `error`, `role="status"` + `aria-live="polite"` pour tout autre type. Les erreurs interrompent donc un lecteur d'écran, le reste s'empile derrière ce qu'il est en train de dire.
- Le compteur (« 2 msgs ») est du texte ordinaire dans la région live, donc il est annoncé avec le message à côté duquel il repose — pas comme une mise à jour séparée.
- Les contrôles de copie et de fermeture sont de vrais boutons avec des noms accessibles pris des chaînes i18n `hikari::toast.copy` / `hikari::toast.close` (et `title` pour l'indice au survol) ; le libellé visible de l'action en ligne **est** son nom — Vue n'ajoute aucun `title` à dessein, pour que l'infobulle ne répète jamais le bouton.
- Le span du message porte `title` = le texte entier, la seule affordance de survol pour un message rogné à trois lignes.
- La pile est une colonne fixe sans rôle de repère et sans rien de focalisable propre hormis les boutons de chaque carte ; une notification ne prend jamais le focus, donc un utilisateur au clavier n'atteint ses boutons qu'en tabulant dans le coin.

## Composants associés

- [BlockingToast](./blocking-toast.md) — l'invite en forme de notification qui attend une réponse.
- [PersistentToast](./persistent-toast.md) — la puce de barre d'habillage qui reste tant qu'une condition tient.
- [PersistentToastGroup](./persistent-toast-group.md) — une rangée de ces puces avec un débordement « +N ».
- [IconButton](./icon-button.md) — les sièges de copie / fermeture sur lesquels repose la carte.
