---
title: TokenInput Champ de jetons
icon: circuit-board
component:
  layer: layer1
  group: text-inputs
  order: 80
  vue: HkTokenInput
  rust: TokenInput
---

# TokenInput Champ de jetons

`HkTokenInput` est l'éditeur autonome de budget de jetons : un segment de valeur qui affiche le compte courant (« 128K », « 1.5M », « — » quand il n'est pas défini) plus un menu déroulant d'unité en suffixe (`auto` / `K` / `M` / `B`). Il ne porte aucun habillage extérieur propre, si bien que les hôtes l'insèrent dans n'importe quel slot — le plus souvent le slot de queue d'un champ curseur, où la composition vit dans l'hôte.

- Un montant d'argent en texte décimal canonique est [HkMoneyInput](./money-input.md) ; un budget de jetons est un nombre absolu avec une unité, pas une devise mise en forme.
- Un ensemble ordonné de clés d'étiquettes est [HkTagInput](./tag-input.md).
- Un gabarit à trous `{{ token }}` est [HkTemplateField](./template-field.md).

## Importation

```tsx
import { HkTokenInput, compactTokenCount, type TokenUnit } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // TokenInput, TokenUnitChoice, ParsedTokenCommit, …
use hikari_components::prelude::*; // rsx!, VNode, SelectOption, EventHandler
```

`modelValue` est le compte absolu (`null` = non défini), et `update:modelValue` / `update:unit` sont les deux écritures que l'hôte doit appliquer.

## Unités d'affichage

`unit="auto"` compacte la valeur à sa magnitude naturelle ; une unité explicite divise et ajoute sa lettre, si bien que `1500000` se lit `1500K`, `1.5M` ou `2.5B` selon le suffixe. `format` supplante la compaction intégrée par la fonction propre à l'hôte `(value, unit) => string`.

```hikari tsx
import { type CSSProperties } from "vue";
import { HkTokenInput } from "@celestia-island/hikari";

const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "20rem" };

export default () => (
  <div style={column}>
    <HkTokenInput modelValue={1500000} unit="auto" ariaLabel="Token budget" />
    <HkTokenInput modelValue={1500000} unit="K" ariaLabel="Token budget in thousands" />
    <HkTokenInput modelValue={null} ariaLabel="Token budget, unset" />
    <HkTokenInput modelValue={256000} disabled ariaLabel="Token budget, disabled" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:20rem",
        TokenInput { model_value: Some(1_500_000.0), unit: TokenUnitChoice::Auto, aria_label: Some("Token budget".to_string()) }
        TokenInput { model_value: Some(1_500_000.0), unit: TokenUnitChoice::Kilo, aria_label: Some("Token budget in thousands".to_string()) }
        TokenInput { aria_label: Some("Token budget, unset".to_string()) }
        TokenInput { model_value: Some(256_000.0), disabled: true, aria_label: Some("Token budget, disabled".to_string()) }
    }
}
```

Une valeur non définie rend le tiret cadratin ; le sélecteur d'unité est la composition `Select` partagée, si bien qu'il apporte son propre déclencheur et son propre panneau.

## Un formateur fourni par l'hôte

`format` l'emporte sur toutes les branches intégrées — passez `compactTokenCount` par une enveloppe pour ajouter un suffixe, ou renvoyez n'importe quelle chaîne dont la surface a besoin. Dans le miroir Rust, `format` est un `Callback`, parce que le prop fonction de Vue porte une valeur de retour.

```hikari tsx
import { type CSSProperties } from "vue";
import { HkTokenInput, compactTokenCount } from "@celestia-island/hikari";

const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "20rem" };
const tokens = (value: number | null) => (value == null ? "not set" : `${compactTokenCount(value)} tokens`);

export default () => (
  <div style={column}>
    <HkTokenInput modelValue={128000} format={tokens} ariaLabel="Compact budget" />
    <HkTokenInput modelValue={null} format={tokens} ariaLabel="Budget, unset" />
  </div>
);
```

```hikari rust
let tokens = Callback::new(|(value, _unit): (Option<f64>, TokenUnitChoice)| match value {
    None => "not set".to_string(),
    Some(value) => format!("{} tokens", compact_token_count(Some(value))),
});
rsx! {
    div { style: "display:grid;gap:16px;max-width:20rem",
        TokenInput { model_value: Some(128_000.0), format: Some(tokens.clone()), aria_label: Some("Compact budget".to_string()) }
        TokenInput { format: Some(tokens), aria_label: Some("Budget, unset".to_string()) }
    }
}
```

## Comportement d'édition

Presser le segment de valeur demande l'éditeur de précision (`editor_open` dans le miroir Rust) ; l'arithmétique de l'éditeur suit une sémantique fixe : il s'ouvre à la magnitude naturelle de la valeur, une bascule d'unité réexprime le même budget absolu (`1.5M` ⇄ `1500K`) au lieu de le remettre à l'échelle, un champ délibérément vidé désigne une valeur non définie, et un intermédiaire momentanément illisible (« 1e », « - ») ne valide rien. Le miroir Rust expose cette algèbre comme fonctions libres — `seed_editor_unit`, `rescale_editor_text`, `parse_editor_commit`, `switch_unit_expression` — qu'un éditeur côté hôte peut réutiliser ; la forme Vue garde le même comportement dans ses propres internes.

La forme Vue monte l'éditeur dans un dialogue adaptatif (une fenêtre de bureau déplaçable / une feuille mobile) et accepte un slot `#editor` pour un corps personnalisé. Le miroir Rust n'a pas d'hôte de dialogue dans cette vague : le bouton de valeur n'émet que `onupdate_editor_open(true)` et c'est l'hôte qui rend le corps — les fonctions pures ci-dessus sont toute l'arithmétique de cet éditeur.

<!-- api:start -->
## API

### Vue

**Propriétés**

| Nom | Type | Défaut | Obligatoire |
| --- | --- | --- | --- |
| `modelValue` | <code>Number as () =&gt; number &#124; null</code> | `null` | — |
| `unit` | <code>String as () =&gt; "auto" &#124; TokenUnit</code> | `"auto"` | — |
| `disabled` | `Boolean` | `false` | — |
| `editorTitle` | `String` | `undefined` | — |
| `format` | <code>Function as PropType&lt;(value: number &#124; null, unit: "auto" &#124; TokenUnit) =&gt; string&gt;</code> | `undefined` | — |
| `ariaLabel` | `String` | `undefined` | — |

**Événements**

| Événement | Argument |
| --- | --- |
| `update:modelValue` | <code>number &#124; null</code> |
| `update:unit` | <code>"auto" &#124; TokenUnit</code> |

### Rust

**Propriétés** — `TokenInput`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `model_value` | `Option<f64>` | `None` | Vue: `modelValue` — the absolute token count; `None` = unset (`null`). |
| `unit` | `TokenUnitChoice` | `TokenUnitChoice::Auto` | Vue: `unit`, default `auto`. |
| `disabled` | `bool` | `false` | — |
| `editor_title` | `Option<String>` | `None` | The precision editor's title (Vue: `editorTitle`); falls back to `t("hikari::tokenField.editValue", "Edit value")`. |
| `aria_label` | `Option<String>` | `None` | Accessible name of the whole group (Vue: `ariaLabel`). |
| `format` | `Option<Callback<(Option<f64>, TokenUnitChoice), String>>` | `None` | Vue's `format` — a host display formatter `(value, unit) => string` that wins over the built-in compaction. |
| `editor_open` | `bool` | `false` | The precision editor's open flag (Vue: the local `editorOpen` ref); the dialog body itself is host-side (see the deltas). |
| `unit_open` | `bool` | `false` | The nested unit picker's open flag (the mirrored `Select`'s controlled contract; Vue's HkSelect owns this internally). |
| `unit_highlighted_index` | `i32` | `-1` | The nested unit picker's highlight index (`-1` = none), same contract. |
| `onupdate_model_value` | `Option<EventHandler<Option<f64>>>` | `None` | Vue: `update:modelValue` (fired by the host's editor, using the pure commit rules this module exposes). |
| `onupdate_unit` | `Option<EventHandler<TokenUnitChoice>>` | `None` | Vue: `update:unit` — the suffix picker asked for another unit. |
| `onupdate_editor_open` | `Option<EventHandler<bool>>` | `None` | The value button asked to open the precision editor (Vue: `openEditor`). |
| `on_unit_open_change` | `Option<EventHandler<bool>>` | `None` | Nested unit picker: `update:open`. |
| `on_unit_highlight_change` | `Option<EventHandler<i32>>` | `None` | Nested unit picker: the highlight moved. |

<!-- api:end -->

## Accessibilité

- La racine est un `role="group"` nommé par `ariaLabel` ; donnez-lui-en un, parce que le segment de valeur seul est un déclencheur glyphe-plus-nombre.
- Le déclencheur de valeur est un vrai `<button>` avec `aria-haspopup="dialog"`, et son nom accessible est `"{editor title}: {display}"` — si bien qu'un champ non défini est annoncé comme « Edit value: — » plutôt que comme un contrôle vide.
- Le menu déroulant de suffixe est le sélecteur partagé, avec sa propre sémantique de déclencheur et sa propre navigation clavier.

## Composants associés

- [HkMoneyInput](./money-input.md) — un montant en devise sur du texte décimal canonique.
- [HkTagInput](./tag-input.md) — un champ ordonné d'étiquettes avec un catalogue consultable.
- [HkTemplateField](./template-field.md) — l'éditeur de gabarits à trous `{{ token }}`.
- [HkPlaceholderMarquee](./placeholder-marquee.md) — la stratégie de débordement pour un substitut qui ne tient pas.
