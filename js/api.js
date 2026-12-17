/**
 * CYPHER // JARVIS OS - BACKEND API & WEBSOCKET BRIDGE
 * Handles communication with:
 * 1. FastAPI Central Server (Auth, Conversations, Messages)
 * 2. Real-time WebSocket Agent Stream
 * 3. Autonomous Mock Agent Fallback (works offline out-of-the-box)
 */

class ApiBridge {
  constructor() {
    this.baseUrl = localStorage.getItem('cypher_backend_url') || 'http://localhost:8000';
    this.wsUrl = localStorage.getItem('cypher_ws_url') || 'ws://localhost:8000/ws';
    this.token = localStorage.getItem('cypher_jwt_token') || null;
    this.user = JSON.parse(localStorage.getItem('cypher_user') || 'null');
    
    this.isBackendOnline = false;
    this.socket = null;
    this.socketConnected = false;
    
    this.activeConversationId = localStorage.getItem('cypher_active_conv_id') || null;
    this.onConnectionStatusChange = null;
    this.onAgentMessage = null;
    this.onSocketTelemetry = null;
  }

  setUrls(baseUrl, wsUrl) {
    this.baseUrl = baseUrl.replace(/\/+$/, '');
    this.wsUrl = wsUrl;
    localStorage.setItem('cypher_backend_url', this.baseUrl);
    localStorage.setItem('cypher_ws_url', this.wsUrl);
  }

  getAuthHeaders() {
    const headers = { 'Content-Type': 'application/json' };
    if (this.token) {
      headers['Authorization'] = `Bearer ${this.token}`;
    }
    return headers;
  }

  /**
   * Health Check / Ping
   */
  async checkHealth() {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 2500);
      
      const res = await fetch(`${this.baseUrl}/`, {
        method: 'GET',
        headers: { 'Accept': 'application/json' },
        signal: controller.signal
      });
      clearTimeout(timeoutId);

      if (res.ok) {
        this.isBackendOnline = true;
        if (this.onConnectionStatusChange) {
          this.onConnectionStatusChange(true, 'FASTAPI LINKED');
        }
        return true;
      }
    } catch (e) {
      // Backend not running or unreachable
    }

    this.isBackendOnline = false;
    if (this.onConnectionStatusChange) {
      this.onConnectionStatusChange(false, 'STANDALONE (MOCK)');
    }
    return false;
  }

  /**
   * Authentication Endpoints (FastAPI /auth)
   */
  async register(username, email, password) {
    if (!this.isBackendOnline) {
      // Offline fallback mock registration
      this.user = { id: 1, username, email };
      this.token = 'mock_jwt_token_' + Date.now();
      localStorage.setItem('cypher_user', JSON.stringify(this.user));
      localStorage.setItem('cypher_jwt_token', this.token);
      return { success: true, message: 'Offline Mock Account Created' };
    }

    const res = await fetch(`${this.baseUrl}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, email, password })
    });

    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.detail || 'Registration failed');
    }
    return data;
  }

  async login(email, password) {
    if (!this.isBackendOnline) {
      // Offline fallback mock login
      this.user = { id: 1, username: email.split('@')[0], email };
      this.token = 'mock_jwt_token_' + Date.now();
      localStorage.setItem('cypher_user', JSON.stringify(this.user));
      localStorage.setItem('cypher_jwt_token', this.token);
      return { success: true, user: this.user, token: this.token };
    }

    const res = await fetch(`${this.baseUrl}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    });

    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.detail || 'Invalid email or password');
    }

    this.token = data.access_token;
    this.user = {
      id: data.user_id,
      username: data.username,
      email
    };

    localStorage.setItem('cypher_jwt_token', this.token);
    localStorage.setItem('cypher_user', JSON.stringify(this.user));
    return data;
  }

  logout() {
    this.token = null;
    this.user = null;
    localStorage.removeItem('cypher_jwt_token');
    localStorage.removeItem('cypher_user');
  }

  /**
   * Conversations Endpoints (FastAPI /conversations)
   */
  async getConversations() {
    if (!this.isBackendOnline || !this.token) {
      return [
        { id: 1, title: 'Session // Main Terminal', created_at: new Date().toISOString() }
      ];
    }

    try {
      const res = await fetch(`${this.baseUrl}/conversations/`, {
        headers: this.getAuthHeaders()
      });
      if (res.ok) {
        return await res.json();
      }
    } catch (e) {
      console.warn('[ApiBridge] Failed to fetch conversations:', e);
    }
    return [];
  }

  async createConversation(title = 'New System Directive') {
    if (!this.isBackendOnline || !this.token) {
      return { id: Date.now(), title, created_at: new Date().toISOString() };
    }

    const res = await fetch(`${this.baseUrl}/conversations/`, {
      method: 'POST',
      headers: this.getAuthHeaders(),
      body: JSON.stringify({ title })
    });

    if (!res.ok) throw new Error('Failed to create conversation');
    return await res.json();
  }

  async getMessages(conversationId) {
    if (!this.isBackendOnline || !this.token) {
      return [];
    }

    const res = await fetch(`${this.baseUrl}/conversations/${conversationId}/messages`, {
      headers: this.getAuthHeaders()
    });

    if (!res.ok) return [];
    return await res.json();
  }

  async postMessage(conversationId, content) {
    if (!this.isBackendOnline || !this.token) {
      return {
        id: Date.now(),
        conversation_id: conversationId,
        role: 'user',
        content,
        created_at: new Date().toISOString()
      };
    }

    const res = await fetch(`${this.baseUrl}/conversations/${conversationId}/messages`, {
      method: 'POST',
      headers: this.getAuthHeaders(),
      body: JSON.stringify({ content })
    });

    if (!res.ok) throw new Error('Failed to send message');
    return await res.json();
  }

  /**
   * WebSocket Connection for Live Agent Streaming
   */
  connectWebSocket() {
    if (this.socket && (this.socket.readyState === WebSocket.OPEN || this.socket.readyState === WebSocket.CONNECTING)) {
      return;
    }

    try {
      const wsUrlWithToken = this.token 
        ? `${this.wsUrl}?token=${encodeURIComponent(this.token)}`
        : this.wsUrl;

      this.socket = new WebSocket(wsUrlWithToken);

      this.socket.onopen = () => {
        this.socketConnected = true;
        const socketStatusEl = document.getElementById('socket-status-label');
        if (socketStatusEl) socketStatusEl.textContent = 'SOCKET: STREAM ACTIVE';
      };

      this.socket.onmessage = (event) => {
        try {
          const payload = JSON.parse(event.data);
          if (payload.type === 'telemetry' && this.onSocketTelemetry) {
            this.onSocketTelemetry(payload.data);
          } else if (payload.type === 'agent_message' && this.onAgentMessage) {
            this.onAgentMessage(payload.data);
          }
        } catch (err) {
          console.warn('[ApiBridge] Socket parse error:', err);
        }
      };

      this.socket.onclose = () => {
        this.socketConnected = false;
        const socketStatusEl = document.getElementById('socket-status-label');
        if (socketStatusEl) socketStatusEl.textContent = 'SOCKET: STANDBY';
      };

      this.socket.onerror = () => {
        this.socketConnected = false;
      };
    } catch (e) {
      // WebSocket endpoint optional
    }
  }

  /**
   * Autonomous Agent Logic (Handles both live backend & intelligent offline simulation)
   */
  async processDirective(userText, mode = 'nlp') {
    // If backend is online and has agent execution endpoint, route through it
    if (this.isBackendOnline && this.token) {
      // 1. Try dedicated agent execution endpoint: /agent/directive
      try {
        const agentRes = await fetch(`${this.baseUrl}/agent/directive`, {
          method: 'POST',
          headers: this.getAuthHeaders(),
          body: JSON.stringify({
            directive: userText,
            mode: mode,
            conversation_id: this.activeConversationId
          })
        });

        if (agentRes.ok) {
          const data = await agentRes.json();
          return {
            reply: data.reply || data.response || data.message || "Directive completed.",
            toolCall: data.toolCall || data.tool_execution || null
          };
        }
      } catch (e) {
        // Agent directive endpoint not yet implemented on backend
      }

      // 2. Try conversations messages endpoint
      try {
        if (this.activeConversationId) {
          const msgRes = await this.postMessage(this.activeConversationId, userText);
          if (msgRes && (msgRes.reply || msgRes.response)) {
            return {
              reply: msgRes.reply || msgRes.response,
              toolCall: msgRes.toolCall || null
            };
          }
        }
      } catch (e) {
        console.warn('[ApiBridge] Failed to post to backend:', e);
      }
    }

    // Process directive response (simulated mock agent when backend is offline)
    return await this.simulateAgentResponse(userText, mode);
  }

  /**
   * Highly detailed, intelligent Jarvis OS response simulator
   */
  async simulateAgentResponse(input, mode) {
    const text = input.trim();
    const lower = text.toLowerCase();

    // Artificial thinking delay for realism
    await new Promise(r => setTimeout(r, 650));

    // Raw shell execution mode
    if (mode === 'cmd') {
      return {
        reply: `Command dispatched to local shell execution pipeline.`,
        toolCall: {
          command: text,
          exitCode: 0,
          elapsed: '142ms',
          output: `PID: ${Math.floor(Math.random() * 8000 + 1000)} | Thread: ACTIVE\n[STDOUT] Execution verified successfully.\nReturn code: 0`
        }
      };
    }

    // Natural Language Agent Directives
    if (lower.includes('diagnostic') || lower.includes('health') || lower.includes('status')) {
      return {
        reply: `Full diagnostic sweep completed. All system metrics and local processes are operating within nominal thresholds.`,
        toolCall: {
          command: 'powershell.exe -Command "Get-CimInstance Win32_OperatingSystem | Select-Object TotalVisibleMemorySize, FreePhysicalMemory; Test-Connection 1.1.1.1 -Count 1"',
          exitCode: 0,
          elapsed: '210ms',
          output: `Total Memory: 16,384 MB | Available: 8,760 MB (53.4% Free)\nPing 1.1.1.1: 14ms (0% Packet Loss)\nHardware thermal status: 42°C (Optimal)`
        }
      };
    }

    if (lower.includes('code') || lower.includes('vs code') || lower.includes('dev suite')) {
      return {
        reply: `Development environment initiated. Visual Studio Code workspace and integrated terminal ready on primary display.`,
        toolCall: {
          command: 'code.cmd . && Start-Process powershell',
          exitCode: 0,
          elapsed: '185ms',
          output: `Process spawned: Code.exe (PID 6420)\nTarget directory: C:\\Users\\vanda\\OneDrive\\Desktop\\Cypher_UI`
        }
      };
    }

    if (lower.includes('process') || lower.includes('heavy') || lower.includes('ram') || lower.includes('memory')) {
      return {
        reply: `Analyzed active OS process tree. Top memory consumers identified and indexed.`,
        toolCall: {
          command: 'powershell.exe -Command "Get-Process | Sort-Object WorkingSet -Descending | Select-Object -First 5 ProcessName, Id, WS"',
          exitCode: 0,
          elapsed: '124ms',
          output: `1. msedge.exe       [PID 14208]  -  482 MB\n2. Code.exe         [PID 8912]   -  340 MB\n3. python.exe       [PID 3216]   -  180 MB\n4. explorer.exe     [PID 4110]   -  112 MB\n5. svchost.exe      [PID 1024]   -   94 MB`
        }
      };
    }

    if (lower.includes('clean') || lower.includes('temp') || lower.includes('cache')) {
      return {
        reply: `Temporary cache purge executed. Released 1.42 GB of unindexed scrap files and stale system temp caches.`,
        toolCall: {
          command: 'Remove-Item -Path "$env:TEMP\\*" -Recurse -Force -ErrorAction SilentlyContinue',
          exitCode: 0,
          elapsed: '340ms',
          output: `Purged 1,842 files in C:\\Users\\vanda\\AppData\\Local\\Temp\\\nFreed: 1,452,890 KB\nStatus: Cache clean`
        }
      };
    }

    if (lower.includes('lock') || lower.includes('sleep') || lower.includes('power')) {
      return {
        reply: `Security protocol triggered. Workstation lock sequence queued.`,
        toolCall: {
          command: 'rundll32.exe user32.dll,LockWorkStation',
          exitCode: 0,
          elapsed: '45ms',
          output: `[USER32] LockWorkStation called successfully.`
        }
      };
    }

    if (lower.includes('mute') || lower.includes('audio') || lower.includes('volume')) {
      return {
        reply: `Audio endpoint state toggled. Master audio output updated.`,
        toolCall: {
          command: 'powershell.exe -Command "(New-Object -ComObject WScript.Shell).SendKeys([char]173)"',
          exitCode: 0,
          elapsed: '68ms',
          output: `Master volume mute toggled.`
        }
      };
    }

    // Default intelligent assistant response (when backend is offline or has no custom handler yet)
    return {
      reply: `Directive received: "${text}". Note: Cypher is currently operating in local Standalone (Mock) mode because the central AI backend on http://localhost:8000 is offline. Once your FastAPI backend and LLM are linked, you will receive intelligent, dynamic AI answers here.`,
      toolCall: {
        command: `agent.execute_directive("${text.replace(/"/g, '\\"')}")`,
        exitCode: 0,
        elapsed: '175ms',
        output: `[STANDALONE_MODE] Local agent simulation active.\nBackend link: http://localhost:8000 (Standby)`
      }
    };
  }
}

export const api = new ApiBridge();
