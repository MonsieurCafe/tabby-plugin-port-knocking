# tabby-port-knocking

[English](README.md) | **Français**

Port knocking dans [Tabby](https://github.com/Eugeny/tabby) : une page de réglages qui envoie une séquence de ports TCP vers l'hôte d'un profil SSH existant, avec ou sans ouverture de la connexion.

Aucun binaire externe, aucun `ProxyCommand`, aucune modification de Tabby. Le plugin n'utilise que les API publiques des plugins et le module `net` de Node.

![Page de réglages Port knocking](tabby-plugin-port-knocking.png)

## Fonctionnalités

- Liste vos **profils SSH** existants (nom et hôte, en lecture seule) dans une page de réglages dédiée **Port knocking**.
- Deux actions par profil :
  - **Knock** : envoie uniquement la séquence.
  - **Knock + SSH** : envoie la séquence, attend l'application de la règle pare-feu, puis ouvre le profil avec le client SSH natif de Tabby.
- Séquence de ports globale, délai entre deux SYN et attente après le knock, configurables et persistés.
- Affiche la date et l'heure du dernier knock par profil (format français `jj/mm/aaaa hh:mm:ss`), conservées entre les sessions.
- Un simple knock n'écrit rien dans le coffre-fort et ne demande jamais la phrase secrète.
- Cibles IPv4 ; les noms d'hôtes sont résolus explicitement en IPv4.

## Prérequis

- Tabby 1.0.x (basé sur Angular 15).
- Un démon de port knocking ou une règle pare-feu côté serveur (par exemple `knockd`, ou un ensemble `nftables` piloté par un démon).
- La séquence configurée dans le plugin doit correspondre à celle du serveur ciblé.

## Installation

### Depuis npm (recommandé)

Une fois publié, ouvrez Tabby → **Paramètres → Extensions**, cherchez `Port knocking` (ou `tabby-port-knocking`), cliquez sur **Installer**, puis redémarrez Tabby.

### Installation manuelle depuis GitHub

1. Téléchargez l'archive de release (`.tgz`) ou clonez ce dépôt.
2. Copiez le plugin dans le dossier des plugins de Tabby, sous `node_modules/tabby-port-knocking` :

   | Plateforme | Dossier |
   |---|---|
   | Windows | `%APPDATA%\tabby\plugins\node_modules\` |
   | macOS | `~/Library/Application Support/tabby/plugins/node_modules/` |
   | Linux | `~/.config/tabby/plugins/node_modules/` |
   | Tabby portable | `<dossier Tabby>\data\plugins\node_modules\` |

3. Le dossier doit contenir `package.json` et `dist/index.js`.
4. Redémarrez Tabby.

Autre possibilité, depuis le dossier des plugins :

```bash
npm install --prefix "<dossier des plugins>" /chemin/vers/tabby-port-knocking-1.0.0.tgz
```

Un paquet local ne peut pas être installé depuis la page Extensions : celle-ci n'installe que depuis npm.

## Utilisation

1. Ouvrez **Paramètres → Port knocking**.
2. Saisissez la séquence de ports, par exemple `12345,23456,34567`, puis cliquez sur **Enregistrer**.
3. Dans la liste des profils, cliquez sur :
   - **Knock** pour envoyer uniquement la séquence ;
   - **Knock + SSH** pour l'envoyer puis se connecter.

La séquence est globale : elle s'applique à tous les profils listés. Modifiez-la avant de passer à un serveur qui utilise une séquence différente.

Le port reste ouvert tant que la règle côté serveur l'autorise (par exemple un timeout configuré dans le démon de knock). Relancez un knock à l'expiration.

## Fonctionnement

- Chaque port de la séquence est contacté par un `connect()` TCP ; c'est le SYN que le démon de knock observe. La socket est fermée immédiatement après.
- L'hôte du profil est résolu en **IPv4** avant le knock, car les démons classiques n'écoutent qu'en IPv4.
- L'horodatage du dernier knock est stocké par profil dans le `localStorage` du renderer, ce qui le conserve après redémarrage et rechargement de la page.

## Sécurité

- La séquence de ports est un secret partagé. Elle est stockée dans la configuration de Tabby, chiffrée lorsque le coffre-fort est activé.
- L'horodatage du dernier knock est stocké dans `localStorage` et n'est **pas** chiffré ; il ne contient qu'une date.
- Le plugin lit la liste des profils (nom et hôte) et ne lit jamais les mots de passe ni les clés privées. Un simple knock ne touche pas au coffre-fort.
- Le port knocking est un rideau, pas une authentification : utilisez des ports imprévisibles, des fenêtres d'ouverture courtes et, si possible, `fail2ban` sur les services exposés.

## Limites

- Profils passant par un **jump host** : la connexion finale part du jump host, pas de votre machine ; le knock doit donc cibler le point d'entrée (ou le jump host doit rester autorisé en permanence).
- IPv4 uniquement.
- Aucun champ n'est ajouté dans l'éditeur de profil SSH de Tabby : `tabby-ssh` n'expose pas ce type d'extension, le plugin fournit donc sa propre page de réglages.

## Compilation

```bash
npm install
npm run build
```

Le bundle est produit dans `dist/index.js`. Modules externes : `tabby-core`, `tabby-settings`, `@angular/*`, `net`, `dns`.

Un test de chargement est disponible :

```bash
npm test
```

## Licence

MIT © 2026 MonsieurCafe
