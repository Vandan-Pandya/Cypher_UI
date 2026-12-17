/**
 * CYPHER // JARVIS OS - UI CONTROLLER & MODALS
 * Theme engine, Compact HUD mode toggle, Modals, Toasts
 */

import { audio } from './audio.js';
import { api } from './api.js';

export class UIController {
  constructor(onSettingsChanged, onAuthSuccess) {
    this.onSettingsChanged = onSettingsChanged;
    this.onAuthSuccess = onAuthSuccess;

    this.currentMode = 'full'; // 'full' or 'compact'
    const defaultTheme = document.documentElement.getAttribute('data-theme') || 'cyan';
    const themeRev = document.documentElement.getAttribute('data-theme-rev') || '';
    const urlTheme = new URLSearchParams(window.location.search).get('theme');
    const savedTheme = localStorage.getItem('cypher_theme');
    const savedRev = localStorage.getItem('cypher_theme_rev');
    const themeExists = (t) => !!t && !!document.querySelector(`.theme-option[data-theme="${t}"]`);

    if (urlTheme && themeExists(urlTheme)) {
      this.currentTheme = urlTheme;
      localStorage.setItem('cypher_theme', urlTheme);
    } else if (themeRev && savedRev !== themeRev) {
      // Adopt newly deployed preview theme on page refresh
      this.currentTheme = defaultTheme;
      localStorage.setItem('cypher_theme', defaultTheme);
      localStorage.setItem('cypher_theme_rev', themeRev);
    } else if (themeExists(savedTheme)) {
      this.currentTheme = savedTheme;
    } else {
      this.currentTheme = defaultTheme;
      localStorage.setItem('cypher_theme', defaultTheme);
    }

    // Elements
    this.appEl = document.getElementById('hud-app');
    this.compactHudEl = document.getElementById('compact-hud');
    this.settingsModal = document.getElementById('settings-modal');
    this.authModal = document.getElementById('auth-modal');
    this.toastContainer = document.getElementById('toast-container');

    this.initTheme();
    this.initModeToggles();
    this.initModals();
    this.initAudioToggles();
    this.initChatDrawer();
  }

  /* ------------------------------------------------------------------------
     FLOATING CHAT DRAWER (CIRCLE FAB TOGGLE)
     ------------------------------------------------------------------------ */
  initChatDrawer() {
    const fab = document.getElementById('btn-chat-fab');
    const drawer = document.getElementById('chat-drawer');
    const closeBtn = document.getElementById('btn-close-chat');
    const unreadDot = document.getElementById('chat-unread-dot');
    const input = document.getElementById('directive-input');

    if (!fab || !drawer) return;

    const toggleDrawer = (forceOpen = null) => {
      const isHidden = drawer.classList.contains('hidden');
      const shouldOpen = forceOpen !== null ? forceOpen : isHidden;

      drawer.classList.toggle('hidden', !shouldOpen);
      fab.classList.toggle('active', shouldOpen);

      if (shouldOpen) {
        if (unreadDot) unreadDot.classList.add('hidden');
        setTimeout(() => input?.focus(), 60);
      }
      audio.playSfx('click');
    };

    fab.addEventListener('click', (e) => {
      e.stopPropagation();
      toggleDrawer();
    });

    if (closeBtn) {
      closeBtn.addEventListener('click', () => toggleDrawer(false));
    }

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !drawer.classList.contains('hidden')) {
        toggleDrawer(false);
      }
    });
  }

  /* ------------------------------------------------------------------------
     THEME ENGINE
     ------------------------------------------------------------------------ */
  initTheme() {
    document.documentElement.setAttribute('data-theme', this.currentTheme);

    const themeTrigger = document.getElementById('btn-theme-trigger');
    const themeMenu = document.getElementById('theme-menu');
    if (themeTrigger && themeMenu) {
      themeTrigger.addEventListener('click', (e) => {
        e.stopPropagation();
        themeMenu.classList.toggle('show');
        audio.playSfx('click');
      });
      document.addEventListener('click', () => themeMenu.classList.remove('show'));
    }

    const themeButtons = document.querySelectorAll('.theme-option');
    themeButtons.forEach(btn => {
      btn.addEventListener('click', () => {
        const theme = btn.dataset.theme;
        this.setTheme(theme);
        if (themeMenu) themeMenu.classList.remove('show');
        audio.playSfx('click');
      });
    });

    this.updateThemeButtons();
  }

  setTheme(theme) {
    this.currentTheme = theme;
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('cypher_theme', theme);
    this.updateThemeButtons();
    if (this.onSettingsChanged) this.onSettingsChanged();
    this.showToast(`Theme switched to ${theme.toUpperCase()}`, 'info');
  }

  updateThemeButtons() {
    const themeButtons = document.querySelectorAll('.theme-option');
    themeButtons.forEach(btn => {
      if (btn.dataset.theme === this.currentTheme) {
        btn.classList.add('active');
      } else {
        btn.classList.remove('active');
      }
    });
  }

  /* ------------------------------------------------------------------------
     VIEW MODES (FULL COMMAND CENTER vs COMPACT FLOATING HUD)
     ------------------------------------------------------------------------ */
  initModeToggles() {
    const btnViewToggle = document.getElementById('btn-view-toggle');
    const btnExpandHud = document.getElementById('btn-expand-hud');

    if (btnViewToggle) {
      btnViewToggle.addEventListener('click', () => {
        audio.playSfx('click');
        if (this.settingsModal) this.settingsModal.classList.add('hidden');
        this.toggleMode();
      });
    }

    if (btnExpandHud) {
      btnExpandHud.addEventListener('click', () => {
        audio.playSfx('click');
        this.toggleMode();
      });
    }
  }

  toggleMode() {
    if (this.currentMode === 'full') {
      this.currentMode = 'compact';
      if (this.appEl) this.appEl.classList.add('hidden');
      if (this.compactHudEl) this.compactHudEl.classList.remove('hidden');
      this.showToast('Switched to Compact Floating HUD', 'info');
    } else {
      this.currentMode = 'full';
      if (this.appEl) this.appEl.classList.remove('hidden');
      if (this.compactHudEl) this.compactHudEl.classList.add('hidden');
      this.showToast('Restored Full Command Matrix', 'info');
    }
  }

  /* ------------------------------------------------------------------------
     AUDIO & SFX CONTROLS
     ------------------------------------------------------------------------ */
  initAudioToggles() {
    const btnSound = document.getElementById('btn-sound-toggle');
    const btnVoice = document.getElementById('btn-voice-toggle');

    if (btnSound) {
      btnSound.addEventListener('click', () => {
        const enabled = audio.toggle();
        btnSound.classList.toggle('active', enabled);
        btnSound.textContent = enabled ? 'UI SFX: ON' : 'UI SFX: OFF';
        audio.playSfx('click');
        this.showToast(`UI SFX ${enabled ? 'Enabled' : 'Muted'}`, 'info');
      });
    }

    if (btnVoice) {
      btnVoice.addEventListener('click', () => {
        const speech = window.cypherApp?.speech;
        const enabled = speech ? speech.toggleVoice() : true;
        btnVoice.classList.toggle('active', enabled);
        audio.playSfx('click');
        this.showToast(`Voice Feedback ${enabled ? 'Enabled' : 'Muted'}`, 'info');
      });
    }
  }

  /* ------------------------------------------------------------------------
     SETTINGS & AUTH MODALS
     ------------------------------------------------------------------------ */
  initModals() {
    // Open Settings
    const btnSettings = document.getElementById('btn-settings-toggle');
    const btnCloseSettings = document.getElementById('btn-close-settings');
    const btnSaveSettings = document.getElementById('btn-save-settings');

    if (btnSettings) {
      btnSettings.addEventListener('click', () => {
        audio.playSfx('click');
        this.populateSettingsForm();
        this.settingsModal.classList.remove('hidden');
      });
    }

    if (btnCloseSettings) {
      btnCloseSettings.addEventListener('click', () => {
        audio.playSfx('click');
        this.settingsModal.classList.add('hidden');
      });
    }

    if (btnSaveSettings) {
      btnSaveSettings.addEventListener('click', () => {
        this.saveSettingsForm();
        audio.playSfx('success');
        this.settingsModal.classList.add('hidden');
      });
    }

    // Test Backend Connection
    const btnTestConn = document.getElementById('btn-test-connection');
    if (btnTestConn) {
      btnTestConn.addEventListener('click', async () => {
        audio.playSfx('click');
        const urlInput = document.getElementById('config-backend-url');
        if (urlInput) {
          api.baseUrl = urlInput.value.trim().replace(/\/+$/, '');
        }
        btnTestConn.textContent = 'TESTING...';
        const ok = await api.checkHealth();
        btnTestConn.textContent = ok ? 'CONNECTED!' : 'UNREACHABLE';
        if (ok) {
          audio.playSfx('success');
          this.showToast('FastAPI Backend Connected Successfully!', 'success');
        } else {
          audio.playSfx('error');
          this.showToast('Backend unreachable at ' + api.baseUrl, 'error');
        }
      });
    }

    // Auth Modal handling
    const btnCloseAuth = document.getElementById('btn-close-auth');
    const btnOpenLogin = document.getElementById('btn-open-login');
    const btnOpenRegister = document.getElementById('btn-open-register');
    const btnLogout = document.getElementById('btn-logout');
    const authForm = document.getElementById('auth-form');

    if (btnCloseAuth) {
      btnCloseAuth.addEventListener('click', () => {
        audio.playSfx('click');
        this.authModal.classList.add('hidden');
      });
    }

    if (btnOpenLogin) {
      btnOpenLogin.addEventListener('click', () => {
        audio.playSfx('click');
        this.openAuthModal('login');
      });
    }

    if (btnOpenRegister) {
      btnOpenRegister.addEventListener('click', () => {
        audio.playSfx('click');
        this.openAuthModal('register');
      });
    }

    if (btnLogout) {
      btnLogout.addEventListener('click', () => {
        audio.playSfx('click');
        api.logout();
        this.updateAuthDisplay();
        this.showToast('Logged out of Central Server', 'info');
      });
    }

    if (authForm) {
      authForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        await this.handleAuthSubmit();
      });
    }

    this.updateAuthDisplay();
  }

  populateSettingsForm() {
    const urlInput = document.getElementById('config-backend-url');
    const wsInput = document.getElementById('config-ws-url');
    const pitchInput = document.getElementById('config-voice-pitch');
    const rateInput = document.getElementById('config-voice-rate');
    const sfxVolInput = document.getElementById('config-sfx-volume');
    const voiceSelect = document.getElementById('config-voice-select');
    const speech = window.cypherApp?.speech;

    if (urlInput) urlInput.value = api.baseUrl;
    if (wsInput) wsInput.value = api.wsUrl;
    if (pitchInput && speech) pitchInput.value = speech.pitch;
    if (rateInput && speech) rateInput.value = speech.rate;
    if (sfxVolInput) sfxVolInput.value = audio.volume;

    // Populate voices
    if (voiceSelect && 'speechSynthesis' in window) {
      voiceSelect.innerHTML = '';
      const voices = window.speechSynthesis.getVoices();
      const sorted = [...voices].sort((a, b) => {
        const aEn = a.lang.startsWith("en") ? 0 : 1;
        const bEn = b.lang.startsWith("en") ? 0 : 1;
        return aEn - bEn || a.name.localeCompare(b.name);
      });

      sorted.forEach((v) => {
        const opt = document.createElement('option');
        opt.value = v.name;
        opt.textContent = `${v.name} (${v.lang})`;
        if (speech?.selectedVoice && speech.selectedVoice.name === v.name) {
          opt.selected = true;
        }
        voiceSelect.appendChild(opt);
      });

      voiceSelect.onchange = () => {
        if (speech) speech.setVoiceByName(voiceSelect.value);
      };
    }

    // Connect test voice button
    const btnTestVoice = document.getElementById('btn-test-voice');
    if (btnTestVoice) {
      btnTestVoice.onclick = () => {
        if (speech) {
          if (pitchInput) speech.pitch = parseFloat(pitchInput.value);
          if (rateInput) speech.rate = parseFloat(rateInput.value);
          speech.testVoice();
        }
      };
    }

    this.updateAuthDisplay();
  }

  saveSettingsForm() {
    const urlInput = document.getElementById('config-backend-url');
    const wsInput = document.getElementById('config-ws-url');
    const pitchInput = document.getElementById('config-voice-pitch');
    const rateInput = document.getElementById('config-voice-rate');
    const sfxVolInput = document.getElementById('config-sfx-volume');
    const voiceSelect = document.getElementById('config-voice-select');
    const speech = window.cypherApp?.speech;

    if (urlInput && wsInput) {
      api.setUrls(urlInput.value.trim(), wsInput.value.trim());
    }

    if (voiceSelect && speech) {
      speech.setVoiceByName(voiceSelect.value);
    }
    if (pitchInput && speech) {
      speech.pitch = parseFloat(pitchInput.value);
      localStorage.setItem("cypher_voice_pitch", speech.pitch.toString());
    }
    if (rateInput && speech) {
      speech.rate = parseFloat(rateInput.value);
      localStorage.setItem("cypher_voice_rate", speech.rate.toString());
    }
    if (sfxVolInput) {
      audio.setVolume(parseFloat(sfxVolInput.value));
    }

    this.showToast('Voice & system configuration applied', 'success');
    if (this.onSettingsChanged) this.onSettingsChanged();
  }

  openAuthModal(mode = 'login') {
    this.authMode = mode;
    const title = document.getElementById('auth-modal-title');
    const usernameGroup = document.getElementById('group-username');
    const submitBtn = document.getElementById('btn-auth-submit');
    const errorMsg = document.getElementById('auth-error-msg');

    if (errorMsg) errorMsg.classList.add('hidden');

    if (mode === 'login') {
      if (title) title.innerHTML = '<span class="icon">🔐</span><span>CYPHER LOGIN</span>';
      if (usernameGroup) usernameGroup.classList.add('hidden');
      if (submitBtn) submitBtn.textContent = 'AUTHENTICATE & CONNECT';
    } else {
      if (title) title.innerHTML = '<span class="icon">👤</span><span>REGISTER OPERATOR</span>';
      if (usernameGroup) usernameGroup.classList.remove('hidden');
      if (submitBtn) submitBtn.textContent = 'CREATE ACCOUNT';
    }

    this.authModal.classList.remove('hidden');
  }

  async handleAuthSubmit() {
    const emailInput = document.getElementById('auth-input-email');
    const passInput = document.getElementById('auth-input-password');
    const usernameInput = document.getElementById('auth-input-username');
    const errorMsg = document.getElementById('auth-error-msg');
    const submitBtn = document.getElementById('btn-auth-submit');

    const email = emailInput.value.trim();
    const password = passInput.value;
    const username = usernameInput ? usernameInput.value.trim() : '';

    submitBtn.textContent = 'PROCESSING...';
    submitBtn.disabled = true;

    try {
      if (this.authMode === 'login') {
        await api.login(email, password);
        this.showToast(`Authenticated as ${api.user.username}`, 'success');
      } else {
        await api.register(username || email.split('@')[0], email, password);
        await api.login(email, password);
        this.showToast(`Operator registered & logged in!`, 'success');
      }

      this.authModal.classList.add('hidden');
      this.updateAuthDisplay();
      if (this.onAuthSuccess) this.onAuthSuccess();
    } catch (err) {
      if (errorMsg) {
        errorMsg.textContent = err.message || 'Authentication error';
        errorMsg.classList.remove('hidden');
      }
      audio.playSfx('error');
    } finally {
      submitBtn.textContent = this.authMode === 'login' ? 'AUTHENTICATE & CONNECT' : 'CREATE ACCOUNT';
      submitBtn.disabled = false;
    }
  }

  updateAuthDisplay() {
    const authTag = document.getElementById('auth-tag');
    const authUser = document.getElementById('auth-username-label');
    const btnLogout = document.getElementById('btn-logout');
    const btnLogin = document.getElementById('btn-open-login');
    const btnRegister = document.getElementById('btn-open-register');

    if (api.token && api.user) {
      if (authTag) {
        authTag.textContent = 'AUTHENTICATED';
        authTag.style.color = 'var(--color-success)';
      }
      if (authUser) authUser.textContent = `OPERATOR: ${api.user.username.toUpperCase()}`;
      if (btnLogout) btnLogout.classList.remove('hidden');
      if (btnLogin) btnLogin.classList.add('hidden');
      if (btnRegister) btnRegister.classList.add('hidden');
    } else {
      if (authTag) {
        authTag.textContent = 'GUEST (OFFLINE MODE)';
        authTag.style.color = 'var(--text-dim)';
      }
      if (authUser) authUser.textContent = '';
      if (btnLogout) btnLogout.classList.add('hidden');
      if (btnLogin) btnLogin.classList.remove('hidden');
      if (btnRegister) btnRegister.classList.remove('hidden');
    }
  }

  /* ------------------------------------------------------------------------
     TOAST NOTIFICATIONS
     ------------------------------------------------------------------------ */
  showToast(message, type = 'info') {
    if (!this.toastContainer) return;

    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    
    let icon = '⚡';
    if (type === 'success') icon = '✓';
    if (type === 'error') icon = '⚠';

    toast.innerHTML = `<span>${icon}</span> <span>${message}</span>`;
    this.toastContainer.appendChild(toast);

    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateY(10px)';
      toast.style.transition = 'all 0.3s ease';
      setTimeout(() => toast.remove(), 300);
    }, 3200);
  }
}
