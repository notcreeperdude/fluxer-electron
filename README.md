# Fluxer Shell

A minimal, unofficial Electron desktop wrapper for a self-hosted
[Fluxer](https://github.com/fluxerapp/fluxer) instance.

This is not affiliated with the Fluxer project. It's just a thin
wrapper, basically a substitute for opening your server in a browser
tab, with some native app niceties layered on top (window chrome, a
native right-click menu with spellcheck, and so on).

## Why use this

You don't need to keep a browser tab open. It works and feels like a
normal desktop app: its own window, its own taskbar icon, and it
remembers your login separately from your regular browser.

## Setup

Requires [Node.js](https://nodejs.org/) (v20+ recommended).

```
npm install
npm start
```

On first launch you'll be asked for your server's URL, for example
`https://fluxer.example.com`. It's saved locally and remembered for
future launches.

To change server later, press Ctrl+Shift+S inside the app.

### Overriding the server via environment variable

Useful for testing without touching the saved config:

```
# Windows (PowerShell)
$env:FLUXER_URL="https://your-server.example"; npm start

# macOS/Linux
FLUXER_URL=https://your-server.example npm start
```

## Custom icon

Drop your own icon files into a `build/` folder in the project root:

```
build/icon.ico   (Windows, multi-resolution, ideally 16/32/48/256px)
build/icon.png   (Linux, ideally 512x512 or 1024x1024)
```

If you only have a single PNG or JPG, a free converter like
[icoconvert.com](https://icoconvert.com) can generate the `.ico` for
you. Both the running app window and the packaged installer will pick
these up automatically; if the files aren't present, it falls back to
the default Electron icon.

## Building an installer

This is also how you'd package it up to share with friends who want to
connect to the same server (or their own). They just run the installer
and get asked for their server URL on first launch, same as you were.

### Windows

```
npm run dist
```

Output: `dist\Fluxer Setup <version>.exe`

### Linux (AppImage)

Cross-compiling Linux packages from Windows is unreliable, since
AppImage packaging needs to create symlinks, which Windows restricts.
Build this one on Linux, either a real Linux machine or WSL2 on
Windows:

```
npm run dist:linux
```

Output: `dist/Fluxer-<version>.AppImage`

## Notes and limitations

- No auto-update mechanism
- No "Languages..." spellcheck dictionary picker (single-language
  spellcheck only, defaults to en-US, change it in main.js if needed)
- Unsigned builds will trigger a Windows SmartScreen or Linux
  "unknown publisher" warning on first run. That's expected for
  personal, unsigned builds.

## License

Use, modify, and share freely.
