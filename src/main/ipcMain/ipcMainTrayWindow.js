import { ipcMain } from "electron";

ipcMain.on("open-tray-window", (event, query) => {
  const { windowName } = query;
  windowManager.createWindow(windowName, windowOptions, "trayWindow", {});
});