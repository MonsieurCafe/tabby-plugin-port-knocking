# tabby-port-knocking

**English** | [Français](README.fr.md)

Port knocking inside [Tabby](https://github.com/Eugeny/tabby): a settings page that sends a TCP knock sequence to the host of an existing SSH profile, with or without opening the connection.

No external binary, no `ProxyCommand`, no change to Tabby itself. The plugin uses only public plugin APIs and Node's `net` module.

![Port knocking settings page](tabby-plugin-port-knocking.png)

## Features

- Lists your existing **SSH profiles** (name and host, read-only) in a dedicated **Port knocking** settings page.
- Two actions per profile:
  - **Knock**: sends the sequence only.
  - **Knock + SSH**: sends the sequence, waits for the firewall to apply it, then opens the profile with Tabby's native SSH client.
- Global port sequence, delay between SYNs and post-knock wait, all configurable and persisted.
- Shows the date and time of the last knock per profile (French `dd/mm/yyyy hh:mm:ss` format), kept across sessions.
- A simple knock never writes to the vault and never asks for the vault passphrase.
- Works with IPv4 targets; hostnames are resolved to IPv4 explicitly.

## Requirements

- Tabby 1.0.x (Angular 15 based).
- A port-knocking daemon or firewall rule on the server side (for example `knockd`, or an `nftables` set driven by a knock daemon).
- The sequence configured in the plugin must match the sequence configured on the target server.

## Installation

### From npm (recommended)

Once published, open Tabby → **Settings → Extensions**, search for `Port knocking` (or `tabby-port-knocking`) and click **Install**, then restart Tabby.

### Manual installation from GitHub

1. Download the release archive (`.tgz`) or clone this repository.
2. Copy the plugin into Tabby's plugin directory, under `node_modules/tabby-port-knocking`:

   | Platform | Directory |
   |---|---|
   | Windows | `%APPDATA%\tabby\plugins\node_modules\` |
   | macOS | `~/Library/Application Support/tabby/plugins/node_modules/` |
   | Linux | `~/.config/tabby/plugins/node_modules/` |
   | Tabby portable | `<Tabby folder>\data\plugins\node_modules\` |

3. The folder must contain `package.json` and `dist/index.js`.
4. Restart Tabby.

Alternatively, from the plugins directory:

```bash
npm install --prefix "<plugins directory>" /path/to/tabby-port-knocking-1.0.0.tgz
```

A local package cannot be installed from the Extensions page: that page only installs from npm.

## Usage

1. Open **Settings → Port knocking**.
2. Enter the port sequence, for example `12345,23456,34567`, then click **Save**.
3. In the profile list, click:
   - **Knock** to send the sequence only;
   - **Knock + SSH** to send it and then connect.

The sequence is global: it applies to every profile listed. Change it before switching to a server that uses a different sequence.

The port stays open for as long as the server-side rule allows (for example a firewall timeout set by the knock daemon). Re-knock when it expires.

## How it works

- Each port of the sequence is contacted with a TCP `connect()`; the SYN is what the knock daemon observes. The socket is closed immediately after.
- The profile's host is resolved to **IPv4** before knocking, because classic knock daemons only listen on IPv4.
- The last knock timestamp is stored per profile in the renderer's `localStorage`, so it survives restarts and page reloads.

## Security notes

- The port sequence is a shared secret. It is stored in Tabby's configuration, which is encrypted when the vault is enabled.
- The last-knock timestamp is stored in `localStorage` and is **not** encrypted; it only contains a date.
- The plugin reads the profile list (name and host) and never reads passwords or private keys. A simple knock does not touch the vault.
- Port knocking is a curtain, not an authentication mechanism: use unguessable ports, short opening windows and, ideally, `fail2ban` on the exposed services.

## Limitations

- Profiles that use a **jump host**: the final connection is made from the jump host, not from your machine, so the knock must target the entry point (or the jump host must stay permanently allowed).
- IPv4 only.
- No field is added to Tabby's SSH profile editor: `tabby-ssh` does not expose that kind of extension, so the plugin provides its own settings page.

## Build from source

```bash
npm install
npm run build
```

The bundle is written to `dist/index.js`. External modules: `tabby-core`, `tabby-settings`, `@angular/*`, `net`, `dns`.

A load test is available:

```bash
npm test
```

## License

MIT © 2026 MonsieurCafe
