---
title: MessageBox Boîte de message
icon: message-square-warning
component:
  layer: layer2
  group: dialogs
  order: 60
  vue: HkMessageBox
  rust: MessageBox
---

# MessageBox Boîte de message

`HkMessageBox` est une boîte de message façon Windows : un petit dialogue modal de 26 rem qui montre un avis, pose une question oui/non, ou collecte **une** valeur. Ce n'est pas un composant côté Vue — c'est un objet service à trois méthodes de commande, dont chacune monte son propre hôte éphémère et renvoie une promesse pour la décision de l'utilisateur.

- Recourez-y depuis du code qui n'a pas d'arbre de rendu propre pour héberger un dialogue : un gestionnaire de clic, un gestionnaire de raccourci clavier, une confirmation de suppression dans le rappel d'une ligne de tableau. Le site d'appel attend la promesse et agit selon elle.
- La boîte est délibérément minimale — au plus un champ, pas de slots pour du contenu arbitraire. Dès qu'il vous faut deux champs, une case à cocher ou une liste, construisez un vrai [Modal](./modal.md) avec un formulaire dedans et montez-le comme composant.
- Le côté Rust est la forme inverse : `MessageBox` est un `#[component]` ordinaire qui rend la même boîte quand `open` est vrai, et rapporte par `on_resolve` — un miroir de composant, pas un service. La dernière section ci-dessous est cette différence.
- Pour une décision que la page *rend* réellement, [ConfirmDialog](./confirm-dialog.md) est le jumeau déclaratif avec le même ordre de boutons.

## Importation

```tsx
import { HkMessageBox, type HkMessageBoxOptions, type HkMessageBoxPrompt } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // MessageBox, MessageBoxKind, MessageBoxTone, MessageBoxOutcome,
                                   // MessageBoxPromptSpec
use hikari_components::prelude::*; // MessageBoxProps, rsx!, VNode, EventHandler
```

`HkMessageBox` est un objet littéral, pas un composant : `HkMessageBox.alert(options)` / `HkMessageBox.confirm(options)` / `HkMessageBox.prompt(options)` — rien d'autre n'y figure. La forme Rust est une fonction ordinaire, `MessageBox(MessageBoxProps { … })` ; dans `rsx!`, chaque prop peut être omise sauf `message`, et l'état d'ouverture vit dans le registre propre au composant plutôt que dans un prop.

## Trois commandes, trois types de promesse

`alert` résout `void` quand elle est écartée. `confirm` résout `true` sur le verbe de confirmation et `false` sur annulation, Échap ou pression sur l'arrière-plan. `prompt` résout la chaîne du champ sur confirmation et `null` sur toute fermeture. Dans tous les cas, les canaux de fermeture résolvent la promesse une fois — une course entre une annulation et une confirmation ne peut pas la résoudre deux fois, parce que chaque appel résout sa promesse derrière un drapeau à usage unique.

La boîte s'ouvre sur une macrotâche (`setTimeout(…, 0)`), jamais de façon synchrone dans la distribution du clic de l'appelant : une boîte montée en pleine distribution verrait ce même clic atteindre ses écouteurs au niveau du document fraîchement enregistrés et s'écarterait aussitôt. L'hôte est récupéré quand la transition de sortie se termine, ou au plus tard après 360 ms, avec un filet de sécurité de cinq minutes pour une boîte jamais répondue — un `afterLeave` perdu (un changement de route qui efface le DOM) ne doit pas laisser fuir une application.

`tone` fait deux choses à la fois : il choisit l'encre de l'icône et la voix du bouton de confirmation (`danger` → danger, tout le reste → primaire). Le bouton d'annulation est caché pour `alert` — une alerte n'a pas d'annulation par définition — et pour toute boîte avec `hideCancel`.

```hikari tsx
import { HkMessageBox } from "@celestia-island/hikari";

export default () => (
  <div style={{ display: "flex", gap: "12px", flexWrap: "wrap" }}>
    <button type="button" onClick={() => { void HkMessageBox.alert({ message: "The report was queued." }); }}>
      Alert
    </button>
    <button type="button" onClick={() => { void HkMessageBox.confirm({
      title: "Delete rule",
      message: "The rule stops running immediately.",
      tone: "danger",
      confirmText: "Delete",
      cancelText: "Keep",
    }); }}>
      Confirm
    </button>
    <button type="button" onClick={() => { void HkMessageBox.prompt({
      title: "Rename space",
      message: "Names are shown in every list and export.",
      prompt: { label: "Name", placeholder: "Workspace name", value: "" },
    }); }}>
      Prompt
    </button>
  </div>
);
```

```hikari rust
rsx! {
    MessageBox {
        kind: MessageBoxKind::Confirm,
        tone: MessageBoxTone::Danger,
        title: Some("Delete rule".to_string()),
        message: "The rule stops running immediately.".to_string(),
        confirm_text: Some("Delete".to_string()),
        cancel_text: Some("Keep".to_string()),
        request_id: Some("delete-rule-1".to_string()),
    }
}
```

La carte TSX est toute l'API : trois boutons, chacun déclenchant une commande. Pressez-en un et la boîte apparaît par-dessus la page. La carte Rust est la forme confirmation — un composant avec sa teinte, ses deux verbes et une identité de requête — parce qu'une capture n'exécute jamais de commande ; les variantes `alert` et `prompt` ont chacune leur propre carte Rust plus bas sur cette page.

Notez l'ordre des deux verbes : le bouton de confirmation vient en premier, l'annulation en second — la convention de bureau OK à gauche / annuler à droite partagée avec [ConfirmDialog](./confirm-dialog.md). Cet ordre n'est pas un retournement dépendant du RTL ; la rangée est disposée dans le sens en ligne.

## Le champ du prompt, et ce qui le valide

`prompt` est au plus un champ, décrit par `HkMessageBoxPrompt` : une `value` initiale, un `label`, un `placeholder`, un `type` de `"text" | "password" | "number"`, des fonctions de rendu `prefix` / `suffix` pour les affixes (une puce d'indicatif, une unité), et un crochet `validate(value)` à la confirmation. Côté Rust, la même forme est `MessageBoxPromptSpec` (`value` / `label` / `placeholder` / `input_type` / `prefix` / `suffix` / `validate`) ; ses affixes sont des slots `Option<Element>` plutôt que des fonctions de rendu, donc l'hôte passe `Some(rsx! { … })`. `validate` renvoie une chaîne d'erreur pour **bloquer** la confirmation ; la chaîne s'affiche sous le champ et la boîte reste ouverte. Une frappe fraîche efface une validation échouée, pour que l'utilisateur ne soit jamais piégé par un message périmé. Entrée confirme (Vue vérifie `isComposing`, pour qu'une liste de candidats IME ne soit pas une soumission).

Vide n'est pas un échec de validation par défaut : `validate` est la seule règle, donc une boîte sans validateur accepte une chaîne vide. Écrivez `validate: (value) => (value.trim() ? undefined : "Enter a name")` quand la valeur est obligatoire.

**[D]** Le miroir Rust rend l'`Input` de la crate en attendant que le miroir `HkInput` arrive, et ses lignes de libellé et de validation utilisent `.hk-message-box-prompt-label` / `.hk-message-box-prompt-error` — des classes que la feuille Vue ne style pas, si bien qu'elles se peignent comme des lignes ordinaires après le champ, là où Vue place l'erreur dans le slot d'erreur propre à l'input. Entrée confirme des deux côtés. Le validateur lui-même est un `Rc<dyn Fn(String) -> Option<String>>` (`MessageBoxPromptSpec::validate`) ; la carte ci-dessous le laisse `None` parce qu'une capture ne peut pas taper dans le champ pour montrer un cas d'échec.

```hikari tsx
import { HkMessageBox } from "@celestia-island/hikari";

export default () => (
  <button type="button" onClick={() => { void HkMessageBox.prompt({
    title: "New API key",
    message: "Give the key a recognisable name.",
    tone: "info",
    confirmText: "Create",
    prompt: {
      label: "Key name",
      placeholder: "ci-runner",
      type: "text",
      validate: (value: string) => (value.trim().length >= 3 ? undefined : "Use at least 3 characters"),
    },
  }); }}>
    Create a key
  </button>
);
```

```hikari rust
rsx! {
    MessageBox {
        kind: MessageBoxKind::Prompt,
        title: Some("New API key".to_string()),
        message: "Give the key a recognisable name.".to_string(),
        confirm_text: Some("Create".to_string()),
        request_id: Some("new-key-1".to_string()),
        prompt: Some(MessageBoxPromptSpec {
            value: "ci-runner".to_string(),
            label: Some("Key name".to_string()),
            placeholder: Some("ci-runner".to_string()),
            ..Default::default()
        }),
    }
}
```

La carte TSX exécute le validateur pour de vrai — pressez « Create a key », tapez un caractère, pressez Entrée et regardez l'erreur bloquer la confirmation jusqu'à la frappe suivante. La carte Rust déclare le même prompt prérempli de `ci-runner` ; une capture n'a pas de clavier, donc elle peint le champ et les verbes et rien d'autre.

## Le miroir Rust : un composant, pas un service

C'est la seule chose à comprendre avant de comparer les deux côtés. Le `HkMessageBox` de Vue *est* un service : `HkMessageBox.confirm({…})` crée l'application, la promesse et le démontage, et la seule chose que l'appelant détient jamais est la promesse. Rust n'a pas de promesse, donc `MessageBox` est un composant dont le cycle `open` est intégré dans un petit registre de module :

- La boîte ne se rend que tant que son entrée de registre est ouverte. L'entrée est indexée par `instance_key` (`"message-box"` par défaut ; deux boîtes sur une page doivent passer des clés différentes) et marquée par un `request_id`. **Un hôte qui réaffiche une boîte résolue doit passer un nouveau `request_id`** — le registre garde le drapeau de résolution, et la même requête après une résolution ne rendrait rien. Vue n'en a pas besoin, parce que chaque `show()` monte un hôte frais.
- Le résultat arrive sur `on_resolve` comme un `MessageBoxOutcome` : `AlertDismissed`, `Confirmed`, `Cancelled`, `PromptValue(String)` ou `PromptCancelled`. C'est la charge utile de la promesse aplatie en énumération, et la porte à usage unique vit dans le registre, si bien qu'une confirmation et une fermeture qui se courent dessus dans le même tick résolvent encore une seule fois.
- Le chemin de restauration n'est pas un `.then()` du site d'appel mais un drapeau possédé par l'hôte : l'hôte garde « quelle boîte est ouverte » — un `Signal<String>` d'identifiants de requête, ou un `Signal<Option<Request>>` — et le réécrit à `false`/`None` depuis `on_resolve`. C'est le même contrat possédé par l'appelant que tous les autres dialogues de la bibliothèque.
- `hide_cancel` reflète le `hideCancel` de Vue, et `kind` décide quels verbes existent : `Alert` n'a pas d'annulation, `Confirm` et `Prompt` en montrent une sauf si `hide_cancel` est posé.
- Le chemin d'erreur du champ du prompt est vivant dans le miroir, et l'arête Entrée-pour-confirmer aussi, par-dessus l'`Input` de la crate. Cet input n'a pas de variante mot de passe dans cette version (il retombe sur un champ `type="password"` ordinaire plutôt que sur la surface à points de canevas de Vue), donc un prompt `"password"` est masqué mais pas pointillé. Le chemin d'erreur lui-même : `MessageBoxPromptSpec::validate` est un `Rc<dyn Fn(String) -> Option<String>>`, exécuté avant que la confirmation ne se résolve, et toute chaîne renvoyée est stockée dans le registre et peinte sous le champ ; une frappe l'efface. Entrée confirme des deux côtés, mais Vue saute aussi une touche qui arrive en pleine composition (`isComposing`) tandis que le `KeyboardEvent` de cette pile ne porte pas un tel drapeau (la même note accueille la garde Entrée propre à `Input`), si bien qu'un Entrée qui confirme une liste de candidats IME soumettrait aussi la boîte.

`on_resolve` se déclenche exactement une fois par requête : Vue résout sa promesse à la résolution, et le miroir appelle le gestionnaire au même point, une fois par `request_id`. Une seconde résolution pour le même identifiant ne fait rien.

```hikari rust
rsx! {
    MessageBox {
        kind: MessageBoxKind::Alert,
        tone: MessageBoxTone::Success,
        title: Some("Invitation sent".to_string()),
        message: "Ana will receive the invite in a moment.".to_string(),
        confirm_text: Some("OK".to_string()),
        request_id: Some("invite-sent".to_string()),
    }
}
```

La boîte d'alerte : un verbe, pas d'annulation, le glyphe de coche de la teinte succès. Rien d'autre à l'écran — une alerte n'a rien à décider, et c'est pourquoi son bouton d'annulation n'existe pas plutôt que d'être caché en CSS.

## Interaction

`HkMessageBox` s'appelle depuis un gestionnaire et s'attend ; il n'y a aucun état de rendu à gérer. L'exemple ci-dessous est le site d'appel réaliste : une action destructrice qui demande d'abord et ne fait son travail qu'ensuite — et, dans un second appel, un prompt qui redemande tant que le validateur proteste. Le côté Rust de cette carte est la forme déclarative ci-dessus ; une capture n'a aucun gestionnaire à exécuter.

```hikari tsx
import { HkMessageBox } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const log = ref("Nothing asked yet.");
const row: CSSProperties = { display: "flex", gap: "12px", alignItems: "center", flexWrap: "wrap" };

async function removeAll() {
  const ok = await HkMessageBox.confirm({
    title: "Delete every draft",
    message: "Four drafts will be removed. This cannot be undone.",
    tone: "danger",
    confirmText: "Delete all",
    cancelText: "Keep them",
  });
  log.value = ok ? "Deleted four drafts." : "Kept the drafts.";
}

export default () => (
  <div style={row}>
    <button type="button" onClick={() => { void removeAll(); }}>Delete all drafts</button>
    <span>{log.value}</span>
  </div>
);
```

<!-- api:start -->
## API

### Vue

**Propriétés**

| Nom | Type | Défaut | Obligatoire |
| --- | --- | --- | --- |
| `title` | `String` | `undefined` | — |
| `message` | `String` | — | ✓ |
| `tone` | `String as PropType<NonNullable<HkMessageBoxOptions["tone"]>>` | `"info"` | — |
| `confirmText` | `String` | `undefined` | — |
| `cancelText` | `String` | `undefined` | — |
| `hideCancel` | `Boolean` | `false` | — |
| `prompt` | `Object as PropType<HkMessageBoxPrompt>` | `undefined` | — |
| `resolve` | `Function as PropType<Resolve>` | — | ✓ |
| `kind` | <code>String as PropType&lt;"alert" &#124; "confirm" &#124; "prompt"&gt;</code> | — | ✓ |
| `onSettled` | `Function as PropType<() => void>` | — | ✓ |

### Rust

**Propriétés** — `MessageBox`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `title` | `Option<String>` | `None` | — |
| `message` | `String` | `""` | Body text. |
| `tone` | `MessageBoxTone` | `MessageBoxTone::Info` | — |
| `confirm_text` | `Option<String>` | `None` | — |
| `cancel_text` | `Option<String>` | `None` | — |
| `hide_cancel` | `bool` | `false` | Hide the cancel button (pure notice; vue default false). |
| `prompt` | `Option<MessageBoxPromptSpec>` | `None` | Present for prompt boxes (exactly one field). |
| `kind` | `MessageBoxKind` | `MessageBoxKind::Alert` | — |
| `instance_key` | `String` | `"message-box".to_string()` | Registry key for the box's transient state (two boxes on one page must pass different keys; the default suits the usual singleton). |
| `request_id` | `Option<String>` | `None` | Request identity: when it changes, the box resets (open + field value + error). |
| `on_resolve` | `Option<EventHandler<MessageBoxOutcome>>` | `None` | Fires once when the box settles. |

<!-- api:end -->

## Accessibilité

- La boîte est un `role="dialog"` avec `aria-modal="true"`, nommée par son titre (`title`, sinon le repli localisé par type : « Notice », « Please confirm », « Input »). Échap, l'arrière-plan et le ✕ comptent tous comme une annulation, et la boîte ne reste jamais à moitié ouverte après une fermeture.
- Le message est du texte ordinaire — il n'est jamais interprété comme du HTML — et c'est le seul contenu de corps que la boîte accepte. Quand `tone="danger"`, le bloc de texte porte `role="alert"`, si bien qu'un lecteur d'écran annonce un message urgent à son apparition.
- Le glyphe de teinte est `aria-hidden` : l'urgence est dans les mots et dans la voix du bouton de confirmation, pas dans une couleur qu'un lecteur d'écran ne peut pas nommer.
- Le focus atterrit sur le premier contrôle du cadre (le bouton de confirmation) et revient à l'ouvreur à la fermeture — c'est le piège de [Modal](./modal.md). Côté Rust, il n'y a pas de piège ; c'est l'hôte qui place et restaure le focus.
- L'erreur du prompt est annoncée par le slot d'erreur propre à l'input, et le champ garde son libellé ; le bouton de confirmation de la boîte reste focalisable pour qu'un utilisateur au clavier puisse réessayer sans se déplacer.
- `confirmText` / `cancelText` sont des chaînes fournies par l'appelant, si bien qu'une commande qui doit être décrite précisément (« Delete 3 rules », pas « OK ») peut le dire. Gardez-les comme des verbes, pas des noms.

## Composants associés

- [ConfirmDialog](./confirm-dialog.md) — la même décision binaire sous forme de composant, pour les pages qui rendent déjà leurs dialogues.
- [Modal](./modal.md) — le cadre derrière la boîte, et le bon hôte dès qu'un formulaire dépasse un champ.
- [ProgressDialog](./progress-dialog.md) — le pendant longue durée, pour un travail qui survit à une réponse unique.
- [Toast](./toast.md) — l'avis non bloquant, pour tout ce que l'utilisateur n'a pas à acquitter.
