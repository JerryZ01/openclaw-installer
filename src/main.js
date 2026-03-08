const { app, BrowserWindow, ipcMain, shell } = require('electron');
const path = require('path');
const { spawn } = require('child_process');
const fs = require('fs');
const os = require('os');

let mainWindow;
let installProcess = null;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 800,
    height: 700,
    minWidth: 700,
    minHeight: 600,
    resizable: true,
    maximizable: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
    icon: path.join(__dirname, '../assets/icon.png'),
    show: false,
    backgroundColor: '#1a1a2e',
  });

  mainWindow.loadFile(path.join(__dirname, 'renderer/index.html'));

  mainWindow.once('ready-to-show', () => {
    mainWindow.show();
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
    if (installProcess) {
      installProcess.kill();
    }
  });
}

app.whenReady().then(createWindow);

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    createWindow();
  }
});

// Check Node.js version
ipcMain.handle('check-node-version', async () => {
  try {
    const { execSync } = require('child_process');
    const version = execSync('node --version').toString().trim();
    const majorVersion = parseInt(version.slice(1).split('.')[0]);
    return {
      success: majorVersion >= 22,
      version: version,
      majorVersion: majorVersion,
    };
  } catch (error) {
    return {
      success: false,
      version: 'Not found',
      error: error.message,
    };
  }
});

// Check internet connectivity
ipcMain.handle('check-internet', async () => {
  const https = require('https');
  return new Promise((resolve) => {
    const req = https.get('https://openclaw.ai', { timeout: 5000 }, (res) => {
      resolve({ success: res.statusCode === 200 });
    });
    req.on('error', () => resolve({ success: false }));
    req.on('timeout', () => {
      req.destroy();
      resolve({ success: false });
    });
  });
});

// Run OpenClaw installer
ipcMain.handle('run-install', async () => {
  return new Promise((resolve) => {
    const powershell = spawn('powershell.exe', [
      '-ExecutionPolicy',
      'Bypass',
      '-Command',
      'iwr -useb https://openclaw.ai/install.ps1 | iex',
    ]);

    installProcess = powershell;
    let errorOutput = '';

    powershell.stdout.on('data', (data) => {
      const output = data.toString();
      mainWindow.webContents.send('install-log', { type: 'stdout', data: output });
    });

    powershell.stderr.on('data', (data) => {
      const output = data.toString();
      errorOutput += output;
      mainWindow.webContents.send('install-log', { type: 'stderr', data: output });
    });

    powershell.on('close', (code) => {
      installProcess = null;
      if (code === 0) {
        resolve({ success: true });
      } else {
        resolve({ success: false, error: errorOutput || `Exit code: ${code}` });
      }
    });

    powershell.on('error', (err) => {
      installProcess = null;
      resolve({ success: false, error: err.message });
    });
  });
});

// Kill install process
ipcMain.handle('kill-install', async () => {
  if (installProcess) {
    installProcess.kill();
    installProcess = null;
    return { success: true };
  }
  return { success: false, error: 'No process running' };
});

// Get OpenClaw config directory
function getOpenClawConfigPath() {
  const homeDir = os.homedir();
  // Common OpenClaw config locations
  const possiblePaths = [
    path.join(homeDir, '.openclaw', 'config.json'),
    path.join(homeDir, '.config', 'openclaw', 'config.json'),
    path.join(process.env.APPDATA || '', 'OpenClaw', 'config.json'),
  ];

  for (const p of possiblePaths) {
    const dir = path.dirname(p);
    if (fs.existsSync(dir) || dir.startsWith(homeDir)) {
      return p;
    }
  }

  // Default to user's home directory
  return path.join(homeDir, '.openclaw', 'config.json');
}

// Save configuration
ipcMain.handle('save-config', async (event, config) => {
  try {
    const configPath = getOpenClawConfigPath();
    const configDir = path.dirname(configPath);

    // Ensure directory exists
    if (!fs.existsSync(configDir)) {
      fs.mkdirSync(configDir, { recursive: true });
    }

    // Read existing config or create new
    let existingConfig = {};
    if (fs.existsSync(configPath)) {
      const content = fs.readFileSync(configPath, 'utf8');
      existingConfig = JSON.parse(content);
    }

    // Merge with new config
    const newConfig = {
      ...existingConfig,
      ...config,
      updatedAt: new Date().toISOString(),
    };

    fs.writeFileSync(configPath, JSON.stringify(newConfig, null, 2));
    return { success: true, path: configPath };
  } catch (error) {
    return { success: false, error: error.message };
  }
});

// Open browser
ipcMain.handle('open-browser', async (event, url) => {
  try {
    await shell.openExternal(url);
    return { success: true };
  } catch (error) {
    return { success: false, error: error.message };
  }
});

// Toggle auto-start
ipcMain.handle('toggle-autostart', async (event, enable) => {
  try {
    if (process.platform === 'win32') {
      const { execSync } = require('child_process');
      const appName = 'OpenClaw Installer';
      const appPath = process.execPath;

      if (enable) {
        // Add to Windows registry
        const regCommand = `reg add "HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Run" /v "${appName}" /t REG_SZ /d "${appPath}" /f`;
        execSync(regCommand);
      } else {
        // Remove from Windows registry
        const regCommand = `reg delete "HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Run" /v "${appName}" /f`;
        try {
          execSync(regCommand);
        } catch (e) {
          // Ignore if key doesn't exist
        }
      }
      return { success: true };
    } else {
      // For non-Windows platforms (dev/testing)
      const homeDir = os.homedir();
      const linuxStartupPath = path.join(
        homeDir,
        '.config',
        'autostart',
        'openclaw-installer.desktop'
      );

      if (enable) {
        const desktopContent = `[Desktop Entry]
Type=Application
Name=OpenClaw Installer
Exec=${process.execPath}
Hidden=false
NoDisplay=false
X-GNOME-Autostart-enabled=true
Comment=Start OpenClaw at login`;

        const dir = path.dirname(linuxStartupPath);
        if (!fs.existsSync(dir)) {
          fs.mkdirSync(dir, { recursive: true });
        }
        fs.writeFileSync(linuxStartupPath, desktopContent);
      } else {
        if (fs.existsSync(linuxStartupPath)) {
          fs.unlinkSync(linuxStartupPath);
        }
      }
      return { success: true };
    }
  } catch (error) {
    return { success: false, error: error.message };
  }
});

// Check if auto-start is enabled
ipcMain.handle('check-autostart', async () => {
  try {
    if (process.platform === 'win32') {
      const { execSync } = require('child_process');
      try {
        execSync('reg query "HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Run" /v "OpenClaw Installer"');
        return { enabled: true };
      } catch {
        return { enabled: false };
      }
    } else {
      const homeDir = os.homedir();
      const linuxStartupPath = path.join(
        homeDir,
        '.config',
        'autostart',
        'openclaw-installer.desktop'
      );
      return { enabled: fs.existsSync(linuxStartupPath) };
    }
  } catch (error) {
    return { enabled: false };
  }
});
