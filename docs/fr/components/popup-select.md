---
title: Sélection en fenêtre
icon: square-chevron-down
component:
  layer: layer2
  group: popovers
  order: 170
  vue: HkPopupSelect
  rust: PopupSelect
---

# PopupSelect Sélection en fenêtre

`HkPopupSelect` est un sélecteur contrôlé : un déclencheur en forme de champ plus une liste ancrée en panneau, avec une feuille basse sur téléphone. Il existe pour les lignes denses qui paraîtraient surdimensionnées dans un `<select>` standard — la valeur d'une condition de filtre, l'unité d'une barre d'outils, le propriétaire d'une cellule de tableau — et c'est le plus petit composant de ce groupe qui soit un *contrôle complet* plutôt qu'une surface.

- Recourez-y là où un `<select>` natif ne peut pas porter l'anatomie de ligne (une seconde ligne de description, un marqueur de coche, un plafond de défilement) et où la ligne environnante nomme déjà le champ (`hideLabel`). Pour un champ de formulaire ordinaire, utilisez [Select](./select.md) ; pour un panneau dont le contenu n'est pas une liste de valeurs, [Popover](./popover.md).
- **Il consomme le reste de ce groupe.** En Vue, il rend `HkPopover` pour la couche (`placement="bottom"`, `offset: 4`, `backdrop: false`, `sheetOnMobile`, le libellé du champ comme titre de feuille) et `HkScrollContainer` pour la fenêtre défilante. En Rust, il monte le `Popover` miré avec exactement ces props — la géométrie ancrée vient de `feedback::popover::popover_position_style` par ce miroir — si bien que le comportement de surface de cette page est celui de [Popover](./popover.md), et le comportement de champ est le sien.
- Les lignes de liste portent la même grammaire `data-highlighted` / `data-select-index` / `data-checked` que [SelectPanel](./select-panel.md) ; les deux composants sont frères, pas des couches l'un de l'autre.

## Importation

```tsx
import { HkPopupSelect } from "@celestia-island/hikari";
import type { HkPopupSelectOption } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // PopupSelect, PopupSelectOption, PopupSelectSize, PopupSelectRow,
                                   // popup_select_display_label, popup_select_trigger_value,
                                   // popup_select_rows, popup_select_open_highlight,
                                   // popup_select_key_action, popup_select_viewport_style,
                                   // popup_select_trigger_classes
use hikari_components::prelude::*; // PopupSelectProps, PopoverAnchorRect, rsx!, VNode, EventHandler
```

La forme Rust est `PopupSelect(PopupSelectProps { … })`. Vue prend un slot par défaut de `HkPopupSelectOption` ainsi que le prop `options` ; le miroir Rust ne rend que `options`. Une ligne personnalisée de ce slot reçoit un périmètre `HkPopupSelectSlot` à chaque rendu — `select(value)` émet et ferme, `close()` ferme seulement, et `highlight(i)` avec `active(i)` déplace et peint le curseur clavier — les mêmes raccordements que les lignes d'origine. L'ancre est un `PopoverAnchorRect` (Vue mesure son propre `triggerRef`) et est transmise au `Popover` réutilisé. Les flèches haut/bas font cycle le curseur sur `options.length` : une ligne ajoutée par le slot au-delà d'`options` n'est atteignable qu'au pointeur ; le défilement se cale sur le `data-select-index` de la ligne.

## Le déclencheur : ce qu'il dit, et comment il avance

Le texte du déclencheur est le substitut quand le modèle est vide, sinon le libellé de l'option correspondante, sinon la valeur brute — `popup_select_display_label` est l'énoncé exporté de cette chaîne de repli, et `popup_select_trigger_value` ajoute la dernière garde (un libellé résolu vide retombe encore sur le substitut). Le chevron fait 16 px en `md` et 14 px en `sm`, et `data-state` rapporte `open` / `closed`.

Les touches, réexprimées comme la fonction pure `popup_select_key_action(key, open)` :

- `Enter` / Espace — basculer.
- `ArrowDown` / `ArrowUp` **fermé** — ouvrir (Vue réamorce ensuite le curseur depuis le modèle par un observateur ; `popup_select_open_highlight` est cet amorçage).
- `ArrowDown` / `ArrowUp` **ouvert** — faire avancer le curseur, en bouclant.
- `Escape` ouvert — fermer **et consommer**, pour qu'une surface hébergeant ce sélecteur garde son propre Échap ; fermé — une inaction discrète qui continue de remonter.

```hikari tsx
import { HkPopupSelect } from "@celestia-island/hikari";
import type { HkPopupSelectOption } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "16px", width: "320px", paddingTop: "8px" };
const options: HkPopupSelectOption[] = [
  { value: "inbox", label: "Inbox" },
  { value: "archive", label: "Archive", description: "Read later, no notifications" },
];
const value = ref("inbox");

export default () => (
  <div style={frame}>
    <HkPopupSelect
      label="Mailbox"
      placeholder="Pick a mailbox"
      options={options}
      modelValue={value.value}
      onUpdate:modelValue={(next: string) => { value.value = next; }}
    />
    <p>{`Selected: ${value.value}`}</p>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;width:320px;padding-top:8px",
        PopupSelect {
            label: Some("Mailbox".to_string()),
            placeholder: "Pick a mailbox".to_string(),
            options: vec![
                PopupSelectOption {
                    value: "inbox".to_string(),
                    label: "Inbox".to_string(),
                    description: None,
                },
                PopupSelectOption {
                    value: "archive".to_string(),
                    label: "Archive".to_string(),
                    description: Some("Read later, no notifications".to_string()),
                },
            ],
            model_value: "inbox".to_string(),
        }
    }
}
```

Les deux cartes montrent le contrôle **fermé** : `div.hk-popup-select-wrapper` → `label.hk-popup-select-label` → `button.hk-popup-select-trigger[data-state="closed"]` avec un `span.hk-popup-select-value` lisant « Inbox » et le chevron. Ce n'est pas une limite de l'exemple Rust — c'est le défaut honnête, parce que `open` vaut `false` des deux côtés jusqu'à ce que quelqu'un l'ouvre. La carte TSX est active : pressez-la, avancez avec les flèches, choisissez une ligne ; la carte Rust rend le cadre que ses props décrivent et rapporte la valeur choisie par `on_value_change`.

> **Manque de provenance (Rust).** Le `Popover` réutilisé n'a pas de Teleport, donc la couche se peint sur place avec une géométrie `position: fixed` en ligne déduite de `anchor`. Donnez à un `PopupSelect` Rust un `anchor` explicite (comme le fait le second exemple ci-dessous), sinon le popover retombe sur la boîte par défaut de la feuille de style — et dans un rendu statique l'attribut de bouclier `data-hk-outside` est absent (aucune page à écouter), ce qui est attendu, pas cassé.

## Le cadre ouvert, et l'anatomie de ligne

Une option avec une `description` grandit en un corps de deux lignes (`span.hk-popup-select-item-body` → `-label` + `-desc`) ; une option sans description garde la ligne standard **exacte** — un simple span de libellé, sans enveloppe, sans décalage optique. Cette asymétrie est voulue en amont (le contrat R2) : l'anatomie décrite ne doit pas fuir dans des lignes qui n'ont rien à décrire.

`open`, `highlighted_index` et `anchor` sont contrôlés côté Rust (écrivains `on_open_change` / `on_highlight_change`), parce que la crate ne stocke rien ; Vue garde les trois dans des locales et coordonne les instances par un singleton `activePopupId` au niveau du module, pour qu'un seul popup soit ouvert à la fois.

```hikari tsx
import { HkPopupSelect } from "@celestia-island/hikari";
import type { HkPopupSelectOption } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "320px", height: "260px", paddingTop: "8px" };
const options: HkPopupSelectOption[] = [
  { value: "inbox", label: "Inbox" },
  { value: "archive", label: "Archive", description: "Read later, no notifications" },
  { value: "trash", label: "Trash" },
];
const value = ref("inbox");

export default () => (
  <div style={frame}>
    <HkPopupSelect
      label="Mailbox"
      placeholder="Pick a mailbox"
      size="sm"
      options={options}
      modelValue={value.value}
      onUpdate:modelValue={(next: string) => { value.value = next; }}
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:320px;height:260px;padding-top:8px",
        PopupSelect {
            label: Some("Mailbox".to_string()),
            placeholder: "Pick a mailbox".to_string(),
            size: PopupSelectSize::Sm,
            options: vec![
                PopupSelectOption {
                    value: "inbox".to_string(),
                    label: "Inbox".to_string(),
                    description: None,
                },
                PopupSelectOption {
                    value: "archive".to_string(),
                    label: "Archive".to_string(),
                    description: Some("Read later, no notifications".to_string()),
                },
                PopupSelectOption {
                    value: "trash".to_string(),
                    label: "Trash".to_string(),
                    description: None,
                },
            ],
            model_value: "inbox".to_string(),
            open: true,
            highlighted_index: 1,
            anchor: Some(PopoverAnchorRect { x: 0.0, y: 8.0, width: 320.0, height: 32.0 }),
            on_open_change: Some(event_handler(move |_open: bool| {})),
            on_value_change: Some(event_handler(move |_value: String| {})),
        }
    }
}
```

La carte Rust est le cadre **ouvert**, écrit comme props : `open: true`, le curseur sur la ligne 1, et un rect d'ancre — parce qu'une capture ne peut pas presser un déclencheur. Ce qu'elle peint est la couche du popover réutilisé (`div[data-hk-popout-layer]` → `div.hk-popover-panel.hk-popover-bottom.hii-dropdown-content.hk-popup-select-content`) avec `div.hk-popup-select-viewport` à l'intérieur et un `div.hk-popup-select-item` par option, `data-highlighted` sur la seconde et `data-checked` sur la première. La carte TSX démarre fermée — pressez-la pour voir la même couche pour de vrai, avec la ligne à deux niveaux et les lignes standard côte à côte.

`[D]` **Pas de singleton inter-instances.** L'`activePopupId` de Vue ferme tout autre popup ouvert quand l'un s'ouvre. Le miroir Rust ne stocke rien, donc un hôte qui veut « un ouvert à la fois » garde un identifiant ouvert partagé dans son propre état et rend les autres fermés.

`[D]` **Pas de `scrollIntoView`.** Vue interroge `[data-select-index="…"]` et fait défiler le curseur dans la vue ; le miroir émet la même accroche `data-select-index` pour qu'un hôte puisse le faire, mais le curseur lui-même ne fait que se déplacer.

`[D]` **Pas de `HkScrollContainer`.** Ce composant n'a pas de miroir Rust, donc `.hk-popup-select-viewport` est rendu directement avec les deux tâches du conteneur écrites en ligne (`popup_select_viewport_style()` : la colonne flex, l'écart et le retrait `--space-2`, et `overflow-y: auto` pour que le plafond de 240 px du panneau défile au lieu de rogner). L'habillage de barre de défilement en surcouche est absent pour la même raison.

## Taille, libellé, erreur et la variante sans légende

`size` est le palier de densité : `md` est le standard du champ de formulaire (déclencheur de 2,5 rem) et `sm` le compact (2 rem) pour les lignes denses — la même séparation que portent `DatePicker` et `Input`. `error` colore le déclencheur (`data-error` garde la chaîne de message telle quelle) et rend une ligne `p.hk-popup-select-error` sous le contrôle. `required` ajoute le marqueur `*` dans la légende.

`hideLabel` supprime la légende en gardant `label` **sémantique** : le déclencheur le prend comme `aria-label` et la feuille le garde comme titre. C'est la forme dont la grille `[field | operator | value]` de [FilterPanel](./filter-panel.md) a besoin — le champ est déjà nommé dans la ligne, donc une seconde légende au-dessus du contrôle se lit comme une duplication.

```hikari tsx
import { HkPopupSelect } from "@celestia-island/hikari";
import type { HkPopupSelectOption } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "16px", width: "320px" };
const options: HkPopupSelectOption[] = [
  { value: "owner", label: "Owner" },
  { value: "team", label: "Team" },
];
const value = ref("");

export default () => (
  <div style={frame}>
    <HkPopupSelect
      label="Scope"
      placeholder="Pick a scope"
      required
      hideLabel
      error="Pick a scope before saving."
      options={options}
      modelValue={value.value}
      onUpdate:modelValue={(next: string) => { value.value = next; }}
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;width:320px",
        PopupSelect {
            label: Some("Scope".to_string()),
            placeholder: "Pick a scope".to_string(),
            required: true,
            hide_label: true,
            error: Some("Pick a scope before saving.".to_string()),
            options: vec![
                PopupSelectOption {
                    value: "owner".to_string(),
                    label: "Owner".to_string(),
                    description: None,
                },
                PopupSelectOption {
                    value: "team".to_string(),
                    label: "Team".to_string(),
                    description: None,
                },
            ],
            model_value: String::new(),
        }
    }
}
```

Les deux cartes rendent le contrôle sans légende et en erreur : pas de `label.hk-popup-select-label`, `aria-label="Scope"` sur le déclencheur à la place, `data-error="Pick a scope before saving."` dessus aussi, et la ligne de message en dessous. Notez ce que fait `required` une fois `hideLabel` actif : le `*` vit dans la légende, donc il n'y a aucune légende à marquer — le drapeau `required` n'a **aucun effet visible** dans cette forme des deux côtés. Si la forme doit dire « obligatoire », dites-le dans le substitut ou dans le texte d'erreur.

`[D]` **Le balisage du déclencheur diffère sous le palier sm.** Vue rend `class={["hk-popup-select-trigger", ""]}` pour `md` (une entrée de tableau vide) ; le miroir Rust écarte le palier vide pour que la liste de classes ne sérialise jamais une double espace. C'est cosmétique, mais cela signifie qu'une comparaison stricte de la chaîne `class="…"` entre les deux arbres différera pour chaque sélecteur `md`.

`[D]` **L'attribut disabled est sérialisé différemment.** Vue rend le booléen nu `disabled` ; le miroir Rust écrit `disabled=""`. Les deux sont du HTML valide et les deux correspondent à `[disabled]`, mais un hôte qui interroge ou vérifie la chaîne exacte de l'attribut verra une divergence. Testez avec `[disabled]`, jamais avec `[disabled="true"]`.

<!-- api:start -->
## API

### Vue

**Propriétés**

| Nom | Type | Défaut | Obligatoire |
| --- | --- | --- | --- |
| `modelValue` | `String` | `""` | — |
| `label` | `String` | `undefined` | — |
| `placeholder` | `String` | `""` | — |
| `error` | `String` | `undefined` | — |
| `disabled` | `Boolean` | `false` | — |
| `required` | `Boolean` | `false` | — |
| `size` | <code>String as PropType&lt;"sm" &#124; "md"&gt;</code> | `"md"` | — |
| `hideLabel` | `Boolean` | `false` | — |
| `options` | `Array as PropType<HkPopupSelectOption[]>` | `undefined` | — |

**Événements**

| Événement | Argument |
| --- | --- |
| `update:modelValue` | `string` |

### Rust

**Propriétés** — `PopupSelect`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `model_value` | `String` | `""` | Vue: `modelValue`, default `""`. |
| `label` | `Option<String>` | `None` | The caption above the control (Vue: `label`). |
| `placeholder` | `String` | `""` | Shown while the model is empty (Vue default `""`). |
| `error` | `Option<String>` | `None` | Error ink + message line (`data-error` on the trigger). |
| `disabled` | `bool` | `false` | — |
| `required` | `bool` | `false` | Appends the `*` marker to the caption (Vue: `required`). |
| `size` | `PopupSelectSize` | `PopupSelectSize::Md` | Control density (Vue default `"md"`). |
| `hide_label` | `bool` | `false` | Suppress the caption while keeping `label` semantic: the trigger takes it as `aria-label` and the sheet keeps it as its heading (Vue: `hideLabel`). |
| `options` | `Vec<PopupSelectOption>` | `[]` | The choice model. |
| `open` | `bool` | `false` | Popup visibility (Vue: the local `isOpen`). |
| `highlighted_index` | `i32` | `-1` | Keyboard/pointer highlight; `-1` means "none" (Vue: the local `highlightedIndex`). |
| `anchor` | `Option<PopoverAnchorRect>` | `None` | The trigger rect the popout anchors against — Vue's `triggerRef` (`feedback::popover::anchor_rect_from_element_id` measures one by id). |
| `class` | `String` | `""` | Host class on the wrapper (Vue: attrs fallthrough on the root). |
| `on_open_change` | `Option<EventHandler<bool>>` | `None` | Fires with the desired open state (Vue: the local ref's writer). |
| `on_value_change` | `Option<EventHandler<String>>` | `None` | Fires with the chosen option value (Vue: `update:modelValue`). |
| `on_highlight_change` | `Option<EventHandler<i32>>` | `None` | Fires with the desired highlight index. |

<!-- api:end -->

## Accessibilité

- Le déclencheur est un vrai `button type="button"` ; quand la légende est cachée, il est nommé par `aria-label={label}`, si bien que `hideLabel` ne coûte jamais au contrôle son nom. Gardez `label` renseigné même quand vous le cachez.
- Le popup est celui de [Popover](./popover.md) : un panneau `role="dialog"` nommé par le libellé du champ, amarré en feuille bloquante sur téléphone avec une poignée et un ✕. Les lignes elles-mêmes sont des div ordinaires portant des marqueurs `data-*` — ce contrôle n'est une liste qu'en apparence, et aucun `role="listbox"` / `aria-activedescendant` n'est émis des deux côtés. Si une page a besoin de sémantique de liste, c'est l'hôte qui la fournit autour de ce contrôle.
- Les flèches déplacent un surlignage qui est un curseur visuel, pas la sélection : la valeur change seulement quand une ligne est pressée ou que `Enter` est utilisé, et `Escape` ne ferme qu'une couche.
- `error` est rendu comme texte *et* comme `data-error` sur le déclencheur ; le message n'est câblé ni à `aria-describedby` ni à `aria-invalid` des deux côtés. Si un échec de validation doit être annoncé, c'est le champ de formulaire environnant qui doit le porter.
- `required` est visuel : il n'y a pas d'`aria-required` sur le déclencheur, et sur la forme `hideLabel` le marqueur n'est pas rendu du tout.
- Un déclencheur `disabled` ne s'ouvre ni au clic ni sur aucune touche (`popup_select_key_action` n'est consulté que s'il n'est pas désactivé) — mais la légende est encore rendue, donc un champ désactivé garde son nom.

## Composants associés

- [Popover](./popover.md) — la couche que ce contrôle monte.
- [SelectPanel](./select-panel.md) — l'autre surface déroulante, pour du contenu personnalisé au lieu d'une liste de valeurs.
- [Select](./select.md) — le champ standard, quand un contrôle d'aspect natif suffit.
- [FilterPanel](./filter-panel.md) — la grille de lignes pour laquelle `hideLabel` a été conçu.
