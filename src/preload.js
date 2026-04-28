const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("codefloat", {
  close: () => ipcRenderer.invoke("window:close"),
  minimize: () => ipcRenderer.invoke("window:minimize"),
  setCompact: (compact) => ipcRenderer.invoke("window:compact", compact),
  setPinned: (pinned) => ipcRenderer.invoke("window:pin", pinned)
});
