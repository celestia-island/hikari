---
title: Étiquette (Rust)
icon: tag
component:
  layer: layer1
  group: data-display
  order: 50
  rust: Tag
---

# Tag (Rust) Étiquette (Rust)

`Tag` est un composant natif de la crate Rust (l'original d'avant le miroir) : la puce d'origine de la crate Rust, un `<span>` qui tire ses classes des utilitaires `TagClass` de la palette et rend un `<button>` nu avec un glyphe de fermeture de 12 px quand `closable` est posé. Il garde les pages Rust existantes compilables ; le nouveau code devrait préférer la puce Vue, [HkTag](./tag.md).

- Les deux ne sont **pas** des miroirs l'un de l'autre, malgré le nom partagé. `HkTag` est un composant réservé à Vue avec sa propre feuille de style et un bouton à icône standard de 16 px pour son × ; `Tag` est ce composant Rust avec des classes dérivées de `hi-*` et un bouton de fermeture sur mesure. Le même nom dans les deux langages signifie deux composants différents.
- Recourez-y pendant la migration d'une page Rust qui rend déjà cette forme, et passez à la grammaire de la puce Vue quand cette page gagne une face Vue.
- Un libellé statique qui n'est jamais écarté est une [Badge](./badge.md) — la même famille de teintes, sans affordance de fermeture.

## Importation

```rust
use hikari_components::*;          // Tag, TagVariant
use hikari_components::prelude::*; // rsx!, VNode, EventHandler, MouseEvent, Icon, MdiIcon
```

La forme Rust est une fonction ordinaire, `Tag(TagProps { … })`. Dans `rsx!`, la teinte, le drapeau de fermeture, la classe et le style ont tous des défauts, et les exemples ci-dessous posent la teinte explicitement sur chaque puce — le défaut propre au composant est `TagVariant::Default`.

## Variantes

Six teintes : `Default`, `Primary`, `Success`, `Warning`, `Danger` et `Info`, projetées sur les variantes `TagClass` de la palette. La liste de classes apporte aussi les utilitaires de mise en page — inline-flex, centré, un petit écart — si bien que la puce est une composition d'un seul élément et que l'hôte n'a pas à ajouter de classes.

```hikari rust
rsx! {
    div { style: "display:flex;gap:8px;align-items:center;flex-wrap:wrap",
        Tag { variant: TagVariant::Default, "Default" }
        Tag { variant: TagVariant::Primary, "Primary" }
        Tag { variant: TagVariant::Success, "Success" }
        Tag { variant: TagVariant::Warning, "Warning" }
        Tag { variant: TagVariant::Danger, "Danger" }
        Tag { variant: TagVariant::Info, "Info" }
    }
}
```

## Un glyphe de tête et des classes d'hôte

Le contenu de la puce est le slot par défaut, donc un glyphe n'est qu'un enfant de plus — l'`Icon` propre à la crate à 12 px se place avant le texte. `class` est ajoutée après les classes propres au composant, et `style` atterrit sur le même `<span>` ; les deux sont les soupapes d'échappement d'un hôte qui a besoin d'une teinte ou d'un espacement ponctuel sans nouveau composant.

```hikari rust
rsx! {
    div { style: "display:flex;gap:8px;align-items:center;flex-wrap:wrap",
        Tag { variant: TagVariant::Primary,
            Icon { icon: MdiIcon::Star, size: 12, class: String::new(), color: String::new() }
            "Starred"
        }
        Tag {
            variant: TagVariant::Info,
            class: "host-tag".to_string(),
            style: "border-radius:9999px".to_string(),
            "Pill"
        }
    }
}
```

## Fermeture

`closable` ajoute un `<button class="hk-tag-close hk-icon-button-16">` tenant le glyphe `MdiIcon::Close` de la crate. Le glyphe ne porte aucune taille propre : le contrôle est le palier standard 16 px du bouton d'icône, donc la boîte et le glyphe viennent tous deux de l'échelle de cette famille (`--hi-icon-button-icon-size: var(--hi-icon-size-xs)`, 12 px aujourd'hui) et suivent le thème qui la règle. Le bouton n'a ni texte ni nom accessible, et `Tag` n'offre aucun prop pour lui en donner un — la fermeture qu'il rend est un bouton à glyphe nu. Une pression appelle `on_close` ; la puce ne se retire pas elle-même, donc c'est l'hôte qui possède la liste.

Le gestionnaire est cloné avant de passer dans la fermeture, parce que la fermeture est `Fn` et que le champ y est emprunté — une capture ne peut pas presser le bouton, donc l'exemple ne montre que le câblage.

```hikari rust
let on_close_sink = use_signal(|| 0_u32);
let on_close_handler = on_close_sink.clone();
rsx! {
    div { style: "display:flex;gap:8px;align-items:center;flex-wrap:wrap",
        Tag {
            variant: TagVariant::Danger,
            closable: true,
            on_close: Some(event_handler(move |_event: MouseEvent| on_close_sink.set(on_close_handler.read() + 1))),
            "project-atlas"
        }
        Tag { variant: TagVariant::Default, closable: true, "static" }
    }
}
```

<!-- api:start -->
## API

### Rust

**Propriétés** — `Tag`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `variant` | `TagVariant` | `TagVariant::Default` | — |
| `closable` | `bool` | `false` | — |
| `on_close` | `Option<EventHandler<MouseEvent>>` | `None` | — |
| `class` | `String` | `""` | — |
| `style` | `String` | `""` | — |
| `children` | `Element` | `(empty)` | — |

<!-- api:end -->

## Notes

- Le glyphe de fermeture est dessiné par l'`Icon` de la crate et n'est pas marqué `aria-hidden` ; le bouton qui le contient ne porte pas de nom non plus. Traitez le × comme réservé au pointeur en pratique, et donnez à la ligne environnante un chemin clavier vers la même action.
- Les classes de la puce viennent du constructeur d'utilitaires de la palette plutôt que d'une feuille de style de composant, donc un thème qui surcharge les règles `.hk-tag*` risque de ne pas l'atteindre comme il atteint la puce Vue.
- `style` est écrit sur le `<span>` tel quel et l'emporte sur les règles dérivées des classes seulement là où les styles en ligne le font naturellement — un hôte qui doit reteinter la puce écrit les propriétés de couleur, pas une règle entière.
- La puce Vue [HkTag](./tag.md) est la graphie préférée pour les nouvelles surfaces : elle livre le × de bouton à icône standard, un `closeLabel` et le palier `hk-tag-<size>` que ce composant n'a pas.

## Accessibilité

- La puce est un `<span>` et n'est pas focalisable ; seul le bouton de fermeture est atteignable, et c'est un vrai `<button>`, donc Entrée et Espace l'activent.
- Le bouton de fermeture n'a aucun nom accessible. Il est annoncé comme un bouton sans nom, donc un utilisateur de lecteur d'écran ne peut pas dire à quelle puce il appartient ; si le retrait compte, exposez-le hors de la puce.
- La teinte n'est que visuelle — c'est le texte qui porte le sens.

## Composants associés

- [HkTag](./tag.md) — la puce Vue du même nom ; la graphie préférée, et non un miroir de ce composant.
- [Badge](./badge.md) — le libellé statique codé par teinte.
- [HkCornerBadge](./corner-badge.md) — une marque ancrée au coin d'un autre élément.
