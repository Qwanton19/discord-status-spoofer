const net = require('net');
const path = require('path');
const EventEmitter = require('events');

const OPCODES = {
  HANDSHAKE: 0,
  FRAME: 1,
  CLOSE: 2,
  PING: 1,
  PONG: 2
};

class DiscordIPC extends EventEmitter {
  constructor(clientId) {
    super();
    this.clientId = clientId;
    this.socket = null;
    this.connected = false;
    this.pipePath = null;
  }

  connect() {
    return new Promise((resolve, reject) => {
      const pipes = this.getPipePaths();
      this.tryConnectPipes(pipes, 0, resolve, reject);
    });
  }

  getPipePaths() {
    const paths = [];
    // Windows named pipes
    for (let i = 0; i < 10; i++) {
      paths.push(`\\\\.\\pipe\\discord-ipc-${i}`);
    }
    // Unix sockets (for other platforms)
    const tempDirs = ['/tmp', process.env.XDG_RUNTIME_DIR, process.env.TMPDIR, '/run/user'];
    for (const dir of tempDirs) {
      if (dir) {
        for (let i = 0; i < 10; i++) {
          paths.push(path.join(dir, `discord-ipc-${i}`));
        }
      }
    }
    return paths;
  }

  tryConnectPipes(pipes, index, resolve, reject) {
    if (index >= pipes.length) {
      this.connected = false;
      reject(new Error('Could not connect to Discord. Make sure Discord is running.'));
      return;
    }

    const pipePath = pipes[index];
    this.socket = net.connect(pipePath, () => {
      this.pipePath = pipePath;
      this.connected = true;
      this.sendHandshake();
      this.emit('connected', pipePath);
      resolve(pipePath);
    });

    this.socket.on('error', () => {
      this.tryConnectPipes(pipes, index + 1, resolve, reject);
    });

    this.socket.on('close', () => {
      this.connected = false;
      this.emit('disconnected');
    });

    this.socket.on('data', (data) => {
      this.handleData(data);
    });
  }

  sendHandshake() {
    const payload = {
      v: 1,
      client_id: this.clientId
    };
    this.send(OPCODES.HANDSHAKE, payload);
  }

  send(opcode, payload) {
    if (!this.socket || !this.connected) return;
    
    const data = JSON.stringify(payload);
    const header = Buffer.alloc(8);
    header.writeUInt32LE(opcode, 0);
    header.writeUInt32LE(data.length, 4);
    
    this.socket.write(Buffer.concat([header, Buffer.from(data)]));
  }

  handleData(data) {
    if (data.length < 8) return;
    
    const opcode = data.readUInt32LE(0);
    const length = data.readUInt32LE(4);
    
    if (data.length < 8 + length) return;
    
    const payload = data.slice(8, 8 + length).toString();
    
    try {
      const parsed = JSON.parse(payload);
      
      if (parsed.evt === 'READY') {
        this.emit('ready', parsed);
      } else if (parsed.cmd === 'DISPATCH') {
        this.emit('event', parsed);
      } else {
        this.emit('response', parsed);
      }
    } catch (e) {
      // Ignore parse errors
    }
  }

  setActivity(activity) {
    const nonce = this.generateNonce();
    const payload = {
      cmd: 'SET_ACTIVITY',
      args: {
        pid: process.pid,
        activity: this.buildActivity(activity)
      },
      nonce: nonce
    };
    
    console.log('Sending activity:', JSON.stringify(payload, null, 2));
    
    return new Promise((resolve, reject) => {
      const timeout = setTimeout(() => {
        reject(new Error('Activity update timed out (Discord not responding)'));
      }, 10000);

      this.once('response', (response) => {
        clearTimeout(timeout);
        console.log('Discord response:', JSON.stringify(response, null, 2));
        
        if (response.evt === 'ERROR') {
          const errorMsg = response.data?.message || 'Unknown error';
          const errorCode = response.data?.code;
          
          let friendlyError = errorMsg;
          if (errorMsg.includes('assets') || errorMsg.includes('image')) {
            friendlyError = 'Image error: ' + errorMsg + '\n\nTip: Make sure image URLs are direct links (e.g., https://i.imgur.com/xxx.png) or use asset keys from Developer Portal.';
          }
          if (errorCode === 4000) {
            friendlyError = 'Invalid Application ID';
          }
          if (errorCode === 4006) {
            friendlyError = 'Image too large or invalid format. Use PNG/JPG under 256KB.';
          }
          
          reject(new Error(friendlyError));
        } else {
          resolve(response);
        }
      });

      this.send(OPCODES.FRAME, payload);
    });
  }

  buildActivity(config) {
    const activity = {};
    
    if (config.name) {
      activity.name = config.name;
    }
    
    if (config.details) {
      activity.details = config.details;
    }
    
    if (config.state) {
      activity.state = config.state;
    }
    
    // Handle timestamps
    if (config.startTimestamp) {
      // Use provided timestamp (can be spoofed to any time in the past)
      activity.timestamps = {
        start: config.startTimestamp
      };
    } else if (config.showElapsed) {
      // Default to now
      activity.timestamps = {
        start: Date.now()
      };
    }
    
    // Handle images
    const assets = {};
    if (config.largeImage) {
      assets.large_image = config.largeImage;
      if (config.largeText) {
        assets.large_text = config.largeText;
      }
    }
    if (config.smallImage) {
      assets.small_image = config.smallImage;
      if (config.smallText) {
        assets.small_text = config.smallText;
      }
    }
    if (Object.keys(assets).length > 0) {
      activity.assets = assets;
    }
    
    // Handle buttons
    if (config.buttons && config.buttons.length > 0) {
      activity.buttons = config.buttons
        .filter(b => b.label && b.url)
        .map(b => ({ label: b.label, url: b.url }))
        .slice(0, 2);
    }
    
    return activity;
  }

  generateNonce() {
    return 'nonce-' + Math.random().toString(36).substr(2, 9);
  }

  disconnect() {
    if (this.socket) {
      this.socket.destroy();
      this.socket = null;
      this.connected = false;
    }
  }
}

module.exports = DiscordIPC;
