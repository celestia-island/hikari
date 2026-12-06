---
title: PasswordSurface Surface de mot de passe
icon: lock-keyhole
component:
  layer: layer1
  group: text-inputs
  order: 130
  rust: PasswordSurface
---

# PasswordSurface Surface de mot de passe

`PasswordSurface` est le champ de mot de passe encadré de la crate Rust : un berceau de cadenas, une matrice de points, trois couloirs de surcouche (substitut / indication de saisie / indication tout-sélectionné), l'`<input>` masqué, un point de robustesse ou un œil de révélation facultatif, et une paire d'indications sous la boîte pour les retours verrouillage des majuscules et pleine chasse. C'est le moteur de rendu derrière le champ de mot de passe, et chaque morceau d'état qu'il montre est un prop que l'hôte possède.

- Recourez-y quand un formulaire collecte un secret et que l'hôte peut tenir lui-même l'état du champ : `value`, `visible` et le paquet `PasswordFeedback`.
- L'enveloppe propre au champ, son libellé, sa ligne d'erreur et sa ligne d'indication ne font pas partie de cette surface — un hôte qui a besoin de cela compose son propre habillage autour.
- Les aides pures livrées à côté (`password_level`, `password_validation`, `password_candidates`) sont utiles seules, pour une liste de contrôle ou une liste de suggestions, sans qu'aucune surface ne soit rendue.

La source Vue de ce composant est livrée non exportée depuis le barillet du paquet, donc la page ne documente que la forme Rust.

## Importation

```rust
use hikari_components::*;          // PasswordSurface, PasswordSize, PasswordTrailing, PasswordRevealTrigger
use hikari_components::prelude::*; // rsx!, VNode, EventHandler, PasswordSurfaceProps
```

La forme Rust est une fonction ordinaire, `PasswordSurface(PasswordSurfaceProps { … })`. Dans `rsx!`, chaque prop peut être omise — une prop omise prend sa valeur par défaut. Les exemples ci-dessous omettent les importations que la page vient de montrer.

## Tailles, états et indications

`size` choisit l'une de trois hauteurs de boîte (`PasswordSize::Sm`, `Md` — par défaut — et `Lg`), `error` peint l'encre d'erreur, `disabled` et `readonly` atteignent l'élément natif, et `required` le marque. Les couloirs de surcouche suivent le paquet `feedback` : un champ focalisé montre son substitut focalisé, un champ rempli qui n'est pas focalisé montre l'indication de saisie, et `caps_lock` / `full_width` lèvent les deux lignes d'indication sous la boîte.

```hikari rust
rsx! {
    div { style: "display:flex;flex-direction:column;gap:16px;max-width:28rem",
        PasswordSurface {
            placeholder: Some("Password".to_string()),
            feedback: PasswordFeedback { focused: true, ..PasswordFeedback::default() },
        }
        PasswordSurface {
            value: "hunter2".to_string(),
            name: Some("password".to_string()),
            feedback: PasswordFeedback { caps_lock: true, ..PasswordFeedback::default() },
        }
        PasswordSurface {
            value: "hunter2".to_string(),
            feedback: PasswordFeedback { full_width: true, ..PasswordFeedback::default() },
        }
        PasswordSurface {
            size: PasswordSize::Lg,
            placeholder: Some("Too short".to_string()),
            error: true,
            required: true,
        }
        PasswordSurface {
            value: "hunter2".to_string(),
            disabled: true,
            placeholder: Some("Disabled".to_string()),
        }
    }
}
```

## Affordances de queue et révélation

`trailing` décide de ce qui occupe le bord droit : `PasswordTrailing::Eye` (par défaut) rend l'œil de révélation, `PasswordTrailing::Strength` rend le point de feu de circulation avec une infobulle, `PasswordTrailing::None` ne rend ni l'un ni l'autre. Le point n'apparaît que tant que le champ a une valeur, et son niveau vient du `host_strength` de l'hôte quand il est fourni, sinon du `password_level` intégré.

La surface ne bascule jamais elle-même la révélation : une pression publie l'état demandé par `on_visibility_change`, l'hôte le stocke dans `visible`, et tant que `visible` est vrai l'œil devient le glyphe barré et peint `data-revealing`. `reveal_trigger` dit si cette pression est un maintien (`PasswordRevealTrigger::Hold`, par défaut) ou une bascule. Les glyphes révélés sont du contenu de l'hôte (`reveal_content`), rendu seulement tant que `visible` est vrai.

```hikari rust
rsx! {
    div { style: "display:flex;flex-direction:column;gap:16px;max-width:28rem",
        PasswordSurface { value: "hunter2".to_string(), size: PasswordSize::Sm }
        PasswordSurface { value: "hunter2".to_string(), reveal_trigger: PasswordRevealTrigger::Toggle }
        PasswordSurface {
            value: "hunter2".to_string(),
            size: PasswordSize::Lg,
            visible: true,
            reveal_content: Some(rsx! { span { class: "host-reveal", "hunter2" } }),
        }
        PasswordSurface { value: "Password1".to_string(), trailing: PasswordTrailing::Strength }
        PasswordSurface { value: "Password1".to_string(), trailing: PasswordTrailing::Strength, size: PasswordSize::Sm }
        PasswordSurface { value: "Str0ng!Passw0rd".to_string(), trailing: PasswordTrailing::Strength, size: PasswordSize::Lg }
        PasswordSurface { value: "hunter2".to_string(), trailing: PasswordTrailing::None }
    }
}
```

## Slots et contrat de valeur

Les slots de l'appelant gardent la préséance de la forme Vue : `prefix` l'emporte sur `prefix_icon`, et l'un ou l'autre remplace le cadenas intégré ; `suffix` l'emporte sur `suffix_icon`, et l'un ou l'autre met l'œil ou le point intégré au repos. `class` et `style` atterrissent sur la boîte elle-même.

La valeur est assainie en sortie. `on_value_change` reçoit ce que le champ devrait contenir après l'édition : tant que `pending_clear` est posé, le mot de passe stocké n'est qu'un substitut et taper au-delà ne garde que la nouvelle fin ; un caractère pleine chasse (un à la fois, comme dans la source) est écarté et `on_feedback_change` le rapporte comme `full_width`.

```hikari rust
rsx! {
    div { style: "display:flex;flex-direction:column;gap:16px;max-width:28rem",
        PasswordSurface {
            prefix: Some(rsx! { span { class: "host-prefix", "PIN" } }),
            placeholder: Some("PIN".to_string()),
            id: Some("pin".to_string()),
        }
        PasswordSurface {
            value: "hunter2".to_string(),
            suffix: Some(rsx! { span { class: "host-suffix", "suffix" } }),
        }
        PasswordSurface {
            value: "hunter2".to_string(),
            on_value_change: Some(EventHandler::new(|_value: String| {})),
            on_visibility_change: Some(EventHandler::new(|_visible: bool| {})),
            on_feedback_change: Some(EventHandler::new(|_feedback: PasswordFeedback| {})),
        }
    }
}
```

<!-- api:start -->
## API

### Rust

**Propriétés** — `PasswordSurface`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `value` | `String` | `""` | The controlled value (Vue: `modelValue`). |
| `visible` | `bool` | `false` | The controlled reveal state (Vue: the internal `revealing` ref). |
| `feedback` | `PasswordFeedback` | `Default::default()` | The controlled transient flag bundle (focus, caps-lock, full-width, all-selected, pending-clear). |
| `placeholder` | `Option<String>` | `None` | Idle placeholder text (Vue: `placeholder`). |
| `disabled` | `bool` | `false` | — |
| `readonly` | `bool` | `false` | — |
| `required` | `bool` | `false` | — |
| `error` | `bool` | `false` | Error ink on the box (Vue: `error`; the message itself is HkInput's). |
| `name` | `Option<String>` | `None` | Native `name` attribute. |
| `autocomplete` | `Option<String>` | `None` | Native `autocomplete`; `None` renders Vue's browser default `"off"` (see &#91;D6&#93; — the runtime credential policy is the host's call). |
| `id` | `Option<String>` | `None` | The id the invisible input owns (Vue: `id`; no id is generated). |
| `size` | `PasswordSize` | `PasswordSize::Md` | — |
| `trailing` | `PasswordTrailing` | `PasswordTrailing::Eye` | — |
| `reveal_trigger` | `PasswordRevealTrigger` | `PasswordRevealTrigger::Hold` | Reveal interaction mode (hold / toggle). |
| `reveal_strategy` | `PasswordRevealStrategy` | `PasswordRevealStrategy::Filter` | What the reveal paints (Vue: `revealStrategy`, default `filter`). |
| `placeholder_variant` | `PasswordPlaceholderVariant` | `PasswordPlaceholderVariant::Marquee` | The placeholder's overflow strategy (Vue: `placeholderVariant`, shipped through `HkInput` on the password path). |
| `reveal_auto_hide_ms` | `u32` | `8000` | Toggle mode only (Vue: `revealAutoHideMs`, default 8000, `0` disables): the delay published through `on_auto_hide` when a toggle reveal is pressed. |
| `on_auto_hide` | `Option<EventHandler<Option<u32>>>` | `None` | The auto-hide INTENT: `Some(ms)` = hide the reveal after this delay, `None` = disarm. |
| `host_strength` | `Option<PasswordLevel>` | `None` | The host classifier's verdict (Vue: the `strengthEvaluator` prop, &#91;D5&#93;); `None` uses `password_level`. |
| `submit_on_enter` | `Option<EventHandler<()>>` | `None` | Submit intent on a modifier-free Enter (Vue: `submitOnEnter`). |
| `prefix` | `Option<Element>` | `None` | Prefix slot (Vue: `#prefix`); wins over `prefix_icon` and replaces the built-in lock. |
| `prefix_icon` | `Option<Element>` | `None` | Prefix icon slot (Vue: `#prefixIcon`). |
| `suffix` | `Option<Element>` | `None` | Suffix slot (Vue: `#suffix`); wins over `suffix_icon` and stands the built-in eye / strength dot down. |
| `suffix_icon` | `Option<Element>` | `None` | Suffix icon slot (Vue: `#suffixIcon`). |
| `reveal_content` | `Option<Element>` | `None` | The revealed glyphs, rendered while `visible` (the canvas replacement, &#91;D1&#93;). |
| `class` | `String` | `""` | Host class, appended to `.hk-pwd-box`. |
| `input_attrs` | `Vec<(String, String)>` | `[]` | Host attributes set on the invisible `<input class="hk-pwd-input">` by name, after the component's own — this is Vue's `{...restAttrs}` landing spot (`HkPasswordSurface.tsx`: the spread sits on the input, after `class="hk-pwd-input"`), and it is the element that must carry them: an `aria-label` on the box `div` names nothing, a textbox is named on the textbox. |
| `attrs` | `Vec<(String, String)>` | `[]` | Host attributes set on the BOX (`.hk-pwd-box`) — the mirror's own affordance for styling hooks that belong to the surface chrome (`data-*`, `title`). |
| `style` | `String` | `""` | Host style attribute on `.hk-pwd-box` (Vue: the fallthrough `style`). |
| `on_value_change` | `Option<EventHandler<String>>` | `None` | Vue: `update:modelValue`, emitted with the sanitized value. |
| `on_feedback_change` | `Option<EventHandler<PasswordFeedback>>` | `None` | The flag transitions the surface can derive itself (input / focus / blur): store the bundle and pass it back in. |
| `on_visibility_change` | `Option<EventHandler<bool>>` | `None` | The reveal intent (`true` = show, `false` = hide). |
| `on_clear` | `Option<EventHandler<()>>` | `None` | The blur-hint click: clear the value and focus the field. |
| `on_focus_request` | `Option<EventHandler<()>>` | `None` | A placeholder tap: focus the field (Vue calls `input.focus()`). |
| `on_focus` | `Option<EventHandler<FocusEvent>>` | `None` | Vue: the `focus` emit. |
| `on_blur` | `Option<EventHandler<FocusEvent>>` | `None` | Vue: the `blur` emit. |
| `on_keydown` | `Option<EventHandler<KeyboardEvent>>` | `None` | Vue: the `keydown` emit, forwarded after the Enter interception. |

<!-- api:end -->

## Notes

- La surface ne stocke rien. Chaque drapeau transitoire vit dans le paquet `PasswordFeedback` (`focused`, `caps_lock`, `full_width`, `all_selected`, `pending_clear`) : le composant dérive les transitions d'input, de focus et de blur et les publie par `on_feedback_change`, et l'hôte renvoie le paquet tel quel.
- Les retours verrouillage des majuscules et tout-sélectionné sont observés par l'hôte : les événements clavier de la crate ne portent aucun état de modificateur et il n'y a pas d'API de sélection, donc ces deux drapeaux arrivent par `feedback`.
- La matrice de points est un SVG statique plutôt qu'un canevas, donc il n'y a ni ondulation, ni animation de respiration, ni tremblement par image. Elle se peint en `currentColor`.
- Les glyphes révélés sont le `reveal_content` de l'hôte ; l'élément lui-même ne bascule jamais l'`input` natif sur `type="text"`.
- Il n'y a aucun écouteur au niveau du document : une révélation par maintien se termine aussi sur les arêtes de relâchement et de sortie de la boîte, si bien que glisser hors de la boîte l'arrête plus tôt — jamais bloquée en position active, jamais visible plus longtemps que demandé.
- La soumission sur Entrée est `submit_on_enter` et ne se déclenche que sur une Entrée sans modificateur hors d'une composition IME.
- Les aides pures à côté de la surface valent la peine d'être appelées directement : `password_level` (`Weak` / `Fair` / `Strong`), `password_rule_table` / `password_validation` (la première règle échouée d'un couple mot de passe / confirmation) et `password_candidates` (un générateur de suggestions déterministe — la même graine donne la même liste).
- La source Vue de ce composant est livrée non exportée depuis le barillet du paquet, donc cette page n'a pas d'onglet Vue.

## Accessibilité

- La boîte est un vrai `<input type="password">` avec `autocomplete` (`"off"` par défaut), `data-1p-ignore` et `data-lpignore` pour que les gestionnaires de mots de passe restent à l'écart pendant que l'hôte possède le flux.
- L'œil est un `<button type="button">` avec un `aria-label` localisé qui suit le mode de déclenchement : « Show password » / « Hide password » pour une bascule, « Hold to show password » pour un maintien. Il est opérable au clavier avec Espace ou Entrée, et l'auto-répétition d'une touche maintenue est ignorée.
- Le point de robustesse porte `role="img"` et un `aria-label` de la forme « Password strength: Fair » ; la matrice de points elle-même est une décoration `aria-hidden`.
- `placeholder` retombe sur le « Enter your password » du catalogue ; un substitut est une indication, pas un nom — donnez au champ un libellé visible ou programmatique propre.

## Composants associés

- [Input](./input.md) — le champ textuel général : légende, indication, ligne d'erreur, textarea et modes numériques.
- [SearchInput](./search-input.md) — le champ de recherche nu, avec son propre glyphe de tête et son affordance d'effacement.
- [NumberInput](./number-input.md) — le champ numérique encadré, avec sa colonne de pas.
