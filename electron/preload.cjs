const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('kymaticDesktop', {
  getSources: () => ipcRenderer.invoke('capture:list-sources'),
  selectSource: (sourceId) => ipcRenderer.invoke('capture:select-source', sourceId),
});
