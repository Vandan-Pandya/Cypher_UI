# ⚡ CYPHER // JARVIS OS - AI AGENT FRONTEND & HUD

An ultra-modern, futuristic sci-fi desktop interface and HUD for **Mini Jarvis** — an autonomous system automation agent. Designed with high-performance Canvas 3D gyroscopic arc reactor graphics, holographic telemetry, speech synthesis, voice dictation, system automation decks, and deep FastAPI backend integration.

---

## 🌟 Key Features

### 1. 🌌 Holographic 3D Gyroscopic Arc Reactor
- **Interactive Multi-Ring Canvas HUD**: 4 concentric rotating gyroscopic rings with angle reticles, telemetry ticks, and orbital particles running at smooth 60fps.
- **Dynamic State Morphing**:
  - `IDLE`: Gentle rotation with rhythmic cyan core breathing pulse.
  - `LISTENING`: Real-time audio reactive waveforms dancing with microphone frequencies.
  - `PROCESSING`: High-speed contra-rotation with golden synaptic electric arcs.
  - `EXECUTING`: Laser-focused target bracket lock and radar sweep.
  - `SPEAKING`: Resonant frequency spectrum dancing outward with voice narration.

### 2. 🎙️ Voice & Audio Synthesis System
- **Zero-Dependency Procedural SFX**: Mathematical Web Audio API sound synthesizer producing tactile sci-fi clicks, power-up chords, sonar pings, dispatch pulses, and warning buzzes.
- **Jarvis Voice Feedback (TTS)**: Reads tactical reports and execution responses aloud using browser speech synthesis with configurable pitch, speed, and voice profile.
- **Voice Dictation (STT)**: One-click microphone toggle for hands-free natural language directives.

### 3. 📊 Hardware Telemetry & Resource Monitor
- Real-time animated circular gauges for **CPU Load %** and **RAM Usage** (e.g. `7.6 / 16.0 GB`).
- Dynamic sparklines for **Network Activity (MB/s)**, **Power / Battery Level**, and **System Latency (ms)**.
- Live session uptime timer and synchronized local clock.

### 4. ⚡ Quick Automation Deck
- 1-click execution cards for common OS tasks:
  - ⚡ **PowerShell Prompt**
  - 💻 **VS Code Project Workspace**
  - 🌐 **Web Browser**
  - 📁 **File Explorer**
  - 🔇 **Mute Master Audio**
  - 🔒 **Lock Workstation Screen**
  - 🧹 **Clean Temp Files & Cache**
  - 🩺 **Full Hardware Diagnostic**
- Active agent routine task queue tracking ongoing and completed subroutines.

### 5. 🗗 Dual View Modes
- **Command Matrix Mode**: Comprehensive 3-column multi-monitor command center.
- **Compact Floating HUD Mode**: Minimalist floating cyber widget with mini-reactor, mic trigger, and quick directive bar — ideal for pinning on your screen while working!

### 6. 🎨 4 Cyber Hologram Themes
- 💠 **Arc Cyan** (Default Iron Man Arc Reactor)
- 🔶 **Friday Amber** (F.R.I.D.A.Y. Gold)
- ❇️ **Matrix Emerald** (Cyberpunk Matrix Green)
- 🛑 **War Crimson** (War Machine Sith Red)

---

## 🚀 Quick Start (1-Click Launch)

### Option A: 1-Click Desktop App (Windows)
Double-click `run.bat` in this folder:
```cmd
run.bat
```
*This starts the local Python server and launches Cypher inside a clean, standalone, frameless desktop application window via Microsoft Edge `--app` mode!*

### Option B: Manual Startup
Run the lightweight Python server:
```bash
python server.py
```
Then open your browser at **[http://localhost:3000](http://localhost:3000)**.

---

## 🔗 Connecting to your FastAPI Backend (`Mini Jarvis`)

Cypher is built to connect directly to the `Mini Jarvis` FastAPI backend running on port `8000`.

### 1. Enable CORS in `central_server/main.py`
In your `Mini Jarvis/central_server/main.py`, add `CORSMiddleware` so the browser can make API calls to port 8000:

```python
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from central_server.api.auth import router as auth_router
from central_server.api.conversation import router as conversation_router

app = FastAPI(
    title="Mini JARVIS",
    description="Central AI Assistant API",
    version="0.3.0",
)

# Enable CORS for Cypher UI
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth_router)
app.include_router(conversation_router)

@app.get("/")
def home():
    return {
        "message": "Mini JARVIS is running!",
        "status": "healthy",
    }
```

### 2. Supported Endpoints
- **Health Check**: `GET http://localhost:8000/`
- **Auth Login**: `POST http://localhost:8000/auth/login`
- **Auth Register**: `POST http://localhost:8000/auth/register`
- **Conversations**: `GET / POST http://localhost:8000/conversations/`
- **Messages**: `GET / POST http://localhost:8000/conversations/{id}/messages`
- **WebSocket Bridge**: `ws://localhost:8000/ws`

### 3. Standalone / Offline Mode
If your FastAPI server is not currently running, Cypher automatically operates in **Standalone (Mock Agent)** mode. All UI animations, commands, voice synthesis, and simulated tool executions work seamlessly out-of-the-box!

---

## 📂 Project Architecture

```text
Cypher_UI/
├── css/
│   └── styles.css          # Cyber-HUD glassmorphism, themes, scanlines, animations
├── js/
│   ├── app.js              # Master application coordinator
│   ├── api.js              # FastAPI connector (Auth, Conversations, Messages) + Offline Agent
│   ├── audio.js            # Web Audio API procedural SFX synthesizer
│   ├── automation.js       # System automation deck, quick triggers, task queue
│   ├── config.js           # Global config and endpoint constants
│   ├── core-visualizer.js  # 3D Gyroscopic Arc Reactor Canvas & audio reactive waveform
│   ├── speech.js           # Speech-to-Text (STT) & SpeechSynthesis (TTS) engine
│   ├── telemetry.js        # Real-time hardware telemetry gauges, sparklines, uptime
│   └── ui.js               # Full/Compact HUD toggle, theme engine, modals, notifications
├── index.html              # Main futuristic UI interface entry point
├── server.py               # Lightweight local Python server with FastAPI reverse-proxy
├── server.js               # Lightweight local Node.js server (alternative)
├── run.bat                 # 1-click Windows Desktop Launcher (Edge --app standalone window)
├── .gitignore              # Git ignore rules
└── README.md               # Documentation and backend setup guide
```
