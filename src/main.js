const { app, BrowserWindow, ipcMain, screen } = require("electron");
const path = require("path");

let mainWindow;

function createWindow() {
  const { width } = screen.getPrimaryDisplay().workAreaSize;

  mainWindow = new BrowserWindow({
    width: 380,
    height: 560,
    x: Math.max(24, width - 420),
    y: 64,
    minWidth: 270,
    minHeight: 118,
    frame: false,
    transparent: true,
    resizable: true,
    alwaysOnTop: true,
    skipTaskbar: false,
    backgroundColor: "#00000000",
    title: "CodeFloat",
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false
    }
  });

  mainWindow.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });
  mainWindow.setAlwaysOnTop(true, "screen-saver");
  mainWindow.loadFile(path.join(__dirname, "index.html"));
}

app.whenReady().then(() => {
  createWindow();

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") {
    app.quit();
  }
});

ipcMain.handle("window:minimize", () => {
  mainWindow?.minimize();
});

ipcMain.handle("window:close", () => {
  mainWindow?.close();
});

ipcMain.handle("window:compact", (_event, compact) => {
  if (!mainWindow) return;

  if (compact) {
    mainWindow.setMinimumSize(260, 108);
    mainWindow.setSize(290, 126, true);
  } else {
    mainWindow.setMinimumSize(270, 118);
    mainWindow.setSize(380, 560, true);
  }
});

ipcMain.handle("window:pin", (_event, pinned) => {
  mainWindow?.setAlwaysOnTop(Boolean(pinned), "screen-saver");
  return mainWindow?.isAlwaysOnTop() ?? false;
});
