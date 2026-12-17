/**
 * CYPHER AGENT HUD - QUANTUM NEURAL CORE VISUALIZER
 * Next-gen 60fps Canvas HUD with 3D perspective orbital gyroscopes,
 * live synaptic neural mesh, radial harmonic spectrum, and radar scanner.
 */

export class CoreVisualizer {
  constructor(canvasId) {
    this.canvas = document.getElementById(canvasId);
    if (!this.canvas) return;
    this.ctx = this.canvas.getContext("2d");

    this.waveformCanvas = document.getElementById("waveform-canvas");
    this.waveformCtx = this.waveformCanvas ? this.waveformCanvas.getContext("2d") : null;

    this.state = "idle"; // 'idle' | 'listening' | 'processing' | 'executing' | 'speaking'
    this.isCompact = canvasId === "compact-canvas";

    // Rotational & time state
    this.rot1 = 0;
    this.rot2 = 0;
    this.rot3 = 0;
    this.rot4 = 0;
    this.sweepAngle = 0;
    this.pulse = 0;
    this.pulseSpeed = 0.032;
    this.wavePhase = 0;

    // Synaptic Neural Constellation Nodes
    this.neuralNodes = [];
    this.initNeuralNodes();

    // Quantum Orbiting Particles
    this.particles = [];
    this.initParticles();

    // Colors
    this.updateColorsFromCSS();

    this.animate = this.animate.bind(this);
    if (typeof requestAnimationFrame !== "undefined") {
      requestAnimationFrame(this.animate);
    }
  }

  updateColorsFromCSS() {
    const style = getComputedStyle(document.documentElement);
    this.neonPrimary = style.getPropertyValue("--neon-primary").trim() || "#38bdf8";
    this.neonGlow = style.getPropertyValue("--neon-glow").trim() || "rgba(139, 92, 246, 0.55)";
    this.neonSecondary = style.getPropertyValue("--neon-secondary").trim() || "#a855f7";
    this.neonAccent = style.getPropertyValue("--neon-accent").trim() || "#c4b5fd";
  }

  initNeuralNodes() {
    const count = this.isCompact ? 8 : 18;
    this.neuralNodes = [];
    for (let i = 0; i < count; i++) {
      this.neuralNodes.push({
        baseAngle: (i / count) * Math.PI * 2,
        radialOffset: (Math.random() - 0.5) * (this.isCompact ? 6 : 22),
        speed: (Math.random() * 0.004 + 0.002) * (i % 2 === 0 ? 1 : -1),
        phase: Math.random() * Math.PI * 2,
        size: this.isCompact ? 1.4 : (Math.random() * 1.6 + 1.4),
      });
    }
  }

  initParticles() {
    const count = this.isCompact ? 14 : 44;
    this.particles = [];
    for (let i = 0; i < count; i++) {
      this.particles.push({
        angle: Math.random() * Math.PI * 2,
        dist: (this.isCompact ? 18 : 80) + Math.random() * (this.isCompact ? 28 : 185),
        speed: (Math.random() * 0.012 + 0.004) * (Math.random() > 0.5 ? 1 : -1),
        size: Math.random() * 2 + 0.9,
        alpha: Math.random() * 0.65 + 0.25,
        pulseOffset: Math.random() * Math.PI * 2,
        useSecondary: i % 3 === 0,
      });
    }
  }

  setState(newState) {
    this.state = newState;
    if (newState === "processing") {
      this.pulseSpeed = 0.085;
    } else if (newState === "listening") {
      this.pulseSpeed = 0.06;
    } else if (newState === "executing") {
      this.pulseSpeed = 0.1;
    } else if (newState === "speaking") {
      this.pulseSpeed = 0.055;
    } else {
      this.pulseSpeed = 0.032;
    }
  }

  resize() {}

  animate() {
    if (!this.canvas || !this.ctx) return;

    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);

    const cx = this.canvas.width / 2;
    const cy = this.canvas.height / 2;
    const baseR = this.isCompact ? 40 : Math.min(cx, cy) * 0.69;

    let speedMult = 1.0;
    if (this.state === "processing") speedMult = 2.6;
    else if (this.state === "executing") speedMult = 3.2;
    else if (this.state === "listening") speedMult = 1.7;
    else if (this.state === "speaking") speedMult = 1.5;

    this.rot1 += 0.01 * speedMult;
    this.rot2 -= 0.014 * speedMult;
    this.rot3 += 0.018 * speedMult;
    this.rot4 -= 0.006 * speedMult;
    this.sweepAngle += 0.022 * speedMult;
    this.pulse += this.pulseSpeed;

    const activeAmp = this.state === "speaking" || this.state === "listening" ? 0.11 : 0.045;
    const pulseScale = 1 + Math.sin(this.pulse) * activeAmp;

    // 1. Volumetric Dual-Tone Neural Core Aura
    this.drawCoreBloom(cx, cy, baseR, pulseScale);

    // 2. Rotating Radar / Neural Scanner Sweep (Full mode)
    if (!this.isCompact) {
      this.drawScannerSweep(cx, cy, baseR * 1.12);
    }

    // 3. 3D Perspective Orbital Gyroscopes (3 Intersecting Quantum Ellipses)
    this.draw3DOrbits(cx, cy, baseR, pulseScale);

    // 4. Radial Harmonic Spectrum Ring (hugging the mic core)
    this.drawHarmonicSpectrum(cx, cy, baseR * 0.44 * pulseScale);

    // 5. Geometric Quantum Containment Hexagon
    this.drawHexContainment(cx, cy, baseR * 0.66, this.rot2);

    // 6. Live Synaptic Neural Mesh (Connected AI Nodes)
    if (!this.isCompact) {
      this.drawNeuralMesh(cx, cy, baseR * 0.86);
    }

    // 7. Precision Aerospace Telemetry & Segmented Arcs
    this.drawPrecisionTicks(cx, cy, baseR * 1.02, this.rot4);
    this.drawSegmentedArcs(cx, cy, baseR * 1.15, this.rot1);

    // 8. Far Outer Azimuth Compass Ring (Full mode)
    if (!this.isCompact) {
      this.drawOuterAzimuthRing(cx, cy, baseR * 1.32, this.rot4 * 0.6);
    }

    // 9. Quantum Dust Particles
    this.drawParticles(cx, cy);

    // 10. Smooth Concentric Pulse Ripple when Processing / Executing
    if (this.state === "processing" || this.state === "executing") {
      this.drawEnergyPulse(cx, cy, baseR);
    }

    // 11. Bottom Waveform Canvas
    if (this.waveformCtx && !this.isCompact) {
      this.drawWaveformStrip();
    }

    if (typeof requestAnimationFrame !== "undefined") {
      requestAnimationFrame(this.animate);
    }
  }

  drawCoreBloom(cx, cy, baseR, pulseScale) {
    const outer = baseR * 0.65 * pulseScale;
    const grad = this.ctx.createRadialGradient(cx, cy, 4, cx, cy, outer);
    grad.addColorStop(0, this.neonPrimary);
    grad.addColorStop(0.32, this.neonGlow);
    grad.addColorStop(0.68, "rgba(0, 0, 0, 0.05)");
    grad.addColorStop(1, "rgba(0, 0, 0, 0)");

    this.ctx.fillStyle = grad;
    this.ctx.beginPath();
    this.ctx.arc(cx, cy, outer, 0, Math.PI * 2);
    this.ctx.fill();
  }

  drawScannerSweep(cx, cy, r) {
    this.ctx.save();
    this.ctx.translate(cx, cy);
    this.ctx.rotate(this.sweepAngle);

    const sweepGrad = this.ctx.createRadialGradient(0, 0, r * 0.25, 0, 0, r);
    sweepGrad.addColorStop(0, "rgba(0, 0, 0, 0)");
    sweepGrad.addColorStop(0.7, this.neonGlow);
    sweepGrad.addColorStop(1, "rgba(0, 0, 0, 0)");

    this.ctx.globalAlpha = 0.16;
    this.ctx.fillStyle = sweepGrad;
    this.ctx.beginPath();
    this.ctx.moveTo(0, 0);
    this.ctx.arc(0, 0, r, -0.35, 0.35);
    this.ctx.closePath();
    this.ctx.fill();

    // Leading scanner laser line
    this.ctx.globalAlpha = 0.45;
    this.ctx.strokeStyle = this.neonPrimary;
    this.ctx.lineWidth = 1.2;
    this.ctx.beginPath();
    this.ctx.moveTo(r * 0.32, 0);
    this.ctx.lineTo(r, 0);
    this.ctx.stroke();

    this.ctx.restore();
  }

  draw3DOrbits(cx, cy, baseR, pulseScale) {
    const orbits = [
      { tiltAngle: 0.35, rx: baseR * 0.94, ry: baseR * 0.34, rot: this.rot1 * 0.7, speed: this.rot3, color: this.neonPrimary },
      { tiltAngle: -0.55, rx: baseR * 0.94, ry: baseR * 0.32, rot: this.rot2 * 0.6, speed: -this.rot1 * 1.4, color: this.neonSecondary },
      { tiltAngle: 1.45, rx: baseR * 0.90, ry: baseR * 0.30, rot: this.rot3 * 0.5, speed: this.rot2 * 1.6, color: this.neonAccent },
    ];

    orbits.forEach((orb, idx) => {
      this.ctx.save();
      this.ctx.translate(cx, cy);
      this.ctx.rotate(orb.tiltAngle + Math.sin(this.pulse * 0.3 + idx) * 0.08);

      // Draw translucent 3D elliptical ring
      this.ctx.strokeStyle = orb.color;
      this.ctx.globalAlpha = 0.38;
      this.ctx.lineWidth = this.isCompact ? 1 : 1.4;
      this.ctx.shadowColor = orb.color;
      this.ctx.shadowBlur = 8;

      this.ctx.beginPath();
      this.ctx.ellipse(0, 0, orb.rx * pulseScale, orb.ry, 0, 0, Math.PI * 2);
      this.ctx.stroke();

      // Orbiting Quantum Node on the ellipse
      const nodeAngle = orb.speed * 1.5 + idx * 2.1;
      const nx = Math.cos(nodeAngle) * orb.rx * pulseScale;
      const ny = Math.sin(nodeAngle) * orb.ry;

      this.ctx.globalAlpha = 0.95;
      this.ctx.fillStyle = "#ffffff";
      this.ctx.beginPath();
      this.ctx.arc(nx, ny, this.isCompact ? 2 : 3.2, 0, Math.PI * 2);
      this.ctx.fill();

      this.ctx.restore();
    });
  }

  drawHarmonicSpectrum(cx, cy, r) {
    const bars = this.isCompact ? 24 : 48;
    this.ctx.save();
    this.ctx.translate(cx, cy);
    this.ctx.rotate(this.rot4 * 0.5);

    for (let i = 0; i < bars; i++) {
      const a = (i / bars) * Math.PI * 2;
      let amp = 0.2;
      if (this.state === "listening" || this.state === "speaking") {
        amp = 0.35 + 0.65 * Math.abs(Math.sin(this.pulse * 2.4 + i * 0.45));
      } else if (this.state === "processing" || this.state === "executing") {
        amp = 0.3 + 0.55 * Math.abs(Math.cos(this.pulse * 3.0 + i * 0.6));
      } else {
        amp = 0.16 + 0.16 * Math.sin(this.pulse * 1.2 + i * 0.5);
      }

      const len = (this.isCompact ? 4 : 13) * amp;
      const x1 = Math.cos(a) * r;
      const y1 = Math.sin(a) * r;
      const x2 = Math.cos(a) * (r + len);
      const y2 = Math.sin(a) * (r + len);

      this.ctx.strokeStyle = i % 2 === 0 ? this.neonPrimary : this.neonSecondary;
      this.ctx.lineWidth = this.isCompact ? 1.2 : 2;
      this.ctx.globalAlpha = 0.78;
      this.ctx.beginPath();
      this.ctx.moveTo(x1, y1);
      this.ctx.lineTo(x2, y2);
      this.ctx.stroke();
    }
    this.ctx.restore();
  }

  drawHexContainment(cx, cy, r, angle) {
    this.ctx.save();
    this.ctx.translate(cx, cy);
    this.ctx.rotate(angle);

    const sides = 6;
    this.ctx.strokeStyle = this.neonSecondary;
    this.ctx.lineWidth = 1.2;
    this.ctx.globalAlpha = 0.48;
    this.ctx.shadowColor = this.neonSecondary;
    this.ctx.shadowBlur = 10;

    this.ctx.beginPath();
    for (let i = 0; i <= sides; i++) {
      const a = (i / sides) * Math.PI * 2;
      const x = Math.cos(a) * r;
      const y = Math.sin(a) * r;
      if (i === 0) this.ctx.moveTo(x, y);
      else this.ctx.lineTo(x, y);
    }
    this.ctx.stroke();

    // Vertex nodes
    this.ctx.fillStyle = this.neonPrimary;
    this.ctx.globalAlpha = 0.85;
    for (let i = 0; i < sides; i++) {
      const a = (i / sides) * Math.PI * 2;
      this.ctx.beginPath();
      this.ctx.arc(Math.cos(a) * r, Math.sin(a) * r, this.isCompact ? 1.5 : 2.5, 0, Math.PI * 2);
      this.ctx.fill();
    }
    this.ctx.restore();
  }

  drawNeuralMesh(cx, cy, baseRadius) {
    const pts = this.neuralNodes.map((n) => {
      n.baseAngle += n.speed;
      const r = baseRadius + Math.sin(this.pulse * 0.8 + n.phase) * n.radialOffset;
      return {
        x: cx + Math.cos(n.baseAngle) * r,
        y: cy + Math.sin(n.baseAngle) * r,
        size: n.size,
      };
    });

    this.ctx.save();
    // Draw synaptic lines between neighboring nodes
    const maxDist = 112;
    for (let i = 0; i < pts.length; i++) {
      for (let j = i + 1; j < pts.length; j++) {
        const dx = pts[i].x - pts[j].x;
        const dy = pts[i].y - pts[j].y;
        const dist = Math.hypot(dx, dy);
        if (dist < maxDist) {
          this.ctx.strokeStyle = this.neonSecondary;
          this.ctx.globalAlpha = (1 - dist / maxDist) * 0.45;
          this.ctx.lineWidth = 1;
          this.ctx.beginPath();
          this.ctx.moveTo(pts[i].x, pts[i].y);
          this.ctx.lineTo(pts[j].x, pts[j].y);
          this.ctx.stroke();
        }
      }
    }

    // Draw nodes
    pts.forEach((p, idx) => {
      this.ctx.fillStyle = idx % 2 === 0 ? this.neonPrimary : this.neonAccent;
      this.ctx.globalAlpha = 0.85;
      this.ctx.shadowColor = this.neonPrimary;
      this.ctx.shadowBlur = 6;
      this.ctx.beginPath();
      this.ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      this.ctx.fill();
    });
    this.ctx.restore();
  }

  drawPrecisionTicks(cx, cy, r, angle) {
    this.ctx.save();
    this.ctx.translate(cx, cy);
    this.ctx.rotate(angle);

    const numTicks = this.isCompact ? 30 : 72;
    for (let i = 0; i < numTicks; i++) {
      const a = (i / numTicks) * Math.PI * 2;
      const isMajor = i % (this.isCompact ? 5 : 6) === 0;
      const tickLen = isMajor ? (this.isCompact ? 4 : 8) : (this.isCompact ? 2 : 3.5);

      this.ctx.strokeStyle = isMajor ? this.neonPrimary : this.neonSecondary;
      this.ctx.globalAlpha = isMajor ? 0.75 : 0.35;
      this.ctx.lineWidth = isMajor ? 1.5 : 0.8;
      this.ctx.beginPath();
      this.ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      this.ctx.lineTo(Math.cos(a) * (r + tickLen), Math.sin(a) * (r + tickLen));
      this.ctx.stroke();
    }
    this.ctx.restore();
  }

  drawSegmentedArcs(cx, cy, r, angle) {
    this.ctx.save();
    this.ctx.translate(cx, cy);
    this.ctx.rotate(angle);

    const segments = 3;
    const arcLen = (Math.PI * 2) / segments;
    const pad = 0.32;

    for (let i = 0; i < segments; i++) {
      const start = i * arcLen + pad;
      const end = (i + 1) * arcLen - pad;

      this.ctx.strokeStyle = this.neonPrimary;
      this.ctx.lineWidth = this.isCompact ? 1.5 : 2.2;
      this.ctx.shadowColor = this.neonPrimary;
      this.ctx.shadowBlur = 10;
      this.ctx.globalAlpha = 0.8;

      this.ctx.beginPath();
      this.ctx.arc(0, 0, r, start, end);
      this.ctx.stroke();

      // Glowing end caps
      this.ctx.fillStyle = "#ffffff";
      [[Math.cos(start) * r, Math.sin(start) * r], [Math.cos(end) * r, Math.sin(end) * r]].forEach(([x, y]) => {
        this.ctx.beginPath();
        this.ctx.arc(x, y, this.isCompact ? 1.5 : 2.3, 0, Math.PI * 2);
        this.ctx.fill();
      });
    }
    this.ctx.restore();
  }

  drawOuterAzimuthRing(cx, cy, r, angle) {
    this.ctx.save();
    this.ctx.translate(cx, cy);
    this.ctx.rotate(angle);

    this.ctx.strokeStyle = "rgba(255, 255, 255, 0.14)";
    this.ctx.lineWidth = 1;
    this.ctx.setLineDash([4, 8]);
    this.ctx.beginPath();
    this.ctx.arc(0, 0, r, 0, Math.PI * 2);
    this.ctx.stroke();
    this.ctx.setLineDash([]);

    // 4 Precision Target Brackets
    for (let i = 0; i < 4; i++) {
      this.ctx.save();
      this.ctx.rotate((i * Math.PI) / 2);
      this.ctx.strokeStyle = this.neonSecondary;
      this.ctx.lineWidth = 2;
      this.ctx.beginPath();
      this.ctx.arc(0, 0, r, -0.07, 0.07);
      this.ctx.stroke();

      this.ctx.beginPath();
      this.ctx.moveTo(r - 7, -3);
      this.ctx.lineTo(r - 1, 0);
      this.ctx.lineTo(r - 7, 3);
      this.ctx.stroke();
      this.ctx.restore();
    }
    this.ctx.restore();
  }

  drawParticles(cx, cy) {
    this.particles.forEach((p) => {
      p.angle += p.speed;
      const x = cx + Math.cos(p.angle) * p.dist;
      const y = cy + Math.sin(p.angle) * p.dist;

      this.ctx.fillStyle = p.useSecondary ? this.neonSecondary : this.neonPrimary;
      this.ctx.globalAlpha = p.alpha * (0.55 + Math.sin(this.pulse + p.pulseOffset) * 0.45);
      this.ctx.beginPath();
      this.ctx.arc(x, y, p.size, 0, Math.PI * 2);
      this.ctx.fill();
    });
    this.ctx.globalAlpha = 1.0;
  }

  drawEnergyPulse(cx, cy, baseR) {
    this.ctx.save();
    for (let i = 0; i < 2; i++) {
      const phase = ((this.pulse * 0.45) + i * 0.5) % 1;
      const r = baseR * (0.36 + phase * 0.72);
      const alpha = (1 - phase) * 0.45;

      this.ctx.strokeStyle = i === 0 ? this.neonPrimary : this.neonSecondary;
      this.ctx.globalAlpha = alpha;
      this.ctx.lineWidth = 1.6;
      this.ctx.shadowColor = this.neonPrimary;
      this.ctx.shadowBlur = 10;

      this.ctx.beginPath();
      this.ctx.arc(cx, cy, r, 0, Math.PI * 2);
      this.ctx.stroke();
    }
    this.ctx.restore();
  }

  drawWaveformStrip() {
    const w = this.waveformCanvas.width;
    const h = this.waveformCanvas.height;
    this.waveformCtx.clearRect(0, 0, w, h);

    this.wavePhase += 0.08;
    const bars = 48;
    const barWidth = w / bars;

    for (let i = 0; i < bars; i++) {
      let amp = 0.15;
      if (this.state === "listening" || this.state === "speaking") {
        amp = 0.35 + 0.55 * Math.abs(Math.sin(this.wavePhase + i * 0.3) * Math.cos(this.wavePhase * 0.7 + i * 0.15));
      } else if (this.state === "processing" || this.state === "executing") {
        amp = 0.25 + 0.35 * Math.abs(Math.sin(this.wavePhase * 1.5 + i * 0.5));
      } else {
        amp = 0.12 + 0.10 * Math.sin(this.wavePhase * 0.5 + i * 0.22);
      }

      const barH = h * amp;
      const x = i * barWidth;
      const y = (h - barH) / 2;

      const grad = this.waveformCtx.createLinearGradient(0, y, 0, y + barH);
      grad.addColorStop(0, this.neonPrimary);
      grad.addColorStop(1, this.neonSecondary);

      this.waveformCtx.fillStyle = grad;
      this.waveformCtx.fillRect(x + 1, y, barWidth - 2, barH);
    }
  }
}
