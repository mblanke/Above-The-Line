const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('atlApp', { state: () => ipcRenderer.invoke('state'), full: v => ipcRenderer.invoke('full', v), ground: () => ipcRenderer.invoke('ground'), quit: () => ipcRenderer.invoke('quit') });
