# Discord Status Spoofer

A desktop application that lets you customize your Discord "Playing" status without logging in or using any API keys.


## Features

- **No Authentication Required** - Works locally via Discord's IPC connection
- **Full Customization**:
  - Activity name
  - Details and state lines
  - Large and small images with hover text
  - Up to 2 clickable buttons
  - Elapsed time display (with optional time spoofing)
- **Preset System** - Save, load, and switch between multiple configurations
- **System Tray** - Minimizes to tray, right-click menu for quick actions

## How It Works

App uses Discord's local IPC protocol to set Rich Presence. It connects to Discord's named pipes (`\\.\pipe\discord-ipc-0` through `-9`) and sends the `SET_ACTIVITY` command for purely local communication between the app and your Discord client.

## Download

**[Download the latest release](https://github.com/Qwanton19/discord-status-spoofer/releases/latest)**


## Quick Start

1. **Download and run** the exe
2. **Create fake Application** (one-time setup):
   - Click the link in the app to open the Discord Developer Portal
   - Click "New Application" in the top right
   - Name it whatever you want
   - Copy the "Application ID" and paste it in the app
3. **Connect and customize** status

## Requirements

- Windows 7 or higher
- Discord desktop client running (not the browser version)
- "Display current activity as status message" enabled in Discord Settings → Privacy



## Building From Source

If you want to modify the app or build it yourself:

### Prerequisites

- Node.js (v18 or higher)
- npm

### Setup

```bash
# Clone the repository
git clone https://github.com/Qwanton19/discord-status-spoofer.git
cd discord-status-spoofer

# Install dependencies
npm install

# Run in development mode
npm start

# Build the exe
npm run build
```

Built executable will be in `dist/Discord Status Spoofer-win32-x64/`

## About Images

For images, you have two options:

1. **External URLs** - Paste the URL of a direct image link (like Imgur).
2. **Developer Portal Assets** - Upload images to your Discord application under Rich Presence → Art Assets, then use the asset name.


## Troubleshooting

**"Failed to connect to Discord"**
- Make sure Discord desktop app is running (not browser)
- Make sure your Application ID is correct

**Images not showing**
- Make sure URLs are direct image links (should end in .png, .jpg, etc.)
- If using asset keys, make sure they're uploaded to Developer Portal

**Status not appearing**
- Enable "Display current activity as status message" in Discord Settings → Privacy

## License

MIT
