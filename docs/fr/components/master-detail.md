---
title: Maître-détail
icon: columns-2
component:
  layer: layer3
  group: page-scaffold
  order: 400
  vue: HkMasterDetail
---

# MasterDetail Maître-détail

`HkMasterDetail` est la console à deux volets registre plus détail standard de la famille — une boîte de réception, un navigateur de replays, un journal d'audit, un registre de modèles : toute liste où choisir une ligne la montre à côté de la liste. Une rangée flex pleine hauteur que l'**hôte borne** (`height: 100%` sur la racine) : la colonne du registre est une barre latérale fixe à ras, la région de détail prend le reste, défile en interne et ne porte **aucun habillage de carte** — ni rayon, ni ombre, ni gouttière. La page elle-même ne défile jamais.

- Recourez-y quand une ligne et son contenu doivent être visibles en même temps et que les registres sont assez longs pour avoir besoin de leur propre défilement.
- Le détail est une **région de mise en page**, pas une carte flottante. C'est une décision produit consignée, donc n'enveloppez pas le volet dans une carte.
- La sélection revient à l'hôte : le composant reçoit `detailOpen` et renvoie `close`. Il ne possède jamais quelle ligne est sélectionnée.
- Une page qui échange entre registre et détail plutôt que de montrer les deux est un [AdaptiveDialog](./adaptive-dialog.md) ; une grille d'enregistrements est [AdminTablePage](./admin-table-page.md).

## Importation

```tsx
import { HkMasterDetail, type HkMasterDetailSlots } from "@celestia-island/hikari";
```

`HkMasterDetail` n'a **aucun pendant Rust** — la crate ne livre aucun `MasterDetail` — donc les trois sections ci-dessous sont entièrement en barrières TSX.

## Les deux volets, la bande de tête et l'affordance de fermeture

La colonne du registre fait `listWidth` de large (`"20rem"` par défaut) avec un séparateur de 1 px ; le détail prend la largeur restante. `listWidth` prend une **largeur** CSS ordinaire, pas une piste de grille : une valeur qui ressemble à une piste (`minmax(…)`, `1fr`, `repeat(…)`) est rejetée et remplacée par `20rem`, avec un avertissement de développement par valeur fautive distincte. La grammaire retirée était une piste, ce qui est invalide comme largeur — le navigateur écartait la déclaration et la colonne s'effondrait.

La bande de tête du volet de détail (`.hk-master-detail-detail-head`) ne se rend que si elle a quelque chose : le slot `actions` de l'hôte, l'affordance de fermeture, ou les deux. L'affordance de fermeture elle-même ne se rend que tant qu'un détail est **ouvert** et qu'un écouteur `close` est lié — un volet que l'hôte ne peut pas désélectionner n'a aucun bouton à presser, et un volet fermé n'a rien à écarter. Les actions viennent avant le bouton de fermeture.

`detailTitle` est obligatoire : il nomme la région de détail et, dans la forme fenêtre étroite, il devient le titre visible de la fenêtre.

```hikari tsx
import { HkMasterDetail } from "@celestia-island/hikari";
import { ref } from "vue";

const messages = [
  { id: "m-1", from: "ada", subject: "Edge rollout", body: "Can we stage the rollout on edge-eu first?" },
  { id: "m-2", from: "grace", subject: "Budget", body: "The October budget is 12% over the plan." },
  { id: "m-3", from: "linus", subject: "Incident 41", body: "Postmortem draft is in the wiki under IR-41." },
];

const selected = ref<string | null>("m-1");

export default () => (
  <div style={{ height: "320px", border: "1px solid rgb(var(--color-text) / 12%)" }}>
    <HkMasterDetail
      detailOpen={selected.value != null}
      detailTitle="Message"
      emptyTitle="Pick a message"
      emptyDescription="The roster on the left lists every message in this mailbox."
      listWidth="16rem"
      onClose={() => { selected.value = null; }}
      v-slots={{
        list: () => (
          <ul style={{ listStyle: "none", margin: 0, padding: 0 }}>
            {messages.map((message) => (
              <li key={message.id}>
                <button
                  type="button"
                  aria-current={selected.value === message.id ? "true" : undefined}
                  onClick={() => { selected.value = message.id; }}
                  style={{ display: "block", width: "100%", textAlign: "left", padding: "8px" }}
                >
                  {message.subject}
                </button>
              </li>
            ))}
          </ul>
        ),
        detail: () => {
          const message = messages.find((entry) => entry.id === selected.value);
          return message ? (
            <article>
              <h2>{message.subject}</h2>
              <p>{message.from}</p>
              <p>{message.body}</p>
            </article>
          ) : null;
        },
      }}
    />
  </div>
);
```

## Fenêtres étroites : les deux formes

Sous `splitAt` (`768` par défaut, le point de rupture téléphone de la famille), il y a deux formes étroites, et celle qui s'applique relève de la **fermeture**, pas de la largeur :

- Un hôte qui lie `close` peut désélectionner, donc le détail repose sur `HkModal` (qui s'amarre en feuille basse sur téléphone). Le dialogue modal reste **monté** et est piloté par `detailOpen`, pour que la fermeture exécute le mouvement de sortie de la fenêtre et restaure le focus — le démonter en pleine fermeture abandonnerait le focus clavier sur `<body>`.
- Un hôte qui ne lie **aucun** `close` ne peut pas désélectionner. Un dialogue modal emprisonnerait l'utilisateur derrière son voile, son piège de focus et son verrou de défilement du corps, donc le détail devient toute la colonne à la place — navigation propre à l'hôte, aucune surcouche du tout.

### Pourquoi la forme se re-décide à chaque rendu

Cette décision est relue à chaque rendu, à dessein : `instance.vnode.props.onClose` est une lecture non suivie, donc un calcul figerait la première réponse et un hôte qui lie `close` après le montage resterait coincé dans la mauvaise forme.

```hikari tsx
import { HkMasterDetail } from "@celestia-island/hikari";
import { ref } from "vue";

const items = ["Alpha", "Bravo", "Charlie"];
const picked = ref<string | null>(null);

// A dismissable host: on a narrow viewport this pane becomes the window.
export default () => (
  <div style={{ height: "300px" }}>
    <HkMasterDetail
      detailOpen={picked.value != null}
      detailTitle="Item"
      closeLabel="Close item"
      onClose={() => { picked.value = null; }}
      v-slots={{
        list: () => (
          <ul style={{ listStyle: "none", margin: 0, padding: 0 }}>
            {items.map((item) => (
              <li key={item}>
                <button type="button" onClick={() => { picked.value = item; }}>{item}</button>
              </li>
            ))}
          </ul>
        ),
        detail: () => <p>{picked.value}</p>,
        actions: () => <button type="button">Copy</button>,
      }}
    />
  </div>
);
```

Redimensionnez l'aperçu sous 768 px et le même balisage devient une feuille basse ; supprimez la liaison `onClose` et il devient une colonne dans le flux à la place. Rien d'autre du composant ne change.

## L'état vide, le rail de défilement et les slots

Quand `detailOpen` est faux sur la mise en page large, le volet de détail rend `HkEmptyState` (`boxed`, avec `emptyTitle` / `emptyDescription` / `emptyIcon`) au lieu du détail — une moitié droite blanche se lirait comme une mise en page cassée. `emptyTitle` retombe sur le « Nothing selected » localisé.

Les deux formes dans le flux possèdent un **rail de barre de défilement en surcouche** attaché au volet, jamais à la boîte défilante, parce qu'une piste dans une boîte défilante voyagerait avec le contenu. La forme **fenêtre** étroite n'en a aucun : c'est le corps de `HkModal` qui défile, et son rail est celui du dialogue modal.

Les trois slots sont des rendus ordinaires et le volet ne distribue **aucun état** : `list` est la colonne du registre, `detail` le corps sélectionné, `actions` les actions de queue de tête (rendues avant l'affordance de fermeture).

```hikari tsx
import { HkMasterDetail } from "@celestia-island/hikari";
import { ref } from "vue";

const entries = Array.from({ length: 24 }, (_, i) => ({ id: `row-${i}`, label: `Replay ${i + 1}` }));
const open = ref(false);

export default () => (
  <div style={{ display: "grid", gap: "12px" }}>
    <div style={{ height: "260px" }}>
      <HkMasterDetail
        detailOpen={open.value}
        detailTitle="Replay"
        emptyTitle="No replay selected"
        emptyDescription="Pick a replay from the roster."
        splitAt={4000}
        v-slots={{
          list: () => (
            <div>
              <div style={{ display: "flex", justifyContent: "space-between", padding: "8px", fontSize: "12px" }}>
                <span>Replays</span>
                <span>{entries.length}</span>
              </div>
              <ul style={{ listStyle: "none", margin: 0, padding: 0 }}>
                {entries.map((entry) => (
                  <li key={entry.id}>
                    <button type="button" onClick={() => { open.value = true; }} style={{ width: "100%", textAlign: "left", padding: "6px 8px" }}>
                      {entry.label}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          ),
          detail: () => {
            const last = entries[entries.length - 1];
            return (
              <div>
                <p>Frame timeline for {last?.label}.</p>
                {Array.from({ length: 20 }, (_, i) => (
                  <p key={i} style={{ margin: 0 }}>t = {i * 0.5}s</p>
                ))}
              </div>
            );
          },
        }}
      />
    </div>
    <button type="button" onClick={() => { open.value = !open.value; }}>Toggle detail</button>
  </div>
);
```

`splitAt={4000}` force la forme étroite dans le flux dans toute fenêtre réelle, ce qui est la façon la plus simple de voir que le rail et le défilement du volet marchent encore sans registre à côté.

<!-- api:start -->
## API

### Vue

**Propriétés**

| Nom | Type | Défaut | Obligatoire |
| --- | --- | --- | --- |
| `detailOpen` | `Boolean` | `false` | — |
| `detailTitle` | `String` | — | ✓ |
| `emptyTitle` | `String` | `""` | — |
| `emptyDescription` | `String` | `undefined` | — |
| `emptyIcon` | `[Object, Function] as PropType<Component>` | `undefined` | — |
| `listWidth` | `String` | `"20rem"` | — |
| `splitAt` | `Number` | `768` | — |
| `closeLabel` | `String` | `undefined` | — |

**Événements**

| Événement | Argument |
| --- | --- |
| `close` | — |

<!-- api:end -->

## Accessibilité

- La région de détail est une `section` avec `role="region"` nommée par `detailTitle`, donc c'est un repère auquel un utilisateur de lecteur d'écran peut sauter — c'est pourquoi `detailTitle` est obligatoire plutôt que facultatif.
- L'affordance de fermeture est un `HkIconButton` à icône seule dont l'`aria-label` est `closeLabel` (« Close » localisé par défaut), et elle n'est rendue que quand un écouteur `close` existe et qu'un détail est ouvert — un contrôle qui ne peut rien faire n'est jamais dans l'ordre de tabulation.
- Dans la forme fenêtre étroite, le même `closeLabel` est transmis au bouton de fermeture du dialogue modal, pour qu'un libellé personnalisé par l'hôte se lise identiquement dans les deux formes.
- La colonne du registre n'a **aucun** rôle ni nom intégré : le contenu du slot `list` possède sa sémantique (un `ul`, un tableau, un `HkScrollContainer`). Le composant ne la libelle pas.
- L'état vide est `HkEmptyState`, qui se nomme depuis `emptyTitle` ; le slot `list` de l'hôte devrait dire quel volet est lequel si les deux sont ambigus pour un lecteur d'écran.
- Le rail de défilement du volet est de l'habillage décoratif ; le défilement lui-même est natif, si bien qu'un utilisateur au clavier parcourt le volet au focus normal, pas au rail.

## Composants associés

- [AdminTablePage](./admin-table-page.md) — la page de registre : une liste pleine page avec en-tête et états, quand le détail n'a pas besoin de rester à l'écran.
