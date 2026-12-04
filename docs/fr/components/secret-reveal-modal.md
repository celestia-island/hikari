---
title: SecretRevealModal Dialogue de révélation de secret
icon: eye-off
component:
  layer: layer2
  group: dialogs
  order: 100
  vue: HkSecretRevealModal
  rust: SecretRevealModal
---

# SecretRevealModal Dialogue de révélation de secret

`HkSecretRevealModal` est le panneau de secret montré une seule fois : une clé d'API, un jeton ou un mot de passe généré s'affiche exactement une fois, avec un avis « shown only once » et un verbe de copie, parce que le service ne le remontrera jamais. La valeur est un prop — c'est l'appelant qui décide d'où elle vient et quand elle est jetée (en général à la fermeture).

- Recourez-y à la fin d'un flux de création, quand l'identifiant créé doit être copié avant de disparaître : une nouvelle clé d'API, un secret de signature, un lien d'invitation.
- Recourez à [MessageBox](./message-box.md) quand la valeur est une saisie que l'utilisateur *tape* ; ce panneau montre toujours une valeur que l'utilisateur ne possède pas encore.
- Le miroir Rust ajoute une barrière de révélation par maintien que la forme Vue n'a pas (voir la seconde section) — lisez cette différence avant de promettre « la valeur est à l'écran » dans un flux qui tourne des deux côtés.

## Importation

```tsx
import { HkSecretRevealModal } from "@celestia-island/hikari";
```

```rust
use hikari_components::theme::SecretRevealModal; // the mirror lives in `theme::`, not the crate root
use hikari_components::prelude::*;               // SecretRevealModalProps, rsx!, VNode, EventHandler
```

Deux faits d'importation comptent côté Rust. D'abord, **le miroir repose dans le module `theme`**, à côté des dialogues de réglages et de thème, et le `pub use theme::*` de la racine de la crate est masqué par sa liste explicite `pub use theme::{…}` (qui nomme le fournisseur, les palettes et les hooks, pas les dialogues) — donc le glob de racine de crate n'amène pas `SecretRevealModal`, et le chemin nommé est requis. Ensuite, les blocs de composant `rsx!` prennent un identifiant nu : c'est un `use hikari_components::theme::SecretRevealModal;` au niveau du bloc qui fait résoudre `SecretRevealModal { … }` dans la macro. Trois formes ont été essayées contre la barrière, et les trois résultats ci-dessous sont réels :

- `use hikari_components::theme::SecretRevealModal;` (au niveau du bloc) + `SecretRevealModal { … }` — **compile**, et c'est ce qu'utilisent les barrières ici (avec `SecretRevealModalProps` pris du prelude).
- `rsx! { theme::SecretRevealModal { … } }` — **échoue** : ``error: unexpected token`` with the caret under the `::` of the tag. Un bloc de composant prend un identifiant nu.
- `theme::SecretRevealModal(theme::SecretRevealModalProps { … })` comme appel de fonction ordinaire, son vnode rendu en `{node}` — **compile** : le chemin pleinement qualifié passe en Rust, juste pas dans un bloc de composant. `use hikari_components::theme::*;` marche aussi, au prix de tirer tous les noms du module theme dans la barrière.

`SecretRevealModalProps` *est* bien dans le prelude (elle est réexportée avec les autres props de thème), donc la seconde ligne suffit pour le type — le `use` nommé de la première ligne ne concerne que la fonction du composant elle-même.

## Le panneau : avis, boîte de valeur et verbe de copie

Le cadre est un [Modal](./modal.md) de 34 rem dont le titre se compose comme `"{label} — {title}"`, où `title` retombe sur le « Secret » localisé et `label` est le nom que l'appelant donne au secret (« API Key », « Webhook signing secret »). Un `title` explicite l'emporte entièrement sur la composition — y compris une chaîne vide, qui est le `??` de Vue sur la nullité et le `Some("")` du miroir.

Le corps est en trois parties. Une rangée d'avis (glyphe d'avertissement plus `notice`, « Shown only once » par défaut) — la phrase qui empêche l'utilisateur de fermer le dialogue trop tôt. Une boîte `code.s-secret-modal-value` tenant le secret avec `data-revealed` comme accroche d'état. Et une rangée d'actions avec le verbe de copie, qui est un `button` brut avec sa classe de feuille propre plutôt qu'un `Button` de la bibliothèque, et qui est conditionné à une `value` non vide exactement comme Vue le conditionne — les espaces comptent comme un secret.

Le pied est un seul verbe secondaire « Close » qui émet `update:modelValue(false)`. Copier ne ferme **pas** le panneau : une valeur mal collée a encore besoin d'une seconde copie.

```hikari tsx
import { HkSecretRevealModal } from "@celestia-island/hikari";

export default () => (
  <HkSecretRevealModal
    modelValue
    label="API Key"
    value="sk-live-5f2c9a7e41b8"
    notice="Copy it now — it will not be shown again."
    copyLabel="Copy key"
    onUpdate:modelValue={() => {}}
    onCopied={() => {}}
  />
);
```

```hikari rust
use hikari_components::theme::SecretRevealModal;
rsx! {
    SecretRevealModal {
        open: true,
        label: "API Key".to_string(),
        value: "sk-live-5f2c9a7e41b8".to_string(),
        notice: Some("Copy it now — it will not be shown again.".to_string()),
        copy_label: Some("Copy key".to_string()),
        revealed: true,
    }
}
```

Les deux cartes peignent le panneau. La carte TSX montre le secret en clair, parce que Vue le rend en clair ; la carte Rust passe `revealed: true` explicitement pour peindre le même état, puisqu'une capture n'exécute jamais de maintien. Retirez ce champ et la carte Rust masque la valeur — la section suivante explique pourquoi.

## La barrière Rust : maintenir pour révéler, et un masque fixe

**[D]** La forme Rust place la valeur derrière une révélation contrôlée que Vue n'a pas. `revealed` (`false` par défaut) décide de ce que contient la boîte `code` : vrai, le secret ; faux, un **masque fixe de huit puces** qui ne porte ni le secret ni sa longueur. Tant qu'il est masqué, la boîte porte aussi l'`aria-label` « Hold to show », et `data-revealed="false"` pour le style de l'hôte.

Le geste est celui de la famille souris : `mousedown` (bouton primaire seulement, et il appelle `preventDefault` pour qu'un maintien ne sélectionne jamais de texte) publie `true` par `on_reveal_request` ; `mouseup` et `mouseleave` publient `false`. Il n'y a pas de pointer-up au niveau du document dans cette pile, donc un `mousemove` rapportant `buttons == 0` sert de repli — c'est le relâchement qui a eu lieu quelque part où l'élément n'a jamais rien entendu. Un déplacement maintenu (n'importe quel bouton enfoncé) est sans effet. Un secret vide ne publie rien, pour qu'un maintien sur une boîte vide ne puisse révéler ce qui n'est pas là.

Deux conséquences qu'un hôte doit prévoir. Une pression tactile ne pilote pas la révélation d'elle-même — il n'y a aucune liaison `touch*`, seulement les événements de compatibilité souris que la plateforme de l'hôte synthétise pour une tape. Et l'état est un prop, donc rien ne se révèle tant que l'hôte n'écrit pas `revealed: true` ; c'est aussi pourquoi les barrières de cette page passent le drapeau explicitement, puisqu'une capture n'a aucun pointeur à maintenir.

```hikari rust
use hikari_components::theme::SecretRevealModal;
rsx! {
    SecretRevealModal {
        open: true,
        label: "Webhook signing secret".to_string(),
        value: "whsec_2f9c1b7d4a".to_string(),
    }
}
```

L'état par défaut : la boîte montre `••••••••` quelle que soit la longueur réelle du secret, le verbe de copie est vivant (la valeur est non vide), et le nom accessible dit à l'utilisateur que la valeur est cachée à dessein. C'est le défaut honnête pour un hôte Rust qui n'a pas encore câblé `on_reveal_request` — le panneau dégénère en « il y a un secret ici, appuyez pour le voir » au lieu de le laisser fuir sur une capture d'écran.

## Copie, et qui l'exécute

Le verbe de copie de Vue exécute le service de presse-papiers et confirme par une notification localisée ; `copied` ne se déclenche que si l'écriture a réussi, si bien qu'une permission de presse-papiers refusée est silencieuse plutôt qu'un faux succès. La barrière est la même des deux côtés : une `value` vide désactive le bouton, et le gestionnaire la re-vérifie, pour qu'un bouton désactivé ne puisse pas être déclenché par un clic synthétique égaré.

`[D]` wasip2 n'a pas de presse-papiers et cette version n'a pas d'hôte de notification, donc le miroir Rust rapporte la pression par `on_copied` et **c'est l'hôte** qui fait l'écriture (et toute confirmation). Le bouton reste conditionné au contenu — le panneau n'offre jamais une copie qui ne peut pas marcher — mais un hôte Rust qui ne fait rien sur `on_copied` livre un bouton qui ne fait visiblement rien.

```hikari rust
use hikari_components::theme::SecretRevealModal;
rsx! {
    SecretRevealModal {
        open: true,
        label: "Recovery code".to_string(),
        value: String::new(),
        revealed: true,
        notice: Some("Generate a key first.".to_string()),
        copy_label: Some("Copy code".to_string()),
    }
}
```

L'état vide : `value` vaut `""`, donc le verbe de copie se rend avec l'attribut natif `disabled` et seul Close est actionnable. C'est l'état dans lequel atterrit une page quand l'appel de création a échoué après l'ouverture du panneau — et c'est pourquoi le drapeau désactivé est un vrai attribut et non un style visuel.

## Interaction

L'exemple interactif garde à la fois le drapeau d'ouverture et l'accusé de copie dans l'hôte, ce qui est aussi la forme qu'utilise un hôte Rust pour `revealed`. Le côté Rust de cette carte est la forme déclarative ci-dessus : une capture n'exécute aucun gestionnaire ni aucun maintien.

```hikari tsx
import { HkSecretRevealModal } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const open = ref(false);
const copied = ref("Not copied yet.");
const row: CSSProperties = { display: "flex", gap: "12px", alignItems: "center", flexWrap: "wrap" };

export default () => (
  <div style={row}>
    <button type="button" onClick={() => { open.value = true; }}>Create a key</button>
    <span>{copied.value}</span>
    <HkSecretRevealModal
      modelValue={open.value}
      label="Deploy key"
      value="dk_71c0a4e9b3"
      onUpdate:modelValue={(value: boolean) => { open.value = value; }}
      onCopied={() => { copied.value = "Copied to the clipboard."; }}
    />
  </div>
);
```

<!-- api:start -->
## API

### Vue

**Propriétés**

| Nom | Type | Défaut | Obligatoire |
| --- | --- | --- | --- |
| `modelValue` | `Boolean` | `false` | — |
| `label` | `String` | — | ✓ |
| `value` | `String` | — | ✓ |
| `copyLabel` | `String` | `undefined` | — |
| `notice` | `String` | `undefined` | — |
| `title` | `String` | `undefined` | — |

**Événements**

| Événement | Argument |
| --- | --- |
| `update:modelValue` | `boolean` |
| `copied` | — |

### Rust

**Propriétés** — `SecretRevealModal`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `open` | `bool` | `false` | Controlled open state (Vue: `modelValue`). |
| `label` | `String` | `""` | Secret label (e.g. "API Key"). |
| `value` | `String` | `""` | The secret value to reveal. |
| `copy_label` | `Option<String>` | `None` | Copy button label override. |
| `notice` | `Option<String>` | `None` | "Shown once" notice override. |
| `title` | `Option<String>` | `None` | Modal title override (Vue: `title`). |
| `revealed` | `bool` | `false` | Controlled reveal state (the wave-brief hold channel — see the header deltas). |
| `on_reveal_request` | `Option<EventHandler<bool>>` | `None` | Fired with the requested reveal state: `true` on press (hold wants the secret), `false` on release / leave / buttonless move. |
| `on_copied` | `Option<EventHandler<()>>` | `None` | The copy verb — the host performs the clipboard write + toast. |
| `on_open_change` | `Option<EventHandler<bool>>` | `None` | Fired when the user asks to close (Vue: `update:modelValue`); the shell only ever requests `false`. |

<!-- api:end -->

## Accessibilité

- Le cadre est un dialogue [Modal](./modal.md) : `role="dialog"`, `aria-modal="true"`, nommé par le titre composé `"<label> — <title>"`. Passez un `label` précis — « API key » se lit mieux comme nom de dialogue que « Secret ».
- L'avis est la première chose dans l'ordre de lecture, parce que c'est l'instruction qui compte : un utilisateur de lecteur d'écran devrait entendre « shown only once » avant d'atteindre la valeur.
- La boîte de valeur est un élément `code` portant du texte ordinaire, donc elle se lit caractère par caractère à la demande et peut être sélectionnée. Il n'y a de masque dérivé de la longueur d'aucun côté qui laisserait fuir la taille du secret.
- Le verbe de copie est un vrai bouton conditionné au contenu. Désactivé, il est annoncé comme indisponible et sauté par la tabulation ; associez cet état à une explication visible si l'utilisateur peut l'atteindre (la rangée d'avis est le bon endroit).
- Côté Rust, tant que c'est masqué, la boîte de valeur porte l'`aria-label` « Hold to show » et `data-revealed="false"`. Le canal de révélation est un maintien de pointeur lié à la boîte `code` (`mousedown` / `mouseup` / `mouseleave` / `mousemove`), ce qui n'est pas une opération clavier — une surface Rust qui doit être entièrement opérable au clavier associe le panneau à son propre contrôle de révélation explicite qui écrit `revealed`.
- La confirmation de copie est visuelle (une notification) en Vue et de la responsabilité de l'hôte en Rust. Quelle que soit la confirmation que vous rendez, rendez-la comme du texte quelque part qu'un lecteur d'écran peut atteindre — un simple changement de couleur du bouton laisse ces utilisateurs sans l'accusé que la notification donne aux utilisateurs voyants.

## Composants associés

- [Modal](./modal.md) — le cadre et le contrat de fermeture sur lesquels repose le panneau.
- [MessageBox](./message-box.md) — l'invite impérative, pour une valeur que fournit l'utilisateur.
- [CopyBadge](./copy-badge.md) — l'affordance de copie en ligne, quand la valeur peut vivre sur la page.
- [ConfirmDialog](./confirm-dialog.md) — la confirmation avant qu'un secret ne soit tourné ou révoqué.
