// Velocity Rush — race state and simulation.
// Owns the countdown, the physics, the rivals, the laps and the results.
// Rendering lives in render.js / hud.js; input in main.js; photo staging
// in photo.js. Race never touches the canvas.

var Race = {
  state: 'title', // title | countdown | race | paused | finished
  difficulty: 1,  // 0 rookie, 1 pro, 2 legend
  diffs: [
    { name: 'ROOKIE', pace: 0.86, label: 'Relaxed rivals — learn the track' },
    { name: 'PRO', pace: 0.94, label: 'A real fight for the podium' },
    { name: 'LEGEND', pace: 1.0, label: 'Rivals at full pace. No mercy.' }
  ],

  position: 8,
  speed: 0,
  playerX: 0,
  playerZ: 0,
  lap: 1,
  raceTime: 0,
  lapStart: 0,
  lapTimes: [],
  bestLap: null,
  nitro: CFG.nitroMax,
  nitroActive: false,
  countdown: 0,
  countStep: -1,
  goFlash: 0,
  rivals: [],
  playerFinished: false,
  finishTime: 0,
  shake: 0,
  offroad: false,
  skid: 0,
  camCurve: 0,
  results: null,
  standings: [],
  bestEver: null,
  flashMsg: '',
  flashT: 0,
  frame: 0,

  loadBest: function () {
    try { this.bestEver = JSON.parse(localStorage.getItem('velocityRushBest') || 'null'); }
    catch (e) { this.bestEver = null; }
  },

  saveBest: function () {
    try { localStorage.setItem('velocityRushBest', JSON.stringify(this.bestEver)); }
    catch (e) {}
  },

  startRace: function () {
    AudioSys.init();
    var pace = this.diffs[this.difficulty].pace;
    this.rivals = [];
    for (var i = 0; i < 7; i++) this.rivals.push(makeRival(i, pace));
    this.position = 8;
    this.speed = 0;
    this.playerX = 0;
    this.playerZ = 0;
    this.lap = 1;
    this.raceTime = 0;
    this.lapStart = 0;
    this.lapTimes = [];
    this.bestLap = null;
    this.nitro = CFG.nitroMax;
    this.nitroActive = false;
    this.playerFinished = false;
    this.finishTime = 0;
    this.results = null;
    this.countdown = 3.0;
    this.countStep = 3;
    this.state = 'countdown';
    this.flashMsg = '';
    this.flashT = 0;
    this.shake = 0;
    AudioSys.beep(440, 0.15);
  },

  restartRace: function () {
    if (this.state === 'title') return;
    this.startRace();
  },

  selectDiff: function (d) {
    if (this.state !== 'title') return;
    this.difficulty = clamp(this.difficulty + d, 0, 2);
    AudioSys.beep(600, 0.06);
  },

  onEnter: function () {
    if (this.state === 'title') this.startRace();
    else if (this.state === 'finished') this.state = 'title';
  },

  togglePause: function () {
    if (this.state === 'race') this.state = 'paused';
    else if (this.state === 'paused') this.state = 'race';
  },

  totalDist: function (car) {
    return (car.lap - 1) * TRACK_LEN + car.z;
  },

  // One rival's brain: target speed (slower in curves), rubber-banding to
  // the player, wandering, and avoiding the car ahead.
  updateRival: function (o, dt, selfIdx) {
    if (o.finished) return;
    var seg = findSeg(o.z);
    var curveSlow = 1 - Math.min(0.35, Math.abs(seg.curve) * 0.07);
    var target = o.maxSpeed * curveSlow;
    var gap = this.totalDist(o) - this.totalDist({ lap: this.lap, z: this.playerZ });
    if (gap < -6000) target *= 1.06;
    else if (gap > 9000) target *= 0.96;
    if (o.speed < target) o.speed += CFG.maxSpeed * 0.28 * dt;
    else o.speed += (target - o.speed) * 1.6 * dt;
    o.wobble += o.wobbleSpeed * dt;
    o.targetOffset = Math.sin(o.wobble) * 0.55;
    for (var j = 0; j < this.rivals.length; j++) {
      if (j === selfIdx) continue;
      var other = this.rivals[j];
      var dz = other.z - o.z;
      if (dz > 0 && dz < 2600 && Math.abs(other.offset - o.offset) < 0.3) {
        o.targetOffset = other.offset + (o.offset < other.offset ? -0.5 : 0.5);
        o.targetOffset = clamp(o.targetOffset, -0.85, 0.85);
        o.speed = Math.min(o.speed, other.speed * 0.98);
      }
    }
    o.offset += (o.targetOffset - o.offset) * 1.4 * dt;
    o.offset = clamp(o.offset, -0.85, 0.85);
    o.z += o.speed * dt;
    if (o.z >= TRACK_LEN) {
      o.z -= TRACK_LEN;
      o.lap++;
      if (o.lap > CFG.totalLaps) { o.finished = true; o.finishTime = this.raceTime; }
    }
  },

  update: function (dt, input) {
    this.frame++;
    if (this.state === 'countdown') {
      this.countdown -= dt;
      var step = Math.ceil(this.countdown);
      if (step !== this.countStep) {
        this.countStep = step;
        AudioSys.beep(step > 0 ? 440 : 880, step > 0 ? 0.12 : 0.4);
      }
      if (this.countdown <= 0) { this.state = 'race'; this.goFlash = 1; }
      return;
    }
    if (this.state !== 'race') return;
    if (this.goFlash > 0) this.goFlash -= dt * 2;

    var playerSeg = findSeg(this.playerZ);
    var speedRatio = this.speed / CFG.maxSpeed;

    // Nitro: drains while held above a quarter speed, refills otherwise.
    this.nitroActive = false;
    if (input.nitro && this.nitro > 0 && this.speed > CFG.maxSpeed * 0.25) {
      this.nitroActive = true;
      this.nitro = Math.max(0, this.nitro - CFG.nitroDrain * dt);
    } else {
      this.nitro = Math.min(CFG.nitroMax, this.nitro + CFG.nitroRefill * dt);
    }
    var topSpeed = CFG.maxSpeed * (this.nitroActive ? CFG.nitroTopBoost : 1);

    // Longitudinal: gas, brake, coast.
    if (input.up) this.speed += CFG.accel * (this.nitroActive ? 1.5 : 1) * dt;
    else if (input.down) this.speed += CFG.brake * dt;
    else this.speed += CFG.decel * dt;

    // Off the road the car scrubs speed and shakes.
    this.offroad = Math.abs(this.playerX) > 1.02;
    if (this.offroad) {
      if (this.speed > CFG.offroadLimit) this.speed += CFG.offroadDecel * dt;
      this.shake = Math.min(6, this.shake + 30 * dt);
    } else {
      this.shake = Math.max(0, this.shake - 20 * dt);
    }
    this.speed = clamp(this.speed, 0, topSpeed);

    // Lateral: steering, then the curve shoving the car outward.
    var steer = (input.left ? -1 : 0) + (input.right ? 1 : 0);
    var dx = dt * CFG.steerRate * speedRatio;
    this.playerX += steer * dx;
    this.playerX -= dx * speedRatio * playerSeg.curve * CFG.centrifugal;
    this.skid = Math.abs(steer) > 0 && speedRatio > 0.55 ? 1 : 0;
    this.playerX = clamp(this.playerX, -2.4, 2.4);

    // Advance along the track; crossing the line closes a lap.
    this.playerZ += this.speed * dt;
    this.raceTime += dt;
    if (this.playerZ >= TRACK_LEN) {
      this.playerZ -= TRACK_LEN;
      var lapTime = this.raceTime - this.lapStart;
      this.lapTimes.push(lapTime);
      if (!this.bestLap || lapTime < this.bestLap) this.bestLap = lapTime;
      this.lapStart = this.raceTime;
      this.nitro = Math.min(CFG.nitroMax, this.nitro + CFG.nitroLapBonus);
      this.lap++;
      if (this.lap > CFG.totalLaps) {
        this.playerFinished = true;
        this.finishTime = this.raceTime;
        this.finishRace();
        return;
      }
      this.flashMsg = 'LAP ' + this.lap + ' / ' + CFG.totalLaps;
      this.flashT = 2;
      AudioSys.beep(660, 0.15);
    }
    if (this.flashT > 0) this.flashT -= dt;

    // Bumping a rival scrubs speed and shoves the car sideways.
    for (var i = 0; i < this.rivals.length; i++) {
      var o = this.rivals[i];
      if (o.finished) continue;
      var segO = findSeg(o.z);
      if (segO.index === playerSeg.index || segO.index === (playerSeg.index + 1) % segments.length) {
        var dz = o.z - this.playerZ;
        if (dz > -260 && dz < 260 && Math.abs(o.offset - this.playerX) < 0.34) {
          if (this.speed > o.speed) {
            this.speed = o.speed * 0.92;
            this.playerX += (this.playerX < o.offset ? -0.12 : 0.12);
            this.shake = 7;
            AudioSys.beep(140, 0.12);
          }
        }
      }
    }

    for (var k = 0; k < this.rivals.length; k++) this.updateRival(this.rivals[k], dt, k);
    this.camCurve += playerSeg.curve * speedRatio * dt * 2;

    // Live standings, sorted by distance covered (finishers first).
    var me = { lap: this.lap, z: this.playerZ, name: 'YOU', isPlayer: true };
    var all = this.rivals.map(function (r) {
      return { lap: r.lap, z: r.z, name: r.name, isPlayer: false, finished: r.finished, finishTime: r.finishTime };
    });
    all.push(me);
    all.sort(function (a, b) {
      if (a.finished && !b.finished) return -1;
      if (!a.finished && b.finished) return 1;
      if (a.finished && b.finished) return a.finishTime - b.finishTime;
      return ((b.lap - 1) * TRACK_LEN + b.z) - ((a.lap - 1) * TRACK_LEN + a.z);
    });
    this.standings = all;
    for (var p = 0; p < all.length; p++) if (all[p].isPlayer) this.position = p + 1;

    AudioSys.engine(speedRatio, this.nitroActive);
  },

  finishRace: function () {
    this.state = 'finished';
    var rows = this.standings.map(function (s, idx) {
      return {
        pos: idx + 1,
        name: s.name,
        time: s.isPlayer ? Race.finishTime : (s.finished ? s.finishTime : null),
        isPlayer: !!s.isPlayer
      };
    });
    this.results = {
      pos: this.position,
      rows: rows,
      totalTime: this.finishTime,
      bestLap: this.bestLap,
      lapTimes: this.lapTimes.slice()
    };
    var isBest = false;
    if (!this.bestEver || this.finishTime < this.bestEver.time) {
      this.bestEver = {
        time: this.finishTime,
        pos: this.position,
        diff: this.diffs[this.difficulty].name,
        date: new Date().toISOString().slice(0, 10)
      };
      this.saveBest();
      isBest = true;
    }
    this.results.isBest = isBest;
    AudioSys.beep(880, 0.3);
    setTimeout(function () { AudioSys.beep(1174, 0.4); }, 180);
  }
};
