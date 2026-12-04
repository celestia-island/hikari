---
title: Localized Input Champ localisé
icon: case-upper
component:
  layer: layer2
  group: fields
  order: 120
  vue: HkLocalizedInput
  rust: LocalizedInput
---

# Localized Input Champ localisé

`HkLocalizedInput` est un éditeur de texte multilingue à un seul champ : un input qui édite **une langue à la fois**, avec une puce de langue au bord droit qui ouvre un sélecteur de toutes les langues que le catalogue propose. Les étiquettes du sélecteur sont les langues qui tiennent déjà une traduction ; ses lignes d'ajout cherchables sont les autres.

- Recourez-y dans tout éditeur de contenu où une chaîne a des variantes par locale — un titre de page, un libellé, une longue description — et où un seul champ doit les servir toutes au lieu d'une colonne par langue.
- `modelValue` est toujours **le texte de la langue en cours d'édition** ; `translations` est toute la carte. Les deux restent en phase : chaque frappe écrit `modelValue` et émet aussi `update:translations` avec la valeur de cette langue fusionnée, pour qu'un parent puisse persister les brouillons sans guetter la perte de focus.
- Pour une boîte de texte à une seule locale, utilisez [HkInput](./input.md) ; si vous n'avez besoin que d'un sélecteur de langue, c'est un simple select, pas ce composant.

## Importation

```tsx
import { HkLocalizedInput, type HkLocaleOption } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // LocalizedInput, LanguageOption, InputSize
use hikari_components::prelude::*; // rsx!, VNode, EventHandler
```

La forme Rust est une fonction ordinaire, `LocalizedInput(LocalizedInputProps { … })`. Chaque prop peut être omise dans `rsx!`. `[D]` Deux différences structurelles : `translations` est un `Vec<(String, String)>` **en ordre d'insertion** plutôt qu'un objet JS (un `HashMap` brouillerait la liste des étiquettes et le repli d'effacement), et la ref locale `editLang` de Vue est le prop contrôlé `edit_lang` — le miroir ne garde aucun état, donc chaque changement de langue passe par `on_language_change` et c'est l'hôte qui réécrit `edit_lang`.

## Un champ, plusieurs langues

Le champ lui-même est le `HkInput` miré : un glyphe `Languages` de tête, le texte centré, et le bord droit portant la puce (une `Badge` primaire avec l'autonyme de la langue plus un caret). La puce ne montre que le libellé — le code de locale apparaît dans le menu ouvert comme suffixe atténué sur chaque étiquette — pour que la largeur du champ ne paie jamais le code.

Le sélecteur est `HkAffixPicker` en mode multi / étiquettes : une étiquette par traduction remplie, celle de la langue éditée portant le point actif (un « Not set » en italique tant qu'elle est encore vide), et une liste cherchable des langues pas encore présentes. Choisir une langue valide le texte courant, bascule le champ sur le texte stocké de cette langue et refocalise l'input. La puce se désactive dès qu'il n'y a plus rien à faire : rien de rempli, rien d'ajoutable, et aucune autre étiquette vers laquelle basculer.

```hikari tsx
import { HkLocalizedInput, type HkLocaleOption } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const locales: HkLocaleOption[] = [
  { code: "en", label: "English" },
  { code: "zh-Hans", label: "简体中文" },
  { code: "ja", label: "日本語" },
];

const text = ref("Publish changes");
const translations = ref<Record<string, string>>({ en: "Publish changes", "zh-Hans": "发布更改" });
const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "420px" };

export default () => (
  <div style={column}>
    <HkLocalizedInput
      label="Action label"
      modelValue={text.value}
      sourceLang="en"
      translations={translations.value}
      localeOptions={locales}
      onUpdate:modelValue={(value: string) => { text.value = value; }}
      onUpdate:translations={(value: Record<string, string>) => { translations.value = value; }}
      onLanguagechange={() => {}}
    />
    <HkLocalizedInput
      label="Footnote"
      modelValue=""
      sourceLang="en"
      translations={{}}
      localeOptions={locales}
      placeholder="Add the footnote used under the summary"
      onUpdate:modelValue={() => {}}
      onUpdate:translations={() => {}}
      onLanguagechange={() => {}}
    />
  </div>
);
```

```hikari rust
let locales = vec![
    LanguageOption { code: "en".to_string(), label: "English".to_string(), ..Default::default() },
    LanguageOption { code: "zh-Hans".to_string(), label: "简体中文".to_string(), ..Default::default() },
    LanguageOption { code: "ja".to_string(), label: "日本語".to_string(), ..Default::default() },
];
let translations = vec![
    ("en".to_string(), "Publish changes".to_string()),
    ("zh-Hans".to_string(), "发布更改".to_string()),
];
rsx! {
    div { style: "display:grid;gap:16px;max-width:420px",
        LocalizedInput {
            model_value: "Publish changes".to_string(),
            source_lang: "en".to_string(),
            edit_lang: "en".to_string(),
            translations: translations,
            locale_options: locales.clone(),
            label: Some("Action label".to_string()),
        }
        LocalizedInput {
            model_value: String::new(),
            source_lang: "en".to_string(),
            edit_lang: "en".to_string(),
            locale_options: locales,
            label: Some("Footnote".to_string()),
            placeholder: "Add the footnote used under the summary".to_string(),
        }
    }
}
```

La carte Rust est une image fixe ; sa puce lit le libellé de la langue `edit_lang` et le sélecteur n'est pas ouvert. Le `locales.clone()` est là parce que deux champs consomment la même liste — le premier champ garde sa copie, le second prend ce qui reste.

## Multiligne, tailles et le repli d'effacement

`multiline` échange l'input de base contre un textarea qui grandit seul dans le même habillage de puce, `rows` amorce sa hauteur et `autoGrow` le laisse s'étirer avec le contenu ; `size` utilise les paliers `sm` / `md` / `lg` de l'input de base. `label` est la légende au-dessus de la boîte et `placeholder` l'invite dedans.

Effacer une langue par le × de son étiquette la retire de `translations` ; si c'était la langue éditée, le champ passe à un repli — `sourceLang` quand elle tient encore une traduction, sinon la première restante, sinon `sourceLang` elle-même — et annonce le déplacement. Effacer une autre langue ne déplace jamais le champ. Les valeurs sont stockées **rognées** : une traduction qui se rogne à rien est purgée de la carte, si bien que la carte stockée et le champ ne peuvent jamais se contredire sur les espaces.

```hikari tsx
import { HkLocalizedInput, type HkLocaleOption } from "@celestia-island/hikari";

const locales: HkLocaleOption[] = [
  { code: "en", label: "English", flag: "🇬🇧" },
  { code: "zh-Hans", label: "简体中文", flag: "🇨🇳" },
  { code: "ja", label: "日本語", flag: "🇯🇵" },
  { code: "de", label: "Deutsch", flag: "🇩🇪" },
];

export default () => (
  <div style={{ display: "grid", gap: "16px", maxWidth: "420px" }}>
    <HkLocalizedInput
      label="Summary"
      modelValue="A short paragraph shown above the feed."
      sourceLang="en"
      multiline
      autoGrow
      rows={4}
      size="md"
      translations={{
        en: "A short paragraph shown above the feed.",
        "zh-Hans": "显示在信息流上方的一段短文。",
        de: "",
      }}
      localeOptions={locales}
      onUpdate:modelValue={() => {}}
      onUpdate:translations={() => {}}
      onLanguagechange={() => {}}
    />
    <HkLocalizedInput
      label="Badge"
      modelValue="New"
      sourceLang="en"
      size="sm"
      disabled
      translations={{ en: "New", ja: "新着" }}
      localeOptions={locales}
      onUpdate:modelValue={() => {}}
      onUpdate:translations={() => {}}
      onLanguagechange={() => {}}
    />
  </div>
);
```

```hikari rust
let locales = vec![
    LanguageOption { code: "en".to_string(), label: "English".to_string(), flag: Some("🇬🇧".to_string()) },
    LanguageOption { code: "zh-Hans".to_string(), label: "简体中文".to_string(), flag: Some("🇨🇳".to_string()) },
    LanguageOption { code: "ja".to_string(), label: "日本語".to_string(), flag: Some("🇯🇵".to_string()) },
    LanguageOption { code: "de".to_string(), label: "Deutsch".to_string(), flag: Some("🇩🇪".to_string()) },
];
let mut de = String::new();
rsx! {
    div { style: "display:grid;gap:16px;max-width:420px",
        LocalizedInput {
            model_value: "A short paragraph shown above the feed.".to_string(),
            source_lang: "en".to_string(),
            edit_lang: "en".to_string(),
            multiline: true,
            auto_grow: true,
            rows: 4,
            translations: vec![
                ("en".to_string(), "A short paragraph shown above the feed.".to_string()),
                ("zh-Hans".to_string(), "显示在信息流上方的一段短文。".to_string()),
                ("de".to_string(), de.trim().to_string()),
            ],
            locale_options: locales.clone(),
            label: Some("Summary".to_string()),
        }
        LocalizedInput {
            model_value: "New".to_string(),
            source_lang: "en".to_string(),
            edit_lang: "en".to_string(),
            size: InputSize::Small,
            disabled: true,
            translations: vec![
                ("en".to_string(), "New".to_string()),
                ("ja".to_string(), "新着".to_string()),
            ],
            locale_options: locales,
            label: Some("Badge".to_string()),
        }
    }
}
```

Une clé `de` dont la valeur est une chaîne vide est dans la carte mais n'est pas une langue remplie, et c'est pourquoi la liste d'étiquettes l'ignore ; c'est la même règle `filledCodes` des deux côtés, et c'est aussi pourquoi une langue non remplie quitte la liste dès que le champ s'en éloigne — les valeurs vides n'entrent jamais dans la carte par la frappe. Le champ désactivé atténue toute la rangée et désactive la puce.

## Interaction

Les deux canaux de Vue suffisent à piloter l'éditeur : `update:modelValue` déplace le texte, `update:translations` porte la carte fusionnée, et `languagechange` dit à l'hôte vers quelle langue le champ a bougé. La carte ci-dessous expose les trois.

```hikari tsx
import { HkLocalizedInput, type HkLocaleOption } from "@celestia-island/hikari";
import { ref } from "vue";

const locales: HkLocaleOption[] = [
  { code: "en", label: "English" },
  { code: "zh-Hans", label: "简体中文" },
  { code: "ja", label: "日本語" },
  { code: "de", label: "Deutsch" },
];

const text = ref("Save changes");
const map = ref<Record<string, string>>({ en: "Save changes" });
const lang = ref("en");

export default () => (
  <div style={{ display: "grid", gap: "12px", maxWidth: "420px" }}>
    <HkLocalizedInput
      label="Button label"
      modelValue={text.value}
      sourceLang="en"
      translations={map.value}
      localeOptions={locales}
      onUpdate:modelValue={(value: string) => { text.value = value; }}
      onUpdate:translations={(value: Record<string, string>) => { map.value = value; }}
      onLanguagechange={(code: string) => { lang.value = code; }}
    />
    <p style={{ margin: 0, fontSize: "12px" }}>
      Editing {lang.value} · {Object.keys(map.value).join(", ") || "no translations yet"}
    </p>
  </div>
);
```

`[D]` Les canaux Rust sont les trois mêmes écritures (`oninput`, `on_translations_change`, `on_language_change`), plus les pass-through du sélecteur `picker_open` / `picker_query` / `picker_anchor` et leurs fonctions d'écriture — le miroir ne peut pas posséder l'état du popup, donc c'est l'hôte. Le × du miroir efface **immédiatement** : le × de Vue ouvre une confirmation `HkMessageBox` partagée dont le bouton Confirmer fait l'effacement, et cette garde est désactivée ici (`confirm_remove: false`) parce qu'aucun service de dialogue n'existe sur cet hôte. Un hôte qui veut la garde interpose la sienne sur le bord d'effacement.

Défaut de source à connaître : le miroir remet `props.placeholder` à l'input de base comme `Some(...)` sans condition, mais le substitut de Vue vaut une chaîne vide par défaut et le champ de base traite une vraie chaîne comme une invite réelle. Un substitut Rust non posé l'emporte donc sur la copie propre au champ de base au lieu d'y retomber — la même forme apparaît dans les replis de substituts localisés ailleurs dans la famille.

## Accessibilité

- Le champ est la coquille propre à l'input de base : la légende est un vrai `<label>` quand `label` est passé, et le champ garde le comportement clavier de l'input de base. Le glyphe `Languages` de tête est en `aria-hidden` et ne porte aucune alternative textuelle — c'est la puce qui nomme la langue.
- La puce est un bouton nommé par les clés i18n `hikari::localizedInput.chooseLanguage` (« Choose editing language ») des deux côtés (`components.hk.localizedInput.*` dans le paquet de la crate) ; le champ de recherche du sélecteur est nommé « Add language » et son état vide lit « No matching language ».
- Le texte principal d'une étiquette est la traduction courante de cette langue, et son nom accessible porte l'autonyme et le code de locale — pour qu'une langue non remplie s'annonce comme « Not set » au lieu de disparaître.
- `[D]` Le × de Vue ouvre une confirmation `HkMessageBox` — la pression elle-même ne fait que demander, et c'est le Confirmer du dialogue qui efface. Le miroir Rust efface sur cette pression, sans aucun dialogue entre les deux. Ne documentez pas la garde de confirmation pour les hôtes Rust, et fournissez la vôtre si la perte est inacceptable.
- `[D]` Le focus est le travail de l'hôte en Rust : Vue supprime le mousedown de la puce et refocalise le champ après un choix, et suit les changements de `sourceLang` par observateur ; le miroir ne fait ni l'un ni l'autre (aucune poignée d'élément à focaliser, aucun état local à observer), donc un hôte pilote le bord `sourceLang` par `localized_input_switch`.
- Le popup du sélecteur ne monte aucune région de défilement propre et participe au contexte d'empilement partagé en Vue ; en Rust il hérite des écarts documentés du miroir de sélecteur (aucune transition de liste, aucune bande de gestionnaire de popups).

## Composants associés

- [HkInput](./input.md) — le champ textuel à une seule locale que celui-ci enveloppe.
- [HkFilePickerField](./file-picker-field.md) — un autre champ qui associe un input à une affordance de puce et sélecteur en queue.
- [HkSliderField](./slider-field.md) — le patron de rangée encadrée, pour une valeur plutôt que du texte.
- [HkTagInput](./tag-input.md) — quand les entrées sont plusieurs chaînes libres plutôt qu'une par langue.

<!-- api:start -->
## API

### Vue

**Propriétés**

| Nom | Type | Défaut | Obligatoire |
| --- | --- | --- | --- |
| `modelValue` | `String` | `""` | — |
| `sourceLang` | `String` | `"en"` | — |
| `translations` | `Object as PropType<Record<string, string>>` | `() => ({})` | — |
| `localeOptions` | `Array as PropType<HkLocaleOption[]>` | `() => []` | — |
| `multiline` | `Boolean` | `false` | — |
| `autoGrow` | `Boolean` | `false` | — |
| `rows` | `Number` | `3` | — |
| `label` | `String` | `undefined` | — |
| `placeholder` | `String` | `""` | — |
| `disabled` | `Boolean` | `false` | — |
| `size` | <code>String as PropType&lt;"sm" &#124; "md" &#124; "lg"&gt;</code> | `"md"` | — |

**Événements**

| Événement | Argument |
| --- | --- |
| `update:modelValue` | `string` |
| `update:translations` | `Record<string, string>` |
| `languagechange` | `string` |

### Rust

**Propriétés** — `LocalizedInput`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `model_value` | `String` | `""` | The text of the language being edited (Vue: `modelValue`, ""). |
| `source_lang` | `String` | `"en".to_string()` | The app's source language — the field's first edit target and the erase fallback (Vue: `sourceLang`, default "en"). |
| `translations` | `Vec<(String, String)>` | `[]` | Per-language values, INSERTION-ORDERED (see the header prop mapping). |
| `locale_options` | `Vec<LanguageOption>` | `[]` | The app's locale catalog — the same list its language switcher uses (Vue: `localeOptions`). |
| `multiline` | `bool` | `false` | Render the editor as an auto-growing textarea (long-form translations) instead of a single-line input. |
| `auto_grow` | `bool` | `false` | Grow the multiline field with its content (multiline only). |
| `rows` | `u32` | `3` | Visible row count of the multiline field (Vue default 3). |
| `label` | `Option<String>` | `None` | — |
| `placeholder` | `String` | `""` | — |
| `disabled` | `bool` | `false` | — |
| `size` | `InputSize` | `InputSize::Medium` | Field size step (`basic::InputSize`, Vue <code>"sm" &#124; "md" &#124; "lg"</code>). |
| `edit_lang` | `String` | `"en".to_string()` | The language being edited (Vue's local `editLang` ref, seeded from `sourceLang`; the host owns moves — every switch rides `on_language_change`). |
| `picker_open` | `bool` | `false` | The picker popup's visibility (pass-through). |
| `picker_query` | `String` | `""` | The picker popup's live filter text (pass-through). |
| `picker_anchor` | `Option<PopoverAnchorRect>` | `None` | The chip rect to anchor the popup against (pass-through; `feedback::popover::anchor_rect_from_element_id` measures one by id). |
| `oninput` | `Option<EventHandler<String>>` | `None` | Fires with the edited language's new text (Vue: `update:modelValue`). |
| `on_translations_change` | `Option<EventHandler<Vec<(String, String)>>>` | `None` | Fires with the next translation map (Vue: `update:translations`). |
| `on_language_change` | `Option<EventHandler<String>>` | `None` | Fires after the edited language changed (switch or add — Vue: `languagechange`). |
| `on_picker_open_change` | `Option<EventHandler<bool>>` | `None` | The picker's open writer (pass-through). |
| `on_picker_query_change` | `Option<EventHandler<String>>` | `None` | The picker's filter writer (pass-through). |

<!-- api:end -->
