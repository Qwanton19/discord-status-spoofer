const { contextBridge, ipcRenderer, shell } = require('electron');

contextBridge.exposeInMainWorld('discordAPI', {
  // Connection
  connect: (appId) => ipcRenderer.invoke('connect-discord', appId),
  disconnect: () => ipcRenderer.invoke('disconnect-discord'),
  
  // Activity
  setActivity: (activity) => ipcRenderer.invoke('set-activity', activity),
  clearActivity: () => ipcRenderer.invoke('clear-activity'),
  
  // Events
  onEvent: (callback) => {
    ipcRenderer.on('discord-event', (event, data) => callback(data));
  },
  onTrayAction: (callback) => {
    ipcRenderer.on('tray-action', (event, action) => callback(action));
  },
  
  // Presets
  getPresets: () => ipcRenderer.invoke('get-presets'),
  savePreset: (preset) => ipcRenderer.invoke('save-preset', preset),
  deletePreset: (presetId) => ipcRenderer.invoke('delete-preset', presetId),
  
  // Config
  loadConfig: () => ipcRenderer.invoke('load-config'),
  saveConfig: (config) => ipcRenderer.invoke('save-config', config),
  
  // External links
  openExternal: (url) => shell.openExternal(url)
});
