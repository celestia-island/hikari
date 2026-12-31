---
title: Clavier virtuel
icon: keyboard
component:
  layer: layer3
  group: window-desktop
  order: 160
  vue: HkVirtualKeyboard
---

# VirtualKeyboard

`HkVirtualKeyboard` est le clavier à l'écran d'une session distante : trois dispositions pour un seul contrat de touches, et aucun transport à lui. L'hôte le rend sous la surface de session et transmet les événements `key` à ce qui les porte jusqu'à la machine — le composant ne possède ni connexion, ni session, ni le sens d'un modificateur.

- Utilisez-le quand l'appareil de l'opérateur ne peut pas taper dans la machine autrement : téléphone, tablette, borne.
- C'est une **source** de touches, pas un émulateur de clavier : chaque touche rapporte une paire appui/relâchement de `KeyboardEvent.code` du DOM, et ce que le distant en fait revient à l'hôte.
- Ce composant est **Vue uniquement** — la crate Rust n'a pas de surface de saisie distante.

## Importation

```tsx
import { HkVirtualKeyboard, type VirtualKeyboardLayout, type VirtualKeyboardPlatform } from "@celestia-island/hikari";
```

`HkVirtualKeyboard` prend cinq props, deux événements et une méthode exposée :

- `layout` (`"native"`, `"virtual"` ou `"gaming"`, par défaut `"native"`) choisit la forme du clavier ;
- `disabled` (par défaut `false`) coupe toutes les touches ;
- `key` rapporte `(code: string, down: boolean)` avec les noms de `code` du DOM — `KeyW`, `ShiftLeft`, `Digit1`, `Numpad7`, …
- La disposition native ajoute un troisieme argument, le KeyboardEvent.key rapporte par l entree cachee : le Shift/Caps du clavier logiciel du systeme et toute disposition non americaine vivent dans key, jamais dans code ; un hote qui traduit du texte imprimable (une voie keysym X11, un champ de texte) doit le preferer et se rabattre sur code pour les dispositions a boutons, qui emettent deux arguments.
- `openSystemKeyboard()` (exposé sur la ref du composant) focalise l'`<input>` caché et appelle `navigator.virtualKeyboard.show()` quand l'API Virtual Keyboard existe. C'est un no-op quand `disabled`. Le composant ne dessine aucun bouton d'appel : le host rend le déclencheur dans son propre pied de page (un `HkIconButton` est le contrôle de la maison) et appelle cette méthode quand `layout` vaut `native`.

Trois props et un événement de plus configurent la plateforme et la saisie d'accords : `platform` choisit les noms des touches modificatrices, `chordMode` choisit si les modificateurs se verrouillent ou restent maintenus, `zones` contrôle les zones supplémentaires ouvertes (v-model:zones), et `update:zones` rapporte la liste suivante quand une zone change. Les sections ci-dessous décrivent le comportement exact ; les props et événements existants gardent leur sens.

## Les trois dispositions

**native** n'est qu'un `<input>` visuellement masqué — ce dont tout navigateur mobile a besoin avant d'afficher le clavier du système. Le bouton de pied de page du host appelle `openSystemKeyboard()` pour le focaliser. Les frappes saisies dans cet input sont rapportées via `key` comme toute autre pression : le host consomme un seul flux quel que soit le layout.

**virtual** est un clavier à l'écran standard de style ANSI. Ses cinq rangées de base (chiffres, QWERTY, rangée de repos, Maj, rangée du bas) sont toujours visibles et suivent le clavier physique. Les zones supplémentaires — rangée de fonctions (`Esc` + `F1`–`F12`), bloc de navigation (`Ins`/`Home`/`PgUp`, `Del`/`End`/`PgDn` et flèches) et pavé numérique — se basculent via un `HkIconButtonGroup` de boutons d'icône avec tooltips standard, désactivées par défaut. La rangée de fonctions est au-dessus des rangées de base ; la navigation et le pavé numérique sont en dessous, côte à côte quand le popover est large et empilés quand il est étroit. Chaque rangée et bloc est une piste flex/grid compressible : le clavier tient dans un popover de largeur téléphone sans défilement horizontal. Les modificateurs (`Shift`/`Ctrl`/`Alt`/`Meta` ; `Caps Lock` reste un tap momentané) suivent une machine maintien/verrou : `pointerdown` émet `down` immédiatement et capture le pointeur (glisser hors de la touche ne perd pas le maintien), `pointerup`/`pointercancel` le termine ; maintenir un modificateur avec un doigt pendant qu'on tape une autre touche forme un **accord** — `down`/`up` de la touche suivent le `down` déjà émis, et le `up` du modificateur arrive à la libération de son pointeur, sans verrou ; un tap court sans autre touche **verrouille** le modificateur (`aria-pressed="true"`, `data-latched`) jusqu'à la prochaine touche non-modificatrice complétée, dont le `up` est d'abord émis puis tous les modificateurs verrouillés dans l'ordre inverse ; taper à nouveau le même modificateur le déverrouille ; `pointercancel` et la perte de capture annulent sans verrouiller.

**gaming** est le pavé qu'un jeu réclame : WASD sous la main gauche, une Space large sous le pouce, Shift et Ctrl à côté, et les chiffres 1–6 au-dessus. Ses modificateurs sont **maintenus** pendant l'appui au lieu d'être verrouillés, parce qu'un jeu consomme un shift maintenu — relâcher la touche relâche le modificateur. La disposition gaming est conservée pour compatibilité seulement.

```hikari tsx
import { HkVirtualKeyboard, type VirtualKeyboardLayout } from "@celestia-island/hikari";
import { ref } from "vue";

const layouts: VirtualKeyboardLayout[] = ["native", "virtual", "gaming"];
const current = ref<VirtualKeyboardLayout>("virtual");
const log = ref<string[]>([]);

export default () => (
  <div>
    <div style={{ display: "flex", gap: "8px", marginBottom: "8px" }}>
      {layouts.map((layout) => (
        <button type="button" key={layout} onClick={() => { current.value = layout; }}>
          {layout}
        </button>
      ))}
    </div>
    <HkVirtualKeyboard
      layout={current.value}
      onKey={(code: string, down: boolean) => {
        log.value = [...log.value, `${code} ${down ? "down" : "up"}`].slice(-8);
      }}
    />
    <p>{log.value.join(" · ") || "no keys yet"}</p>
  </div>
);
```

## Le contrat des touches

Chaque touche est un vrai `<button>` : focalisable, annoncée avec son propre nom, activable par un utilisateur clavier. Chaque touche affiche sa légende physique (`Shift`, `Ctrl`, `Esc`, `Space`, …) tandis que son nom accessible est le nom de touche localisé. Une touche momentanée (lettres, chiffres, espace, flèches) presse sur `pointerdown` et relâche sur `pointerup`, `pointercancel` et perte de capture du pointeur ; le pointeur est capturé à l'appui, donc glisser hors de la touche garde le maintien jusqu'au relâchement. Plusieurs appuis de la même touche pendant qu'elle est tenue ne rapportent rien — la paire down/up est équilibrée.

Un modificateur suit la machine maintien/verrou décrite pour `virtual` quand cette machine est active : avec la machine à verrou (le défaut de la disposition virtuelle, ou `chordMode=true`), un tap court le verrouille, le maintenir forme l'accord avec la touche suivante, taper à nouveau le déverrouille, et la prochaine touche non-modificatrice complétée libère tous les verrous après son propre `up` ; avec `chordMode=false`, les modificateurs restent maintenus et ne se verrouillent jamais. `aria-pressed` porte l'état verrouillé, donc les technologies d'assistance lisent un modificateur verrouillé comme un toggle ; un modificateur maintenu n'est pas un toggle et ne l'expose pas.

`disabled` coupe le clavier : chaque touche est refusée, aucun événement `key` ne sort du composant, et les bascules de zones restent utilisables — une bascule n'émet jamais `key`, mais elle émet `update:zones` avec la liste suivante (en mode contrôlé ou non, et même avec `disabled`). Activer `disabled`, changer `layout` ou démonter le composant libère tout ce qui était tenu ou verrouillé — y compris les touches tenues dans l'input natif, suivies à travers un déplacement de focus — car un clavier retiré ne doit jamais laisser un modificateur distant coincé. Un changement de layout ferme aussi les zones supplémentaires : la liste non contrôlée revient à vide sans rien émettre, et un hôte contrôlé reçoit `update:zones` avec une liste vide.


Les hôtes traduisent ces événements. Un hôte de type RDP associe `code` directement à un code d'analyse et ignore le glyphe. Un hôte de voie console (keysyms X11) préfère le glyphe que la disposition NATIVE joint — le caractère déjà majuscule et correct pour la disposition — et n'associe lui-même les `code` imprimables que dans les dispositions À BOUTONS, qui ne portent aucun glyphe (un bouton est une position physique). Ne traitez le glyphe comme du texte que s'il est exactement un caractère imprimable : l'entrée native rapporte aussi `Dead`, `Unidentified`, `Process` et des valeurs à plusieurs caractères comme `Enter`, et un hôte ne doit pas les traduire. La disposition native relaie tout ce que rapporte le clavier du système, y compris des codes hors de l'étude fixe ; un hôte ignore les codes qu'il ne connaît pas.

## Touches modificatrices selon la plateforme

`platform` ne change que les touches modificatrices et leurs noms accessibles : "windows" (par défaut) affiche Ctrl / Alt / Win, "macos" affiche Control / Option / Command, et "linux" affiche Ctrl / Alt / Super. Les valeurs de `code` DOM émises sont identiques sur toutes les plateformes — ControlLeft, AltLeft, MetaLeft et les autres — si bien que la correspondance clé de l'hôte ne dépend jamais de la plateforme choisie.

## Mode accord et zones

`chordMode` sélectionne la machine d'état des modificateurs : non défini garde le défaut de la disposition (la disposition virtuelle verrouille, la disposition gaming maintient), `true` fait verrouiller un tap court de modificateur pour la saisie d'accords dans toute disposition, et `false` fait toujours maintenir les modificateurs — down à l'appui, up au relâchement, sans verrou ni `aria-pressed`. Changer `chordMode` pendant qu'un élément est tenu relâche tout ce que le clavier tient, comme un changement de disposition.

`zones` transforme la liste des zones supplémentaires en valeur contrôlée `v-model:zones` : l'hôte passe les noms des zones ouvertes — `function`, `navigation` et `numpad` — et reçoit `update:zones` avec la liste suivante quand la barre d'outils change. Quand `zones` n'est pas défini, le composant possède la liste et démarre toutes zones fermées, si bien que les hôtes existants n'ont rien à changer. Changer `layout` ferme les zones supplémentaires : la liste non contrôlée revient à vide sans émettre `update:zones`, et un hôte contrôlé reçoit `update:zones` avec une liste vide.

<!-- api:start -->
## API

### Vue

**Propriétés**

| Nom | Type | Défaut | Obligatoire |
| --- | --- | --- | --- |
| `layout` | `String as PropType<VirtualKeyboardLayout>` | `"native"` | — |
| `disabled` | `Boolean` | `false` | — |
| `platform` | `String as PropType<VirtualKeyboardPlatform>` | `"windows"` | — |
| `chordMode` | <code>Boolean as PropType&lt;boolean &#124; undefined&gt;</code> | `undefined` | — |
| `zones` | `Array as PropType<string[]>` | `undefined` | — |

**Événements**

| Événement | Argument |
| --- | --- |
| `key` | `string, boolean, string` |
| `update:zones` | `string[]` |

<!-- api:end -->

## Accessibilité

- Le clavier entier est un `group` étiqueté ("Virtual keyboard") ; les zones supplémentaires sont des `group` étiquetés et le groupe des bascules de zone est un `HkIconButtonGroup` (mode multiple) dont les boutons d'icône portent des tooltips standard et `aria-pressed`.
- Les touches sont des boutons avec un nom accessible : les touches à un caractère utilisent leur légende, les touches nommées leur nom localisé (`Escape`, `Page Up`, `Num Lock`, …).
- Un modificateur verrouillé expose `aria-pressed` ; une touche ou un modificateur maintenu ne l'expose pas, car un maintien n'est pas un toggle.
- L'input caché du layout native est la seule cible qui appelle le clavier du système ; il est visuellement masqué et hors de l'ordre de tabulation (`tabindex="-1"`, toujours focalisable par programme via `openSystemKeyboard()`). Le bouton de pied de page du host est le contrôle visible ; le composant n'en rend aucun.
- Limites honnêtes : pas de touches mortes, pas de séquences de composition ni de dispositions internationales dans l'étude virtual et gaming — le clavier envoie des codes DOM bruts et la disposition du distant décide de ce qu'ils impriment.

## Composants associés

- [RemoteInputDock](./remote-input-dock.md) — la barre de dock qui héberge généralement ce clavier dans un popover.
- [VirtualMousePad](./virtual-mouse-pad.md) — la moitié pointeur de la même surface de contrôle distant.
