# Discord Status Spoofer

A desktop application that lets you customize your Discord "Playing" status without logging in or using any API keys.

![Preview](assets/icon.png)

## Features

- **No Authentication Required** - Works locally via Discord's IPC connection
- **Full Customization**:
  - Activity name (the "Playing ..." text)
  - Details and state lines
  - Large and small images with hover text
  - Up to 2 clickable buttons
  - Elapsed time display (with optional time spoofing)
- **Preset System** - Save, load, and switch between multiple configurations
- **System Tray** - Minimizes to tray, right-click menu for quick actions
- **Portable EXE** - Single standalone executable

## How It Works

This app uses Discord's local IPC (Inter-Process Communication) protocol to set Rich Presence. It connects to Discord's named pipes (`\\.\pipe\discord-ipc-0` through `-9`) and sends the `SET_ACTIVITY` command. This is the same mechanism used by games and media players to display their activity status.

No OAuth, no bot tokens, no API keys - purely local communication between the app and your Discord client.

## Download

**[Download the latest release](https://github.com/Qwanton19/discord-status-spoofer/releases/latest)**

Just download `DiscordStatusSpoofer.exe`, run it, and you're good to go!

## Quick Start

1. **Download and run** the exe
2. **Create a Discord Application** (one-time setup, 30 seconds):
   - Click the link in the app to open Discord Developer Portal
   - Click "New Application" in the top right
   - Name it whatever you want (this shows as "Playing ...")
   - Copy the "Application ID" and paste it in the app
3. **Connect and customize** your status!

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

The built executable will be in `dist/Discord Status Spoofer-win32-x64/`

## About Images

For images in your status, you have two options:

1. **External URLs** - Use a direct image link (like imgur). Paste the URL directly.
2. **Developer Portal Assets** - Upload images to your Discord application under Rich Presence → Art Assets, then use the asset name.

**Note:** GIFs don't animate in Rich Presence - they show as static images.

## Buttons

Buttons appear on your profile for **other people** to click. You cannot see your own buttons (this is a Discord limitation, not a bug with this app).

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
