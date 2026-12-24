---
title: Terminal
icon: terminal
component:
  layer: layer3
  group: docs-code
  order: 510
  vue: HkTerminal
  rust: Terminal
---

# Terminal Terminal

`HkTerminal` est la surface de rendu de terminal de la bibliothèque : il possède tout le cycle de vie d'xterm.js — création, ajustement, décodage du protocole d'images, thématisation depuis les canaux du thème hikari et libération — et vous remet les **données**. Vous alimentez les octets par le descripteur `write` exposé (le passthrough `Uint8Array` garde intacts l'UTF-8 coupé et les charges APC / SIXEL / kitty) et vous écoutez `data` / `resize` pour piloter votre transport. C'est un composant riche de la classe `HkMarkdownRenderer`, pas une enveloppe fine.

La forme Rust, `Terminal`, n'est pas un émulateur : wasm32-wasip2 n'a ni xterm.js, ni canevas, ni `ResizeObserver`, donc le miroir rend l'**écran** comme une surface orientée lignes qui peint les lignes validées et applique le même pipeline de tampon qu'un vrai écran. Traitez les deux comme une seule API à deux modèles de rendu — la page dit exactement où ils se séparent.

- Une visionneuse en lecture seule de lignes de journal collectées, avec onglets et contrôles pause/copie/effacer, est [LogWindow](./log-window.md).
- Un échantillon de code qui n'est pas une session interactive est [MarkdownRenderer](./markdown-renderer.md) ; un document markdown à blocs barrières est `MarkdownRenderer`.
- Ce composant possède la surface (bordure, rayon, canevas sombre). Ne l'enveloppez pas dans une seconde boîte encadrée — la double bordure a été un défaut signalé.

## Importation

```tsx
import { HkTerminal } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Terminal, TERMINAL_DEFAULT_* constants
use hikari_components::prelude::*; // TerminalProps, rsx!, VNode
```

`HkTerminal` est l'export par défaut du barillet pour le module (alias `HTerminal`). `Terminal` est une fonction ordinaire à la racine de la crate, `Terminal(TerminalProps { … })`, et `TerminalProps` est dans le prelude. Le côté Vue dépend en plus de la feuille de style propre à xterm (`@xterm/xterm/css/xterm.css`), que le module importe lui-même — un hôte ne la charge pas.

## Props, le descripteur exposé et les événements

Vue : `cols` (80) et `rows` (24) sont la grille initiale, `autoFit` (`true`) garde la grille ajustée à la boîte hôte via `ResizeObserver`, `enableImages` (`true`) décode kitty graphics / SIXEL / iTerm2 IIP en bande, `fontSize` (13) et `fontFamily` (la pile monospace hikari) règlent la typographie, `scrollback` (2000) dimensionne le tampon et `cursorBlink` (`true`) le curseur. `autoFit` et `enableImages` ne valent **qu'au montage** — les basculer après le montage n'a aucun effet, donc réglez-les avant de rendre.

Le setup expose un descripteur impératif : `write(data: string | Uint8Array)`, `writeln(data)`, `clear()`, `reset()`, `fit()`, `focus()`, `hasSelection()`, `getSelection()`, `getSelectionPosition()`, `clearSelection()`, `paste(data)` et un getter `dimensions` (`{ cols, rows } | null`, nul avant le montage). Les méthodes de sélection lisent l'état vivant d'xterm (`hasSelection()` / `getSelection()` / `getSelectionPosition()` renvoient `false` / `""` / `undefined` quand il n'y a pas de sélection), `clearSelection()` l'efface et `paste(data)` passe par le chemin de collage propre à xterm, qui renvoie le texte via `data(text)` ; le composant ne touche jamais au presse-papiers du navigateur. Deux événements remontent : `data(text)` pour les frappes et les collages (l'UTF-8 tel qu'xterm l'émet) et `resize({ cols, rows })` quand la grille change — par `autoFit` ou par un changement d'option. Émettre `resize` une seconde fois depuis le composant quand `term.resize()` déclenche déjà l'événement propre à xterm est délibérément évité ; vous en obtenez un par changement.

```hikari tsx
import { HkTerminal } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { height: "200px" };

export default () => (
  <div style={frame}>
    <HkTerminal rows={6} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "height:200px",
        Terminal { lines: vec!["$ cargo test".to_string(), "test result: ok".to_string()], rows: 6, aria_label: Some("Terminal".to_string()) }
    }
}
```

La carte TSX monte un terminal **vide** — le canevas xterm est créé au montage et reste blanc jusqu'à ce que l'hôte y écrive, ce qui est l'image honnête du « voici un terminal ». La carte Rust reçoit deux lignes validées et les peint, une `div.hk-terminal-line` chacune, avec le curseur sur la dernière ligne. Ce ne sont pas les mêmes images parce que ce ne sont pas les mêmes machines : l'une est un émulateur vivant sans saisie encore, l'autre une capture de ce qu'un écran montrerait.

## Thématisation, et d'où viennent les couleurs du canevas

Le canevas est un terminal et reste **sombre dans tous les thèmes de l'application**. L'arrière-plan et le premier plan valent par défaut une palette de terminal fixe (`#14161a` / `#d6dde6`), la sélection `#3b4356` avec un suffixe d'alpha `88`, et l'accent du curseur dérive du canal hikari `--color-primary`. Un terminal clair est traité comme un volet web, pas comme un terminal. Les hôtes retunent les trois canaux de surface avec `--color-terminal-bg` / `--color-terminal-fg` / `--color-terminal-selection` ; les canaux peuvent s'écrire comme triplets `r g b` ou comme couleurs complètes, et le composant redérive la palette quand la classe ou le style de l'élément document change (le mécanisme qu'utilisent les applications pour basculer clair/sombre).

Le miroir ne peut pas lire les styles calculés, donc les quatre mêmes canaux arrivent comme props — `background`, `foreground`, `cursor`, `selection` — résolus par `terminal_channel_to_hex` (le `channelToHex` de Vue) : un triplet `r g b` devient `#rrggbb`, une couleur déjà complète passe telle quelle, tout le reste retombe. Ils repartent comme propriétés personnalisées `.hk-terminal`, et seul le curseur en est peint, parce que le canevas xterm n'existe plus.

```hikari tsx
import { HkTerminal } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { height: "180px", width: "480px" };

export default () => (
  <div style={frame}>
    <HkTerminal rows={8} cols={60} fontSize={12} scrollback={5000} cursorBlink={false} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "height:180px;width:480px",
        Terminal {
            lines: vec![
                "$ cargo build --release".to_string(),
                "   Compiling hikari v0.1.0".to_string(),
                "    Finished `release` in 12.4s".to_string(),
            ],
            cols: 60,
            rows: 8,
            scrollback: 5000,
            font_size: 12.0,
            cursor_blink: false,
            foreground: Some("214 221 230".to_string()),
            aria_label: Some("Build log".to_string()),
        }
    }
}
```

La carte Rust est où se voit le pipeline de tampon : les `lines` passent par le retrait ANSI, puis le plafond `scrollback`, puis un retour à la ligne dur à `cols`, et enfin la fenêtre de suivi de `rows` lignes est peinte. Avec `scrollback: 5000` et trois lignes, rien n'est rogné ; avec `rows: 8`, chaque ligne est dans la fenêtre. Le triplet `foreground: "214 221 230"` se résout en `#d6dde6`, la même valeur que produit le repli `#d6dde6` de Vue.

## Le modèle du miroir : des lignes au lieu d'un VT

Le `Terminal` Rust est un **écran auquel vous remettez des lignes**, et sa liste d'écarts est la description honnête de la différence :

- **`lines` remplace le `write` impératif.** L'appelant fournit des lignes validées et le miroir les peint ; `terminal_split_chunk` est l'équivalent pur de `write` pour un hôte qui détient des morceaux PTY bruts (écrasement par retour chariot, retour arrière, tabulation, saut de ligne, retrait ANSI), `terminal_trim_scrollback` est l'option `scrollback`, `terminal_wrap_line` le retour à la ligne automatique à `cols`, et `terminal_tail_window` la fenêtre `autoFit`-plus-suivi. Les quatre sont des fonctions pures.
- **`autoFit` et `enableImages` ne sont pas des props.** Ce sont des comportements DOM qui ne valent qu'au montage et n'ont pas d'équivalent dans le miroir, et un prop qui ne change rien est pire qu'un prop absent. L'épinglage de suivi est `follow: bool` (vrai par défaut) à la place ; `autoFit` devient « passez la boîte dans laquelle l'hôte rend ».
- **Ni événement `data`, ni événement `resize`.** Il n'y a pas de clavier : le miroir peint du texte et ne collecte jamais de frappes, si bien qu'un hôte Rust qui a besoin de saisie possède le champ de saisie et ajoute les lignes qui en résultent. `data-cols` / `data-rows` / `data-follow` / `data-cursor-blink` sont exposés comme attributs pour le CSS de l'hôte à la place.
- **La sélection et le collage sont réservés à Vue.** `hasSelection()`, `getSelection()`, `getSelectionPosition()`, `clearSelection()` et `paste(data)` n'existent que sur le descripteur Vue : le miroir Rust orienté lignes ne conserve aucun état de sélection et ne collecte aucune saisie, il n'a donc pas de contrepartie.
- **`aria_label` est un ajout du miroir.** Vue n'a pas un tel prop — l'écran d'xterm n'est pas une région nommée — donc le `role="log"` du miroir plus `aria_label` donne à un hôte Rust un nom que le côté Vue n'a jamais eu (voir la section Accessibilité).
- **Icônes et glyphes :** le curseur est un `span.hk-terminal-cursor` peint depuis le thème résolu ; rien d'autre n'est dessiné.

<!-- api:start -->
## API

### Vue

**Propriétés**

| Nom | Type | Défaut | Obligatoire |
| --- | --- | --- | --- |
| `cols` | `Number` | `80` | — |
| `rows` | `Number` | `24` | — |
| `autoFit` | `Boolean` | `true` | — |
| `enableImages` | `Boolean` | `true` | — |
| `fontSize` | `Number` | `13` | — |
| `fontFamily` | `String` | `FAMILY_FALLBACK` | — |
| `scrollback` | `Number` | `2000` | — |
| `cursorBlink` | `Boolean` | `true` | — |

**Événements**

| Événement | Argument |
| --- | --- |
| `data` | `string` |
| `resize` | `{ cols: number; rows: number }` |

### Rust

**Propriétés** — `Terminal`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `lines` | `Vec<String>` | `[]` | Committed screen lines (the counterpart of Vue's `write`; feed raw chunks through `terminal_split_chunk` first when needed). |
| `cols` | `usize` | `TERMINAL_DEFAULT_COLS (80)` | Grid columns; hard-wraps the painted lines (Vue default 80). |
| `rows` | `usize` | `TERMINAL_DEFAULT_ROWS (24)` | Grid rows; sizes the follow window (Vue default 24). |
| `scrollback` | `usize` | `TERMINAL_DEFAULT_SCROLLBACK (2000)` | Scrollback cap in lines; `0` lifts the cap (Vue default 2000). |
| `follow` | `bool` | `true` | Pin the viewport to the newest lines (Vue: the fitted grid). |
| `cursor_blink` | `bool` | `true` | Blinking caret (Vue default true). |
| `font_size` | `f64` | `TERMINAL_DEFAULT_FONT_SIZE (13.0)` | Terminal font size in px (Vue default 13). |
| `font_family` | `Option<String>` | `None` | Terminal font family (defaults to the hikari mono stack). |
| `background` | `Option<String>` | `None` | `--color-background` channel (`r g b` triplet or a full color). |
| `foreground` | `Option<String>` | `None` | `--color-text` channel. |
| `cursor` | `Option<String>` | `None` | `--color-primary` channel. |
| `selection` | `Option<String>` | `None` | `--color-selected-bg` channel. |
| `aria_label` | `Option<String>` | `None` | Accessible name for the log region (Vue has no prop; xterm's screen is a labelled region). |
| `class` | `String` | `""` | — |

<!-- api:end -->

## Accessibilité

- **Vue :** xterm rend son propre DOM, y compris un `<textarea>` auxiliaire caché qui reçoit le focus et les touches — c'est ainsi que le terminal s'actionne au clavier du tout. Le contenu de l'écran est exposé par la couche d'accessibilité propre à xterm, que le composant ne surcharge pas ; il n'ajoute non plus aucun libellé propre, donc côté Vue le terminal est **sans nom** sauf si le balisage environnant le nomme.
- **Rust :** la racine est `role="log"` — « une région live où de nouvelles informations sont ajoutées dans un ordre signifiant » — et elle prend `aria_label` comme nom. Une région `log` est annoncée à la mise à jour, ce qui est juste pour un journal de compilation et faux pour un écran qu'un utilisateur lit ligne à ligne ; envisagez `aria_label` plus une enveloppe non live si le contenu n'est pas ajouté.
- Le curseur `span.hk-terminal-cursor` est vide et non caché : il ne contribue aucun texte, il ne nomme ni ne pollue donc rien, mais c'est un élément de l'arbre d'accessibilité sans rôle. C'est une décoration et il peut être `aria-hidden` dans le CSS de l'hôte.
- Côté Rust, la fenêtre peinte n'est que la **queue** : avec `follow: true` et plus de lignes que `rows`, les lignes antérieures ne sont pas du tout dans le DOM. Un lecteur d'écran ne peut donc pas atteindre un historique de défilement qu'un utilisateur voyant pourrait faire défiler dans la fenêtre xterm de Vue. Si l'historique complet doit être disponible, rendez-le hors du composant ou réglez `rows` pour le couvrir.
- Les séquences ANSI sont retirées plutôt qu'interprétées, si bien qu'une gravité codée par couleur dans un flux PTY parvient à un utilisateur Rust comme du texte ordinaire — aucune information n'est perdue, mais aucune emphase ne survit non plus.
- Focus : le terminal Vue est une vraie cible de focus (le textarea auxiliaire d'xterm) et `focus()` y place le curseur ; le miroir Rust n'a **aucun élément focalisable du tout**, si bien qu'il n'apparaît jamais dans l'ordre de tabulation et n'intercepte jamais de touches.

## Composants associés

- [LogWindow](./log-window.md) — la visionneuse de journaux à onglets pour les lignes collectées, quand une surface n'a besoin que d'être lue plutôt que saisie.
