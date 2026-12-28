---
title: Corps des réglages
icon: settings-2
component:
  layer: layer3
  group: onboarding-system
  order: 681
  parent: settings-dialog
  vue: HkSettingsBody
  rust: SettingsBody
---

# SettingsBody Corps des réglages

`HkSettingsBody` est la coquille de réglages sectionnée sans la fenêtre : un rail gauche d'entrées de section et un volet droit montrant la section active, qu'un hôte peut monter dans sa propre page, route ou tiroir. C'est la pièce que `HkSettingsDialog` enveloppe dans un [Modal](./modal.md), si bien que la surface intégrée à une page et le dialogue partagent une seule implémentation — les formes que les équipes d'hôtes fabriquaient à la main par application (l'anatomie de « la fenêtre de réglages classique ») sont maintenant un seul composant.

- Recourez-y quand les réglages méritent leur propre page ou route — un écran de réglages téléphone, une page de préférences d'espace de travail — et qu'un dialogue serait le mauvais conteneur. Dans une fenêtre, montez le dialogue à la place ; n'enveloppez pas ce corps dans un dialogue modal à vous.
- L'anatomie téléphone est sa propre chose : sous le point de rupture de la famille, le rail passe en haut en bande à défilement horizontal et le volet le suit, si bien qu'un corps intégré dans une page obtient la même coquille responsive que le dialogue.
- Il est présentationnel quant à son contenu — un volet, aucun stockage par section. Le vocabulaire de ce qui va dans le volet est `SettingsGroup` / `SettingsSub` / `SettingsHint`.

## Importation

```tsx
import { HkSettingsBody, type HkSettingsSection } from "@celestia-island/hikari";
```

```rust
use hikari_components::prelude::*; // SettingsBodyProps, SettingsSection, VNode, VText
use tairitsu_vdom::VElement;        // wrappers around the component call
```

`HkSettingsBody` est livré par le barillet Vue sous ce nom et sous `HSettingsBody`, à côté de la forme `HkSettingsSection`. Le miroir Rust est un **membre `theme::`** : `SettingsBodyProps` et `SettingsSection` sont publiées par le prelude, `SettingsBody` non. Les graphies qui échouent, compilées contre cet arbre :

- `use hikari_components::theme::SettingsBody;` + `rsx! { SettingsBody { … } }` → `error: could not find SettingsBody in this scope`, parce que le bloc de composant se résout contre l'ensemble de props du prelude.
- `rsx! { theme::SettingsBody { … } }`, et un module aliasé (`use hikari_components::theme as th;` + `th::SettingsBody`) → `error: unexpected token` au `::` ; les blocs veulent un identifiant nu.

La forme qui compile — celle utilisée dans chaque barrière de cette page — est l'appel de fonction : `hikari_components::theme::SettingsBody(hikari_components::theme::SettingsBodyProps { … })` dans une aide renvoyant un `VNode`, intégrée comme enfant `{expr}` d'un élément bâti à la main. Le `use hikari_components::*;` général qui ouvre chaque exemple ne peut pas être distancé par un `use` tardif, donc aucun alias ne répare l'une ou l'autre des formes qui échouent.

## Rail, sections et sélection

`sections` est obligatoire et ordonné : chaque entrée est `{ key, label, icon?, disabled? }`. L'`icon` de Vue est un composant et se rend à 16 px dans le rail ; l'`icon` du miroir est un `Option<Element>` — un vnode que bâtit l'hôte — parce qu'un slot en tairitsu est un élément, pas une fonction de rendu. Une entrée désactivée se rend mais ne peut pas être activée.

La sélection est un canal contrôlé. En Vue, `section` est `v-model:section` : liez-le et l'hôte entend `update:section` à chaque pression ; laissez-le non lié et le composant garde l'état en interne. Le défaut d'atterrissage est la **première** section utilisable — jamais une désactivée — et l'observateur de Vue est immédiat, si bien qu'un ouvreur qui monte déjà lié à `section="network"` l'emporte sur ce défaut. Une clé désactivée ou inconnue ne s'active jamais : un lien profond vers une telle clé atterrit sur la première section utilisable au lieu d'un volet verrouillé.

```hikari tsx
import { HkSettingsBody, type HkSettingsSection } from "@celestia-island/hikari";
import { ref } from "vue";

const sections: HkSettingsSection[] = [
  { key: "general", label: "General" },
  { key: "network", label: "Network" },
  { key: "tokens", label: "Access tokens", disabled: true },
];
const section = ref("network");

export default () => (
  <HkSettingsBody
    sections={sections}
    section={section.value}
    navLabel="Settings sections"
    onUpdate:section={(key: string) => { section.value = key; }}
  >
    {{
      general: () => <p>Language, theme and density.</p>,
      network: () => <p>Proxy host and port.</p>,
      tokens: () => <p>Locked until the workspace is verified.</p>,
    }}
  </HkSettingsBody>
);
```

```hikari rust
fn settings_body() -> VNode {
    let sections = vec![
        hikari_components::theme::SettingsSection {
            key: "general".to_string(),
            label: "General".to_string(),
            ..Default::default()
        },
        hikari_components::theme::SettingsSection {
            key: "network".to_string(),
            label: "Network".to_string(),
            ..Default::default()
        },
        hikari_components::theme::SettingsSection {
            key: "tokens".to_string(),
            label: "Access tokens".to_string(),
            disabled: true,
            ..Default::default()
        },
    ];
    let session_body = hikari_components::theme::SettingsBody(hikari_components::theme::SettingsBodyProps {
        sections,
        section: Some("network".to_string()),
        nav_label: Some("Settings sections".to_string()),
        children: tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new("Proxy host and port.")),
        ..Default::default()
    });
    tairitsu_vdom::VNode::Fragment(vec![session_body])
}
rsx! { div { {settings_body()} } }
```

Les deux cartes passent par la même porte : une clé liée nomme le volet. Vue fournit un moteur de rendu par clé de section et le corps choisit `slots[active]` ; le miroir prend un seul élément `children`, donc un hôte Rust branche lui-même le contenu du volet — il possède déjà la clé, puisque la clé est un prop contrôlé là-bas.

## Le volet et le contrat de défilement

Le volet est le seul défileur du corps, et le rail de bureau défile indépendamment. Vue implémente les deux comme des `HkScrollContainer` : l'habillage de barre en surcouche remplace les barres natives, le rail adhère à une indication de sélection (une entrée active sortie de la bande du rail allume un bord primaire plumeux), et changer de section ramène le volet en haut — arriver sur un volet à moitié défilé se lit comme une page cassée. Dans le dialogue, le défileur propre au corps modal est rendu mathématiquement inactif par la règle de hauteur que passe l'hôte, si bien qu'il n'y a exactement qu'une barre de défilement.

La branche téléphone est pilotée par le point de rupture de la famille : dessous, le rail devient une bande supérieure d'onglets qui défile horizontalement avec des fondus de bord, garde l'onglet actif en vue et rend les mêmes états désactivés, tandis que le volet repose dessous avec un petit écart. La racine ne porte `data-phone` que sur cette branche, et la disposition en colonnes de la feuille s'indexe sur la présence de l'attribut.

**[D]** Dans le miroir, le rail et le volet portent le rythme de fenêtre de la feuille en ligne au lieu de passer par `HkScrollContainer` (il n'y a aucun tel miroir dans cette vague) et défilent avec la barre native ; l'échange de volet coupe net au lieu de se morpher, et le volet ne remet pas son propre défilement à zéro sur un changement ; la branche téléphone est décidée par l'hôte par le prop `phone` (`settings_phone_layout(viewport_width)` est la règle pure) plutôt que mesurée en direct ; et la bande téléphone est une simple bande de boutons centrée parce qu'`HTabs` n'a pas de miroir. Ce sont les quatre écarts sur lesquels un hôte Rust doit agir ; tout le reste — la résolution de la section active, les classes de rail, les attributs `aria-current` / `aria-disabled` — est miré un pour un.

```hikari rust
fn settings_body_phone() -> VNode {
    let sections = vec![
        hikari_components::theme::SettingsSection {
            key: "general".to_string(),
            label: "General".to_string(),
            ..Default::default()
        },
        hikari_components::theme::SettingsSection {
            key: "network".to_string(),
            label: "Network".to_string(),
            ..Default::default()
        },
    ];
    let session_body = hikari_components::theme::SettingsBody(hikari_components::theme::SettingsBodyProps {
        sections,
        nav_label: Some("Settings sections".to_string()),
        phone: hikari_components::theme::settings_phone_layout(390),
        children: tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new("Language, theme and density.")),
        ..Default::default()
    });
    tairitsu_vdom::VNode::Fragment(vec![session_body])
}
rsx! { div { {settings_body_phone()} } }
```

La carte demande à l'aide pure si une fenêtre de 390 px est un téléphone, pour que la même décision qu'un hôte prendrait à l'ouverture ou au redimensionnement soit visible dans l'exemple ; la `section` non liée se résout alors en `general`, la première clé utilisable.

## Intégration autonome contre le dialogue

Le corps est délibérément utilisable sans fenêtre. Sur une page il ne possède rien hors de lui-même — ni surcouche, ni contrat de hauteur — si bien que c'est la mise en page de l'hôte qui décide de sa hauteur possible ; `style` est une chaîne libre sur la racine dans le miroir (et le passthrough d'attributs en Vue, ce par quoi le dialogue passe `--hk-settings-height`). La contribution du dialogue est exactement cette hauteur : un cadre stable dont le `calc(70vh - 6.5rem)` par défaut laisse de la place pour la barre de titre et les marges, pour que le corps modal ne défile jamais et que le volet défile toujours.

Il y a encore un mécanisme côté Vue à connaître avant d'intégrer : le corps transmet un échange de volet réglé comme l'événement de protocole de feuille de la famille (`hk-stepflow-swap`), que `HkModal` transforme en re-mesure du cadre. Sur une page, aucun ancêtre modal n'écoute et l'événement ne remonte nulle part — inoffensif, mais cela explique pourquoi la feuille du dialogue grandit correctement quand une section courte en ouvre une haute, et pourquoi un hôte qui bâtit son propre cadre autour de ce corps doit se re-mesurer lui-même.

`nav_label` est le nom accessible du rail de bureau — passez-le, à la fois pour le repère et pour la bande parallèle sur téléphone, qui prend la même chaîne.

```hikari rust
fn embedded_body() -> VNode {
    let sections = vec![hikari_components::theme::SettingsSection {
        key: "general".to_string(),
        label: "General".to_string(),
        ..Default::default()
    }];
    let session_body = hikari_components::theme::SettingsBody(hikari_components::theme::SettingsBodyProps {
        sections,
        nav_label: Some("Workspace settings".to_string()),
        style: "height:360px".to_string(),
        children: tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new("Language, theme and density.")),
        ..Default::default()
    });
    tairitsu_vdom::VNode::Fragment(vec![session_body])
}
rsx! { div { {embedded_body()} } }
```

```hikari tsx
import { HkSettingsBody, type HkSettingsSection } from "@celestia-island/hikari";

const sections: HkSettingsSection[] = [{ key: "general", label: "General" }];

export default () => (
  <HkSettingsBody
    sections={sections}
    section="general"
    navLabel="Workspace settings"
    style={{ height: "360px" }}
  >
    {{ general: () => <p>Language, theme and density.</p> }}
  </HkSettingsBody>
);
```

La carte intégrée épingle sa propre hauteur par `style:` au lieu du `--hk-settings-height` du dialogue, ce qui est la forme que prend un corps intégré à une page : l'hôte possède la boîte, le corps possède le rail et le volet.

<!-- api:start -->
## API

### Vue

**Propriétés**

| Nom | Type | Défaut | Obligatoire |
| --- | --- | --- | --- |
| `sections` | `Array as PropType<HkSettingsSection[]>` | — | ✓ |
| `section` | `String` | `undefined` | — |
| `navLabel` | `String` | `undefined` | — |

**Événements**

| Événement | Argument |
| --- | --- |
| `update:section` | `string` |

### Rust

**Propriétés** — `SettingsBody`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `sections` | `Vec<SettingsSection>` | `[]` | Rail entries, in rail order. |
| `section` | `Option<String>` | `None` | Active section key (Vue: `v-model:section`; `None` = unbound — the first usable section, re-resolved every render). |
| `nav_label` | `Option<String>` | `None` | Accessible name for the rail navigation. |
| `phone` | `bool` | `false` | Host-decided phone layout (see `settings_phone_layout` and the header deltas). |
| `style` | `String` | `""` | Host style for the root (the dialog's `--hk-settings-height` rides here; Vue's attribute fallthrough). |
| `on_section_change` | `Option<EventHandler<String>>` | `None` | Fired when a rail entry is pressed (Vue: `update:section`); the host writes the key back into `section`. |
| `children` | `Element` | `(empty)` | The ACTIVE section's pane content (Vue: the per-section slots — see the header deltas). |

<!-- api:end -->

## Accessibilité

- Le rail de bureau est un `<nav>` nommé par `nav_label` ; sans le prop, il est encore un repère de navigation mais sans nom, si bien qu'une surface de réglages avec plusieurs navigations sur la page serait ambiguë. Sur téléphone, la bande prend le même nom.
- Les entrées sont de vrais éléments `<button type="button">` : l'active porte `aria-current="true"`, une désactivée porte `disabled` plus `aria-disabled="true"`, et son gestionnaire revient avant d'émettre. Les icônes de rail reposent dans un span `aria-hidden`, si bien que le libellé est le nom.
- La section active se résout sur la première entrée *utilisable*, si bien que le volet dans lequel atterrit un utilisateur au clavier ou de lecteur d'écran n'est jamais verrouillé, et qu'un lien profond vers une clé désactivée ou inconnue se résout sur cette même entrée utilisable plutôt que de présenter un volet mort.
- Le volet lui-même ne porte ni rôle ni nom ; ce que l'hôte y rend devrait s'ouvrir sur un titre (le `h3` de `SettingsGroup` est celui prévu) pour que le contenu ait sa propre structure.
- Vue remet le défilement du volet à zéro sur un changement de section et garde l'onglet actif de téléphone en vue ; le miroir ne fait ni l'un ni l'autre, donc un hôte qui change de volet sur une surface Rust devrait remettre lui-même sa position de défilement à zéro.
- Rien dans le corps n'annonce un changement de section au-delà du déplacement d'`aria-current` sur le bouton ; un hôte qui veut que le changement soit prononcé devrait déplacer le focus dans le titre du nouveau volet.

## Composants associés

- [SettingsDialog](./settings-dialog.md) — la fenêtre qui enveloppe ce corps, et où vivent la hauteur stable du cadre et le contrat de fermeture du dialogue modal.
