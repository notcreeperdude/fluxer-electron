# Fluxer Shell

A minimal, unofficial Electron desktop wrapper for a self-hosted
[Fluxer](https://github.com/fluxerapp/fluxer) instance.

No native modules, no code borrowed from the official monorepo — just a
window that loads your server's web app. Voice, video, and screen share
run through Electron's normal Chromium engine, the same way they already
work for you in a browser tab, so there's no risk of the client/server
protocol-version mismatches that affect prebuilt Electron desktop clients.

This is **not** affiliated with the Fluxer project. It's just a thin
wrapper — a substitute for opening your server in a browser tab, with
some native-app niceties layered on top (window chrome, native
right-click menu with spellcheck, etc).

## Features

- Connects to **any** Fluxer server you choose — asks for a URL on first
  run and remembers it (nothing is hardcoded)
- Native-feeling right-click context menu: spelling suggestions, Add to
  Dictionary, Undo/Redo, Cut/Copy/Paste/Select All, Spellcheck toggle
- Voice/video calls and screen sharing via Chromium's built-in WebRTC
  and native screen picker
- External links (invites, etc.) open in your default browser instead
  of inside the app

## Setup

Requires [Node.js](https://nodejs.org/) (v20+ recommended).

```
npm install
npm start
```

On first launch you'll be asked for your server's URL, e.g.
`https://fluxer.example.com`. It's saved locally and remembered for
future launches.

To change server later, press **Ctrl+Shift+S** inside the app.

### Overriding the server via environment variable

Useful for testing without touching the saved config:

```
# Windows (PowerShell)
$env:FLUXER_URL="https://your-server.example"; npm start

# macOS/Linux
FLUXER_URL=https://your-server.example npm start
```

## Building an installer

### Windows

```
npm run dist
```

Output: `dist\Fluxer Setup <version>.exe`

### Linux (AppImage)

Cross-compiling Linux packages from Windows is unreliable (AppImage
packaging needs to create symlinks, which Windows restricts). Build this
one **on Linux** — a real Linux machine, or WSL2 on Windows:

```
npm run dist:linux
```

Output: `dist/Fluxer-<version>.AppImage`

## Notes / limitations

- No auto-update mechanism
- No "Languages…" spellcheck dictionary picker (single-language
  spellcheck only, defaults to `en-US` — change in `main.js` if needed)
- Unsigned builds will trigger a Windows SmartScreen / Linux
  "unknown publisher" warning on first run — that's expected for
  personal/unsigned builds

## License

Use, modify, and share freely.
