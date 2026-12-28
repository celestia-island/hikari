---
title: Dialogue de réglages
icon: settings
component:
  layer: layer3
  group: onboarding-system
  order: 680
  vue: HkSettingsDialog
  rust: SettingsDialog
---

# SettingsDialog Dialogue de réglages

`HkSettingsDialog` est la fenêtre de réglages classique : un [Modal](./modal.md) dont le corps est un rail gauche d'entrées de section et un volet droit montrant le contenu de la section active, avec une hauteur de coquille stable pour que la barre de défilement propre au dialogue modal ne concurrence jamais celle du volet. C'est une enveloppe fine au-dessus de `SettingsBody` — le corps est montable dans une page, le dialogue est le même corps dans une fenêtre — et les deux primitives de contenu qui vont dans un volet sont `SettingsGroup` et `SettingsSub`, avec `SettingsHint` pour la ligne d'explication atténuée sous un contrôle.

- Recourez-y quand la configuration a plus d'une section et que l'utilisateur doit passer de l'une à l'autre sans perdre la page dessous. Un formulaire unique est un dialogue modal ordinaire ; une *surface* de réglages est ceci.
- Sous 768 px, la même coquille bascule en bande haute d'onglets de section au-dessus du volet ; un hôte qui veut une **page** de réglages sur téléphone rend `SettingsBody` dans sa propre route et ne monte jamais ce dialogue là.
- Le miroir Rust est un composant `theme::` : `SettingsDialog`, `SettingsBody`, `SettingsGroup`, `SettingsSub` et `SettingsHint` sont tous membres de `hikari_components::theme`, et la section d'importation énonce exactement ce que cela coûte dans une barrière.

## Importation

```tsx
import {
  HkSettingsDialog,
  HkSettingsBody,
  HkSettingsGroup,
  HkSettingsSub,
  HkSettingsHint,
  type HkSettingsSection,
} from "@celestia-island/hikari";
```

```rust
use hikari_components::prelude::*; // SettingsDialogProps, SettingsSection, SettingsBodyProps, SettingsGroupProps
use tairitsu_vdom::{VElement, VNode, VText}; // wrappers, fragments and text nodes
```

Le barillet Vue exporte toute la famille et la forme `HkSettingsSection`. C'est du côté Rust que la graphie compte : les noms préludés sont les types de **props** (`SettingsDialogProps`, `SettingsBodyProps`, `SettingsGroupProps`, …), tandis que les composants eux-mêmes vivent dans `theme::` et ne sont atteignables que par chemin pleinement qualifié. Compilation des alternatives contre cet arbre :

- `rsx! { SettingsDialog { … } }` après `use hikari_components::theme::SettingsDialog;` → `error: could not find SettingsDialog in this scope` ; la macro résout les blocs de composant par le prelude, qui publie `SettingsDialogProps` et rien nommé `SettingsDialog`.
- `rsx! { theme::SettingsDialog { … } }` et `use hikari_components::theme as th;` + `th::SettingsDialog` → `error: unexpected token` sur le `::` ; les blocs prennent des identifiants nus.
- Un `use` ultérieur ne peut pas l'emporter sur le `use hikari_components::*;` global par lequel s'ouvre chaque exemple, donc aucun alias ni nouvel import ne le répare.

La forme compilable est l'appel : `hikari_components::theme::SettingsDialog(hikari_components::theme::SettingsDialogProps { … })`, invoqué dans une aide qui renvoie un `VNode`, l'aide étant embarquée comme enfant `{expr}` d'un élément. `SettingsSection` est une simple structure de données au réexport de la racine de la crate et ne demande aucun chemin.

## La fenêtre, le rail et la hauteur du cadre

`open` est contrôlé avec un défaut `false` et rend un vnode vide tant qu'il est fermé ; le ✕ et la pression sur la surcouche reviennent par `on_open_change(false)`. `width` vaut le standard des réglages `58rem` par défaut, et `height` décrit la **coquille stable** dans laquelle le volet défile — son défaut `calc(70vh - 6.5rem)` tient compte d'une barre de titre plus les marges intérieures, et le dialogue l'écrit comme propriété personnalisée `--hk-settings-height` sur la racine du corps. Parce que la hauteur du cadre est stable, le défileur du corps du dialogue modal reste au repos et le volet est la seule barre de défilement.

`sections` est le rail, dans l'ordre : chaque entrée a une `key` (aussi l'identité par laquelle la section active est suivie), un `label`, une `icon` facultative et un drapeau `disabled`. Le défaut d'atterrissage est la **première** section utilisable, jamais une section désactivée, et une clé désactivée ou inconnue ne s'active jamais — un lien profond vers un volet verrouillé atterrit sur la première section utilisable au lieu d'en ouvrir une morte. Le contenu du volet est un seul slot : Vue rend `slots[activeKey]`, donc l'hôte fournit un moteur de rendu par clé de section ; le miroir Rust prend un seul élément `children` et c'est l'hôte qui le change, parce que la clé active y est un prop contrôlé.

```hikari rust
fn settings_window() -> VNode {
    let sections = vec![
        hikari_components::theme::SettingsSection {
            key: "appearance".to_string(),
            label: "Appearance".to_string(),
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
    let dialog = hikari_components::theme::SettingsDialog(hikari_components::theme::SettingsDialogProps {
        open: true,
        title: "Settings".to_string(),
        sections,
        children: tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new("Appearance controls")),
        ..Default::default()
    });
    tairitsu_vdom::VNode::Fragment(vec![dialog])
}
rsx! { div { {settings_window()} } }
```

```hikari tsx
import { HkSettingsDialog, type HkSettingsSection } from "@celestia-island/hikari";
import { ref } from "vue";

const sections: HkSettingsSection[] = [
  { key: "appearance", label: "Appearance" },
  { key: "network", label: "Network" },
  { key: "tokens", label: "Access tokens", disabled: true },
];
const section = ref("network");

export default () => (
  <HkSettingsDialog
    modelValue
    title="Settings"
    width="58rem"
    sections={sections}
    section={section.value}
    navLabel="Settings sections"
    onUpdate:modelValue={() => {}}
    onUpdate:section={(key: string) => { section.value = key; }}
    v-slots={{
      appearance: () => <p>Language, theme and density.</p>,
      network: () => <p>Proxy host and port.</p>,
      tokens: () => <p>Locked until the workspace is verified.</p>,
    }}
  />
);
```

Sans `section` lié, le miroir résout la clé active à chaque rendu : ici `appearance`, parce que `tokens` est désactivé et que `network` n'est que deuxième. L'entrée désactivée se rend encore dans le rail, portant `disabled` et `aria-disabled`, et sa pression ne fait rien.

## État de section, la bande téléphone et les écarts

La sélection est contrôlée par `section` + `on_section_change` dans le miroir et par `v-model:section` en Vue. Une pression de rail émet la clé et l'hôte la réécrit ; la garde s'applique des deux côtés, si bien qu'une entrée désactivée ne peut pas être sélectionnée même par une pression qui aurait glissé au-delà du bouton. Délier la clé est le mode « état interne » de Vue ; dans le miroir, une `section` déliée se résout simplement sur la première clé utilisable à chaque rendu.

`phone` est la branche de mise en page de la coquille. Vue la dérive d'`useBreakpoint` (`window.innerWidth < 768`) et l'inverse en direct au redimensionnement ; le miroir n'a pas de hook de point de rupture et prend la réponse de l'hôte — `settings_phone_layout(viewport_width)` est la règle pure à appeler. Sur téléphone, le rail de bureau devient une bande haute et la racine gagne un attribut `data-phone`, sur quoi se branche la disposition en colonne de la feuille ; sur bureau l'attribut est entièrement absent.

**[D]** Les différences du miroir, toutes en aval de « pas d'état par instance, pas de minuteurs » dans cette vague : il n'y a pas de miroir `HkScrollContainer`, donc le rail et le volet portent en ligne le rythme de fenêtre de la feuille et défilent avec la barre native ; l'échange de volet coupe net au lieu de se morpher (pas de `HkTransitionContainer`), et le volet ne remet pas son propre défilement à zéro lors d'un changement ; la bande téléphone est une simple bande de boutons centrée parce qu'`HTabs` n'a pas de miroir ; et un seul élément `children` remplace le canal de slot par section de Vue. Le dialogue lui-même garde la même délégation : titre, `width` et `contentClass="hk-settings-host"` sont remis au `Modal` miré.

```hikari rust
fn settings_window_phone() -> VNode {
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
    let dialog = hikari_components::theme::SettingsDialog(hikari_components::theme::SettingsDialogProps {
        open: true,
        title: "Settings".to_string(),
        sections,
        section: Some("network".to_string()),
        nav_label: Some("Settings sections".to_string()),
        phone: true,
        height: "calc(100vh - 4rem)".to_string(),
        children: tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new("Network controls")),
        ..Default::default()
    });
    tairitsu_vdom::VNode::Fragment(vec![dialog])
}
rsx! { div { {settings_window_phone()} } }
```

```hikari tsx
import { HkSettingsDialog, HkSettingsGroup, HkSettingsSub, HkSettingsHint, type HkSettingsSection } from "@celestia-island/hikari";

const sections: HkSettingsSection[] = [
  { key: "network", label: "Network" },
  { key: "appearance", label: "Appearance" },
];

export default () => (
  <HkSettingsDialog
    modelValue
    title="Settings"
    height="calc(70vh - 6.5rem)"
    sections={sections}
    section="network"
    navLabel="Settings sections"
    onUpdate:modelValue={() => {}}
    onUpdate:section={() => {}}
    v-slots={{
      network: () => (
        <HkSettingsGroup title="Network">
          <p>Requests leave this workspace through one transport.</p>
          <HkSettingsSub title="Proxy">
            <HkSettingsHint>Applies to every outgoing request.</HkSettingsHint>
          </HkSettingsSub>
        </HkSettingsGroup>
      ),
      appearance: () => <p>Language, theme and density.</p>,
    }}
  />
);
```

La carte téléphone fixe la section à `network` (une clé liée et utilisable, qui l'emporte donc sur le défaut de première utilisable), nomme la navigation pour les technologies d'assistance, et demande une coquille plus haute. Rien d'autre du dialogue ne change — la branche est une décision d'hôte, pas une requête média.

## Primitives de contenu : Group, Sub et Hint

Les trois composants du vocabulaire sont délibérément muets : `SettingsGroup` est une `section` avec un titre `h3` facultatif et c'est la carte dans laquelle vit un jeu de contrôles ; `SettingsSub` est un `div` avec un titre `h4` facultatif pour un bloc titré dans cette carte ; `SettingsHint` est un `p` pour la phrase atténuée sous un contrôle. Leurs titres sont facultatifs sur le texte : Vue saute le nœud de titre quand le titre est faux, et le miroir le saute quand la chaîne est vide — une chaîne vide ne rend *aucun* titre dans les deux.

Aucun ne stocke rien ni ne lit de contexte, si bien qu'ils s'emploient dans n'importe quel volet, dans une page ordinaire, ou imbriqués les uns dans les autres dans l'ordre que demande le texte. Le dialogue ne les exige pas — il rend ce que produit le slot de volet — mais les utiliser est ce qui garde une surface de réglages d'aspect réglages au lieu d'un dépotoir de formulaire.

```hikari rust
fn pane_content() -> VNode {
    let group = hikari_components::theme::SettingsGroup(hikari_components::theme::SettingsGroupProps {
        title: Some("Network".to_string()),
        children: tairitsu_vdom::VNode::Fragment(vec![
            hikari_components::theme::SettingsSub(hikari_components::theme::SettingsSubProps {
                title: Some("Proxy".to_string()),
                children: tairitsu_vdom::VNode::Fragment(vec![
                    hikari_components::theme::SettingsHint(hikari_components::theme::SettingsHintProps {
                        children: tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new(
                            "Applies to every outgoing request.",
                        )),
                    }),
                ]),
            }),
        ]),
    });
    tairitsu_vdom::VNode::Fragment(vec![group])
}
rsx! { div { {pane_content()} } }
```

```hikari tsx
import { HkSettingsGroup, HkSettingsSub, HkSettingsHint } from "@celestia-island/hikari";

export default () => (
  <div style={{ width: "360px" }}>
    <HkSettingsGroup title="Network">
      <HkSettingsSub title="Proxy">
        <HkSettingsHint>Applies to every outgoing request.</HkSettingsHint>
      </HkSettingsSub>
    </HkSettingsGroup>
  </div>
);
```

La carte est exactement le contenu qu'un prop `children` porterait dans la fenêtre ci-dessus : un groupe titré « Network », un sous-bloc titré « Proxy » et l'indication dessous. L'imbrication se fait par `VNode::Fragment`, parce que chacun des trois prend un `children: Element` et que le miroir n'a pas de syntaxe de slot pour une pile de frères.

<!-- api:start -->
## API

### Vue

**Propriétés**

| Nom | Type | Défaut | Obligatoire |
| --- | --- | --- | --- |
| `modelValue` | `Boolean` | `false` | — |
| `title` | `String` | `""` | — |
| `width` | `String` | `"58rem"` | — |
| `sections` | `Array as PropType<HkSettingsSection[]>` | — | ✓ |
| `section` | `String` | `undefined` | — |
| `navLabel` | `String` | `undefined` | — |
| `height` | `String` | `"calc(70vh - 6.5rem)"` | — |

**Événements**

| Événement | Argument |
| --- | --- |
| `update:modelValue` | `boolean` |
| `update:section` | `string` |

### Rust

**Propriétés** — `SettingsDialog`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `open` | `bool` | `false` | Controlled open state (Vue: `modelValue`). |
| `title` | `String` | `""` | Modal title (Vue default `""`). |
| `width` | `String` | `"58rem".to_string()` | Modal max-width (CSS value or HkModal preset; Vue default `"58rem"`). |
| `sections` | `Vec<SettingsSection>` | `[]` | Rail entries — passed through to the body. |
| `section` | `Option<String>` | `None` | Active section key (Vue: `v-model:section`). |
| `nav_label` | `Option<String>` | `None` | Accessible name for the rail navigation. |
| `height` | `String` | `"calc(70vh - 6.5rem)".to_string()` | Shell height — the stable frame the pane scrolls inside (Vue default `"calc(70vh - 6.5rem)"`). |
| `phone` | `bool` | `false` | Host-decided phone layout (forwarded to the body). |
| `children` | `Element` | `(empty)` | The ACTIVE section's pane content. |
| `on_open_change` | `Option<EventHandler<bool>>` | `None` | Fired when the user asks to close (Vue: `update:modelValue`). |
| `on_section_change` | `Option<EventHandler<String>>` | `None` | Fired when a rail entry is pressed (Vue: `update:section`); the host writes the key back into `section`. |

<!-- api:end -->

## Accessibilité

- La fenêtre est le `Modal` miré : `role="dialog"`, `aria-modal="true"` et un `aria-label` tiré du titre. `title` vaut ici la chaîne vide par défaut, donc passez-en un — une fenêtre de réglages sans titre n'a pas de nom accessible.
- Le rail de bureau est un `<nav>` et tient son nom accessible de `nav_label` (un prop, pas une chaîne codée en dur), si bien qu'un lecteur d'écran l'annonce comme « Settings sections » plutôt que comme une région de navigation anonyme. Sans le libellé, c'est encore un repère mais sans nom.
- Les entrées de rail sont de vrais `<button type="button">`. L'active porte `aria-current="true"` ; une désactivée porte `disabled`, `aria-disabled="true"` et un gestionnaire de pression qui sort tôt, si bien qu'elle est annoncée, présente, et ne peut pas s'activer. Le libellé est le texte du bouton, et l'icône repose dans un span `aria-hidden`.
- Le défaut d'atterrissage est la première section *utilisable*, si bien que le volet où arrive un utilisateur au clavier n'est jamais un volet mort ; un lien profond vers une clé désactivée ou inconnue se résout sur la même première section utilisable au lieu de montrer un volet verrouillé.
- Sur téléphone, la navigation devient une bande des mêmes boutons au-dessus du volet ; la branche est annoncée par le placement et par le panneau qui la suit, et l'attribut `data-phone` n'est que de la présentation.
- Les trois primitives de contenu rendent `section > h3`, `div > h4` et `p`. Elles donnent au volet un plan de titres, ce qui rend navigable un long volet de réglages — gardez les titres, ne les aplatissez pas en texte stylé.

## Composants associés

- [Modal](./modal.md) — le cadre de fenêtre auquel ce dialogue délègue la largeur, le ✕, la pression sur la surcouche, Échap et la machinerie de focus.
