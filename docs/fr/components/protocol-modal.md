---
title: ProtocolModal Dialogue de protocole
icon: scroll-text
component:
  layer: layer2
  group: dialogs
  order: 80
  vue: HkProtocolModal
  rust: ProtocolModal
---

# ProtocolModal Dialogue de protocole

`HkProtocolModal` est le dialogue modal de conditions d'utilisation / CLUF / confidentialité : un corps markdown que l'utilisateur doit lire, avec un verbe Refuser et un verbe Accepter en bas. C'est une composition fine au-dessus de [Modal](./modal.md) — le cadre, l'arrière-plan et les chemins de fermeture appartiennent au dialogue modal — et son contrat propre porte sur ce que « accepter » signifie pour une surface dont le corps est un document.

- Recourez-y quand l'utilisateur doit accepter quelque chose avant de continuer : une licence au premier démarrage, un avis de traitement des données, un nouveau consentement après un changement de politique.
- Recourez à [ConfirmDialog](./confirm-dialog.md) quand la question tient en une phrase et qu'aucune lecture n'est nécessaire ; un protocole dont le texte est un paragraphe appartient là-bas, pas ici.
- Le corps est toujours du markdown (`content`), jamais un slot : les deux implémentations le rendent avec des moteurs de rendu différents, et cette différence est documentée plus bas plutôt que cachée.

## Importation

```tsx
import { HkProtocolModal } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // ProtocolModal, ProtocolModalAction, ProtocolModalVerb
use hikari_components::prelude::*; // ProtocolModalProps, rsx!, VNode, EventHandler
```

La forme Rust est une fonction ordinaire, `ProtocolModal(ProtocolModalProps { … })`. Dans `rsx!`, chaque prop peut être omise ; avec `open: false` (par défaut), il ne rend rien du tout.

## Ouverture contrôlée, et les trois verbes de pied

`modelValue` (Rust : `open`) est l'état de l'appelant. Fermer le cadre — le ✕, une pression sur l'arrière-plan, Échap — n'émet que `update:modelValue` avec `false` ; si cela compte comme un refus est la décision de l'appelant, ce qui est exactement l'intérêt d'un protocole : une fermeture n'est pas un refus.

Accepter et refuser sont des émissions séparées (`accept` / `decline`, Rust `on_accept` / `on_decline`), et **le composant ne se ferme pas lui-même après l'une ou l'autre** — c'est l'appelant qui décide de ce que signifie accepter (enregistrer le consentement, puis fermer ; enregistrer un refus, puis fermer avec une issue différente). Les aides Rust mises en avant sont des fonctions pures sur la même règle : `protocol_modal_actions(content, accept_label, decline_label)` renvoie les trois verbes dans l'ordre de Vue et avec les drapeaux d'activation de Vue, et `protocol_modal_can_accept(content)` est la barrière.

L'ordre du pied est Copier, Refuser, Accepter, avec les voix secondaire, secondaire, primaire. L'ordre et les drapeaux désactivés ne sont pas cosmétiques : Copier et Accepter sont tous deux conditionnés à un `content` non vide, si bien qu'un dialogue modal dont le document a échoué à charger ne peut pas être accepté — et une chaîne vide est la seule valeur qui filtre, des espaces sont du contenu.

```hikari tsx
import { HkProtocolModal } from "@celestia-island/hikari";

const terms = `## Data processing

We process the workspace name and the e-mail address of each member.

- **Storage** — in the region you picked at sign-up.
- **Retention** — deleted projects are purged after 30 days.

You can revoke this consent at any time in the workspace settings.`;

export default () => (
  <HkProtocolModal
    modelValue
    title="Data processing agreement"
    content={terms}
    acceptLabel="Accept"
    declineLabel="Decline"
    onUpdate:modelValue={() => {}}
    onAccept={() => {}}
    onDecline={() => {}}
  />
);
```

```hikari rust
rsx! {
    ProtocolModal {
        open: true,
        title: Some("Data processing agreement".to_string()),
        content: "## Data processing\n\nWe process the workspace name and the e-mail address of each member.\n\n- **Storage** — in the region you picked at sign-up.\n- **Retention** — deleted projects are purged after 30 days.".to_string(),
        accept_label: Some("Accept".to_string()),
        decline_label: Some("Decline".to_string()),
    }
}
```

Les deux cartes peignent le document ouvert : le cadre de 48 rem, la rangée de titre avec son ✕, le markdown rendu et les trois verbes. Les verbes de la carte TSX émettent et ne ferment pas ; ceux de la carte Rust sont câblés de la même façon, mais une capture n'exécute aucun gestionnaire.

## Largeur, la règle d'une seule barre de défilement et les écrans étroits

`width` prend un préréglage (`xs` … `xl`) ou n'importe quelle valeur CSS de `max-width`, et vaut `48rem` par défaut — plus large qu'un dialogue de formulaire parce que le corps est de la prose à une mesure lisible. `[D]` La forme Vue type le prop comme `ModalWidth` (les préréglages nommés) ; toute autre longueur CSS fonctionne à l'exécution, mais la forme Rust prend une simple `String` et la différence porte sur la sévérité du contrôle de type, pas sur le comportement.

Il n'y a exactement qu'une barre de défilement par fenêtre : le corps grandit avec son contenu et le défileur de corps de [Modal](./modal.md) est le seul. L'ancien prop `bodyHeight` — une région défilante plafonnée en hauteur nichée dans le défileur propre du dialogue modal, c'est-à-dire le double défilement que cette bibliothèque existe pour retirer — a été retiré comme API morte ; aucun consommateur de la famille ne l'a jamais passé. L'enveloppe `.s-protocol-modal` est une classe d'accroche de coquille, pas une surface peinte : tout le visuel vient de la feuille propre au dialogue modal.

Sur téléphone, le dialogue modal s'amarre en feuille basse, et le même défileur unique la suit ; la prose se remet en page à la largeur de la feuille, et la bande de pied reste épinglée sous le corps.

```hikari tsx
import { HkProtocolModal } from "@celestia-island/hikari";
import { ref } from "vue";

const open = ref(true);

export default () => (
  <div>
    <button type="button" onClick={() => { open.value = true; }}>Read the notice</button>
    <HkProtocolModal
      modelValue={open.value}
      title="Privacy notice"
      width="36rem"
      content={"# Privacy\n\nWe keep the smallest set of records that lets the product work."}
      onUpdate:modelValue={(value: boolean) => { open.value = value; }}
      onAccept={() => {}}
      onDecline={() => {}}
    />
  </div>
);
```

```hikari rust
rsx! {
    ProtocolModal {
        open: true,
        title: Some("Privacy notice".to_string()),
        width: "36rem".to_string(),
        content: "# Privacy\n\nWe keep the smallest set of records that lets the product work.".to_string(),
    }
}
```

La carte TSX ouvre une vraie fenêtre plus étroite avec un protocole d'un paragraphe ; la carte Rust déclare le même cadre de 36 rem dans son état ouvert. Avec un seul paragraphe, il n'y a pas de barre de défilement à proprement parler — la règle d'une seule barre ne devient visible que quand le document est long, ce qui est la section suivante.

## Markdown, le verbe de copie et les deux moteurs de rendu

**Les moteurs de rendu diffèrent.** Vue rend par `HMarkdownRenderer` (un pipeline `marked`, assaini par DOMPurify dans le navigateur). Le miroir Rust rend par son propre `MarkdownRenderer`, un moteur de rendu déterministe unique qui échappe la source et n'injecte jamais de HTML brut d'hôte. La classe d'enveloppe est identique à l'octet, si bien que les deux cartes se ressemblent pour les titres, listes, emphases et citations ordinaires — mais ce ne sont pas le même moteur, et un protocole qui s'appuie sur du HTML brut se rendra différemment.

**Le verbe de copie appartient à l'hôte côté Rust.** Copier de Vue exécute le service de presse-papiers avec une notification ; wasip2 n'a pas de presse-papiers et cette version n'a pas d'hôte de notifications, donc le miroir Rust rapporte la pression par `on_copy` et c'est l'hôte qui fait la copie (et toute confirmation). Le bouton reste conditionné au contenu, donc il n'est jamais actif sans rien à copier.

**[D]** La forme Rust rend ses verbes par le slot `footer` du dialogue modal plutôt que par sa liste `footer_actions`. L'`ModalAction` du miroir porte bien un `on_click`, mais c'est un `EventHandler<()>` — une charge utile unité — alors que ces trois verbes ont besoin de la barrière de contenu et de l'identité du verbe dans le gestionnaire ; le slot laisse chaque bouton être bâti avec les deux, si bien que le DOM est la même bande `.hk-modal-footer` avec les mêmes trois petits boutons dans le même ordre, et chaque gestionnaire vivant.

```hikari tsx
import { HkProtocolModal } from "@celestia-island/hikari";
import { ref } from "vue";

const open = ref(true);

export default () => (
  <div>
    <button type="button" onClick={() => { open.value = true; }}>Open agreement</button>
    <HkProtocolModal
      modelValue={open.value}
      content={""}
      onUpdate:modelValue={(value: boolean) => { open.value = value; }}
      onAccept={() => {}}
      onDecline={() => {}}
    />
  </div>
);
```

```hikari rust
rsx! {
    ProtocolModal {
        open: true,
        title: Some("Agreement".to_string()),
        content: String::new(),
    }
}
```

Les deux cartes montrent le protocole **vide** : `content` vaut `""` des deux côtés, donc Copier et Accepter portent l'attribut natif `disabled` et seul Refuser est vivant. Les titres sont les deux replis : la carte TSX omet `title` et obtient le « Agreement » localisé, la carte Rust le passe explicitement. C'est l'état dans lequel une page atterrit quand sa récupération de document échoue — et c'est pourquoi la barrière compte : un utilisateur peut toujours refuser un protocole vide, et jamais l'accepter.

## Interaction

L'exemple interactif garde le drapeau d'ouverture dans une `ref` et traite Accepter comme une décision que la page possède : accepter enregistre le consentement puis ferme, refuser enregistre le refus puis ferme. Le composant lui-même n'écrit jamais `modelValue` après un verbe. Le côté Rust de cette carte est la forme déclarative ci-dessus ; une capture n'a aucun gestionnaire à exécuter.

```hikari tsx
import { HkProtocolModal } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const open = ref(false);
const decision = ref("No answer yet.");
const row: CSSProperties = { display: "flex", gap: "12px", alignItems: "center", flexWrap: "wrap" };

export default () => (
  <div style={row}>
    <button type="button" onClick={() => { open.value = true; }}>Review terms</button>
    <span>{decision.value}</span>
    <HkProtocolModal
      modelValue={open.value}
      title="Terms of service"
      content={"## Short version\n\nUse the service kindly, and keep your key to yourself."}
      onUpdate:modelValue={(value: boolean) => { open.value = value; decision.value = value ? decision.value : "Closed without a decision."; }}
      onAccept={() => { open.value = false; decision.value = "Accepted."; }}
      onDecline={() => { open.value = false; decision.value = "Declined."; }}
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
| `title` | `String` | `undefined` | — |
| `content` | `String` | `""` | — |
| `acceptLabel` | `String` | `undefined` | — |
| `declineLabel` | `String` | `undefined` | — |
| `closable` | `Boolean` | `true` | — |
| `width` | `String as PropType<ModalWidth>` | `"48rem"` | — |

**Événements**

| Événement | Argument |
| --- | --- |
| `update:modelValue` | `boolean` |
| `accept` | — |
| `decline` | — |

### Rust

**Propriétés** — `ProtocolModal`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `open` | `bool` | `false` | Controlled open state (Vue: `modelValue`, default false). |
| `title` | `Option<String>` | `None` | Modal title (Vue: `title`, defaulting to the bundle's "Agreement"). |
| `content` | `String` | `""` | The protocol body as markdown (Vue: `content`, default empty). |
| `accept_label` | `Option<String>` | `None` | Accept button label override (Vue: `acceptLabel`). |
| `decline_label` | `Option<String>` | `None` | Decline button label override (Vue: `declineLabel`). |
| `closable` | `bool` | `true` | Allow dismissing without a decision (✕ / overlay / Esc); Vue default true. |
| `width` | `String` | `"48rem".to_string()` | Modal width — a preset or any CSS max-width (Vue default `"48rem"`). |
| `on_open_change` | `Option<EventHandler<bool>>` | `None` | Fired with the requested open state (Vue: `update:modelValue`); the shell only ever requests `false`, and the caller decides whether close means decline. |
| `on_accept` | `Option<EventHandler<()>>` | `None` | The Accept verb (gated on content, like Vue's disabled button). |
| `on_decline` | `Option<EventHandler<()>>` | `None` | The Decline verb (always live). |
| `on_copy` | `Option<EventHandler<()>>` | `None` | The Copy verb — the mirror's stand-in for Vue's clipboard + toast service; the host copies `content` (see the header delta). |

<!-- api:end -->

## Accessibilité

- Le cadre est un dialogue [Modal](./modal.md) : `role="dialog"`, `aria-modal="true"`, `aria-label` tiré du titre (le « Agreement » localisé quand aucun n'est passé, et un titre explicitement vide reste vide — le `??` de Vue est nullesque).
- Le corps est de la sortie markdown ordinaire — titres, listes et emphases gardent leur sémantique native, si bien qu'un utilisateur de lecteur d'écran peut parcourir le document par titre. Gardez de vrais titres dans le protocole (`##`), pas des paragraphes gras.
- Les verbes sont de vrais boutons dans la bande de pied, dans l'ordre de lecture. Refuser vient avant Accepter, visuellement comme dans l'ordre de tabulation ; le verbe primaire est en dernier.
- Un Accepter désactivé est un bouton nativement `disabled` : il est annoncé comme indisponible et n'est pas focalisable. Comme un chargement de document échoué en est la cause habituelle, la page environnante devrait dire que le document a échoué plutôt que de laisser l'utilisateur deviner devant un verbe mort.
- Le ✕ ferme sans répondre. C'est délibéré, et c'est la raison pour laquelle le composant ne traite pas une fermeture comme un refus.
- Rust suit les mêmes attributs ; le piège de focus, la déduplication d'Échap et la restauration du focus ne viennent que du `role` / `tabindex` du miroir de dialogue modal — un hôte Rust place et restaure le focus lui-même.

## Composants associés

- [Modal](./modal.md) — le cadre, le défileur et le contrat de fermeture sur lesquels cette page se bâtit.
- [ConfirmDialog](./confirm-dialog.md) — la décision en une phrase, quand aucun document n'a à être lu.
- [MessageBox](./message-box.md) — le jumeau impératif, pour un consentement levé depuis un site d'appel.
- [Drawer](./drawer.md) — le panneau latéral, quand le document accompagne la page plutôt qu'il ne la garde.
