---
title: Fenêtre de journal
icon: logs
component:
  layer: layer3
  group: window-desktop
  order: 460
  vue: HkLogWindow
  rust: LogWindow
---

# LogWindow Fenêtre de journal

`HkLogWindow` est une visionneuse de journaux de service à onglets : une bande d'onglets au-dessus de tampons de lignes indépendants, une bascule de pause, une bascule de défilement automatique, un contrôle de copie et un contrôle d'effacement, dans un corps défilant de hauteur fixe. Les **lignes sont des props** — l'appelant continue de les ajouter — et le composant ne possède jamais le tampon : effacer émet `clearTab(key)` pour que l'hôte réinitialise cet onglet, et copier lit les lignes jointes de l'onglet courant.

Côté Vue, la visionneuse *est* un dialogue modal : elle rend `HModal` autour du corps et prend `modelValue` / `title` / `width` de l'hôte. La forme Rust ne rend que le corps et laisse l'habillage de fenêtre à l'appelant — le corps est identique, le cadre non.

- Une queue vivante unique sans onglets, sans contrôles et sans dialogue modal est l'`InfiniteTail` Rust / [Terminal](./terminal.md) ; une visionneuse de journaux veut des onglets et des contrôles.
- Un terminal qui *est* la surface (xterm, saisie au clavier, protocoles d'images) est [HkTerminal](./terminal.md) — ce composant est une visionneuse en lecture seule de lignes déjà collectées.
- Une entrée colorée qui se classe elle-même n'est pas le travail de ce composant : il ne classe que ce qu'il peint (voir ci-dessous).

## Importation

```tsx
import { HkLogWindow, type HLogTab } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // LogWindow, LogTab, LogLevel
use hikari_components::prelude::*; // LogWindowProps, rsx!, VNode
```

`HkLogWindow` est un export nommé du barillet (ainsi que l'alias hérité `HLogWindow`, et le type `HLogTab`). La forme Rust est une fonction ordinaire, `LogWindow(LogWindowProps { … })` ; `LogTab` et `LogLevel` sont des noms de racine de crate **hors** du prelude, tandis que `LogWindowProps` y est.

## Onglets, l'onglet actif et la classe de niveau

`tabs` est une liste ordonnée de `{ key, title, lines }` — un prop tableau en Vue, un `Vec<LogTab>` en Rust. L'onglet actif est une **locale capturée** en Vue (une `ref<string>`) avec un observateur qui la ramène au premier onglet dès que la liste ne la contient plus, et à rien quand la liste se vide. Cet observateur s'exécute immédiatement, donc le premier onglet est actif dès le premier rendu. Changer d'onglet saute à la queue du nouveau tampon, parce que c'est à ça que sert une visionneuse de journaux.

La gravité d'une ligne est dérivée, pas fournie : `levelOf` met la ligne en capitales et choisit la première correspondance — `ERROR` → `error`, `WARN` → `warn`, `DEBUG` ou `TRACE` → `debug`, tout le reste → `info` — et l'entrée reçoit `s-log-entry s-log-entry-{level}`. Le miroir porte le même classificateur comme `log_level_of`, dans le même ordre.

**[D] le miroir ajoute un filtre.** `levels: Option<Vec<LogLevel>>` ne garde que les niveaux listés ; `None` ou une liste vide garde tout (un sélecteur vidé ne blanchit jamais la fenêtre). Vue n'a pas un tel prop — il classe une ligne sans jamais en cacher une. Côté Rust, une vue filtrée peint donc moins de lignes `s-log-entry` que le tampon de l'onglet n'en détient, et la charge utile de copie vient encore du tampon **non filtré** (`log_copy_text(active_lines)`), ce qui est le comportement honnête pour « copier cet onglet » mais vaut la peine d'être connu avant de bâtir une interface de filtre de journaux par-dessus.

```hikari tsx
import { HkLogWindow, type HLogTab } from "@celestia-island/hikari";
import { ref } from "vue";

const open = ref(true);
const paused = ref(false);
const tabs = ref<HLogTab[]>([
  { key: "api", title: "api", lines: ["INFO ready", "WARN slow"] },
]);

export default () => (
  <HkLogWindow
    v-model={open.value}
    v-model:paused={paused.value}
    tabs={tabs.value}
    height="180px"
    onClearTab={(key: string) => {
      tabs.value = tabs.value.map((tab) => (tab.key === key ? { ...tab, lines: [] } : tab));
    }}
  />
);
```

```hikari rust
let tabs = vec![
    LogTab { key: "api".to_string(), title: "api".to_string(), lines: vec!["INFO ready".to_string(), "WARN slow".to_string()] },
];
rsx! {
    LogWindow { model_value: true, tabs, height: "180px".to_string() }
}
```

La seule chose que cette carte ne peut pas montrer honnêtement est le dialogue modal Vue : dans l'aperçu, la forme TSX est rendue dans `HModal`, donc la carte s'ouvre comme une vraie *fenêtre* de journal avec une barre de titre et une largeur, tandis que la carte Rust est le simple `div.s-log-viewer` à 180 px. Même corps, cadre différent — c'est le premier écart de cette page.

## Défilement automatique, suivi et bascule de pause

`autoscroll` est une `ref(true)` locale en Vue et un `bool` contrôlé (`true` par défaut) dans le miroir. Les deux ne sont pas le même fil : le prop `autoFollow` de Vue est `autoscroll && !paused`, et c'est son `HScrollContainer` qui implémente l'épinglage — tant que l'utilisateur reste près du bas, la fenêtre suit la ligne la plus récente, et la pause lève l'épingle. Le miroir n'a pas de moteur de défilement, donc il calcule la même règle d'armement (`log_follow_active`) et l'expose comme `data-follow="true" | "false"` sur la région de défilement ; quand `max_lines` borne la liste, il ne peint aussi que la fenêtre de queue, pour qu'une visionneuse qui suit montre encore les lignes les plus récentes sans aucun effet de défilement.

`paused` est **optionnellement contrôlé** côté Vue : le prop amorce une ref locale, un observateur se resynchronise dessus, et la bascule émet `update:paused` avec la valeur suivante et écrit elle-même la ref. Dans le miroir, `paused: bool` est l'état — la bascule rapporte la valeur suivante par `on_pause_toggle` et c'est l'appelant qui possède la bascule. En pause, le contrôle de pause porte `data-active="true"` et son titre passe de « Pause » à « Resume » ; le défilement automatique garde son propre `data-active`.

```hikari tsx
import { HkLogWindow, type HLogTab } from "@celestia-island/hikari";
import { ref } from "vue";

const open = ref(true);
const paused = ref(true);
const tabs: HLogTab[] = [
  {
    key: "engine",
    title: "engine",
    lines: [
      "INFO boot: 12 modules",
      "DEBUG loading uuid=8c1a",
      "WARN retry 2/3 in 400ms",
      "ERROR upstream 503",
    ],
  },
];

export default () => (
  <HkLogWindow
    v-model={open.value}
    v-model:paused={paused.value}
    tabs={tabs}
    height="150px"
    title="Service logs"
    width="34rem"
  />
);
```

```hikari rust
let tabs = vec![LogTab {
    key: "engine".to_string(),
    title: "engine".to_string(),
    lines: vec![
        "INFO boot: 12 modules".to_string(),
        "DEBUG loading uuid=8c1a".to_string(),
        "WARN retry 2/3 in 400ms".to_string(),
        "ERROR upstream 503".to_string(),
    ],
}];
rsx! {
    LogWindow {
        model_value: true,
        tabs,
        paused: true,
        autoscroll: true,
        height: "150px".to_string(),
    }
}
```

Ce couple est délibérément **en pause des deux côtés**, pour que la capture soit stable plutôt qu'une queue qui bouge : la carte Rust montre le contrôle de pause avec `data-active="true"`, le contrôle de défilement automatique actif, et la région portant `data-follow="false"` (`follow` vaut `autoscroll && !paused`). Les quatre genres d'entrée sont visibles des deux côtés : `s-log-entry-info`, `-debug`, `-warn` et `-error` depuis les quatre lignes, classées par la même règle de première correspondance.

## Copie, effacement et un retour honnête

La copie comme l'effacement sont **désactivés quand l'onglet actif n'a aucune ligne** (`disabled=""` sur le bouton, dans les deux formes). Copier joint les lignes avec `"\n"` et les remet au presse-papiers ; effacer émet la clé de l'onglet actif et ne fait rien d'autre. Un changement du nombre de lignes réévalue les deux boutons, si bien qu'un hôte qui vide son tampon les voit se désactiver sans câblage supplémentaire.

Le retour de copie est là où les deux formes diffèrent vraiment, et c'est un fait d'exécution, pas un choix de style : Vue copie par `useClipboardWithToast(useToast())`, donc l'infobulle du contrôle de copie ne bascule **jamais** sur « Copied » — la notification est le seul signal (un contrôle de copie à deux signaux a été retiré à dessein). Le miroir n'a pas d'API de presse-papiers, donc `on_copy` remet le texte joint à l'hôte et la face reste constante. Un hôte Rust qui veut un retour rend le `ToastComponent` de la famille et montre le résultat lui-même.

```hikari tsx
import { HkLogWindow, type HLogTab } from "@celestia-island/hikari";
import { ref } from "vue";

const open = ref(true);
const tabs = ref<HLogTab[]>([
  { key: "worker", title: "worker", lines: [] },
  { key: "cron", title: "cron", lines: ["INFO tick 12:04", "INFO tick 12:05"] },
]);

export default () => (
  <HkLogWindow v-model={open.value} tabs={tabs.value} height="140px" width="32rem" />
);
```

```hikari rust
let tabs = vec![
    LogTab { key: "worker".to_string(), title: "worker".to_string(), lines: Vec::new() },
    LogTab { key: "cron".to_string(), title: "cron".to_string(), lines: vec!["INFO tick 12:04".to_string(), "INFO tick 12:05".to_string()] },
];
rsx! {
    LogWindow { model_value: true, tabs, height: "140px".to_string(), max_lines: 200 }
}
```

Le premier onglet est vide à dessein. Dans la carte Rust, l'onglet actif est le premier, donc copier et effacer sortent `disabled=""` et la région de défilement rend `div.s-log-empty` avec « No log lines yet » ; dans la carte TSX, le même état est atteignable en pressant l'onglet « worker ». Sélectionner le second onglet réactive les deux contrôles et peint deux lignes `s-log-entry-info`.

Deux autres écarts valent d'être énoncés :

- **`model_value` filtre tout le composant.** Le miroir renvoie un nœud vide quand `model_value` est faux, ce qui correspond à « la fenêtre n'est pas à l'écran ». En Vue, la barrière est la `modelValue` de `HModal`, donc le *corps* existe encore dans l'arbre pendant que le dialogue modal est fermé ; le retour anticipé du miroir est la lecture la plus stricte.
- **Icônes.** Vue utilise Pause / Play / ScrollText / Copy / Eraser de Lucide ; le miroir les correspond à `MdiIcon::{Pause, Play, List, ContentCopy, Close}` parce que l'ensemble minimal ne livre pas de glyphe scroll-text ni gomme. Le bouton de défilement automatique porte donc un glyphe de liste et le bouton d'effacement une croix — mêmes positions, mêmes titres, images différentes.

<!-- api:start -->
## API

### Vue

**Propriétés**

| Nom | Type | Défaut | Obligatoire |
| --- | --- | --- | --- |
| `modelValue` | `Boolean` | `false` | — |
| `tabs` | `Array as PropType<HLogTab[]>` | — | ✓ |
| `paused` | `Boolean` | `false` | — |
| `height` | `String` | `"55vh"` | — |
| `title` | `String` | `undefined` | — |
| `width` | `String as PropType<ModalWidth>` | `"60rem"` | — |

**Événements**

| Événement | Argument |
| --- | --- |
| `update:modelValue` | `boolean` |
| `update:paused` | `boolean` |
| `clearTab` | `string` |

### Rust

**Propriétés** — `LogWindow`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `model_value` | `bool` | `false` | Window open state (Vue `modelValue`); closed renders nothing. |
| `tabs` | `Vec<LogTab>` | `[]` | The tabs, each an ordered list of log lines (Vue: required). |
| `active_tab` | `Option<String>` | `None` | Controlled active tab key; unknown keys fall back to the first tab. |
| `paused` | `bool` | `false` | Controlled pause state (suppresses follow while armed). |
| `autoscroll` | `bool` | `true` | Autoscroll toggle (Vue's internal `autoscroll` ref, default true). |
| `levels` | `Option<Vec<LogLevel>>` | `None` | Level allow-list; `None` (or an empty list) keeps every line. |
| `max_lines` | `usize` | `0` | Tail-window bound while following; `0` paints every line. |
| `height` | `String` | `String::from(LOG_WINDOW_DEFAULT_HEIGHT)` | Body height as a CSS length (Vue default `55vh`). |
| `on_tab_select` | `Option<EventHandler<String>>` | `None` | A tab was clicked (next active key). |
| `on_pause_toggle` | `Option<EventHandler<bool>>` | `None` | The pause control was toggled (next `paused` value). |
| `on_autoscroll_toggle` | `Option<EventHandler<bool>>` | `None` | The autoscroll control was toggled (next `autoscroll` value). |
| `on_clear` | `Option<EventHandler<String>>` | `None` | The clear control was pressed (the active tab key). |
| `on_copy` | `Option<EventHandler<String>>` | `None` | The copy control was pressed (the joined lines). |
| `class` | `String` | `""` | — |

<!-- api:end -->

## Accessibilité

- La région de défilement est une `region` nommée côté Vue : `HScrollContainer` reçoit `scrollRole="region"` et un `scrollLabel` qui vaut par défaut le titre de la fenêtre (« Logs »), si bien que le corps du journal est atteignable par navigation de repères et annoncé par nom. Le `div.s-log-viewer-scroll` du miroir porte l'état de suivi comme `data-follow` mais **ni rôle ni nom** — un utilisateur au clavier ou de lecteur d'écran y rencontre une boîte de débordement sans nom. Les hôtes qui ont besoin de parité enveloppent la sortie du miroir dans une région libellée.
- Les quatre déclencheurs d'onglet sont de simples `<button>` avec le titre visible comme seul texte — il n'y a ni `role="tablist"`, ni `role="tab"`, ni `aria-selected`, ni `aria-controls`. L'onglet actif n'est marqué que par `data-active="true"`, que les technologies d'assistance ne voient pas. Un utilisateur de lecteur d'écran peut presser chaque onglet mais n'apprend pas lequel est courant ; mettez le nom de l'onglet actif dans le titre environnant, ou ajoutez `aria-pressed` dans un balisage piloté par le CSS de l'hôte, si cette distinction compte.
- Pause / défilement automatique, copie et effacement sont des boutons à icône seule : chacun porte un `title` (« Pause » / « Resume », « Autoscroll », « Copy », « Clear ») et le glyphe dedans est un détail de rendu. Un `title` est annoncé comme description, pas comme nom, et il n'est pas exposé au tactile — ces quatre-là sont les noms les plus faibles du composant. Leurs clés i18n sont `hikari::log.*` en Vue et `components.hk.log_window.*` dans le miroir, avec les mêmes replis anglais.
- L'état désactivé de copie / effacement est un vrai attribut `disabled`, si bien que les deux sont sautés par l'ordre de tabulation et annoncés comme indisponibles plutôt que de ne rien faire en silence.
- Changer d'onglet ne déplace le focus nulle part et n'annonce rien : les lignes du nouveau tampon apparaissent simplement. Si un hôte a besoin que le changement soit annoncé, la mise à jour de la région live lui appartient.
- L'état vide est du texte dans la région de défilement (« No log lines yet »), si bien qu'un onglet vide se lit comme vide plutôt que comme un widget cassé.

## Composants associés

- [Terminal](./terminal.md) — la surface xterm interactive, pour les flux qui ont besoin de saisie clavier et de gestion de séquences d'échappement plutôt que d'une liste de lignes collectées.
