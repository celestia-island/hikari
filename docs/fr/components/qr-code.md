---
title: QrCode Code QR
icon: qr-code
component:
  layer: layer1
  group: data-display
  order: 170
  vue: HkQrCode
  rust: QrCode
---

# QrCode Code QR

`HkQrCode` rend un code QR scannable à partir d'une charge utile arbitraire — typiquement un URI `otpauth://` pour un enrôlement à deux facteurs. Le code est toujours en modules sombres sur une carte blanche, indépendamment du thème de l'application, pour qu'il reste scannable en mode sombre ; une charge utile vide ou faite seulement d'espaces ne rend aucun code du tout.

- La charge utile est encodée en mode octet avec sélection automatique de version (1–40) et le niveau de correction d'erreur que vous passez, si bien qu'une chaîne plus longue produit simplement un code plus dense.
- Un code à usage unique que l'utilisateur tape relève de [HkOtpInput](./otp-input.md) ; le code QR sert à confier le secret à un autre appareil.
- Un lien de configuration copiable est un [HkCopyBadge](./copy-badge.md) ; le code QR est le jumeau « scannez-moi » de cette chaîne.

## Importation

```tsx
import { HkQrCode } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // QrCode, QrErrorCorrectionLevel
use hikari_components::prelude::*; // rsx!, VNode
```

Les deux formes encodent la même matrice depuis le même encodeur vendu, si bien qu'un code rendu par l'une est identique octet pour octet, en modules, au code rendu par l'autre. La forme Vue réencode dans un `watch` ; la forme Rust réencode à chaque rendu — le même contrat observable pour un hôte qui passe la valeur.

## Charge utile et taille

`value` est la charge utile ; `size` est le carré rendu en pixels CSS (168 par défaut) et `margin` la zone de silence en modules (2 par défaut). Gardez la zone de silence à au moins 2 modules si la carte n'est pas blanche — les scanners ont besoin de la bordure claire pour trouver le code.

La barrière Vue ci-dessous dessine la matrice ; la barrière Rust rend la même charge utile sous forme de grille SVG.

```hikari tsx
import { HkQrCode } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "24px", alignItems: "flex-start" };

export default () => (
  <div style={row}>
    <HkQrCode value="otpauth://totp/hikari:ada@example.com?secret=JBSWY3DPEHPK3PXQ&issuer=hikari" size={168} />
    <HkQrCode value="https://example.com/enrol?token=4f9a" size={120} margin={4} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:24px;align-items:flex-start",
        QrCode {
            value: "otpauth://totp/hikari:ada@example.com?secret=JBSWY3DPEHPK3PXQ&issuer=hikari".to_string(),
            size: 168.0,
        }
        QrCode {
            value: "https://example.com/enrol?token=4f9a".to_string(),
            size: 120.0,
            margin: 4.0,
        }
    }
}
```

## Correction d'erreur

`level` échange de la densité contre de la résilience : `L` (~7 % récupérable), `M` (par défaut, ~15 %), `Q` (~25 %) et `H` (~30 %). Un code imprimé sur une surface qui sera rayée ou photographiée de biais veut `Q` ou `H` ; un code propre à l'écran se contente de `M`. La charge utile décide de la version, si bien qu'un niveau plus élevé sur la même chaîne rend le même carré plus dense.

```hikari tsx
import { HkQrCode } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "16px", alignItems: "flex-start" };

export default () => (
  <div style={row}>
    <HkQrCode value="https://example.com/enrol?token=4f9a" level="L" size={112} />
    <HkQrCode value="https://example.com/enrol?token=4f9a" level="M" size={112} />
    <HkQrCode value="https://example.com/enrol?token=4f9a" level="Q" size={112} />
    <HkQrCode value="https://example.com/enrol?token=4f9a" level="H" size={112} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:16px;align-items:flex-start",
        QrCode {
            value: "https://example.com/enrol?token=4f9a".to_string(),
            level: QrErrorCorrectionLevel::L,
            size: 112.0,
        }
        QrCode {
            value: "https://example.com/enrol?token=4f9a".to_string(),
            level: QrErrorCorrectionLevel::M,
            size: 112.0,
        }
        QrCode {
            value: "https://example.com/enrol?token=4f9a".to_string(),
            level: QrErrorCorrectionLevel::Q,
            size: 112.0,
        }
        QrCode {
            value: "https://example.com/enrol?token=4f9a".to_string(),
            level: QrErrorCorrectionLevel::H,
            size: 112.0,
        }
    }
}
```

## Encres, inversion et légende

`colorDark` et `colorLight` peignent les modules ; `inverse` les échange pour un usage avancé de carte sombre — mais un code clair sur fond sombre est plus difficile à accrocher pour beaucoup de caméras de téléphone, donc la carte claire par défaut reste le choix à fort contraste. `label` rend une légende sous le code *et* devient son nom accessible ; sans libellé, le nom retombe sur le « QR code » localisé.

Le miroir Rust émet un SVG au lieu de peindre un canevas (il n'a aucune opération de canevas) : même grille de modules, même classe `hk-qr-canvas`, même carte. Une charge utile débordante rend la carte claire sans modules dans les deux formes.

```hikari tsx
import { HkQrCode } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "24px", alignItems: "flex-start" };

export default () => (
  <div style={row}>
    <HkQrCode value="https://example.com/enrol?token=4f9a" label="Enrolment link" size={132} />
    <HkQrCode value="https://example.com/enrol?token=4f9a" label="Inverse" size={132} inverse />
    <HkQrCode value="  " label="Nothing to encode" size={132} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:24px;align-items:flex-start",
        QrCode {
            value: "https://example.com/enrol?token=4f9a".to_string(),
            label: "Enrolment link".to_string(),
            size: 132.0,
        }
        QrCode {
            value: "https://example.com/enrol?token=4f9a".to_string(),
            label: "Inverse".to_string(),
            size: 132.0,
            inverse: true,
        }
        QrCode {
            value: "  ".to_string(),
            label: "Nothing to encode".to_string(),
            size: 132.0,
        }
    }
}
```

<!-- api:start -->
## API

### Vue

**Propriétés**

| Nom | Type | Défaut | Obligatoire |
| --- | --- | --- | --- |
| `value` | `String` | `""` | — |
| `size` | `Number` | `168` | — |
| `margin` | `Number` | `2` | — |
| `level` | `String as PropType<QrErrorCorrectionLevel>` | `"M"` | — |
| `colorDark` | `String` | `"#000000"` | — |
| `colorLight` | `String` | `"#ffffff"` | — |
| `inverse` | `Boolean` | `false` | — |
| `label` | `String` | `""` | — |
| `disabled` | `Boolean` | `false` | — |

### Rust

**Propriétés** — `QrCode`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `value` | `String` | `""` | Payload to encode (Vue default `""`); whitespace-only renders nothing. |
| `size` | `f64` | `168.0` | Rendered square size in CSS px (Vue default 168). |
| `margin` | `f64` | `2.0` | Quiet-zone width in modules (Vue default 2). |
| `level` | `QrErrorCorrectionLevel` | `QrErrorCorrectionLevel::M` | Error-correction level (Vue default `"M"`). |
| `color_dark` | `String` | `"#000000".to_string()` | Dark module ink (Vue default `"#000000"`). |
| `color_light` | `String` | `"#ffffff".to_string()` | Light module ink (Vue default `"#ffffff"`). |
| `inverse` | `bool` | `false` | Swap dark/light (advanced use with a dark card; Vue default false). |
| `label` | `String` | `""` | Optional caption under the QR (also the accessible name when set). |
| `disabled` | `bool` | `false` | Declared in Vue and never read there — kept inert for prop parity (see the header delta). |

<!-- api:end -->

## Accessibilité

- Le code est une image avec un nom : `role="img"` plus `aria-label`, qui est le `label` quand il est fourni et le « QR code » localisé sinon. Un nom nu « QR code » ne dit rien à un utilisateur de lecteur d'écran sur ce qui est scanné — passez `label` chaque fois que la charge utile a un but pertinent pour un humain.
- La légende est du texte visible, pas un remplacement du nom : les technologies d'assistance lisent le nom, les utilisateurs voyants lisent la légende.
- Rien dans la carte n'est focalisable et aucun événement n'est émis ; le code QR est une surface statique.
- La carte claire est délibérée, pas décorative : le mode sombre ne doit pas recolorer les modules, parce qu'un code à faible contraste ou inversé échoue au scan. Vérifiez le contraste des couples `colorDark` / `colorLight` personnalisés avant de les livrer.

## Composants associés

- [HkCopyBadge](./copy-badge.md) — la version textuelle copiable du même jeton d'enrôlement.
- [HkOtpInput](./otp-input.md) — le champ de code à usage unique tapé, l'autre moitié d'un flux à deux facteurs.
- [Comment](./comment.md) — le bloc de commentaire, quand une cible de scan est partagée dans une note filée.
