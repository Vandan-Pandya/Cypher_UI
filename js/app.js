/**
 * CYPHER // JARVIS OS - APPLICATION MASTER CONTROLLER
 * Coordinates Visualizer, Audio, Telemetry, Automation Deck, and API Bridge
 */

import { sound } from './audio.js';
import { SpeechEngine } from './speech.js';
import { CoreVisualizer } from './core-visualizer.js';
import { api } from './api.js';
import { TelemetryEngine } from './telemetry.js';
import { AutomationDeck } from './automation.js';
import { UIController } from './ui.js';
import { CONFIG } from './config.js';

class CypherApp {
  constructor() {
    this.visualizer = null;
    this.compactVisualizer = null;
    this.speech = null;
    this.telemetry = null;
    this.automation = null;
    this.ui = null;

    this.inputMode = 'nlp'; // 'nlp' (Directive AI) or 'cmd' (Shell)
    this.hasInteracted = false;

    // DOM Elements
    this.form = document.getElementById('directive-form');
    this.input = document.getElementById('directive-input');
    this.tabNlp = document.getElementById('tab-mode-nlp');
    this.tabCmd = document.getElementById('tab-mode-cmd');
    this.promptInd = document.getElementById('terminal-prompt-indicator');
    this.messagesContainer = document.getElementById('messages-container');
    this.stateBadge = document.getElementById('agent-state-badge');
    this.stateDetail = document.getElementById('agent-state-detail');
    this.coreMicBtn = document.getElementById('btn-core-mic');
    this.inputMicBtn = document.getElementById('btn-input-mic');
    this.compactMicBtn = document.getElementById('btn-compact-mic');
    this.compactForm = document.getElementById('compact-form');
    this.compactInput = document.getElementById('compact-input');
    this.connDot = document.getElementById('connection-status-dot');
    this.connText = document.getElementById('connection-status-text');
    this.selectConv = document.getElementById('select-conversation');
    this.btnNewChat = document.getElementById('btn-new-chat');

    this.init();
  }

  async init() {
    // 1. Initialize Visualizers
    this.visualizer = new CoreVisualizer('reactor-canvas');
    this.compactVisualizer = new CoreVisualizer('compact-canvas');

    // 2. Initialize Telemetry & Clock
    this.telemetry = new TelemetryEngine();

    // 3. Initialize Speech (STT / TTS)
    this.speech = new SpeechEngine({
      onResult: (data) => {
        if (data.final) {
          if (this.input) this.input.value = data.final;
          if (this.compactInput) this.compactInput.value = data.final;
          this.handleDirective(data.final, this.inputMode);
        } else if (data.interim && this.input) {
          this.input.value = data.interim;
        }
      },
      onStateChange: (state) => {
        if (state === 'listening') {
          this.setAgentState('LISTENING', 'Microphone active. Awaiting voice prompt...');
          this.visualizer.setState('listening');
          this.compactVisualizer.setState('listening');
          if (this.coreMicBtn) this.coreMicBtn.classList.add('recording');
        } else if (state === 'speaking') {
          this.setAgentState('SPEAKING', 'Transmitting audio response...');
          this.visualizer.setState('speaking');
          this.compactVisualizer.setState('speaking');
          if (this.coreMicBtn) this.coreMicBtn.classList.remove('recording');
        } else if (state === 'idle') {
          this.setAgentState('READY', 'Neural subroutines initialized. Awaiting user command.');
          this.visualizer.setState('idle');
          this.compactVisualizer.setState('idle');
          if (this.coreMicBtn) this.coreMicBtn.classList.remove('recording');
        }
      },
      onError: (err) => {
        console.warn('Speech error:', err);
        sound.playError();
        let msg = 'Voice input canceled.';
        if (err === 'not-allowed') {
          msg = 'Microphone permission blocked. Please allow mic access in your browser.';
        } else if (err === 'no-speech') {
          msg = 'No voice detected. Please speak closer to your microphone.';
        } else if (err === 'not-supported') {
          msg = 'Speech recognition is not supported in this browser.';
        }
        if (this.ui) this.ui.showToast(msg, 'error');
        this.setAgentState('READY', msg);
        this.visualizer.setState('idle');
        this.compactVisualizer.setState('idle');
        if (this.coreMicBtn) this.coreMicBtn.classList.remove('recording');
      }
    });

    // 4. Initialize Automation Deck
    this.automation = new AutomationDeck((cmd, mode) => {
      this.handleDirective(cmd, mode);
    });

    // 5. Initialize UI Controller
    this.ui = new UIController(
      () => {
        // Settings changed
        this.visualizer.updateColorsFromCSS();
        this.compactVisualizer.updateColorsFromCSS();
        if (this.telemetry && this.telemetry.drawSparkline) this.telemetry.drawSparkline();
        this.checkBackendStatus();
      },
      () => {
        // Auth success
        this.checkBackendStatus();
        this.loadConversations();
      }
    );

    // Sync canvas colors with resolved theme
    this.visualizer.updateColorsFromCSS();
    this.compactVisualizer.updateColorsFromCSS();
    if (this.telemetry && this.telemetry.drawSparkline) this.telemetry.drawSparkline();

    // 6. Connect Handlers & Listeners
    this.bindEvents();

    // 7. Check Backend & WebSocket Connection
    await this.checkBackendStatus();
    api.connectWebSocket();
    this.loadConversations();

    // Periodic Health Check
    setInterval(() => this.checkBackendStatus(), 20000);

    // Startup Audio Play on first user interaction (browser policy requires click)
    const unlockAudio = () => {
      if (!this.hasInteracted) {
        this.hasInteracted = true;
        sound.playStartup();
      }
      window.removeEventListener('click', unlockAudio);
      window.removeEventListener('keydown', unlockAudio);
    };
    window.addEventListener('click', unlockAudio);
    window.addEventListener('keydown', unlockAudio);
  }

  bindEvents() {
    // Mode switcher (NLP vs Raw Shell)
    if (this.tabNlp && this.tabCmd) {
      this.tabNlp.addEventListener('click', () => this.setMode('nlp'));
      this.tabCmd.addEventListener('click', () => this.setMode('cmd'));
    }

    // Directive Form Submit
    if (this.form) {
      this.form.addEventListener('submit', (e) => {
        e.preventDefault();
        const text = this.input.value.trim();
        if (text) {
          this.handleDirective(text, this.inputMode);
          this.input.value = '';
          this.adjustTextareaHeight();
        }
      });
    }

    // Compact Form Submit
    if (this.compactForm) {
      this.compactForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const text = this.compactInput.value.trim();
        if (text) {
          this.handleDirective(text, 'nlp');
          this.compactInput.value = '';
        }
      });
    }

    // Textarea Enter key & auto-expand
    if (this.input) {
      this.input.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
          e.preventDefault();
          this.form.dispatchEvent(new Event('submit'));
        }
      });
      this.input.addEventListener('input', () => this.adjustTextareaHeight());
    }

    // Mic Buttons
    const toggleMic = () => {
      sound.playListen();
      this.speech.toggleListening();
    };

    if (this.coreMicBtn) this.coreMicBtn.addEventListener('click', toggleMic);
    if (this.inputMicBtn) this.inputMicBtn.addEventListener('click', toggleMic);
    if (this.compactMicBtn) this.compactMicBtn.addEventListener('click', toggleMic);

    // New Chat Button
    if (this.btnNewChat) {
      this.btnNewChat.addEventListener('click', async () => {
        sound.playClick();
        const title = prompt('Enter directive thread title:', 'Automation Thread ' + new Date().toLocaleTimeString());
        if (title) {
          const conv = await api.createConversation(title);
          this.loadConversations(conv.id);
          this.ui.showToast('Created new conversation thread', 'success');
        }
      });
    }

    // Conversation Select dropdown change
    if (this.selectConv) {
      this.selectConv.addEventListener('change', async () => {
        sound.playClick();
        api.activeConversationId = this.selectConv.value;
        localStorage.setItem('cypher_active_conv_id', api.activeConversationId);
        this.loadConversationMessages(api.activeConversationId);
      });
    }
  }

  setMode(mode) {
    this.inputMode = mode;
    sound.playClick();
    if (mode === 'nlp') {
      this.tabNlp.classList.add('active');
      this.tabCmd.classList.remove('active');
      this.promptInd.textContent = '>';
      this.input.placeholder = "Give Cypher a directive (e.g. 'Launch VS Code and check system status')...";
    } else {
      this.tabCmd.classList.add('active');
      this.tabNlp.classList.remove('active');
      this.promptInd.textContent = '$';
      this.input.placeholder = "Execute raw PowerShell command (e.g. 'Get-Process | Select-Object -First 5')...";
    }
  }

  adjustTextareaHeight() {
    if (!this.input) return;
    this.input.style.height = 'auto';
    this.input.style.height = Math.min(80, this.input.scrollHeight) + 'px';
  }

  setAgentState(badgeText, detailText) {
    if (this.stateBadge) this.stateBadge.textContent = `STATE: ${badgeText}`;
    if (this.stateDetail) this.stateDetail.textContent = detailText;
    const compactStatus = document.getElementById('compact-status-text');
    if (compactStatus) compactStatus.textContent = badgeText;

    // Update 5-stage Cognitive Pipeline Stepper
    const stageMap = {
      READY: 'IDLE',
      IDLE: 'IDLE',
      LISTENING: 'LISTENING',
      PROCESSING: 'PROCESSING',
      EXECUTING: 'EXECUTING',
      SPEAKING: 'SPEAKING'
    };
    const activeStage = stageMap[badgeText.toUpperCase()] || 'IDLE';
    document.querySelectorAll('.pipe-step').forEach((el) => {
      el.classList.toggle('active', el.dataset.stage === activeStage);
    });
  }

  /* ------------------------------------------------------------------------
     DIRECTIVE EXECUTION PIPELINE
     ------------------------------------------------------------------------ */
  async handleDirective(text, mode = 'nlp') {
    if (!text.trim()) return;

    // 1. Play Dispatch Sound
    sound.playSend();

    // 2. Set Visualizer to Processing
    this.visualizer.setState('processing');
    this.compactVisualizer.setState('processing');
    this.setAgentState('PROCESSING', `Analyzing directive: "${text}"`);
    this.telemetry.setCpuLoadSpike(3000, 78);

    // 3. Render User Message
    this.renderMessage('user', text);

    try {
      // 4. Send to Backend API or Intelligent Offline Simulator
      const response = await api.processDirective(text, mode);

      // 5. Tool execution state briefly
      if (response.toolCall) {
        this.visualizer.setState('executing');
        this.compactVisualizer.setState('executing');
        sound.playAction();
      }

      // 6. Render Agent Response Card
      this.renderMessage('agent', response.reply, response.toolCall);
      sound.playReceive();

      // 7. Jarvis Vocal Speech Response
      this.speech.speak(response.reply);

    } catch (err) {
      sound.playError();
      this.renderMessage('agent', `⚠ Execution error encountered: ${err.message || 'Subroutine failed.'}`);
      this.setAgentState('ERROR', 'Subroutine exception occurred.');
      this.visualizer.setState('idle');
      this.compactVisualizer.setState('idle');
    }
  }

  /* ------------------------------------------------------------------------
     MESSAGE FEED RENDERING
     ------------------------------------------------------------------------ */
  renderMessage(role, text, toolCall = null) {
    if (!this.messagesContainer) return;

    const card = document.createElement('div');
    card.className = `message-card ${role === 'user' ? 'message-user' : 'message-agent'}`;

    const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const avatar = role === 'user' ? 'OPERATOR' : 'CYPHER';
    const tag = role === 'user' ? 'DIRECTIVE' : 'SYSTEM AGENT';

    let toolHtml = '';
    if (toolCall) {
      toolHtml = `
        <div class="tool-execution-card">
          <div class="tool-header">
            <span>⚡ [TOOL EXEC]</span>
            <span class="tool-meta">${toolCall.elapsed || '120ms'} • EXIT ${toolCall.exitCode}</span>
          </div>
          <div class="tool-cmd"><code>${this.escapeHtml(toolCall.command)}</code></div>
          ${toolCall.output ? `<pre class="tool-output">${this.escapeHtml(toolCall.output)}</pre>` : ''}
        </div>
      `;
    }

    card.innerHTML = `
      <div class="msg-header">
        <span class="msg-avatar">${avatar}</span>
        <span class="msg-tag">${tag}</span>
        <span class="msg-time">${timeStr}</span>
      </div>
      <div class="msg-body">
        <p>${this.formatMarkdown(text)}</p>
      </div>
      ${toolHtml}
    `;

    this.messagesContainer.appendChild(card);
    this.messagesContainer.scrollTop = this.messagesContainer.scrollHeight;

    // Notify on chat FAB if drawer is currently closed
    if (role === 'agent') {
      const drawer = document.getElementById('chat-drawer');
      const unreadDot = document.getElementById('chat-unread-dot');
      if (drawer && drawer.classList.contains('hidden')) {
        if (unreadDot) unreadDot.classList.remove('hidden');
        if (this.ui) {
          const preview = text.length > 70 ? text.slice(0, 70) + '...' : text;
          this.ui.showToast(preview, 'info');
        }
      }
    }
  }

  formatMarkdown(text) {
    return text
      .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
      .replace(/\*(.*?)\*/g, '<em>$1</em>')
      .replace(/`([^`]+)`/g, '<code>$1</code>');
  }

  escapeHtml(str) {
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }

  /* ------------------------------------------------------------------------
     BACKEND CONVERSATIONS & HEALTH
     ------------------------------------------------------------------------ */
  async checkBackendStatus() {
    const isOnline = await api.checkHealth();
    if (this.connDot && this.connText) {
      if (isOnline) {
        this.connDot.className = 'pill-dot status-online';
        this.connDot.style.background = 'var(--color-success)';
        this.connText.textContent = 'FASTAPI LINKED';
      } else {
        this.connDot.className = 'pill-dot status-offline';
        this.connDot.style.background = 'var(--color-warning)';
        this.connText.textContent = 'STANDALONE (MOCK)';
      }
    }
  }

  async loadConversations(selectId = null) {
    if (!this.selectConv) return;
    const convs = await api.getConversations();
    this.selectConv.innerHTML = '';

    if (convs.length === 0) {
      this.selectConv.innerHTML = '<option value="default">Session // Main Stream</option>';
      return;
    }

    convs.forEach(c => {
      const opt = document.createElement('option');
      opt.value = c.id;
      opt.textContent = `${c.title} (#${c.id})`;
      if (selectId && c.id === selectId) opt.selected = true;
      this.selectConv.appendChild(opt);
    });

    if (selectId) {
      api.activeConversationId = selectId;
      localStorage.setItem('cypher_active_conv_id', selectId);
      this.loadConversationMessages(selectId);
    }
  }

  async loadConversationMessages(convId) {
    if (!convId || !api.isBackendOnline) return;
    const msgs = await api.getMessages(convId);
    if (!msgs || msgs.length === 0) return;

    this.messagesContainer.innerHTML = '';
    msgs.forEach(m => {
      this.renderMessage(m.role === 'user' ? 'user' : 'agent', m.content);
    });
  }
}

// Safe initialization: handles both pending and already-fired DOMContentLoaded
function initCypherApp() {
  if (!window.cypherApp) {
    try {
      window.cypherApp = new CypherApp();
      console.log('[CYPHER OS] Application initialized successfully.');
    } catch (err) {
      console.error('[CYPHER OS] Initialization error:', err);
    }
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initCypherApp);
} else {
  initCypherApp();
}
