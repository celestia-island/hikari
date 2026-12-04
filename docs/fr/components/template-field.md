---
title: TemplateField Champ de gabarit
icon: braces
component:
  layer: layer1
  group: text-inputs
  order: 100
  vue: HkTemplateField
  rust: TemplateField
---

# TemplateField Champ de gabarit

`HkTemplateField` est la moitié éditrice des surfaces de gabarit à trous : un champ riche sur une ligne pour des valeurs qui mêlent du texte littéral à des placeholders `{{ token }}`. Taper `{{` ouvre le panneau de vocabulaire, choisir une ligne insère le placeholder sous forme de puce en ligne, et cliquer une puce ouvre l'éditeur de puce. Le modèle est et reste la chaîne `{{ token }}` ordinaire — les puces sont un rendu de la valeur, jamais un second format de données, et la sérialisation est exacte à l'octet, si bien qu'un aller-retour par ce champ ne réécrit jamais une valeur stockée.

- Pour afficher un gabarit stocké, utilisez [HkTemplateText](./template-text.md), la moitié en lecture seule de la même grammaire.
- Une valeur de texte ordinaire est un `HkInput` ; un ensemble ordonné de clés d'étiquettes est [HkTagInput](./tag-input.md).

## Importation

```tsx
import { HkTemplateField, type HkTemplateTokenDef } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // TemplateField, TemplateTokenDef, TemplateText
use hikari_components::prelude::*; // rsx!, VNode, EventHandler
```

## Texte littéral et puces

`modelValue` est le gabarit brut, tel quel depuis le stockage, et `update:modelValue` porte la valeur suivante complète. Chaque `{{ word }}` à identifiant nu devient une puce qui écrit la forme canonique `{{ name }}` tout en gardant la source exacte dont elle a été analysée.

```hikari tsx
import { ref, type CSSProperties } from "vue";
import { HkTemplateField, type HkTemplateTokenDef } from "@celestia-island/hikari";

const tokens: HkTemplateTokenDef[] = [
  { name: "email", label: "Email", description: "The address the message goes to" },
  { name: "md5_email", label: "Email hash", description: "Lower-case MD5 of the address" },
  { name: "base", label: "Base URL", description: "The site's public origin", group: "url" },
  { name: "lang", label: "Locale", description: "Two-letter language tag", group: "url" },
];
const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "26rem" };
const template = ref("Hi {{email}}, your key is {{ md5_email }}.");

export default () => (
  <div style={column}>
    <HkTemplateField
      modelValue={template.value}
      onUpdate:modelValue={(v: string) => {
        template.value = v;
      }}
      tokens={tokens}
      label="Greeting template"
      hint="Type {{ to pick a placeholder."
    />
  </div>
);
```

```hikari rust
let tokens = vec![
    TemplateTokenDef { name: "email".to_string(), label: Some("Email".to_string()), description: Some("The address the message goes to".to_string()), group: None },
    TemplateTokenDef { name: "md5_email".to_string(), label: Some("Email hash".to_string()), description: Some("Lower-case MD5 of the address".to_string()), group: None },
    TemplateTokenDef { name: "base".to_string(), label: Some("Base URL".to_string()), description: Some("The site's public origin".to_string()), group: Some("url".to_string()) },
    TemplateTokenDef { name: "lang".to_string(), label: Some("Locale".to_string()), description: Some("Two-letter language tag".to_string()), group: Some("url".to_string()) },
];
rsx! {
    div { style: "display:grid;gap:16px;max-width:26rem",
        TemplateField {
            model_value: "Hi {{email}}, your key is {{ md5_email }}.".to_string(),
            tokens: tokens,
            label: Some("Greeting template".to_string()),
            hint: Some("Type {{ to pick a placeholder.".to_string()),
            id: Some("greeting".to_string()),
        }
    }
}
```

L'éditeur de puce est un popover sur le bureau et une feuille basse sur un téléphone ; il peut échanger le placeholder contre une autre entrée du vocabulaire, lire ce qu'il remplit ou le retirer, et le focus passe dans ce formulaire. Le miroir Rust rend le corps du formulaire de l'éditeur sur place, et c'est l'hôte qui possède l'état ouvert/fermé.

## Vocabulaire groupé

`groupLabel` associe la clé `group` d'un jeton au titre affiché au-dessus de sa suite de lignes, dans le panneau de vocabulaire comme dans l'éditeur de puce. Sans elle, la clé passe telle quelle — les groupes sont des clés techniques définies par le consommateur, donc la bibliothèque n'a pas d'avis sur leur formulation. Un jeton sans groupe ne forme pas sa propre section : il se rend sous la bande du titre précédent.

```hikari tsx
import { type CSSProperties } from "vue";
import { HkTemplateField, type HkTemplateTokenDef } from "@celestia-island/hikari";

const tokens: HkTemplateTokenDef[] = [
  { name: "email", label: "Email", description: "The address the message goes to", group: "contact" },
  { name: "phone", label: "Phone", description: "E.164 number", group: "contact" },
  { name: "base", label: "Base URL", description: "The site's public origin", group: "url" },
  { name: "lang", label: "Locale", description: "Two-letter language tag", group: "url" },
];
const headings: Record<string, string> = { contact: "Contact details", url: "Web address" };
const column: CSSProperties = { maxWidth: "26rem" };

export default () => (
  <div style={column}>
    <HkTemplateField
      modelValue="{{ base }}/{{ lang }}"
      tokens={tokens}
      groupLabel={(group: string) => headings[group] ?? group}
      label="Public link"
    />
  </div>
);
```

```hikari rust
let headings = |group: &str| match group {
    "contact" => "Contact details".to_string(),
    "url" => "Web address".to_string(),
    other => other.to_string(),
};
rsx! {
    div { style: "max-width:26rem",
        TemplateField {
            model_value: "{{ base }}/{{ lang }}".to_string(),
            tokens: vec![
                TemplateTokenDef { name: "email".to_string(), label: Some("Email".to_string()), description: Some("The address the message goes to".to_string()), group: Some("contact".to_string()) },
                TemplateTokenDef { name: "phone".to_string(), label: Some("Phone".to_string()), description: Some("E.164 number".to_string()), group: Some("contact".to_string()) },
                TemplateTokenDef { name: "base".to_string(), label: Some("Base URL".to_string()), description: Some("The site's public origin".to_string()), group: Some("url".to_string()) },
                TemplateTokenDef { name: "lang".to_string(), label: Some("Locale".to_string()), description: Some("Two-letter language tag".to_string()), group: Some("url".to_string()) },
            ],
            group_label: Some(std::rc::Rc::new(headings)),
            label: Some("Public link".to_string()),
            id: Some("public-link".to_string()),
        }
    }
}
```

## Libellé, indication, erreur et états

`label` nomme le champ et pointe vers l'éditable, pour qu'un clic sur la légende le focalise ; `hint` est la ligne d'aide atténuée et est cachée tant qu'une erreur s'affiche ; `error` ajoute la face d'erreur à la boîte et sa propre ligne (une chaîne vide n'est pas une erreur). `disabled` retire `contenteditable`, et `submitOnEnter` est l'intention de validation quand aucune ligne de suggestion n'est active — le même contrat que la famille des champs.

```hikari tsx
import { type CSSProperties } from "vue";
import { HkTemplateField, type HkTemplateTokenDef } from "@celestia-island/hikari";

const tokens: HkTemplateTokenDef[] = [
  { name: "slug", label: "Slug", description: "URL-safe name" },
  { name: "id", label: "Id", description: "Numeric identifier" },
];
const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "26rem" };

export default () => (
  <div style={column}>
    <HkTemplateField modelValue="/posts/{{ slug }}" tokens={tokens} label="Path" hint="Literal text stays as typed." />
    <HkTemplateField modelValue="/posts/{{ slug " tokens={tokens} label="Path" error="A placeholder is not closed" />
    <HkTemplateField modelValue="/posts/{{ id }}" tokens={tokens} label="Path" disabled placeholder="/posts/{{ slug }}" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:26rem",
        TemplateField {
            model_value: "/posts/{{ slug }}".to_string(),
            tokens: vec![
                TemplateTokenDef { name: "slug".to_string(), label: Some("Slug".to_string()), description: Some("URL-safe name".to_string()), group: None },
                TemplateTokenDef { name: "id".to_string(), label: Some("Id".to_string()), description: Some("Numeric identifier".to_string()), group: None },
            ],
            label: Some("Path".to_string()),
            hint: Some("Literal text stays as typed.".to_string()),
            id: Some("path".to_string()),
        }
        TemplateField {
            model_value: "/posts/{{ slug ".to_string(),
            tokens: vec![
                TemplateTokenDef { name: "slug".to_string(), label: Some("Slug".to_string()), description: Some("URL-safe name".to_string()), group: None },
                TemplateTokenDef { name: "id".to_string(), label: Some("Id".to_string()), description: Some("Numeric identifier".to_string()), group: None },
            ],
            label: Some("Path".to_string()),
            error: Some("A placeholder is not closed".to_string()),
            id: Some("path-error".to_string()),
        }
        TemplateField {
            model_value: "/posts/{{ id }}".to_string(),
            tokens: vec![
                TemplateTokenDef { name: "slug".to_string(), label: Some("Slug".to_string()), description: Some("URL-safe name".to_string()), group: None },
                TemplateTokenDef { name: "id".to_string(), label: Some("Id".to_string()), description: Some("Numeric identifier".to_string()), group: None },
            ],
            label: Some("Path".to_string()),
            disabled: true,
            placeholder: "/posts/{{ slug }}".to_string(),
            id: Some("path-disabled".to_string()),
        }
    }
}
```

<!-- api:start -->
## API

### Vue

**Propriétés**

| Nom | Type | Défaut | Obligatoire |
| --- | --- | --- | --- |
| `modelValue` | `String` | `""` | — |
| `tokens` | `Array as PropType<readonly HkTemplateTokenDef[]>` | `() => []` | — |
| `label` | `String` | `undefined` | — |
| `hint` | `String` | `undefined` | — |
| `error` | `String` | `undefined` | — |
| `placeholder` | `String` | `""` | — |
| `disabled` | `Boolean` | `false` | — |
| `submitOnEnter` | `Function` | `undefined` | — |
| `groupLabel` | `Function as PropType<(group: string) => string>` | `undefined` | — |

**Événements**

| Événement | Argument |
| --- | --- |
| `update:modelValue` | `string` |

### Rust

**Propriétés** — `TemplateField`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `model_value` | `String` | `String::new()` | The raw `{{ token }}` value, verbatim from storage (Vue `modelValue`, default ""). |
| `tokens` | `Vec<TemplateTokenDef>` | `Vec::new()` | Vocabulary offered by the panel + chip editor (Vue `tokens`, the shared `HkTemplateTokenDef` of `templateGrammar.ts` — the same `TemplateTokenDef` the read-only `TemplateText` renders from). |
| `label` | `Option<String>` | `None` | Field caption; points the label at the editable (label clicks focus, screen readers announce the field by name). |
| `hint` | `Option<String>` | `None` | Muted helper line under the field (hidden while an error shows). |
| `error` | `Option<String>` | `None` | Error line + the box's error face (an EMPTY string is no error, exactly Vue's truthiness). |
| `placeholder` | `String` | `String::new()` | The `:empty` placeholder of the editable (Vue `placeholder`, default ""). |
| `disabled` | `bool` | `false` | — |
| `submit_on_enter` | `Option<EventHandler<()>>` | `None` | Submit intent on Enter (when no suggestion row is active) — the same contract as `Input`. |
| `group_label` | `Option<Rc<dyn Fn(&str) -> String>>` | `None` | Maps a token's `group` key to the heading label shown over its run (Vue: the `groupLabel` FUNCTION prop). |
| `id` | `Option<String>` | `None` | Element id of the editable (Vue generates one with `useId`); also seeds the panel-rows / row ids. |
| `panel_anchor` | `Option<PopoverAnchorRect>` | `None` | The trigger rect to anchor the vocabulary panel against (`feedback::popover::anchor_rect_from_element_id` measures one by id); `None` pins the popout to the nearest positioned ancestor. |
| `panel_offset` | `f64` | `6.0` | Gap between the field and the vocabulary panel (Vue: HkMenu's `offset` default 6). |
| `suggest_open` | `bool` | `false` | Vocabulary panel visibility (Vue: `suggestOpen`). |
| `suggest_query` | `String` | `String::new()` | The typed identifier inside the live `{{ query` trigger (Vue: `suggestQuery`) — the panel's filter input. |
| `suggest_active` | `i32` | `0` | The panel's keyboard cursor: an index into the FILTERED rows (Vue: `suggestActive`). |
| `trigger` | `Option<TemplateFieldTrigger>` | `None` | The live trigger's serialized span (Vue: `triggerRange`) — what a pick replaces. |
| `editor_open` | `bool` | `false` | Chip editor visibility (Vue: `editorOpen`). |
| `editor_chip` | `Option<usize>` | `None` | The chip the editor edits, by token-segment index (Vue holds the DOM element). |
| `editor_token` | `String` | `String::new()` | The token name the editor shows (Vue: `editorToken`). |
| `editor_query` | `String` | `String::new()` | The editor's search query (Vue: `editorQuery`). |
| `onupdate_model_value` | `Option<EventHandler<String>>` | `None` | Vue: `update:modelValue` — the full next value. |
| `oncaret` | `Option<EventHandler<usize>>` | `None` | The caret writer: every pick / apply / remove emits the serialized offset editing resumes at (Vue parks the caret itself; see the header's engine delta). |
| `on_input` | `Option<EventHandler<InputEvent>>` | `None` | The editable's RAW input event, forwarded untouched — the host normalizes through the pure algebra and writes `model_value` back (see the header's engine delta). |
| `on_suggest_open_change` | `Option<EventHandler<bool>>` | `None` | Fires with the desired panel state (Vue: HkMenu's `update:open`). |
| `on_suggest_active` | `Option<EventHandler<i32>>` | `None` | The keyboard cursor's writer (Vue: the local `suggestActive` writes). |
| `on_editor_open_change` | `Option<EventHandler<bool>>` | `None` | Fires with the desired editor state (Vue: HPopover's `update:modelValue`). |
| `on_editor_chip` | `Option<EventHandler<Option<usize>>>` | `None` | The edited chip's writer (Vue: the local `editorChip` ref writes; `None` on close). |
| `on_editor_token` | `Option<EventHandler<String>>` | `None` | The edited token name's writer (Vue: the local `editorToken` writes). |
| `on_editor_query` | `Option<EventHandler<String>>` | `None` | The editor search's writer (Vue: the local `editorQuery` writes). |

<!-- api:end -->

## Accessibilité

- L'éditable est un `role="textbox"` avec `aria-multiline="false"` ; le `for` / `id` de la légende pointe vers lui, si bien que le champ est annoncé par son nom et qu'un clic sur la légende le focalise.
- Tant que le panneau de vocabulaire est ouvert, l'éditable publie `aria-haspopup="menu"`, `aria-expanded` et `aria-owns` (les lignes du panneau hors flux deviennent des descendants virtuels), et la ligne surlignée est exposée comme `aria-activedescendant` — les flèches sont annoncées sans déplacer le focus DOM hors du champ.
- Les puces sont en `contenteditable="false"` et la valeur stockée se sérialise depuis le `data-raw` de chaque puce, si bien que la saisie vocale et la composition IME éditent autour d'une puce au lieu de la casser.
- `error` se rend comme sa propre ligne sous la boîte, et la boîte prend la face d'erreur ; `hint` s'efface tant qu'une erreur s'affiche.

## Composants associés

- [HkTemplateText](./template-text.md) — le rendu en lecture seule de la même grammaire de gabarit.
- [HkTagInput](./tag-input.md) — un champ ordonné d'étiquettes avec un catalogue consultable.
- [HkMoneyInput](./money-input.md) — un montant en devise sur du texte décimal canonique.
- [HkTokenInput](./token-input.md) — un budget de jetons avec un sélecteur d'unité.
