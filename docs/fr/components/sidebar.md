---
title: Barre latérale
icon: panel-left-open
component:
  layer: layer2
  group: navigation
  order: 40
  vue: HkSidebar
---

# Sidebar Barre latérale

`HkSidebar` est le panneau amarré dans lequel vit une liste de navigation : une bande `<header>`, un `<body>` défilant et une bande `<footer>`, dans un `<nav>` dans un `<aside>`. Elle possède trois choses qu'un panneau fabriqué à la main rate sans cesse — une barre de défilement en surcouche qui suit le corps à travers les changements de densité, une position de défilement qui survit à un repli, et, avec `collapsible`, toute la capacité de rail d'icônes : la bascule révélée au survol, le tiroir d'aperçu au survol et la passation de largeur entre le rail et la densité pleine.

- Avec `mobile`, le même panneau devient un tiroir plein écran : c'est l'hôte qui le bascule, et un clic sur la zone de surcouche émet `close`.
- Les lignes dans le corps sont des [NavItem](./nav-item.md), ou une bande entière d'entre eux depuis [NavSidebar](./nav-sidebar.md). Une trace de fils d'Ariane au-dessus de la page est un [Breadcrumb](./breadcrumb.md).
- Cette page est réservée à Vue : le `Sidebar` de la crate Rust est un composant natif de la crate Rust (l'original d'avant le miroir), documenté sur [Sidebar (Rust)](./sidebar-rust.md), donc aucun miroir de ce panneau n'existe. Pour la bascule de rail elle-même, voir [SidebarRailToggle](./sidebar-rail-toggle.md) ; pour sa passation de contenu, [SidebarRailSwap](./sidebar-rail-swap.md).

## Importation

```tsx
import { HkSidebar, type HkSidebarSlots, useSidebarRail } from "@celestia-island/hikari";
```

## Bandes, largeur et slots

Trois slots remplissent le panneau : `header` (une bande fixe au-dessus du corps), `default` (le corps défilant) et `footer` (une bande fixe dessous). Chacun peut être omis ; le corps prend toujours l'espace entre les bandes qui existent.

`width` est la largeur de mise en page en pleine largeur (`280px` par défaut) et `collapsedWidth` la largeur du rail d'icônes (`56px` par défaut). Tant que le panneau est amarré, la largeur en ligne de l'hôte et la largeur propre du panneau sont toutes deux écrites en ligne, si bien que le panneau se dimensionne dans la colonne que l'hôte lui donne et que le repli anime une largeur plutôt que de remonter la mise en page. La largeur de rail alimente aussi le jeton `--hk-sidebar-rail-w` de la feuille, qui calcule la marge intérieure en ligne du corps pour qu'une ligne à icône seule reste un carré exact quelle que soit la largeur choisie.

```hikari tsx
import { HkSidebar, HkNavItem } from "@celestia-island/hikari";
import { Cable, LayoutDashboard, Settings } from "lucide-vue-next";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { height: "320px", display: "flex", background: "#eef2f7" };
const content: CSSProperties = { flex: 1, padding: "24px" };

export default () => (
  <div style={frame}>
    <HkSidebar width="248px">
      {{
        header: () => <strong>Acme</strong>,
        default: () => (
          <nav>
            <HkNavItem active to="/dashboard" v-slots={{ icon: () => <LayoutDashboard size={16} /> }}>
              Overview
            </HkNavItem>
            <HkNavItem to="/connections" v-slots={{ icon: () => <Cable size={16} /> }}>
              Connections
            </HkNavItem>
            <HkNavItem to="/settings" v-slots={{ icon: () => <Settings size={16} /> }}>
              Settings
            </HkNavItem>
          </nav>
        ),
        footer: () => <small>Signed in as ada@example.com</small>,
      }}
    </HkSidebar>
    <div style={content}>The content column keeps its own layout.</div>
  </div>
);
```

## Le rail repliable

`collapsible` est l'opt-in de la capacité de rail. Sans lui, le panneau est une barre latérale statique ordinaire : `collapsed` bascule juste un habit de rail de 56 px purement présentationnel, sans bascule ni aperçu. Avec lui, quatre choses se produisent :

- un [SidebarRailToggle](./sidebar-rail-toggle.md) est monté dans le panneau, à cheval sur sa bordure tournée vers le contenu, invisible jusqu'à ce que la région soit survolée ou focalisée ;
- replié, un pointeur posé sur le rail pendant `peekDelay` ms (400 par défaut) ouvre le panneau en **aperçu** — une surcouche qui glisse par-dessus le contenu pendant que la boîte de mise en page reste à la largeur du rail, si bien que la colonne de contenu ne bouge jamais ;
- quitter la région lance `peekGrace` (150 par défaut) avant que l'aperçu ne se ferme, et rentrer dans cette fenêtre l'annule, pour qu'un mouvement diagonal du pointeur ne fasse pas clignoter ; Échap ferme immédiatement un aperçu ouvert ;
- `collapsed` devient un **canal v-model** : la bascule inverse l'état interne et émet `update:collapsed`. Le prop remet cet état en phase quand un changement extérieur arrive, si bien qu'un hôte qui persiste le drapeau peut continuer à le renvoyer.

Le slot du corps est à portée : il reçoit `{ collapsed, peeking, closePeek }`. `collapsed` est la densité qui possède la génération courante — rendez des lignes à icône seule quand il est vrai et des lignes pleines quand il est faux — et `closePeek` permet à un clic de ligne de fermer l'aperçu comme le ferait le gestionnaire de navigation d'une coquille.

`peekDelay` et `peekGrace` sont les deux réglages de minutage, et la machine à états borne les deux à zéro. Un `peekDelay` de 0 ouvre l'aperçu dès que le pointeur l'arme, sans attente ; un `peekGrace` de 0 le ferme à l'instant où le pointeur part, sans fenêtre de réentrée.

```hikari tsx
import { HkSidebar, HkNavItem } from "@celestia-island/hikari";
import { Cable, LayoutDashboard, Settings } from "lucide-vue-next";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { height: "320px", display: "flex", background: "#eef2f7" };
const content: CSSProperties = { flex: 1, padding: "24px" };

export default () => {
  const collapsed = ref(true);
  return (
    <div style={frame}>
      <HkSidebar
        collapsible
        width="240px"
        collapsedWidth="56px"
        collapsed={collapsed.value}
        onUpdate:collapsed={(value: boolean) => { collapsed.value = value; }}
      >
        {{
          header: () => <strong>{collapsed.value ? "A" : "Acme"}</strong>,
          default: (scope: { collapsed: boolean; peeking: boolean }) => (
            <nav>
              <HkNavItem active to="/dashboard" v-slots={{ icon: () => <LayoutDashboard size={16} /> }}>
                {scope.collapsed ? "" : "Overview"}
              </HkNavItem>
              <HkNavItem to="/connections" v-slots={{ icon: () => <Cable size={16} /> }}>
                {scope.collapsed ? "" : "Connections"}
              </HkNavItem>
              <HkNavItem to="/settings" v-slots={{ icon: () => <Settings size={16} /> }}>
                {scope.collapsed ? "" : "Settings"}
              </HkNavItem>
            </nav>
          ),
        }}
      </HkSidebar>
      <div style={content}>Hover the rail to peek; the content column never shifts.</div>
    </div>
  );
};
```

## Défilement et le tiroir mobile

Le corps est la seule région de défilement : l'en-tête et le pied gardent leur hauteur naturelle, et le corps obtient une barre de défilement en surcouche attachée à la bande, si bien que l'habillage est partagé avec tout autre conteneur défilant plutôt que restylé par panneau. Une position de défilement est enregistrée quand le corps est remplacé et restaurée sur la génération entrante, et c'est pourquoi un repli ou un aperçu ne ramène plus une longue navigation en haut. Le corps se termine aussi par une queue de défilement (24 px par défaut, `--hk-sidebar-scroll-tail`) pour qu'une liste entièrement défilée finisse visiblement au-dessus du bord au lieu de l'embrasser.

`mobile` échange le panneau contre un tiroir fixe plein écran avec son propre arrière-plan ; le composant n'écrit alors aucune largeur en ligne et un clic sur l'arrière-plan lui-même (`event.target === event.currentTarget`) émet `close`. La forme mobile ne se dispose jamais repliée — le tiroir est la forme mobile, et la capacité de rail y est ignorée plutôt qu'à moitié appliquée.

```hikari tsx
import { HkSidebar, HkNavItem } from "@celestia-island/hikari";
import { LayoutDashboard, Settings } from "lucide-vue-next";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "24px" };
const band: CSSProperties = { height: "220px", display: "flex", background: "#eef2f7" };
const pane: CSSProperties = { flex: 1, padding: "16px" };

export default () => (
  <div style={frame}>
    <div style={band}>
      <HkSidebar width="200px">
        {{
          default: () => (
            <nav>
              <HkNavItem active to="/dashboard" v-slots={{ icon: () => <LayoutDashboard size={16} /> }}>
                Overview
              </HkNavItem>
              <HkNavItem to="/settings" v-slots={{ icon: () => <Settings size={16} /> }}>
                Settings
              </HkNavItem>
            </nav>
          ),
          footer: () => <small>Body scrolls; bands stay put.</small>,
        }}
      </HkSidebar>
      <div style={pane}>Docked panel.</div>
    </div>
    <div style={band}>
      <HkSidebar width="200px" collapsed>
        {{
          default: () => (
            <nav>
              <HkNavItem active to="/dashboard" v-slots={{ icon: () => <LayoutDashboard size={16} /> }} />
              <HkNavItem to="/settings" v-slots={{ icon: () => <Settings size={16} /> }} />
            </nav>
          ),
        }}
      </HkSidebar>
      <div style={pane}>Presentational rail: no toggle, no peek.</div>
    </div>
  </div>
);
```

<!-- api:start -->
## API

### Vue

**Propriétés**

| Nom | Type | Défaut | Obligatoire |
| --- | --- | --- | --- |
| `collapsed` | `Boolean` | `false` | — |
| `mobile` | `Boolean` | `false` | — |
| `width` | `String` | `"280px"` | — |
| `collapsible` | `Boolean` | `false` | — |
| `collapsedWidth` | `String` | `"56px"` | — |
| `peekDelay` | `Number` | `400` | — |
| `peekGrace` | `Number` | `150` | — |

**Événements**

| Événement | Argument |
| --- | --- |
| `close` | — |
| `update:collapsed` | `boolean` |

<!-- api:end -->

## Accessibilité

- Le panneau est un `<aside>` contenant un `<nav>` ; aucun des deux ne reçoit de nom accessible du composant, donc le repère de navigation est sans nom. Sur une page à plusieurs nav, l'hôte devrait nommer la région.
- La bascule de rail est un vrai bouton nommé « Collapse sidebar » / « Expand sidebar » et portant `aria-expanded` ; elle est révélée par `:focus-within`, donc tabuler dans l'aside la peint et la tabulation suivante l'atteint. Quand le framework sort le focus d'un aperçu qui se ferme, il le remet à la bascule au lieu de le laisser tomber sur `<body>`.
- Échap ferme un aperçu ouvert et le panneau arrête l'événement pour que les couches extérieures ne le voient pas aussi. Cette liaison n'existe que tant que `collapsible` est actif et que la mise en page n'est pas mobile.
- Le corps défilant n'est pas focalisable par défaut : un utilisateur au clavier atteint son contenu par les lignes, mais ne fait défiler le corps qu'en focalisant quelque chose dedans — le panneau n'ajoute aucune étape de défilement propre.
- Le tiroir mobile est une surcouche plein écran sans piège de focus et sans `aria-hidden` sur la page derrière, si bien que la page dessous reste dans l'arbre d'accessibilité et dans l'ordre de tabulation. Déplacer le focus dans le tiroir à l'ouverture et le fermer sur Échap appartiennent à l'hôte ; le composant ne rapporte qu'un clic sur l'arrière-plan comme `close`.
- `collapsed` sans `collapsible` est présentationnel : rien n'annonce l'état du rail, et les libellés sont ce que l'hôte rend dans le corps.

## Composants associés

- [NavItem](./nav-item.md) — la ligne dont le corps est normalement rempli, dans ses densités à icône et pleine.
- [NavSidebar](./nav-sidebar.md) — une bande de lignes prête à l'emploi, montée dans ce panneau en Vue.
- [SidebarRailToggle](./sidebar-rail-toggle.md) — la bascule circulaire que ce panneau monte quand `collapsible` est posé.
- [SidebarRailSwap](./sidebar-rail-swap.md) — la passation de contenu rail / pleine que le panneau compose en interne.
- [Breadcrumb](./breadcrumb.md) — la trace au-dessus de la colonne de contenu à côté de laquelle le panneau s'amarre.
