/**
 * CYPHER AGENT HUD - SPEECH ENGINE (STT & TTS)
 * Web Speech Recognition for voice input and SpeechSynthesis for Jarvis voice readout.
 */

export class SpeechEngine {
  constructor(options = {}) {
    this.onResult = options.onResult || (() => {});
    this.onStateChange = options.onStateChange || (() => {});
    this.onError = options.onError || (() => {});

    this.isListening = false;
    this.isSpeaking = false;
    this.voiceEnabled = localStorage.getItem("cypher_voice_muted") !== "true";
    this.selectedVoice = null;
    this.pitch = parseFloat(localStorage.getItem("cypher_voice_pitch") || "0.95");
    this.rate = parseFloat(localStorage.getItem("cypher_voice_rate") || "1.05");

    this.initRecognition();
    this.initSynthesis();
  }

  initRecognition() {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      console.warn("Web Speech API not supported in this browser.");
      return;
    }

    this.recognition = new SpeechRecognition();
    this.recognition.continuous = false;
    this.recognition.interimResults = true;
    this.recognition.lang = "en-US";

    this.recognition.onstart = () => {
      this.isListening = true;
      this.onStateChange("listening");
    };

    this.recognition.onresult = (event) => {
      let interim = "";
      let final = "";

      for (let i = event.resultIndex; i < event.results.length; ++i) {
        if (event.results[i].isFinal) {
          final += event.results[i][0].transcript;
        } else {
          interim += event.results[i][0].transcript;
        }
      }

      this.onResult({ final: final.trim(), interim: interim.trim() });
    };

    this.recognition.onerror = (event) => {
      this.isListening = false;
      this.onStateChange("idle");
      this.onError(event.error);
    };

    this.recognition.onend = () => {
      this.isListening = false;
      this.onStateChange("idle");
    };
  }

  initSynthesis() {
    if (!("speechSynthesis" in window)) return;

    const loadVoices = () => {
      const voices = window.speechSynthesis.getVoices();
      if (!voices || voices.length === 0) return;

      const savedVoiceName = localStorage.getItem("cypher_voice_name");
      if (savedVoiceName) {
        this.selectedVoice = voices.find((v) => v.name === savedVoiceName);
      }

      if (!this.selectedVoice) {
        // Preferred natural/cinematic voices
        this.selectedVoice =
          voices.find((v) => v.name.includes("Natural") || v.name.includes("David") || v.name.includes("Guy") || v.name.includes("Google US English")) ||
          voices.find((v) => v.lang.startsWith("en")) ||
          voices[0];
      }

      // Populate voice select dropdown in settings
      const select = document.getElementById("config-voice-select");
      if (select) {
        // Sort English voices first, then others
        const sorted = [...voices].sort((a, b) => {
          const aEn = a.lang.startsWith("en") ? 0 : 1;
          const bEn = b.lang.startsWith("en") ? 0 : 1;
          return aEn - bEn || a.name.localeCompare(b.name);
        });

        select.innerHTML = sorted
          .map((v) => `<option value="${v.name}">${v.name} (${v.lang})</option>`)
          .join("");

        if (this.selectedVoice) {
          select.value = this.selectedVoice.name;
        }

        select.onchange = () => {
          this.setVoiceByName(select.value);
        };
      }
    };

    loadVoices();
    if (window.speechSynthesis.onvoiceschanged !== undefined) {
      window.speechSynthesis.onvoiceschanged = loadVoices;
    }
  }

  setVoiceByName(name) {
    if (!("speechSynthesis" in window)) return;
    const voices = window.speechSynthesis.getVoices();
    const found = voices.find((v) => v.name === name);
    if (found) {
      this.selectedVoice = found;
      localStorage.setItem("cypher_voice_name", found.name);
      return true;
    }
    return false;
  }

  testVoice() {
    this.speak("Voice synthesizer online. All systems nominal, Operator.");
  }

  toggleListening() {
    if (!this.recognition) {
      if (this.onError) this.onError('not-supported');
      return;
    }
    if (this.isListening) {
      try {
        this.recognition.stop();
      } catch (e) {}
    } else {
      try {
        this.recognition.start();
      } catch (e) {
        console.warn('Recognition start error:', e);
        if (e.name === 'InvalidStateError') {
          try {
            this.recognition.stop();
            setTimeout(() => {
              try { this.recognition.start(); } catch (err) {}
            }, 150);
          } catch (err) {}
        } else if (this.onError) {
          this.onError(e.name || e.message);
        }
      }
    }
  }

  toggleVoice() {
    this.voiceEnabled = !this.voiceEnabled;
    localStorage.setItem("cypher_voice_muted", (!this.voiceEnabled).toString());
    if (!this.voiceEnabled) {
      this.stopSpeaking();
    }
    return this.voiceEnabled;
  }

  speak(text) {
    if (!this.voiceEnabled || !("speechSynthesis" in window)) return;

    // Strip out markdown formatting and code blocks for speech
    const clean = text
      .replace(/```[\s\S]*?```/g, "Code block executed.")
      .replace(/`([^`]+)`/g, "$1")
      .replace(/[*_#~>]/g, "")
      .trim();

    if (!clean) return;

    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(clean);
    if (this.selectedVoice) utterance.voice = this.selectedVoice;
    utterance.pitch = this.pitch;
    utterance.rate = this.rate;

    utterance.onstart = () => {
      this.isSpeaking = true;
      this.onStateChange("speaking");
    };

    utterance.onend = () => {
      this.isSpeaking = false;
      this.onStateChange("idle");
    };

    utterance.onerror = () => {
      this.isSpeaking = false;
      this.onStateChange("idle");
    };

    window.speechSynthesis.speak(utterance);
  }

  stopSpeaking() {
    if ("speechSynthesis" in window) {
      window.speechSynthesis.cancel();
      this.isSpeaking = false;
      this.onStateChange("idle");
    }
  }
}
