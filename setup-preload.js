const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('fluxerSetup', {
  saveServerUrl: (url) => ipcRenderer.invoke('save-server-url', url),
});
