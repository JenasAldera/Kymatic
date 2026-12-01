const path = require('node:path');
const {
  app,
  BrowserWindow,
  desktopCapturer,
  ipcMain,
  session,
} = require('electron');

let mainWindow;
let sourcesById = new Map();
let selectedSourceId;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 820,
    minWidth: 640,
    minHeight: 520,
    backgroundColor: '#07090d',
    title: 'Kymatic',
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });
  mainWindow.setMenuBarVisibility(false);
  mainWindow.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  mainWindow.webContents.on('will-navigate', (event) => event.preventDefault());

  if (!app.isPackaged) {
    mainWindow.loadURL(process.env.VITE_DEV_SERVER_URL || 'http://127.0.0.1:5173');
  } else {
    mainWindow.loadFile(path.join(__dirname, '..', 'dist', 'index.html'));
  }

  mainWindow.on('closed', () => {
    mainWindow = undefined;
  });
}

function assertTrustedSender(event) {
  if (!mainWindow || event.sender !== mainWindow.webContents) {
    throw new Error('Untrusted desktop-app request.');
  }
}

ipcMain.handle('capture:list-sources', async (event) => {
  assertTrustedSender(event);
  const sources = await desktopCapturer.getSources({
    types: ['screen', 'window'],
    thumbnailSize: { width: 360, height: 210 },
    fetchWindowIcons: true,
  });
  sourcesById = new Map(sources.map((source) => [source.id, source]));
  selectedSourceId = undefined;

  return sources.map((source) => ({
    id: source.id,
    name: source.name,
    thumbnail: source.thumbnail.isEmpty() ? '' : source.thumbnail.toDataURL(),
  }));
});

ipcMain.handle('capture:select-source', (event, sourceId) => {
  assertTrustedSender(event);
  if (typeof sourceId !== 'string' || !sourcesById.has(sourceId)) {
    throw new Error('That capture source is no longer available. Reopen the source picker and try again.');
  }
  selectedSourceId = sourceId;
});

app.whenReady().then(() => {
  session.defaultSession.setDisplayMediaRequestHandler((_request, callback) => {
    const source = selectedSourceId ? sourcesById.get(selectedSourceId) : undefined;
    selectedSourceId = undefined;
    if (!source) {
      callback(null);
      return;
    }

    callback({ video: source, audio: 'loopback' });
  });

  createWindow();
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    createWindow();
  }
});
