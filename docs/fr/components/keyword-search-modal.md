---
title: KeywordSearchModal Dialogue de recherche par mot-clé
icon: file-search
component:
  layer: layer2
  group: dialogs
  order: 90
  vue: HkKeywordSearchModal
  rust: KeywordSearchModal
---

# KeywordSearchModal Dialogue de recherche par mot-clé

`HkKeywordSearchModal` est le chercheur modal : une fenêtre de 40 rem tenant un champ de recherche et une liste de résultats, où un choix remet l'enregistrement et ferme la fenêtre. Il porte son propre moteur flou — les mêmes mathématiques de score des deux côtés — plus une branche facultative qui rend les résultats qu'a renvoyés un moteur de recherche sémantique.

- Recourez-y quand une palette de commandes ou un chercheur « aller à… » a besoin de place : la liste de résultats est le sujet, et la page s'efface pendant que la fenêtre est ouverte.
- Recourez à [SearchInput](./search-input.md) quand la recherche est en ligne et que la page ne change pas ; recourez à [SearchTrigger](./search-trigger.md) quand un bouton d'en-tête doit ouvrir le chercheur.
- La forme Rust est un miroir contrôlé de la même surface : la requête, le bord d'anti-rebond et le moteur sémantique vivent tous chez l'hôte, parce qu'un composant de cette version ne tient aucun état par instance.

## Importation

```tsx
import { HkKeywordSearchModal } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // KeywordSearchModal, KeywordSearchRecord, KeywordSearchField,
                                   // KeywordSearchPick, SemanticSearchItem, keyword_search_fuzzy
use hikari_components::prelude::*; // KeywordSearchModalProps, rsx!, VNode, EventHandler
```

La forme Rust est une fonction ordinaire, `KeywordSearchModal(KeywordSearchModalProps { … })`. Dans `rsx!`, tout peut être omis ; `open: false` (le défaut) ne rend rien.

## Le moteur flou : sous-chaîne d'abord, sous-séquence ensuite

Une requête vide correspond à chaque enregistrement au score 0, dans l'ordre de l'hôte — la liste n'est jamais blanche à l'ouverture sauf s'il n'y a aucun enregistrement du tout. Une requête à plusieurs termes se découpe sur les espaces, se met en minuscules, et **chaque terme doit correspondre** (ET) ; le score d'un enregistrement est la somme du meilleur score pondéré de chaque terme par champ.

Un terme contre un champ se score en deux branches. Une correspondance de sous-chaîne l'emporte d'emblée : `1000 + query.length * 10`, plus `50` quand la correspondance commence à l'index 0 ou suit un caractère de frontière (`whitespace _ - / . :`). Sinon, un parcours de sous-séquence score les suites — `10 + run * 4` par caractère apparié, `+15` quand la correspondance suit un caractère de frontière, cette fois la classe plus large `whitespace _ - / . : , ( )`. Les champs prennent leur meilleure correspondance multipliée par `weight` (1 par défaut), les égalités allant au premier champ. Les correspondances se trient par score décroissant, et le tri des deux moteurs est stable, donc à score égal l'ordre des enregistrements est conservé.

C'est pourquoi `my-set` devance `offset` pour `set` (1080 contre 1030) : la prime de frontière vaut plus que le terme de longueur. C'est aussi pourquoi la liste sonne juste sans aucun réglage — un préfixe ou un début de mot bat toujours une correspondance en milieu de mot.

```hikari tsx
import { HkKeywordSearchModal } from "@celestia-island/hikari";
import { ref } from "vue";

const open = ref(true);
const spaces = [
  { key: "workspace", title: "Temporary workspace", path: "~/spaces/tmp" },
  { key: "settings", title: "Workspace settings", path: "~/settings" },
  { key: "network", title: "Network panel", path: "~/net" },
];

export default () => (
  <HkKeywordSearchModal
    modelValue={open.value}
    title="Find a space"
    placeholder="Type a name…"
    records={spaces}
    keyOf={(record: unknown) => (record as { key: string }).key}
    fieldsOf={(record: unknown) => {
      const space = record as { title: string; path: string };
      return [
        { text: space.title, weight: 2 },
        { text: space.path },
      ];
    }}
    v-slots={{
      result: ({ record }: { record: unknown }) => <span>{(record as { title: string }).title}</span>,
    }}
    onUpdate:modelValue={(value: boolean) => { open.value = value; }}
    onSelect={() => {}}
  />
);
```

```hikari rust
rsx! {
    KeywordSearchModal {
        open: true,
        title: Some("Find a space".to_string()),
        placeholder: Some("Type a name…".to_string()),
        query: "work".to_string(),
        debounced_query: "work".to_string(),
        records: vec![
            KeywordSearchRecord {
                key: "workspace".to_string(),
                fields: vec![
                    KeywordSearchField { text: "Temporary workspace".to_string(), weight: Some(2.0) },
                    KeywordSearchField { text: "~/spaces/tmp".to_string(), weight: None },
                ],
            },
            KeywordSearchRecord {
                key: "network".to_string(),
                fields: vec![
                    KeywordSearchField { text: "Network panel".to_string(), weight: Some(2.0) },
                    KeywordSearchField { text: "~/net".to_string(), weight: None },
                ],
            },
        ],
        result_row: Some(std::rc::Rc::new(|record: &KeywordSearchRecord| rsx! {
            span { {record.key.clone()} }
        })),
    }
}
```

La carte TSX démarre sur une requête vide, qui liste chaque enregistrement dans l'ordre de l'hôte ; tapez pour filtrer, et pressez le ✕ d'effacement du champ pour revenir à la liste complète. La carte Rust ne peut pas exécuter de moteur, donc elle déclare les deux moitiés de l'état : `query` est le texte propre au champ et `debounced_query` est le texte que la liste cherche réellement — ici `work`, qui correspond à `Temporary workspace` en sous-chaîne à un début de mot et correspond aussi à `Network panel`, parce que `work` est aussi une sous-chaîne de `network`. Les deux lignes survivent, ce qui est le moteur fonctionnant comme prévu et non un bug.

## La ligne `#result` et ce qu'un choix remet

La branche floue rend un vrai `<button class="hk-kw-search-result">` par correspondance. Son contenu est le slot à portée `#result`, appelé avec l'enregistrement — le composant ne devine jamais une disposition d'élément. Un hôte qui ne passe aucun slot obtient un bouton vide (avec la marge de la feuille), ce qui est une liste qui marche mais muette ; passez toujours une ligne.

Le `records` de Vue est un tableau non typé plus des fonctions `fieldsOf` / `keyOf`. La forme Rust fusionne les trois en `KeywordSearchRecord { key, fields }` : l'hôte précalcule la clé et les champs pondérés une fois, et le parcours de rendu les lit directement. Un choix remet l'enregistrement entier des deux côtés (Vue : l'enregistrement lui-même ; Rust : `KeywordSearchPick::Record`), **puis demande la fermeture** — le composant émet `select` et `update:modelValue(false)` dans cet ordre, pour qu'un hôte qui rouvre le chercheur depuis son gestionnaire de sélection ne course pas la fermeture.

`[D]` La liste de résultats ne possède aucune région de défilement propre : la fenêtre modale est la seule barre de défilement (une barre de défilement par fenêtre). Vue remet en plus ce défileur en haut chaque fois que de nouveaux résultats arrivent ; le miroir Rust n'a aucune poignée d'élément, donc c'est l'hôte qui fait défiler sa propre fenêtre.

```hikari tsx
import { HkKeywordSearchModal } from "@celestia-island/hikari";
import { ref } from "vue";

const open = ref(true);
const docs = [
  { key: "release", title: "Release checklist", tag: "guide" },
  { key: "rollback", title: "Rollback a deploy", tag: "guide" },
  { key: "flags", title: "Feature flags", tag: "reference" },
];

export default () => (
  <HkKeywordSearchModal
    modelValue={open.value}
    title="Search docs"
    emptyText="Nothing matches that yet"
    records={docs}
    keyOf={(record: unknown) => (record as { key: string }).key}
    fieldsOf={(record: unknown) => {
      const doc = record as { title: string; tag: string };
      return [{ text: doc.title }, { text: doc.tag }];
    }}
    v-slots={{
      result: ({ record }: { record: unknown }) => {
        const doc = record as { title: string; tag: string };
        return (
          <span>
            <strong>{doc.title}</strong> <em>{doc.tag}</em>
          </span>
        );
      },
    }}
    onUpdate:modelValue={(value: boolean) => { open.value = value; }}
    onSelect={() => {}}
  />
);
```

```hikari rust
rsx! {
    KeywordSearchModal {
        open: true,
        title: Some("Search docs".to_string()),
        empty_text: Some("Nothing matches that yet".to_string()),
        debounced_query: "zzz".to_string(),
        records: vec![
            KeywordSearchRecord {
                key: "release".to_string(),
                fields: vec![
                    KeywordSearchField { text: "Release checklist".to_string(), weight: None },
                    KeywordSearchField { text: "guide".to_string(), weight: None },
                ],
            },
        ],
        result_row: Some(std::rc::Rc::new(|record: &KeywordSearchRecord| rsx! {
            strong { {record.key.clone()} }
        })),
    }
}
```

La carte TSX rend la ligne en deux parties (un titre fort et une étiquette `em`) depuis le slot `#result` et câble `emptyText` ; tapez quelque chose qui ne correspond à rien pour voir l'indication. La carte Rust peint exactement cet état : un `debounced_query` de `zzz` ne correspond à aucun enregistrement, donc un `div.hk-kw-search-empty` portant la chaîne `empty_text` se rend dans `hk-kw-search-results` là où les boutons auraient été. L'élément de bande lui-même est là dans les deux cas — Vue le garde aussi autour de l'indication.

## La branche sémantique, et à qui appartient le minutage

Quand `semanticSearch` est une fonction (Vue), le composant interroge aussi ce moteur à chaque changement de requête soumis à l'anti-rebond, avec une garde de jeton pour qu'une résolution périmée ne puisse pas écraser une plus récente. Ses lignes se rendent par le slot `#semanticResult`, ou par un arbre par défaut de titre, pastille de score, extrait et source. Un choix sémantique émet la charge `raw` de l'élément plutôt que l'élément, pour que l'hôte récupère ce qu'il y a enfilé.

La bande a un seul slot d'indication avec quatre états : recherche (chargement, rien de résolu encore), aucune correspondance (une requête non vide), le texte de substitution (une requête vide), et aucune indication du tout quand des lignes existent.

`[D]` **Rust ne possède rien de ce minutage.** Un rendu ici ne peut pas démarrer de tâche asynchrone, donc le moteur est celui de l'hôte : `semantic` annonce la branche, `semantic_results` et `semantic_loading` portent sa sortie, et `on_select` remet tout le `SemanticSearchItem` (Vue remet `raw`, que l'élément Rust porte dans son propre champ `raw`, donc rien n'est perdu). L'anti-rebond de 120 ms est de même celui de l'hôte : Vue le programme par son bus cron, le champ Rust rapporte chaque frappe sur `on_query_change` et c'est l'hôte qui écrit `debounced_query` quand son propre minuteur se déclenche. La remise à zéro de la requête et de l'état sémantique au bord d'ouverture est aussi celle de l'hôte — videz-les vous-même quand vous ouvrez la fenêtre.

```hikari rust
rsx! {
    KeywordSearchModal {
        open: true,
        title: Some("Ask your drive".to_string()),
        semantic: true,
        semantic_loading: true,
        searching_text: Some("Asking the index…".to_string()),
        debounced_query: "quarterly revenue".to_string(),
    }
}
```

L'état de chargement d'abord : rien de résolu encore et le moteur travaille, donc la bande montre l'indication de recherche (`searching_text`, ou le « Searching… » localisé) et aucune ligne. Basculez `semantic_loading` à `false` avec un `semantic_results` vide et la même requête non vide rend l'indication « No matches » à la place ; remplissez `semantic_results` et chaque élément devient un bouton `hk-kw-search-result hk-kw-search-result-semantic` dont l'arbre par défaut est `hk-kw-search-semantic-head` (titre plus pastille de score, par exemple `87`%), l'extrait et la source. Passez `semantic_result_row` pour remplacer cet arbre, et `None` pour les lignes floues pour obtenir le bouton sans slot de Vue.

## Interaction

L'exemple interactif garde le drapeau d'ouverture et la requête dans l'hôte, ce qui est la forme qu'utilise Vue lui-même et la forme qu'un hôte Rust doit utiliser pour tout. Le côté Rust de cette carte est la forme déclarative ci-dessus : une capture n'exécute aucun gestionnaire.

```hikari tsx
import { HkKeywordSearchModal } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const open = ref(false);
const picked = ref("Nothing picked yet.");
const row: CSSProperties = { display: "flex", gap: "12px", alignItems: "center", flexWrap: "wrap" };
const commands = [
  { key: "deploy", title: "Deploy the current branch" },
  { key: "rollback", title: "Roll back the last deploy" },
  { key: "rotate", title: "Rotate the signing key" },
];

export default () => (
  <div style={row}>
    <button type="button" onClick={() => { open.value = true; }}>Open finder</button>
    <span>{picked.value}</span>
    <HkKeywordSearchModal
      modelValue={open.value}
      title="Commands"
      records={commands}
      keyOf={(record: unknown) => (record as { key: string }).key}
      fieldsOf={(record: unknown) => [{ text: (record as { title: string }).title }]}
      v-slots={{
        result: ({ record }: { record: unknown }) => <span>{(record as { title: string }).title}</span>,
      }}
      onUpdate:modelValue={(value: boolean) => { open.value = value; }}
      onSelect={(record: unknown) => { picked.value = `Picked ${(record as { key: string }).key}.`; }}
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
| `modelValue` | `Boolean` | — | ✓ |
| `title` | `String` | `undefined` | — |
| `placeholder` | `String` | `undefined` | — |
| `records` | `Array as PropType<unknown[]>` | `() => []` | — |
| `fieldsOf` | `Function as PropType<(rec: unknown) => { text: string; weight?: number }[]>` | `() => []` | — |
| `keyOf` | `Function as PropType<(rec: unknown) => string>` | `() => "0"` | — |
| `emptyText` | `String` | `undefined` | — |
| `semanticSearch` | <code>asPropType&lt; ((query: string) =&gt; Promise&lt;SemanticSearchItem[]&gt;) &#124; undefined &gt;([Function, null])</code> | `undefined` | — |
| `searchingText` | `String` | `undefined` | — |

**Événements**

| Événement | Argument |
| --- | --- |
| `update:modelValue` | `boolean` |
| `select` | `unknown` |

### Rust

**Propriétés** — `KeywordSearchModal`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `open` | `bool` | `false` | Controlled open state (Vue: `modelValue`, required). |
| `title` | `Option<String>` | `None` | Modal heading (Vue: `title ?? t("hikari::keywordSearch.title")` — `??` is nullish, `Some("")` stays an empty heading). |
| `placeholder` | `Option<String>` | `None` | Search-field placeholder (Vue: `placeholder ?? t(…placeholder)`). |
| `records` | `Vec<KeywordSearchRecord>` | `Vec::new()` | The searchable records (Vue: `records` + `keyOf` + `fieldsOf`). |
| `empty_text` | `Option<String>` | `None` | Empty-state text (Vue: `emptyText ?? t(…noMatches)`). |
| `searching_text` | `Option<String>` | `None` | Semantic loading text (Vue: `searchingText ?? t(…searching)`). |
| `semantic` | `bool` | `false` | The semantic arm is live (Vue derives it from `typeof semanticSearch === "function"`; the host owns the engine). |
| `semantic_results` | `Vec<SemanticSearchItem>` | `Vec::new()` | The resolved semantic hits (the host's async engine writes them). |
| `semantic_loading` | `bool` | `false` | The semantic engine's loading flag. |
| `query` | `String` | `String::new()` | The LIVE field text (Vue's local `query` ref, CONTROLLED per L48). |
| `debounced_query` | `String` | `String::new()` | The debounced text the list searches on (Vue's local `debouncedQuery` ref — the host's timer writes it). |
| `result_row` | `Option<Rc<dyn Fn(&KeywordSearchRecord) -> Element>>` | `None` | Per-row content for a fuzzy hit (Vue: the scoped `#result` slot). |
| `semantic_result_row` | `Option<Rc<dyn Fn(&SemanticSearchItem) -> Element>>` | `None` | Per-row content for a semantic hit (Vue: the scoped `#semanticResult` slot). |
| `on_open_change` | `Option<EventHandler<bool>>` | `None` | Fires with the desired open state (Vue: `update:modelValue`). |
| `on_query_change` | `Option<EventHandler<String>>` | `None` | Fires with the field's new text (Vue: the `query` ref writer). |
| `on_debounced_query_change` | `Option<EventHandler<String>>` | `None` | Fires when the debounce window should commit (the host's timer edge). |
| `on_select` | `Option<EventHandler<KeywordSearchPick>>` | `None` | Fires with the picked record/item, then the modal asks to close (Vue: `select` + `update:modelValue(false)`). |

<!-- api:end -->

## Accessibilité

- La fenêtre est un dialogue [Modal](./modal.md) : `role="dialog"`, `aria-modal="true"`, nommé par le titre (le « Search » localisé par défaut). Le champ et la liste vivent dans son corps.
- Le champ de recherche est un `input type="text"` ordinaire avec un substitut — un substitut n'est pas un libellé, donc nommez le chercheur par son `title` (« Find a space ») et gardez le substitut comme une indication sur le format de saisie.
- Les résultats sont des éléments `button`, pas des éléments de liste : la tabulation les parcourt et Entrée en choisit un. Il n'y a aucune navigation aux flèches à focus mobile, donc une longue liste coûte une tabulation par ligne — un hôte qui a besoin des flèches enveloppe la liste lui-même ou utilise une autre surface.
- Le ✕ d'effacement est un [IconButton](./icon-button.md) avec l'`aria-label` « Clear » (localisé) ; il n'est rendu que tant qu'une requête existe, donc il n'apparaît jamais comme un contrôle mort.
- Les indications vide, de recherche et de substitution sont du texte ordinaire dans `.hk-kw-search-empty` ; posez `emptyText` et `searchingText` avec une formulation qui dit à l'utilisateur quoi faire ensuite, pas seulement que rien n'a été trouvé.
- La pastille de score est du texte décoratif dans la ligne ; le texte propre à la ligne est le contenu accessible. Ne comptez pas sur le pourcentage pour communiquer le classement.
- Côté Rust, le ✕, les lignes et le cadre portent les mêmes noms et rôles ; le piège de focus et la restauration du focus ne sont que les attributs déclaratifs du miroir de dialogue modal, donc c'est l'hôte qui place le focus à l'ouverture de la fenêtre.

## Composants associés

- [Modal](./modal.md) — le cadre, le défileur et le contrat de fermeture.
- [SearchInput](./search-input.md) — le champ en ligne, quand les résultats devraient rester sur la page.
- [SearchTrigger](./search-trigger.md) — le bouton d'en-tête qui ouvre une surface de chercheur.
- [AutoComplete](./auto-complete.md) — une liste de suggestions ancrée, pour une valeur choisie dans un champ de formulaire.
