// State
let isConnected = false;
let presets = [];
let currentConfig = {};
let savedAppId = '';

// DOM Elements - Setup
const setupWizard = document.getElementById('setupWizard');
const mainApp = document.getElementById('mainApp');
const setupAppId = document.getElementById('setupAppId');
const setupSaveBtn = document.getElementById('setupSaveBtn');
const openDevPortal = document.getElementById('openDevPortal');

// DOM Elements - Main
const connectionStatus = document.getElementById('connectionStatus');
const connectBtn = document.getElementById('connectBtn');
const disconnectBtn = document.getElementById('disconnectBtn');
const updateBtn = document.getElementById('updateBtn');
const clearBtn = document.getElementById('clearBtn');
const savePresetBtn = document.getElementById('savePresetBtn');
const presetList = document.getElementById('presetList');
const presetDropdown = document.getElementById('presetDropdown');
const togglePresetsBtn = document.getElementById('togglePresetsBtn');
const toggleIcon = document.getElementById('toggleIcon');
const presetCount = document.getElementById('presetCount');
const displayAppId = document.getElementById('displayAppId');
const changeIdBtn = document.getElementById('changeIdBtn');
const statusMessage = document.getElementById('statusMessage');

// Preview Elements
const previewImage = document.getElementById('previewImage');
const previewName = document.getElementById('previewName');
const previewDetails = document.getElementById('previewDetails');
const previewState = document.getElementById('previewState');
const previewTime = document.getElementById('previewTime');

// Form inputs
const formInputs = {
  activityName: document.getElementById('activityName'),
  details: document.getElementById('details'),
  state: document.getElementById('state'),
  showElapsed: document.getElementById('showElapsed'),
  timeMode: document.getElementById('timeMode'),
  elapsedHours: document.getElementById('elapsedHours'),
  elapsedMinutes: document.getElementById('elapsedMinutes'),
  largeImage: document.getElementById('largeImage'),
  largeText: document.getElementById('largeText'),
  smallImage: document.getElementById('smallImage'),
  smallText: document.getElementById('smallText'),
  button1Label: document.getElementById('button1Label'),
  button1Url: document.getElementById('button1Url'),
  button2Label: document.getElementById('button2Label'),
  button2Url: document.getElementById('button2Url')
};

// Time options elements
const timeOptions = document.getElementById('timeOptions');
const customTimeInputs = document.getElementById('customTimeInputs');

// Initialize
document.addEventListener('DOMContentLoaded', async () => {
  try {
    await initApp();
    setupEventListeners();
    updatePreview();
  } catch (error) {
    console.error('Failed to initialize:', error);
  }
});

async function initApp() {
  const config = await window.discordAPI.loadConfig();
  savedAppId = config.appId || '';
  
  if (savedAppId) {
    showMainApp();
  } else {
    showSetupWizard();
  }
  
  await loadPresets();
  await loadLastPreset();
}

function showSetupWizard() {
  setupWizard.style.display = 'block';
  mainApp.style.display = 'none';
}

function showMainApp() {
  setupWizard.style.display = 'none';
  mainApp.style.display = 'block';
  displayAppId.textContent = savedAppId ? savedAppId.substring(0, 8) + '...' : '—';
}

function setupEventListeners() {
  // Setup wizard
  setupSaveBtn.addEventListener('click', handleSetupSave);
  openDevPortal.addEventListener('click', (e) => {
    e.preventDefault();
    console.log('Opening Developer Portal...');
    try {
      window.discordAPI.openExternal('https://discord.com/developers/applications');
    } catch (err) {
      console.error('Failed to open link:', err);
      alert('Could not open browser. Please manually go to:\n\nhttps://discord.com/developers/applications');
    }
  });
  changeIdBtn.addEventListener('click', handleChangeAppId);
  
  // Connection buttons
  connectBtn.addEventListener('click', handleConnect);
  disconnectBtn.addEventListener('click', handleDisconnect);
  
  // Activity buttons
  updateBtn.addEventListener('click', handleUpdatePresence);
  clearBtn.addEventListener('click', handleClearPresence);
  
  // Preset buttons
  savePresetBtn.addEventListener('click', handleSavePreset);
  togglePresetsBtn.addEventListener('click', togglePresetDropdown);
  
  // Form change tracking + live preview
  Object.values(formInputs).forEach(input => {
    if (input) {
      input.addEventListener('input', () => {
        currentConfig = loadConfigFromForm();
        updatePreview();
      });
      input.addEventListener('change', () => {
        currentConfig = loadConfigFromForm();
        updatePreview();
      });
    }
  });
  
  // Time options toggle
  formInputs.showElapsed.addEventListener('change', () => {
    timeOptions.style.display = formInputs.showElapsed.checked ? 'block' : 'none';
    updatePreview();
  });
  
  formInputs.timeMode.addEventListener('change', () => {
    customTimeInputs.style.display = formInputs.timeMode.value === 'custom' ? 'block' : 'none';
    updatePreview();
  });
  
  // Listen for Discord events
  window.discordAPI.onEvent((event) => {
    if (event.type === 'ready') {
      console.log('Discord ready:', event.data);
    } else if (event.type === 'disconnected') {
      setConnectionState(false);
    }
  });
  
  // Listen for tray actions
  window.discordAPI.onTrayAction((action) => {
    if (action === 'connect') {
      handleConnect();
    } else if (action === 'disconnect') {
      handleDisconnect();
    }
  });
}

// Live Preview Update
function updatePreview() {
  const config = loadConfigFromForm();
  
  // Update name
  previewName.textContent = config.name || '—';
  
  // Update details
  previewDetails.textContent = config.details || '—';
  previewDetails.style.display = config.details ? 'block' : 'none';
  
  // Update state
  previewState.textContent = config.state || '—';
  previewState.style.display = config.state ? 'block' : 'none';
  
  // Update time
  if (config.showElapsed) {
    let timeText = '';
    if (config.startTimestamp) {
      const elapsed = Math.floor((Date.now() - config.startTimestamp) / 1000);
      const hours = Math.floor(elapsed / 3600);
      const minutes = Math.floor((elapsed % 3600) / 60);
      const seconds = elapsed % 60;
      if (hours > 0) {
        timeText = `${hours}:${String(minutes).padStart(2, '0')}`;
      } else {
        timeText = `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
      }
    } else {
      timeText = '00:00';
    }
    previewTime.innerHTML = `<span class="game-icon"></span>${timeText}`;
    previewTime.classList.remove('hidden');
  } else {
    previewTime.innerHTML = '<span class="game-icon"></span>0:00';
    previewTime.classList.add('hidden');
  }
  
  // Update image
  if (config.largeImage) {
    const img = document.createElement('img');
    img.src = config.largeImage.startsWith('http') ? config.largeImage : '';
    img.onerror = () => {
      previewImage.innerHTML = '<span>Image</span>';
    };
    img.onload = () => {
      previewImage.innerHTML = '';
      previewImage.appendChild(img);
      
      // Add small image if set
      if (config.smallImage) {
        const smallImg = document.createElement('div');
        smallImg.className = 'small-badge';
        const smallImgEl = document.createElement('img');
        smallImgEl.src = config.smallImage.startsWith('http') ? config.smallImage : '';
        smallImg.appendChild(smallImgEl);
        previewImage.appendChild(smallImg);
      }
    };
    if (config.largeImage.startsWith('http')) {
      previewImage.innerHTML = '';
      previewImage.appendChild(img);
    } else {
      previewImage.innerHTML = `<span>${config.largeImage}</span>`;
    }
  } else {
    previewImage.innerHTML = '<span>Image</span>';
  }
}

function setConnectionState(connected) {
  isConnected = connected;
  
  connectionStatus.classList.toggle('connected', connected);
  connectionStatus.classList.remove('connecting');
  connectionStatus.querySelector('.status-text').textContent = 
    connected ? 'Online' : 'Offline';
  
  connectBtn.disabled = connected;
  disconnectBtn.disabled = !connected;
  updateBtn.disabled = !connected;
  clearBtn.disabled = !connected;
}

function showStatusMessage(message, type) {
  statusMessage.textContent = message;
  statusMessage.className = 'status-message ' + type;
  
  setTimeout(() => {
    statusMessage.className = 'status-message';
  }, 3000);
}

async function handleSetupSave() {
  const appId = setupAppId.value.trim();
  
  if (!appId) {
    alert('Please enter an Application ID');
    setupAppId.focus();
    return;
  }
  
  const cleanAppId = appId.replace(/\D/g, '');
  
  if (cleanAppId.length < 17 || cleanAppId.length > 20) {
    alert('Invalid Application ID. It should be 17-20 digits.\n\nCopy it from your Discord application page.');
    setupAppId.focus();
    return;
  }
  
  try {
    savedAppId = cleanAppId;
    await window.discordAPI.saveConfig({ appId: savedAppId });
    showMainApp();
  } catch (error) {
    console.error('Failed to save app ID:', error);
    alert('Failed to save: ' + error);
  }
}

async function handleConnect() {
  if (!savedAppId) {
    alert('No Application ID saved. Please set one up first.');
    showSetupWizard();
    return;
  }
  
  connectionStatus.classList.add('connecting');
  connectionStatus.querySelector('.status-text').textContent = 'Connecting...';
  connectBtn.disabled = true;
  
  try {
    await window.discordAPI.connect(savedAppId);
    setConnectionState(true);
    showStatusMessage('Connected to Discord', 'success');
  } catch (error) {
    setConnectionState(false);
    alert('Failed to connect to Discord.\n\nMake sure:\n• Discord desktop app is running\n• Your Application ID is correct\n\nError: ' + error);
  }
}

async function handleDisconnect() {
  await window.discordAPI.disconnect();
  setConnectionState(false);
  showStatusMessage('Disconnected', 'error');
}

function handleChangeAppId() {
  if (isConnected) {
    handleDisconnect();
  }
  savedAppId = '';
  displayAppId.textContent = '—';
  showSetupWizard();
  window.discordAPI.loadConfig().then(config => {
    if (config.appId) {
      setupAppId.value = config.appId;
    }
  });
}

async function handleUpdatePresence() {
  const config = loadConfigFromForm();
  
  // Validate images
  if (config.largeImage && !isValidImageInput(config.largeImage)) {
    alert('Large Image must be a URL (https://...) or asset key');
    return;
  }
  if (config.smallImage && !isValidImageInput(config.smallImage)) {
    alert('Small Image must be a URL (https://...) or asset key');
    return;
  }
  
  try {
    updateBtn.textContent = 'Updating...';
    await window.discordAPI.setActivity(config);
    updateBtn.textContent = 'Updated!';
    showStatusMessage('Status updated!', 'success');
    
    setTimeout(() => {
      updateBtn.textContent = 'Update Status';
    }, 1500);
  } catch (error) {
    updateBtn.textContent = 'Update Status';
    showStatusMessage('Failed to update: ' + error.message, 'error');
    console.error('Update error:', error);
  }
}

async function handleClearPresence() {
  try {
    await window.discordAPI.clearActivity();
    showStatusMessage('Status cleared', 'success');
    
    // Clear form
    Object.values(formInputs).forEach(input => {
      if (input.type === 'checkbox') {
        input.checked = false;
      } else {
        input.value = '';
      }
    });
    updatePreview();
  } catch (error) {
    showStatusMessage('Failed to clear: ' + error.message, 'error');
  }
}

function loadConfigFromForm() {
  let startTimestamp = undefined;
  
  // Handle elapsed time
  if (formInputs.showElapsed && formInputs.showElapsed.checked) {
    if (formInputs.timeMode && formInputs.timeMode.value === 'custom') {
      // Spoofed time - subtract hours and minutes from current time
      const hours = parseInt(formInputs.elapsedHours?.value) || 0;
      const minutes = parseInt(formInputs.elapsedMinutes?.value) || 0;
      const offsetMs = (hours * 3600 + minutes * 60) * 1000;
      startTimestamp = Date.now() - offsetMs;
    } else {
      // Start from now
      startTimestamp = Date.now();
    }
  }
  
  return {
    name: formInputs.activityName.value.trim() || undefined,
    details: formInputs.details.value.trim() || undefined,
    state: formInputs.state.value.trim() || undefined,
    showElapsed: formInputs.showElapsed.checked,
    startTimestamp: startTimestamp,
    largeImage: formInputs.largeImage.value.trim() || undefined,
    largeText: formInputs.largeText.value.trim() || undefined,
    smallImage: formInputs.smallImage.value.trim() || undefined,
    smallText: formInputs.smallText.value.trim() || undefined,
    buttons: [
      { label: formInputs.button1Label.value.trim(), url: formInputs.button1Url.value.trim() },
      { label: formInputs.button2Label.value.trim(), url: formInputs.button2Url.value.trim() }
    ].filter(b => b.label && b.url)
  };
}

function isValidImageInput(input) {
  if (!input) return true;
  if (/^[a-zA-Z0-9_-]+$/.test(input)) return true;
  if (input.startsWith('http://') || input.startsWith('https://')) return true;
  return false;
}

function applyConfigToForm(config) {
  formInputs.activityName.value = config.name || '';
  formInputs.details.value = config.details || '';
  formInputs.state.value = config.state || '';
  formInputs.showElapsed.checked = config.showElapsed || false;
  
  // Show/hide time options
  timeOptions.style.display = config.showElapsed ? 'block' : 'none';
  
  // Always reset time to "now" when loading a preset
  formInputs.timeMode.value = 'now';
  customTimeInputs.style.display = 'none';
  formInputs.elapsedHours.value = 0;
  formInputs.elapsedMinutes.value = 0;
  
  formInputs.largeImage.value = config.largeImage || '';
  formInputs.largeText.value = config.largeText || '';
  formInputs.smallImage.value = config.smallImage || '';
  formInputs.smallText.value = config.smallText || '';
  
  const buttons = config.buttons || [];
  formInputs.button1Label.value = buttons[0]?.label || '';
  formInputs.button1Url.value = buttons[0]?.url || '';
  formInputs.button2Label.value = buttons[1]?.label || '';
  formInputs.button2Url.value = buttons[1]?.url || '';
  
  currentConfig = config;
  updatePreview();
}

// Preset management
async function loadPresets() {
  presets = await window.discordAPI.getPresets();
  presetCount.textContent = presets.length;
  togglePresetsBtn.disabled = presets.length === 0;
  renderPresetList();
}

function togglePresetDropdown() {
  const isExpanded = presetDropdown.style.display === 'block';
  presetDropdown.style.display = isExpanded ? 'none' : 'block';
  togglePresetsBtn.classList.toggle('expanded', !isExpanded);
}

function renderPresetList() {
  if (presets.length === 0) {
    presetList.innerHTML = '<p class="empty-state">No presets saved yet. Click Save to add one.</p>';
    return;
  }
  
  presetList.innerHTML = presets.map(preset => {
    const config = preset.config;
    const name = config.name || 'Untitled';
    const details = config.details || '';
    const state = config.state || '';
    const hasImage = config.largeImage;
    
    return `
      <div class="preset-card" onclick="loadPreset('${preset.id}')">
        <button class="delete-btn" onclick="event.stopPropagation(); deletePreset('${preset.id}')">×</button>
        <div class="mini-preview">
          <div class="mini-image">
            ${hasImage && hasImage.startsWith('http') ? `<img src="${hasImage}" onerror="this.style.display='none'">` : '<span style="font-size:10px;color:var(--text-muted)">IMG</span>'}
          </div>
          <div class="mini-text">
            <div class="mini-name">Playing <strong>${escapeHtml(name)}</strong></div>
            ${details ? `<div class="mini-details">${escapeHtml(details)}</div>` : ''}
            ${state ? `<div class="mini-state">${escapeHtml(state)}</div>` : ''}
            ${config.showElapsed ? `<div class="mini-time"><span class="game-icon"></span>0:00</div>` : ''}
          </div>
        </div>
      </div>
    `;
  }).join('');
}

function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

async function loadPreset(presetId) {
  const preset = presets.find(p => p.id === presetId);
  if (preset) {
    applyConfigToForm(preset.config);
    await window.discordAPI.saveConfig({ lastPreset: presetId });
    
    if (isConnected) {
      await handleUpdatePresence();
    }
    
    // Collapse dropdown after selecting
    presetDropdown.style.display = 'none';
    togglePresetsBtn.classList.remove('expanded');
  }
}

async function deletePreset(presetId) {
  if (confirm('Delete this preset?')) {
    await window.discordAPI.deletePreset(presetId);
    await loadPresets();
  }
}

async function handleSavePreset() {
  const config = loadConfigFromForm();
  // Save without a name prompt - just save the config
  await window.discordAPI.savePreset({ id: null, config });
  
  showStatusMessage('Preset saved', 'success');
  await loadPresets();
  
  // Expand dropdown to show new preset
  presetDropdown.style.display = 'block';
  togglePresetsBtn.classList.add('expanded');
}

async function loadLastPreset() {
  const config = await window.discordAPI.loadConfig();
  
  if (config.lastPreset) {
    const preset = presets.find(p => p.id === config.lastPreset);
    if (preset) {
      applyConfigToForm(preset.config);
    }
  }
}

// Make functions available globally for onclick handlers
window.loadPreset = loadPreset;
window.deletePreset = deletePreset;
