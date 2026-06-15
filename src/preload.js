const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("gallerie", {
  chooseRoot: () => ipcRenderer.invoke("library:chooseRoot"),
  scanPath: (folderPath) => ipcRenderer.invoke("library:scanPath", folderPath),
  getSettings: () => ipcRenderer.invoke("settings:get"),
  updateSettings: (settings) => ipcRenderer.invoke("settings:update", settings),
  findDuplicates: () => ipcRenderer.invoke("library:findDuplicates"),
  getThumbnailCacheInfo: () => ipcRenderer.invoke("cache:thumbnailInfo"),
  clearThumbnailCache: () => ipcRenderer.invoke("cache:clearThumbnails"),
  chooseImportSource: () => ipcRenderer.invoke("file:chooseImportSource"),
  importMedia: (payload) => ipcRenderer.invoke("file:importMedia", payload),
  deleteMedia: (payload) => ipcRenderer.invoke("file:deleteMedia", payload),
  rotateMedia: (payload) => ipcRenderer.invoke("file:rotateMedia", payload),
  getNextMediaName: (payload) => ipcRenderer.invoke("file:getNextMediaName", payload),
  createPerson: (payload) => ipcRenderer.invoke("person:create", payload),
  chooseYtDlp: () => ipcRenderer.invoke("download:chooseYtDlp"),
  chooseGalleryDl: () => ipcRenderer.invoke("download:chooseGalleryDl"),
  chooseCookies: () => ipcRenderer.invoke("download:chooseCookies"),
  downloadUrl: (payload) => ipcRenderer.invoke("download:url", payload),
  previewGalleryImages: (payload) => ipcRenderer.invoke("download:previewGalleryImages", payload),
  downloadSelectedImages: (payload) => ipcRenderer.invoke("download:selectedImages", payload),
  previewVideos: (payload) => ipcRenderer.invoke("download:previewVideos", payload),
  downloadSelectedVideos: (payload) => ipcRenderer.invoke("download:selectedVideos", payload),
  cancelDownload: () => ipcRenderer.invoke("download:cancel"),
  onLibraryChanged: (callback) => {
    const listener = () => callback();
    ipcRenderer.on("library:changed", listener);
    return () => ipcRenderer.removeListener("library:changed", listener);
  },
  onDownloadProgress: (callback) => {
    const listener = (_event, progress) => callback(progress);
    ipcRenderer.on("download:progress", listener);
    return () => ipcRenderer.removeListener("download:progress", listener);
  },
  getLogPath: () => ipcRenderer.invoke("diagnostics:getLogPath"),
  openLogFile: () => ipcRenderer.invoke("diagnostics:openLogFile"),
  showInFolder: (filePath) => ipcRenderer.invoke("file:showInFolder", filePath)
});
