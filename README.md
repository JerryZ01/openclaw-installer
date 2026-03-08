# OpenClaw Windows Installer

A friendly GUI installer for OpenClaw, built with Electron and React.

![OpenClaw Installer](assets/icon.png)

## Features

- **System Check**: Automatically verifies Node.js version (v22+) and internet connectivity
- **One-Click Installation**: Runs the official OpenClaw installer with real-time log output
- **Easy Configuration**: Set up AI provider and chat channel through a simple interface
- **Auto-Launch**: Option to launch OpenClaw at Windows startup
- **Dark Theme**: Modern, eye-friendly dark UI

## Installation Flow

1. **Welcome / System Check**: Verifies system requirements
2. **Installing**: Runs the official OpenClaw installer with live logs
3. **Configure**: Set up AI provider (Anthropic/OpenAI) and chat channel (Telegram/QQ/Feishu/WeChat/WebChat)
4. **Done**: Launch WebChat and configure auto-start

## Tech Stack

- **Electron** - Cross-platform desktop app framework
- **React 18** - UI library (via CDN, no build step required)
- **electron-builder** - Packaging and distribution

## Project Structure

```
openclaw-installer/
├── src/
│   ├── main.js          # Electron main process
│   ├── preload.js       # Secure IPC bridge
│   └── renderer/
│       ├── index.html   # React UI (single file)
│       └── styles.css   # Dark theme styles
├── assets/
│   ├── icon.png         # App icon
│   └── icon.svg         # SVG source
├── package.json
├── electron-builder.yml
└── README.md
```

## Getting Started

### Prerequisites

- Node.js v22 or higher
- npm or yarn

### Development

1. Install dependencies:
   ```bash
   npm install
   ```

2. Run in development mode:
   ```bash
   npm start
   ```

### Building

Build the installer executable:

```bash
# Build (creates unpacked app in dist/)
npm run build

# Create full installer (.exe)
npm run dist
```

The Windows installer will be created in the `dist/` folder.

## Configuration

The installer saves configuration to:
- Windows: `%APPDATA%\OpenClaw\config.json` or `~/.openclaw/config.json`
- Linux/macOS: `~/.openclaw/config.json`

### Configuration Options

```json
{
  "aiProvider": "anthropic",
  "chatChannel": "webchat",
  "apiKey": "your-api-key",
  "telegramToken": "bot-token",
  "qqCredentials": "qq-credentials",
  "feishuAppId": "app-id",
  "feishuSecret": "app-secret"
}
```

## Scripts

| Command | Description |
|---------|-------------|
| `npm start` | Run in development mode |
| `npm run build` | Build unpacked app |
| `npm run dist` | Create Windows installer |

## License

MIT License - See LICENSE file for details.

## Support

For issues with OpenClaw itself, please refer to the [OpenClaw documentation](https://openclaw.ai).
