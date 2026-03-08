const { contextBridge, ipcRenderer } = require('electron');

// Expose protected methods to renderer process
contextBridge.exposeInMainWorld('electronAPI', {
  // System checks
  checkNodeVersion: () => ipcRenderer.invoke('check-node-version'),
  checkInternet: () => ipcRenderer.invoke('check-internet'),

  // Installation
  installOpenClaw: () => ipcRenderer.invoke('run-install'),
  killInstall: () => ipcRenderer.invoke('kill-install'),

  // Listen to install logs
  onInstallLog: (callback) => {
    ipcRenderer.on('install-log', (event, data) => callback(data));
  },

  // Configuration
  saveConfig: (config) => ipcRenderer.invoke('save-config', config),

  // Browser
  openBrowser: (url) => ipcRenderer.invoke('open-browser', url),

  // Auto-start
  toggleAutostart: (enable) => ipcRenderer.invoke('toggle-autostart', enable),
  checkAutostart: () => ipcRenderer.invoke('check-autostart'),
});
