const { app, BrowserWindow, ipcMain, Tray, Menu, nativeImage } = require('electron');
const path = require('path');
const fs = require('fs');
const DiscordIPC = require('./discord-ipc');

let mainWindow = null;
let tray = null;
let discordClient = null;
let isQuitting = false;

// Default Application ID - works out of the box for text-only presence
// For custom images, users would need their own ID from discord.com/developers
const DEFAULT_APP_ID = '1234567890123456789';
const PRESETS_DIR = path.join(app.getPath('userData'), 'presets');
const CONFIG_FILE = path.join(app.getPath('userData'), 'config.json');

// Ensure presets directory exists
if (!fs.existsSync(PRESETS_DIR)) {
  fs.mkdirSync(PRESETS_DIR, { recursive: true });
}

function loadConfig() {
  try {
    if (fs.existsSync(CONFIG_FILE)) {
      return JSON.parse(fs.readFileSync(CONFIG_FILE, 'utf8'));
    }
  } catch (e) {}
  return { lastPreset: null, autoConnect: false };
}

function saveConfig(config) {
  fs.writeFileSync(CONFIG_FILE, JSON.stringify(config, null, 2));
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 500,
    height: 680,
    minWidth: 400,
    minHeight: 500,
    show: true,
    icon: path.join(__dirname, '../assets/icon.png'),
    autoHideMenuBar: true,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'preload.js')
    }
  });
  
  // Remove the menu bar completely
  Menu.setApplicationMenu(null);

  mainWindow.loadFile(path.join(__dirname, 'renderer/index.html'));

  mainWindow.on('close', (event) => {
    if (!isQuitting) {
      event.preventDefault();
      mainWindow.hide();
    }
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

function createTray() {
  let trayIcon;
  
  try {
    const iconPath = path.join(__dirname, '../assets/icon.png');
    console.log('Looking for icon at:', iconPath);
    console.log('Icon exists:', fs.existsSync(iconPath));
    
    if (fs.existsSync(iconPath)) {
      trayIcon = nativeImage.createFromPath(iconPath);
      console.log('Icon loaded from file, size:', trayIcon.getSize());
    }
    
    // Fallback: create a simple colored icon programmatically
    if (!trayIcon || trayIcon.isEmpty()) {
      console.log('Creating fallback icon...');
      // A 16x16 purple Discord icon (embedded as base64)
      const purpleIconBase64 = 'iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAYAAAAf8/9hAAAAUklEQVQ4T2NkoBAwUqifYdQABjZ2GPoZqgeWMPv//z0DA8N/DAz/GBj+MfzPyMTAAFBpJ2RIcQoWNsGGBgYGFiAWhgdAnjf8jFgU2QaKsOlZYAcjF2QWqJqBzsDAwMDwBzAfMgaqB+gOCpOYHh4AhxALLBhBa5sAAAAASUVORK5CYII=';
      trayIcon = nativeImage.createFromDataURL('data:image/png;base64,' + purpleIconBase64);
    }
    
    tray = new Tray(trayIcon);
    updateTrayMenu(false);
    console.log('Tray created successfully');
  } catch (e) {
    console.error('Failed to create tray icon:', e);
  }
}

function updateTrayMenu(connected) {
  const contextMenu = Menu.buildFromTemplate([
    { 
      label: connected ? 'Connected to Discord' : 'Not connected',
      enabled: false
    },
    { type: 'separator' },
    {
      label: 'Show Window',
      click: () => {
        if (mainWindow) {
          mainWindow.show();
          mainWindow.focus();
        }
      }
    },
    {
      label: connected ? 'Disconnect' : 'Connect',
      click: () => {
        if (mainWindow) {
          mainWindow.webContents.send('tray-action', connected ? 'disconnect' : 'connect');
        }
      }
    },
    { type: 'separator' },
    {
      label: 'Quit',
      click: () => {
        isQuitting = true;
        if (discordClient) {
          discordClient.disconnect();
        }
        app.quit();
      }
    }
  ]);
  
  tray.setToolTip('Discord Status');
  tray.setContextMenu(contextMenu);
}

// IPC Handlers
ipcMain.handle('connect-discord', async (event, customAppId) => {
  return new Promise((resolve, reject) => {
    // Disconnect any existing client first
    if (discordClient) {
      discordClient.disconnect();
      discordClient = null;
    }

    if (!customAppId) {
      reject('No Application ID provided');
      return;
    }

    const appId = customAppId;
    console.log('Connecting with App ID:', appId);
    
    discordClient = new DiscordIPC(appId);
    
    discordClient.on('ready', (data) => {
      console.log('Discord ready event received');
      updateTrayMenu(true);
      event.sender.send('discord-event', { type: 'ready', data });
    });

    discordClient.on('disconnected', () => {
      console.log('Discord disconnected');
      updateTrayMenu(false);
      event.sender.send('discord-event', { type: 'disconnected' });
    });

    discordClient.on('event', (data) => {
      event.sender.send('discord-event', { type: 'event', data });
    });

    discordClient.connect()
      .then(() => {
        console.log('Discord IPC connected successfully');
        updateTrayMenu(true);
        resolve({ success: true, message: 'Connected to Discord' });
      })
      .catch((err) => {
        console.error('Discord IPC connection failed:', err);
        discordClient = null;
        reject(err.message || 'Connection failed');
      });
  });
});

ipcMain.handle('disconnect-discord', async () => {
  if (discordClient) {
    discordClient.disconnect();
    discordClient = null;
    updateTrayMenu(false);
  }
  return { success: true };
});

ipcMain.handle('set-activity', async (event, activity) => {
  console.log('set-activity called, connected:', discordClient?.connected);
  console.log('activity:', JSON.stringify(activity, null, 2));
  
  if (!discordClient) {
    throw new Error('Not connected to Discord. Click Connect first.');
  }
  
  if (!discordClient.connected) {
    throw new Error('Connection lost. Please reconnect.');
  }
  
  try {
    const result = await discordClient.setActivity(activity);
    console.log('setActivity result:', result);
    return { success: true };
  } catch (err) {
    console.error('setActivity error:', err);
    throw new Error(err.message || 'Failed to set activity');
  }
});

ipcMain.handle('clear-activity', async () => {
  if (!discordClient || !discordClient.connected) {
    return { success: true };
  }
  
  try {
    await discordClient.setActivity({});
    return { success: true };
  } catch (err) {
    throw new Error(err.message);
  }
});

ipcMain.handle('get-presets', async () => {
  try {
    const files = fs.readdirSync(PRESETS_DIR).filter(f => f.endsWith('.json'));
    return files.map(file => {
      const content = JSON.parse(fs.readFileSync(path.join(PRESETS_DIR, file), 'utf8'));
      return { id: file.replace('.json', ''), name: content.name || file, config: content };
    });
  } catch (e) {
    return [];
  }
});

ipcMain.handle('save-preset', async (event, preset) => {
  const fileName = preset.id || Date.now().toString();
  const filePath = path.join(PRESETS_DIR, `${fileName}.json`);
  fs.writeFileSync(filePath, JSON.stringify(preset.config, null, 2));
  return { success: true, id: fileName };
});

ipcMain.handle('delete-preset', async (event, presetId) => {
  const filePath = path.join(PRESETS_DIR, `${presetId}.json`);
  if (fs.existsSync(filePath)) {
    fs.unlinkSync(filePath);
  }
  return { success: true };
});

ipcMain.handle('load-config', async () => {
  return loadConfig();
});

ipcMain.handle('save-config', async (event, config) => {
  saveConfig(config);
  return { success: true };
});

// App lifecycle
app.whenReady().then(() => {
  createWindow();
  createTray();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('before-quit', () => {
  isQuitting = true;
  if (discordClient) {
    discordClient.disconnect();
  }
});

// On Windows, restore window from tray on second instance
app.on('second-instance', () => {
  if (mainWindow) {
    mainWindow.show();
    mainWindow.focus();
  }
});

// Single instance lock
const gotTheLock = app.requestSingleInstanceLock();
if (!gotTheLock) {
  app.quit();
}
