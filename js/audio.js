// Procedural Web Audio API Engine: Dynamic Dark-Fantasy Ambient Score & Spatial SFX
(function (A) {
  'use strict';

  A.Audio = {
    ctx: null,
    master: null,
    droneOsc1: null,
    droneOsc2: null,
    droneGain: null,
    filter: null,
    volume: 0.75,
    ready: false,

    unlock() {
      if (this.ready) {
        if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
        return;
      }
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      try {
        this.ctx = new AC();
        this.master = this.ctx.createGain();
        this.master.gain.value = this.volume;
        this.master.connect(this.ctx.destination);

        // Ambient orchestral dark fantasy drone
        this.filter = this.ctx.createBiquadFilter();
        this.filter.type = 'lowpass';
        this.filter.frequency.value = 320;
        this.droneGain = this.ctx.createGain();
        this.droneGain.gain.value = 0.08;

        this.droneOsc1 = this.ctx.createOscillator();
        this.droneOsc1.type = 'sawtooth';
        this.droneOsc1.frequency.value = 55; // A1

        this.droneOsc2 = this.ctx.createOscillator();
        this.droneOsc2.type = 'triangle';
        this.droneOsc2.frequency.value = 82.41; // E2 fifth

        this.droneOsc1.connect(this.filter);
        this.droneOsc2.connect(this.filter);
        this.filter.connect(this.droneGain);
        this.droneGain.connect(this.master);

        this.droneOsc1.start();
        this.droneOsc2.start();
        this.ready = true;
      } catch (e) {
        // Ignore audio init block
      }
    },

    setVolume(v) {
      this.volume = Math.max(0, Math.min(1, v));
      if (this.master && this.ctx) {
        this.master.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.05);
      }
    },

    updateAmbience(biomeId, inBossCombat) {
      if (!this.ready || !this.ctx) return;
      const now = this.ctx.currentTime;
      const roots = { elmoor: 55, vharun: 48.99, kharn: 65.41, zahra: 58.27, auren: 43.65 };
      const root = roots[biomeId] || 55;
      this.droneOsc1.frequency.setTargetAtTime(root, now, 1.2);
      this.droneOsc2.frequency.setTargetAtTime(root * (inBossCombat ? 1.414 : 1.5), now, 1.2); // Tritone tension in Boss fight
      this.filter.frequency.setTargetAtTime(inBossCombat ? 680 : 280, now, 0.8);
      this.droneGain.gain.setTargetAtTime(inBossCombat ? 0.13 : 0.075, now, 0.8);
    },

    play(type) {
      if (!this.ready || !this.ctx || this.volume <= 0.01) return;
      const c = this.ctx;
      const now = c.currentTime;
      const out = this.master;

      const tone = (freq1, freq2, dur, wave, gainVal) => {
        const osc = c.createOscillator();
        const g = c.createGain();
        osc.type = wave || 'sine';
        osc.frequency.setValueAtTime(freq1, now);
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, freq2), now + dur);
        g.gain.setValueAtTime(gainVal, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + dur);
        osc.connect(g);
        g.connect(out);
        osc.start(now);
        osc.stop(now + dur + 0.02);
      };

      const noiseBurst = (dur, filterFreq, gainVal) => {
        const len = Math.max(1, Math.floor(c.sampleRate * dur));
        const buf = c.createBuffer(1, len, c.sampleRate);
        const data = buf.getChannelData(0);
        for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
        const src = c.createBufferSource();
        src.buffer = buf;
        const flt = c.createBiquadFilter();
        flt.type = 'bandpass';
        flt.frequency.value = filterFreq;
        const g = c.createGain();
        g.gain.setValueAtTime(gainVal, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + dur);
        src.connect(flt);
        flt.connect(g);
        g.connect(out);
        src.start(now);
      };

      if (type === 'swing') {
        noiseBurst(0.14, 900, 0.25);
        tone(220, 95, 0.14, 'triangle', 0.12);
      } else if (type === 'hit') {
        noiseBurst(0.11, 380, 0.36);
        tone(130, 42, 0.13, 'sawtooth', 0.24);
      } else if (type === 'parry') {
        tone(1280, 940, 0.35, 'triangle', 0.28);
        tone(1920, 1450, 0.28, 'sine', 0.22);
      } else if (type === 'parryReady') {
        tone(520, 740, 0.1, 'sine', 0.12);
      } else if (type === 'dodge') {
        noiseBurst(0.18, 600, 0.2);
      } else if (type === 'bow') {
        tone(680, 260, 0.12, 'triangle', 0.16);
        noiseBurst(0.08, 1600, 0.15);
      } else if (type === 'veil') {
        tone(220, 660, 0.35, 'sine', 0.22);
        tone(330, 990, 0.4, 'triangle', 0.14);
      } else if (type === 'hurt') {
        tone(150, 55, 0.2, 'sawtooth', 0.26);
      } else if (type === 'roar') {
        tone(95, 42, 0.55, 'sawtooth', 0.25);
        noiseBurst(0.45, 280, 0.22);
      } else if (type === 'heal') {
        tone(440, 660, 0.22, 'sine', 0.16);
        setTimeout(() => tone(660, 880, 0.25, 'sine', 0.14), 80);
      } else if (type === 'quest') {
        [330, 440, 554, 659].forEach((f, idx) => {
          setTimeout(() => {
            if (!this.ctx) return;
            const o = this.ctx.createOscillator();
            const g = this.ctx.createGain();
            o.type = 'triangle';
            o.frequency.value = f;
            const t = this.ctx.currentTime;
            g.gain.setValueAtTime(0.14, t);
            g.gain.exponentialRampToValueAtTime(0.001, t + 0.32);
            o.connect(g);
            g.connect(this.master);
            o.start(t);
            o.stop(t + 0.34);
          }, idx * 90);
        });
      }
    }
  };
})(window.AETHER = window.AETHER || {});
