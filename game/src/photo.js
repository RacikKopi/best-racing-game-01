// Velocity Rush — photo mode: staged screenshots and the autopilot.
// ?shot=start shows the title screen, ?shot=play drops the car into lap 2
// at speed with rivals around, ?shot=end stages the finish so the results
// screen appears. ?seed=N rebuilds the same roadside. The autopilot drives
// the car (steer to the racing line, gas, nitro on straights) so a shot
// shows the game alive without a human at the keyboard.

var Photo = {
  shot: null,
  seed: 1,
  autopilot: false,

  readQuery: function () {
    var q = {};
    try {
      var params = new URLSearchParams(window.location.search);
      params.forEach(function (v, k) { q[k] = v; });
    } catch (e) {}
    return q;
  },

  init: function () {
    var q = this.readQuery();
    this.shot = q.shot || null;
    var s = parseInt(q.seed || '1', 10);
    this.seed = isFinite(s) ? s : 1;
    if (this.shot === 'play') this.stagePlay();
    else if (this.shot === 'end') this.stageEnd();
    else if (this.shot === 'corner') this.stageCorner();
  },

  // The autopilot's input: hold the racing line, gas on, nitro on straights.
  driveInput: function () {
    var seg = findSeg(Race.playerZ);
    var targetX = clamp(-seg.curve * 0.12, -0.5, 0.5);
    var err = targetX - Race.playerX;
    return {
      left: err < -0.05,
      right: err > 0.05,
      up: true,
      down: false,
      nitro: Math.abs(seg.curve) < 1 && Race.speed > CFG.maxSpeed * 0.5
    };
  },

  // Lap 2, on the long flat straight, at speed, rivals close by. The
  // straight is chosen on purpose: on a downhill the road drops out of
  // the camera's view, so a shot there would show the car on grass.
  stagePlay: function () {
    Race.difficulty = 1;
    Race.startRace();
    Race.state = 'race';
    Race.countdown = 0;
    Race.lap = 2;
    Race.lapTimes = [58.412];
    Race.lapStart = 58.412;
    Race.raceTime = 58.412 + 21.5;
    Race.playerZ = 1150 * CFG.segLen;
    Race.speed = CFG.maxSpeed * 0.78;
    Race.nitro = 62;
    // Rivals around the player: three far ahead (the player is faster, so
    // they are still in frame when the shot is taken), the rest behind.
    for (var i = 0; i < Race.rivals.length; i++) {
      var o = Race.rivals[i];
      o.lap = 2;
      o.speed = CFG.maxSpeed * (0.7 + i * 0.015);
      if (i === 0) o.z = Race.playerZ + 14000;
      else if (i === 1) o.z = Race.playerZ + 10000;
      else if (i === 2) o.z = Race.playerZ + 6000;
      else o.z = Race.playerZ - 1500 - i * 900;
      if (o.z < 0) o.z += TRACK_LEN;
      if (o.z >= TRACK_LEN) o.z -= TRACK_LEN;
      o.offset = (i % 2 === 0 ? -0.4 : 0.4);
    }
    this.autopilot = true;
  },

  // Final lap, metres from the line, so the results screen appears.
  stageEnd: function () {
    Race.difficulty = 1;
    Race.startRace();
    Race.state = 'race';
    Race.countdown = 0;
    Race.lap = 3;
    Race.lapTimes = [58.234, 57.891];
    Race.lapStart = 58.234 + 57.891;
    Race.raceTime = Race.lapStart + 59.1;
    Race.playerZ = TRACK_LEN - 2600;
    Race.speed = CFG.maxSpeed * 0.92;
    Race.nitro = 40;
    // Two rivals already home, the rest still racing.
    for (var i = 0; i < Race.rivals.length; i++) {
      var o = Race.rivals[i];
      if (i === 0) {
        o.finished = true;
        o.finishTime = Race.raceTime - 3.2;
        o.lap = 4;
      } else if (i === 1) {
        o.finished = true;
        o.finishTime = Race.raceTime - 1.1;
        o.lap = 4;
      } else {
        o.lap = 3;
        o.z = Race.playerZ - 2000 - i * 1500;
        if (o.z < 0) o.z += TRACK_LEN;
        o.speed = CFG.maxSpeed * 0.8;
        o.offset = (i % 2 === 0 ? -0.35 : 0.35);
      }
    }
    this.autopilot = true;
  },

  // Mid-climb on the long right-hander, lap 2: the road bends away
  // uphill with a rival alongside, to show the track's corners. The
  // climb is chosen on purpose: on a downhill the road drops out of the
  // camera's view, so a shot there would show the car on grass.
  stageCorner: function () {
    Race.difficulty = 1;
    Race.startRace();
    Race.state = 'race';
    Race.countdown = 0;
    Race.lap = 2;
    Race.lapTimes = [58.412];
    Race.lapStart = 58.412;
    Race.raceTime = 58.412 + 34.0;
    Race.playerZ = 180 * CFG.segLen;
    Race.speed = CFG.maxSpeed * 0.4;
    Race.nitro = 70;
    for (var i = 0; i < Race.rivals.length; i++) {
      var o = Race.rivals[i];
      o.lap = 2;
      o.speed = CFG.maxSpeed * 0.55;
      if (i === 0) o.z = Race.playerZ + 1800;
      else if (i === 1) o.z = Race.playerZ + 700;
      else o.z = Race.playerZ - 2000 - i * 800;
      if (o.z < 0) o.z += TRACK_LEN;
      if (o.z >= TRACK_LEN) o.z -= TRACK_LEN;
      o.offset = (i % 2 === 0 ? -0.45 : 0.45);
    }
    this.autopilot = true;
  }
};
