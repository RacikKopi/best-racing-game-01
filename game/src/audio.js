// Velocity Rush — sound, all synthesized with WebAudio, no audio files.
// A sawtooth engine hum follows the speed; short square beeps mark the
// countdown, lap chimes and collisions. M toggles it.

var AudioSys = {
  ctx: null,
  enabled: true,
  engineOsc: null,
  engineGain: null,
  started: false,

  init: function () {
    if (this.started) return;
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.engineOsc = this.ctx.createOscillator();
      this.engineOsc.type = 'sawtooth';
      this.engineOsc.frequency.value = 60;
      this.engineGain = this.ctx.createGain();
      this.engineGain.gain.value = 0;
      var filt = this.ctx.createBiquadFilter();
      filt.type = 'lowpass';
      filt.frequency.value = 900;
      this.engineOsc.connect(filt);
      filt.connect(this.engineGain);
      this.engineGain.connect(this.ctx.destination);
      this.engineOsc.start();
      this.started = true;
    } catch (e) {
      this.started = false;
    }
  },

  engine: function (speedRatio, nitro) {
    if (!this.started || !this.enabled) return;
    try {
      var f = 55 + speedRatio * 165 + (nitro ? 55 : 0);
      this.engineOsc.frequency.setTargetAtTime(f, this.ctx.currentTime, 0.05);
      this.engineGain.gain.setTargetAtTime(0.028 + speedRatio * 0.035, this.ctx.currentTime, 0.1);
    } catch (e) {
      this.started = false; // partial WebAudio: silence audio, keep the game running
    }
  },

  beep: function (freq, dur) {
    if (!this.started || !this.enabled) return;
    try {
      var o = this.ctx.createOscillator();
      var g = this.ctx.createGain();
      o.type = 'square';
      o.frequency.value = freq;
      g.gain.value = 0.08;
      o.connect(g);
      g.connect(this.ctx.destination);
      o.start();
      g.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + dur);
      o.stop(this.ctx.currentTime + dur);
    } catch (e) {}
  },

  toggle: function () {
    this.enabled = !this.enabled;
    if (this.engineGain) this.engineGain.gain.value = 0;
    return this.enabled;
  }
};
