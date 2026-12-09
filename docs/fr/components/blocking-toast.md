---
title: Notification bloquante
icon: octagon-alert
component:
  layer: layer2
  group: popovers
  order: 190
  vue: HkBlockingToast
  rust: BlockingToast
  rust_parts: [BlockingToastCard]
---

# BlockingToast Notification bloquante

`HkBlockingToast` rend les invites de consentement en forme de notification qui bloquent le flux : une carte compacte dans la même colonne fixe en haut de fin qu'utilise la pile transitoire, portant un glyphe de teinte, un titre en gras facultatif, le message, un bouton Confirmer et une croix Annuler. Elle ne se ferme jamais d'elle-même — le flux attend la réponse de l'utilisateur, ou un délai facultatif. C'est le moteur de rendu de la porte `useBlockingToast` / `use_blocking_toast` ; `BlockingToastCard` est la carte unique (Vue : `HkBlockingToastCard`), documentée avec l'hôte qui la dispose.

- Recourez-y quand la réponse bloque l'appelant — « Remove this device? », « Let this group's admins view your usage? » — et qu'un dialogue modal centré serait trop lourd.
- Un message que l'utilisateur peut ignorer est une [Toast](./toast.md) ; une condition qui reste vraie un moment est une [PersistentToast](./persistent-toast.md).
- Les invites **s'empilent** : chaque appel à `showBlockingToast` rend sa propre carte immédiatement et se résout indépendamment. Une seconde invite n'attend jamais la première.

## Importation

```tsx
import {
  HBlockingToast,
  useBlockingToast,
  showBlockingToast,
  resolveBlockingToast,
  clearBlockingToasts,
} from "@celestia-island/hikari";
import type { BlockingToastItem, BlockingToastOptions, BlockingToastVariant } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // BlockingToast, BlockingToastCard, BlockingToastItem,
                                   // BlockingToastOptions, BlockingToastVariant, BlockingToastOutcome,
                                   // BlockingToastStore, use_blocking_toast, show_blocking_toast,
                                   // resolve_blocking_toast, clear_blocking_toasts, blocking_toast_timeout_ms
use hikari_components::prelude::*; // BlockingToastProps, BlockingToastCardProps, rsx!, VNode, Callback
```

Le composant Vue est exporté comme **`HBlockingToast`** (et non `HkBlockingToast`). La forme Rust est `BlockingToast(BlockingToastProps { … })` pour l'hôte et `BlockingToastCard(BlockingToastCardProps { … })` pour une carte.

## Poser une question : promesse en Vue, fonctions de rappel en Rust

`showBlockingToast(message, options)` renvoie une `Promise<boolean>` en Vue : `true` sur Confirmer, `false` sur Annuler **ou** sur expiration du délai. La porte Rust n'a rien à attendre, donc le résultat arrive par fonctions de rappel — `on_confirm`, `on_cancel`, `on_timeout` sur `BlockingToastOptions` — et les deux issues que Vue replie ensemble sont gardées distinctes, parce qu'une expiration veut habituellement une formulation différente. Passez le même gestionnaire à `on_cancel` et à `on_timeout` pour retrouver la forme de Vue. `resolveBlockingToast(id, true)` résout une invite par programme ; `clearBlockingToasts()` résout chaque invite en attente comme annulée.

La porte se rend depuis une file, donc montez l'hôte **une fois** au niveau de la coquille, à côté de l'hôte de notifications. Chaque carte porte `role="alertdialog"` et `aria-label` = `title ?? message` ; le bouton Confirmer est `danger` sur la carte danger et `primary` sur les deux autres, toujours petit ; l'Annuler est la croix ghost maison de taille 24 dont le nom accessible est le libellé d'annulation résolu, et l'ordre des boutons est **le primaire d'abord (à gauche), la fermeture ensuite (à droite)** — le même ordre que les autres surfaces de confirmation.

```hikari tsx
import { ref } from "vue";
import { HBlockingToast, showBlockingToast } from "@celestia-island/hikari";

const answer = ref<string | null>(null);

async function removeDevice() {
  const confirmed = await showBlockingToast("Disconnect `laptop-14` from your account?", {
    title: "Remove device",
    confirmLabel: "Remove",
    cancelLabel: "Keep device",
    variant: "danger",
    timeoutMs: 30000,
  });
  answer.value = confirmed ? "removed" : "kept";
}

removeDevice();

export default () => (
  <div>
    <HBlockingToast />
    <p>{`Decision: ${answer.value ?? "pending"}`}</p>
  </div>
);
```

```hikari rust
rsx! {
    div {
        BlockingToastCard {
            item: BlockingToastItem {
                id: 4002,
                title: Some("Remove device".to_string()),
                message: "Disconnect `laptop-14` from your account?".to_string(),
                confirm_label: Some("Remove".to_string()),
                cancel_label: Some("Keep device".to_string()),
                variant: BlockingToastVariant::Danger,
                timeout_ms: blocking_toast_timeout_ms(Some(30000)),
                ..Default::default()
            },
        }
    }
}
```

Les deux cartes posent la même question. La TSX est active : pressez Remove ou Keep device et la ligne en dessous bascule sur `removed` ou `kept` ; laissez-la 30 secondes et elle bascule sur `kept` — une expiration résout `false`, la même valeur qu'une annulation. La carte Rust est une image fixe : la teinte danger, le glyphe `Alert`, Remove dans le bouton danger et Keep device comme nom de la croix ; la presser dans un exemple ne résout rien, parce que la page de documentation ne monte aucun magasin.

## Teintes, libellés et les jointures Rust

Trois teintes : `info` (par défaut, « Confirm »), `warning` (un glyphe `AlertTriangle`) et `danger` (la destructrice). Chaque libellé retombe sur l'i18n — `hikari::blockingToast.confirm` / `hikari::blockingToast.cancel` — si bien qu'une carte sans `confirmLabel` / `cancelLabel` se lit encore dans la langue de l'utilisateur ; le texte d'annulation vit **uniquement** dans le nom accessible de la croix (`aria-label` + `title`), jamais comme texte visible.

> **Écarts Rust, déclarés dans la source.** Le bouton de confirmation Rust émet directement le contrat `hk-btn*` (`hk-btn hk-btn-primary hk-btn-sm`) au lieu de composer le `Button` de Rust — qui est désormais le miroir du `HButton` canonique et émet les mêmes classes `hk-btn*`, si bien que l'écart est de forme de code, pas de balisage ; le conteneur est rendu sur place sans z-index en ligne par carte (la bande de la feuille ordonne les cartes, la plus récente en dernier) ; les transitions et l'épinglage de géométrie de sortie ne sont pas reproduits ; et le glyphe danger est `MdiIcon::Alert` parce que les `XCircle` / `CheckCircle` de lucide ne sont pas le glyphe que dessinent ces noms (le paquet contient `circle-alert` et `check`).

> **Manque Rust.** `BlockingToast` prend ses props comme `items` (`Option<Vec<BlockingToastItem>>`, `None` rend la file partagée) — il n'y a aucun prop par lequel une page de documentation puisse montrer les cartes qu'elle n'a pas mises en file, et `BlockingToast { items: … }` dans une barrière ne construit pas : `error[E0422]: cannot find struct, variant or union type 'BlockingToastProps' in this scope`. `BlockingToastOptions` porte aussi `on_confirm` / `on_cancel` / `on_timeout` là où les options de Vue ne portent que des données, donc construisez les cartes directement avec `BlockingToastItem` ; `timeout_ms: blocking_toast_timeout_ms(Some(n))` est la même normalisation que le magasin applique (`Some(0)` signifie « pas de délai »).

```hikari rust
rsx! {
    div {
        BlockingToastCard {
            item: BlockingToastItem {
                id: 4001,
                title: Some("Attack blocked".to_string()),
                message: "snowfox tried to take 14 damage; 6 absorbed by the ward.".to_string(),
                confirm_label: Some("Retaliate".to_string()),
                variant: BlockingToastVariant::Warning,
                ..Default::default()
            },
        }
    }
}
```

Une carte d'avertissement sur la même surface : le glyphe triangle, une ligne de titre, le message, et Retaliate comme libellé de confirmation. `cancel_label` est laissé vide, donc la croix est nommée par le défaut i18n « Cancel » — le chemin de repli, pas un nom manquant.

<!-- api:start -->
## API

### Vue

### Rust

**Propriétés** — `BlockingToast`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `items` | `Option<Vec<BlockingToastItem>>` | `None` | Render exactly these cards instead of the shared queue (keeps the card layer usable standalone / in tests). |
| `class` | `String` | `""` | — |


**Propriétés** — `BlockingToastCard`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `item` | `BlockingToastItem` | `Default::default()` | — |
| `on_resolve` | `Option<Callback<bool>>` | `None` | Fired with `true` on confirm and `false` on cancel (Vue: the `confirm` / `cancel` emits). |

<!-- api:end -->

## Accessibilité

- La carte est `role="alertdialog"` avec `aria-label` = `title ?? message`, si bien qu'une annonce nomme la question plutôt que de lire le corps brut.
- Distincte d'un dialogue modal : il n'y a ni piège de focus, ni verrou de défilement, ni focus initial — l'utilisateur continue de travailler ailleurs pendant que l'invite attend. La carte s'atteint par l'ordre de tabulation normal, et ce n'est **pas** une région live, donc une invite en file n'est pas réannoncée à chaque mise à jour sans rapport.
- Le texte visible du bouton Confirmer est son nom. Le contrôle Annuler est un bouton à icône dont l'`aria-label` et le `title` sont le libellé d'annulation résolu, donc « Keep device » est entendu même si le bouton n'affiche qu'une croix.
- L'ordre code le sens deux fois : le glyphe nomme la teinte, et l'ordre primaire/fermeture (confirmer à gauche, annuler à droite) est la convention maison de toutes les surfaces de confirmation.
- L'expiration est silencieuse pour les technologies d'assistance : rien n'annonce qu'une invite va expirer. Si l'échéance compte, dites-le dans le message.

## Composants associés

- [Toast](./toast.md) — la pile transitoire à côté de laquelle ces cartes se placent.
- [IconButton](./icon-button.md) — le siège de la croix ghost sur laquelle repose l'annulation.
- [Button](./button.md) — la famille de boutons dont le clone de confirmation emprunte l'espacement et le libellé.
- [PersistentToast](./persistent-toast.md) — une puce qui reste tant qu'une condition tient, au lieu de poser une question une fois.
