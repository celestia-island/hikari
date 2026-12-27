---
title: Moteur de rendu Markdown
icon: file-text
component:
  layer: layer3
  group: docs-code
  order: 641
  parent: markdown-editor
  vue: HkMarkdownRenderer
  rust: MarkdownRenderer
---

# MarkdownRenderer Moteur de rendu Markdown

`HkMarkdownRenderer` transforme une chaîne markdown en prose peinte : titres, paragraphes, listes, citations, tableaux, code à barrière et liens, assainis avant d'atteindre le DOM. C'est la moitié en lecture seule de la famille markdown et le volet d'aperçu de [MarkdownEditor](./markdown-editor.md) ; il appartient à ce composite.

C'est aussi le moteur de rendu en flux : une réponse qui arrive morceau par morceau fusionne ses analyses, si bien qu'un corps qui grandit jeton par jeton ne paie pas une analyse complète par morceau. Une transcription de discussion, une trace d'agent et un rapport en cours d'assemblage utilisent tous le même composant.

### Quand l'utiliser

- Recourez-y chaque fois qu'un hôte a du texte markdown et veut le résultat rendu — un corps de message, une visionneuse de documents, un fil de commentaires.
- La moitié éditeur est [MarkdownEditor](./markdown-editor.md) ; cette page est le rendu seul.
- Une barrière ` ```mermaid ` devient un vrai diagramme par [MermaidDiagram](./mermaid-diagram.md) quand l'hôte a enregistré un moteur ; sans moteur, elle se rend comme un bloc de code ordinaire.

## Importation

```tsx
import { HkMarkdownRenderer } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // MarkdownRenderer
use hikari_components::prelude::*; // MarkdownRendererProps, rsx!, VNode
```

`content` est obligatoire et c'est la seule entrée qui pilote la sortie. `[D]` Les deux côtés ne partagent **pas** d'analyseur. Vue charge `marked` paresseusement (GFM actif, `breaks: true`), supplante ses moteurs de rendu de code et de tableau, et assainit le résultat avec DOMPurify plus une passe post-assainissement sur les valeurs dangereuses d'`href` / `src`. La crate Rust ne peut pas ajouter de dépendances, donc le miroir livre son propre tokeniseur et moteur de rendu GFM **partiel** déterministe — voir la seconde section pour ce qu'il couvre exactement.

## Ce que le moteur de rendu Vue gère

Vue rend du GFM complet : titres, paragraphes, listes imbriquées, tableaux, citations, code à barrière et emphases en ligne, avec `breaks: true`, si bien qu'un simple saut de ligne devient un `<br>`. Le code à barrière obtient la coloration syntaxique de l'hôte si le consommateur installe `highlight.js` en global — la même convention qu'utilise le moteur mermaid — et un bloc `<pre>` échappé sinon.

Deux supplantations reposent par-dessus `marked`. Les liens dont la cible est un schéma dangereux se rendent comme un `<span>` inerte sans aucun `href`, pour qu'il n'y ait rien à intercepter et rien à ouvrir ; et après l'assainissement, une seconde passe parcourt chaque `href` d'ancre et chaque `src` d'image du HTML final, parce que le HTML brut écrit directement dans le markdown ne passe jamais par la supplantation des jetons de lien. Tout ce qui est rendu dans un corps s'active par un seul coordinateur de liens, et la webview elle-même ne navigue jamais.

`linkContext` est une étiquette opaque par surface portée sur chaque activation de lien — le coordinateur de l'hôte limite sa résolution avec elle. hikari ne l'interprète jamais.

```hikari tsx
import { HkMarkdownRenderer } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const prose: CSSProperties = { width: "480px" };
const body = "## Status\n\nThe **registry** is up.\n\n- two regions\n- one drain pending\n\n> Rolled out at 09:14.";

export default () => (
  <div style={prose}>
    <HkMarkdownRenderer content={body} />
  </div>
);
```

```hikari rust
let body = "## Status\n\nThe **registry** is up.\n\n- two regions\n- one drain pending\n\n> Rolled out at 09:14.";
rsx! {
    div { style: "width:480px",
        MarkdownRenderer { content: body.to_string() }
    }
}
```

`linkContext` est une étiquette opaque par surface, portée sur chaque activation de lien — le coordinateur de l'hôte l'utilise pour cadrer sa résolution. hikari ne l'interprète jamais.

### Images et liens média

Une image du prose, ou un lien dont la cible se lit comme un fichier média par son extension (png/jpg/gif/webp/avif/svg/bmp, mp4/webm/mov/m4v/mkv, mp3/wav/ogg/m4a/aac/flac, pdf/docx/doc/pptx/ppt/xlsx/xls), déclenche `mediaActivate` avec `{ kind, src }` quand l'hôte écoute — l'entrée média du rapport l'ouvre dans une visionneuse, une fenêtre de pièce jointe, ou où l'hôte le décide. Sans auditeur rien ne change : une image seule n'a pas de comportement par défaut, une image dans un lien et un lien média retombent sur le chemin de lien ordinaire, et un lien simple passe toujours par le coordinateur. Le type n'est jugé que par l'extension ; le rendu ne récupère jamais la cible.

```hikari tsx
import { HkMarkdownRenderer } from "@celestia-island/hikari";
import { ref } from "vue";

type Media = { kind: "image" | "video" | "audio" | "document"; src: string };

export default () => {
  const opened = ref<Media | null>(null);
  const content = "![chart](https://picsum.photos/320/180) and [clip](https://example.test/clip.mp4)";
  return (
    <div>
      <HkMarkdownRenderer content={content} onMediaActivate={(m) => (opened.value = m)} />
      <p>{opened.value ? `${opened.value.kind}: ${opened.value.src}` : "Click an image or a media link"}</p>
    </div>
  );
};
```

## Le sous-ensemble Rust, et ce qu'il laisse de côté

Les blocs pris en charge par le miroir sont les titres ATX `#`…`######`, le code à barrière avec chaîne d'information (` ``` ` ou `~~~`), les tableaux GFM avec ligne d'en-tête et ligne de délimitation, les listes `-` / `*` / `+` et `1.`, les citations `>`, les trois formes de règle et les paragraphes. L'en ligne pris en charge est `**strong**`, `*em*`, `~~strike~~`, `` `code` ``, `[text](href)`, `![alt](src)` et un saut de ligne nu comme `<br>` — le couple de rétro-ticks isolé de la source (` and a bare newline as `) est conservé tel quel.

Ce qu'il ne fait délibérément pas : l'emphase à tiret bas (jamais devinée, pour que `snake_case` reste littéral), les blocs imbriqués dans les éléments de liste (un marqueur indenté commence un frère), les titres setext, les liens de référence, les notes de bas de page, les listes de tâches, le passthrough HTML (échappé, jamais analysé) et la coloration highlight.js (aucun moteur de grammaire — la classe `hljs` est quand même émise pour que le CSS de l'hôte puisse colorer). Les marqueurs d'alignement de tableau sont analysés mais pas émis.

La sécurité diffère par le mécanisme, pas par l'intention : le miroir n'exécute aucun assainisseur parce qu'il n'émet jamais de balisage contrôlé par l'appelant — chaque chaîne de l'appelant passe par `md_escape`, les langages de barrière sont filtrés par liste blanche avec la règle propre à Vue `[a-zA-Z0-9+#._-]{1,32}`, et chaque cible de lien et d'image passe par `markdown_sanitize_url`, qui rejette les schémas actifs (`javascript:`, `vbscript:`, `data:`, `file:`, `blob:`) après normalisation des espaces et de la casse. Une cible rejetée se rend comme du texte littéral, jamais comme une ancre.

Si vous écrivez une capture Rust qui dépend d'une construction hors de ce sous-ensemble, les deux aperçus ne correspondront pas ; le tableau ci-dessus est la liste à vérifier.

```hikari rust
let body = "# Registry\n\n| Region | State |\n| --- | --- |\n| eu | up |\n| ap | drain |\n\n```rust\nlet n = 1;\n```";
rsx! {
    div { style: "width:480px",
        MarkdownRenderer { content: body.to_string() }
    }
}
```

## Flux, chargement et mode brut

Un corps qui arrive par morceaux, c'est le cas du flux, et c'est là que le composant Vue n'est pas un mince `innerHTML`. Chaque morceau exécutait autrefois tout le pipeline — analyse, assainissement, passe d'URL, remplacement d'innerHTML, remontage complet des mermaid — soit un travail en O(n·L) pour O(L) de texte visible. Les morceaux qui tombent dans une fenêtre de 50 ms se replient désormais en une seule analyse sur les derniers props : le bord de tête rend immédiatement quand le moteur est au repos, un changement dans la fenêtre attend sa fin, et le bord de queue garantit que le dernier morceau se rend toujours. Une analyse plus récente l'emporte toujours sur une plus ancienne qui finit en retard.

Les diagrammes mermaid survivent à une réanalyse en étant **réutilisés**, pas reconstruits : une barrière dont le texte n'a pas changé remet son diagramme monté vivant dans le nouveau corps, si bien qu'un corps qui gagne un paragraphe plus bas ne re-dispose pas chaque diagramme au-dessus de lui.

`loading` dépose un voile d'indicateur sur le corps. `plain` saute entièrement le markdown et échappe toute la source dans un seul `<pre>` — le bon mode pour un journal ou une charge brute.

```hikari tsx
import { HkMarkdownRenderer } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const prose: CSSProperties = { width: "480px" };
const chunks = ref(["## Deployment\n\n", "Building the image…\n\n", "Done: **v42** is live."]);

export default () => (
  <div style={prose}>
    <HkMarkdownRenderer content={chunks.value.join("")} loading />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;width:480px",
        MarkdownRenderer { content: "plain log line\nsecond line".to_string(), plain: true }
        MarkdownRenderer { content: "## Deployment\n\nDone: **v42** is live.".to_string() }
    }
}
```

<!-- api:start -->
## API

### Vue

**Propriétés**

| Nom | Type | Défaut | Obligatoire |
| --- | --- | --- | --- |
| `content` | `String` | — | ✓ |
| `loading` | `Boolean` | `false` | — |
| `plain` | `Boolean` | `false` | — |
| `inlineChips` | `Boolean` | `false` | — |
| `linkContext` | `String` | `undefined` | — |

**Événements**

| Événement | Argument |
| --- | --- |
| `mediaActivate` | <code>{ kind: "image" &#124; "video" &#124; "audio" &#124; "document"; src: string }</code> |

### Rust

**Propriétés** — `MarkdownRenderer`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `content` | `String` | `""` | The markdown source (Vue: required). |
| `plain` | `bool` | `false` | Plain-text mode: escape the whole source into one `<pre>` (`data-plain`). |
| `loading` | `bool` | `false` | Show the loading veil over the body (`data-loading`). |
| `inline_chips` | `bool` | `false` | Opt-in inline chip pass: `{{ token }}` fill-template tokens and `@level/name` / bare `@name` asset references inside literal text render as `.hk-tpl-chip` spans (refs carry `data-ref`). |
| `class` | `String` | `""` | — |

<!-- api:end -->

## Accessibilité

- La sortie est de la prose ordinaire dans des éléments de bloc — les titres restent des titres, les listes restent des listes, les tableaux restent des tableaux — si bien qu'un utilisateur de lecteur d'écran navigue le corps rendu par titre et par tableau, pas par position.
- Le coordinateur de liens intercepte chaque activation d'ancre, clics modifiés compris ; les ancres gardent leur `href`, si bien que les technologies d'assistance les annoncent encore comme des liens et offrent « ouvrir dans un nouvel onglet », et c'est le coordinateur qui décide où cela va réellement.
- Une cible dangereuse n'est pas du tout une ancre : c'est un span portant le texte du lien et un `title` disant que le lien a été retiré, si bien que le texte n'est pas perdu et que l'action dangereuse n'est pas proposée.
- Les blocs de code et les défileurs de tableau prennent les barres de défilement en surcouche maison, qui ne volent pas l'ordre de tabulation ; un tableau large défile dans son propre cadre au lieu de pousser la page de côté.
- `loading` rend un voile d'indicateur sur le corps pendant que le contenu reste dans le DOM, pour que le texte ne clignote pas entre les morceaux ; `[D]` le miroir Rust rend le même voile mais son contenu est une passe déterministe unique, donc il n'y a rien à diffuser.
- Une barrière mermaid sans moteur enregistré — et chaque barrière sous le miroir Rust — est un simple `<pre><code>`, annoncé comme du code, ce qui est le repli honnête plutôt qu'un cadre vide.

## Composants associés

- [MarkdownEditor](./markdown-editor.md) — l'éditeur à deux volets dont le volet d'aperçu monte ce moteur de rendu.
