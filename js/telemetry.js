/**
 * CYPHER // JARVIS OS - SYSTEM TELEMETRY HUD
 * Real-time hardware telemetry gauges, dual-series sparkline chart, and uptime monitor
 */

export class TelemetryEngine {
  constructor() {
    this.cpuPercent = 24;
    this.ramPercent = 48;
    this.totalRamGb = 16.0;
    this.usedRamGb = 7.6;
    this.netRate = 1.4;
    this.powerPercent = 96;
    this.uptimeSeconds = 0;

    // Historical ring buffers for live sparkline chart
    this.maxPoints = 28;
    this.cpuHistory = Array.from({ length: this.maxPoints }, () => 20 + Math.random() * 14);
    this.ramHistory = Array.from({ length: this.maxPoints }, () => 44 + Math.random() * 6);

    // DOM Elements
    this.cpuNumEl = document.getElementById('cpu-percent');
    this.cpuFillEl = document.getElementById('gauge-cpu-fill');
    this.cpuDetailEl = document.getElementById('cpu-detail');
    
    this.ramNumEl = document.getElementById('ram-percent');
    this.ramFillEl = document.getElementById('gauge-ram-fill');
    this.ramDetailEl = document.getElementById('ram-detail');

    this.netBarEl = document.getElementById('net-bar');
    this.netRateEl = document.getElementById('net-rate');
    this.powerBarEl = document.getElementById('power-bar');
    this.powerStatEl = document.getElementById('power-stat');

    this.uptimeEl = document.getElementById('uptime-val');
    this.clockEl = document.getElementById('clock-local');
    this.latencyEl = document.getElementById('latency-val');

    this.compactCpuEl = document.getElementById('compact-cpu');
    this.compactRamEl = document.getElementById('compact-ram');

    this.sparklineCanvas = document.getElementById('telemetry-sparkline');
    this.sparklineCtx = this.sparklineCanvas ? this.sparklineCanvas.getContext('2d') : null;

    this.circumference = 251.327;

    this.startClock();
    this.startTelemetryLoop();
  }

  startClock() {
    setInterval(() => {
      this.uptimeSeconds++;
      const hrs = String(Math.floor(this.uptimeSeconds / 3600)).padStart(2, '0');
      const mins = String(Math.floor((this.uptimeSeconds % 3600) / 60)).padStart(2, '0');
      const secs = String(this.uptimeSeconds % 60).padStart(2, '0');
      if (this.uptimeEl) this.uptimeEl.textContent = `${hrs}:${mins}:${secs}`;

      const now = new Date();
      if (this.clockEl) {
        this.clockEl.textContent = now.toTimeString().split(' ')[0];
      }
    }, 1000);
  }

  startTelemetryLoop() {
    setInterval(() => {
      const targetCpu = Math.max(12, Math.min(88, this.cpuPercent + (Math.random() - 0.5) * 12));
      this.cpuPercent = Math.round(targetCpu);

      const ramJitter = (Math.random() - 0.5) * 0.2;
      this.usedRamGb = Math.max(5.5, Math.min(13.5, this.usedRamGb + ramJitter));
      this.ramPercent = Math.round((this.usedRamGb / this.totalRamGb) * 100);

      this.netRate = Math.max(0.2, (parseFloat(this.netRate) + (Math.random() - 0.5) * 0.8)).toFixed(1);

      const latency = Math.floor(10 + Math.random() * 8);
      if (this.latencyEl) this.latencyEl.textContent = `${latency}ms`;

      this.cpuHistory.push(this.cpuPercent);
      if (this.cpuHistory.length > this.maxPoints) this.cpuHistory.shift();

      this.ramHistory.push(this.ramPercent);
      if (this.ramHistory.length > this.maxPoints) this.ramHistory.shift();

      this.updateDOM();
    }, 1500);

    this.updateDOM();
  }

  updateDOM() {
    if (this.cpuNumEl) this.cpuNumEl.textContent = this.cpuPercent;
    if (this.compactCpuEl) this.compactCpuEl.textContent = `${this.cpuPercent}%`;
    if (this.cpuFillEl) {
      const offset = this.circumference - (this.cpuPercent / 100) * this.circumference;
      this.cpuFillEl.style.strokeDashoffset = offset;
    }
    if (this.cpuDetailEl) {
      const ghz = (3.4 + (this.cpuPercent / 100) * 0.8).toFixed(1);
      this.cpuDetailEl.textContent = `8 CORES @ ${ghz} GHz`;
    }

    if (this.ramNumEl) this.ramNumEl.textContent = this.ramPercent;
    if (this.compactRamEl) this.compactRamEl.textContent = `${this.ramPercent}%`;
    if (this.ramFillEl) {
      const offset = this.circumference - (this.ramPercent / 100) * this.circumference;
      this.ramFillEl.style.strokeDashoffset = offset;
    }
    if (this.ramDetailEl) {
      this.ramDetailEl.textContent = `${this.usedRamGb.toFixed(1)} / ${this.totalRamGb.toFixed(1)} GB`;
    }

    if (this.netRateEl) this.netRateEl.textContent = `${this.netRate} MB/s`;
    if (this.netBarEl) {
      const netWidth = Math.min(100, Math.round(parseFloat(this.netRate) * 22));
      this.netBarEl.style.width = `${netWidth}%`;
    }

    if (this.powerBarEl) this.powerBarEl.style.width = `${this.powerPercent}%`;
    if (this.powerStatEl) this.powerStatEl.textContent = `${this.powerPercent}% AC`;

    this.drawSparkline();
  }

  drawSparkline() {
    if (!this.sparklineCtx || !this.sparklineCanvas) return;
    const ctx = this.sparklineCtx;
    const w = this.sparklineCanvas.width;
    const h = this.sparklineCanvas.height;

    const style = getComputedStyle(document.documentElement);
    const primary = style.getPropertyValue('--neon-primary').trim() || '#38bdf8';
    const secondary = style.getPropertyValue('--neon-secondary').trim() || '#818cf8';

    ctx.clearRect(0, 0, w, h);

    // Subtle horizontal grid lines
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.06)';
    ctx.lineWidth = 1;
    [0.25, 0.5, 0.75].forEach((ratio) => {
      const y = Math.round(h * ratio);
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    });

    const drawSeries = (data, color, fillAlpha) => {
      if (data.length < 2) return;
      const stepX = w / (this.maxPoints - 1);

      ctx.save();
      ctx.beginPath();
      data.forEach((val, idx) => {
        const x = idx * stepX;
        const y = h - (val / 100) * (h - 8) - 4;
        if (idx === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });

      ctx.strokeStyle = color;
      ctx.lineWidth = 1.8;
      ctx.shadowColor = color;
      ctx.shadowBlur = 6;
      ctx.stroke();

      // Gradient fill under curve
      ctx.shadowBlur = 0;
      ctx.lineTo(w, h);
      ctx.lineTo(0, h);
      ctx.closePath();
      ctx.globalAlpha = fillAlpha;
      ctx.fillStyle = color;
      ctx.fill();
      ctx.restore();
    };

    drawSeries(this.ramHistory, secondary, 0.10);
    drawSeries(this.cpuHistory, primary, 0.16);
  }

  setCpuLoadSpike(durationMs = 2500, spikePercent = 82) {
    const prev = this.cpuPercent;
    this.cpuPercent = spikePercent;
    this.cpuHistory.push(spikePercent);
    if (this.cpuHistory.length > this.maxPoints) this.cpuHistory.shift();
    this.updateDOM();
    setTimeout(() => {
      this.cpuPercent = prev;
      this.updateDOM();
    }, durationMs);
  }
}
