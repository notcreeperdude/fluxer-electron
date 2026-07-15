const { app, BrowserWindow, session, Menu, shell, ipcMain } = require('electron');
const path = require('path');
const fs = require('fs');

const CONFIG_PATH = path.join(app.getPath('userData'), 'config.json');

let mainWindow;
let setupWindow;

// ---------- Config storage (per-user, not part of the repo) ----------

function loadConfig() {
  try {
    return JSON.parse(fs.readFileSync(CONFIG_PATH, 'utf-8'));
  } catch {
    return {};
  }
}

function saveConfig(config) {
  fs.mkdirSync(path.dirname(CONFIG_PATH), { recursive: true });
  fs.writeFileSync(CONFIG_PATH, JSON.stringify(config, null, 2));
}

function getServerUrl() {
  // An env var lets you override without touching the saved config,
  // handy for testing. Otherwise fall back to whatever was saved from
  // the setup screen on a previous run.
  if (process.env.FLUXER_URL) return process.env.FLUXER_URL;
  const config = loadConfig();
  return config.serverUrl || null;
}

function isValidUrl(value) {
  try {
    const url = new URL(value);
    return url.protocol === 'http:' || url.protocol === 'https:';
  } catch {
    return false;
  }
}

// ---------- Setup window (asks for a server URL on first run) ----------

function createSetupWindow() {
  setupWindow = new BrowserWindow({
    width: 480,
    height: 320,
    resizable: false,
    title: 'Fluxer - Setup',
    backgroundColor: '#1e1f22',
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'setup-preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  setupWindow.loadFile(path.join(__dirname, 'setup.html'));

  setupWindow.on('closed', () => {
    setupWindow = null;
  });
}

ipcMain.handle('save-server-url', (event, url) => {
  if (!isValidUrl(url)) {
    return { ok: false, error: 'Enter a full URL, e.g. https://your-server.example' };
  }
  const config = loadConfig();
  config.serverUrl = url.replace(/\/+$/, ''); // strip trailing slash
  saveConfig(config);

  if (setupWindow) {
    setupWindow.close();
  }
  createMainWindow(config.serverUrl);
  return { ok: true };
});

// ---------- Main app window ----------

function createMainWindow(serverUrl) {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 820,
    minWidth: 860,
    minHeight: 560,
    title: 'Fluxer',
    backgroundColor: '#1e1f22',
    autoHideMenuBar: true,
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      spellcheck: true,
      backgroundThrottling: false,
    },
  });

  // Present as a normal desktop Chrome browser rather than "Electron/x.y.z".
  // Fluxer's web app detects the Electron user agent and expects the
  // official desktop preload bridge (update channel info, native APIs,
  // etc). Since this shell doesn't inject any of that, the app was
  // misreading the mismatch as a corrupted install. Spoofing a plain
  // browser UA makes it treat this like any other browser tab instead.
  mainWindow.webContents.setUserAgent(
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36'
  );

  mainWindow.loadURL(serverUrl);

  // Open any target="_blank" links (invite links, external URLs) in the
  // system's default browser instead of inside the app window.
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (!url.startsWith(serverUrl)) {
      shell.openExternal(url);
      return { action: 'deny' };
    }
    return { action: 'allow' };
  });

  // Electron has no built-in context menu, so we build one that matches
  // Chromium's native text-field menu: spelling suggestions, Add to
  // Dictionary, Undo/Redo, Cut/Copy/Paste/Select All, and a Spellcheck
  // on/off toggle.
  mainWindow.webContents.on('context-menu', (event, params) => {
    const menuItems = [];

    if (params.misspelledWord) {
      const suggestions = params.dictionarySuggestions.slice(0, 5);
      if (suggestions.length > 0) {
        for (const suggestion of suggestions) {
          menuItems.push({
            label: suggestion,
            click: () => mainWindow.webContents.replaceMisspelling(suggestion),
          });
        }
      } else {
        menuItems.push({ label: 'No Suggestions', enabled: false });
      }
      menuItems.push({ type: 'separator' });
      menuItems.push({
        label: 'Add to Dictionary',
        click: () =>
          mainWindow.webContents.session.addWordToSpellCheckerDictionary(
            params.misspelledWord
          ),
      });
      menuItems.push({ type: 'separator' });
    }

    if (params.isEditable) {
      menuItems.push(
        { label: 'Undo', role: 'undo', enabled: params.editFlags.canUndo },
        { label: 'Redo', role: 'redo', enabled: params.editFlags.canRedo },
        { type: 'separator' },
        { label: 'Cut', role: 'cut', enabled: params.editFlags.canCut },
        { label: 'Copy', role: 'copy', enabled: params.editFlags.canCopy },
        { label: 'Paste', role: 'paste', enabled: params.editFlags.canPaste },
        { type: 'separator' },
        { label: 'Select All', role: 'selectAll' },
        { type: 'separator' },
        {
          label: 'Spellcheck',
          type: 'checkbox',
          checked: mainWindow.webContents.session.spellCheckerEnabled,
          click: () => {
            const ses = mainWindow.webContents.session;
            ses.spellCheckerEnabled = !ses.spellCheckerEnabled;
          },
        }
      );
    } else if (params.selectionText) {
      menuItems.push({ label: 'Copy', role: 'copy' });
    }

    if (menuItems.length > 0) {
      Menu.buildFromTemplate(menuItems).popup();
    }
  });

  // Backup DevTools toggle (F12 / Ctrl+Shift+I) in case the default
  // shortcut doesn't fire, plus Ctrl+Shift+S to switch servers later.
  mainWindow.webContents.on('before-input-event', (event, input) => {
    const isDevToolsCombo =
      input.key === 'F12' ||
      (input.control && input.shift && input.key.toLowerCase() === 'i');
    if (isDevToolsCombo) {
      mainWindow.webContents.toggleDevTools();
    }

    const isChangeServerCombo =
      input.control && input.shift && input.key.toLowerCase() === 's';
    if (isChangeServerCombo) {
      const config = loadConfig();
      delete config.serverUrl;
      saveConfig(config);
      mainWindow.close();
      createSetupWindow();
    }
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

// ---------- App lifecycle ----------

app.whenReady().then(() => {
  session.defaultSession.setSpellCheckerLanguages(['en-US']);

  session.defaultSession.setPermissionRequestHandler((webContents, permission, callback) => {
    const allowed = ['media', 'audioCapture', 'videoCapture', 'display-capture', 'notifications'];
    callback(allowed.includes(permission));
  });

  session.defaultSession.setDisplayMediaRequestHandler((request, callback) => {
    callback({});
  }, { useSystemPicker: true });

  Menu.setApplicationMenu(null);

  const serverUrl = getServerUrl();
  if (serverUrl) {
    createMainWindow(serverUrl);
  } else {
    createSetupWindow();
  }

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      const url = getServerUrl();
      url ? createMainWindow(url) : createSetupWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
